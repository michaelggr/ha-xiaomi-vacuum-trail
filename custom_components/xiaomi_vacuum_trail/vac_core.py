"""
小米扫地机 v2 地图拉取+解密核心（纯 Python 标准库，无第三方依赖）。
部署到 HA 容器内运行。包含：RC4、AES-CBC、米家登录/签名、地图下载、v2 解密。

关键：v2 地图密钥 = md5(AES-CBC(model后16位+did, key=model后16位, iv=ABCDEF1234123412))，
不需要 wifi_sn / SN。解密后 zlib inflate 得到 JSON，含 position/paths/房间/地毯。
"""
import base64
import hashlib
import json
import os
import random
import time
import urllib.request
import urllib.parse
import zlib

try:
    # HA Core 以包方式加载时用相对导入；独立运行（本地调试）时用绝对导入
    from .pure_aes import encrypt_cbc, decrypt_cbc
except ImportError:
    from pure_aes import encrypt_cbc, decrypt_cbc

# 设备/账号参数不再硬编码：由集成入口从 configuration.yaml 注入，
# 独立运行时从 _vac/credentials.json 读取（该文件已被 .gitignore 排除）。
MODEL = ""
DID = ""
UID_NUM = ""
USER = ""
PWD = ""
OBJ_NAME = ""
BASE = "https://api.io.mi.com/app"
IV = b"ABCDEF1234123412"

_BASE_DIR = os.path.dirname(os.path.abspath(__file__))
_VAC_DIR = os.path.join(_BASE_DIR, "_vac")
COOKIE_FILE = os.path.join(_VAC_DIR, "cookies.json")
DEVFILE = os.path.join(_VAC_DIR, "devid.txt")
CRED_FILE = os.path.join(_VAC_DIR, "credentials.json")
CACHE_FILE = os.path.join(_BASE_DIR, "map_cache.bin")


def configure(model=None, did=None, uid=None, user=None, pwd=None) -> bool:
    """注入账号与设备参数；未显式传入时回退到本地凭据文件。"""
    global MODEL, DID, UID_NUM, USER, PWD, OBJ_NAME
    creds: dict = {}
    if os.path.exists(CRED_FILE):
        try:
            with open(CRED_FILE, encoding="utf-8") as fh:
                creds = json.load(fh)
        except Exception:
            pass
    MODEL = model or creds.get("model", MODEL)
    DID = str(did or creds.get("did", DID) or "")
    UID_NUM = str(uid or creds.get("uid", UID_NUM) or "")
    USER = user or creds.get("user", creds.get("username", USER)) or ""
    PWD = pwd or creds.get("pwd", creds.get("password", PWD)) or ""
    if UID_NUM and DID:
        OBJ_NAME = f"{UID_NUM}/{DID}/0"
    return bool(MODEL and DID and UID_NUM)


# ---------- RC4（米家 API 签名用） ----------
def rc4(key: bytes, data: bytes) -> bytes:
    s, i, j = _rc4_state(key)
    out = bytearray()
    for b in data:
        i = (i + 1) & 255
        j = (j + s[i]) & 255
        s[i], s[j] = s[j], s[i]
        out.append(b ^ s[(s[i] + s[j]) & 255])
    return bytes(out)


def enc_rc4(password: str, payload: str) -> str:
    """米家约定：RC4 前丢弃 1024 字节密钥流。"""
    s, _, _ = _rc4_state(base64.b64decode(password))
    i = j = 0
    for _ in range(1024):  # 丢弃预热
        i = (i + 1) & 255; j = (j + s[i]) & 255; s[i], s[j] = s[j], s[i]
    out = bytearray()
    for b in payload.encode():
        i = (i + 1) & 255; j = (j + s[i]) & 255; s[i], s[j] = s[j], s[i]
        out.append(b ^ s[(s[i] + s[j]) & 255])
    return base64.b64encode(bytes(out)).decode()


def _rc4_state(key: bytes):
    s = list(range(256)); j = 0
    for i in range(256):
        j = (j + s[i] + key[i % len(key)]) & 255
        s[i], s[j] = s[j], s[i]
    return s, 0, 0


def dec_rc4(password: str, payload: str) -> bytes:
    s, _, _ = _rc4_state(base64.b64decode(password))
    i = j = 0
    for _ in range(1024):
        i = (i + 1) & 255; j = (j + s[i]) & 255; s[i], s[j] = s[j], s[i]
    out = bytearray()
    for b in base64.b64decode(payload):
        i = (i + 1) & 255; j = (j + s[i]) & 255; s[i], s[j] = s[j], s[i]
        out.append(b ^ s[(s[i] + s[j]) & 255])
    return bytes(out)


# ---------- 地图解密 ----------
def gen_md5_key(model_key: str, did: str) -> bytes:
    enc = encrypt_cbc((model_key + did).encode("latin1"), model_key.encode("latin1"), IV)
    return bytes.fromhex(hashlib.md5(enc).hexdigest())


def decode_map(raw: bytes) -> dict:
    """解密云端地图字节，返回结构化 dict（含 position/paths/房间/地毯）。"""
    try:
        env = json.loads(raw)
        if isinstance(env, dict) and isinstance(env.get("data"), str):
            raw = base64.decodebytes(env["data"].encode("latin1"))
    except (json.JSONDecodeError, UnicodeDecodeError, ValueError):
        pass

    model_key = MODEL[-16:]
    key = gen_md5_key(model_key, str(DID))
    plain = decrypt_cbc(raw, key, IV)
    text = zlib.decompress(plain).decode("utf-8")
    return json.loads(text)


# ---------- 米家会话 ----------
def _http(url: str, headers: dict, data: bytes = None, timeout: int = 20) -> str:
    req = urllib.request.Request(url, data=data, headers=headers)
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.read().decode("utf-8", "replace")


