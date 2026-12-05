/* =============================================================
 * 首页数据：导航、环境条、灯光、家中此刻、家电
 * ============================================================= */

const NAV = [
  { txt: '首页', href: '#top', icon: 'home', on: true },
  { txt: '房间', href: '/lovelace/floorplan', icon: 'rooms', top: true },
  { txt: '设备', href: '#apps', icon: 'devices' },
  { txt: '能源', href: '/lovelace/power-stats', icon: 'energy', top: true }
];

/* "展开全部"用的设备清单：只列真实存在的实体，点击可看详情/控制 */
const ALL_APPS = [
  { n: '门口摄像头', icon: 'doorcam', e: 'event.xiaomi_cn_1193698148_s1_lock_event_e_2_1020', k: '最近事件' },
  { n: '扫地机器人', icon: 'vacuum', e: 'vacuum.xiaomi_cn_1215046992_qv41cn', k: '清扫控制', view: '/lovelace/vacuum' },
  { n: '主卧投影', icon: 'tv', e: 'media_player.zhu_wo_jmgo_o3_0195_2', k: '播放状态' },
  { n: '海尔洗衣机', icon: 'washer', e: 'sensor.mibx5_cn_2150251760_f83_status_p_2_2', k: '运行状态' },
  { n: '客厅主灯', icon: 'bulb', e: 'light.jdjz_cn_2108814194_e1l96_s_2_light', k: '灯光' },
  { n: '餐厅灯', icon: 'bulb', e: 'light.yeelink_cn_1208093606_mbulb3_s_2', k: '灯光' },
  { n: '走廊灯组', icon: 'bulb', e: 'light.mijia_cn_group_2080592637245546496_group3_s_2_light', k: '灯光' },
  { n: '南阳台灯', icon: 'bulb', e: 'light.wiing_cn_1186897456_dmsswd_s_2_light', k: '灯光' },
  { n: '室内温度', icon: 'devices', e: 'sensor.zm1_b0f8931ee681_temperature', k: '环境监测' },
  { n: '门锁事件', icon: 'doorcam', e: 'event.xiaomi_cn_1193698148_s1_lock_event_e_2_1020', k: '开门记录' }
];

/* 环境条：没有的传感器会自动跳过 */
const ENV_ITEMS = [
  { k: '温度', e: 'sensor.zm1_b0f8931ee681_temperature', unit: '°C', digits: 1 },
  { k: '湿度', e: 'sensor.zm1_b0f8931ee681_humidity', unit: '%', digits: 0 },
  { k: 'PM2.5', e: 'sensor.zm1_b0f8931ee681_pm25', unit: '', digits: 0 },
  { k: '甲醛', e: 'sensor.zm1_b0f8931ee681_hcho', unit: '', digits: 3 },
  { k: 'CO2', e: 'sensor.shuse_cn_blt_3_1pjvmtkk10k01_ss006_co2_density_p_3_1029', unit: '', digits: 0 },
  { k: 'VOC', e: 'sensor.shuse_cn_blt_3_1pjvmtkk10k01_ss006_tvoc_density_p_3_1031', unit: '', digits: 1 },
  { k: '室外', e: 'sensor.sixwgh_cn_blt_3_1pnstkbnscc00_v1_temperature_p_2_1001', unit: '°C', digits: 1 }
];

const DEMO_ATTRS = {
  'light.jdjz_cn_2108816722_e1prow_s_2_light': { brightness: 255, color_temp_kelvin: 2700 },
  'light.jdjz_cn_2108877683_e1prow_s_2_light': { brightness: 216, color_temp_kelvin: 3000 },
  'light.linp_cn_2171318878_lp2bc_s_2_light': { brightness: 153, color_temp_kelvin: 4000 }
};

