/**
 * DA301 - Đề 05 (Be Group - Khối Vận hành Di chuyển TP.HCM)
 * SINGLE SOURCE OF TRUTH — Bộ hàm tính toán chỉ số vận hành chuẩn theo BG1.
 * (Đồng bộ 100% với /app/src/utils/metrics.js để phục vụ trực tiếp trên Web Dashboard)
 */

function toSafeNumber(v) {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

export function roundTo(value, decimals = 1) {
  const n = toSafeNumber(value);
  const factor = Math.pow(10, decimals);
  return Math.round((n + Number.EPSILON) * factor) / factor;
}

/**
 * Tỷ lệ hoàn thành chuyến (%) = (completed / total) * 100
 */
export function calcCompletionRate(completed, total) {
  const denom = toSafeNumber(total);
  if (denom <= 0) return 0;
  return (toSafeNumber(completed) / denom) * 100;
}

/**
 * Tỷ lệ không có tài xế / thiếu xe (%) = (noDriver / total) * 100
 */
export function calcNoDriverRate(noDriver, total) {
  const denom = toSafeNumber(total);
  if (denom <= 0) return 0;
  return (toSafeNumber(noDriver) / denom) * 100;
}

/**
 * Tỷ lệ hủy chuyến (%) = (canceled / total) * 100
 */
export function calcCancelRate(canceled, total) {
  const denom = toSafeNumber(total);
  if (denom <= 0) return 0;
  return (toSafeNumber(canceled) / denom) * 100;
}

/**
 * Chênh lệch điểm phần trăm (điểm %) = round(valAfter, d) - round(valBefore, d)
 * Tính trên cùng cấp độ làm tròn (mặc định 1 chữ số thập phân) để bảng khớp 100% phép tính tay:
 * Ví dụ: 12,6% - 4,8% = +7,8 điểm %.
 */
export function calcPointDiff(valAfter, valBefore, decimals = 1) {
  const a = roundTo(valAfter, decimals);
  const b = roundTo(valBefore, decimals);
  return roundTo(a - b, decimals);
}

/**
 * Tỷ lệ thay đổi tương đối (%) = ((valAfter - valBefore) / valBefore) * 100
 */
export function calcPctChange(valAfter, valBefore) {
  const base = toSafeNumber(valBefore);
  if (base <= 0) return 0;
  return ((toSafeNumber(valAfter) - base) / base) * 100;
}

/**
 * Quy đổi số tài xế cần thiết từ cầu mẫu 20% (nhân ×5) và năng suất chuyến/giờ/tài xế:
 * Math.ceil((demand20Pct * 5) / tripsPerHourPerDriver)
 */
export function calcRequiredDrivers(demand20Pct, tripsPerHourPerDriver) {
  const prod = toSafeNumber(tripsPerHourPerDriver);
  const dem = toSafeNumber(demand20Pct);
  if (prod <= 0 || dem <= 0) return 0;
  return Math.ceil((dem * 5) / prod);
}

/**
 * Tổng hợp bộ KPI chuẩn từ 5 số đếm gốc (req, comp, rc, dc, nd)
 */
export function calcOperationalKpis({ req = 0, comp = 0, rc = 0, dc = 0, nd = 0 }) {
  const total = toSafeNumber(req);
  const matched = Math.max(total - toSafeNumber(nd), 0);
  return {
    req: total,
    comp: toSafeNumber(comp),
    rc: toSafeNumber(rc),
    dc: toSafeNumber(dc),
    nd: toSafeNumber(nd),
    frPct: calcCompletionRate(comp, total),
    ndrPct: calcNoDriverRate(nd, total),
    rcrAllPct: calcCancelRate(rc, total),
    rcrMatchedPct: calcCancelRate(rc, matched),
    dcrMatchedPct: calcCancelRate(dc, matched),
    lossRatePct: calcCancelRate(toSafeNumber(rc) + toSafeNumber(dc) + toSafeNumber(nd), total),
  };
}
