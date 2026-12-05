/* =============================================================
 * 首页数据：导航、环境条、灯光、家中此刻、家电
 * ============================================================= */

const NAV = [
  { txt: '首页', href: '#top', icon: 'home', on: true },
  { txt: '房间', href: '/lovelace/floorplan', icon: 'rooms', top: true },
  { txt: '设备', href: '#apps', icon: 'devices' },
  { txt: '能源', href: '/lovelace/power-stats', icon: 'energy', top: true }
];

/* 家电主清单：按真实存在的设备实体维护，只放"家电"，灯光/窗帘/传感器归入各自控制页。
 * kind 决定状态文案的格式化方式：text 原样 / number 数值+单位 / climate 空调 / media 播放 /
 * onoff 开关 / vacuum 扫地机 / printer 打印机。view 有值时点击直达对应视图。 */
const APPLIANCES = [
  { n: '南阳台洗衣机', icon: 'washer', e: 'sensor.mibx5_cn_2150251760_f83_status_p_2_2', k: '运行状态', kind: 'text' },
  { n: '冰箱',         icon: 'fridge', e: 'number.54133572_currentcoldstoragetempc', k: '冷藏实时温度', unit: '°C', kind: 'number' },
  { n: '海信空调',     icon: 'ac',     e: 'climate.hai_xin_kong_diao_climate', k: '空调状态', kind: 'climate' },
  { n: '扫地机器人',   icon: 'vacuum', e: 'vacuum.xiaomi_cn_1215046992_qv41cn', k: '清扫状态', kind: 'vacuum', view: '/lovelace/vacuum' },
  { n: '客厅空调',     icon: 'ac',     e: 'climate.xiaomi_cn_2197292474_rrnh00', k: '空调状态', kind: 'climate' },
  { n: '燃气热水器',   icon: 'waterheater', e: 'water_heater.haier_0439cb0c2944_gas_water_heater', k: '热水状态', kind: 'onoff' },
  { n: '电风扇',       icon: 'fan',    e: 'fan.jipin_cn_2033277764_011_s_2_fan', k: '风扇状态', kind: 'onoff' },
  { n: '主卧投影',     icon: 'tv',     e: 'media_player.zhu_wo_jmgo_o3_0195_2', k: '播放状态', kind: 'media' },
  { n: '3D 打印机',    icon: 'printer', e: 'sensor.a1mini_0300aa5a1600497_print_status', k: '打印状态', kind: 'text', view: '/lovelace/printer-room' },
  { n: '主卧音箱',     icon: 'speaker', e: 'media_player.xiaomi_cn_338143536_lx5a', k: '播放状态', kind: 'media' },
  { n: '次卧音箱',     icon: 'speaker', e: 'media_player.xiaomi_cn_419384462_lx5a', k: '播放状态', kind: 'media' },
  { n: '北卧家庭屏',   icon: 'speaker', e: 'media_player.xiaomi_cn_865973730_x4b', k: '播放状态', kind: 'media' },
  { n: '餐厅音箱',     icon: 'speaker', e: 'media_player.xiaomi_cn_801245573_l05b', k: '播放状态', kind: 'media' },
  { n: '厨房音箱',     icon: 'speaker', e: 'media_player.xiaomi_cn_289729299_lx05', k: '播放状态', kind: 'media' },
  { n: '主卫音箱',     icon: 'speaker', e: 'media_player.xiaomi_cn_316354768_lx05', k: '播放状态', kind: 'media' },
  { n: '公卫音箱',     icon: 'speaker', e: 'media_player.xiaomi_cn_289326803_lx05', k: '播放状态', kind: 'media' },
  { n: '主卫浴霸',     icon: 'bath',   e: 'climate.xiaomi_cn_945142061_v2', k: '浴霸状态', kind: 'climate' },
  { n: '新风空调',     icon: 'ac',     e: 'climate.bei_wo_xin_feng_kong_diao', k: '空调状态', kind: 'climate' },
  { n: '客厅电脑',     icon: 'computer', e: 'switch.ke_ting_dian_nao', k: '电源状态', kind: 'onoff' }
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
  'light.hszn_cn_2160017237_hscl_s_5_ambient_light': { brightness: 153, color_temp_kelvin: 4000 }
};

const LIGHTS = [
  { n: '客厅主灯', e: 'light.jdjz_cn_2108814194_e1l96_s_2_light' },
  { n: '餐厅灯', e: 'light.yeelink_cn_1208093606_mbulb3_s_2' },
  { n: '主卧灯', e: 'light.jdjz_cn_2108816722_e1prow_s_2_light' },
  { n: '北卧灯', e: 'light.jdjz_cn_2108877683_e1prow_s_2_light' },
  // 主卧灯带 = 主卧窗户氛围灯（hscl 氛围灯控制器），替换不常用的厨房切洗灯
  { n: '主卧灯带', e: 'light.hszn_cn_2160017237_hscl_s_5_ambient_light' },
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

/* 首页默认展示的常用家电：从家电主清单取前 4 个，保持单一数据源 */
const APPS = APPLIANCES.slice(0, 4);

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
  'light.hszn_cn_2160017237_hscl_s_5_ambient_light': 'on',
  'light.mijia_cn_group_2080592637245546496_group3_s_2_light': 'off',
  'light.wiing_cn_1186897456_dmsswd_s_2_light': 'off',
  'media_player.zhu_wo_jmgo_o3_0195_2': 'idle',
  'vacuum.xiaomi_cn_1215046992_qv41cn': 'docked',
  'sensor.xiaomi_cn_1215046992_qv41cn_battery_level_p_3_1': '100',
  'sensor.mibx5_cn_2150251760_f83_status_p_2_2': '已关机',
  'event.xiaomi_cn_1193698148_s1_lock_event_e_2_1020': '2026-12-04T09:49:59.875+00:00',
  'number.54133572_currentcoldstoragetempc': '8.8',
  'climate.hai_xin_kong_diao_climate': 'off',
  'climate.xiaomi_cn_2197292474_rrnh00': 'off',
  'climate.xiaomi_cn_945142061_v2': 'off',
  'climate.bei_wo_xin_feng_kong_diao': 'off',
  'water_heater.haier_0439cb0c2944_gas_water_heater': 'gas',
  'fan.jipin_cn_2033277764_011_s_2_fan': 'off',
  'sensor.a1mini_0300aa5a1600497_print_status': 'offline',
  'media_player.xiaomi_cn_338143536_lx5a': 'paused',
  'media_player.xiaomi_cn_419384462_lx5a': 'paused',
  'media_player.xiaomi_cn_865973730_x4b': 'idle',
  'media_player.xiaomi_cn_801245573_l05b': 'on',
  'media_player.xiaomi_cn_289729299_lx05': 'idle',
  'media_player.xiaomi_cn_316354768_lx05': 'idle',
  'media_player.xiaomi_cn_289326803_lx05': 'idle',
  'switch.ke_ting_dian_nao': 'on'
};
