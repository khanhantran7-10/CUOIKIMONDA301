import { h, COLORS, fmtInt, fmtDec, fmtPct, fmtPointDiff, KpiCard } from './utils.js';
import { calcNoDriverRate, calcCancelRate, calcPointDiff, roundTo } from './metrics.js';
import { EChartBox } from './EChartBox.js';

const { useMemo, useState } = window.React;

export function Page2Cancellations({ overview, cancelData, filters, filteredKpi, selectedZonesSet }) {
  const [floodFilter, setFloodFilter] = useState('TOP5'); // 'TOP5' | 'FLOOD10' | 'ALL30'

  // Donut chart: Lost request composition (synced 100% with filteredKpi)
  const lossDonutOption = useMemo(() => {
    const items = [
      { name: 'Khách hủy chuyến', value: filteredKpi.rc * 5, itemStyle: { color: COLORS.amber } },
      { name: 'Thiếu xe (Không có tài xế)', value: filteredKpi.nd * 5, itemStyle: { color: COLORS.red } },
      { name: 'Tài xế hủy chuyến', value: filteredKpi.dc * 5, itemStyle: { color: COLORS.purple } },
    ];
    return {
      tooltip: {
        trigger: 'item',
        backgroundColor: '#0F172A',
        textStyle: { color: '#F8FAFC', fontSize: 12 },
        formatter: (p) => `<b>${p.name}</b><br/>${fmtInt(p.value)} đơn (100%) — <b>${fmtDec(p.percent, 1)}%</b> tổng thất thoát`,
      },
      legend: { bottom: 2, left: 'center', textStyle: { fontSize: 11, color: '#334155' } },
      series: [
        {
          type: 'pie',
          radius: ['46%', '72%'],
          center: ['50%', '44%'],
          label: { show: true, formatter: '{d}%', fontWeight: 700, fontSize: 12 },
          data: items,
        },
      ],
    };
  }, [filteredKpi]);

  // Dynamic Zone-Type Bar Chart computed strictly via metrics.js from overview.kpi_cube
  const zoneTypeBarOption = useMemo(() => {
    const zTypeMap = new Map(overview.zones.map((z) => [z.zone_id, z.zone_type]));
    const pObj = overview.periods.find((p) => p.id === filters.period) || overview.periods[0];
    const allowedP = new Set(pObj.codes);
    const svcFilter = filters.service === 'ALL' ? null : Number(filters.service);

    const order = ['Trung tâm', 'Nội thành', 'Ven ngoại thành'];
    const acc = new Map(order.map((k) => [k, { req: 0, rc: 0, dc: 0, nd: 0 }]));

    for (const row of overview.kpi_cube) {
      const [p, z, si, r, q, , rcn, dcn, ndn] = row;
      if (!allowedP.has(p)) continue;
      if (!selectedZonesSet.has(z)) continue;
      if (svcFilter !== null && si !== svcFilter) continue;
      if (filters.weather === 'RAIN' && r !== 1) continue;
      if (filters.weather === 'DRY' && r !== 0) continue;
      const zt = zTypeMap.get(z);
      if (!acc.has(zt)) continue;
      const cur = acc.get(zt);
      cur.req += q;
      cur.rc += rcn;
      cur.dc += dcn;
      cur.nd += ndn;
    }

    const activeTypes = order.filter((k) => acc.get(k).req > 0);
    const rows = (activeTypes.length ? activeTypes : order).map((k) => {
      const v = acc.get(k);
      const matched = Math.max(v.req - v.nd, 0);
      return {
        zone_type: k,
        rcr_matched_pct: roundTo(calcCancelRate(v.rc, matched), 2),
        ndr_pct: roundTo(calcNoDriverRate(v.nd, v.req), 2),
        dcr_matched_pct: roundTo(calcCancelRate(v.dc, matched), 2),
      };
    });

    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        backgroundColor: '#0F172A',
        textStyle: { color: '#F8FAFC', fontSize: 12 },
      },
      legend: { top: 2, left: 'center', itemGap: 14, textStyle: { fontSize: 11, color: '#334155' } },
      grid: { top: 58, left: 58, right: 18, bottom: 32 },
      xAxis: { type: 'category', data: rows.map((r) => r.zone_type), axisLabel: { fontWeight: 700, color: '#0F172A' } },
      yAxis: {
        type: 'value',
        name: 'Tỷ lệ (%)',
        nameLocation: 'middle',
        nameGap: 42,
        nameTextStyle: { fontSize: 11, fontWeight: 600, color: '#475569' },
        splitLine: { lineStyle: { color: '#E2E8F0', type: 'dashed' } },
      },
      series: [
        { name: 'Khách hủy (đã có xe)', type: 'bar', data: rows.map((r) => r.rcr_matched_pct), itemStyle: { color: COLORS.amber, borderRadius: [6, 6, 0, 0] } },
        { name: 'Thiếu xe (Không có tài xế)', type: 'bar', data: rows.map((r) => r.ndr_pct), itemStyle: { color: COLORS.red, borderRadius: [6, 6, 0, 0] } },
        { name: 'Tài xế hủy (đã nhận)', type: 'bar', data: rows.map((r) => r.dcr_matched_pct), itemStyle: { color: COLORS.purple, borderRadius: [6, 6, 0, 0] } },
      ],
    };
  }, [overview.zones, overview.periods, overview.kpi_cube, filters, selectedZonesSet]);

  // Breakpoint calculations strictly via metrics.js calcPointDiff
  const etaJumpPt = calcPointDiff(
    cancelData.breakpoints.eta_steepest_jump.to_prob_pct,
    cancelData.breakpoints.eta_steepest_jump.from_prob_pct,
    1
  );
  const surgeJumpPt = calcPointDiff(
    cancelData.breakpoints.surge_steepest_jump.to_prob_pct,
    cancelData.breakpoints.surge_steepest_jump.from_prob_pct,
    1
  );

  // PDP ETA Chart
  const pdpEtaOption = useMemo(() => {
    const pts = cancelData.pdp_eta;
    return {
      tooltip: {
        trigger: 'axis',
        backgroundColor: '#0F172A',
        textStyle: { color: '#F8FAFC', fontSize: 12 },
        formatter: (arr) => {
          const p = arr[0];
          return `<b>Thời gian chờ đón: ${p.axisValue} phút</b><br/>Xác suất khách hủy: <b style="color:#FFC400">${fmtDec(p.data, 1)}%</b>`;
        },
      },
      grid: { top: 44, left: 58, right: 20, bottom: 42 },
      xAxis: {
        type: 'category',
        name: 'Thời gian chờ đón (phút)',
        nameLocation: 'middle',
        nameGap: 26,
        nameTextStyle: { fontSize: 11, fontWeight: 600, color: '#475569' },
        data: pts.map((p) => String(p.value)),
        axisLabel: { fontSize: 10.5 },
      },
      yAxis: {
        type: 'value',
        name: 'Xác suất khách hủy (%)',
        nameLocation: 'middle',
        nameGap: 42,
        nameTextStyle: { fontSize: 11, fontWeight: 600, color: '#475569' },
        splitLine: { lineStyle: { color: '#E2E8F0', type: 'dashed' } },
      },
      series: [
        {
          type: 'line',
          data: pts.map((p) => p.mean_cancel_prob_pct),
          smooth: 0.15,
          symbolSize: 7,
          lineStyle: { width: 3, color: COLORS.navy },
          itemStyle: { color: COLORS.navy },
          areaStyle: { color: 'rgba(15, 23, 42, 0.08)' },
          markLine: {
            symbol: 'none',
            lineStyle: { color: COLORS.red, type: 'dashed', width: 2.2 },
            label: {
              formatter: `Ngưỡng hủy mạnh > 8 phút (${fmtPointDiff(etaJumpPt, 1)})`,
              color: '#DC2626',
              fontWeight: 700,
              fontSize: 11,
              backgroundColor: '#FEF2F2',
              padding: [4, 7],
              borderRadius: 4,
              distance: 6,
            },
            data: [{ xAxis: '8.0' }],
          },
        },
      ],
    };
  }, [cancelData.pdp_eta, etaJumpPt]);

  // PDP Surge Chart
  const pdpSurgeOption = useMemo(() => {
    const pts = cancelData.pdp_surge;
    return {
      tooltip: {
        trigger: 'axis',
        backgroundColor: '#0F172A',
        textStyle: { color: '#F8FAFC', fontSize: 12 },
        formatter: (arr) => {
          const p = arr[0];
          return `<b>Hệ số giá cao điểm: ${p.axisValue} lần</b><br/>Xác suất khách hủy: <b style="color:#FFC400">${fmtDec(p.data, 1)}%</b>`;
        },
      },
      grid: { top: 44, left: 58, right: 20, bottom: 42 },
      xAxis: {
        type: 'category',
        name: 'Hệ số giá cao điểm (lần)',
        nameLocation: 'middle',
        nameGap: 26,
        nameTextStyle: { fontSize: 11, fontWeight: 600, color: '#475569' },
        data: pts.map((p) => String(p.value)),
        axisLabel: { fontSize: 10.5 },
      },
      yAxis: {
        type: 'value',
        name: 'Xác suất khách hủy (%)',
        nameLocation: 'middle',
        nameGap: 42,
        nameTextStyle: { fontSize: 11, fontWeight: 600, color: '#475569' },
        splitLine: { lineStyle: { color: '#E2E8F0', type: 'dashed' } },
      },
      series: [
        {
          type: 'line',
          data: pts.map((p) => p.mean_cancel_prob_pct),
          smooth: 0.12,
          symbolSize: 7,
          lineStyle: { width: 3, color: COLORS.orange },
          itemStyle: { color: COLORS.orange },
          areaStyle: { color: 'rgba(249, 115, 22, 0.12)' },
          markLine: {
            symbol: 'none',
            lineStyle: { color: COLORS.red, type: 'dashed', width: 2.2 },
            label: {
              formatter: `Ngưỡng hủy mạnh > 1,5 lần (${fmtPointDiff(surgeJumpPt, 1)})`,
              color: '#DC2626',
              fontWeight: 700,
              fontSize: 11,
              backgroundColor: '#FEF2F2',
              padding: [4, 7],
              borderRadius: 4,
              distance: 6,
            },
            data: [{ xAxis: '1.5' }],
          },
        },
      ],
    };
  }, [cancelData.pdp_surge, surgeJumpPt]);

  // Hourly Rain Shock Chart (06h-23h) — Plain Vietnamese legends!
  const rainHourlyOption = useMemo(() => {
    const hrs = cancelData.rain_by_hour_06_23;
    return {
      tooltip: {
        trigger: 'axis',
        backgroundColor: '#0F172A',
        textStyle: { color: '#F8FAFC', fontSize: 12 },
      },
      legend: { top: 2, left: 'center', itemGap: 12, textStyle: { fontSize: 10.5, color: '#334155' } },
      grid: { top: 62, left: 58, right: 58, bottom: 32 },
      xAxis: {
        type: 'category',
        data: hrs.map((r) => `${String(r.hour).padStart(2, '0')}h`),
        axisLabel: { fontSize: 10.5 },
      },
      yAxis: [
        {
          type: 'value',
          name: 'Biến động Cầu & Cung (%)',
          nameLocation: 'middle',
          nameGap: 42,
          nameTextStyle: { fontSize: 10.5, fontWeight: 600, color: '#475569' },
          splitLine: { lineStyle: { color: '#E2E8F0', type: 'dashed' } },
        },
        {
          type: 'value',
          name: 'Mức tăng thiếu xe (điểm %)',
          nameLocation: 'middle',
          nameGap: 42,
          nameTextStyle: { fontSize: 10.5, fontWeight: 600, color: '#B45309' },
          splitLine: { show: false },
        },
      ],
      series: [
        { name: 'Nhu cầu khi mưa (%)', type: 'line', data: hrs.map((r) => r.d_req_pct), smooth: 0.2, lineStyle: { width: 2.5, color: COLORS.blue }, itemStyle: { color: COLORS.blue } },
        { name: 'Tài xế trực tuyến (%)', type: 'line', data: hrs.map((r) => r.d_sup_pct), smooth: 0.2, lineStyle: { width: 2.5, color: COLORS.red }, itemStyle: { color: COLORS.red } },
        { name: 'Mức tăng thiếu xe (điểm %)', type: 'bar', yAxisIndex: 1, data: hrs.map((r) => calcPointDiff(r.ndr_wet, r.ndr_dry, 1)), itemStyle: { color: 'rgba(255, 196, 0, 0.55)', borderRadius: [4, 4, 0, 0] } },
      ],
    };
  }, [cancelData.rain_by_hour_06_23]);

  const crosstabMatrix = useMemo(() => {
    const etaBins = [];
    const surgeBins = [];
    const map = new Map();
    for (const r of cancelData.crosstab_eta_surge) {
      if (!etaBins.includes(r.eta_bin)) etaBins.push(r.eta_bin);
      if (!surgeBins.includes(r.surge_bin)) surgeBins.push(r.surge_bin);
      map.set(`${r.eta_bin}|${r.surge_bin}`, r);
    }
    return { etaBins, surgeBins, map };
  }, [cancelData.crosstab_eta_surge]);

  // Compute consistent 1-decimal point diff via calcPointDiff so (Thiếu xe Mưa - Thiếu xe Khô) ALWAYS matches 100%!
  const floodRows = useMemo(() => {
    return cancelData.rain_flood_30zones
      .filter((z) => {
        if (!selectedZonesSet.has(z.zone_id)) return false;
        if (floodFilter === 'TOP5') return z.is_lowlying_5 === 1;
        if (floodFilter === 'FLOOD10') return z.is_flood_ext === 1;
        return true;
      })
      .map((z) => ({
        ...z,
        ndr_dry_1d: roundTo(z.ndr_dry, 1),
        ndr_wet_1d: roundTo(z.ndr_wet, 1),
        diff_pt_1d: calcPointDiff(z.ndr_wet, z.ndr_dry, 1),
      }))
      .sort((a, b) => b.diff_pt_1d - a.diff_pt_1d);
  }, [cancelData.rain_flood_30zones, selectedZonesSet, floodFilter]);

  const cityRainDiff = calcPointDiff(
    cancelData.rain_citywide_shock.ndr_wet_pct,
    cancelData.rain_citywide_shock.ndr_dry_pct,
    1
  );
  const totalLost100 = (filteredKpi.rc + filteredKpi.dc + filteredKpi.nd) * 5;

  return h(
    'div',
    { className: 'space-y-6' },

    // Row 1: 4 Plain-Vietnamese KPI Cards (metrics.js)
    h(
      'div',
      { className: 'grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4' },
      h(KpiCard, {
        title: 'Tỷ lệ khách hủy (đã có xe)',
        titleHint: 'Rider Cancel Rate trên các yêu cầu đã ghép tài xế (RCR_matched)',
        value: fmtPct(filteredKpi.rcrMatchedPct, 2),
        badge: 'Lý do #1: Chờ đón lâu',
        badgeHint: 'TreeSHAP: Thời gian chờ đón (ETA) chiếm 65,44% nguyên nhân khách hủy',
        badgeTone: 'amber',
        sub: `Trên tổng yêu cầu: ${fmtPct(filteredKpi.rcrAllPct, 2)} · ${fmtInt(filteredKpi.rc * 5)} đơn (100%)`,
      }),
      h(KpiCard, {
        title: 'Tỷ lệ tài xế hủy (đã nhận)',
        titleHint: 'Driver Cancel Rate trên các yêu cầu đã ghép tài xế (DCR_matched)',
        value: fmtPct(filteredKpi.dcrMatchedPct, 2),
        badge: '10% TX hủy = 27,3% tổng',
        badgeHint: 'Top 10% tài xế hủy nhiều nhất gây ra 27,25% tổng lượng tài xế hủy',
        badgeTone: 'slate',
        sub: `Cuốc ngắn ≤3km bị hủy cao nhất (${fmtPct(cancelData.driver_cancel_tests.by_distance_pct['≤3km'], 1)})`,
      }),
      h(KpiCard, {
        title: 'Tỷ lệ thiếu xe (Không có tài xế)',
        titleHint: 'No-Driver Rate (NDR) = Không có tài xế / Tổng yêu cầu',
        value: fmtPct(filteredKpi.ndrPct, 2),
        badge: `Khi mưa: ${fmtPointDiff(cityRainDiff, 1)}`,
        badgeHint: 'So sánh ghép cặp 15.141 tầng cùng khu vực-giờ-thứ-tháng',
        badgeTone: 'red',
        sub: `Khô ${fmtPct(cancelData.rain_citywide_shock.ndr_dry_pct, 1)} → Mưa ${fmtPct(cancelData.rain_citywide_shock.ndr_wet_pct, 1)} (toàn TP.HCM)`,
      }),
      h(KpiCard, {
        title: 'Tổng số chuyến thất thoát (100%)',
        titleHint: 'Tổng Khách hủy + Tài xế hủy + Không có tài xế quy đổi ×5',
        value: fmtInt(totalLost100),
        badge: `${fmtPct(filteredKpi.lossRatePct, 1)} tổng cầu`,
        badgeTone: 'navy',
        sub: 'Gồm Khách hủy, Tài xế hủy và Không có tài xế theo bộ lọc',
      })
    ),

    // Row 2: Full-width Donut + Full-width Synced Zone-Type Bar (1 chart per row)
    h(
      'div',
      { className: 'space-y-6' },
      h(
        'div',
        { className: 'w-full bg-white rounded-2xl p-5 shadow-sm border border-slate-200/80' },
        h('h3', { className: 'text-base font-bold text-[#0F172A]' }, 'Cơ cấu 3 nguyên nhân mất chuyến'),
        h('p', { className: 'text-xs text-slate-500 mb-2' }, 'Tự động tính lại theo Bộ lọc và Nguồn dữ liệu hiện tại'),
        h(EChartBox, { option: lossDonutOption, height: 390, title: 'Cơ cấu 3 nguyên nhân mất chuyến (Khách hủy · Thiếu xe · Tài xế hủy)' })
      ),
      h(
        'div',
        { className: 'w-full bg-white rounded-2xl p-5 shadow-sm border border-slate-200/80' },
        h(
          'div',
          { className: 'flex flex-wrap items-center justify-between gap-2 mb-2' },
          h(
            'div',
            null,
            h('h3', { className: 'text-base font-bold text-[#0F172A]' }, 'So sánh tỷ lệ hủy & thiếu xe theo Loại khu vực'),
            h('p', { className: 'text-xs text-slate-500', title: 'Hồi quy Logistic kiểm soát giờ, mưa, dịch vụ: Odds Ratio thất bại vùng ven = 2,475' }, 'Vùng ven ngoại thành có khách hủy ~20,4% — nguy cơ thất bại cao gấp 2,5 lần Trung tâm.')
          ),
          h('span', { className: 'text-[11px] font-bold px-2.5 py-1 rounded-full bg-red-50 text-red-700 border border-red-200 whitespace-nowrap' }, 'Ven: 5,7% cầu → 10,2% thất thoát')
        ),
        h(EChartBox, { option: zoneTypeBarOption, height: 400, title: 'So sánh tỷ lệ hủy & thiếu xe theo Loại khu vực' })
      )
    ),

    // Row 3: Dual Breakpoints (Wait Time & Surge) + Independent Verification Table
    h(
      'section',
      { className: 'bg-white rounded-2xl p-5 shadow-sm border border-slate-200/80 space-y-4' },
      h(
        'div',
        { className: 'flex flex-col md:flex-row md:items-center justify-between gap-2' },
        h(
          'div',
          null,
          h('h3', { className: 'text-base font-bold text-[#0F172A]' }, 'Tác động riêng của Thời gian chờ đón & Hệ số giá cao điểm (Ngưỡng hủy mạnh)'),
          h('p', { className: 'text-xs text-slate-500', title: 'Tương quan Pearson r(ETA, Surge) = +0,18; tách tác động thuần bằng Partial Dependence Plot (PDP)' }, 'Vì giờ thiếu xe thường kéo theo cả giá tăng lẫn chờ lâu, biểu đồ dưới đây tách riêng từng yếu tố để thấy đúng điểm khách bắt đầu hủy mạnh.')
        ),
        h(
          'div',
          { className: 'flex flex-wrap items-center gap-2 text-xs font-bold' },
          h('span', { className: 'px-3 py-1 rounded-full bg-[#0F172A] text-[#FFC400] whitespace-nowrap', title: 'Mức độ ảnh hưởng TreeSHAP = 65,44%' }, 'Ảnh hưởng Chờ đón: 65,4%'),
          h('span', { className: 'px-3 py-1 rounded-full bg-orange-100 text-orange-800 whitespace-nowrap', title: 'Mức độ ảnh hưởng TreeSHAP = 19,52%' }, 'Ảnh hưởng Giá cao điểm: 19,5%')
        )
      ),
      h(
        'div',
        { className: 'space-y-5' },
        h(
          'div',
          { className: 'w-full border border-slate-200/80 rounded-xl p-4 bg-slate-50/50' },
          h('div', { className: 'text-sm font-semibold text-[#0F172A] mb-1' }, `1. Ngưỡng thời gian chờ đón: Vượt 8 phút hủy vọt ${fmtPointDiff(etaJumpPt, 1)} (9,2% → 19,1%)`),
          h(EChartBox, { option: pdpEtaOption, height: 400, title: 'Ngưỡng gãy Thời gian chờ đón (ETA > 8 phút)' })
        ),
        h(
          'div',
          { className: 'w-full border border-slate-200/80 rounded-xl p-4 bg-slate-50/50' },
          h('div', { className: 'text-sm font-semibold text-[#0F172A] mb-1' }, `2. Ngưỡng hệ số giá: Vượt 1,5 lần hủy vọt ${fmtPointDiff(surgeJumpPt, 1)} (8,6% → 16,4%)`),
          h(EChartBox, { option: pdpSurgeOption, height: 400, title: 'Ngưỡng gãy Hệ số giá cao điểm (Surge > 1,5 lần)' })
        )
      ),
      h(
        'div',
        { className: 'pt-2' },
        h('h4', { className: 'text-sm font-bold text-[#0F172A] mb-2' }, 'Bảng đối chiếu độc lập: Tỷ lệ khách hủy (%) theo mức giá trong CÙNG thời gian chờ đón'),
        h(
          'div',
          { className: 'overflow-x-auto' },
          h(
            'table',
            { className: 'w-full min-w-[680px] text-xs text-center border-collapse rounded-xl overflow-hidden' },
            h(
              'thead',
              { className: 'bg-[#0F172A] text-white' },
              h(
                'tr',
                null,
                h('th', { className: 'py-2.5 px-3 text-left whitespace-nowrap' }, 'Thời gian chờ \\ Hệ số giá'),
                crosstabMatrix.surgeBins.map((sb) => h('th', { key: sb, className: 'py-2.5 px-3 font-bold whitespace-nowrap' }, sb))
              )
            ),
            h(
              'tbody',
              { className: 'divide-y divide-slate-200' },
              crosstabMatrix.etaBins.map((eb) =>
                h(
                  'tr',
                  { key: eb },
                  h('td', { className: 'py-2.5 px-3 text-left font-bold bg-slate-50 text-[#0F172A] whitespace-nowrap' }, eb),
                  crosstabMatrix.surgeBins.map((sb) => {
                    const cell = crosstabMatrix.map.get(`${eb}|${sb}`);
                    if (!cell) return h('td', { key: sb, className: 'py-2.5 px-3 text-slate-400 whitespace-nowrap' }, '—');
                    const v = cell.rcr_all_2y_pct;
                    const bg = v >= 35 ? 'bg-red-600 text-white' : v >= 20 ? 'bg-red-100 text-red-900' : v >= 12 ? 'bg-amber-100 text-amber-900' : 'bg-emerald-50 text-emerald-900';
                    return h(
                      'td',
                      { key: sb, className: `py-2 px-3 font-bold tabular-nums whitespace-nowrap ${bg}` },
                      h('div', null, `${fmtDec(v, 1)}%`),
                      h('div', { className: `text-[10px] font-normal ${v >= 35 ? 'text-red-100' : 'text-slate-500'}` }, `Q4: ${fmtDec(cell.rcr_q4_pct, 1)}%`)
                    );
                  })
                )
              )
            )
          )
        )
      )
    ),

    // Row 4: Full-width Rain & Flood Table + Full-width Hourly Rain Shock Chart
    h(
      'div',
      { className: 'space-y-6' },
      h(
        'div',
        { className: 'w-full bg-white rounded-2xl p-5 shadow-sm border border-slate-200/80' },
        h(
          'div',
          { className: 'flex flex-wrap items-center justify-between gap-2 mb-3' },
          h(
            'div',
            null,
            h('h3', { className: 'text-base font-bold text-[#0F172A]' }, 'So sánh Hủy & Thiếu xe: Khu vực Mưa / Ngập nặng vs. Không mưa'),
            h(
              'p',
              {
                className: 'text-xs text-slate-500 cursor-help',
                title: 'Kiểm định Mann-Whitney U = 125,0; p = 0,00028 (5 tiểu vùng ngập nặng +7,2 điểm % vs 25 khu vực còn lại +1,6 điểm %)',
              },
              '5 khu vực ngập nặng bị thiếu xe tăng gấp 4,5 lần so với 25 khu vực còn lại — ',
              h('strong', { className: 'text-[#0F172A]' }, 'Khác biệt có ý nghĩa thống kê rất cao'),
              ' (di chuột xem p-value).'
            )
          ),
          h(
            'div',
            { className: 'inline-flex rounded-xl bg-slate-100 p-1 text-xs font-semibold no-print' },
            [
              ['TOP5', '5 vùng ngập nặng'],
              ['FLOOD10', '10 quận ngập'],
              ['ALL30', 'Tất cả 30 khu'],
            ].map(([k, lbl]) =>
              h(
                'button',
                {
                  key: k,
                  onClick: () => setFloodFilter(k),
                  className: `px-2.5 py-1 rounded-lg whitespace-nowrap ${floodFilter === k ? 'bg-[#0F172A] text-[#FFC400]' : 'text-slate-600'}`,
                },
                lbl
              )
            )
          )
        ),
        h(
          'div',
          { className: 'overflow-x-auto max-h-[380px] overflow-y-auto' },
          floodRows.length === 0
            ? h('div', { className: 'p-6 text-center text-xs text-slate-500' }, 'Khu vực đang chọn không nằm trong nhóm lọc ngập này. Chọn "Tất cả 30 khu" để xem chi tiết.')
            : h(
                'table',
                { className: 'w-full min-w-[780px] text-xs text-left border-collapse' },
                h(
                  'thead',
                  { className: 'sticky top-0 bg-slate-50 text-[11px] text-slate-600 border-b border-slate-200 z-10' },
                  h(
                    'tr',
                    null,
                    h('th', { className: 'py-2.5 px-3 font-bold whitespace-nowrap min-w-[175px]' }, 'Khu vực'),
                    h('th', { className: 'py-2.5 px-3 font-bold text-center whitespace-nowrap' }, 'Cảnh báo ngập'),
                    h('th', { className: 'py-2.5 px-3 font-bold text-right whitespace-nowrap', title: 'Tỷ lệ yêu cầu không tìm được tài xế khi trời khô ráo' }, 'Thiếu xe (Khô)'),
                    h('th', { className: 'py-2.5 px-3 font-bold text-right whitespace-nowrap', title: 'Tỷ lệ yêu cầu không tìm được tài xế khi trời có mưa' }, 'Thiếu xe (Mưa)'),
                    h('th', { className: 'py-2.5 px-3 font-bold text-right whitespace-nowrap', title: 'Chênh lệch Thiếu xe (Mưa) trừ Thiếu xe (Khô), tính theo điểm phần trăm' }, 'Mức tăng thiếu xe'),
                    h('th', { className: 'py-2.5 px-3 font-bold text-right whitespace-nowrap', title: 'Tỷ lệ khách hủy khi trời khô so với khi trời mưa (RCR)' }, 'Khách hủy (Khô → Mưa)'),
                    h('th', { className: 'py-2.5 px-3 font-bold text-right whitespace-nowrap', title: 'Tỷ lệ thay đổi nhu cầu đặt xe / số tài xế trực tuyến khi mưa' }, 'Biến động Cầu / Cung')
                  )
                ),
                h(
                  'tbody',
                  { className: 'divide-y divide-slate-100' },
                  floodRows.map((z) =>
                    h(
                      'tr',
                      { key: z.zone_id, className: z.is_lowlying_5 ? 'bg-red-50/45 hover:bg-red-50/75' : 'hover:bg-slate-50' },
                      h(
                        'td',
                        { className: 'py-2.5 px-3 whitespace-nowrap' },
                        h('div', { className: 'font-bold text-[#0F172A]' }, `${z.zone_id} · ${z.zone_name}`),
                        h('div', { className: 'text-[10.5px] text-slate-500' }, `${z.district} · ${z.zone_type}`)
                      ),
                      h(
                        'td',
                        { className: 'py-2.5 px-3 text-center whitespace-nowrap' },
                        z.is_lowlying_5
                          ? h('span', { className: 'inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#EF4444] text-white whitespace-nowrap' }, 'Ngập nặng')
                          : z.is_flood_ext
                          ? h('span', { className: 'inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 whitespace-nowrap' }, 'Quận ngập')
                          : h('span', { className: 'text-slate-400 whitespace-nowrap' }, 'Bình thường')
                      ),
                      h('td', { className: 'py-2.5 px-3 text-right tabular-nums whitespace-nowrap text-slate-600' }, fmtPct(z.ndr_dry_1d, 1)),
                      h('td', { className: 'py-2.5 px-3 text-right tabular-nums whitespace-nowrap font-bold text-[#0F172A]' }, fmtPct(z.ndr_wet_1d, 1)),
                      h(
                        'td',
                        { className: 'py-2.5 px-3 text-right tabular-nums whitespace-nowrap' },
                        h('span', { className: `font-extrabold ${z.diff_pt_1d >= 5 ? 'text-[#DC2626]' : 'text-amber-700'}` }, fmtPointDiff(z.diff_pt_1d, 1))
                      ),
                      h('td', { className: 'py-2.5 px-3 text-right tabular-nums whitespace-nowrap text-slate-600' }, `${fmtDec(z.rcr_dry, 1)}% → ${fmtDec(z.rcr_wet, 1)}%`),
                      h('td', { className: 'py-2.5 px-3 text-right tabular-nums whitespace-nowrap' }, `+${fmtDec(z.d_req_pct, 1)}% / ${z.d_sup_pct >= 0 ? '+' : ''}${fmtDec(z.d_sup_pct, 1)}%`)
                    )
                  )
                )
              )
        )
      ),
      h(
        'div',
        { className: 'w-full bg-white rounded-2xl p-5 shadow-sm border border-slate-200/80' },
        h('h3', { className: 'text-base font-bold text-[#0F172A]' }, 'Diễn biến Cầu & Cung khi trời mưa theo khung giờ (06h–23h)'),
        h('p', { className: 'text-xs text-slate-500 mb-2' }, 'Khung tan tầm 16h–20h: Nhu cầu tăng mạnh +13% đến +16% nhưng tài xế trực tuyến hầu như không tăng (20h giảm -0,7%).'),
        h(EChartBox, { option: rainHourlyOption, height: 420, title: 'Diễn biến Cầu & Cung khi trời mưa theo khung giờ (06h–23h)' })
      )
    )
  );
}
