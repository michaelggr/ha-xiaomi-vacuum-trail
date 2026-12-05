/* =============================================================
 * 共享：设备「正在工作中」判断口径（数据驱动，规则见 work-rules.js）
 * 首页「家中此刻」与设备页「工作中」筛选共用，避免两处规则不一致。
 *
 * 核心：不能只看开关 on（通电≠工作）。按设备类型分：
 *   power 开关 on 且实时功率达阈值；switch 无功率统计开即工作；
 *   flame 看火焰/风机；state 看设备自身状态；none 不参与判断。
 * ============================================================= */
(function () {
  'use strict';

  const WORKING = ['on', 'playing', 'cleaning', 'returning', 'heat', 'cool', 'dry', 'fan_only', 'streaming', 'active'];
  const IDLE_TEXT = /关机|待机|关闭|结束|完成|暂停|未启动|离线|故障|睡眠|sleep/;
  const IDLE_ALL = ['unavailable', 'unknown', 'offline', '—', ''];
  const SCOPE = ['家电', '影音'];

  // num：把状态解析成数值，非法返回 null
  function num(s) {
    if (s == null) return null;
    const v = parseFloat(String(s));
    return isFinite(v) ? v : null;
  }

  // 通用状态判断（无专门规则时）
  function stateWorking(s, kind) {
    if (s == null || IDLE_ALL.indexOf(String(s)) >= 0) return false;
    const str = String(s);
    if (kind === 'number') return false;
    if (kind === 'text') return !IDLE_TEXT.test(str);
    return WORKING.indexOf(str) >= 0;
  }

  // 核心判断：d 为设备记录，stateOf(e) 读取实体状态
  function isWorking(d, stateOf) {
    if (!d || !d.e || typeof stateOf !== 'function') return false;
    const rule = (typeof WORK_RULES !== 'undefined') ? WORK_RULES[d.e] : null;
    const s = stateOf(d.e);
    if (s == null || IDLE_ALL.indexOf(String(s)) >= 0) return false;

    // 有专门规则的设备：按规则判断
    if (rule) {
      if (rule.mode === 'none') return false;
      // 燃气热水器：开关 on + 火焰点燃才算工作（gas 只是模式，不代表点火）
      if (rule.mode === 'flame') return String(stateOf(rule.flame)) === 'on';
      if (rule.mode === 'power') {
        // 开关必须处于开机态，且实时功率达到阈值（通电待机不算工作）
        if (WORKING.indexOf(String(s)) < 0) return false;
        if (!rule.power) return true;
        const w = num(stateOf(rule.power));
        return w != null && w >= (rule.minW == null ? 0 : rule.minW);
      }
      if (rule.mode === 'switch') return String(s) === 'on';
      if (rule.mode === 'state') {
        // 规则可指定仅某些状态算工作（如媒体设备仅 playing，on 只是开机待机）
        if (rule.workStates) return rule.workStates.indexOf(String(s)) >= 0;
        return stateWorking(s, d.kind);
      }
    }

    // 无规则设备：通用判断
    return stateWorking(s, d.kind);
  }

  // 从 DEVICE_GROUPS 里筛出范围内正在工作的设备
  function workingDevices(stateOf) {
    if (typeof DEVICE_GROUPS === 'undefined') return [];
    const list = [];
    DEVICE_GROUPS.forEach(g => {
      if (SCOPE.indexOf(g.cat) < 0) return;
      g.items.forEach(d => { if (isWorking(d, stateOf)) list.push(d); });
    });
    return list;
  }

  // 取设备的运行时长/功率/附加指标的展示信息（供卡片用）
  // runtimeCache：由 wb-runtime.js 统计的今日运行时长 { entityId: hours }
  function metricsOf(d, stateOf, runtimeCache) {
    const rule = (typeof WORK_RULES !== 'undefined') ? WORK_RULES[d.e] : null;
    if (!rule) return [];
    const out = [];
    if (rule.workTime && stateOf(rule.workTime) != null) {
      out.push({ k: rule.workTimeLabel || '运行时长', v: stateOf(rule.workTime), unit: rule.workTimeUnit || '' });
    }
    // 没有现成时长传感器时，用 history 统计的今日运行时长（标签可自定义：音箱用"播放时长"）
    if (rule.runtimeOf && runtimeCache && runtimeCache[rule.runtimeOf] != null && !rule.workTime) {
      out.push({ k: rule.runtimeLabel || '今日运行', v: runtimeCache[rule.runtimeOf], unit: ' h', digits: 1 });
    }
    if (rule.totalTime && stateOf(rule.totalTime) != null) {
      out.push({ k: rule.totalTimeLabel || '累计时长', v: stateOf(rule.totalTime), unit: rule.totalTimeUnit || '' });
    }
    if (rule.power && rule.powerLabel && stateOf(rule.power) != null) {
      out.push({ k: rule.powerLabel, v: stateOf(rule.power), unit: rule.powerUnit || '', digits: 0 });
    }
    (rule.extra || []).forEach(x => {
      if (stateOf(x.e) != null) out.push({ k: x.k, v: stateOf(x.e), unit: x.unit || '', digits: x.digits });
    });
    return out;
  }

  window.__wbIsWorking = isWorking;
  window.__wbWorkScope = SCOPE;
  window.__wbWorkingDevices = workingDevices;
  window.__wbMetricsOf = metricsOf;
})();
