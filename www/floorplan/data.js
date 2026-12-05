/* =============================================================
 * 户型数据（单位：米）
 * 平面坐标：x 向右，z 向下（与户型图一致，原点在西-北角）
 * 房间、家具、设备全部集中在这里，改布局只动本文件
 * ============================================================= */

/* ---------- 房间 ----------
 * floor: 地板材质 wood / tile / bath / balcony
 * win:   开窗的外墙方向 n北 s南 e东 w西
 * temp:  该房间温度传感器（没有就回落全屋传感器）
 */
const ROOMS = [
  { id: 'north_balcony', name: '北阳台', x: 0.0, z: 0.0, w: 2.7, d: 1.2,
    floor: 'balcony', win: ['n', 'w'], icon: 'balcony',
    temp: 'sensor.sixwgh_cn_blt_3_1pnstkbnscc00_v1_temperature_p_2_1001',
    devices: [
      { n: '北阳台灯', e: 'light.cxw_cn_1121467468_wyv02_s_2_light', k: 'light' },
      { n: '北阳台窗户', e: 'cover.yeelink_cn_2171061726_crc8_s_2_curtain', k: 'cover' }
    ] },

  { id: 'dining', name: '餐厅', x: 0.0, z: 1.2, w: 2.7, d: 2.5,
    floor: 'wood', win: ['w'], icon: 'table-chair',
    temp: 'sensor.qjiang_cn_blt_3_1n7f0sntk4s01_002_temperature_p_2_1001',
    devices: [
      { n: '餐厅灯', e: 'light.yeelink_cn_1208093606_mbulb3_s_2', k: 'light' },
      { n: '餐厅音箱', e: 'media_player.xiaomi_cn_801245573_l05b', k: 'media' },
      { n: '餐厅窗帘', e: 'cover.dooya_cn_2102339149_dt98_s_2_curtain', k: 'cover' }
    ] },

  { id: 'kitchen', name: '厨房', x: 2.7, z: 0.0, w: 1.8, d: 1.9,
    floor: 'tile', win: ['n'], icon: 'stove',
    temp: 'sensor.xiaomi_cn_2033456684_p1v2_temperature_p_2_11',
    devices: [
      { n: '切洗灯', e: 'light.linp_cn_2171318878_lp2bc_s_2_light', k: 'light' },
      { n: '灶台灯', e: 'light.laig_cn_1157276725_radar_s_2_light', k: 'light' },
      { n: '油烟机灯', e: 'light.xiaomi_cn_828318305_ym2d_s_4_light', k: 'light' },
      { n: '厨房窗户', e: 'cover.czmydz_cn_2112912921_mym1_s_2_curtain', k: 'cover' },
      { n: '厨房音箱', e: 'media_player.xiaomi_cn_289729299_lx05', k: 'media' },
      { n: '燃气热水器', e: 'water_heater.haier_0439cb0c2944_gas_water_heater', k: 'water' }
    ] },

  { id: 'bath1', name: '公卫', x: 4.5, z: 0.0, w: 2.0, d: 1.3,
    floor: 'bath', win: ['n'], icon: 'shower',
    temp: 'sensor.linp_cn_blt_3_1pp8etbm10g00_ks2bb_temperature_p_2_1001',
    devices: [
      { n: '公卫浴霸灯', e: 'light.giot_cn_2007888923_v1ibhw_s_2_light', k: 'light' },
      { n: '公卫窗户', e: 'cover.tld_cn_1186444286_py001_s_2_window_opener', k: 'cover' },
      { n: '公卫音箱', e: 'media_player.xiaomi_cn_289326803_lx05', k: 'media' }
    ] },

  { id: 'bath1_dry', name: '公卫干区', x: 4.5, z: 1.3, w: 2.0, d: 1.1,
    floor: 'bath', win: [], icon: 'mirror',
    temp: 'sensor.yutai_cn_blt_3_1q91in5dl0401_wsd01_temperature_p_2_1001',
    devices: [
      { n: '干区筒射灯', e: 'light.linp_cn_2104679000_ld6bcw_s_2_light', k: 'light' },
      { n: '镜上筒射灯', e: 'light.zbmesh_cn_2143475813_wy0a02_s_2_light', k: 'light' },
      { n: '扫地机器人', e: 'vacuum.xiaomi_cn_1215046992_qv41cn', k: 'vacuum' },
      { n: '总水阀', e: 'cover.linp_cn_2079478044_ec1db_s_2_curtain', k: 'cover' }
    ] },

  { id: 'north_bed', name: '北卧', x: 6.5, z: 0.0, w: 4.6, d: 3.0,
    floor: 'wood', win: ['n', 'e'], icon: 'bed',
    temp: 'sensor.bei_wo_xin_feng_kong_diao_indoor_temperature',
    devices: [
      { n: '北卧灯', e: 'light.jdjz_cn_2108877683_e1prow_s_2_light', k: 'light' },
      { n: '新风空调', e: 'climate.bei_wo_xin_feng_kong_diao', k: 'climate' },
      { n: '北卧窗户', e: 'cover.czmydz_cn_2205343499_mym1_s_2_curtain', k: 'cover' },
      { n: '电风扇', e: 'fan.jipin_cn_2033277764_011_s_2_fan', k: 'fan' },
      { n: '家庭屏', e: 'media_player.xiaomi_cn_865973730_x4b', k: 'media' }
    ] },

  { id: 'bath2', name: '主卫', x: 6.5, z: 3.0, w: 1.3, d: 2.2,
    floor: 'bath', win: ['e'], icon: 'shower',
    temp: 'sensor.linp_cn_blt_3_1ppsrb1744001_ks2bb_temperature_p_2_1001',
    devices: [
      { n: '主卫灯', e: 'light.xiaomi_cn_945142061_v2_s_2_light', k: 'light' },
      { n: '主卫浴霸', e: 'climate.xiaomi_cn_945142061_v2', k: 'climate' },
      { n: '主卫音箱', e: 'media_player.xiaomi_cn_316354768_lx05', k: 'media' }
    ] },

  { id: 'entry', name: '门口', x: 2.7, z: 1.9, w: 1.8, d: 1.8,
    floor: 'tile', win: [], icon: 'door',
    temp: null,
    devices: [
      { n: '快递灯', e: 'light.yeelink_cn_1208037418_mbulb3_s_2', k: 'light' },
      { n: '摄像机指示灯', e: 'light.chuangmi_cn_1076324287_061a01_s_3_indicator_light', k: 'light' }
    ] },

  { id: 'corridor', name: '走廊', x: 4.5, z: 2.4, w: 2.0, d: 2.8,
    floor: 'tile', win: [], icon: 'hallway',
    temp: null,
    devices: [
      { n: '走廊灯组', e: 'light.mijia_cn_group_2080592637245546496_group3_s_2_light', k: 'light' },
      { n: '走廊中间灯', e: 'light.lemesh_cn_1168751194_wy0c15_s_2_light', k: 'light' },
      { n: '人体筒灯', e: 'light.linp_cn_2189377480_ld6bcw_s_2_light', k: 'light' },
      { n: '夕阳灯', e: 'light.zbmesh_cn_2169826771_wy0a02_s_2_light', k: 'light' },
      { n: '次卧门口灯', e: 'light.yeelink_cn_1208308287_mbulb3_s_2', k: 'light' }
    ] },

  { id: 'living', name: '客厅', x: 0.0, z: 3.7, w: 4.5, d: 5.3,
    floor: 'wood', win: ['w'], icon: 'sofa',
    temp: 'sensor.ym001_cn_blt_3_1ng77ce2p0c00_ymwsdj_temperature_p_2_1001',
    devices: [
      { n: '客厅主灯', e: 'light.jdjz_cn_2108814194_e1l96_s_2_light', k: 'light' },
      { n: '客厅空调', e: 'climate.xiaomi_cn_2197292474_rrnh00', k: 'climate' }
    ] },

  { id: 'second_bed', name: '次卧', x: 4.5, z: 5.2, w: 3.3, d: 4.1,
    floor: 'wood', win: ['s', 'e'], icon: 'bed',
    temp: 'sensor.vchon_cn_blt_3_1pghvc18h0o01_mbs20_temperature_p_2_1001',
    devices: [
      { n: '次卧灯', e: 'light.jdjz_cn_2108877860_e1prow_s_2_light', k: 'light' },
      { n: '次卧窗帘', e: 'cover.dooya_cn_2144259251_dt98_s_2_curtain', k: 'cover' },
      { n: '次卧窗户', e: 'cover.czmydz_cn_2205291500_mym1_s_2_curtain', k: 'cover' },
      { n: '次卧音箱', e: 'media_player.xiaomi_cn_419384462_lx5a', k: 'media' }
    ] },

  { id: 'master_bed', name: '主卧', x: 7.8, z: 3.0, w: 3.3, d: 6.3,
    floor: 'wood', win: ['e', 's'], icon: 'bed',
    temp: 'sensor.vchon_cn_blt_3_1pfkjb6r84o00_mbs20_temperature_p_2_1001',
    devices: [
      { n: '主卧灯', e: 'light.jdjz_cn_2108816722_e1prow_s_2_light', k: 'light' },
      { n: '海信空调', e: 'climate.hai_xin_kong_diao_climate', k: 'climate' },
      { n: '主卧窗帘', e: 'cover.dooya_cn_2144191444_dt98_s_2_curtain', k: 'cover' },
      { n: '主卧窗户', e: 'cover.hszn_cn_2160017237_hscl_s_2_curtain', k: 'cover' },
      { n: '主卧衣柜', e: 'cover.yeelink_cn_2171060084_crc8_s_2_curtain', k: 'cover' },
      { n: '投影 JMGO', e: 'media_player.zhu_wo_jmgo_o3_0195_2', k: 'media' }
    ] },

  { id: 'south_balcony', name: '南阳台', x: 0.0, z: 9.0, w: 4.5, d: 1.3,
    floor: 'balcony', win: ['s', 'w'], icon: 'balcony',
    temp: null,
    devices: [
      { n: '南阳台灯', e: 'light.wiing_cn_1186897456_dmsswd_s_2_light', k: 'light' },
      { n: '南阳台布帘', e: 'cover.dooya_cn_2158863686_dt98_s_2_curtain', k: 'cover' },
      { n: '南阳台窗户', e: 'cover.czmydz_cn_2207076325_mym1_s_2_curtain', k: 'cover' }
    ] }
];

