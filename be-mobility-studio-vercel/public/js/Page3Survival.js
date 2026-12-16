import { h, COLORS, fmtInt, fmtDec, fmtPct, fmtPointDiff, KpiCard } from './utils.js';
import { calcPointDiff } from './metrics.js';
import { EChartBox } from './EChartBox.js';

const { useEffect, useMemo, useState } = window.React;

export function Page3Survival({ survival, filters, filteredKpi, overview, sourceMode }) {
  const [kmMode, setKmMode] = useState('geph'); // 'geph' | 'policy' | 'zone' | 'service'
  const [showSimpsonRaw, setShowSimpsonRaw] = useState(false);

  useEffect(() => {
    if (filters.zoneScope.startsWith('ZT:')) {
      setKmMode('zone');
    } else if (filters.service !== 'ALL') {
      setKmMode('service');
    }
  }, [filters.zoneScope, filters.service]);

  const sum = survival.summary;
  const grid = survival.time_grid_days;

  const activeZT = useMemo(() => {
    if (filters.zoneScope.startsWith('ZT:')) return filters.zoneScope.slice(3);
    if (filters.zoneScope !== 'ALL') {
      const zObj = overview.zones.find((z) => z.zone_id === filters.zoneScope);
      return zObj ? zObj.zone_type : null;
    }
    return null;
  }, [filters.zoneScope, overview.zones]);

  const activeSvcGroup = useMemo(() => {
    if (filters.service === 'ALL') return null;
    const svcName = overview.services[Number(filters.service)] || '';
    return svcName.toLowerCase().includes('car') ? 'beCar' : 'beBike';
  }, [filters.service, overview.services]);

  const filteredCohorts = useMemo(() => {
    return survival.monthly_cohorts.filter((c) => {
      if (filters.period === '2024') return c.ym.startsWith('2024');
      if (filters.period === '2025') return c.ym.startsWith('2025');
      if (filters.period === 'Q4_2025') return c.ym >= '2025-10';
      return true;
    });
  }, [survival.monthly_cohorts, filters.period]);

  const filteredIncentives = useMemo(() => {
    return survival.monthly_incentive_series.filter((r) => {
      if (filters.period === '2024') return r.ym.startsWith('2024');
      if (filters.period === '2025') return r.ym.startsWith('2025');
      if (filters.period === 'Q4_2025') return r.ym >= '2025-10';
      return true;
    });
  }, [survival.monthly_incentive_series, filters.period]);

  // Consistent 1-decimal point differences strictly via metrics.js calcPointDiff
  const policyDiffPt = calcPointDiff(sum.policy_break.post_surv_90d_pct, sum.policy_break.pre_surv_90d_pct, 1);
  const gephDiffPt = calcPointDiff(
    sum.geph_stratified_stats[3].surv_90d_pct,
    sum.geph_stratified_stats[0].surv_90d_pct,
    1
  );

  const syncedHeadline = useMemo(() => {
    if (activeZT) {
      const st = sum.home_zone_stats.find((x) => x.home_zone_type === activeZT);
      if (st) {
        return {
          title: `Còn chạy sau 90 ngày (${activeZT})`,
          val: fmtPct(st.surv_90d_pct, 1),
          badge: `${fmtInt(st.n)} tài xế mới`,
          sub: `Sau 30 ngày: ${fmtPct(st.surv_30d_pct, 1)} · Sau 60 ngày: ${fmtPct(st.surv_60d_pct, 1)} (Đồng bộ Khu vực)`,
        };
      }
    }
    if (activeSvcGroup) {
      const curve = survival.curves.service_type[activeSvcGroup];
      return {
        title: `Còn chạy sau 90 ngày (${activeSvcGroup})`,
        val: fmtPct(curve[18], 1),
        badge: activeSvcGroup === 'beCar' ? 'Rủi ro nghỉ gấp 2,86 lần' : 'Nhóm chuẩn 2 bánh',
        sub: `Sau 30 ngày: ${fmtPct(curve[6], 1)} · Sau 60 ngày: ${fmtPct(curve[12], 1)} (Đồng bộ Dịch vụ)`,
      };
    }
    return {
      title: 'Tỷ lệ còn chạy sau 90 ngày (Toàn bộ)',
      val: fmtPct(sum.overall_km_pct.day90, 1),
      badge: `Sau 30 ngày: ${fmtPct(sum.overall_km_pct.day30, 1)}`,
      sub: `Sau 60 ngày: ${fmtPct(sum.overall_km_pct.day60, 1)} · Sau 180 ngày: ${fmtPct(sum.overall_km_pct.day180, 1)}`,
    };
  }, [activeZT, activeSvcGroup, sum, survival.curves.service_type]);

  // Kaplan-Meier Survival Chart — plain Vietnamese, zero overlap!
  const kmOption = useMemo(() => {
    let series = [];
    let subtitle = '';
    let statTooltip = '';

    if (kmMode === 'geph') {
      const src = showSimpsonRaw ? survival.curves.geph_unstratified : survival.curves.geph_stratified;
      const statsArr = showSimpsonRaw ? sum.geph_unstratified_stats : sum.geph_stratified_stats;
      const palette = [COLORS.red, COLORS.amber, COLORS.sky, COLORS.emerald];
      const keys = ['Q1 (Thấp nhất)', 'Q2', 'Q3', 'Q4 (Cao nhất)'];
      const shortNames = ['Nhóm thấp nhất', 'Nhóm trung bình thấp', 'Nhóm khá', 'Nhóm cao nhất'];
      series = keys.map((k, idx) => {
        const st = statsArr[idx];
        return {
          name: `${shortNames[idx]} (${fmtDec(st.surv_90d_pct, 1)}%)`,
          type: 'line',
          step: 'end',
          symbol: 'none',
          lineStyle: { width: 2.6, color: palette[idx] },
          itemStyle: { color: palette[idx] },
          data: src[k],
        };
      });
      subtitle = showSimpsonRaw
        ? 'CẢNH BÁO NHIỄU CƠ CẤU XE: Khi gộp chung xe máy & ô tô, nhóm thu nhập cao chứa 86,7% ô tô beCar (nghỉ nhiều hơn) nên đường bị kéo tụt!'
        : `Đã tách riêng xe máy & ô tô: Nhóm thu nhập cao nhất giữ chân tốt hơn nhóm thấp nhất ${fmtPointDiff(gephDiffPt, 1)} — Khác biệt có ý nghĩa thống kê rất cao.`;
      statTooltip = 'Kiểm định Log-rank phân tầng theo dịch vụ: p = 9,41e-42';
    } else if (kmMode === 'policy') {
      series = [
        {
          name: `Trước cắt thưởng ≤T3/25 (${fmtDec(sum.policy_break.pre_surv_90d_pct, 1)}%)`,
          type: 'line',
          step: 'end',
          symbol: 'none',
          lineStyle: { width: 2.8, color: COLORS.blue },
          itemStyle: { color: COLORS.blue },
          data: survival.curves.policy_cut.pre_cut,
        },
        {
          name: `Sau cắt thưởng T5–T11/25 (${fmtDec(sum.policy_break.post_surv_90d_pct, 1)}%)`,
          type: 'line',
          step: 'end',
          symbol: 'none',
          lineStyle: { width: 2.8, color: COLORS.red },
          itemStyle: { color: COLORS.red },
          data: survival.curves.policy_cut.post_cut,
        },
      ];
      subtitle = `Cắt giảm ~46–49% thưởng/ca từ T5/2025 làm tỷ lệ còn chạy sau 90 ngày giảm mạnh ${fmtPointDiff(policyDiffPt, 1)} — Khác biệt có ý nghĩa thống kê rất cao.`;
      statTooltip = 'Kiểm định Log-rank cửa sổ đồng đều 120 ngày: p = 5,72e-22';
    } else if (kmMode === 'zone') {
      const cfg = [
        ['Trung tâm', COLORS.emerald],
        ['Nội thành', COLORS.blue],
        ['Ven ngoại thành', COLORS.red],
      ];
      series = cfg.map(([zt, col]) => {
        const st = sum.home_zone_stats.find((x) => x.home_zone_type === zt);
        const dim = activeZT && activeZT !== zt;
        return {
          name: `${zt} (${fmtDec(st.surv_90d_pct, 1)}%)`,
          type: 'line',
          step: 'end',
          symbol: 'none',
          lineStyle: { width: dim ? 1.4 : 3.0, color: col, opacity: dim ? 0.35 : 1 },
          itemStyle: { color: col },
          data: survival.curves.home_zone_type[zt],
        };
      });
      subtitle = activeZT
        ? `Đang làm nổi bật nhóm "${activeZT}" theo Bộ lọc Khu vực toàn cục — Khác biệt có ý nghĩa thống kê rất cao.`
        : 'Tài xế mới sống ở Ven ngoại thành rời bỏ nhanh nhất (chỉ còn 59,6% sau 90 ngày so với 81,2% ở Trung tâm) — Khác biệt có ý nghĩa thống kê rất cao.';
      statTooltip = 'Kiểm định Log-rank theo khu vực nhà: p = 6,24e-20';
    } else {
      series = [
        {
          name: 'Xe máy (beBike)',
          type: 'line',
          step: 'end',
          symbol: 'none',
          lineStyle: { width: activeSvcGroup === 'beCar' ? 1.5 : 3.0, color: COLORS.emerald, opacity: activeSvcGroup === 'beCar' ? 0.35 : 1 },
          itemStyle: { color: COLORS.emerald },
          data: survival.curves.service_type.beBike,
        },
        {
          name: 'Ô tô (beCar · rủi ro nghỉ gấp 2,86 lần)',
          type: 'line',
          step: 'end',
          symbol: 'none',
          lineStyle: { width: activeSvcGroup === 'beBike' ? 1.5 : 3.0, color: COLORS.red, opacity: activeSvcGroup === 'beBike' ? 0.35 : 1 },
          itemStyle: { color: COLORS.red },
          data: survival.curves.service_type.beCar,
        },
      ];
      subtitle = 'Áp lực chi phí thuê/khấu hao xe & cạnh tranh đối thủ (73–83% thực nhận) làm tài xế ô tô beCar rời bỏ nhanh gấp 2,86 lần xe máy.';
      statTooltip = 'Mô hình Cox PH: Hazard Ratio beCar = 2,863, p = 1,22e-46';
    }

    return {
      option: {
        tooltip: {
          trigger: 'axis',
          backgroundColor: '#0F172A',
          textStyle: { color: '#F8FAFC', fontSize: 12 },
          formatter: (arr) => {
            const d = arr[0].axisValue;
            const lines = arr.map((a) => `<span style="display:inline-block;width:8px;height:8px;border-radius:99px;background:${a.color};margin-right:6px"></span>${a.seriesName.split(' (')[0]}: <b>${fmtDec(a.data, 1)}%</b>`);
            return `<div style="font-weight:700;color:#FFC400;margin-bottom:4px">Ngày hoạt động thứ ${d}</div>` + lines.join('<br/>');
          },
        },
        legend: { top: 2, left: 'center', itemGap: 12, textStyle: { fontSize: 10.5, color: '#334155' } },
        grid: { top: 62, left: 58, right: 20, bottom: 42 },
        xAxis: {
          type: 'category',
          name: 'Số ngày kể từ khi bắt đầu chạy',
          nameLocation: 'middle',
          nameGap: 26,
          nameTextStyle: { fontSize: 11, fontWeight: 600, color: '#475569' },
          data: grid.map(String),
          axisLabel: { fontSize: 10.5, interval: 5 },
        },
        yAxis: {
          type: 'value',
          min: 30,
          max: 100,
          name: 'Tỷ lệ còn hoạt động (%)',
          nameLocation: 'middle',
          nameGap: 42,
          nameTextStyle: { fontSize: 11, fontWeight: 600, color: '#475569' },
          splitLine: { lineStyle: { color: '#E2E8F0', type: 'dashed' } },
        },
        series: [
          ...series,
          {
            name: 'Mốc 90 ngày',
            type: 'line',
            data: [],
            markLine: {
              symbol: 'none',
              lineStyle: { color: '#94A3B8', type: 'dashed', width: 1.4 },
              label: { formatter: 'Mốc 90 ngày', fontSize: 10.5, color: '#475569' },
              data: [{ xAxis: '90' }],
            },
          },
        ],
      },
      subtitle,
      statTooltip,
    };
  }, [kmMode, showSimpsonRaw, survival, sum, grid, activeZT, activeSvcGroup, gephDiffPt, policyDiffPt]);

  // 24-month Incentive Policy Break Chart
  const incentiveOption = useMemo(() => {
    const rows = filteredIncentives;
    const hasMay25 = rows.some((r) => r.ym === '2025-05');
    return {
      tooltip: {
        trigger: 'axis',
        backgroundColor: '#0F172A',
        textStyle: { color: '#F8FAFC', fontSize: 12 },
        formatter: (arr) => {
          const idx = arr[0].dataIndex;
          const r = rows[idx];
          return `<div style="font-weight:700;color:#FFC400">${r.ym}</div>
            <div>Tiền thưởng trung bình / ca: <b>${fmtInt(r.mean_inc)} VNĐ</b></div>
            <div>Tỷ lệ ca được thưởng: <b>${fmtPct(r.pct_with_inc, 1)}</b></div>
            <div style="color:#94A3B8;font-size:11px">Tổng số ca chạy: ${fmtInt(r.shifts)}</div>`;
        },
      },
      grid: { top: 44, left: 58, right: 16, bottom: 48 },
      xAxis: {
        type: 'category',
        data: rows.map((r) => r.ym),
        axisLabel: { fontSize: 9.5, rotate: 35, interval: rows.length > 14 ? 1 : 0 },
      },
      yAxis: {
        type: 'value',
        name: 'Nghìn VNĐ / ca làm việc',
        nameLocation: 'middle',
        nameGap: 42,
        nameTextStyle: { fontSize: 11, fontWeight: 600, color: '#475569' },
        splitLine: { lineStyle: { color: '#E2E8F0', type: 'dashed' } },
      },
      series: [
        {
          type: 'bar',
          data: rows.map((r) => ({
            value: Number((r.mean_inc / 1000).toFixed(2)),
            itemStyle: {
              color: r.ym <= '2025-03' ? COLORS.blue : r.ym === '2025-04' ? COLORS.amber : COLORS.red,
              borderRadius: [4, 4, 0, 0],
            },
          })),
          markLine: hasMay25
            ? {
                symbol: 'none',
                lineStyle: { color: COLORS.navy, type: 'dashed', width: 1.8 },
                label: { formatter: 'Cắt giảm thưởng T5/2025 (-49%)', fontWeight: 700, fontSize: 10.5, color: '#DC2626', distance: 6 },
                data: [{ xAxis: '2025-05' }],
              }
            : undefined,
        },
      ],
    };
  }, [filteredIncentives]);

  const coxLabels = {
    geph_10k: 'Thu nhập 2 tuần đầu (+10.000 đ/giờ)',
    incentive_share_10pct: 'Tỷ trọng tiền thưởng (+10 điểm %)',
    is_becar: 'Chạy ô tô beCar (so với xe máy)',
    is_ven: 'Nhà ở Ven ngoại thành (so với Nội thành)',
    is_trungtam: 'Nhà ở Trung tâm (so với Nội thành)',
    is_post_cut: 'Gia nhập sau T5/2025 (sau khi xét thu nhập)',
    online_hours_w1_2: 'Tổng giờ trực tuyến 2 tuần đầu (+1 giờ)',
  };

  function explainHazard(hr, p) {
    if (p >= 0.05) return 'Không tạo khác biệt riêng';
    if (hr > 1) return `Tăng rủi ro nghỉ ${fmtDec(hr, 2)} lần`;
    const drop = Math.round((1 - hr) * 100);
    return `Giảm ${drop}% nguy cơ nghỉ`;
  }

  function cellTone(val) {
    if (val === null || val === undefined) return 'bg-slate-50 text-slate-300';
    if (val >= 85) return 'bg-emerald-100 text-emerald-900 font-bold';
    if (val >= 75) return 'bg-emerald-50 text-emerald-800 font-semibold';
    if (val >= 65) return 'bg-amber-50 text-amber-900 font-semibold';
    return 'bg-red-100 text-red-900 font-bold';
  }

  const cohortDriverSum = filteredCohorts.reduce((acc, c) => acc + c.n, 0);

  return h(
    'div',
    { className: 'space-y-6' },

    sourceMode === 'CUSTOM' &&
      h(
        'div',
        { className: 'bg-amber-50 border border-amber-200 rounded-2xl px-4 py-2.5 text-xs text-amber-900 font-medium' },
        'Lưu ý đồng bộ: KPI tổng nhu cầu và tỷ lệ hoàn thành đã cập nhật theo dữ liệu tùy chỉnh bạn vừa nạp; biểu đồ sống sót tài xế bên dưới giữ nguyên nền 5.389 tài xế mới Be TP.HCM.'
      ),

    // Row 1: 4 Plain-Vietnamese KPI Cards
    h(
      'div',
      { className: 'grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4' },
      h(KpiCard, {
        title: `Tài xế mới đã chạy (${filters.period === 'ALL' ? '2024–2025' : filters.period})`,
        titleHint: 'Định nghĩa rời bỏ: 30 ngày liên tiếp không có ca làm việc',
        value: fmtInt(filters.period === 'ALL' ? sum.new_drivers_activated : cohortDriverSum),
        badge: 'Ngưỡng nghỉ 30 ngày',
        badgeTone: 'slate',
        sub: `Nhu cầu đang lọc: ${fmtInt(filteredKpi.req * 5)} đơn · Hoàn thành ${fmtPct(filteredKpi.frPct, 1)}`,
      }),
      h(KpiCard, {
        title: syncedHeadline.title,
        titleHint: 'Ước lượng theo đường cong sống sót Kaplan-Meier (có xử lý cắt phải)',
        value: syncedHeadline.val,
        badge: syncedHeadline.badge,
        badgeTone: 'amber',
        sub: syncedHeadline.sub,
      }),
      h(KpiCard, {
        title: 'Tác động cắt thưởng T5/2025 (90 ngày)',
        titleHint: 'So sánh lứa gia nhập ≤T3/2025 vs T5–T11/2025',
        value: fmtPointDiff(policyDiffPt, 1),
        badge: 'Ý nghĩa thống kê rất cao',
        badgeHint: 'Kiểm định Log-rank cửa sổ 120 ngày: p = 5,72e-22',
        badgeTone: 'red',
        sub: `Trước cắt: ${fmtPct(sum.policy_break.pre_surv_90d_pct, 1)} → Sau cắt: ${fmtPct(sum.policy_break.post_surv_90d_pct, 1)}`,
      }),
      h(KpiCard, {
        title: 'Giữ chân nhóm Thu nhập Cao vs Thấp',
        titleHint: 'Chênh lệch tỷ lệ còn chạy ngày 90 giữa nhóm 25% cao nhất và 25% thấp nhất',
        value: fmtPointDiff(gephDiffPt, 1),
        badge: 'Đã tách xe máy & ô tô',
        badgeHint: 'Đã loại bỏ Nghịch lý Simpson; kiểm định Log-rank: p = 9,41e-42',
        badgeTone: 'green',
        accentBorder: true,
        sub: `Cao nhất: ${fmtPct(sum.geph_stratified_stats[3].surv_90d_pct, 1)} vs Thấp nhất: ${fmtPct(sum.geph_stratified_stats[0].surv_90d_pct, 1)}`,
      })
    ),

    // Row 2: Full-width Kaplan-Meier Survival + Full-width 24-Month Incentive Cliff (1 chart per row)
    h(
      'div',
      { className: 'space-y-6' },
      h(
        'div',
        { className: 'w-full bg-white rounded-2xl p-5 shadow-sm border border-slate-200/80' },
        h(
          'div',
          { className: 'flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3' },
          h(
            'div',
            null,
            h('h3', { className: 'text-base font-bold text-[#0F172A]' }, 'Tỷ lệ tài xế mới còn hoạt động theo thời gian (Kaplan-Meier)'),
            h('p', { className: `text-xs mt-0.5 cursor-help ${kmMode === 'geph' && showSimpsonRaw ? 'text-red-600 font-semibold' : 'text-slate-500'}`, title: kmOption.statTooltip }, kmOption.subtitle)
          ),
          h(
            'div',
            { className: 'inline-flex flex-wrap rounded-xl bg-slate-100 p-1 text-xs font-semibold gap-0.5 shrink-0 no-print' },
            [
              ['geph', 'Thu nhập 2 tuần đầu'],
              ['policy', 'Cắt thưởng T5/25'],
              ['zone', 'Khu vực nhà'],
              ['service', 'Xe máy vs Ô tô'],
            ].map(([k, lbl]) =>
              h(
                'button',
                {
                  key: k,
                  onClick: () => setKmMode(k),
                  className: `px-2.5 py-1 rounded-lg whitespace-nowrap transition-all ${kmMode === k ? 'bg-[#0F172A] text-[#FFC400]' : 'text-slate-600'}`,
                },
                lbl
              )
            )
          )
        ),
        kmMode === 'geph' &&
          h(
            'div',
            { className: 'mb-2 flex flex-wrap items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs no-print' },
            h(
              'label',
              { className: 'inline-flex items-center gap-2 cursor-pointer font-semibold text-slate-700' },
              h('input', {
                type: 'checkbox',
                checked: showSimpsonRaw,
                onChange: (e) => setShowSimpsonRaw(e.target.checked),
                className: 'rounded border-slate-300 text-[#0F172A] focus:ring-[#FFC400]',
              }),
              'Xem thử lỗi nhiễu khi gộp chung xe máy & ô tô (Nghịch lý Simpson)'
            ),
            h('span', { className: 'text-[11px] text-slate-500 whitespace-nowrap', title: 'Landmark ≥ 15 ngày loại trừ nhân quả ngược' }, 'Xét 5.175 tài xế chạy ≥ 15 ngày')
          ),
        h(EChartBox, { option: kmOption.option, height: 430, title: 'Đường cong sống sót Tài xế mới theo thời gian (Kaplan-Meier)' })
      ),

      h(
        'div',
        { className: 'w-full bg-white rounded-2xl p-5 shadow-sm border border-slate-200/80 space-y-3' },
        h(
          'div',
          null,
          h('h3', { className: 'text-base font-bold text-[#0F172A]' }, 'Điểm gãy chính sách thưởng theo tháng (24 tháng 2024–2025)'),
          h('p', { className: 'text-xs text-slate-500 mb-2' }, 'Tiền thưởng trung bình/ca tụt đột ngột từ ~15.500 đ xuống ~8.300 đ kể từ T5/2025 (-46% đến -49%).'),
          h(EChartBox, { option: incentiveOption, height: 400, title: 'Điểm gãy chính sách thưởng theo tháng (T5/2025 giảm -49%)' })
        ),
        h(
          'div',
          { className: 'bg-amber-50 border border-amber-200 rounded-xl p-3.5 text-xs sm:text-sm text-amber-950 leading-relaxed' },
          h('strong', null, 'Khuyến nghị cho Đội Phát triển Tài xế: '),
          'Thay vì khôi phục thưởng tràn lan, triển khai ',
          h('strong', null, 'Gói đảm bảo thu nhập 14 ngày đầu'),
          ' nhắm đúng nhóm đáy (<45k/h xe máy; <80k/h ô tô) & phụ cấp di chuyển vùng ven (Z25–Z30).'
        )
      )
    ),

    // Row 3: Monthly Cohort Table (ZERO wrapping!) + Risk Factors & Competitor Benchmark
    h(
      'div',
      { className: 'grid grid-cols-1 xl:grid-cols-12 gap-6' },
      h(
        'div',
        { className: 'xl:col-span-7 bg-white rounded-2xl p-5 shadow-sm border border-slate-200/80' },
        h(
          'div',
          { className: 'mb-3' },
          h('h3', { className: 'text-base font-bold text-[#0F172A]' }, `Bảng giữ chân tài xế mới theo từng tháng gia nhập (${filteredCohorts.length} lứa)`),
          h('p', { className: 'text-xs text-slate-500' }, 'Tỷ lệ tài xế còn hoạt động tại mốc 30 / 60 / 90 / 180 ngày — thấy rõ vạch tụt đỏ ngay từ lứa T5/2025.')
        ),
        h(
          'div',
          { className: 'overflow-x-auto max-h-[380px] overflow-y-auto' },
          h(
            'table',
            { className: 'w-full min-w-[700px] text-xs text-center border-collapse' },
            h(
              'thead',
              { className: 'sticky top-0 bg-[#0F172A] text-white z-10' },
              h(
                'tr',
                null,
                h('th', { className: 'py-2.5 px-3 text-left whitespace-nowrap' }, 'Lứa tháng'),
                h('th', { className: 'py-2.5 px-3 whitespace-nowrap' }, 'Giai đoạn thưởng'),
                h('th', { className: 'py-2.5 px-2.5 whitespace-nowrap' }, 'Số tài xế'),
                h('th', { className: 'py-2.5 px-2.5 whitespace-nowrap' }, 'Thu nhập/giờ'),
                h('th', { className: 'py-2.5 px-2.5 whitespace-nowrap' }, 'Sau 30 ngày'),
                h('th', { className: 'py-2.5 px-2.5 whitespace-nowrap' }, 'Sau 60 ngày'),
                h('th', { className: 'py-2.5 px-2.5 whitespace-nowrap' }, 'Sau 90 ngày'),
                h('th', { className: 'py-2.5 px-2.5 whitespace-nowrap' }, 'Sau 180 ngày')
              )
            ),
            h(
              'tbody',
              { className: 'divide-y divide-slate-100' },
              filteredCohorts.map((c) =>
                h(
                  'tr',
                  { key: c.ym, className: c.ym === '2025-05' ? 'border-t-2 border-red-500' : '' },
                  h('td', { className: 'py-2.5 px-3 text-left font-bold text-[#0F172A] whitespace-nowrap tabular-nums' }, c.ym),
                  h(
                    'td',
                    { className: 'py-2.5 px-3 whitespace-nowrap' },
                    h(
                      'span',
                      {
                        className: `inline-block text-[10.5px] font-bold px-2.5 py-0.5 rounded-full whitespace-nowrap ${
                          c.phase === 'Sau cắt thưởng'
                            ? 'bg-red-100 text-red-800'
                            : c.phase === 'Chuyển tiếp'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-blue-50 text-blue-800'
                        }`,
                      },
                      c.phase
                    )
                  ),
                  h('td', { className: 'py-2.5 px-2.5 tabular-nums whitespace-nowrap text-slate-600' }, fmtInt(c.n)),
                  h('td', { className: 'py-2.5 px-2.5 tabular-nums whitespace-nowrap text-slate-600' }, `${fmtDec(c.med_geph_k, 1)}k/h`),
                  h('td', { className: `py-2.5 px-2.5 tabular-nums whitespace-nowrap ${cellTone(c.s30)}` }, c.s30 !== null ? `${fmtDec(c.s30, 1)}%` : '—'),
                  h('td', { className: `py-2.5 px-2.5 tabular-nums whitespace-nowrap ${cellTone(c.s60)}` }, c.s60 !== null ? `${fmtDec(c.s60, 1)}%` : '—'),
                  h('td', { className: `py-2.5 px-2.5 tabular-nums whitespace-nowrap ${cellTone(c.s90)}` }, c.s90 !== null ? `${fmtDec(c.s90, 1)}%` : '—'),
                  h('td', { className: `py-2.5 px-2.5 tabular-nums whitespace-nowrap ${cellTone(c.s180)}` }, c.s180 !== null ? `${fmtDec(c.s180, 1)}%` : '—')
                )
              )
            )
          )
        )
      ),

      h(
        'div',
        { className: 'xl:col-span-5 flex flex-col gap-6' },
        h(
          'div',
          { className: 'bg-white rounded-2xl p-5 shadow-sm border border-slate-200/80' },
          h(
            'div',
            { className: 'flex items-center justify-between mb-2 gap-2' },
            h('h3', { className: 'text-sm font-bold text-[#0F172A]' }, 'Các yếu tố quyết định nguy cơ tài xế rời bỏ'),
            h('span', { className: 'text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 whitespace-nowrap cursor-help', title: `Mô hình hồi quy đa biến Cox PH · Concordance Index = ${fmtDec(sum.cox_concordance, 4)}` }, 'Kiểm soát đa biến')
          ),
          h(
            'div',
            { className: 'overflow-x-auto' },
            h(
              'table',
              { className: 'w-full text-xs text-left border-collapse' },
              h(
                'thead',
                { className: 'text-[10.5px] uppercase text-slate-500 border-b border-slate-200' },
                h(
                  'tr',
                  null,
                  h('th', { className: 'py-2 pr-2 whitespace-nowrap' }, 'Yếu tố tác động'),
                  h('th', { className: 'py-2 px-2 text-right whitespace-nowrap' }, 'Ảnh hưởng rời bỏ'),
                  h('th', { className: 'py-2 pl-2 text-right whitespace-nowrap' }, 'Độ tin cậy')
                )
              ),
              h(
                'tbody',
                { className: 'divide-y divide-slate-100' },
                sum.cox_ph.map((r) =>
                  h(
                    'tr',
                    { key: r.variable },
                    h('td', { className: 'py-2 pr-2 font-medium text-slate-700' }, coxLabels[r.variable] || r.variable),
                    h(
                      'td',
                      {
                        title: `Hazard Ratio = ${fmtDec(r.hazard_ratio, 3)}`,
                        className: `py-2 px-2 text-right font-bold tabular-nums whitespace-nowrap ${
                          r.p >= 0.05 ? 'text-slate-400' : r.hazard_ratio > 1 ? 'text-red-600' : 'text-emerald-600'
                        }`,
                      },
                      explainHazard(r.hazard_ratio, r.p)
                    ),
                    h(
                      'td',
                      {
                        title: `p-value = ${r.p < 0.0001 ? r.p.toExponential(2) : fmtDec(r.p, 4)}`,
                        className: 'py-2 pl-2 text-right whitespace-nowrap text-slate-500 cursor-help',
                      },
                      r.p < 0.001 ? 'Rất cao' : r.p < 0.05 ? 'Cao' : 'Chưa rõ'
                    )
                  )
                )
              )
            )
          )
        ),

        h(
          'div',
          { className: 'bg-white rounded-2xl p-5 shadow-sm border border-slate-200/80' },
          h('h3', { className: 'text-sm font-bold text-[#0F172A] mb-2' }, 'So sánh tỷ lệ tài xế thực nhận tại TP.HCM (Đối thủ)'),
          h(
            'div',
            { className: 'space-y-2.5' },
            survival.ext_driver_policies
              .filter((p) => p.city_scope.includes('TP.HCM'))
              .map((p, idx) =>
                h(
                  'div',
                  { key: idx, className: 'space-y-1' },
                  h(
                    'div',
                    { className: 'flex justify-between gap-2 text-xs' },
                    h('span', { className: 'font-bold text-[#0F172A] truncate' }, `${p.platform} (${p.service_type})`),
                    h('span', { className: 'font-extrabold tabular-nums text-[#0F172A] whitespace-nowrap' }, `${fmtDec(p.driver_take_home_pct, 1)}% thực nhận`)
                  ),
                  h(
                    'div',
                    { className: 'w-full h-2.5 bg-slate-100 rounded-full overflow-hidden' },
                    h('div', {
                      className: `h-full rounded-full ${
                        p.platform === 'Be' ? 'bg-[#FFC400]' : p.platform === 'Xanh SM' ? 'bg-cyan-500' : 'bg-emerald-600'
                      }`,
                      style: { width: `${p.driver_take_home_pct}%` },
                    })
                  )
                )
              )
          )
        )
      )
    )
  );
}
