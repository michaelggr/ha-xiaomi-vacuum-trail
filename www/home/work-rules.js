/* =============================================================
 * 设备"工作中"判断规则 + 卡片展示指标（集中配置，数据驱动）
 *
 * 判断方式 mode：
 *   power  : 开关 on 且实时功率 >= minW 才算工作（通电但没运转 = 待机，不算）
 *   switch : 开关 on 即工作（无功率统计的设备；暖菜板开启即工作）
 *   flame  : 看火焰/风机传感器（燃气热水器 gas 只是模式，点火才算工作）
 *   state  : 看设备自身状态（media_player / climate / 中文 text）
 *   none   : 不参与工作中判断（如智能床，仅模式切换，非运转设备）
 *
 * workTime：现成的运行时长传感器实体；没有则由前端按 history 统计今日时长。
 * power   : 实时功率传感器实体；minW 为判定工作的功率阈值。
 * extra   : 卡片上额外展示的指标（如燃气热水器出水水温）。
 * ============================================================= */
const WORK_RULES = {
  // ---------- 燃气热水器：gas 是模式，必须看火焰/风机才知是否真在加热 ----------
  'water_heater.haier_0439cb0c2944_gas_water_heater': {
    mode: 'flame',
    flame: 'binary_sensor.ran_qi_re_shui_qi_huo_yan_you_wu',
    power: null,
    workTime: 'sensor.ran_qi_re_shui_qi_ben_ci_yong_hu_yong_shui_ran_shao_shi_jian',
    workTimeLabel: '本次燃烧',
    workTimeUnit: ' min',
    totalTime: 'sensor.ran_qi_re_shui_qi_lei_ji_gong_zuo_shi_jian',
    totalTimeLabel: '累计工作',
    totalTimeUnit: ' min',
    extra: [{ k: '出水温度', e: 'sensor.ran_qi_re_shui_qi_chu_shui_wen_du', unit: '°C', digits: 1 }]
  },
  // ---------- 功率阈值判断：通电但未运转不算工作 ----------
  // runtimeOf：用该开关实体按 history 统计今日运行时长；powerLabel 让卡片显示实时功率
  'switch.yutai_cn_1207440199_fsov8m_on_p_2_1': { mode: 'power', power: 'sensor.yutai_cn_1207440199_fsov8m_electric_power_p_4_2', minW: 100, powerLabel: '实时功率', powerUnit: ' W', runtimeOf: 'switch.yutai_cn_1207440199_fsov8m_on_p_2_1' }, // 微波炉
  'switch.yutai_cn_1207443937_fsov8m_on_p_2_1': { mode: 'power', power: 'sensor.yutai_cn_1207443937_fsov8m_electric_power_p_4_2', minW: 100, powerLabel: '实时功率', powerUnit: ' W', runtimeOf: 'switch.yutai_cn_1207443937_fsov8m_on_p_2_1' }, // 电饼铛
  'switch.yutai_cn_1207441186_fsov8m_on_p_2_1': { mode: 'power', power: 'sensor.yutai_cn_1207441186_fsov8m_electric_power_p_4_2', minW: 100, powerLabel: '实时功率', powerUnit: ' W', runtimeOf: 'switch.yutai_cn_1207441186_fsov8m_on_p_2_1' }, // 空气炸锅
  'switch.giot_cn_1162942256_v8icm_on_p_2_1': { mode: 'power', power: 'sensor.giot_cn_1162942256_v8icm_electric_power_p_4_2', minW: 30, powerLabel: '实时功率', powerUnit: ' W', runtimeOf: 'switch.giot_cn_1162942256_v8icm_on_p_2_1' },  // 电脑电源
  'switch.ke_ting_dian_nao': { mode: 'power', power: 'sensor.giot_cn_1162942256_v8icm_electric_power_p_4_2', minW: 30, powerLabel: '实时功率', powerUnit: ' W', runtimeOf: 'switch.giot_cn_1162942256_v8icm_on_p_2_1' },              // 客厅电脑
  'switch.wiing_cn_1169941567_v7icm_on_p_2_1': { mode: 'switch', runtimeOf: 'switch.wiing_cn_1169941567_v7icm_on_p_2_1' },            // 鱼缸水泵（无功率传感器，开即工作，统计今日运行）
  'switch.yutai_cn_1188283710_fsov7m_on_p_2_1': { mode: 'switch', runtimeOf: 'switch.yutai_cn_1188283710_fsov7m_on_p_2_1' },          // 暖菜板（开启即工作，统计今日运行）
  // ---------- 次卧空调：红外控制，只能靠插座功耗判断 ----------
  'climate.bei_wo_xin_feng_kong_diao': { mode: 'power', power: 'sensor.yutai_cn_1207439820_fsov8m_electric_power_p_4_2', minW: 50, powerLabel: '实时功率', powerUnit: ' W', workTime: 'sensor.bei_wo_xin_feng_kong_diao_today_s_runtime', workTimeLabel: '今日运行', workTimeUnit: ' h' },
  // 取暖器：功率判断 + 今日运行时长（history 统计）
  'switch.giot_cn_1162898415_v8icm_on_p_2_1': { mode: 'power', power: 'sensor.giot_cn_1162898415_v8icm_electric_power_p_4_2', minW: 30, powerLabel: '实时功率', powerUnit: ' W', runtimeOf: 'switch.giot_cn_1162898415_v8icm_on_p_2_1' },
  // ---------- 有现成运行时长传感器的空调 ----------
  'climate.hai_xin_kong_diao_climate': { mode: 'state', workTime: 'sensor.hai_xin_kong_diao_today_s_runtime', workTimeLabel: '今日运行', workTimeUnit: ' h', power: 'sensor.hai_xin_kong_diao_today_s_energy', powerLabel: '今日耗电', powerUnit: ' kWh' },
  'climate.xiaomi_cn_2197292474_rrnh00': { mode: 'state', workTime: 'sensor.xiaomi_cn_2197292474_rrnh00_running_duration_p_9_5', workTimeLabel: '累计运行', workTimeUnit: ' h' },
  // ---------- 电视/投影：仅 playing 算工作中（on 只是开机待机）+ 今日播放时长 ----------
  'media_player.zhu_wo_jmgo_o3_0195_2': { mode: 'state', workStates: ['playing'], runtimeOf: 'media_player.zhu_wo_jmgo_o3_0195_2', runtimeLabel: '播放时长', runtimeStates: ['playing'] },
  'media_player.zhu_wo_jmgo_o3_0195_3': { mode: 'state', workStates: ['playing'], runtimeOf: 'media_player.zhu_wo_jmgo_o3_0195_3', runtimeLabel: '播放时长', runtimeStates: ['playing'] },
  // ---------- 音箱：仅 playing 算工作中（on 只是开机待机）+ 今日播放时长 ----------
  'media_player.xiaomi_cn_338143536_lx5a': { mode: 'state', workStates: ['playing'], runtimeOf: 'media_player.xiaomi_cn_338143536_lx5a', runtimeLabel: '播放时长', runtimeStates: ['playing'] }, // 主卧音箱
  'media_player.xiaomi_cn_419384462_lx5a': { mode: 'state', workStates: ['playing'], runtimeOf: 'media_player.xiaomi_cn_419384462_lx5a', runtimeLabel: '播放时长', runtimeStates: ['playing'] }, // 次卧音箱
  'media_player.xiaomi_cn_865973730_x4b':  { mode: 'state', workStates: ['playing'], runtimeOf: 'media_player.xiaomi_cn_865973730_x4b', runtimeLabel: '播放时长', runtimeStates: ['playing'] }, // 北卧家庭屏
  'media_player.xiaomi_cn_801245573_l05b': { mode: 'state', workStates: ['playing'], runtimeOf: 'media_player.xiaomi_cn_801245573_l05b', runtimeLabel: '播放时长', runtimeStates: ['playing'] }, // 餐厅音箱
  'media_player.xiaomi_cn_289729299_lx05': { mode: 'state', workStates: ['playing'], runtimeOf: 'media_player.xiaomi_cn_289729299_lx05', runtimeLabel: '播放时长', runtimeStates: ['playing'] }, // 厨房音箱
  'media_player.xiaomi_cn_316354768_lx05': { mode: 'state', workStates: ['playing'], runtimeOf: 'media_player.xiaomi_cn_316354768_lx05', runtimeLabel: '播放时长', runtimeStates: ['playing'] }, // 主卫音箱
  'media_player.xiaomi_cn_289326803_lx05': { mode: 'state', workStates: ['playing'], runtimeOf: 'media_player.xiaomi_cn_289326803_lx05', runtimeLabel: '播放时长', runtimeStates: ['playing'] }, // 公卫音箱
  // ---------- 智能床：不参与工作中判断 ----------
  'select.enwo_cn_2176779583_ec302_mode_p_2_4': { mode: 'none' },
  // ---------- 3D 打印机：状态判断，有现成时长 ----------
  'sensor.a1mini_0300aa5a1600497_print_status': { mode: 'state', workTime: 'sensor.a1mini_a1mini_zong_da_yin_shi_chang', workTimeLabel: '累计打印', workTimeUnit: ' h' }
};

// 默认无规则设备的运行时长传感器（实体 ID -> 时长传感器），用于卡片展示
const WORK_TIME_SENSORS = {};