/* ---------- 家具 ----------
 * u,v 为房间内西北角起的坐标（米，家具中心点）
 * rot 0/90/180/270，复合家具按这个方向转
 */
const FURNITURE = {
  north_balcony: [
    { t: 'washer', u: 0.55, v: 0.42, w: 0.6, d: 0.62, h: 0.86 },
    { t: 'plant', u: 1.85, v: 0.5, s: 0.9 },
    { t: 'box', u: 2.4, v: 0.35, w: 0.5, d: 0.4, h: 1.6, c: '#c9bda8' }
  ],
  dining: [
    { t: 'table', u: 1.35, v: 1.45, w: 1.4, d: 0.85, h: 0.75, c: '#a87f52' },
    { t: 'chair', u: 0.85, v: 0.95, rot: 180, c: '#c0a37c' },
    { t: 'chair', u: 1.85, v: 0.95, rot: 180, c: '#c0a37c' },
    { t: 'chair', u: 0.85, v: 1.95, rot: 0, c: '#c0a37c' },
    { t: 'chair', u: 1.85, v: 1.95, rot: 0, c: '#c0a37c' },
    { t: 'box', u: 1.35, v: 0.22, w: 2.2, d: 0.4, h: 0.86, c: '#c3a982' }
  ],
  kitchen: [
    { t: 'counter', u: 0.95, v: 0.33, w: 1.78, d: 0.6, h: 0.9 },
    { t: 'counter', u: 0.33, v: 1.02, w: 0.6, d: 1.15, h: 0.9 },
    { t: 'sink', u: 1.35, v: 0.33, w: 0.5, d: 0.44, h: 0.92 },
    { t: 'stove', u: 0.33, v: 1.1, w: 0.5, d: 0.55, h: 0.92 },
    { t: 'fridge', u: 1.5, v: 1.52, w: 0.66, d: 0.66, h: 1.86 }
  ],
  bath1: [
    { t: 'toilet', u: 0.42, v: 0.92, rot: 270 },
    { t: 'glass', u: 1.5, v: 0.66, w: 0.05, d: 1.2, h: 2.0 },
    { t: 'shower', u: 1.62, v: 0.2, w: 0.35, d: 0.3, h: 1.9 }
  ],
  bath1_dry: [
    { t: 'sink', u: 1.42, v: 0.5, w: 0.8, d: 0.5, h: 0.85, rot: 90 },
    { t: 'box', u: 1.85, v: 0.5, w: 0.04, d: 0.75, h: 0.9, y: 1.15, c: '#cdd8dd' },
    { t: 'vacdock', u: 0.42, v: 0.42, w: 0.42, d: 0.42, h: 0.5 }
  ],
  north_bed: [
    { t: 'table', u: 1.25, v: 0.42, w: 1.5, d: 0.6, h: 0.74, c: '#a87f52' },
    { t: 'chair', u: 1.25, v: 1.0, rot: 0, c: '#c0a37c' },
    { t: 'bed', u: 0.7, v: 2.05, w: 1.2, d: 1.9, rot: 0 },
    { t: 'wardrobe', u: 2.34, v: 2.6, w: 0.62, d: 0.85, h: 1.28 },
    { t: 'box', u: 2.3, v: 1.2, w: 0.55, d: 0.8, h: 0.45, c: '#c2ac8c' }
  ],
  bath2: [
    { t: 'sink', u: 0.4, v: 0.72, w: 0.72, d: 0.48, h: 0.85 },
    { t: 'toilet', u: 1.0, v: 0.5, rot: 270 },
    { t: 'glass', u: 0.65, v: 1.82, w: 1.12, d: 0.05, h: 2.0 },
    { t: 'shower', u: 1.05, v: 2.05, w: 0.35, d: 0.25, h: 1.9 },
    { t: 'rug', u: 0.55, v: 1.55, w: 0.7, d: 0.42, c: '#e9e4da' }
  ],
  entry: [
    { t: 'box', u: 1.55, v: 0.55, w: 0.4, d: 1.0, h: 1.1, c: '#c9b696' },
    { t: 'rug', u: 0.9, v: 1.4, w: 1.1, d: 0.7, c: '#e6ddcd' }
  ],
  corridor: [
    { t: 'rug', u: 1.0, v: 1.5, w: 0.9, d: 2.2, c: '#e8e0d2' },
    { t: 'box', u: 1.78, v: 0.95, w: 0.34, d: 1.0, h: 0.8, c: '#bfa885' },
    { t: 'plant', u: 0.32, v: 2.4, s: 0.7 }
  ],
  living: [
    { t: 'rug', u: 1.95, v: 2.75, w: 2.9, d: 2.5, c: '#f0e8d9' },
    { t: 'sofa', u: 0.72, v: 2.75, w: 2.6, d: 0.92, rot: 90, c: '#cbb99c' },
    { t: 'table', u: 2.1, v: 2.75, w: 1.15, d: 0.7, h: 0.38, c: '#a87f52' },
    { t: 'box', u: 4.2, v: 2.75, w: 0.34, d: 2.2, h: 0.42, c: '#b39065' },
    { t: 'tv', u: 4.33, v: 2.75, w: 0.06, d: 1.5, h: 0.82, y: 0.62, rot: 90 },
    { t: 'chair', u: 3.1, v: 1.2, rot: 200, c: '#c0a37c' },
    { t: 'plant', u: 0.45, v: 4.7, s: 1.0 },
    { t: 'lamp', u: 0.42, v: 1.55, h: 1.55 }
  ],
  second_bed: [
    { t: 'bed', u: 0.88, v: 1.35, w: 1.5, d: 2.0, rot: 180 },
    { t: 'box', u: 1.9, v: 0.5, w: 0.45, d: 0.4, h: 0.5, c: '#bfa482' },
    { t: 'wardrobe', u: 2.92, v: 1.7, w: 0.62, d: 1.8, h: 1.28 },
    { t: 'table', u: 2.55, v: 3.5, w: 0.6, d: 1.2, h: 0.74, rot: 270, c: '#a87f52' },
    { t: 'chair', u: 2.0, v: 3.5, rot: 270, c: '#c0a37c' },
    { t: 'rug', u: 1.4, v: 2.6, w: 1.6, d: 1.2, c: '#efe7d7' }
  ],
  master_bed: [
    { t: 'bed', u: 1.7, v: 3.5, w: 1.85, d: 2.05, rot: 180 },
    { t: 'box', u: 0.62, v: 2.55, w: 0.44, d: 0.4, h: 0.5, c: '#bfa482' },
    { t: 'box', u: 2.78, v: 2.55, w: 0.44, d: 0.4, h: 0.5, c: '#bfa482' },
    { t: 'wardrobe', u: 0.35, v: 1.15, w: 0.62, d: 2.0, h: 1.28 },
    { t: 'rug', u: 1.7, v: 4.8, w: 2.3, d: 1.3, c: '#f1e9da' },
    { t: 'table', u: 3.0, v: 5.6, w: 0.5, d: 1.1, h: 0.74, rot: 270, c: '#a87f52' },
    { t: 'plant', u: 0.5, v: 5.95, s: 0.9 }
  ],
  south_balcony: [
    { t: 'plant', u: 0.45, v: 0.6, s: 1.0 },
    { t: 'plant', u: 1.05, v: 0.45, s: 0.75 },
    { t: 'chair', u: 3.3, v: 0.7, rot: 200, c: '#c0a37c' },
    { t: 'table', u: 2.7, v: 0.65, w: 0.45, d: 0.45, h: 0.5, c: '#b79671' },
    { t: 'plant', u: 4.1, v: 0.65, s: 0.85 }
  ]
};

