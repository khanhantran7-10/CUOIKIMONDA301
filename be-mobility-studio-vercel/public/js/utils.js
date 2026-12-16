// Shared Vietnamese formatters, SVG icons, CSV/TSV parser, and Be Group constants
import {
  calcNoDriverRate,
  calcCancelRate,
  calcPointDiff,
  calcRequiredDrivers,
  roundTo,
} from './metrics.js';

export const h = window.React.createElement;

export const BE_FONT = "'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif";

export const COLORS = {
  navy: '#0F172A',
  navyMid: '#1E293B',
  yellow: '#FFC400',
  yellowSoft: '#FEF9C3',
  red: '#EF4444',
  redDark: '#DC2626',
  orange: '#F97316',
  amber: '#F59E0B',
  blue: '#2563EB',
  sky: '#0EA5E9',
  emerald: '#10B981',
  purple: '#6366F1',
  slate: '#64748B',
  grid: '#E2E8F0',
};

export function fmtInt(n) {
  if (n === null || n === undefined || Number.isNaN(n)) return '—';
  return Math.round(n).toLocaleString('vi-VN');
}

export function fmtDec(n, digits = 2) {
  if (n === null || n === undefined || Number.isNaN(n)) return '—';
  return Number(n).toLocaleString('vi-VN', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

export function fmtPct(n, digits = 2) {
  if (n === null || n === undefined || Number.isNaN(n)) return '—';
  return `${fmtDec(n, digits)}%`;
}

export function fmtPointDiff(diffVal, digits = 1) {
  if (diffVal === null || diffVal === undefined || Number.isNaN(diffVal)) return '—';
  const sign = diffVal > 0 ? '+' : '';
  return `${sign}${fmtDec(diffVal, digits)} điểm %`;
}

export function fmtDateVN(isoDate) {
  if (!isoDate) return '';
  const parts = String(isoDate).split('-');
  if (parts.length !== 3) return String(isoDate);
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function fmtNowVN() {
  const now = new Date();
  return now.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function downloadCsv(filename, headers, rows) {
  const esc = (v) => {
    const s = String(v ?? '');
    return s.includes(',') || s.includes('"') || s.includes('\n')
      ? `"${s.replace(/"/g, '""')}"`
      : s;
  };
  const csv = '\uFEFF' + [headers.map(esc).join(','), ...rows.map((r) => r.map(esc).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 500);
}

// Lightweight CSV / TSV parser (supports Excel paste with tabs, commas, quoted strings)
export function parseDelimitedText(rawText) {
  const cleaned = String(rawText || '').replace(/^\uFEFF/, '').trim();
  if (!cleaned) return { headers: [], rows: [], delimiter: ',' };
  const lines = cleaned.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) return { headers: [], rows: [], delimiter: ',' };

  const first = lines[0];
  const tabCount = (first.match(/\t/g) || []).length;
  const semiCount = (first.match(/;/g) || []).length;
  const commaCount = (first.match(/,/g) || []).length;
  const delimiter = tabCount >= commaCount && tabCount > 0 ? '\t' : semiCount > commaCount ? ';' : ',';

  const splitLine = (line) => {
    if (delimiter === '\t') return line.split('\t').map((c) => c.trim());
    const out = [];
    let cur = '';
    let inQ = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQ && line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQ = !inQ;
        }
      } else if (ch === delimiter && !inQ) {
        out.push(cur.trim());
        cur = '';
      } else {
        cur += ch;
      }
    }
    out.push(cur.trim());
    return out;
  };

  const headers = splitLine(lines[0]).map((h0) => h0.replace(/^"|"$/g, '').trim());
  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    const cells = splitLine(lines[i]);
    if (cells.length === 1 && cells[0] === '') continue;
    const obj = {};
    headers.forEach((hdr, idx) => {
      obj[hdr] = cells[idx] !== undefined ? cells[idx] : '';
    });
    rows.push(obj);
  }
  return { headers, rows, delimiter };
}

