"""小米扫地机轨迹同步：常量定义。"""

DOMAIN = 'xiaomi_vacuum_trail'

# 轮询间隔（秒）。云端接口按次计费，2 秒以下没意义
DEFAULT_INTERVAL = 4
# 默认读 vacuum-map 服务（siid 10）的机器人当前位置（piid 4）
DEFAULT_SIID = 10
DEFAULT_PIID = 4

# 清扫状态（HA vacuum 实体的 state）——只有这些状态才值得去拉坐标
ACTIVE_STATES = {'cleaning', 'returning'}

# 保留最近几次轨迹 / 单次最多点位数
MAX_TRACKS = 5
MAX_POINTS = 6000

STORAGE_VERSION = 1

CONF_DID = 'did'
CONF_VACUUM = 'vacuum_entity'
CONF_INTERVAL = 'interval'
CONF_SIID = 'siid'
CONF_PIID = 'piid'
# 米家账号/设备参数（可选，也可写入 _vac/credentials.json）
CONF_MODEL = 'model'
CONF_UID = 'uid'
CONF_USER = 'user'
CONF_PWD = 'password'
