/* =============================================================
 * 共享：设备「正在工作中」判断口径
 * 首页「家中此刻」与全部设备页「工作中」筛选共用，避免两处规则不一致。
 * 范围只含家电/影音这类会真正运转的家用设备；
 * Docker 容器、虚拟机、插座、面板的 on 属于常态，不计入"此刻工作中"。
 * ============================================================= */
(function () {
  'use strict';

  // 代表设备正在实际运转的状态；待机/关机/暂停/充电座等一律不算工作
  const WORKING = ['on', 'playing', 'cleaning', 'returning', 'gas', 'heat', 'cool', 'dry', 'fan_only', 'streaming', 'active'];
  // 中文状态（洗衣机/洗碗机等）出现这些词表示未在工作
  const IDLE_TEXT = /关机|待机|关闭|结束|完成|暂停|未启动|离线|故障/;
  // 通用非工作态：不分类型一律排除（如 3D 打印机 offline）
  const IDLE_ALL = ['unavailable', 'unknown', 'offline', '—', ''];
  // 参与"家中此刻"统计的类别：真正会运转的家电与影音设备
  const SCOPE = ['家电', '影音'];

  // 判断单个状态是否"工作中"；kind=number 的温度等传感器无工作态
  function isWorking(state, kind) {
    if (state == null) return false;
    const s = String(state);
    if (IDLE_ALL.indexOf(s) >= 0) return false;
    if (kind === 'number') return false;
    if (kind === 'text') return !IDLE_TEXT.test(s);
    return WORKING.indexOf(s) >= 0;
  }

  window.__wbIsWorking = isWorking;
  window.__wbWorkScope = SCOPE;
})();
