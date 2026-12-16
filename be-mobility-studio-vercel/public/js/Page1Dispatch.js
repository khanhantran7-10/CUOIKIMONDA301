import { h, COLORS, fmtInt, fmtDec, fmtPct, fmtDateVN, Icon, KpiCard } from './utils.js';
import { calcNoDriverRate, calcCancelRate, roundTo } from './metrics.js';
import { EChartBox } from './EChartBox.js';

const { useMemo, useState } = window.React;

export function getDispatchAction(slot) {
  if (slot.ev === 1) return 'Trực chiến trước 1 giờ tan sự kiện';
  if (slot.rn === 1 && ['Z09', 'Z11', 'Z19', 'Z21', 'Z29'].includes(slot.z)) {
    return 'Kích hoạt thưởng mưa vùng ngập nặng';
  }
  if (slot.z === 'Z13') return 'Bổ sung ca trực khu Sân bay / Tân Bình';
  if (slot.zt === 'Ven ngoại thành') return 'Gói đệm thời gian đón & thưởng vùng ven';
  if (slot.b === 'B6' || slot.b === 'B5') return 'Đẩy thưởng nhiệm vụ cao điểm chiều';
  if (slot.b === 'B2') return 'Đẩy thưởng nhiệm vụ cao điểm sáng';
  return 'Điều chuyển tài xế từ khu dư lân cận';
}

