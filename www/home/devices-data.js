/* =============================================================
 * 全部设备页数据：按类别分组，覆盖家里所有可控设备（真实实体）。
 * 每类 cat 对应页面顶部的筛选 chip；kind 决定状态文案格式。
 * ============================================================= */

const DEVICE_GROUPS = [
  { cat: '家电', title: '大家电', items: [
    { n: '南阳台洗衣机', icon: 'washer', e: 'sensor.mibx5_cn_2150251760_f83_status_p_2_2', k: '运行状态', kind: 'text' },
    { n: '冰箱', icon: 'fridge', e: 'number.54133572_currentcoldstoragetempc', k: '冷藏实时温度', unit: '°C', kind: 'number', view: '/lovelace/fridge' },
    { n: '扫地机器人', icon: 'vacuum', e: 'vacuum.xiaomi_cn_1215046992_qv41cn', k: '清扫状态', kind: 'vacuum', view: '/lovelace/vacuum' },
    { n: '3D 打印机', icon: 'printer', e: 'sensor.a1mini_0300aa5a1600497_print_status', k: '打印状态', kind: 'text', view: '/lovelace/printer-room' },
    { n: '燃气热水器', icon: 'waterheater', e: 'water_heater.haier_0439cb0c2944_gas_water_heater', k: '热水状态', kind: 'onoff' }
  ]},
  { cat: '家电', title: '环境电器', items: [
    { n: '海信空调', icon: 'ac', e: 'climate.hai_xin_kong_diao_climate', k: '空调状态', kind: 'climate' },
    { n: '客厅空调', icon: 'ac', e: 'climate.xiaomi_cn_2197292474_rrnh00', k: '空调状态', kind: 'climate' },
    { n: '主卫浴霸', icon: 'bath', e: 'climate.xiaomi_cn_945142061_v2', k: '浴霸状态', kind: 'climate' },
    { n: '新风空调', icon: 'ac', e: 'climate.bei_wo_xin_feng_kong_diao', k: '空调状态', kind: 'climate' },
    { n: '电风扇', icon: 'fan', e: 'fan.jipin_cn_2033277764_011_s_2_fan', k: '风扇状态', kind: 'onoff' },
    { n: '客厅电脑', icon: 'computer', e: 'switch.ke_ting_dian_nao', k: '电源状态', kind: 'onoff' }
  ]},
  { cat: '影音', title: '影音娱乐', items: [
    { n: '主卧投影', icon: 'tv', e: 'media_player.zhu_wo_jmgo_o3_0195_2', k: '播放状态', kind: 'media' },
    { n: '主卧音箱', icon: 'speaker', e: 'media_player.xiaomi_cn_338143536_lx5a', k: '播放状态', kind: 'media' },
    { n: '次卧音箱', icon: 'speaker', e: 'media_player.xiaomi_cn_419384462_lx5a', k: '播放状态', kind: 'media' },
    { n: '北卧家庭屏', icon: 'speaker', e: 'media_player.xiaomi_cn_865973730_x4b', k: '播放状态', kind: 'media' },
    { n: '餐厅音箱', icon: 'speaker', e: 'media_player.xiaomi_cn_801245573_l05b', k: '播放状态', kind: 'media' },
    { n: '厨房音箱', icon: 'speaker', e: 'media_player.xiaomi_cn_289729299_lx05', k: '播放状态', kind: 'media' },
    { n: '主卫音箱', icon: 'speaker', e: 'media_player.xiaomi_cn_316354768_lx05', k: '播放状态', kind: 'media' },
    { n: '公卫音箱', icon: 'speaker', e: 'media_player.xiaomi_cn_289326803_lx05', k: '播放状态', kind: 'media' }
  ]},
  { cat: '窗帘', title: '窗帘 / 开窗器', items: [
    { n: '主卧窗帘', icon: 'curtain', e: 'cover.dooya_cn_2144191444_dt98_s_2_curtain', k: '窗帘状态', kind: 'cover' },
    { n: '主卧窗户', icon: 'curtain', e: 'cover.hszn_cn_2160017237_hscl_s_2_curtain', k: '窗帘状态', kind: 'cover' },
    { n: '主卧衣柜', icon: 'curtain', e: 'cover.yeelink_cn_2171060084_crc8_s_2_curtain', k: '窗帘状态', kind: 'cover' },
    { n: '次卧窗帘', icon: 'curtain', e: 'cover.dooya_cn_2144259251_dt98_s_2_curtain', k: '窗帘状态', kind: 'cover' },
    { n: '次卧窗户', icon: 'curtain', e: 'cover.czmydz_cn_2205291500_mym1_s_2_curtain', k: '窗帘状态', kind: 'cover' },
    { n: '北卧窗户', icon: 'curtain', e: 'cover.czmydz_cn_2205343499_mym1_s_2_curtain', k: '窗帘状态', kind: 'cover' },
    { n: '餐厅窗帘', icon: 'curtain', e: 'cover.dooya_cn_2102339149_dt98_s_2_curtain', k: '窗帘状态', kind: 'cover' },
    { n: '厨房窗户', icon: 'curtain', e: 'cover.czmydz_cn_2112912921_mym1_s_2_curtain', k: '窗帘状态', kind: 'cover' },
    { n: '南阳台布帘', icon: 'curtain', e: 'cover.dooya_cn_2158863686_dt98_s_2_curtain', k: '窗帘状态', kind: 'cover' },
    { n: '南阳台窗户', icon: 'curtain', e: 'cover.czmydz_cn_2207076325_mym1_s_2_curtain', k: '窗帘状态', kind: 'cover' },
    { n: '北阳台窗户', icon: 'curtain', e: 'cover.yeelink_cn_2171061726_crc8_s_2_curtain', k: '窗帘状态', kind: 'cover' },
    { n: '公卫窗户', icon: 'curtain', e: 'cover.tld_cn_1186444286_py001_s_2_window_opener', k: '开窗器状态', kind: 'cover' },
    { n: '总水阀', icon: 'valve', e: 'cover.linp_cn_2079478044_ec1db_s_2_curtain', k: '阀门状态', kind: 'cover' }
  ]},
  { cat: '灯光', title: '全屋灯光', items: [
    { n: '客厅主灯', icon: 'bulb', e: 'light.jdjz_cn_2108814194_e1l96_s_2_light', k: '灯光', kind: 'onoff' },
    { n: '餐厅灯', icon: 'bulb', e: 'light.yeelink_cn_1208093606_mbulb3_s_2', k: '灯光', kind: 'onoff' },
    { n: '主卧灯', icon: 'bulb', e: 'light.jdjz_cn_2108816722_e1prow_s_2_light', k: '灯光', kind: 'onoff' },
    { n: '主卧灯带', icon: 'bulb', e: 'light.hszn_cn_2160017237_hscl_s_5_ambient_light', k: '灯光', kind: 'onoff' },
    { n: '次卧灯', icon: 'bulb', e: 'light.jdjz_cn_2108877860_e1prow_s_2_light', k: '灯光', kind: 'onoff' },
    { n: '北卧灯', icon: 'bulb', e: 'light.jdjz_cn_2108877683_e1prow_s_2_light', k: '灯光', kind: 'onoff' },
    { n: '全屋灯光', icon: 'bulb', e: 'light.mijia_cn_group_2111912980119552000_group3_s_2_light', k: '灯组', kind: 'onoff' }
  ]},
  { cat: '安防', title: '摄像头 / 门锁', items: [
    { n: '门口摄像头', icon: 'camera', e: 'event.xiaomi_cn_1193698148_s1_lock_event_e_2_1020', k: '最近事件', kind: 'text', view: '/lovelace/camera' },
    { n: '打印机摄像头', icon: 'camera', e: 'camera.da_yin_ji_kong_jian_a1mini_0300aa5a1600497_camera', k: '画面状态', kind: 'media' },
    { n: '电脑画面', icon: 'camera', e: 'camera.dian_nao_hua_mian', k: '画面状态', kind: 'media' }
  ]}
];

