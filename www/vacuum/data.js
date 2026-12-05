/* 设备标识：换一台机器只改这一行（米家集成生成的实体 ID 中段） */
const VAC_KEY = 'xiaomi_cn_1215046992_qv41cn';

/* =============================================================
 * 扫地机页数据：实体映射 + 地图房间（复用 3D 户型的平面坐标，单位米）
 * ============================================================= */

const V = {
  name: '小白',
  vac: `vacuum.${VAC_KEY}`,
  battery: `sensor.${VAC_KEY}_battery_level_p_3_1`,
  charging: `sensor.${VAC_KEY}_charging_state_p_3_2`,
  area: `sensor.${VAC_KEY}_cleaning_area_p_2_6`,      // 单位 0.01 m²
  lastClean: `sensor.${VAC_KEY}_last_clean_time_p_2_17`,
  roomInfo: `sensor.${VAC_KEY}_room_information_p_2_16`
};

/* 地图：rects = [x, z, w, d]（米），与户型坐标一致 */
const MAP_ROOMS = [
  { name: '北阳台', rects: [[0, 0, 2.7, 1.2]], color: '#4caf7d', icon: 'balcony', mat: '瓷砖' },
  { name: '餐厅', rects: [[0, 1.2, 2.7, 2.5]], color: '#f0a93b', icon: 'table', mat: '木地板' },
  { name: '厨房', rects: [[2.7, 0, 1.8, 1.9]], color: '#37bfa5', icon: 'stove', mat: '瓷砖' },
  { name: '公卫', rects: [[4.5, 0, 2.0, 1.3]], color: '#5b8ff9', icon: 'toilet', mat: '瓷砖' },
  { name: '公卫干区', rects: [[4.5, 1.3, 2.0, 1.1]], color: '#7bb6ef', icon: 'mirror', mat: '瓷砖' },
  { name: '北卧', rects: [[6.5, 0, 4.6, 3.0]], color: '#e8934a', icon: 'bed', mat: '木地板' },
  { name: '走廊', rects: [[2.7, 1.9, 1.8, 1.8], [4.5, 2.4, 2.0, 2.8]], color: '#7c9bf0', icon: 'hall', mat: '瓷砖' },
  { name: '主卫', rects: [[6.5, 3.0, 1.3, 2.2]], color: '#4a9dd8', icon: 'shower', mat: '瓷砖' },
  { name: '客厅', rects: [[0, 3.7, 4.5, 5.3]], color: '#f2c94c', icon: 'sofa', mat: '木地板' },
  { name: '次卧', rects: [[4.5, 5.2, 3.3, 4.1]], color: '#e2735a', icon: 'bed', mat: '木地板' },
  { name: '主卧', rects: [[7.8, 3.0, 3.3, 6.3]], color: '#d9534f', icon: 'bed', mat: '木地板' },
  { name: '南阳台', rects: [[0, 9.0, 4.5, 1.3]], color: '#4caf7d', icon: 'balcony', mat: '瓷砖' }
];

/* 机器人实时位置（只在清扫时上报）+ 地图尺寸（用于把设备坐标换算到户型坐标） */
const VPOS = `sensor.${VAC_KEY}_vacuum_position_p_10_4`;
const VSTATE = `vacuum.${VAC_KEY}`;
const PLAN_SIZE = { w: 11.1, d: 10.3 };   // 户型长宽（米），与 3D 页一致
const CAL_OVERRIDE = null;                // 手动标定：{minX,maxX,minY,maxY}

/* 扫地机实测的房间清单 / 地毯（rid = 房间 id） */
const VROOM = `sensor.${VAC_KEY}_room_information_p_2_16`;
const VCARPET = `sensor.${VAC_KEY}_map_carpet_info_p_23_3`;

const DOCK = { x: 5.1, z: 2.15, name: '充电座' };

/* 真实地图底图（可选）：把米家 App 的清扫地图截图存成 /config/www/vacuum/map-bg.png
 * hotspots 用百分比标房间热区；留空则只显示底图，不显示热区 */
