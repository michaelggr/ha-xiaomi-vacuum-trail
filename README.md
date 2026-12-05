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

### 手动安装

把 `custom_components/xiaomi_vacuum_trail/` 复制到 HA 配置目录的 `custom_components/` 下，重启 HA。

## 配置（UI）

**所有登录信息都在集成设置界面填写**，无需编辑任何文件：

1. 设置 → 设备与服务 → **添加集成** → 搜索 **Xiaomi Vacuum Trail**
2. 填写：
   - **米家账号 / 密码**
   - **设备型号**（默认 `xiaomi.vacuum.qv41cn`）
   - **设备 DID / 米家 UID**（可选，会自动从 vacuum 实体推断）
   - **deviceId**（可选；固定它可在二次验证后免重复验证）
3. 如果触发**二次验证**：表单会给出验证链接，在手机米家 App 确认后点提交重试即可。
4. 也可以勾选「使用 Cookie」直接粘贴已抓取的 cookie JSON（需含 `ssecurity`），跳过登录。

登录拿到的会话（ssecurity/serviceToken 等）保存在 HA 的 config entry 中，**不会写入仓库目录**。

后续要改轮询间隔、绑定实体、或刷新登录（cookie 过期时），在集成卡片点 **配置/选项** 即可。

> 会话过期后集成会自动降级到缓存地图；在集成选项里点「重新登录」即可恢复实时数据。

### 旧版 YAML 配置（兼容）

v1.0 的 `configuration.yaml` 方式仍可用，但**不要与 UI 配置同时启用**（会创建两个实例）。
迁移到 UI 时请先把 YAML 里的 `xiaomi_vacuum_trail:` 段删除或注释。

```yaml
xiaomi_vacuum_trail:
  interval: 4
  did: "1234567890"
  vacuum_entity: vacuum.xiaomi_cn_1234567890_qv41cn
  model / uid / user / password: 用 !secret 引用
```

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

本集成只负责后端数据；仓库 `www/` 目录里带了三套配套整页：

| 目录 | 页面 | 依赖 |
|------|------|------|
| `www/home/` | 仿米家首页：环境条、灯光、家的空间、家中此刻、家电 | HA 实体 |
| `www/floorplan/` | 仿 3D 户型：等轴测剖切、房间暖光/地毯、底部房间条、扫地机实时位置 | three.js（已内置） |
| `www/vacuum/` | 扫地机：真实栅格地图、房间名/材质、地毯、轨迹、机器人朝向 | 本集成 WebSocket |

安装方式：

1. 把对应目录整个复制到 HA 的 `config/www/` 下（如 `config/www/vacuum/`）。
2. 换设备时改 `data.js` 顶部的 `VAC_KEY`（米家集成生成的实体 ID 中段，形如 `xiaomi_cn_<did>_<model>`）。
3. 参考 `docs/lovelace-example.yaml` 添加视图（依赖自定义卡片 `custom:wb-frame`）。
4. 静态资源改完后要把 iframe URL 的 `?v=` 递增，避免 HA Service Worker 缓存旧文件。
5. 三个页面都带 `wb-hass.js`：嵌入 HA 时直接用父窗口的 `hass`；独立打开 `/local/...` 时会用当前浏览器已有的 HA 登录态建立轻量连接，按钮同样可以控制真实设备。

扫地机页优先用 WebSocket 拉本集成的解密栅格地图实时渲染（含机器人、朝向、轨迹和地毯多边形）；
取不到时降级到 `MAP_ROOMS` 房间色块示意图。3D 户型页也复用 `/extras` 的房间/地毯数据，
并用充电座位置校准地图坐标，把机器人和轨迹叠到同一套户型坐标系里。
次卧未建图会在 3D 标签、底部房间条和扫地机页图例中明确标注。

含个人户型信息的 `www/vacuum/map-bg.png` 与 `www/floorplan/preview.png` 不随仓库分发。

## 兼容性

- Home Assistant 2024.1+
- 需先安装并登录 **Xiaomi Home** 官方集成（本集成复用其云客户端读取面积/时长）
- 已验证机型：`xiaomi.vacuum.qv41cn`；其他 v2 地图机型理论上兼容，需自行填对 model

## License

MIT © michaelggr