const DEVICE_CATS = ['全部', '家电', '影音', '窗帘', '灯光', '安防'];

/* 独立打开时的兜底状态 */
const DEMO_DEVICES = {
  'sensor.mibx5_cn_2150251760_f83_status_p_2_2': '已关机',
  'number.54133572_currentcoldstoragetempc': '8.8',
  'vacuum.xiaomi_cn_1215046992_qv41cn': 'docked',
  'sensor.a1mini_0300aa5a1600497_print_status': 'offline',
  'water_heater.haier_0439cb0c2944_gas_water_heater': 'gas',
  'climate.hai_xin_kong_diao_climate': 'off',
  'climate.xiaomi_cn_2197292474_rrnh00': 'off',
  'climate.xiaomi_cn_945142061_v2': 'off',
  'climate.bei_wo_xin_feng_kong_diao': 'off',
  'fan.jipin_cn_2033277764_011_s_2_fan': 'off',
  'switch.ke_ting_dian_nao': 'on',
  'media_player.zhu_wo_jmgo_o3_0195_2': 'idle',
  'media_player.xiaomi_cn_338143536_lx5a': 'paused',
  'media_player.xiaomi_cn_419384462_lx5a': 'paused',
  'media_player.xiaomi_cn_865973730_x4b': 'idle',
  'media_player.xiaomi_cn_801245573_l05b': 'on',
  'media_player.xiaomi_cn_289729299_lx05': 'idle',
  'media_player.xiaomi_cn_316354768_lx05': 'idle',
  'media_player.xiaomi_cn_289326803_lx05': 'idle',
  'camera.da_yin_ji_kong_jian_a1mini_0300aa5a1600497_camera': 'streaming',
  'camera.dian_nao_hua_mian': 'idle',
  'event.xiaomi_cn_1193698148_s1_lock_event_e_2_1020': '2026-12-04T09:49:59.875+00:00'
};