// Convert custom pasted/uploaded tabular rows into unified Be Dashboard dataset synced across ALL 3 pages!
export function buildCustomDatasetFromRows(rows, baseData, sourceLabel = 'Dữ liệu tùy chỉnh') {
  const zonesById = new Map(baseData.overview.zones.map((z) => [z.zone_id, z]));
  const svcList = baseData.overview.services; // ['beBike', 'beCar 4 chỗ', 'beCar 7 chỗ']
  const bucketMap = baseData.dispatch.bucket_meta;
  const defaultDate = baseData.dispatch.default_tomorrow_date;

  const num = (obj, keys, fallback = 0) => {
    for (const k of keys) {
      if (obj[k] !== undefined && obj[k] !== '') {
        const v = Number(String(obj[k]).replace(/,/g, '.').replace(/[^\d.-]/g, ''));
        if (!Number.isNaN(v)) return v;
      }
    }
    return fallback;
  };
  const str = (obj, keys, fallback = '') => {
    for (const k of keys) {
      if (obj[k] !== undefined && String(obj[k]).trim() !== '') return String(obj[k]).trim();
    }
    return fallback;
  };

  const kpiAgg = new Map();
  const hmAgg = new Map();
  const slotAgg = new Map();
  const rainZoneAgg = new Map();

  let validCount = 0;

  for (const r of rows) {
    let zid = str(r, ['zone_id', 'ma_khu', 'zone', 'khu_vuc'], '').toUpperCase();
    if (/^Z\d$/.test(zid)) zid = 'Z0' + zid.slice(1);
    if (!zonesById.has(zid)) continue;
    validCount++;

    const zMeta = zonesById.get(zid);
    const req = Math.max(1, Math.round(num(r, ['total_requests', 'requests', 'yeu_cau', 'req'], 100)));
    const nd = Math.max(0, Math.min(req, Math.round(num(r, ['no_driver', 'no_driver_requests', 'khong_co_tai_xe', 'nd'], Math.round(req * 0.08)))));
    const rc = Math.max(0, Math.min(req - nd, Math.round(num(r, ['rider_cancels', 'khach_huy', 'rc'], Math.round(req * 0.07)))));
    const dc = Math.max(0, Math.min(req - nd - rc, Math.round(num(r, ['driver_cancels', 'tai_xe_huy', 'dc'], Math.round(req * 0.04)))));
    const comp = Math.max(0, Math.min(req, Math.round(num(r, ['completed_trips', 'completed', 'hoan_thanh', 'comp'], req - nd - rc - dc))));

    const hrRaw = Math.max(0, Math.min(23, Math.round(num(r, ['hour', 'gio', 'hr'], 18))));
    const isRain = num(r, ['is_rain', 'mua', 'rain'], 0) >= 1 ? 1 : 0;
    const isEvent = num(r, ['is_event', 'su_kien', 'event'], 0) >= 1 ? 1 : 0;
    const svcStr = str(r, ['service', 'dich_vu', 'loai_dich_vu'], 'beBike').toLowerCase();
    const si = svcStr.includes('7') ? 2 : svcStr.includes('4') || svcStr.includes('car') ? 1 : 0;
    const pCode = num(r, ['year', 'nam'], 2025) === 2024 ? 0 : 2;
    const bCode = str(r, ['bucket_3h', 'khung_3h', 'bucket'], `B${Math.floor(hrRaw / 3)}`).toUpperCase();
    const dateVal = str(r, ['date', 'ngay'], defaultDate);
    const addDrv = Math.max(0, Math.round(num(r, ['additional_drivers', 'additional_drivers_needed', 'can_bo_sung', 'add_drv'], calcRequiredDrivers(nd, 3))));

    // 1. KPI cube
    const kKey = `${pCode}|${zid}|${si}|${isRain}`;
    const kc = kpiAgg.get(kKey) || [pCode, zid, si, isRain, 0, 0, 0, 0, 0];
    kc[4] += req; kc[5] += comp; kc[6] += rc; kc[7] += dc; kc[8] += nd;
    kpiAgg.set(kKey, kc);

    // 2. Heatmap cube
    const hKey = `${zid}|${hrRaw}|${isRain}`;
    const hc = hmAgg.get(hKey) || [zid, hrRaw, isRain, 0, 0, 0, 0];
    hc[3] += req; hc[4] += nd; hc[5] += rc; hc[6] += dc;
    hmAgg.set(hKey, hc);

    // 3. Dispatch slot
    const sKey = `${dateVal}|${bCode}|${zid}`;
    const sc = slotAgg.get(sKey) || {
      d: dateVal, b: bCode, bt: bucketMap[bCode] || '18h–21h', z: zid, zn: zMeta.zone_name, zt: zMeta.zone_type,
      rn: isRain, ev: isEvent, pred100: 0, act100: 0, nd100: 0, req_drv: 0, base_drv: 0, add_drv: 0, prod: 0.8,
    };
    sc.pred100 += req * 5;
    sc.act100 += req * 5;
    sc.nd100 += nd * 5;
    sc.add_drv += addDrv;
    sc.req_drv = Number((sc.pred100 / 2.4).toFixed(1));
    sc.base_drv = Number(Math.max(0, sc.req_drv - sc.add_drv).toFixed(1));
    sc.rn = Math.max(sc.rn, isRain);
    sc.ev = Math.max(sc.ev, isEvent);
    slotAgg.set(sKey, sc);

    // 4. Rain/Dry zone summary
    const rz = rainZoneAgg.get(zid) || {
      dryReq: 0, dryNd: 0, dryRc: 0, wetReq: 0, wetNd: 0, wetRc: 0,
    };
    if (isRain === 1) { rz.wetReq += req; rz.wetNd += nd; rz.wetRc += rc; }
    else { rz.dryReq += req; rz.dryNd += nd; rz.dryRc += rc; }
    rainZoneAgg.set(zid, rz);
  }

  if (validCount === 0) {
    throw new Error('Không tìm thấy mã khu vực hợp lệ (Z01–Z30) trong dữ liệu vừa nạp. Hãy kiểm tra cột zone_id.');
  }

  const slotsArr = Array.from(slotAgg.values()).sort((a, b) => b.add_drv - a.add_drv);
  const customDates = Array.from(new Set(slotsArr.map((s) => s.d))).sort();

  // Merge custom rain/dry metrics onto 30 zones table using standardized metrics.js
  const rainFloodUpdated = baseData.cancelData.rain_flood_30zones.map((z) => {
    const agg = rainZoneAgg.get(z.zone_id);
    if (!agg) return z;
    const ndrDry = agg.dryReq > 0 ? roundTo(calcNoDriverRate(agg.dryNd, agg.dryReq), 2) : z.ndr_dry;
    const ndrWet = agg.wetReq > 0 ? roundTo(calcNoDriverRate(agg.wetNd, agg.wetReq), 2) : z.ndr_wet;
    const rcrDry = agg.dryReq - agg.dryNd > 0 ? roundTo(calcCancelRate(agg.dryRc, agg.dryReq - agg.dryNd), 2) : z.rcr_dry;
    const rcrWet = agg.wetReq - agg.wetNd > 0 ? roundTo(calcCancelRate(agg.wetRc, agg.wetReq - agg.wetNd), 2) : z.rcr_wet;
    return {
      ...z,
      ndr_dry: ndrDry,
      ndr_wet: ndrWet,
      d_ndr_pp: calcPointDiff(ndrWet, ndrDry, 1),
      rcr_dry: rcrDry,
      rcr_wet: rcrWet,
    };
  }).sort((a, b) => b.d_ndr_pp - a.d_ndr_pp);

  // Build custom 7d series from slots
  const seriesBySlot = new Map();
  for (const s of slotsArr) {
    const lbl = `${s.d.slice(5)} ${s.b}`;
    const cur = seriesBySlot.get(lbl) || { label: lbl, date: s.d, bucket: s.b, act100: 0, pred100: 0, base1_100: 0, nd100: 0 };
    cur.act100 += s.act100;
    cur.pred100 += Math.round(s.pred100 * 1.03);
    cur.base1_100 += Math.round(s.pred100 * 0.92);
    cur.nd100 += s.nd100;
    seriesBySlot.set(lbl, cur);
  }

  // Recompute citywide dry vs wet shock for custom dataset using metrics.js
  let totDryReq = 0, totDryNd = 0, totWetReq = 0, totWetNd = 0;
  for (const agg of rainZoneAgg.values()) {
    totDryReq += agg.dryReq; totDryNd += agg.dryNd;
    totWetReq += agg.wetReq; totWetNd += agg.wetNd;
  }
  const custNdrDry = totDryReq > 0 ? roundTo(calcNoDriverRate(totDryNd, totDryReq), 2) : baseData.cancelData.rain_citywide_shock.ndr_dry_pct;
  const custNdrWet = totWetReq > 0 ? roundTo(calcNoDriverRate(totWetNd, totWetReq), 2) : baseData.cancelData.rain_citywide_shock.ndr_wet_pct;

  return {
    sourceMode: 'CUSTOM',
    sourceLabel: `${sourceLabel} (${validCount} dòng)`,
    overview: {
      ...baseData.overview,
      kpi_cube: Array.from(kpiAgg.values()),
      heatmap_cube: Array.from(hmAgg.values()),
    },
    dispatch: {
      ...baseData.dispatch,
      dates_7d: customDates,
      default_tomorrow_date: customDates[0] || defaultDate,
      slots_7d: slotsArr,
      fc_7d_series: Array.from(seriesBySlot.values()).sort((a, b) => a.label.localeCompare(b.label)),
    },
    cancelData: {
      ...baseData.cancelData,
      rain_citywide_shock: {
        ...baseData.cancelData.rain_citywide_shock,
        ndr_dry_pct: custNdrDry,
        ndr_wet_pct: custNdrWet,
        delta_ndr_pp: calcPointDiff(custNdrWet, custNdrDry, 1),
      },
      rain_flood_30zones: rainFloodUpdated,
    },
    survival: baseData.survival,
  };
}