const LIGHTS = [
  { n: '客厅主灯', e: 'light.jdjz_cn_2108814194_e1l96_s_2_light' },
  { n: '餐厅灯', e: 'light.yeelink_cn_1208093606_mbulb3_s_2' },
  { n: '主卧灯', e: 'light.jdjz_cn_2108816722_e1prow_s_2_light' },
  { n: '北卧灯', e: 'light.jdjz_cn_2108877683_e1prow_s_2_light' },
  { n: '厨房切洗灯', e: 'light.linp_cn_2171318878_lp2bc_s_2_light' },
  { n: '次卧灯', e: 'light.jdjz_cn_2108877860_e1prow_s_2_light' },
  { n: '走廊灯组', e: 'light.mijia_cn_group_2080592637245546496_group3_s_2_light' },
  { n: '南阳台灯', e: 'light.wiing_cn_1186897456_dmsswd_s_2_light' }
];

const NOW = [
  {
    n: '主卧投影', e: 'media_player.zhu_wo_jmgo_o3_0195_2', icon: 'tv',
    map: { on: '播放中', playing: '播放中', idle: '待机', paused: '已暂停', off: '已关机' }
  },
  { n: '扫地机器人', e: 'vacuum.xiaomi_cn_1215046992_qv41cn', icon: 'vacuum',
    map: { docked: '在充电座充电', cleaning: '清扫中', returning: '回充中', idle: '待机', paused: '已暂停' } }
];

const APPS = [
  {
    n: '门口摄像头', icon: 'doorcam', k: '最近事件',
    e: 'event.xiaomi_cn_1193698148_s1_lock_event_e_2_1020', kind: 'time',
    tags: [{ t: '实时', href: '/lovelace/camera' }, { t: '录像', href: '/lovelace/camera' }]
  },
  {
    n: '扫地机器人', icon: 'vacuum', k: '电量',
    e: 'sensor.xiaomi_cn_1215046992_qv41cn_battery_level_p_3_1', unit: '%', kind: 'number',
    tags: [{ t: '实时画面', href: '/lovelace/vacuum' }]
  },
  {
    n: '主卧投影', icon: 'tv', k: '状态',
    e: 'media_player.zhu_wo_jmgo_o3_0195_2', kind: 'media'
  },
  {
    n: '海尔洗衣机', icon: 'washer', k: '状态',
    e: 'sensor.mibx5_cn_2150251760_f83_status_p_2_2', kind: 'text'
  }
];

/* demo 值（脱离 HA 打开时用） */
const DEMO = {
  'sensor.zm1_b0f8931ee681_temperature': '20.1',
  'sensor.zm1_b0f8931ee681_humidity': '81.5',
  'sensor.zm1_b0f8931ee681_pm25': '33',
  'sensor.zm1_b0f8931ee681_hcho': '0.05',
  'sensor.sixwgh_cn_blt_3_1pnstkbnscc00_v1_temperature_p_2_1001': '25.5',
  'light.jdjz_cn_2108814194_e1l96_s_2_light': 'off',
  'light.yeelink_cn_1208093606_mbulb3_s_2': 'off',
  'light.jdjz_cn_2108816722_e1prow_s_2_light': 'on',
  'light.jdjz_cn_2108877683_e1prow_s_2_light': 'on',
  'light.jdjz_cn_2108877860_e1prow_s_2_light': 'off',
  'light.linp_cn_2171318878_lp2bc_s_2_light': 'on',
  'light.mijia_cn_group_2080592637245546496_group3_s_2_light': 'off',
  'light.wiing_cn_1186897456_dmsswd_s_2_light': 'off',
  'media_player.zhu_wo_jmgo_o3_0195_2': 'idle',
  'vacuum.xiaomi_cn_1215046992_qv41cn': 'docked',
  'sensor.xiaomi_cn_1215046992_qv41cn_battery_level_p_3_1': '100',
  'sensor.mibx5_cn_2150251760_f83_status_p_2_2': '已关机',
  'event.xiaomi_cn_1193698148_s1_lock_event_e_2_1020': '2026-12-04T09:49:59.875+00:00'
};