const MAP_BG = {
  src: 'map-bg.png?v=2',
  // 房间热区（百分比）：按米家 App 实际地图截图量出的范围
  hotspots: [
    { name: '南阳台', x: 64.6, y: 1.9,  w: 25.3, d: 7.6  },
    { name: '客厅',   x: 49.6, y: 10.3, w: 50.4, d: 53.1 },
    { name: '主卧',   x: 1.5,  y: 11.9, w: 31.3, d: 34.1 },
    { name: '主卫',   x: 1.5,  y: 45.6, w: 24.2, d: 14.9 },
    { name: '走廊',   x: 26.6, y: 53.1, w: 24.3, d: 15.4 },
    { name: '北卧',   x: 1.5,  y: 62.6, w: 24.2, d: 25.8 },
    { name: '公卫',   x: 27.2, y: 68.1, w: 16.2, d: 20.3 },
    { name: '厨房',   x: 49.6, y: 62.1, w: 8.8,  d: 22.7 },
    { name: '餐厅',   x: 59.0, y: 64.2, w: 30.9, d: 24.2 },
    { name: '北阳台', x: 58.4, y: 88.7, w: 31.9, d: 10.3 }
  ]
};   // 公卫干区

/* 清洁设置项（按顺序显示） */
const SETTINGS = [
  { k: '扫拖模式', e: `select.${VAC_KEY}_sweep_mop_type_p_2_4` },
  { k: '拖地水量', e: `select.${VAC_KEY}_mop_water_output_level_p_2_10` },
  { k: '拖布出水量', e: `select.${VAC_KEY}_water_output_for_washing_mop_p_2_30` },
  { k: '集尘频率', e: `select.${VAC_KEY}_dust_arrest_frequency_p_2_33` },
  { k: '地毯清洁方式', e: `select.${VAC_KEY}_carpet_cleaning_method_p_2_73` },
  { k: '省心清洁模式', e: `select.${VAC_KEY}_worry_free_clean_mode_p_2_83` }
];

const SWITCHES = [
  { k: '自动集尘', e: `switch.${VAC_KEY}_auto_dust_arrest_p_2_32` },
  { k: '地毯识别', e: `switch.${VAC_KEY}_carpet_discriminate_p_2_77` },
  { k: '先扫地毯', e: `switch.${VAC_KEY}_sweep_carpet_first_p_2_78` },
  { k: '地毯增压', e: `switch.${VAC_KEY}_carpet_boost_p_2_20` }
];

const BASE_ACTIONS = [
  { t: '开始集尘', icon: 'dust', e: `button.${VAC_KEY}_start_dust_arrest_a_2_18` },
  { t: '清洗拖布', icon: 'wash', e: `button.${VAC_KEY}_back_mop_wash_a_2_36` },
  { t: '清洗滚筒', icon: 'roller', e: `button.${VAC_KEY}_start_wash_roller_a_24_2` },
  { t: '热风烘干', icon: 'dry', e: `button.${VAC_KEY}_start_dry_a_2_20` },
  { t: '出舱', icon: 'eject', e: `button.${VAC_KEY}_start_eject_a_2_21` },
  { t: '基站自清洁', icon: 'base', e: `button.${VAC_KEY}_start_base_station_cleaning_a_2_49` }
];

const MODE_BUTTONS = [
  { t: '只扫地', icon: 'sweep', btn: `button.${VAC_KEY}_start_only_sweep_a_2_4` },
  // 该机型没有“单独拖地”动作，改为真实存在的“先扫后拖”
  { t: '先扫后拖', icon: 'mop', btn: `button.${VAC_KEY}_start_sweep_before_mopping_a_2_50` },
  { t: '扫拖同时', icon: 'both', btn: `button.${VAC_KEY}_start_sweep_mop_a_2_6` }
];

