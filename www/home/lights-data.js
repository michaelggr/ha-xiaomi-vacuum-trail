/* =============================================================
 * 全部灯光页数据：按房间分组，只列真实的照明灯（排除空调/摄像头的指示灯、
 * 打印机仓灯、路由器亮度等非照明 light 实体）。
 * ============================================================= */

// 全屋灯光总控（真实 group 实体）
const MASTER_LIGHT = 'light.mijia_cn_group_2111912980119552000_group3_s_2_light';

const LIGHT_GROUPS = [
  { room: '客厅', items: [
    { n: '客厅主灯', e: 'light.jdjz_cn_2108814194_e1l96_s_2_light' }
  ]},
  { room: '餐厅', items: [
    { n: '餐厅灯', e: 'light.yeelink_cn_1208093606_mbulb3_s_2' }
  ]},
  { room: '主卧', items: [
    { n: '主卧灯', e: 'light.jdjz_cn_2108816722_e1prow_s_2_light' },
    { n: '主卧灯带（窗户氛围灯）', e: 'light.hszn_cn_2160017237_hscl_s_5_ambient_light' }
  ]},
  { room: '次卧', items: [
    { n: '次卧灯', e: 'light.jdjz_cn_2108877860_e1prow_s_2_light' }
  ]},
  { room: '北卧', items: [
    { n: '北卧灯', e: 'light.jdjz_cn_2108877683_e1prow_s_2_light' }
  ]},
  { room: '厨房', items: [
    { n: '切洗灯', e: 'light.linp_cn_2171318878_lp2bc_s_2_light' },
    { n: '灶台灯', e: 'light.laig_cn_1157276725_radar_s_2_light' },
    { n: '油烟机灯', e: 'light.xiaomi_cn_828318305_ym2d_s_4_light' }
  ]},
  { room: '公卫', items: [
    { n: '干区筒射灯', e: 'light.linp_cn_2104679000_ld6bcw_s_2_light' },
    { n: '镜前筒射灯', e: 'light.zbmesh_cn_2143475813_wy0a02_s_2_light' },
    { n: '浴霸灯', e: 'light.giot_cn_2007888923_v1ibhw_s_2_light' }
  ]},
  { room: '主卫', items: [
    { n: '主卫浴霸灯', e: 'light.xiaomi_cn_945142061_v2_s_2_light' }
  ]},
  { room: '阳台', items: [
    { n: '南阳台灯', e: 'light.wiing_cn_1186897456_dmsswd_s_2_light' },
    { n: '北阳台灯', e: 'light.cxw_cn_1121467468_wyv02_s_2_light' }
  ]},
  { room: '走廊 / 门口', items: [
    { n: '走廊中间灯', e: 'light.lemesh_cn_1168751194_wy0c15_s_2_light' },
    { n: '走廊次卧门口灯', e: 'light.yeelink_cn_1208308287_mbulb3_s_2' },
    { n: '走廊人体筒灯', e: 'light.linp_cn_2189377480_ld6bcw_s_2_light' },
    { n: '走廊灯组', e: 'light.mijia_cn_group_2080592637245546496_group3_s_2_light' },
    { n: '夕阳灯', e: 'light.zbmesh_cn_2169826771_wy0a02_s_2_light' },
    { n: '门口快递灯', e: 'light.yeelink_cn_1208037418_mbulb3_s_2' }
  ]}
];

/* 独立打开时的兜底状态 */
const DEMO_LIGHTS = {
  'light.jdjz_cn_2108814194_e1l96_s_2_light': 'off',
  'light.yeelink_cn_1208093606_mbulb3_s_2': 'off',
  'light.jdjz_cn_2108816722_e1prow_s_2_light': 'off',
  'light.hszn_cn_2160017237_hscl_s_5_ambient_light': 'on',
  'light.jdjz_cn_2108877860_e1prow_s_2_light': 'off',
  'light.jdjz_cn_2108877683_e1prow_s_2_light': 'on',
  'light.linp_cn_2171318878_lp2bc_s_2_light': 'off',
  'light.laig_cn_1157276725_radar_s_2_light': 'off',
  'light.xiaomi_cn_828318305_ym2d_s_4_light': 'off',
  'light.linp_cn_2104679000_ld6bcw_s_2_light': 'off',
  'light.zbmesh_cn_2143475813_wy0a02_s_2_light': 'off',
  'light.giot_cn_2007888923_v1ibhw_s_2_light': 'off',
  'light.xiaomi_cn_945142061_v2_s_2_light': 'off',
  'light.wiing_cn_1186897456_dmsswd_s_2_light': 'off',
  'light.cxw_cn_1121467468_wyv02_s_2_light': 'off',
  'light.lemesh_cn_1168751194_wy0c15_s_2_light': 'off',
  'light.yeelink_cn_1208308287_mbulb3_s_2': 'off',
  'light.linp_cn_2189377480_ld6bcw_s_2_light': 'off',
  'light.mijia_cn_group_2080592637245546496_group3_s_2_light': 'off',
  'light.zbmesh_cn_2169826771_wy0a02_s_2_light': 'off',
  'light.yeelink_cn_1208037418_mbulb3_s_2': 'off'
};
const DEMO_LIGHT_ATTRS = {
  'light.hszn_cn_2160017237_hscl_s_5_ambient_light': { brightness: 153, color_temp_kelvin: 4000 },
  'light.jdjz_cn_2108877683_e1prow_s_2_light': { brightness: 216, color_temp_kelvin: 3000 }
};