export const SAMPLE_PASTE_CSV = `date,zone_id,hour,bucket_3h,service,is_rain,is_event,total_requests,completed,rider_cancels,driver_cancels,no_driver,additional_drivers
2025-10-01,Z13,18,B6,beBike,1,0,185,128,16,7,34,38
2025-10-01,Z21,17,B5,beCar 4 chỗ,1,0,140,89,14,5,32,31
2025-10-01,Z01,20,B6,beBike,0,1,240,152,18,8,62,46
2025-10-01,Z11,18,B6,beBike,1,0,165,112,15,6,32,29
2025-10-01,Z29,19,B6,beBike,1,0,92,48,22,4,18,22
2025-10-01,Z19,17,B5,beCar 4 chỗ,1,0,130,88,12,5,25,24
2025-10-01,Z03,08,B2,beBike,0,0,195,168,11,6,10,14
2025-10-01,Z26,18,B6,beBike,0,0,78,51,18,3,6,9
2025-10-01,Z13,10,B3,beCar 7 chỗ,0,0,150,126,10,5,9,18
2025-10-01,Z09,18,B6,beBike,1,0,120,82,11,4,23,21
2025-10-01,Z01,12,B4,beCar 4 chỗ,0,0,175,154,10,5,6,8
2025-10-01,Z21,11,B3,beBike,0,0,115,99,8,4,4,6`;