const MATS = [
  { k: '主刷', life: `sensor.${VAC_KEY}_brush_life_level_p_12_1`, left: `sensor.${VAC_KEY}_brush_left_time_p_12_2`, unit: '小时', reset: `button.${VAC_KEY}_reset_brush_life_a_12_1` },
  { k: '边刷', life: `sensor.${VAC_KEY}_brush_life_level_p_13_1`, left: `sensor.${VAC_KEY}_brush_left_time_p_13_2`, unit: '小时', reset: `button.${VAC_KEY}_reset_brush_life_a_13_1` },
  { k: '滤芯', life: `sensor.${VAC_KEY}_filter_life_level_p_14_1`, left: `sensor.${VAC_KEY}_filter_left_time_p_14_2`, unit: '小时', reset: `button.${VAC_KEY}_reset_filter_life_a_14_1` },
  { k: '集尘袋', life: `sensor.${VAC_KEY}_dust_bag_life_level_p_19_1`, left: `sensor.${VAC_KEY}_dust_bag_left_time_p_19_2`, unit: '小时', reset: `button.${VAC_KEY}_reset_dust_bag_life_a_19_1` },
  { k: '滚筒', life: `sensor.${VAC_KEY}_roller_life_level_p_24_1`, left: `sensor.${VAC_KEY}_roller_left_time_p_24_2`, unit: '小时', reset: `button.${VAC_KEY}_reset_roller_life_a_24_1` }
];

/* demo 值 */
const DEMO = {
  [`vacuum.${VAC_KEY}`]: 'docked',
  [`sensor.${VAC_KEY}_battery_level_p_3_1`]: '100',
  [`sensor.${VAC_KEY}_charging_state_p_3_2`]: 'Charging',
  [`sensor.${VAC_KEY}_cleaning_area_p_2_6`]: '11200',
  [`sensor.${VAC_KEY}_last_clean_time_p_2_17`]: '1796357882',
  [`select.${VAC_KEY}_sweep_mop_type_p_2_4`]: '扫拖同步',
  [`select.${VAC_KEY}_mop_water_output_level_p_2_10`]: '1挡',
  [`select.${VAC_KEY}_water_output_for_washing_mop_p_2_30`]: '日常',
  [`select.${VAC_KEY}_dust_arrest_frequency_p_2_33`]: 'Once',
  [`select.${VAC_KEY}_carpet_cleaning_method_p_2_73`]: '自适应',
  [`select.${VAC_KEY}_worry_free_clean_mode_p_2_83`]: '管家',
  [`switch.${VAC_KEY}_auto_dust_arrest_p_2_32`]: 'on',
  [`switch.${VAC_KEY}_carpet_discriminate_p_2_77`]: 'on',
  [`switch.${VAC_KEY}_sweep_carpet_first_p_2_78`]: 'on',
  [`switch.${VAC_KEY}_carpet_boost_p_2_20`]: 'off',
  [`sensor.${VAC_KEY}_brush_life_level_p_12_1`]: '96',
  [`sensor.${VAC_KEY}_brush_life_level_p_13_1`]: '91',
  [`sensor.${VAC_KEY}_filter_life_level_p_14_1`]: '92',
  [`sensor.${VAC_KEY}_dust_bag_life_level_p_19_1`]: '92',
  [`sensor.${VAC_KEY}_roller_life_level_p_24_1`]: '91',
  [`sensor.${VAC_KEY}_brush_left_time_p_12_2`]: '285',
  [`sensor.${VAC_KEY}_brush_left_time_p_13_2`]: '135',
  [`sensor.${VAC_KEY}_filter_left_time_p_14_2`]: '137',
  [`sensor.${VAC_KEY}_dust_bag_left_time_p_19_2`]: '0',
  [`sensor.${VAC_KEY}_roller_left_time_p_24_2`]: '135',
  [`sensor.${VAC_KEY}_room_information_p_2_16`]:
    '{"rooms":[{"id":4,"name":"主卧"},{"id":6,"name":"公卫"},{"id":8,"name":"主卫"},{"id":9,"name":"厨房"},{"id":11,"name":"北卧"},{"id":15,"name":"南阳台"},{"id":16,"name":"客厅"},{"id":17,"name":"餐厅"},{"id":18,"name":"北阳台"},{"id":19,"name":"走廊"},{"id":20,"name":"公卫干区"}],"map_uid":2}',
  [`sensor.${VAC_KEY}_map_carpet_info_p_23_3`]:
    '[{"id":0,"rid":"8","key":6000},{"id":1,"rid":"4","key":6000},{"id":2,"rid":"8","key":6000},{"id":3,"rid":"16","key":6000},{"id":4,"rid":"20","key":6000},{"id":5,"rid":"20","key":6000}]'
};
