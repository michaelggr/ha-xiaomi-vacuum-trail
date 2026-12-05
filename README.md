# Xiaomi Vacuum Trail（Home Assistant 集成）

从米家云端拉取并解密小米扫地机的 **v2 实时地图**，向 Home Assistant 前端输出：

- 机器人实时坐标 `{x, y, yaw}`（网格坐标）
- 完整清扫轨迹 `paths.points`
- 真实栅格地图（base64 + zlib，前端 `DecompressionStream` 解压后 Canvas 渲染）
- 房间名称、地面材质、地毯区域（供 3D 户型图互补）
- 充电座位置、清扫面积、时长

解密全程使用 Python 标准库（内置纯 Python AES-CBC + RC4），**无需安装任何第三方依赖**。

## 工作原理

1. 调用米家云端 `get_interim_file_url_pro` 拿到地图对象 URL。
2. 用 `gen_md5_key(model[-16:], did)` 生成 v2 地图密钥（**不需要 wifi_sn / SN**）。
   - 密钥 = `md5(AES-CBC(model后16位 + did, key=model后16位, iv=ABCDEF1234123412))`
3. AES-CBC 解密 → zlib 解压 → JSON，得到 position / paths / rooms / carpets。
4. 坐标换算：`image_px = (device_coord - origin) / resolution`。

## 安装

### 通过 HACS（推荐）

1. HACS → 右上角 ⋮ → **自定义存储库**
2. 类别选 **集成**，地址填：
   ```
   https://github.com/michaelggr/ha-xiaomi-vacuum-trail
   ```
3. 搜索 **Xiaomi Vacuum Trail** → 下载 → 重启 HA
4. 在 `configuration.yaml` 添加配置（见下）

### 手动安装

把 `custom_components/xiaomi_vacuum_trail/` 复制到 HA 配置目录的 `custom_components/` 下，重启 HA。

## 配置

### 1. 凭据（二选一）

米家账号与设备参数属于敏感信息，**不要写进公开仓库**。

**方式 A（推荐）**：写入集成目录的 `_vac/credentials.json`：

```json
{
  "model": "xiaomi.vacuum.qv41cn",
  "did": "你的设备did",
  "uid": "你的米家uid",
  "user": "米家账号",
  "password": "米家密码"
}
```

同时在 `_vac/cookies.json` 放入已登录的米家 cookie（含 `ssecurity`、`serviceToken`、`passToken`、`userId`、`deviceId`），
该文件会被 `.gitignore` 排除，不会进版本库。

**方式 B**：在 `configuration.yaml` 用 `!secret` 引用：

```yaml
xiaomi_vacuum_trail:
  model: !secret vac_model
  did: !secret vac_did
  uid: !secret vac_uid
  user: !secret vac_user
  password: !secret vac_password
```

### 2. 集成配置

```yaml
xiaomi_vacuum_trail:
  # 可选：不填则从 vacuum 实体 id 自动推断 did
  did: "1234567890"
  # 可选：不填则自动找 xiaomi_cn 的 vacuum 实体
  vacuum_entity: vacuum.xiaomi_cn_1234567890_qv41cn
  # 轮询间隔（秒），默认 4，范围 2-120
  interval: 4
  # 位置属性（默认 siid=10, piid=4）
  siid: 10
  piid: 4
```

> 若 cookie 中的 `ssecurity` 过期，集成会自动降级到缓存地图；
> 在手机上完成米家二次验证并更新 `_vac/cookies.json` 后，无需改代码即可恢复实时数据。

## WebSocket 接口

前端通过 HA WebSocket 订阅数据（无需额外鉴权）：

| 命令 | 返回内容 |
|------|----------|
| `xiaomi_vacuum_trail/trail` | 实时位置、轨迹点、面积、时长、map_meta、map_hash |
| `xiaomi_vacuum_trail/map` | 栅格底图 `{width, height, grid, hash}`（base64+zlib，约 90KB） |
| `xiaomi_vacuum_trail/extras` | 房间名、地面材质、地毯区域 |

示例（浏览器控制台）：

```js
const ws = new WebSocket('ws://homeassistant.local:8123/api/websocket');
ws.onopen = () => ws.send(JSON.stringify({type:'auth', access_token:'<长期令牌>'}));
ws.onmessage = (e) => {
  const msg = JSON.parse(e.data);
  if (msg.type === 'result' && msg.id === 1) {
    ws.send(JSON.stringify({id:2, type:'xiaomi_vacuum_trail/trail'}));
  }
  if (msg.id === 2) console.log(msg.result);
};
```

## 服务

- `xiaomi_vacuum_trail.reset` — 清空已保存的轨迹
- `xiaomi_vacuum_trail.import_track` — 从外部导入轨迹点

## 传感器

- `sensor.扫地机轨迹` — state 为轨迹点位数，属性含 running / position_available / area_m2 / duration_s / distance 等。

## 配套前端

本集成只负责后端数据。配套 Lovelace 页面在仓库的 `www/` 目录：

1. 把 `www/vacuum/` 整个复制到 HA 的 `config/www/vacuum/`。
2. 换设备时改 `data.js` 顶部的 `VAC_KEY`（米家集成生成的实体 ID 中段，形如 `xiaomi_cn_<did>_<model>`）。
3. 参考 `docs/lovelace-example.yaml` 添加视图（依赖自定义卡片 `custom:wb-frame`）。

页面优先用 WebSocket 拉本集成的解密栅格地图实时渲染（含机器人与轨迹）；
取不到时降级到 `MAP_ROOMS` 定义的房间色块示意图。
如需米家 App 截图作为静态底图，自行放一张 `www/vacuum/map-bg.png` 即可（该文件含个人户型，未随仓库分发）。

## 兼容性

- Home Assistant 2024.1+
- 需先安装并登录 **Xiaomi Home** 官方集成（本集成复用其云客户端读取面积/时长）
- 已验证机型：`xiaomi.vacuum.qv41cn`；其他 v2 地图机型理论上兼容，需自行填对 model

## License

MIT © michaelggr