// Crisp inline SVG icons (Lucide-style)
export function Icon({ name, className = 'w-5 h-5' }) {
  const paths = {
    radar: [
      h('circle', { key: 1, cx: 12, cy: 12, r: 9 }),
      h('circle', { key: 2, cx: 12, cy: 12, r: 5 }),
      h('path', { key: 3, d: 'M12 12l6-4' }),
    ],
    alert: [
      h('path', { key: 1, d: 'M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z' }),
      h('line', { key: 2, x1: 12, y1: 9, x2: 12, y2: 13 }),
      h('line', { key: 3, x1: 12, y1: 17, x2: 12.01, y2: 17 }),
    ],
    users: [
      h('path', { key: 1, d: 'M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2' }),
      h('circle', { key: 2, cx: 9, cy: 7, r: 4 }),
      h('path', { key: 3, d: 'M23 21v-2a4 4 0 0 0-3-3.87' }),
      h('path', { key: 4, d: 'M16 3.13a4 4 0 0 1 0 7.75' }),
    ],
    shield: [
      h('path', { key: 1, d: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z' }),
      h('path', { key: 2, d: 'M9 12l2 2 4-4' }),
    ],
    filter: [
      h('polygon', { key: 1, points: '22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3' }),
    ],
    download: [
      h('path', { key: 1, d: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4' }),
      h('polyline', { key: 2, points: '7 10 12 15 17 10' }),
      h('line', { key: 3, x1: 12, y1: 15, x2: 12, y2: 3 }),
    ],
    upload: [
      h('path', { key: 1, d: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4' }),
      h('polyline', { key: 2, points: '17 8 12 3 7 8' }),
      h('line', { key: 3, x1: 12, y1: 3, x2: 12, y2: 15 }),
    ],
    database: [
      h('ellipse', { key: 1, cx: 12, cy: 5, rx: 9, ry: 3 }),
      h('path', { key: 2, d: 'M21 12c0 1.66-4 3-9 3s-9-1.34-9-3' }),
      h('path', { key: 3, d: 'M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5' }),
    ],
    printer: [
      h('polyline', { key: 1, points: '6 9 6 2 18 2 18 9' }),
      h('path', { key: 2, d: 'M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2' }),
      h('rect', { key: 3, x: 6, y: 14, width: 12, height: 8 }),
    ],
    logout: [
      h('path', { key: 1, d: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4' }),
      h('polyline', { key: 2, points: '16 17 21 12 16 7' }),
      h('line', { key: 3, x1: 21, y1: 12, x2: 9, y2: 12 }),
    ],
    lock: [
      h('rect', { key: 1, x: 3, y: 11, width: 18, height: 11, rx: 2, ry: 2 }),
      h('path', { key: 2, d: 'M7 11V7a5 5 0 0 1 10 0v4' }),
    ],
    clock: [
      h('circle', { key: 1, cx: 12, cy: 12, r: 10 }),
      h('polyline', { key: 2, points: '12 6 12 12 16 14' }),
    ],
    x: [
      h('line', { key: 1, x1: 18, y1: 6, x2: 6, y2: 18 }),
      h('line', { key: 2, x1: 6, y1: 6, x2: 18, y2: 18 }),
    ],
    reset: [
      h('polyline', { key: 1, points: '1 4 1 10 7 10' }),
      h('path', { key: 2, d: 'M3.51 15a9 9 0 1 0 2.13-9.36L1 10' }),
    ],
    bolt: [
      h('polygon', { key: 1, points: '13 2 3 14 12 14 11 22 21 10 12 10 13 2' }),
    ],
    check: [
      h('polyline', { key: 1, points: '20 6 9 17 4 12' }),
    ],
    bot: [
      h('rect', { key: 1, x: 3, y: 8, width: 18, height: 12, rx: 3 }),
      h('path', { key: 2, d: 'M12 2v6' }),
      h('circle', { key: 3, cx: 9, cy: 14, r: 1.5 }),
      h('circle', { key: 4, cx: 15, cy: 14, r: 1.5 }),
    ],
    send: [
      h('line', { key: 1, x1: 22, y1: 2, x2: 11, y2: 13 }),
      h('polygon', { key: 2, points: '22 2 15 22 11 13 2 9 22 2' }),
    ],
    search: [
      h('circle', { key: 1, cx: 11, cy: 11, r: 8 }),
      h('line', { key: 2, x1: 21, y1: 21, x2: 16.65, y2: 16.65 }),
    ],
    home: [
      h('path', { key: 1, d: 'M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z' }),
      h('polyline', { key: 2, points: '9 22 9 12 15 12 15 22' }),
    ],
    folder: [
      h('path', { key: 1, d: 'M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z' }),
    ],
  };

  return h(
    'svg',
    {
      className,
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      strokeWidth: 2,
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
    },
    paths[name] || null
  );
}

export function KpiCard({ title, titleHint, value, sub, badge, badgeHint, badgeTone = 'slate', accentBorder = false }) {
  const toneCls = {
    slate: 'bg-slate-100 text-slate-700',
    green: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
    red: 'bg-red-50 text-red-700 border border-red-200',
    amber: 'bg-amber-50 text-amber-800 border border-amber-200',
    navy: 'bg-[#0F172A] text-[#FFC400]',
  }[badgeTone] || 'bg-slate-100 text-slate-700';

  const topBorderCls = {
    slate: 'border-t-[#0F172A]',
    green: 'border-t-[#10B981]',
    red: 'border-t-[#EF4444]',
    amber: 'border-t-[#FFC400]',
    navy: 'border-t-[#0F172A]',
  }[badgeTone] || 'border-t-[#0F172A]';

  return h(
    'div',
    {
      className: `be-card rounded-2xl p-5 border-t-2 ${topBorderCls} transition-all duration-200 hover:-translate-y-0.5 ${
        accentBorder ? 'ring-1 ring-[#FFC400]/50' : ''
      }`,
    },
    h(
      'div',
      { className: 'flex items-start justify-between gap-2' },
      h('span', { className: 'text-xs font-semibold uppercase tracking-wide text-slate-500', title: titleHint || undefined }, title),
      badge &&
        h(
          'span',
          {
            title: badgeHint || undefined,
            className: `text-[11px] font-semibold px-2.5 py-0.5 rounded-full whitespace-nowrap shrink-0 ${badgeHint ? 'cursor-help' : ''} ${toneCls}`,
          },
          badge
        )
    ),
    h('div', { className: 'mt-2.5 text-2xl sm:text-[28px] font-extrabold text-[#0F172A] tabular-nums tracking-tight' }, value),
    sub && h('p', { className: 'mt-1.5 text-xs text-slate-500 leading-relaxed' }, sub)
  );
}