/* ---------- 环境 / 全局实体 ---------- */
const ENV = {
  temp: 'sensor.zm1_b0f8931ee681_temperature',
  humidity: 'sensor.zm1_b0f8931ee681_humidity',
  pm25: 'sensor.zm1_b0f8931ee681_pm25',
  pm10: null,
  hcho: 'sensor.zm1_b0f8931ee681_hcho',
  co2: 'sensor.shuse_cn_blt_3_1pjvmtkk10k01_ss006_co2_density_p_3_1029',
  tvoc: 'sensor.shuse_cn_blt_3_1pjvmtkk10k01_ss006_tvoc_density_p_3_1031',
  history: 'sensor.zm1_b0f8931ee681_temperature',  // 24 小时曲线用的实体
  weather: 'weather.forecast_home_assistant',
  outdoorTemp: 'sensor.sixwgh_cn_blt_3_1pnstkbnscc00_v1_temperature_p_2_1001',
  vacuum: 'vacuum.xiaomi_cn_1215046992_qv41cn',
  vacuumPos: 'sensor.xiaomi_cn_1215046992_qv41cn_vacuum_position_p_10_4',
  vacuumBattery: 'sensor.xiaomi_cn_1215046992_qv41cn_battery_level_p_3_1',
  vacuumCharging: 'sensor.xiaomi_cn_1215046992_qv41cn_charging_state_p_3_2',
  lockEvent: 'event.xiaomi_cn_1193698148_s1_lock_event_e_2_1020',
  lockBattery: 'sensor.xiaomi_cn_1193698148_s1_battery_level_p_6_1003',
  occupancy: 'sensor.ainice_cn_919824629_bt_occupancy_status_p_2_1',
  allLights: 'light.mijia_cn_group_2111912980119552000_group3_s_2_light',
  // 扫地机实测：房间清单 + 地毯区域（用来校正户型里的地毯/房间状态）
  vacuumRoomInfo: 'sensor.xiaomi_cn_1215046992_qv41cn_room_information_p_2_16',
  vacuumCarpet: 'sensor.xiaomi_cn_1215046992_qv41cn_map_carpet_info_p_23_3',
  vacuum: 'vacuum.xiaomi_cn_1215046992_qv41cn',
  vacuumPos: 'sensor.xiaomi_cn_1215046992_qv41cn_vacuum_position_p_10_4'
};