def _to_json(text: str) -> dict:
    return json.loads(text.replace("&&&START&&&", ""))


def load_session() -> dict:
    """读取缓存 cookie。"""
    if os.path.exists(COOKIE_FILE):
        try:
            return json.load(open(COOKIE_FILE))
        except Exception:
            pass
    return {}


def refresh_session() -> bool:
    """用缓存 passToken 重新登录刷新 ssecurity/serviceToken。
    返回是否成功；需要二次验证时返回 False。"""
    cached = load_session()
    if not cached.get("passToken"):
        return False

    agent = "mihome-probe APP/com.xiaomi.mihome APPV/10.5.201"
    devid = cached.get("deviceId", "wsblzo")
    h = {"User-Agent": agent, "Content-Type": "application/x-www-form-urlencoded"}
    cookies = "; ".join(f"{k}={v}" for k, v in cached.items())

    # 带 passToken 调 serviceLogin，通常能直接换到 ssecurity
    try:
        url = ("https://account.xiaomi.com/pass/serviceLogin?sid=xiaomiio&_json=true"
               "&userId=" + USER)
        r = _http(url, {**h, "Cookie": cookies})
        j = _to_json(r)
        if j.get("ssecurity"):
            loc = j.get("location")
            if loc:
                r2 = _http(loc, {**h, "Cookie": cookies})
                # 从跳转响应取新的 serviceToken
                m = [x for x in r2.split("\n") if "serviceToken" in x]
            cached["ssecurity"] = j["ssecurity"]
            cached["userId"] = j.get("userId", cached.get("userId"))
            json.dump(cached, open(COOKIE_FILE, "w"))
            return True
    except Exception as exc:
        print("刷新会话失败:", exc)
    return False


def _signed_nonce(nonce: str, ssecurity: str) -> str:
    h = hashlib.sha256(base64.b64decode(ssecurity) + base64.b64decode(nonce))
    return base64.b64encode(h.digest()).decode()


def _gen_nonce() -> str:
    b = os.urandom(8) + int(time.time() * 1000 / 60000).to_bytes(4, "big")
    return base64.b64encode(b).decode()


def _enc_sig(url: str, method: str, sn: str, params: dict) -> str:
    parts = [method.upper(), url.split("com")[1].replace("/app/", "/")]
    for k, v in params.items():
        parts.append(f"{k}={v}")
    parts.append(sn)
    return base64.b64encode(hashlib.sha1("&".join(parts).encode()).digest()).decode()


def api_call(url: str, params: dict, session: dict) -> dict:
    """带 RC4 签名调用 MIoT API。"""
    agent = "mihome-probe APP/com.xiaomi.mihome APPV/10.5.201"
    sn = _signed_nonce(_gen_nonce(), session["ssecurity"])
    nonce = _gen_nonce()
    sn = _signed_nonce(nonce, session["ssecurity"])

    headers = {
        "User-Agent": agent, "Accept-Encoding": "identity",
        "Content-Type": "application/x-www-form-urlencoded",
        "x-xiaomi-protocal-flag-cli": "PROTOCAL-HTTP2",
        "MIOT-ENCRYPT-ALGORITHM": "ENCRYPT-RC4",
    }
    p = dict(params)
    p["rc4_hash__"] = _enc_sig(url, "POST", sn, p)
    for k, v in p.items():
        p[k] = enc_rc4(sn, str(v))
    p.update({"signature": _enc_sig(url, "POST", sn, p),
              "ssecurity": session["ssecurity"], "_nonce": nonce})
    body = urllib.parse.urlencode(p).encode()

    cookies = {
        "userId": str(session.get("userId")), "serviceToken": str(session.get("serviceToken")),
        "yetAnotherServiceToken": str(session.get("serviceToken")),
        "locale": "en_GB", "timezone": "GMT+08:00", "is_daylight": "0",
        "dst_offset": "0", "channel": "MI_APP_STORE",
    }
    headers["Cookie"] = "; ".join(f"{k}={v}" for k, v in cookies.items())
    resp = _http(url, headers, data=body)
    plain = dec_rc4(_signed_nonce(nonce, session["ssecurity"]), resp)
    return json.loads(plain)


def fetch_live() -> dict | None:
    """拉取并解密最新地图。失败返回 None（调用方降级到缓存）。"""
    # 未由集成入口注入时（独立调试），自动从本地凭据文件读取
    if not OBJ_NAME:
        configure()
    if not OBJ_NAME:
        return None
    session = load_session()
    if not session.get("ssecurity"):
        if not refresh_session():
            return None
        session = load_session()
    if not session.get("ssecurity"):
        return None

    try:
        res = api_call(f"{BASE}/v2/home/get_interim_file_url_pro",
                       {"data": json.dumps({"obj_name": OBJ_NAME})}, session)
        url = res["result"]["url"]
        raw = urllib.request.urlopen(url, timeout=60).read()
        data = decode_map(raw)
        # 更新缓存
        open(CACHE_FILE, "wb").write(raw)
        return data
    except Exception as exc:
        print("拉取实时地图失败:", exc)
        return None


def fetch_cached() -> dict | None:
    """从本地缓存解密（会话失效时的降级）。"""
    if not MODEL:
        configure()
    if not os.path.exists(CACHE_FILE):
        return None
    try:
        return decode_map(open(CACHE_FILE, "rb").read())
    except Exception:
        return None


if __name__ == "__main__":
    configure()
    d = fetch_live() or fetch_cached()
    if d:
        print("position:", d.get("position"))
        print("轨迹点:", len(d.get("paths", {}).get("points", [])))
    else:
        print("无可用地图")