export function Page1Dispatch({
  overview,
  dispatch,
  filters,
  filteredKpi,
  selectedZonesSet,
  selectedDay,
  setSelectedDay,
  tomorrowSlots,
  onExportPage1Csv,
  sourceMode,
}) {
  const [showTop15, setShowTop15] = useState(false);
  const [heatmapMetric, setHeatmapMetric] = useState('ndr'); // 'ndr' | 'rcr'
  const [fcView, setFcView] = useState('7d'); // '7d' | 'q4'

  const totalAddDriversTomorrow = useMemo(
    () => tomorrowSlots.reduce((acc, s) => acc + s.add_drv, 0),
    [tomorrowSlots]
  );
  const peakShortageSlot = tomorrowSlots[0] || null;
  const displayedSlots = showTop15 ? tomorrowSlots.slice(0, 15) : tomorrowSlots.slice(0, 5);

  // Heatmap 30x24 computed strictly via metrics.js (dimension: 2 = %, distinct dynamic min/max per tab)
  const heatmapData = useMemo(() => {
    const zoneList = overview.zones.filter((z) => selectedZonesSet.has(z.zone_id));
    const zIndex = new Map(zoneList.map((z, i) => [z.zone_id, i]));
    const agg = new Map();

    for (const row of overview.heatmap_cube) {
      const [zid, hr, isRain, req, nd, rc] = row;
      if (!zIndex.has(zid)) continue;
      if (filters.weather === 'RAIN' && isRain !== 1) continue;
      if (filters.weather === 'DRY' && isRain !== 0) continue;
      const key = `${zid}|${hr}`;
      const cur = agg.get(key) || { req: 0, nd: 0, rc: 0 };
      cur.req += req;
      cur.nd += nd;
      cur.rc += rc;
      agg.set(key, cur);
    }

    const points = [];
    const vals = [];
    for (const [key, v] of agg.entries()) {
      const [zid, hrStr] = key.split('|');
      const hr = Number(hrStr);
      const zi = zIndex.get(zid);
      const matched = Math.max(v.req - v.nd, 0);
      const val =
        heatmapMetric === 'ndr'
          ? roundTo(calcNoDriverRate(v.nd, v.req), 1)
          : roundTo(calcCancelRate(v.rc, matched), 1);
      vals.push(val);
      points.push([hr, zi, val, v.req * 5]);
    }

    const sorted = [...vals].sort((a, b) => a - b);
    const minVal = sorted.length ? Math.floor(sorted[0]) : 0;
    const rawMax = sorted.length ? sorted[sorted.length - 1] : 25;
    const p98 = sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.98))] : 25;
    const scaleMax = Math.max(minVal + 5, Math.ceil(Math.min(rawMax, Math.max(p98 * 1.1, minVal + 5))));

    const yLabels = zoneList.map((z) => `${z.zone_id} · ${z.zone_name}`);
    const hours = Array.from({ length: 24 }, (_, i) => `${String(i).padStart(2, '0')}h`);

    const option = {
      tooltip: {
        position: 'top',
        backgroundColor: '#0F172A',
        borderColor: '#334155',
        textStyle: { color: '#F8FAFC', fontSize: 12 },
        formatter: (p) => {
          const [hr, zi, val, req100] = p.data;
          const lbl = heatmapMetric === 'ndr' ? 'Tỷ lệ thiếu xe (Không có tài xế)' : 'Tỷ lệ khách hủy (đã có xe)';
          return `<div style="font-weight:700;color:#FFC400;margin-bottom:3px">${yLabels[zi]} — ${hours[hr]}</div>
            <div>${lbl}: <b style="color:#fff">${fmtDec(val, 1)}%</b></div>
            <div style="color:#94A3B8;font-size:11px">Quy mô nhu cầu (100%): ${fmtInt(req100)} chuyến</div>`;
        },
      },
      grid: { top: 14, left: 178, right: 24, bottom: 98 },
      xAxis: {
        type: 'category',
        data: hours,
        axisLabel: { fontSize: 10.5, color: '#334155', margin: 12, interval: 1 },
        axisTick: { alignWithLabel: true },
        splitArea: { show: true },
      },
      yAxis: {
        type: 'category',
        data: yLabels,
        inverse: true,
        axisLabel: { fontSize: 10, color: '#334155', width: 168, overflow: 'truncate' },
      },
      visualMap: {
        dimension: 2,
        min: minVal,
        max: scaleMax,
        calculable: true,
        orient: 'horizontal',
        left: 'center',
        bottom: 6,
        itemWidth: 14,
        itemHeight: 220,
        text: [`Cao (${scaleMax}%)`, `Thấp (${minVal}%)`],
        textGap: 10,
        formatter: (v) => `${Number(v).toFixed(0)}%`,
        textStyle: { fontSize: 11, fontWeight: 600, color: '#334155' },
        inRange: {
          color:
            heatmapMetric === 'ndr'
              ? ['#ECFDF5', '#FEF08A', '#FB923C', '#EF4444', '#991B1B']
              : ['#EFF6FF', '#FDE68A', '#FB923C', '#E11D48', '#881337'],
        },
      },
      series: [
        {
          name: heatmapMetric === 'ndr' ? 'Thiếu xe (%)' : 'Khách hủy (%)',
          type: 'heatmap',
          data: points,
          emphasis: { itemStyle: { shadowBlur: 6, shadowColor: 'rgba(15, 23, 42, 0.5)' } },
        },
      ],
    };

    return { option, minVal, scaleMax, zoneCount: zoneList.length };
  }, [overview.zones, overview.heatmap_cube, selectedZonesSet, filters.weather, heatmapMetric]);

  // Forecast vs Actual Chart (clean top legend, centered Y-axis title, plain Vietnamese labels)
  const forecastOption = useMemo(() => {
    if (fcView === '7d' || sourceMode === 'CUSTOM') {
      const bySlot = new Map();
      for (const s of dispatch.slots_7d) {
        if (!selectedZonesSet.has(s.z)) continue;
        if (filters.weather === 'RAIN' && s.rn !== 1) continue;
        if (filters.weather === 'DRY' && s.rn !== 0) continue;
        const lbl = `${s.d.slice(5)} ${s.b}`;
        const cur = bySlot.get(lbl) || { act: 0, pred: 0, nd: 0 };
        cur.act += s.act100;
        cur.pred += s.pred100;
        cur.nd += s.nd100;
        bySlot.set(lbl, cur);
      }
      const labels = Array.from(bySlot.keys()).sort();
      return {
        tooltip: {
          trigger: 'axis',
          backgroundColor: '#0F172A',
          borderColor: '#334155',
          textStyle: { color: '#F8FAFC', fontSize: 12 },
        },
        legend: { top: 2, left: 'center', itemGap: 18, textStyle: { fontSize: 13, color: '#334155' } },
        grid: { top: 62, left: 74, right: 24, bottom: 64 },
        xAxis: {
          type: 'category',
          data: labels,
          axisLabel: { fontSize: 12, color: '#334155', interval: Math.max(0, Math.floor(labels.length / 12)), rotate: -30 },
        },
        yAxis: {
          type: 'value',
          name: 'Số yêu cầu (quy đổi 100%)',
          nameLocation: 'middle',
          nameGap: 56,
          nameTextStyle: { fontSize: 12.5, fontWeight: 600, color: '#334155' },
          splitLine: { lineStyle: { color: '#E2E8F0', type: 'dashed' } },
        },
        series: [
          {
            name: 'Nhu cầu thực tế',
            type: 'line',
            data: labels.map((l) => Math.round(bySlot.get(l).act)),
            smooth: 0.2,
            symbol: 'none',
            lineStyle: { width: 2.8, color: COLORS.navy },
            itemStyle: { color: COLORS.navy },
          },
          {
            name: 'Dự báo mô hình AI',
            type: 'line',
            data: labels.map((l) => Math.round(bySlot.get(l).pred)),
            smooth: 0.2,
            symbol: 'none',
            lineStyle: { width: 2.8, color: COLORS.yellow },
            itemStyle: { color: COLORS.yellow },
            areaStyle: { color: 'rgba(255, 196, 0, 0.14)' },
          },
          {
            name: 'Đơn thiếu xe',
            type: 'bar',
            data: labels.map((l) => Math.round(bySlot.get(l).nd)),
            itemStyle: { color: 'rgba(239, 68, 68, 0.45)', borderRadius: [3, 3, 0, 0] },
          },
        ],
      };
    }

    const allowedZTs = new Set(
      overview.zones.filter((z) => selectedZonesSet.has(z.zone_id)).map((z) => z.zone_type)
    );
    const byDate = new Map();
    for (const row of dispatch.daily_fc_q4) {
      const [d, zt, act100, lgbm100, base1_100, , , rainFlag] = row;
      if (!allowedZTs.has(zt)) continue;
      if (filters.weather === 'RAIN' && rainFlag !== 1) continue;
      if (filters.weather === 'DRY' && rainFlag !== 0) continue;
      const cur = byDate.get(d) || { act: 0, lgbm: 0, base1: 0 };
      cur.act += act100;
      cur.lgbm += lgbm100;
      cur.base1 += base1_100;
      byDate.set(d, cur);
    }
    const dates = Array.from(byDate.keys()).sort();
    return {
      tooltip: {
        trigger: 'axis',
        backgroundColor: '#0F172A',
        borderColor: '#334155',
        textStyle: { color: '#F8FAFC', fontSize: 12 },
      },
      legend: { top: 2, left: 'center', itemGap: 18, textStyle: { fontSize: 13, color: '#334155' } },
      grid: { top: 62, left: 74, right: 24, bottom: 56 },
      xAxis: {
        type: 'category',
        data: dates.map((d) => d.slice(5)),
        axisLabel: { fontSize: 12, color: '#334155', interval: Math.max(0, Math.floor(dates.length / 12)), rotate: -30 },
      },
      yAxis: {
        type: 'value',
        name: 'Số yêu cầu / ngày (100%)',
        nameLocation: 'middle',
        nameGap: 56,
        nameTextStyle: { fontSize: 12.5, fontWeight: 600, color: '#334155' },
        splitLine: { lineStyle: { color: '#E2E8F0', type: 'dashed' } },
      },
      series: [
        {
          name: 'Thực tế Quý 4/2025',
          type: 'line',
          data: dates.map((d) => byDate.get(d).act),
          smooth: 0.15,
          symbol: 'none',
          lineStyle: { width: 2.8, color: COLORS.navy },
          itemStyle: { color: COLORS.navy },
        },
        {
          name: 'Dự báo mô hình AI',
          type: 'line',
          data: dates.map((d) => byDate.get(d).lgbm),
          smooth: 0.15,
          symbol: 'none',
          lineStyle: { width: 2.8, color: COLORS.yellow },
          itemStyle: { color: COLORS.yellow },
        },
        {
          name: 'Ước tính tuần trước',
          type: 'line',
          data: dates.map((d) => byDate.get(d).base1),
          smooth: 0.15,
          symbol: 'none',
          lineStyle: { width: 2.0, type: 'dashed', color: '#94A3B8' },
          itemStyle: { color: '#94A3B8' },
        },
      ],
    };
  }, [dispatch.slots_7d, dispatch.daily_fc_q4, fcView, overview.zones, selectedZonesSet, filters.weather, sourceMode]);

  // Synchronized What-If Q8 card
  const syncedWhatIf = useMemo(() => {
    const baseCfg = dispatch.q8_whatif.whatif_scenarios_top20_dispatch[1];
    const isDefaultFull =
      sourceMode === 'DEFAULT' &&
      filters.period === 'ALL' &&
      filters.zoneScope === 'ALL' &&
      filters.service === 'ALL' &&
      filters.weather === 'ALL';
    if (isDefaultFull) {
      return {
        extraTrips: baseCfg.annual_extra_completed_trips,
        revBn: baseCfg.annual_be_net_rev_vnd_bn,
        netBn: baseCfg.annual_net_contribution_vnd_bn,
        roi: baseCfg.roi_multiple,
        note: `Tập trung bổ sung cung vào nhóm 20% điểm nóng nhất (48/240 khung giờ, chiếm ${fmtPct(dispatch.q8_whatif.pareto_top20pct_nd_share_pct, 1)} tổng số đơn thiếu xe):`,
      };
    }
    const yearsDiv = filters.period === 'ALL' && sourceMode === 'DEFAULT' ? 2.0 : 1.0;
    const nd100 = (filteredKpi.nd * 5) / yearsDiv;
    const extraTrips = Math.round(nd100 * 0.5068 * 0.45 * 0.8879);
    const revBn = (extraTrips * 70565 * 0.239) / 1e9;
    const costBn = (extraTrips * 10000) / 1e9;
    const netBn = revBn - costBn;
    return {
      extraTrips,
      revBn,
      netBn,
      roi: costBn > 0 ? revBn / costBn : 1.69,
      note: 'Mô phỏng kịch bản cơ sở (hấp thụ 45% nhóm điểm nóng thiếu xe) tính đồng bộ theo bộ lọc hiện tại:',
    };
  }, [dispatch.q8_whatif, filteredKpi.nd, filters, sourceMode]);

  return h(
    'div',
    { className: 'space-y-6' },

    // 4 Plain-Vietnamese KPI Cards (100% metrics.js)
    h(
      'div',
      { className: 'grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4' },
      h(KpiCard, {
        title: 'Tổng nhu cầu đặt xe (100%)',
        titleHint: 'Quy đổi ×5 từ mẫu 20% trip_requests sạch',
        value: fmtInt(filteredKpi.req * 5),
        badge: sourceMode === 'CUSTOM' ? 'Dữ liệu tùy chỉnh' : 'Quy đổi ×5',
        badgeHint: 'Dữ liệu gốc là mẫu 20%, nhân 5 về quy mô toàn TP.HCM',
        badgeTone: sourceMode === 'CUSTOM' ? 'amber' : 'slate',
        sub: `Ghi nhận trong mẫu 20%: ${fmtInt(filteredKpi.req)} yêu cầu khớp bộ lọc`,
      }),
      h(KpiCard, {
        title: 'Tỷ lệ hoàn thành chuyến',
        titleHint: 'Completion Rate / Fulfillment Rate (FR) = Hoàn thành / Tổng yêu cầu',
        value: fmtPct(filteredKpi.frPct, 2),
        badge: filteredKpi.frPct >= 85 ? 'Đạt chuẩn tốt' : filteredKpi.frPct >= 80 ? 'Cần cải thiện' : 'Cảnh báo thấp',
        badgeTone: filteredKpi.frPct >= 85 ? 'green' : filteredKpi.frPct >= 80 ? 'amber' : 'red',
        sub: `${fmtInt(filteredKpi.comp * 5)} chuyến thành công (100%) · Mục tiêu: 90%`,
      }),
      h(KpiCard, {
        title: 'Tỷ lệ thiếu xe (Không có tài xế)',
        titleHint: 'No-Driver Rate (NDR) = Không có tài xế / Tổng yêu cầu',
        value: fmtPct(filteredKpi.ndrPct, 2),
        badge: filteredKpi.ndrPct > 6.0 ? 'Thiếu xe cao' : 'Trong tầm kiểm soát',
        badgeTone: filteredKpi.ndrPct > 6.0 ? 'red' : 'green',
        sub: `${fmtInt(filteredKpi.nd * 5)} đơn không có tài xế (100%) · Mục tiêu: < 5,0%`,
      }),
      h(KpiCard, {
        title: `Tài xế cần bổ sung (${fmtDateVN(selectedDay)})`,
        titleHint: 'Tổng số lượt-ca cần điều phối thêm để đạt mục tiêu hoàn thành 90%',
        value: `+${fmtInt(totalAddDriversTomorrow)} tài xế`,
        badge: 'ƯU TIÊN NGÀY MAI',
        badgeTone: 'navy',
        accentBorder: true,
        sub: peakShortageSlot
          ? `Điểm nóng #1: ${peakShortageSlot.z} (${peakShortageSlot.bt}) cần +${peakShortageSlot.add_drv} tài xế`
          : 'Không có khu vực thiếu xe theo bộ lọc hiện tại',
      })
    ),

    // Top 5 Shortage Table Tomorrow (<2 minute decision, zero wrapping!)
    h(
      'section',
      { className: 'be-card rounded-2xl overflow-hidden' },
      h(
        'div',
        { className: 'obsidian-header text-white px-5 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3' },
        h(
          'div',
          { className: 'flex items-start gap-3' },
          h('div', { className: 'p-2 rounded-xl bg-[#EF4444] text-white shrink-0 mt-0.5' }, h(Icon, { name: 'bolt', className: 'w-5 h-5' })),
          h(
            'div',
            null,
            h(
              'div',
              { className: 'flex flex-wrap items-center gap-2' },
              h('h2', { className: 'text-base font-bold' }, `Cảnh báo Top ${showTop15 ? 15 : 5} Khu vực & Khung giờ thiếu tài xế nhất ngày mai`),
              h('span', { className: 'text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#FFC400] text-[#0F172A] whitespace-nowrap' }, 'Ra quyết định < 2 phút')
            ),
            h('p', { className: 'text-xs text-slate-300 mt-0.5', title: 'Mô hình dự báo LightGBM đạt WAPE 20,67% trên tập kiểm định Q4/2025' }, 'Dự báo AI (độ sai lệch chỉ 20,7%, mục tiêu hoàn thành 90%) — chọn ngày vận hành:')
          )
        ),
        h(
          'div',
          { className: 'flex flex-wrap items-center gap-1.5 no-print' },
          dispatch.dates_7d.map((d) =>
            h(
              'button',
              {
                key: d,
                onClick: () => setSelectedDay(d),
                className: `px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                  selectedDay === d ? 'bg-[#FFC400] text-[#0F172A] shadow-sm' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`,
              },
              d.slice(8) + '/' + d.slice(5, 7)
            )
          ),
          h(
            'button',
            {
              onClick: onExportPage1Csv,
              className: 'ml-1 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white border border-slate-700 whitespace-nowrap',
              title: 'Tải xuống bảng kế hoạch điều phối CSV chuẩn Excel',
            },
            h(Icon, { name: 'download', className: 'w-3.5 h-3.5' }),
            'Tải CSV'
          )
        )
      ),

      h(
        'div',
        { className: 'overflow-x-auto' },
        displayedSlots.length === 0
          ? h('div', { className: 'p-8 text-center text-sm text-slate-500' }, 'Không có khung giờ thiếu tài xế nào khớp với bộ lọc Khu vực / Thời tiết hiện tại.')
          : h(
              'table',
              { className: 'w-full min-w-[920px] text-left border-collapse text-xs' },
              h(
                'thead',
                { className: 'bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500 border-b border-slate-200' },
                h(
                  'tr',
                  null,
                  h('th', { className: 'py-2.5 px-3 font-bold whitespace-nowrap w-14 text-center' }, 'Hạng'),
                  h('th', { className: 'py-2.5 px-3 font-bold whitespace-nowrap min-w-[180px]' }, 'Khu vực'),
                  h('th', { className: 'py-2.5 px-3 font-bold whitespace-nowrap' }, 'Khung giờ'),
                  h('th', { className: 'py-2.5 px-3 font-bold text-right whitespace-nowrap' }, 'Nhu cầu dự báo'),
                  h('th', { className: 'py-2.5 px-3 font-bold text-right whitespace-nowrap' }, 'Tài xế hiện có → Cần có'),
                  h('th', { className: 'py-2.5 px-3 font-bold text-center whitespace-nowrap' }, 'Cần bổ sung'),
                  h('th', { className: 'py-2.5 px-3 font-bold text-center whitespace-nowrap' }, 'Điều kiện'),
                  h('th', { className: 'py-2.5 px-3 font-bold whitespace-nowrap min-w-[210px]' }, 'Hành động điều phối')
                )
              ),
              h(
                'tbody',
                { className: 'divide-y divide-slate-100' },
                displayedSlots.map((s, idx) =>
                  h(
                    'tr',
                    { key: `${s.d}-${s.z}-${s.b}`, className: idx < 3 ? 'bg-red-50/35 hover:bg-red-50/70' : 'hover:bg-slate-50' },
                    h(
                      'td',
                      { className: 'py-2.5 px-3 text-center whitespace-nowrap' },
                      h(
                        'span',
                        {
                          className: `inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-extrabold ${
                            idx === 0 ? 'bg-[#EF4444] text-white' : idx < 3 ? 'bg-amber-100 text-amber-900' : 'bg-slate-100 text-slate-700'
                          }`,
                        },
                        idx + 1
                      )
                    ),
                    h(
                      'td',
                      { className: 'py-2.5 px-3 whitespace-nowrap' },
                      h('div', { className: 'font-bold text-[#0F172A]' }, `${s.z} – ${s.zn}`),
                      h('div', { className: 'text-[10.5px] text-slate-500' }, s.zt)
                    ),
                    h(
                      'td',
                      { className: 'py-2.5 px-3 whitespace-nowrap tabular-nums' },
                      h('span', { className: 'font-bold text-[#0F172A]' }, s.bt),
                      h('span', { className: 'ml-1 text-[10.5px] text-slate-400' }, `(${s.b})`)
                    ),
                    h('td', { className: 'py-2.5 px-3 text-right font-semibold tabular-nums whitespace-nowrap' }, `${fmtDec(s.pred100, 0)} đơn`),
                    h(
                      'td',
                      { className: 'py-2.5 px-3 text-right text-slate-600 tabular-nums whitespace-nowrap' },
                      `${fmtDec(s.base_drv, 1)} → `,
                      h('strong', { className: 'text-[#0F172A]' }, fmtDec(s.req_drv, 1))
                    ),
                    h(
                      'td',
                      { className: 'py-2.5 px-3 text-center whitespace-nowrap' },
                      h(
                        'span',
                        {
                          className: `inline-flex items-center px-2.5 py-1 rounded-full text-xs font-extrabold tabular-nums whitespace-nowrap ${
                            s.add_drv >= 20
                              ? 'bg-[#EF4444] text-white shadow-sm'
                              : s.add_drv >= 10
                              ? 'bg-[#FFC400] text-[#0F172A]'
                              : 'bg-slate-200 text-slate-800'
                          }`,
                        },
                        `+${s.add_drv} tài xế`
                      )
                    ),
                    h(
                      'td',
                      { className: 'py-2.5 px-3 text-center whitespace-nowrap' },
                      h(
                        'div',
                        { className: 'inline-flex items-center gap-1' },
                        s.rn === 1 && h('span', { className: 'px-2 py-0.5 rounded-full text-[11px] font-bold bg-blue-100 text-blue-800 whitespace-nowrap' }, 'Có mưa'),
                        s.ev === 1 && h('span', { className: 'px-2 py-0.5 rounded-full text-[11px] font-bold bg-purple-100 text-purple-800 whitespace-nowrap' }, 'Sự kiện'),
                        s.rn === 0 && s.ev === 0 && h('span', { className: 'text-[11px] text-slate-400 whitespace-nowrap' }, 'Bình thường')
                      )
                    ),
                    h('td', { className: 'py-2.5 px-3 font-medium text-slate-700 whitespace-nowrap' }, getDispatchAction(s))
                  )
                )
              )
            )
      ),
      h(
        'div',
        { className: 'px-5 py-3 bg-slate-50 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 no-print' },
        h(
          'span',
          null,
          `Hiển thị ${displayedSlots.length} / ${tomorrowSlots.length} khung giờ ngày ${fmtDateVN(selectedDay)} · Tổng cần bổ sung cả ngày: `,
          h('strong', { className: 'text-[#0F172A] tabular-nums' }, `+${fmtInt(totalAddDriversTomorrow)} tài xế`)
        ),
        h(
          'button',
          { onClick: () => setShowTop15((v) => !v), className: 'font-bold text-[#0F172A] hover:underline' },
          showTop15 ? 'Thu gọn Top 5 ↑' : 'Mở rộng Top 15 điểm nóng ↓'
        )
      )
    ),

    // Row 3: Full-width Heatmap 30x24 + Full-width Forecast vs Actual + What-If Q8
    h(
      'div',
      { className: 'space-y-6' },

      h(
        'div',
        { className: 'w-full be-card rounded-2xl p-5' },
        h(
          'div',
          { className: 'flex flex-wrap items-center justify-between gap-2 mb-3' },
          h(
            'div',
            null,
            h('h3', { className: 'text-base font-bold text-[#0F172A]' }, 'Bản đồ nhiệt theo Khu vực & Giờ trong ngày (30 khu × 24h)'),
            h('p', { className: 'text-xs text-slate-500' }, `Thang màu tính riêng theo tỷ lệ % (${heatmapData.minVal}% – ${heatmapData.scaleMax}%), càng đỏ càng cần ưu tiên điều xe.`)
          ),
          h(
            'div',
            { className: 'inline-flex rounded-xl bg-slate-100 p-1 text-xs font-semibold no-print' },
            h(
              'button',
              {
                onClick: () => setHeatmapMetric('ndr'),
                title: 'Tỷ lệ yêu cầu không tìm được tài xế (NDR)',
                className: `px-3 py-1 rounded-lg whitespace-nowrap transition-all ${heatmapMetric === 'ndr' ? 'glossy-black bg-[#0B1120] text-[#FFC400]' : 'text-slate-600 hover:text-[#0F172A]'}`,
              },
              'Tỷ lệ thiếu xe (%)'
            ),
            h(
              'button',
              {
                onClick: () => setHeatmapMetric('rcr'),
                title: 'Tỷ lệ khách hủy sau khi đã có xe nhận cuốc (RCR)',
                className: `px-3 py-1 rounded-lg whitespace-nowrap transition-all ${heatmapMetric === 'rcr' ? 'glossy-black bg-[#0B1120] text-[#FFC400]' : 'text-slate-600 hover:text-[#0F172A]'}`,
              },
              'Tỷ lệ khách hủy (%)'
            )
          )
        ),
        h(EChartBox, {
          option: heatmapData.option,
          height: Math.max(580, Math.min(650, heatmapData.zoneCount * 19 + 140)),
          title: `Bản đồ nhiệt 30 Khu vực × 24 Giờ — ${heatmapMetric === 'ndr' ? 'Tỷ lệ thiếu xe (%)' : 'Tỷ lệ khách hủy (%)'}`,
        })
      ),

      h(
        'div',
        { className: 'w-full be-card rounded-2xl p-5' },
        h(
          'div',
          { className: 'flex flex-wrap items-center justify-between gap-2 mb-2' },
          h(
            'div',
            null,
            h('h3', { className: 'text-base font-bold text-[#0F172A]' }, 'So sánh Nhu cầu Thực tế và Dự báo AI'),
            h('p', { className: 'text-xs text-slate-500', title: 'Đánh giá trên tập kiểm định độc lập Quý 4/2025 (WAPE LightGBM = 20,67%)' }, 'Giai đoạn kiểm định Quý 4/2025 · Quy đổi 100%')
          ),
          sourceMode === 'DEFAULT' &&
            h(
              'div',
              { className: 'inline-flex rounded-xl bg-slate-100 p-1 text-xs font-semibold no-print' },
              h('button', { onClick: () => setFcView('7d'), className: `px-2.5 py-1 rounded-lg whitespace-nowrap transition-all ${fcView === '7d' ? 'glossy-black bg-[#0B1120] text-[#FFC400]' : 'text-slate-600 hover:text-[#0F172A]'}` }, '7 ngày tới'),
              h('button', { onClick: () => setFcView('q4'), className: `px-2.5 py-1 rounded-lg whitespace-nowrap transition-all ${fcView === 'q4' ? 'glossy-black bg-[#0B1120] text-[#FFC400]' : 'text-slate-600 hover:text-[#0F172A]'}` }, 'Cả Quý 4')
            )
        ),
        h(EChartBox, { option: forecastOption, height: 420, title: 'So sánh Nhu cầu Thực tế và Dự báo AI (Quý 4/2025)' })
      ),

      h(
        'div',
        { className: 'w-full bg-gradient-to-br from-[#0B1120] via-[#111827] to-[#1E293B] text-white rounded-2xl p-5 shadow-md border border-[#FFC400]/25' },
        h(
          'div',
          { className: 'flex items-center justify-between gap-2' },
          h('span', { className: 'text-xs font-bold uppercase tracking-wider text-[#FFC400]' }, 'Hiệu quả ước tính khi bổ sung tài xế'),
          h('span', { className: 'text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 whitespace-nowrap', title: 'Tỷ suất thu hồi doanh thu trên chi phí thưởng điều phối' }, `Hiệu quả vốn ${fmtDec(syncedWhatIf.roi, 2)} lần`)
        ),
        h('p', { className: 'text-xs text-slate-300 mt-1.5 leading-relaxed' }, syncedWhatIf.note),
        h(
          'div',
          { className: 'grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4' },
          h(
            'div',
            { className: 'bg-white/10 rounded-xl p-3' },
            h('div', { className: 'text-[10px] text-slate-300 uppercase' }, 'Chuyến tăng/năm'),
            h('div', { className: 'text-lg font-bold text-[#FFC400] tabular-nums mt-0.5 whitespace-nowrap' }, `+${fmtInt(syncedWhatIf.extraTrips)}`)
          ),
          h(
            'div',
            { className: 'bg-white/10 rounded-xl p-3' },
            h('div', { className: 'text-[10px] text-slate-300 uppercase' }, 'Doanh thu Be'),
            h('div', { className: 'text-lg font-bold text-white tabular-nums mt-0.5 whitespace-nowrap' }, `+${fmtDec(syncedWhatIf.revBn, 2)} tỷ`)
          ),
          h(
            'div',
            { className: 'bg-white/10 rounded-xl p-3' },
            h('div', { className: 'text-[10px] text-slate-300 uppercase' }, 'Lãi ròng dự kiến'),
            h('div', { className: 'text-lg font-bold text-emerald-400 tabular-nums mt-0.5 whitespace-nowrap' }, `+${fmtDec(syncedWhatIf.netBn, 2)} tỷ`)
          )
        )
      )
    )
  );
}
