/* =============================================================
 * 全部设备页数据：按类别分组，覆盖家里所有可控设备（真实实体）。
 * 分类原则：家电 = 家用电器；灯光/影音/窗帘/安防/插座各自独立，互不混入。
 * 每类 cat 对应页面顶部的筛选 chip；kind 决定状态文案格式。
 * ============================================================= */

const DEVICE_GROUPS = [
  // ---------- 家电：大家电 ----------
  { cat: '家电', title: '大家电', items: [
    { n: '南阳台洗衣机', icon: 'washer', e: 'sensor.mibx5_cn_2150251760_f83_status_p_2_2', k: '运行状态', kind: 'text' },
    { n: '冰箱', icon: 'fridge', e: 'number.54133572_currentcoldstoragetempc', k: '冷藏实时温度', unit: '°C', kind: 'number', view: '/lovelace/fridge' },
    { n: '洗碗机', icon: 'dishwasher', e: 'sensor.viomi_cn_239570844_m02_status_p_2_2', k: '运行状态', kind: 'text' },
    { n: '扫地机器人', icon: 'vacuum', e: 'vacuum.xiaomi_cn_1215046992_qv41cn', k: '清扫状态', kind: 'vacuum', view: '/lovelace/vacuum' },
    { n: '燃气热水器', icon: 'waterheater', e: 'water_heater.haier_0439cb0c2944_gas_water_heater', k: '热水状态', kind: 'onoff' }
  ]},
  // ---------- 家电：环境电器 ----------
  { cat: '家电', title: '环境电器', items: [
    { n: '海信空调', icon: 'ac', e: 'climate.hai_xin_kong_diao_climate', k: '空调状态', kind: 'climate' },
    { n: '客厅空调', icon: 'ac', e: 'climate.xiaomi_cn_2197292474_rrnh00', k: '空调状态', kind: 'climate' },
    { n: '北卧空调', icon: 'ac', e: 'climate.bei_wo_xin_feng_kong_diao', k: '空调状态', kind: 'climate' },
    { n: '主卫浴霸', icon: 'bath', e: 'climate.xiaomi_cn_945142061_v2', k: '浴霸状态', kind: 'climate' },
    { n: '公卫浴霸', icon: 'bath', e: 'switch.giot_cn_2007888923_v1ibhw_heating_p_4_6', k: '取暖状态', kind: 'onoff' },
    { n: '电风扇', icon: 'fan', e: 'fan.jipin_cn_2033277764_011_s_2_fan', k: '风扇状态', kind: 'onoff' },
    { n: '取暖器', icon: 'heater', e: 'switch.giot_cn_1162898415_v8icm_on_p_2_1', k: '电源状态', kind: 'onoff' },
    { n: '新风系统', icon: 'fan', e: 'fan.za1_b0f8932cb0ca', k: '运行状态', kind: 'onoff' }
  ]},
  // ---------- 家电：厨房电器 ----------
  { cat: '家电', title: '厨房电器', items: [
    { n: '油烟机', icon: 'hood', e: 'switch.xiaomi_cn_828318305_ym2d_on_p_2_1', k: '电源状态', kind: 'onoff' },
    { n: '微波炉', icon: 'microwave', e: 'switch.yutai_cn_1207440199_fsov8m_on_p_2_1', k: '电源状态', kind: 'onoff' },
    { n: '养生壶', icon: 'kettle', e: 'sensor.xiaomi_cn_2033456684_p1v2_status_p_2_1', k: '运行状态', kind: 'text' },
    { n: '餐厅破壁机', icon: 'kettle', e: 'sensor.xiaomi_cn_2150973216_dems2_status_p_2_1', k: '运行状态', kind: 'text' },
    { n: '暖菜板', icon: 'cooktop', e: 'switch.yutai_cn_1188283710_fsov7m_on_p_2_1', k: '电源状态', kind: 'onoff' },
    { n: '电饼铛', icon: 'cooktop', e: 'switch.yutai_cn_1207443937_fsov8m_on_p_2_1', k: '电源状态', kind: 'onoff' },
    { n: '空气炸锅', icon: 'oven', e: 'switch.yutai_cn_1207441186_fsov8m_on_p_2_1', k: '电源状态', kind: 'onoff' }
  ]},
  // ---------- 家电：智能床 ----------
  { cat: '家电', title: '智能家具', items: [
    { n: '智能床', icon: 'bed', e: 'select.enwo_cn_2176779583_ec302_mode_p_2_4', k: '当前模式', kind: 'text' }
  ]},
  // ---------- 影音数码 ----------
  { cat: '影音', title: '影音数码', items: [
    { n: '3D 打印机', icon: 'printer', e: 'sensor.a1mini_0300aa5a1600497_print_status', k: '打印状态', kind: 'text', view: '/lovelace/printer-room' },
    { n: '客厅电脑', icon: 'computer', e: 'switch.ke_ting_dian_nao', k: '电源状态', kind: 'onoff' },
    { n: '主卧投影', icon: 'tv', e: 'media_player.zhu_wo_jmgo_o3_0195_2', k: '播放状态', kind: 'media' },
    { n: '卧室电视', icon: 'tv', e: 'switch.jmgo_cn_2247704267_t910co_mute_p_4_2', k: '电源状态', kind: 'onoff' },
    { n: '主卧音箱', icon: 'speaker', e: 'media_player.xiaomi_cn_338143536_lx5a', k: '播放状态', kind: 'media' },
    { n: '次卧音箱', icon: 'speaker', e: 'media_player.xiaomi_cn_419384462_lx5a', k: '播放状态', kind: 'media' },
    { n: '北卧家庭屏', icon: 'speaker', e: 'media_player.xiaomi_cn_865973730_x4b', k: '播放状态', kind: 'media' },
    { n: '餐厅音箱', icon: 'speaker', e: 'media_player.xiaomi_cn_801245573_l05b', k: '播放状态', kind: 'media' },
    { n: '厨房音箱', icon: 'speaker', e: 'media_player.xiaomi_cn_289729299_lx05', k: '播放状态', kind: 'media' },
    { n: '主卫音箱', icon: 'speaker', e: 'media_player.xiaomi_cn_316354768_lx05', k: '播放状态', kind: 'media' },
    { n: '公卫音箱', icon: 'speaker', e: 'media_player.xiaomi_cn_289326803_lx05', k: '播放状态', kind: 'media' }
  ]},
  // ---------- 窗帘 / 开窗 / 阀门 ----------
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
  // ---------- 灯光：全屋真实照明灯（与全部灯光页一致） ----------
  { cat: '灯光', title: '全屋灯光', items: [
    { n: '客厅主灯', icon: 'bulb', e: 'light.jdjz_cn_2108814194_e1l96_s_2_light', k: '灯光', kind: 'onoff' },
    { n: '餐厅灯', icon: 'bulb', e: 'light.yeelink_cn_1208093606_mbulb3_s_2', k: '灯光', kind: 'onoff' },
    { n: '主卧灯', icon: 'bulb', e: 'light.jdjz_cn_2108816722_e1prow_s_2_light', k: '灯光', kind: 'onoff' },
    { n: '主卧灯带', icon: 'bulb', e: 'light.hszn_cn_2160017237_hscl_s_5_ambient_light', k: '灯光', kind: 'onoff' },
    { n: '次卧灯', icon: 'bulb', e: 'light.jdjz_cn_2108877860_e1prow_s_2_light', k: '灯光', kind: 'onoff' },
    { n: '北卧灯', icon: 'bulb', e: 'light.jdjz_cn_2108877683_e1prow_s_2_light', k: '灯光', kind: 'onoff' },
    { n: '厨房切洗灯', icon: 'bulb', e: 'light.linp_cn_2171318878_lp2bc_s_2_light', k: '灯光', kind: 'onoff' },
    { n: '厨房灶台灯', icon: 'bulb', e: 'light.laig_cn_1157276725_radar_s_2_light', k: '灯光', kind: 'onoff' },
    { n: '油烟机灯', icon: 'bulb', e: 'light.xiaomi_cn_828318305_ym2d_s_4_light', k: '灯光', kind: 'onoff' },
    { n: '公卫干区筒射灯', icon: 'bulb', e: 'light.linp_cn_2104679000_ld6bcw_s_2_light', k: '灯光', kind: 'onoff' },
    { n: '公卫镜前筒射灯', icon: 'bulb', e: 'light.zbmesh_cn_2143475813_wy0a02_s_2_light', k: '灯光', kind: 'onoff' },
    { n: '公卫浴霸灯', icon: 'bulb', e: 'light.giot_cn_2007888923_v1ibhw_s_2_light', k: '灯光', kind: 'onoff' },
    { n: '主卫浴霸灯', icon: 'bulb', e: 'light.xiaomi_cn_945142061_v2_s_2_light', k: '灯光', kind: 'onoff' },
    { n: '南阳台灯', icon: 'bulb', e: 'light.wiing_cn_1186897456_dmsswd_s_2_light', k: '灯光', kind: 'onoff' },
    { n: '北阳台灯', icon: 'bulb', e: 'light.cxw_cn_1121467468_wyv02_s_2_light', k: '灯光', kind: 'onoff' },
    { n: '走廊中间灯', icon: 'bulb', e: 'light.lemesh_cn_1168751194_wy0c15_s_2_light', k: '灯光', kind: 'onoff' },
    { n: '走廊次卧门口灯', icon: 'bulb', e: 'light.yeelink_cn_1208308287_mbulb3_s_2', k: '灯光', kind: 'onoff' },
    { n: '走廊人体筒灯', icon: 'bulb', e: 'light.linp_cn_2189377480_ld6bcw_s_2_light', k: '灯光', kind: 'onoff' },
    { n: '走廊灯组', icon: 'bulb', e: 'light.mijia_cn_group_2080592637245546496_group3_s_2_light', k: '灯组', kind: 'onoff' },
    { n: '夕阳灯', icon: 'bulb', e: 'light.zbmesh_cn_2169826771_wy0a02_s_2_light', k: '灯光', kind: 'onoff' },
    { n: '门口快递灯', icon: 'bulb', e: 'light.yeelink_cn_1208037418_mbulb3_s_2', k: '灯光', kind: 'onoff' },
    { n: '全屋灯光', icon: 'bulb', e: 'light.mijia_cn_group_2111912980119552000_group3_s_2_light', k: '灯组', kind: 'onoff' }
  ]},
  // ---------- 安防 ----------
  { cat: '安防', title: '摄像头 / 门锁 / 传感', items: [
    { n: '大门锁', icon: 'lock', e: 'sensor.xiaomi_cn_1193698148_s1_door_state_p_3_1021', k: '门状态', kind: 'text' },
    { n: '门口摄像头', icon: 'camera', e: 'event.xiaomi_cn_1193698148_s1_lock_event_e_2_1020', k: '最近事件', kind: 'text', view: '/lovelace/camera' },
    { n: '打印机摄像头', icon: 'camera', e: 'camera.da_yin_ji_kong_jian_a1mini_0300aa5a1600497_camera', k: '画面状态', kind: 'media' },
    { n: '电脑画面', icon: 'camera', e: 'camera.dian_nao_hua_mian', k: '画面状态', kind: 'media' },
    { n: '厨房水浸', icon: 'pump', e: 'sensor.shuse_cn_blt_3_1pospesld0g01_ss40_submersion_state_p_2_1006', k: '浸没状态', kind: 'text' },
    { n: '公卫干区水浸', icon: 'pump', e: 'sensor.shuse_cn_blt_3_1pfer4e7t0800_sssj_submersion_state_p_2_1006', k: '浸没状态', kind: 'text' },
    { n: '南阳台水浸', icon: 'pump', e: 'sensor.shuse_cn_blt_3_1posqr6p50o00_ss40_submersion_state_p_2_1006', k: '浸没状态', kind: 'text' },
    { n: '主卫水浸', icon: 'pump', e: 'sensor.linp_cn_blt_3_1posr8af10g00_rs1bb_submersion_state_p_2_1006', k: '雨感状态', kind: 'text' }
  ]},
  // ---------- 插座 / 电源 / 其他电器 ----------
  { cat: '插座', title: '插座 / 电源 / 其他', items: [
    { n: '主卧空调插座', icon: 'outlet', e: 'switch.yutai_cn_1207439898_fsov8m_on_p_2_1', k: '电源状态', kind: 'onoff' },
    { n: '次卧空调插座', icon: 'outlet', e: 'switch.yutai_cn_1207439875_fsov8m_on_p_2_1', k: '电源状态', kind: 'onoff' },
    { n: '北卧空调插座', icon: 'outlet', e: 'switch.yutai_cn_1207439820_fsov8m_on_p_2_1', k: '电源状态', kind: 'onoff' },
    { n: '洗衣机插座', icon: 'outlet', e: 'switch.yutai_cn_1207441256_fsov8m_on_p_2_1', k: '电源状态', kind: 'onoff' },
    { n: '热水器插座', icon: 'outlet', e: 'switch.yutai_cn_1207441149_fsov8m_on_p_2_1', k: '电源状态', kind: 'onoff' },
    { n: '厨房左1插座', icon: 'outlet', e: 'switch.yutai_cn_1207444162_fsov8m_on_p_2_1', k: '电源状态', kind: 'onoff' },
    { n: '厨房左2插座', icon: 'outlet', e: 'switch.yutai_cn_1207443973_fsov8m_on_p_2_1', k: '电源状态', kind: 'onoff' },
    { n: '厨房左3插座', icon: 'outlet', e: 'switch.yutai_cn_1207440211_fsov8m_on_p_2_1', k: '电源状态', kind: 'onoff' },
    { n: '鱼缸水泵', icon: 'pump', e: 'switch.wiing_cn_1169941567_v7icm_on_p_2_1', k: '电源状态', kind: 'onoff' },
    { n: '灭蚊灯', icon: 'mosquito', e: 'switch.lemesh_cn_1187428415_sw0a04_on_p_2_1', k: '电源状态', kind: 'onoff' },
    { n: '门口通风扇', icon: 'fan', e: 'switch.lemesh_cn_1187202931_sw0a04_on_p_2_1', k: '电源状态', kind: 'onoff' },
    { n: '小黑奴排气扇', icon: 'fan', e: 'switch.yutai_cn_1188285576_fsov7m_on_p_2_1', k: '电源状态', kind: 'onoff' }
  ]},
  // ---------- 开关面板：墙面无线场景面板 ----------
  { cat: '面板', title: '场景开关面板', items: [
    { n: '主卧床头面板', icon: 'outlet', e: 'switch.linp_cn_708207940_s2dw3_on_p_2_1', k: '按键1', kind: 'onoff' },
    { n: '次卧床头面板', icon: 'outlet', e: 'switch.linp_cn_753322912_s2dw3_on_p_2_1', k: '按键1', kind: 'onoff' },
    { n: '主卧门口面板', icon: 'outlet', e: 'switch.linp_cn_2170524022_s5db_on_p_2_1', k: '开关1', kind: 'onoff' },
    { n: '次卧门口面板', icon: 'outlet', e: 'switch.linp_cn_2170230932_s5db_on_p_2_1', k: '开关1', kind: 'onoff' },
    { n: '北卧面板', icon: 'outlet', e: 'switch.linp_cn_2170233202_s5db_on_p_2_1', k: '开关1', kind: 'onoff' },
    { n: '南阳台面板', icon: 'outlet', e: 'switch.linp_cn_2189418260_e5dbw4_on_p_2_1', k: '按键1', kind: 'onoff' },
    { n: '餐厅面板', icon: 'outlet', e: 'switch.linp_cn_2189357315_e5dbw4_on_p_2_1', k: '吃饭模式', kind: 'onoff' }
  ]}
];

const DEVICE_CATS = ['全部', '家电', '影音', '窗帘', '灯光', '安防', '插座', '面板'];

/* 独立打开时的兜底状态 */
const DEMO_DEVICES = {
  'sensor.mibx5_cn_2150251760_f83_status_p_2_2': '已关机',
  'number.54133572_currentcoldstoragetempc': '8.8',
  'sensor.viomi_cn_239570844_m02_status_p_2_2': '关机中',
  'vacuum.xiaomi_cn_1215046992_qv41cn': 'docked',
  'sensor.a1mini_0300aa5a1600497_print_status': 'offline',
  'water_heater.haier_0439cb0c2944_gas_water_heater': 'gas',
  'climate.hai_xin_kong_diao_climate': 'off',
  'climate.xiaomi_cn_2197292474_rrnh00': 'off',
  'climate.bei_wo_xin_feng_kong_diao': 'off',
  'climate.xiaomi_cn_945142061_v2': 'off',
  'switch.giot_cn_2007888923_v1ibhw_heating_p_4_6': 'off',
  'switch.xiaomi_cn_828318305_ym2d_on_p_2_1': 'off',
  'fan.jipin_cn_2033277764_011_s_2_fan': 'off',
  'switch.giot_cn_1162898415_v8icm_on_p_2_1': 'on',
  'fan.za1_b0f8932cb0ca': 'off',
  'switch.yutai_cn_1207440199_fsov8m_on_p_2_1': 'on',
  'sensor.xiaomi_cn_2033456684_p1v2_status_p_2_1': '待机中',
  'sensor.xiaomi_cn_2150973216_dems2_status_p_2_1': '待机',
  'switch.yutai_cn_1188283710_fsov7m_on_p_2_1': 'off',
  'switch.yutai_cn_1207443937_fsov8m_on_p_2_1': 'off',
  'switch.yutai_cn_1207441186_fsov8m_on_p_2_1': 'on',
  'switch.ke_ting_dian_nao': 'on',
  'media_player.zhu_wo_jmgo_o3_0195_2': 'idle',
  'switch.jmgo_cn_2247704267_t910co_mute_p_4_2': 'on',
  'media_player.xiaomi_cn_338143536_lx5a': 'paused',
  'media_player.xiaomi_cn_419384462_lx5a': 'paused',
  'media_player.xiaomi_cn_865973730_x4b': 'idle',
  'media_player.xiaomi_cn_801245573_l05b': 'on',
  'media_player.xiaomi_cn_289729299_lx05': 'idle',
  'media_player.xiaomi_cn_316354768_lx05': 'idle',
  'media_player.xiaomi_cn_289326803_lx05': 'idle',
  'camera.da_yin_ji_kong_jian_a1mini_0300aa5a1600497_camera': 'streaming',
  'camera.dian_nao_hua_mian': 'idle',
  'event.xiaomi_cn_1193698148_s1_lock_event_e_2_1020': '2026-12-04T09:49:59.875+00:00',
  'sensor.xiaomi_cn_1193698148_s1_door_state_p_3_1021': '已上锁',
  'sensor.shuse_cn_blt_3_1pospesld0g01_ss40_submersion_state_p_2_1006': '否',
  'sensor.shuse_cn_blt_3_1pfer4e7t0800_sssj_submersion_state_p_2_1006': '否',
  'sensor.shuse_cn_blt_3_1posqr6p50o00_ss40_submersion_state_p_2_1006': 'unknown',
  'sensor.linp_cn_blt_3_1posr8af10g00_rs1bb_submersion_state_p_2_1006': '否',
  'select.enwo_cn_2176779583_ec302_mode_p_2_4': '瑜伽',
  'switch.linp_cn_708207940_s2dw3_on_p_2_1': 'off',
  'switch.linp_cn_753322912_s2dw3_on_p_2_1': 'off',
  'switch.linp_cn_2170524022_s5db_on_p_2_1': 'off',
  'switch.linp_cn_2170230932_s5db_on_p_2_1': 'off',
  'switch.linp_cn_2170233202_s5db_on_p_2_1': 'off',
  'switch.linp_cn_2189418260_e5dbw4_on_p_2_1': 'off',
  'switch.linp_cn_2189357315_e5dbw4_on_p_2_1': 'off'
};
