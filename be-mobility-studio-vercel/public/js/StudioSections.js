import { h, fmtInt, fmtDec, fmtPct, fmtPointDiff, downloadCsv, Icon } from './utils.js';
import {
  calcPointDiff,
  calcErrorRate,
  calcCleanRetentionRate,
  checkRowReconciliation,
  calcWapeImprovement,
  checkWapeAcceptance,
} from './metrics.js';
import { EChartBox } from './EChartBox.js';

const { useEffect, useMemo, useRef, useState } = window.React;

function ZoomableImageCard({ src, caption }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return h(
    'div',
    { className: 'bg-white rounded-2xl p-5 border border-slate-200/90 shadow-xs space-y-3' },
    h(
      'div',
      { className: 'flex flex-wrap items-center justify-between gap-2' },
      h('div', { className: 'text-sm font-semibold text-[#0F172A]' }, caption),
      h(
        'button',
        {
          type: 'button',
          onClick: () => setOpen(true),
          className:
            'inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-[#0F172A] text-slate-700 hover:text-[#FFC400] border border-slate-200 text-xs font-medium transition-colors whitespace-nowrap no-print',
        },
        'Phóng to ⤢'
      )
    ),
    h('img', {
      src: `/docs-assets/${src}`,
      alt: caption,
      onClick: () => setOpen(true),
      className: 'w-full rounded-xl border border-slate-100 cursor-zoom-in',
      loading: 'lazy',
    }),
    open &&
      h(
        'div',
        {
          onClick: () => setOpen(false),
          className: 'fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 no-print',
        },
        h(
          'div',
          {
            onClick: (e) => e.stopPropagation(),
            className: 'bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-6xl w-[95vw] h-[80vh] flex flex-col overflow-hidden',
          },
          h(
            'div',
            { className: 'px-5 py-3.5 bg-[#0F172A] text-white flex items-center justify-between gap-3 shrink-0' },
            h(
              'div',
              { className: 'min-w-0' },
              h('div', { className: 'text-sm sm:text-base font-semibold text-white truncate' }, caption),
              h('div', { className: 'text-xs text-slate-300' }, 'Nhấn phím ESC hoặc nút Đóng để quay lại')
            ),
            h(
              'button',
              {
                type: 'button',
                onClick: () => setOpen(false),
                className: 'px-3.5 py-1.5 rounded-xl bg-[#FFC400] hover:bg-[#E5B000] text-[#0F172A] text-xs font-semibold whitespace-nowrap shrink-0',
              },
              'Đóng ✕'
            )
          ),
          h(
            'div',
            { className: 'flex-1 p-4 flex items-center justify-center overflow-auto bg-slate-50' },
            h('img', { src: `/docs-assets/${src}`, alt: caption, className: 'max-w-full max-h-full object-contain rounded-xl bg-white shadow-sm' })
          )
        )
      )
  );
}

function SectionHeader({ code, title, desc, docFile }) {
  return h(
    'div',
    { className: 'be-card rounded-2xl p-5 border-t-2 border-t-[#FFC400] flex flex-col sm:flex-row sm:items-center justify-between gap-3' },
    h(
      'div',
      null,
      h(
        'div',
        { className: 'inline-flex items-center gap-2 mb-1' },
        h('span', { className: 'px-2.5 py-0.5 rounded-full glossy-black bg-[#0B1120] text-[#FFC400] text-[11px] font-extrabold whitespace-nowrap' }, code),
        h('span', { className: 'text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full whitespace-nowrap' }, 'Đã kiểm toán PASS')
      ),
      h('h2', { className: 'text-lg sm:text-xl font-extrabold text-[#0F172A]' }, title),
      h('p', { className: 'text-xs sm:text-sm text-slate-500 mt-0.5' }, desc)
    ),
    docFile &&
      h(
        'a',
        {
          href: `/docs-assets/${docFile}`,
          download: docFile,
          className: 'shrink-0 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#FFC400] hover:bg-[#E5B000] text-[#0F172A] text-xs font-extrabold whitespace-nowrap shadow-xs transition-colors no-print',
        },
        h(Icon, { name: 'download', className: 'w-4 h-4' }),
        `Tải báo cáo ${code} (.md)`
      )
  );
}

// ============================================================================
// HẠNG MỤC A (BG1)
// ============================================================================
export function SectionA({ catalog }) {
  const kpiDefs = [
    ['Tổng nhu cầu đặt xe (100%)', 'Số dòng yêu cầu sạch × 5 (mẫu 20%)', 'Quy đổi về quy mô toàn TP.HCM'],
    ['Tỷ lệ hoàn thành chuyến', '(Hoàn thành / Tổng yêu cầu) × 100', 'Trả 0% nếu mẫu số = 0; mục tiêu 90%'],
    ['Tỷ lệ thiếu xe (Không có tài xế)', '(Không có tài xế / Tổng yêu cầu) × 100', 'Đo trực tiếp đứt gãy nguồn cung'],
    ['Tỷ lệ khách hủy (đã có xe)', '(Khách hủy / Yêu cầu đã ghép) × 100', 'Loại trừ đơn chưa có xe để đo đúng trải nghiệm'],
    ['Tỷ lệ tài xế hủy (đã nhận)', '(Tài xế hủy / Yêu cầu đã ghép) × 100', 'Phát hiện tài xế kén cuốc ngắn/xa'],
    ['Thời gian chờ đón dự kiến', 'Trung vị phút chờ (loại > 60 phút lỗi)', 'Ngưỡng gãy hành vi khách hủy > 8 phút'],
    ['Tài xế rời bỏ (Churned)', 'Không có ca làm việc ≥ 30 ngày liên tiếp', 'Kiểm tra độ nhạy 45 & 60 ngày (lệch < 1,6 đ%)'],
  ];

  const qPlan = [
    ['Q1', 'Bức tranh cung–cầu & hủy chuyến 2 năm', 'Bản đồ nhiệt 30×24, 95% Wilson CI, Empirical Bayes & Logistic kiểm soát'],
    ['Q2', 'Dự báo nhu cầu 7 ngày tới', 'LightGBM theo khung 3 giờ (Rolling-Origin CV, kiểm định khóa Q4/2025)'],
    ['Q3', 'Kiểm định 7 nhận định nội bộ Mục 3', 'Chi-square, Mann-Whitney U, Cox PH, TreeSHAP → 6 bác bỏ, 1 ủng hộ có ĐK'],
    ['Q4', 'Nguyên nhân khách hủy & ngưỡng gãy', 'LightGBM sạch rò rỉ (0 biến hậu kỳ), TreeSHAP, PDP & Bảng chéo ETA×Surge'],
    ['Q5', 'Tác động trời mưa & điểm ngập TP.HCM', 'Ghép cặp 15.141 tầng cùng khu-giờ-thứ-tháng, đối chiếu 10 quận ngập'],
    ['Q6', 'Rời bỏ tài xế mới (Survival & Cohort)', 'Kaplan-Meier, Log-rank, Cox PH đa biến, tháo gỡ Nghịch lý Simpson'],
    ['Q7', 'Sự kiện lớn & Chu kỳ Tết 2024–2025', 'Khung tan sự kiện (+2h) & 4 pha Tết (Cận / Trong / Sau / Thường)'],
    ['Q8', 'Mô phỏng What-If & 4 Hành động ưu tiên', 'Top 20% Pareto (48/240 ô) + 3 kịch bản & thiết kế thí nghiệm Switchback/A-B'],
  ];

  return h(
    'div',
    { className: 'space-y-5' },
    h(SectionHeader, {
      code: 'Hạng mục A · BG1',
      title: 'Kế hoạch Phân tích Q1–Q8, Chuẩn hóa KPI & Bối cảnh Thị trường',
      desc: 'Đặt nền móng phương pháp luận: 10 nguồn thị trường chính thống, công thức KPI chuẩn tái lập 100% và ma trận kiểm soát biến nhiễu.',
      docFile: 'BG1_Ke_hoach_phan_tich.md',
    }),
    h(
      'div',
      { className: 'grid grid-cols-1 lg:grid-cols-12 gap-5' },
      h(
        'div',
        { className: 'lg:col-span-7 bg-white rounded-2xl p-5 border border-slate-200/90 shadow-xs' },
        h('h3', { className: 'text-sm font-extrabold text-[#0F172A] mb-3' }, 'Bảng định nghĩa chỉ số vận hành chuẩn hóa (Single Source of Truth)'),
        h(
          'div',
          { className: 'overflow-x-auto' },
          h(
            'table',
            { className: 'w-full min-w-[600px] font-sans text-sm text-left border-collapse' },
            h(
              'thead',
              { className: 'bg-slate-50 text-slate-600 border-b border-slate-200' },
              h('tr', null, h('th', { className: 'py-2.5 px-3 text-xs font-semibold whitespace-nowrap' }, 'Chỉ số'), h('th', { className: 'py-2.5 px-3 text-xs font-semibold whitespace-nowrap' }, 'Công thức chuẩn (metrics.js)'), h('th', { className: 'py-2.5 px-3 text-xs font-semibold whitespace-nowrap' }, 'Quy tắc & Quyết định'))
            ),
            h(
              'tbody',
              { className: 'divide-y divide-slate-100' },
              kpiDefs.map(([k, f, n]) =>
                h('tr', { key: k, className: 'hover:bg-slate-50' }, h('td', { className: 'py-2.5 px-3 text-sm font-medium text-slate-800 whitespace-nowrap' }, k), h('td', { className: 'py-2.5 px-3 font-sans text-sm font-normal text-slate-600' }, f), h('td', { className: 'py-2.5 px-3 text-sm font-normal text-slate-600 leading-relaxed' }, n))
              )
            )
          )
        )
      ),
      h(
        'div',
        { className: 'lg:col-span-5 bg-white rounded-2xl p-5 border border-slate-200/90 shadow-xs' },
        h('h3', { className: 'text-sm font-extrabold text-[#0F172A] mb-3' }, 'Ma trận kế hoạch phân tích 8 câu hỏi Q1–Q8'),
        h(
          'div',
          { className: 'space-y-2' },
          qPlan.map(([q, title, meth]) =>
            h(
              'div',
              { key: q, className: 'p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex items-start gap-2.5' },
              h('span', { className: 'px-2 py-0.5 rounded-lg bg-[#0F172A] text-[#FFC400] text-[11px] font-extrabold shrink-0' }, q),
              h('div', { className: 'min-w-0' }, h('div', { className: 'text-xs font-bold text-[#0F172A]' }, title), h('div', { className: 'text-[11px] text-slate-500 mt-0.5' }, meth))
            )
          )
        )
      )
    )
  );
}

// ============================================================================
// HẠNG MỤC B (BG2)
// ============================================================================
export function SectionB({ catalog }) {
  const issues = [
    ['trip_requests', 'Yêu cầu đặt xe trùng lặp mã request_id', '4.000 dòng', 'Loại bản sao thừa'],
    ['trip_requests', 'Định dạng thời gian bị mất giây (HH:MM)', '411.179 dòng', 'Chuẩn hóa ISO-8601'],
    ['trip_requests', 'Mã khu vực viết thường/thiếu số 0 (z1–z30)', '8.172 dòng', 'Chuẩn hóa Z01–Z30'],
    ['trip_requests', 'Hệ số giá (surge) trống (NULL ngẫu nhiên)', '6.183 dòng', 'Điền trung vị khu-giờ'],
    ['trip_requests', 'Cước phí dự kiến bị âm do đảo dấu', '1.203 dòng', 'Lấy trị tuyệt đối'],
    ['trip_requests', 'Thời gian đón thực tế ghi mã lỗi 999,0 phút', '3.432 dòng', 'Đặt NULL + gắn cờ'],
    ['driver_shifts', 'Số giờ trực tuyến ghi sai đơn vị phút (> 24)', '2.899 dòng', 'Chia 60 ra giờ thực'],
    ['driver_shifts', 'Ca làm việc thiếu thời điểm đăng xuất', '1.445 dòng', 'Tái tạo từ giờ đăng nhập'],
    ['drivers', 'Ngày gia nhập muộn hơn ca chạy đầu tiên (7 mã 2026)', '60 tài xế', 'Gán ngày hiệu lực ca đầu'],
    ['weather & events', 'Thiếu lượng mưa (938) & khán giả sự kiện (6)', '944 dòng', 'Nội suy tuyến tính / trung vị'],
  ];

  return h(
    'div',
    { className: 'space-y-5' },
    h(SectionHeader, {
      code: 'Hạng mục B · BG2',
      title: 'Khám phá 6 Tệp Dữ liệu Gốc (3,6M dòng), Đối soát 20% & Sơ đồ ERD',
      desc: 'Profiling bằng Python/Pandas tối ưu RAM (79,6 giây), phát hiện đủ 10 nhóm bệnh dữ liệu và kiểm toán độc lập 23/23 PASS.',
      docFile: 'BG2_Kham_pha_du_lieu_va_ERD.md',
    }),
    h(
      'div',
      { className: 'grid grid-cols-1 sm:grid-cols-3 gap-4' },
      [
        ['Tổng bản ghi gốc khảo sát', fmtInt(catalog.total_raw_rows), '6 tệp CSV nguyên trạng · 50 cột gốc'],
        ['Bệnh dữ liệu phát hiện trước làm sạch', '10 nhóm lỗi', 'Kiểm toán 100% khớp từng dòng (test_step2: 23/23 PASS)'],
        ['Độ lệch đối soát mẫu 20% (×5 vs Ca trực)', '-26,23% trung bình', 'Do tài xế chạy ghép đa dịch vụ & tăng tỷ trọng giao hàng'],
      ].map(([t, v, s]) =>
        h('div', { key: t, className: 'bg-white rounded-2xl p-4 border border-slate-200/90 shadow-xs' }, h('div', { className: 'text-xs font-bold text-slate-500 uppercase' }, t), h('div', { className: 'text-2xl font-extrabold text-[#0F172A] tabular-nums mt-1' }, v), h('p', { className: 'text-xs text-slate-500 mt-1' }, s))
      )
    ),
    h(
      'div',
      { className: 'bg-white rounded-2xl p-5 border border-slate-200/90 shadow-xs' },
      h('h3', { className: 'text-sm font-extrabold text-[#0F172A] mb-3' }, 'Tổng hợp 10 nhóm bệnh dữ liệu phát hiện ở Bước 2 (chuyển giao xử lý Bước 3)'),
      h(
        'div',
        { className: 'overflow-x-auto' },
        h(
          'table',
          { className: 'w-full min-w-[680px] font-sans text-sm text-left border-collapse' },
          h('thead', { className: 'bg-slate-50 text-slate-600 border-b border-slate-200' }, h('tr', null, h('th', { className: 'py-2.5 px-3 text-xs font-semibold whitespace-nowrap' }, 'Bảng gốc'), h('th', { className: 'py-2.5 px-3 text-xs font-semibold' }, 'Lỗi phát hiện'), h('th', { className: 'py-2.5 px-3 text-xs font-semibold text-right whitespace-nowrap' }, 'Quy mô ảnh hưởng'), h('th', { className: 'py-2.5 px-3 text-xs font-semibold whitespace-nowrap' }, 'Hướng xử lý BG3'))),
          h(
            'tbody',
            { className: 'divide-y divide-slate-100' },
            issues.map(([tbl, err, cnt, act], i) =>
              h('tr', { key: i, className: 'hover:bg-slate-50' }, h('td', { className: 'py-2.5 px-3 font-sans text-sm font-medium text-slate-800 whitespace-nowrap' }, tbl), h('td', { className: 'py-2.5 px-3 text-sm font-normal text-slate-800 leading-relaxed' }, err), h('td', { className: 'py-2.5 px-3 text-right text-sm font-semibold tabular-nums whitespace-nowrap text-red-600' }, cnt), h('td', { className: 'py-2.5 px-3 text-sm font-medium text-emerald-700 whitespace-nowrap' }, act))
            )
          )
        )
      )
    )
  );
}

// ============================================================================
// HẠNG MỤC C (BG3): STEPPER 2 QUÁ TRÌNH (TRƯỚC LÀM SẠCH → SAU LÀM SẠCH)
// ============================================================================
export function SectionC({ catalog }) {
  const [step, setStep] = useState(1); // 1: Dữ liệu gốc | 2: Đã làm sạch
  const [previewTable, setPreviewTable] = useState('trips_clean.parquet');

  const d = catalog.bg3_detail || {};
  const recEntries = Object.entries(catalog.cleaning_reconciliation || {});
  const rules = d.ordered_rules || catalog.cleaning_rules || [];
  const rawSamples = d.raw_dirty_samples || [];
  const beforeAfter = d.before_after_pairs || [];
  const dqDims = d.dq_5_dimensions || [];
  const previews = d.parquet_previews || {};

  // Single Source of Truth calculations via metrics.js
  const totals = useMemo(() => {
    let raw = 0;
    let dropped = 0;
    let clean = 0;
    let fixed = 0;
    const rows = recEntries.map(([tbl, v]) => {
      const b = Number(v.before || 0);
      const dr = Number(v.dropped ?? v.dropped_duplicates ?? 0);
      const a = Number(v.after || 0);
      const tblFixed = rules
        .filter((r) => r.table === tbl)
        .reduce((acc, r) => acc + Math.max(Number(r.affected_rows || 0) - Number(r.rows_dropped || 0), 0), 0);
      const check = checkRowReconciliation(b, a, dr);
      raw += b;
      dropped += dr;
      clean += a;
      fixed += tblFixed;
      return { tbl, ...check, fixed: tblFixed };
    });
    const allCheck = checkRowReconciliation(raw, clean, dropped);
    const totalDefects = rules.reduce((acc, r) => acc + Number(r.affected_rows || 0), 0);
    return {
      rows,
      allCheck,
      fixed,
      totalDefects,
      defectRatePct: calcErrorRate(totalDefects, raw),
      retentionPct: calcCleanRetentionRate(clean, raw),
      allMatched: rows.length > 0 && rows.every((r) => r.isMatch) && allCheck.isMatch,
    };
  }, [recEntries, rules]);

  const dqCompareOption = useMemo(() => {
    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        valueFormatter: (val) => `${fmtDec(val, 1)}%`,
      },
      legend: {
        top: 6,
        left: 'center',
        itemGap: 18,
        textStyle: { fontSize: 11, fontWeight: 700, color: '#0F172A' },
      },
      grid: { top: 48, left: 60, right: 24, bottom: 48 },
      xAxis: {
        type: 'category',
        data: dqDims.map((x) => x.dim.split(' (')[0]),
        axisLabel: { fontSize: 11, fontWeight: 700, color: '#334155', interval: 0 },
      },
      yAxis: {
        type: 'value',
        name: 'Điểm (%)',
        nameLocation: 'middle',
        nameGap: 42,
        min: 60,
        max: 100,
        axisLabel: { formatter: '{value}%', fontSize: 11 },
      },
      series: [
        {
          name: 'Trước làm sạch (Dữ liệu gốc)',
          type: 'bar',
          barMaxWidth: 28,
          itemStyle: { color: '#EF4444', borderRadius: [6, 6, 0, 0] },
          label: { show: true, position: 'top', fontSize: 10, fontWeight: 700, color: '#B91C1C', formatter: (p) => `${fmtDec(p.value, 1)}%` },
          data: dqDims.map((x) => x.before),
        },
        {
          name: 'Sau làm sạch (Chuẩn Parquet)',
          type: 'bar',
          barMaxWidth: 28,
          itemStyle: { color: '#10B981', borderRadius: [6, 6, 0, 0] },
          label: { show: true, position: 'top', fontSize: 10, fontWeight: 700, color: '#047857', formatter: (p) => `${fmtDec(p.value, 1)}%` },
          data: dqDims.map((x) => x.after),
        },
      ],
    };
  }, [dqDims]);

  const switchStep = (next) => {
    setStep(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const activePreview = previews[previewTable] || Object.values(previews)[0];

  return h(
    'div',
    { className: 'space-y-5' },
    h(SectionHeader, {
      code: 'Hạng mục C · BG3',
      title: 'Làm sạch & Chuẩn hóa Dữ liệu (Quy trình 2 Quá trình Trước → Sau)',
      desc: 'Minh bạch 100% từ 3.599.958 dòng CSV gốc nhiều lỗi đến 3.595.958 dòng chuẩn Parquet (giữ lại 99,89%, 0 lỗi khóa ngoại, QA 14/14 PASS).',
      docFile: 'BG3_Chat_luong_du_lieu_va_Lam_sach.md',
    }),

    // PROMINENT 2-STEP STEPPER BAR (Navy #0F172A & Be Yellow #FFC400)
    h(
      'div',
      { className: 'obsidian-header rounded-2xl p-3 sm:p-4 shadow-md border border-[#FFC400]/20 no-print' },
      h(
        'div',
        { className: 'grid grid-cols-1 md:grid-cols-2 gap-3' },
        [
          {
            id: 1,
            badge: 'Bước 1',
            title: 'Quá trình 1: Dữ liệu gốc (Trước làm sạch)',
            sub: 'Kiểm toán 3,6M dòng thô · Danh mục 11 lỗi · 9 mẫu lỗi thực tế · Điểm 5 chiều ban đầu',
          },
          {
            id: 2,
            badge: 'Bước 2',
            title: 'Quá trình 2: Dữ liệu đã được làm sạch (Sau làm sạch)',
            sub: 'Đối soát 100% 6 bảng · So sánh Trước → Sau · Cải thiện 5 chiều · Xem trước 3 bảng Parquet',
          },
        ].map((st) => {
          const active = step === st.id;
          return h(
            'button',
            {
              key: st.id,
              type: 'button',
              onClick: () => switchStep(st.id),
              className: `text-left p-3.5 sm:p-4 rounded-xl border transition-all flex items-start gap-3 ${
                active
                  ? 'bg-[#FFC400] border-[#FFC400] text-[#0F172A] shadow-md'
                  : 'bg-slate-800/70 border-slate-700 text-slate-200 hover:bg-slate-800 hover:border-slate-500'
              }`,
            },
            h(
              'span',
              {
                className: `px-2.5 py-1 rounded-lg text-[11px] font-extrabold whitespace-nowrap shrink-0 mt-0.5 ${
                  active ? 'bg-[#0F172A] text-[#FFC400]' : 'bg-slate-700 text-slate-200'
                }`,
              },
              st.badge
            ),
            h(
              'div',
              { className: 'min-w-0' },
              h('div', { className: 'text-xs sm:text-sm font-extrabold leading-snug' }, st.title),
              h('div', { className: `text-[11px] mt-0.5 leading-snug ${active ? 'text-[#0F172A]/80 font-medium' : 'text-slate-400'}` }, st.sub)
            )
          );
        })
      )
    ),

    // =========================================================================
    // QUÁ TRÌNH 1 — DỮ LIỆU GỐC (TRƯỚC LÀM SẠCH)
    // =========================================================================
    step === 1 &&
      h(
        'div',
        { className: 'space-y-5' },
        // 4 KPI Cards (Raw Data)
        h(
          'div',
          { className: 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4' },
          [
            ['Tổng dòng gốc (6 file CSV)', `${fmtInt(totals.allCheck.raw)} dòng`, 'Đọc nguyên trạng từ /data/raw/ (0 dòng bị bỏ sót)', 'border-slate-200 bg-white'],
            ['Tổng lượt lỗi phát hiện', `${fmtInt(totals.totalDefects)} lượt`, '4.000 dòng trùng + 434.707 ô sai định dạng/giá trị', 'border-red-200 bg-red-50/40'],
            ['Tỷ lệ lượt lỗi trên dữ liệu gốc', fmtPct(totals.defectRatePct, 2), 'Tính chuẩn bằng calcErrorRate(); lỗi phá KPI là 0,79%', 'border-amber-200 bg-amber-50/40'],
            ['Số bảng phát hiện có lỗi', `${d.tables_with_errors || 5} / ${d.total_tables || 6} bảng`, '5 bảng giao dịch có lỗi; riêng zones.csv sạch chuẩn 30/30', 'border-slate-200 bg-white'],
          ].map(([lbl, val, sub, cls]) =>
            h(
              'div',
              { key: lbl, className: `rounded-2xl p-4 border shadow-xs ${cls}` },
              h('div', { className: 'text-[11px] font-bold uppercase tracking-wide text-slate-500' }, lbl),
              h('div', { className: 'text-2xl font-extrabold text-[#0F172A] tabular-nums mt-1 whitespace-nowrap' }, val),
              h('p', { className: 'text-[11.5px] text-slate-600 mt-1 leading-snug' }, sub)
            )
          )
        ),

        // Defect Catalog Table
        h(
          'div',
          { className: 'bg-white rounded-2xl p-5 border border-slate-200/90 shadow-xs' },
          h(
            'div',
            { className: 'flex flex-wrap items-center justify-between gap-2 mb-3' },
            h('h3', { className: 'text-sm font-extrabold text-[#0F172A]' }, 'Danh mục 11 lỗi phát hiện trên dữ liệu gốc (100% từ log kiểm toán)'),
            h('span', { className: 'px-2.5 py-0.5 rounded-full bg-red-50 text-red-700 border border-red-200 text-[11px] font-bold whitespace-nowrap' }, 'Tỷ lệ % tính theo từng bảng gốc')
          ),
          h(
            'div',
            { className: 'overflow-x-auto' },
            h(
              'table',
              { className: 'w-full min-w-[960px] font-sans text-sm text-left border-collapse' },
              h(
                'thead',
                { className: 'bg-[#0F172A] text-white' },
                h(
                  'tr',
                  null,
                  h('th', { className: 'py-2.5 px-3 text-xs font-semibold whitespace-nowrap' }, 'Bảng gốc'),
                  h('th', { className: 'py-2.5 px-3 text-xs font-semibold whitespace-nowrap' }, 'Cột bị lỗi'),
                  h('th', { className: 'py-2.5 px-3 text-xs font-semibold' }, 'Mô tả lỗi dễ hiểu'),
                  h('th', { className: 'py-2.5 px-3 text-xs font-semibold' }, 'Ví dụ giá trị lỗi thực tế'),
                  h('th', { className: 'py-2.5 px-3 text-xs font-semibold text-right whitespace-nowrap' }, 'Số dòng ảnh hưởng'),
                  h('th', { className: 'py-2.5 px-3 text-xs font-semibold text-right whitespace-nowrap' }, 'Tỷ lệ %')
                )
              ),
              h(
                'tbody',
                { className: 'divide-y divide-slate-100' },
                rules.map((r) => {
                  const pct = calcErrorRate(r.affected_rows, r.table_raw_rows || totals.allCheck.raw);
                  return h(
                    'tr',
                    { key: r.rule_id, className: 'hover:bg-slate-50' },
                    h('td', { className: 'py-2.5 px-3 font-sans text-sm font-medium text-slate-800 whitespace-nowrap' }, r.table),
                    h('td', { className: 'py-2.5 px-3 font-sans text-sm font-normal text-slate-600 whitespace-nowrap' }, r.column),
                    h('td', { className: 'py-2.5 px-3 font-sans text-sm font-normal text-slate-800 leading-relaxed' }, r.issue),
                    h('td', { className: 'py-2.5 px-3 font-sans text-sm font-normal text-slate-600 leading-relaxed' }, r.example),
                    h('td', { className: 'py-2.5 px-3 text-right text-sm font-semibold text-red-600 tabular-nums whitespace-nowrap' }, fmtInt(r.affected_rows)),
                    h('td', { className: 'py-2.5 px-3 text-right text-sm font-medium text-slate-700 tabular-nums whitespace-nowrap' }, fmtPct(pct, 2))
                  );
                })
              )
            )
          )
        ),

        // Raw Dirty Sample Preview (9 Real Records with Red Error Highlighting)
        h(
          'div',
          { className: 'bg-white rounded-2xl p-5 border border-slate-200/90 shadow-xs' },
          h(
            'div',
            { className: 'flex flex-wrap items-center justify-between gap-2 mb-3' },
            h('h3', { className: 'text-sm font-extrabold text-[#0F172A]' }, 'Xem trước 9 dòng dữ liệu gốc có lỗi thực tế (Raw Sample — Ô đỏ là vị trí lỗi)'),
            h('span', { className: 'text-xs text-red-700 font-bold whitespace-nowrap' }, 'Trích trực tiếp từ /data/raw/*.csv')
          ),
          h(
            'div',
            { className: 'overflow-x-auto' },
            h(
              'table',
              { className: 'w-full min-w-[900px] font-sans text-sm text-left border-collapse' },
              h(
                'thead',
                { className: 'bg-slate-100 text-slate-700 border-b border-slate-200' },
                h(
                  'tr',
                  null,
                  h('th', { className: 'py-2.5 px-3 text-xs font-semibold whitespace-nowrap' }, 'Bảng'),
                  h('th', { className: 'py-2.5 px-3 text-xs font-semibold whitespace-nowrap' }, 'Mã định danh'),
                  h('th', { className: 'py-2.5 px-3 text-xs font-semibold whitespace-nowrap' }, 'Thời gian / Ngày'),
                  h('th', { className: 'py-2.5 px-3 text-xs font-semibold whitespace-nowrap' }, 'Khu vực'),
                  h('th', { className: 'py-2.5 px-3 text-xs font-semibold whitespace-nowrap' }, 'Cước / Giờ chạy'),
                  h('th', { className: 'py-2.5 px-3 text-xs font-semibold whitespace-nowrap' }, 'Giá / Đón / Ghi chú'),
                  h('th', { className: 'py-2.5 px-3 text-xs font-semibold whitespace-nowrap' }, 'Vấn đề phát hiện')
                )
              ),
              h(
                'tbody',
                { className: 'divide-y divide-slate-100' },
                rawSamples.map((row, idx) => {
                  const cellCls = (col) =>
                    row.err_col === col
                      ? 'py-2.5 px-3 text-sm whitespace-nowrap font-semibold bg-red-50 text-red-600 rounded-md tabular-nums'
                      : 'py-2.5 px-3 text-sm font-normal whitespace-nowrap text-slate-600 tabular-nums';
                  return h(
                    'tr',
                    { key: idx, className: 'hover:bg-slate-50/80' },
                    h('td', { className: 'py-2.5 px-3 font-sans text-sm font-medium text-slate-800 whitespace-nowrap' }, row.table),
                    h('td', { className: cellCls('key') }, row.key),
                    h('td', { className: cellCls('ts') }, row.ts),
                    h('td', { className: cellCls('zone') }, row.zone),
                    h('td', { className: cellCls('metric_1') }, row.metric_1),
                    h('td', { className: cellCls('metric_2') }, row.metric_2),
                    h('td', { className: 'py-2.5 px-3 whitespace-nowrap' }, h('span', { className: 'inline-block px-2.5 py-0.5 rounded-full bg-red-50 text-red-600 border border-red-200 text-xs font-medium whitespace-nowrap' }, row.err_label))
                  );
                })
              )
            )
          )
        ),

        // 5-Dimension Quality Score Cards (Before Cleaning)
        h(
          'div',
          { className: 'bg-white rounded-2xl p-5 border border-slate-200/90 shadow-xs space-y-3' },
          h('h3', { className: 'text-sm font-extrabold text-[#0F172A]' }, 'Điểm chất lượng dữ liệu Trước làm sạch theo 5 chiều chuẩn'),
          h(
            'div',
            { className: 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3' },
            dqDims.map((x) => {
              const low = x.before < 90;
              return h(
                'div',
                { key: x.dim, className: `rounded-xl p-3.5 border ${low ? 'bg-red-50/50 border-red-200' : 'bg-amber-50/40 border-amber-200'}` },
                h('div', { className: 'text-[11px] font-extrabold text-[#0F172A]' }, x.dim),
                h('div', { className: `text-2xl font-extrabold tabular-nums mt-1 ${low ? 'text-red-700' : 'text-amber-700'}` }, fmtPct(x.before, 1)),
                h('div', { className: 'w-full h-1.5 rounded-full bg-slate-200 mt-2 overflow-hidden' }, h('div', { className: `h-full rounded-full ${low ? 'bg-red-500' : 'bg-amber-500'}`, style: { width: `${x.before}%` } })),
                h('p', { className: 'text-[11px] text-slate-600 mt-2 leading-snug' }, x.before_note)
              );
            })
          )
        ),

        // Bottom CTA to Step 2
        h(
          'div',
          { className: 'flex justify-end no-print' },
          h(
            'button',
            {
              type: 'button',
              onClick: () => switchStep(2),
              className: 'px-5 py-3 rounded-2xl bg-[#0F172A] hover:bg-[#1E293B] text-[#FFC400] text-xs sm:text-sm font-extrabold shadow-md transition-all',
            },
            'Xem kết quả Quá trình 2 (Dữ liệu đã được làm sạch) →'
          )
        )
      ),

    // =========================================================================
    // QUÁ TRÌNH 2 — DỮ LIỆU ĐÃ ĐƯỢC LÀM SẠCH (SAU LÀM SẠCH)
    // =========================================================================
    step === 2 &&
      h(
        'div',
        { className: 'space-y-5' },
        // 4 KPI Cards (After Cleaning)
        h(
          'div',
          { className: 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4' },
          [
            ['Tổng dòng sạch giữ lại', `${fmtInt(totals.allCheck.clean)} dòng`, `Bảo toàn ${fmtPct(totals.retentionPct, 2)} dữ liệu gốc (không xóa bừa bãi)`, 'border-emerald-200 bg-emerald-50/50'],
            ['Tổng dòng đã loại bỏ', `${fmtInt(totals.allCheck.removed)} dòng`, `Chỉ ${fmtPct(totals.allCheck.removedPct, 2)} — đúng 4.000 dòng trùng ID 100%`, 'border-slate-200 bg-white'],
            ['Tổng lượt chuẩn hóa / sửa', `${fmtInt(totals.fixed)} lượt`, 'Sửa định dạng, đơn vị, cước âm & gắn cờ kiểm toán đầy đủ', 'border-amber-200 bg-amber-50/40'],
            ['Kiểm tra đối soát 6 bảng', totals.allMatched ? '100% PASS' : 'CẦN KIỂM TRA', 'Gốc = Sạch + Loại bỏ khớp tuyệt đối (test_step3: 14/14 PASS)', 'border-emerald-200 bg-white'],
          ].map(([lbl, val, sub, cls]) =>
            h(
              'div',
              { key: lbl, className: `rounded-2xl p-4 border shadow-xs ${cls}` },
              h('div', { className: 'text-[11px] font-bold uppercase tracking-wide text-slate-500' }, lbl),
              h('div', { className: 'text-2xl font-extrabold text-[#0F172A] tabular-nums mt-1 whitespace-nowrap' }, val),
              h('p', { className: 'text-[11.5px] text-slate-600 mt-1 leading-snug' }, sub)
            )
          )
        ),

        // Table 1: Row Reconciliation (Single Source of Truth via metrics.js)
        h(
          'div',
          { className: 'bg-white rounded-2xl p-5 border border-slate-200/90 shadow-xs' },
          h(
            'div',
            { className: 'flex flex-wrap items-center justify-between gap-2 mb-3' },
            h('h3', { className: 'text-sm font-extrabold text-[#0F172A]' }, 'Bảng Đối soát dòng Trước – Sau & Quy tắc xử lý (Single Source of Truth — metrics.js)'),
            h('span', { className: 'px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold whitespace-nowrap' }, 'Gốc = Sạch + Loại bỏ (Khớp 6/6 bảng)')
          ),
          h(
            'div',
            { className: 'overflow-x-auto' },
            h(
              'table',
              { className: 'w-full min-w-[820px] font-sans text-sm text-left border-collapse' },
              h(
                'thead',
                { className: 'bg-[#0F172A] text-white' },
                h(
                  'tr',
                  null,
                  h('th', { className: 'py-2.5 px-3 text-xs font-semibold whitespace-nowrap' }, 'Bảng dữ liệu'),
                  h('th', { className: 'py-2.5 px-3 text-xs font-semibold text-right whitespace-nowrap' }, 'Số dòng gốc'),
                  h('th', { className: 'py-2.5 px-3 text-xs font-semibold text-right whitespace-nowrap' }, 'Số dòng loại bỏ'),
                  h('th', { className: 'py-2.5 px-3 text-xs font-semibold text-right whitespace-nowrap' }, 'Số lượt sửa / chuẩn hóa'),
                  h('th', { className: 'py-2.5 px-3 text-xs font-semibold text-right whitespace-nowrap' }, 'Số dòng sạch'),
                  h('th', { className: 'py-2.5 px-3 text-xs font-semibold text-center whitespace-nowrap' }, 'Kiểm tra khớp (Gốc = Sạch + Loại)')
                )
              ),
              h(
                'tbody',
                { className: 'divide-y divide-slate-100' },
                totals.rows.map((r) =>
                  h(
                    'tr',
                    { key: r.tbl, className: 'hover:bg-slate-50' },
                    h('td', { className: 'py-2.5 px-3 font-sans text-sm font-medium text-slate-800 whitespace-nowrap' }, `${r.tbl}.csv`),
                    h('td', { className: 'py-2.5 px-3 text-right text-sm font-normal text-slate-700 tabular-nums whitespace-nowrap' }, fmtInt(r.raw)),
                    h('td', { className: `py-2.5 px-3 text-right text-sm font-medium tabular-nums whitespace-nowrap ${r.removed > 0 ? 'text-red-600' : 'text-slate-400'}` }, fmtInt(r.removed)),
                    h('td', { className: 'py-2.5 px-3 text-right text-sm font-medium tabular-nums whitespace-nowrap text-amber-700' }, fmtInt(r.fixed)),
                    h('td', { className: 'py-2.5 px-3 text-right text-sm font-semibold tabular-nums whitespace-nowrap text-slate-800' }, fmtInt(r.clean)),
                    h(
                      'td',
                      { className: 'py-2.5 px-3 text-center whitespace-nowrap' },
                      h('span', { className: 'inline-block px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-medium whitespace-nowrap' }, r.isMatch ? 'Khớp 100% ✓' : `Lệch ${r.diff}`)
                    )
                  )
                ),
                h(
                  'tr',
                  { className: 'bg-amber-50/70 font-semibold' },
                  h('td', { className: 'py-2.5 px-3 text-sm font-semibold text-slate-900 whitespace-nowrap' }, 'Tổng cộng (6 bảng)'),
                  h('td', { className: 'py-2.5 px-3 text-right text-sm font-semibold tabular-nums whitespace-nowrap text-slate-900' }, fmtInt(totals.allCheck.raw)),
                  h('td', { className: 'py-2.5 px-3 text-right text-sm font-semibold tabular-nums whitespace-nowrap text-red-600' }, fmtInt(totals.allCheck.removed)),
                  h('td', { className: 'py-2.5 px-3 text-right text-sm font-semibold tabular-nums whitespace-nowrap text-amber-800' }, fmtInt(totals.fixed)),
                  h('td', { className: 'py-2.5 px-3 text-right text-sm font-semibold tabular-nums whitespace-nowrap text-slate-900' }, fmtInt(totals.allCheck.clean)),
                  h('td', { className: 'py-2.5 px-3 text-center whitespace-nowrap' }, h('span', { className: 'inline-block px-2.5 py-0.5 rounded-full bg-[#0F172A] text-[#FFC400] text-xs font-semibold whitespace-nowrap' }, `Giữ lại ${fmtPct(totals.retentionPct, 2)} ✓`))
                )
              )
            )
          )
        ),

        // Table 2: Visual Before -> After Comparison (9 Real Rows)
        h(
          'div',
          { className: 'bg-white rounded-2xl p-5 border border-slate-200/90 shadow-xs' },
          h('h3', { className: 'text-sm font-extrabold text-[#0F172A] mb-3' }, 'So sánh trực quan Trước → Sau làm sạch (9 bản ghi thực tế tiêu biểu)'),
          h(
            'div',
            { className: 'overflow-x-auto' },
            h(
              'table',
              { className: 'w-full min-w-[920px] font-sans text-sm text-left border-collapse' },
              h(
                'thead',
                { className: 'bg-slate-100 text-slate-700 border-b border-slate-200' },
                h(
                  'tr',
                  null,
                  h('th', { className: 'py-2.5 px-3 text-xs font-semibold whitespace-nowrap' }, 'Bản ghi (Bảng)'),
                  h('th', { className: 'py-2.5 px-3 text-xs font-semibold whitespace-nowrap' }, 'Trường dữ liệu'),
                  h('th', { className: 'py-2.5 px-3 text-xs font-semibold whitespace-nowrap' }, 'Giá trị gốc (Lỗi)'),
                  h('th', { className: 'py-2.5 px-3 text-xs font-semibold whitespace-nowrap' }, 'Giá trị sau làm sạch'),
                  h('th', { className: 'py-2.5 px-3 text-xs font-semibold' }, 'Quy tắc đã áp dụng')
                )
              ),
              h(
                'tbody',
                { className: 'divide-y divide-slate-100' },
                beforeAfter.map((item, idx) =>
                  h(
                    'tr',
                    { key: idx, className: 'hover:bg-slate-50/70' },
                    h('td', { className: 'py-2.5 px-3 font-sans text-sm font-medium text-slate-800 whitespace-nowrap' }, item.record),
                    h('td', { className: 'py-2.5 px-3 font-sans text-sm font-normal text-slate-600 whitespace-nowrap' }, item.field),
                    h('td', { className: 'py-2.5 px-3 whitespace-nowrap' }, h('span', { className: 'inline-block px-2.5 py-1 rounded-lg bg-red-50 text-red-600 border border-red-200 text-xs font-medium tabular-nums whitespace-nowrap' }, item.before)),
                    h('td', { className: 'py-2.5 px-3 whitespace-nowrap' }, h('span', { className: 'inline-block px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-medium tabular-nums whitespace-nowrap' }, item.after)),
                    h('td', { className: 'py-2.5 px-3 text-sm font-normal text-slate-600 leading-relaxed' }, item.rule)
                  )
                )
              )
            )
          )
        ),

        // Chart + Table: 5-Dimension Quality Comparison (Full-width Chart)
        h(
          'div',
          { className: 'space-y-5' },
          h(
            'div',
            { className: 'bg-white rounded-2xl p-5 border border-slate-200/90 shadow-xs' },
            h('h3', { className: 'text-sm font-semibold text-[#0F172A] mb-2' }, 'Biểu đồ cải thiện Điểm Chất lượng 5 chiều (Trước vs. Sau)'),
            h(EChartBox, { option: dqCompareOption, height: 390, title: 'Cải thiện Điểm Chất lượng Dữ liệu 5 chiều (Trước vs. Sau)' })
          ),
          h(
            'div',
            { className: 'bg-white rounded-2xl p-5 border border-slate-200/90 shadow-xs' },
            h('h3', { className: 'text-sm font-extrabold text-[#0F172A] mb-3' }, 'Bảng đối chiếu 5 chiều Chất lượng dữ liệu'),
            h(
              'div',
              { className: 'overflow-x-auto' },
              h(
                'table',
                { className: 'w-full min-w-[460px] font-sans text-sm text-left border-collapse' },
                h('thead', { className: 'bg-slate-50 text-slate-600 border-b border-slate-200' }, h('tr', null, h('th', { className: 'py-2 px-2.5 text-xs font-semibold whitespace-nowrap' }, 'Chiều chất lượng'), h('th', { className: 'py-2 px-2.5 text-xs font-semibold text-right whitespace-nowrap' }, 'Trước'), h('th', { className: 'py-2 px-2.5 text-xs font-semibold text-right whitespace-nowrap' }, 'Sau'), h('th', { className: 'py-2 px-2.5 text-xs font-semibold text-right whitespace-nowrap' }, 'Cải thiện'))),
                h(
                  'tbody',
                  { className: 'divide-y divide-slate-100' },
                  dqDims.map((x) => {
                    const gain = calcPointDiff(x.after, x.before, 1);
                    return h(
                      'tr',
                      { key: x.dim, className: 'hover:bg-slate-50' },
                      h('td', { className: 'py-2.5 px-2.5' }, h('div', { className: 'text-sm font-medium text-slate-800 whitespace-nowrap' }, x.dim), h('div', { className: 'text-xs font-normal text-slate-500 mt-0.5 leading-relaxed' }, x.after_note)),
                      h('td', { className: 'py-2.5 px-2.5 text-right text-sm font-medium text-red-600 tabular-nums whitespace-nowrap' }, fmtPct(x.before, 1)),
                      h('td', { className: 'py-2.5 px-2.5 text-right text-sm font-semibold text-emerald-700 tabular-nums whitespace-nowrap' }, fmtPct(x.after, 1)),
                      h('td', { className: 'py-2.5 px-2.5 text-right text-sm font-medium text-emerald-700 tabular-nums whitespace-nowrap' }, fmtPointDiff(gain, 1))
                    );
                  })
                )
              )
            )
          )
        ),

        // 3 Clean Output .parquet Tables + Interactive 5-Row Preview Switcher
        h(
          'div',
          { className: 'bg-white rounded-2xl p-5 border border-slate-200/90 shadow-xs space-y-4' },
          h(
            'div',
            { className: 'flex flex-wrap items-center justify-between gap-2' },
            h('h3', { className: 'text-sm font-extrabold text-[#0F172A]' }, '3 Bảng dữ liệu sạch đầu ra (.parquet) sẵn sàng cho Hạng mục D & E'),
            h('span', { className: 'text-xs text-slate-500 font-semibold' }, 'Nhấp từng thẻ để xem trước 5 dòng mẫu sạch thực tế')
          ),
          h(
            'div',
            { className: 'grid grid-cols-1 md:grid-cols-3 gap-4' },
            Object.entries(previews).map(([fname, meta]) => {
              const sel = previewTable === fname;
              return h(
                'button',
                {
                  key: fname,
                  type: 'button',
                  onClick: () => setPreviewTable(fname),
                  className: `text-left rounded-2xl p-4 border transition-all space-y-2 ${
                    sel ? 'bg-amber-50/70 border-[#0F172A] ring-2 ring-[#FFC400] shadow-sm' : 'bg-slate-50 hover:bg-white border-slate-200'
                  }`,
                },
                h(
                  'div',
                  { className: 'flex items-center justify-between gap-2' },
                  h('span', { className: 'font-sans text-sm font-semibold text-slate-800 break-all' }, fname),
                  h('span', { className: 'px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold whitespace-nowrap shrink-0' }, `${fmtDec(meta.size_mb, 2)} MB`)
                ),
                h('div', { className: 'text-lg font-extrabold text-[#0F172A] tabular-nums whitespace-nowrap' }, `${fmtInt(meta.rows)} dòng × ${meta.cols} cột`),
                h('p', { className: 'text-[11px] text-slate-600 leading-snug' }, meta.purpose),
                h('div', { className: `text-[11px] font-extrabold ${sel ? 'text-[#0F172A]' : 'text-amber-800'}` }, sel ? '● Đang xem trước 5 dòng mẫu bên dưới' : 'Xem trước 5 dòng mẫu sạch →')
              );
            })
          ),
          activePreview &&
            h(
              'div',
              { className: 'rounded-xl border border-slate-200 overflow-hidden' },
              h(
                'div',
                { className: 'px-4 py-2.5 bg-[#0F172A] text-white flex flex-wrap items-center justify-between gap-2 text-xs' },
                h('span', { className: 'font-sans font-semibold text-[#FFC400]' }, `Mẫu 5 dòng sạch: /data/processed/${previewTable}`),
                h('span', { className: 'text-slate-300 text-[11px]' }, '0 lỗi khóa ngoại · 0 giá trị âm · Định dạng chuẩn ISO-8601')
              ),
              h(
                'div',
                { className: 'overflow-x-auto' },
                h(
                  'table',
                  { className: 'w-full min-w-[780px] font-sans text-sm text-left border-collapse bg-white' },
                  h(
                    'thead',
                    { className: 'bg-slate-50 text-slate-600 border-b border-slate-200' },
                    h('tr', null, activePreview.columns.map(([k, lbl]) => h('th', { key: k, className: 'py-2.5 px-3 text-xs font-semibold whitespace-nowrap' }, lbl)))
                  ),
                  h(
                    'tbody',
                    { className: 'divide-y divide-slate-100' },
                    activePreview.sample.map((row, rIdx) =>
                      h(
                        'tr',
                        { key: rIdx, className: 'hover:bg-emerald-50/30' },
                        activePreview.columns.map(([k], cIdx) => {
                          const v = row[k];
                          let txt = v === null || v === undefined ? '—' : String(v);
                          if (k === 'est_fare' || k === 'geph_w1_2' || k === 'incentive_w1_2') {
                            txt = v === null ? '—' : `${fmtInt(v)} đ`;
                          } else if (k === 'surge_multiplier') {
                            txt = `${fmtDec(v, 1)}×`;
                          } else if (k === 'is_rain' || k === 'is_event') {
                            txt = v === 1 ? 'Có' : 'Không';
                          } else if (k === 'is_churned') {
                            txt = v === null ? 'Còn mới' : v === 1 ? 'Đã rời bỏ' : 'Còn chạy';
                          }
                          return h('td', { key: k, className: `py-2.5 px-3 text-sm whitespace-nowrap tabular-nums ${cIdx === 0 ? 'font-medium text-slate-800' : 'font-normal text-slate-700'}` }, txt);
                        })
                      )
                    )
                  )
                )
              )
            )
        ),

        // Bottom Back CTA to Step 1
        h(
          'div',
          { className: 'flex justify-start no-print' },
          h(
            'button',
            {
              type: 'button',
              onClick: () => switchStep(1),
              className: 'px-5 py-3 rounded-2xl bg-white hover:bg-slate-50 text-[#0F172A] border border-slate-300 text-xs sm:text-sm font-extrabold shadow-xs transition-all',
            },
            '← Quay lại Quá trình 1 (Dữ liệu gốc Trước làm sạch)'
          )
        )
      )
  );
}

// ============================================================================
// HẠNG MỤC D (BG4): 3 PHẦN — DỰ BÁO CẦU & CẢNH BÁO WAPE | KHÁCH HỦY & SHAP/PDP | QUY ĐỔI TÀI XẾ 7 NGÀY
// ============================================================================
export function SectionD({ catalog }) {
  const [scopeKey, setScopeKey] = useState('ALL');
  const [errTab, setErrTab] = useState('zone_type'); // 'zone_type' | 'rain' | 'event'
  const [ctMode, setCtMode] = useState('2y'); // '2y' | 'q4'

  const modelsRaw = catalog.bg4_forecast_models || [];
  const caPerf = catalog.bg4_cancel_perf || {};
  const shapTop5 = catalog.bg4_shap_top5 || [];
  const d4 = catalog.bg4_detail || {};
  const scopes = d4.scopes || [];
  const scopeSeries = d4.scope_series || {};
  const activeScope = scopeSeries[scopeKey] || scopeSeries.ALL || {
    label: 'Toàn TP.HCM (30 khu vực)',
    wape_base1: 28.69,
    wape_lgbm: 20.67,
    q4_actual_20pct: 276563,
    labels: [],
    actual_100: [],
    base1_100: [],
    lgbm_100: [],
  };

  // Dynamic WAPE acceptance check via metrics.js (Single Source of Truth)
  const scopeImpPct = calcWapeImprovement(activeScope.wape_lgbm, activeScope.wape_base1);
  const scopeCheck = checkWapeAcceptance(activeScope.wape_lgbm, scopeImpPct, 25, 10);

  // 4-model Before vs After comparison table
  const base1Model = modelsRaw.find((m) => m.pred_col === 'pred_base1_lag7d');
  const base1Wape = base1Model ? Number(base1Model.wape_pct) : 28.689;
  const fourModels = useMemo(() => {
    const picked = [
      { stage: 'Trước (Baseline 1)', pred_col: 'pred_base1_lag7d', label: 'Cùng khung tuần trước' },
      { stage: 'Trước (Baseline 2)', pred_col: 'pred_base2_roll4w', label: 'Trung bình 4 tuần cùng khung' },
      { stage: 'Sau (Mô hình 1)', pred_col: 'pred_histgb', label: 'HistGradientBoosting (Poisson)' },
      { stage: 'Sau (Mô hình 2 · Tốt nhất)', pred_col: 'pred_lgbm', label: 'LightGBM (Hồi quy L1)' },
    ];
    return picked.map((p) => {
      const found = modelsRaw.find((m) => m.pred_col === p.pred_col) || { wape_pct: 0, mae: 0 };
      const imp = calcWapeImprovement(found.wape_pct, base1Wape);
      const chk = checkWapeAcceptance(found.wape_pct, imp, 25, 10);
      return { ...p, wape_pct: found.wape_pct, mae: found.mae, imp, chk };
    });
  }, [modelsRaw, base1Wape]);

  // 7-day 3-hour Before vs After ECharts Line Chart
  const forecastLineOpt = useMemo(() => {
    return {
      tooltip: { trigger: 'axis' },
      legend: {
        top: 6,
        left: 'center',
        itemGap: 18,
        textStyle: { fontSize: 11, fontWeight: 600, color: '#0F172A' },
      },
      grid: { top: 54, left: 72, right: 24, bottom: 64 },
      xAxis: {
        type: 'category',
        data: activeScope.labels || [],
        axisLabel: { fontSize: 12, color: '#334155', interval: 3, rotate: -30 },
      },
      yAxis: {
        type: 'value',
        name: 'Yêu cầu (100% ×5)',
        nameLocation: 'middle',
        nameGap: 54,
        axisLabel: { fontSize: 12, color: '#334155' },
      },
      series: [
        {
          name: 'Cầu thực tế Q4/2025',
          type: 'line',
          smooth: 0.2,
          symbol: 'none',
          lineStyle: { width: 2.8, color: '#0F172A' },
          data: activeScope.actual_100 || [],
        },
        {
          name: 'Dự báo Baseline (Trước — Tuần trước)',
          type: 'line',
          smooth: 0.2,
          symbol: 'none',
          lineStyle: { width: 2.2, type: 'dashed', color: '#94A3B8' },
          data: activeScope.base1_100 || [],
        },
        {
          name: 'Dự báo LightGBM (Sau — Học máy)',
          type: 'line',
          smooth: 0.2,
          symbol: 'none',
          lineStyle: { width: 2.8, color: '#F59E0B' },
          data: activeScope.lgbm_100 || [],
        },
      ],
    };
  }, [activeScope]);

  // Error breakdown rows by selected tab
  const errorRows = useMemo(() => {
    if (errTab === 'rain') return d4.error_by_rain || [];
    if (errTab === 'event') return d4.error_by_event || [];
    return d4.error_by_zone_type || [];
  }, [errTab, d4]);

  // Cancellation ROC-AUC check
  const aucVal = Number(caPerf.lightgbm_classifier?.test_auc_roc || 0.6388);
  const aucPassed = aucVal >= 0.7;

  // Interactive PDP ETA & PDP Surge ECharts
  const pdpEtaOpt = useMemo(() => {
    const pts = d4.pdp_eta || [];
    return {
      tooltip: {
        trigger: 'axis',
        valueFormatter: (v) => `${fmtDec(v, 2)}%`,
      },
      grid: { top: 44, left: 56, right: 20, bottom: 44 },
      xAxis: {
        type: 'category',
        name: 'Thời gian chờ dự kiến (phút)',
        nameLocation: 'middle',
        nameGap: 26,
        data: pts.map((p) => `${fmtDec(p.value, 1)}p`),
        axisLabel: { fontSize: 10.5 },
      },
      yAxis: {
        type: 'value',
        name: 'Xác suất hủy (%)',
        nameLocation: 'middle',
        nameGap: 40,
        axisLabel: { formatter: '{value}%', fontSize: 10.5 },
      },
      series: [
        {
          name: 'Xác suất khách hủy (PDP)',
          type: 'line',
          smooth: false,
          symbolSize: 6,
          lineStyle: { width: 2.8, color: '#0F172A' },
          itemStyle: { color: '#0F172A' },
          areaStyle: { color: 'rgba(15, 23, 42, 0.08)' },
          markLine: {
            silent: true,
            symbol: 'none',
            lineStyle: { type: 'dashed', color: '#DC2626', width: 2 },
            label: { formatter: 'Ngưỡng gãy > 8,0p (+9,9 đ%)', color: '#DC2626', fontWeight: 600, fontSize: 10.5, position: 'insideEndTop' },
            data: [{ xAxis: '8,0p' }],
          },
          data: pts.map((p) => p.mean_cancel_prob_pct),
        },
      ],
    };
  }, [d4]);

  const pdpSurgeOpt = useMemo(() => {
    const pts = d4.pdp_surge || [];
    return {
      tooltip: {
        trigger: 'axis',
        valueFormatter: (v) => `${fmtDec(v, 2)}%`,
      },
      grid: { top: 44, left: 56, right: 20, bottom: 44 },
      xAxis: {
        type: 'category',
        name: 'Hệ số giá động (Surge)',
        nameLocation: 'middle',
        nameGap: 26,
        data: pts.map((p) => `${fmtDec(p.value, 1)}×`),
        axisLabel: { fontSize: 10.5 },
      },
      yAxis: {
        type: 'value',
        name: 'Xác suất hủy (%)',
        nameLocation: 'middle',
        nameGap: 40,
        axisLabel: { formatter: '{value}%', fontSize: 10.5 },
      },
      series: [
        {
          name: 'Xác suất khách hủy (PDP)',
          type: 'line',
          smooth: false,
          symbolSize: 6,
          lineStyle: { width: 2.8, color: '#D97706' },
          itemStyle: { color: '#D97706' },
          areaStyle: { color: 'rgba(245, 158, 11, 0.12)' },
          markLine: {
            silent: true,
            symbol: 'none',
            lineStyle: { type: 'dashed', color: '#DC2626', width: 2 },
            label: { formatter: 'Ngưỡng gãy > 1,5× (+7,8 đ%)', color: '#DC2626', fontWeight: 600, fontSize: 10.5, position: 'insideEndTop' },
            data: [{ xAxis: '1,5×' }],
          },
          data: pts.map((p) => p.mean_cancel_prob_pct),
        },
      ],
    };
  }, [d4]);

  // Independent Cross-tab ETA x Surge matrix
  const ctMatrix = useMemo(() => {
    const raw = d4.crosstab_eta_surge || [];
    const etaBins = ['< 3 phút', '3–5 phút', '5–7 phút', '7–9 phút', '9–12 phút', '≥ 12 phút'];
    const surgeBins = ['1.0x (Thường)', '1.1–1.2x', '1.3–1.4x', '1.5–1.7x', '≥ 1.8x'];
    const lookup = {};
    for (const r of raw) {
      lookup[`${r.eta_bin}|${r.surge_bin}`] = r;
    }
    return { etaBins, surgeBins, lookup };
  }, [d4]);

  const planSummary = d4.dispatch_7d_summary || {};
  const top15Slots = planSummary.top15_priority_slots || [];
  const bucketText = { B0: '00h–03h', B1: '03h–06h', B2: '06h–09h', B3: '09h–12h', B4: '12h–15h', B5: '15h–18h', B6: '18h–21h', B7: '21h–24h' };

  return h(
    'div',
    { className: 'space-y-6' },
    h(SectionHeader, {
      code: 'Hạng mục D · BG4',
      title: 'Mô hình Dự báo Cầu (Q2, Q8), Xác suất Khách hủy (Q4) & Quy đổi Tài xế 7 Ngày',
      desc: 'Đánh giá độc lập 1 lần duy nhất trên tập khóa Quý 4/2025 (22.080 ô dự báo · 266.237 chuyến ghép nối · 0% rò rỉ dữ liệu).',
      docFile: 'BG4_Mo_hinh_Du_bao_va_Huy_chuyen.md',
    }),

    // =========================================================================
    // PHẦN 1: SO SÁNH TRƯỚC VS. SAU DỰ BÁO & HỆ THỐNG CẢNH BÁO WAPE NỔI BẬT
    // =========================================================================
    h(
      'div',
      { className: 'space-y-4' },
      // Prominent Dynamic WAPE Threshold Banner
      h(
        'div',
        {
          className: scopeCheck.passed
            ? 'rounded-2xl p-4 sm:p-5 bg-emerald-50 border-l-4 border-emerald-500 border border-emerald-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4'
            : 'rounded-2xl p-4 sm:p-5 bg-red-50 border-l-4 border-red-600 border border-red-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4',
        },
        h(
          'div',
          { className: 'flex items-start gap-3.5' },
          h(
            'div',
            {
              className: scopeCheck.passed
                ? 'w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs'
                : 'w-10 h-10 rounded-xl bg-red-600 text-white flex items-center justify-center shrink-0 shadow-xs animate-pulse',
            },
            scopeCheck.passed ? h(Icon, { name: 'check', className: 'w-5 h-5' }) : h('span', { className: 'text-lg font-bold' }, '!')
          ),
          h(
            'div',
            null,
            h(
              'div',
              { className: `text-sm sm:text-base font-bold ${scopeCheck.passed ? 'text-emerald-900' : 'text-red-800'}` },
              scopeCheck.passed
                ? `ĐẠT NGƯỠNG NGHIỆM THU (WAPE ≤ 25% & Vượt Baseline ≥ 10%) — ${activeScope.label}`
                : `CẢNH BÁO: WAPE vượt ngưỡng 25% tại ${activeScope.label} — Cần điều chỉnh tham số hoặc bổ sung lực lượng dự phòng!`
            ),
            h(
              'p',
              { className: `text-xs sm:text-sm mt-1 leading-relaxed ${scopeCheck.passed ? 'text-emerald-800' : 'text-red-700'}` },
              `LightGBM trên Quý 4/2025 đạt WAPE `,
              h('strong', { className: 'tabular-nums' }, fmtPct(activeScope.wape_lgbm, 2)),
              ` (Baseline tuần trước: `,
              h('strong', { className: 'tabular-nums' }, fmtPct(activeScope.wape_base1, 2)),
              ` → cải thiện tương đối `,
              h('strong', { className: 'tabular-nums' }, `+${fmtDec(scopeImpPct, 2)}%`),
              `). Chọn bộ lọc khu vực bên dưới để kiểm tra cảnh báo động theo từng vùng.`
            )
          )
        ),
        h(
          'div',
          { className: 'flex items-center gap-2 shrink-0' },
          h(
            'select',
            {
              value: scopeKey,
              onChange: (e) => setScopeKey(e.target.value),
              className: 'px-3 py-2 rounded-xl bg-white border border-slate-300 text-xs sm:text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#FFC400]',
            },
            scopes.map((sc) => h('option', { key: sc.id, value: sc.id }, sc.label))
          )
        )
      ),

      // 4-Model Direct Comparison Table (Trước vs. Sau)
      h(
        'div',
        { className: 'bg-white rounded-2xl p-5 border border-slate-200/90 shadow-xs' },
        h(
          'div',
          { className: 'flex flex-wrap items-center justify-between gap-2 mb-3' },
          h('h3', { className: 'text-sm font-bold text-[#0F172A]' }, '1.1. Bảng So sánh Trực diện 4 Mô hình (Trước vs. Sau · Tập khóa Quý 4/2025)'),
          h('span', { className: 'text-xs text-slate-500' }, 'Kiểm định trượt Rolling Origin 2024–Q3/2025 · Kiểm tra 1 lần trên Q4/2025 (22.080 ô)')
        ),
        h(
          'div',
          { className: 'overflow-x-auto' },
          h(
            'table',
            { className: 'w-full min-w-[760px] font-sans text-sm text-left border-collapse' },
            h(
              'thead',
              { className: 'bg-[#0F172A] text-white' },
              h(
                'tr',
                null,
                h('th', { className: 'py-2.5 px-3 text-xs font-semibold whitespace-nowrap' }, 'Giai đoạn'),
                h('th', { className: 'py-2.5 px-3 text-xs font-semibold whitespace-nowrap' }, 'Mô hình'),
                h('th', { className: 'py-2.5 px-3 text-xs font-semibold text-right whitespace-nowrap' }, 'WAPE Q4/2025 (%)'),
                h('th', { className: 'py-2.5 px-3 text-xs font-semibold text-right whitespace-nowrap' }, 'Cải thiện vs. Tuần trước (%)'),
                h('th', { className: 'py-2.5 px-3 text-xs font-semibold text-center whitespace-nowrap' }, 'Trạng thái ngưỡng')
              )
            ),
            h(
              'tbody',
              { className: 'divide-y divide-slate-100' },
              fourModels.map((m, idx) => {
                const isBest = idx === fourModels.length - 1;
                return h(
                  'tr',
                  { key: m.pred_col, className: isBest ? 'bg-amber-50/70' : !m.chk.wapeOk ? 'bg-red-50/40' : 'hover:bg-slate-50' },
                  h('td', { className: 'py-2.5 px-3 text-sm font-medium text-slate-800 whitespace-nowrap' }, m.stage),
                  h('td', { className: 'py-2.5 px-3 text-sm font-normal text-slate-800 whitespace-nowrap' }, m.label),
                  h('td', { className: `py-2.5 px-3 text-right text-sm font-semibold tabular-nums whitespace-nowrap ${m.chk.wapeOk ? 'text-slate-800' : 'text-red-600'}` }, fmtPct(m.wape_pct, 2)),
                  h('td', { className: `py-2.5 px-3 text-right text-sm font-medium tabular-nums whitespace-nowrap ${m.imp >= 10 ? 'text-emerald-700' : 'text-slate-500'}` }, m.imp === 0 ? '0,00% (Gốc)' : `+${fmtDec(m.imp, 2)}%`),
                  h(
                    'td',
                    { className: 'py-2.5 px-3 text-center whitespace-nowrap' },
                    m.chk.passed
                      ? h('span', { className: 'inline-block px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-medium whitespace-nowrap' }, 'Đạt chuẩn ✓')
                      : h('span', { className: 'inline-block px-2.5 py-0.5 rounded-full bg-red-50 text-red-600 border border-red-200 text-xs font-medium whitespace-nowrap' }, 'Cảnh báo > 25%')
                  )
                );
              })
            )
          )
        )
      ),

      // Interactive 7-day Forecast Chart (Actual vs Baseline vs ML)
      h(
        'div',
        { className: 'bg-white rounded-2xl p-5 border border-slate-200/90 shadow-xs space-y-3' },
        h(
          'div',
          { className: 'flex flex-wrap items-center justify-between gap-2' },
          h(
            'div',
            null,
            h('h3', { className: 'text-sm font-bold text-[#0F172A]' }, `1.2. Đối chiếu Trước vs. Sau theo khung 3 giờ (01/10 – 07/10/2025) — ${activeScope.label}`),
            h('p', { className: 'text-xs text-slate-500 mt-0.5' }, 'Nét đứt xám: Baseline 1 (Trước) · Nét liền Vàng Be: LightGBM (Sau) · Nét liền Navy: Cầu thực tế 100% (×5).')
          ),
          h(
            'div',
            { className: 'flex items-center gap-2 text-xs tabular-nums' },
            h('span', { className: 'px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-medium whitespace-nowrap' }, `Baseline 1: ${fmtPct(activeScope.wape_base1, 2)}`),
            h('span', { className: `px-2.5 py-1 rounded-lg font-semibold whitespace-nowrap ${scopeCheck.wapeOk ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-red-50 text-red-600 border border-red-200'}` }, `LightGBM: ${fmtPct(activeScope.wape_lgbm, 2)}`)
          )
        ),
        h(EChartBox, { option: forecastLineOpt, height: 420, title: `Đối chiếu Cầu Thực tế vs. Baseline (Trước) vs. LightGBM (Sau) — ${activeScope.label}` })
      ),

      // Error Breakdown Table with WAPE > 25% Red Alert Highlighting
      h(
        'div',
        { className: 'bg-white rounded-2xl p-5 border border-slate-200/90 shadow-xs space-y-3.5' },
        h(
          'div',
          { className: 'flex flex-wrap items-center justify-between gap-2' },
          h(
            'div',
            null,
            h('h3', { className: 'text-sm font-bold text-[#0F172A]' }, '1.3. Phân tích Sai số WAPE theo Nhóm & Cảnh báo vùng sai lệch > 25%'),
            h('p', { className: 'text-xs text-slate-500 mt-0.5' }, 'Tự động đánh dấu đỏ mọi phân khúc vượt ngưỡng WAPE 25% để ưu tiên bổ sung lực lượng dự phòng.')
          ),
          h(
            'div',
            { className: 'inline-flex rounded-xl bg-slate-100 p-1 text-xs font-semibold gap-1' },
            [
              ['zone_type', 'Loại khu vực'],
              ['rain', 'Mưa vs. Khô'],
              ['event', 'Sự kiện vs. Ngày thường'],
            ].map(([k, lbl]) =>
              h(
                'button',
                {
                  key: k,
                  type: 'button',
                  onClick: () => setErrTab(k),
                  className: `px-3 py-1.5 rounded-lg whitespace-nowrap transition-all ${errTab === k ? 'bg-[#0F172A] text-[#FFC400]' : 'text-slate-600 hover:text-[#0F172A]'}`,
                },
                lbl
              )
            )
          )
        ),
        h(
          'div',
          { className: 'overflow-x-auto' },
          h(
            'table',
            { className: 'w-full min-w-[760px] font-sans text-sm text-left border-collapse' },
            h(
              'thead',
              { className: 'bg-slate-100 text-slate-700 border-b border-slate-200' },
              h(
                'tr',
                null,
                h('th', { className: 'py-2.5 px-3 text-xs font-semibold whitespace-nowrap' }, 'Nhóm phân tích'),
                h('th', { className: 'py-2.5 px-3 text-xs font-semibold text-right whitespace-nowrap' }, 'Số ô Q4'),
                h('th', { className: 'py-2.5 px-3 text-xs font-semibold text-right whitespace-nowrap' }, 'Cầu thực tế (20%)'),
                h('th', { className: 'py-2.5 px-3 text-xs font-semibold text-right whitespace-nowrap' }, 'WAPE Tuần trước'),
                h('th', { className: 'py-2.5 px-3 text-xs font-semibold text-right whitespace-nowrap' }, 'WAPE LightGBM'),
                h('th', { className: 'py-2.5 px-3 text-xs font-semibold text-right whitespace-nowrap' }, 'Cải thiện (%)'),
                h('th', { className: 'py-2.5 px-3 text-xs font-semibold text-center whitespace-nowrap' }, 'Cảnh báo ngưỡng')
              )
            ),
            h(
              'tbody',
              { className: 'divide-y divide-slate-100' },
              errorRows.map((row) => {
                const imp = calcWapeImprovement(row.wape_lgbm, row.wape_base1);
                const over = Number(row.wape_lgbm) > 25;
                return h(
                  'tr',
                  { key: row.group, className: over ? 'bg-red-50' : 'hover:bg-slate-50' },
                  h('td', { className: 'py-2.5 px-3 text-sm font-medium text-slate-800 whitespace-nowrap' }, row.group),
                  h('td', { className: 'py-2.5 px-3 text-right text-sm font-normal text-slate-600 tabular-nums whitespace-nowrap' }, fmtInt(row.n_cells)),
                  h('td', { className: 'py-2.5 px-3 text-right text-sm font-normal text-slate-700 tabular-nums whitespace-nowrap' }, fmtInt(row.total_actual_req)),
                  h('td', { className: 'py-2.5 px-3 text-right text-sm font-normal text-slate-600 tabular-nums whitespace-nowrap' }, fmtPct(row.wape_base1, 2)),
                  h('td', { className: `py-2.5 px-3 text-right text-sm font-semibold tabular-nums whitespace-nowrap ${over ? 'text-red-600' : 'text-slate-800'}` }, fmtPct(row.wape_lgbm, 2)),
                  h('td', { className: 'py-2.5 px-3 text-right text-sm font-medium text-emerald-700 tabular-nums whitespace-nowrap' }, `+${fmtDec(imp, 2)}%`),
                  h(
                    'td',
                    { className: 'py-2.5 px-3 text-center whitespace-nowrap' },
                    over
                      ? h('span', { className: 'inline-block px-2.5 py-0.5 rounded-full bg-red-600 text-white text-xs font-semibold whitespace-nowrap' }, 'Cảnh báo > 25%')
                      : h('span', { className: 'inline-block px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-medium whitespace-nowrap' }, 'Đạt ≤ 25% ✓')
                  )
                );
              })
            )
          )
        ),
        h(
          'div',
          { className: 'rounded-xl p-3.5 bg-red-50/70 border border-red-200 text-xs sm:text-sm text-red-900 leading-relaxed' },
          h('strong', null, 'Nơi mô hình sai nhiều nhất: '),
          'Nhóm ',
          h('strong', null, 'Ven ngoại thành (WAPE 40,18%)'),
          ' và khung đêm khuya ',
          h('strong', null, 'B0–B1 (52,4%–55,1%)'),
          ' do số yêu cầu nền mỗi ô nhỏ (chỉ 1–3 chuyến/ô, lệch 1 chuyến đã tạo sai số > 30%), cùng ',
          h('strong', null, 'Khung tan sự kiện (WAPE 30,28%)'),
          ' do dòng khách tan đột biến theo giờ kết thúc thực tế → cần bổ sung dự phòng thủ công (Human-in-the-loop BG8).'
        )
      )
    ),

    // =========================================================================
    // PHẦN 2: MÔ HÌNH XÁC SUẤT KHÁCH HỦY & KIỂM CHỨNG ĐỘC LẬP (Q4)
    // =========================================================================
    h(
      'div',
      { className: 'bg-white rounded-2xl p-5 border border-slate-200/90 shadow-xs space-y-5' },
      h(
        'div',
        { className: 'flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200' },
        h(
          'div',
          { className: 'space-y-1.5' },
          h('h3', { className: 'text-sm sm:text-base font-bold text-[#0F172A]' }, '2. Mô hình Xác suất Khách hủy (Q4) & Kiểm chứng Độc lập Tác động Chờ đón – Hệ số giá'),
          h(
            'div',
            { className: 'inline-flex flex-wrap items-center gap-2 text-xs' },
            h('span', { className: 'px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-medium' }, '✓ Chỉ dùng 26 biến tại thời điểm đặt xe — 0% rò rỉ dữ liệu hậu kỳ (actual_pickup_min, trip_rating)'),
            h('span', { className: 'px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 font-medium' }, 'Tập test Quý 4/2025: 266.237 chuyến đã ghép')
          )
        ),
        // Prominent ROC-AUC KPI Card with Honest Red/Green Badge
        h(
          'div',
          { className: `rounded-2xl px-4 py-3 border shrink-0 flex items-center gap-4 ${aucPassed ? 'bg-emerald-50 border-emerald-300' : 'bg-red-50/70 border-red-200'}` },
          h(
            'div',
            null,
            h('div', { className: 'text-[11px] font-semibold uppercase text-slate-600' }, 'ROC-AUC Quý 4/2025'),
            h('div', { className: 'text-2xl font-bold text-[#0F172A] tabular-nums' }, fmtDec(aucVal, 4))
          ),
          h(
            'div',
            { className: 'space-y-1' },
            h(
              'span',
              { className: `inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap ${aucPassed ? 'bg-emerald-600 text-white' : 'bg-red-600 text-white'}` },
              aucPassed ? 'Đạt ≥ 0,70 ✓' : 'Dưới 0,70 (Trung thực)'
            ),
            h('div', { className: 'text-[11px] text-slate-600 max-w-[210px] leading-snug' }, 'Đạt 99,6% trần Bayes Oracle (0,6451) do 94% chuyến ở vùng hủy nền')
          )
        )
      ),

      // SHAP Top 5 Summary Pills
      h(
        'div',
        { className: 'grid grid-cols-2 sm:grid-cols-5 gap-2.5' },
        shapTop5.map((s, idx) =>
          h(
            'div',
            { key: s.feature, className: `rounded-xl p-3 border ${idx < 2 ? 'bg-amber-50/60 border-amber-200' : 'bg-slate-50 border-slate-200'}` },
            h('div', { className: 'text-[11px] font-medium text-slate-500' }, `SHAP #${idx + 1}`),
            h('div', { className: 'text-xs font-semibold text-slate-800 mt-0.5 truncate' }, s.feature === 'pickup_eta_min' ? 'Thời gian đón (ETA)' : s.feature === 'surge_multiplier' ? 'Hệ số giá (Surge)' : s.feature === 'area_km2' ? 'Diện tích khu vực' : s.feature === 'pickup_zone' ? 'Khu vực đón' : 'Quãng đường dự kiến'),
            h('div', { className: 'text-lg font-bold text-[#0F172A] tabular-nums mt-0.5' }, fmtPct(s.share_pct, 1))
          )
        )
      ),

      // Interactive Full-width PDP Charts for ETA & Surge Breakpoints (1 chart per row)
      h(
        'div',
        { className: 'space-y-5' },
        h(
          'div',
          { className: 'rounded-xl p-4 sm:p-5 bg-slate-50/60 border border-slate-200 space-y-1.5' },
          h('div', { className: 'text-sm font-semibold text-slate-800' }, 'Tác động riêng của Thời gian đón (ETA) — Ngưỡng gãy > 8,0 phút'),
          h('div', { className: 'text-xs text-slate-500' }, 'Xác suất hủy tăng vọt từ 9,19% (8p) lên 19,12% (9p) → bước nhảy +9,93 điểm %.'),
          h(EChartBox, { option: pdpEtaOpt, height: 400, title: 'Tác động riêng của Thời gian đón (ETA) — Ngưỡng gãy > 8,0 phút' })
        ),
        h(
          'div',
          { className: 'rounded-xl p-4 sm:p-5 bg-slate-50/60 border border-slate-200 space-y-1.5' },
          h('div', { className: 'text-sm font-semibold text-slate-800' }, 'Tác động riêng của Hệ số giá (Surge) — Ngưỡng gãy > 1,5 lần'),
          h('div', { className: 'text-xs text-slate-500' }, 'Xác suất hủy tăng vọt từ 8,57% (1,5×) lên 16,39% (1,6×) → bước nhảy +7,83 điểm %.'),
          h(EChartBox, { option: pdpSurgeOpt, height: 400, title: 'Tác động riêng của Hệ số giá (Surge) — Ngưỡng gãy > 1,5 lần' })
        )
      ),

      // Independent Cross-Tab Verification Table (ETA x Surge)
      h(
        'div',
        { className: 'space-y-2.5' },
        h(
          'div',
          { className: 'flex flex-wrap items-center justify-between gap-2' },
          h(
            'div',
            null,
            h('h4', { className: 'text-sm font-semibold text-[#0F172A]' }, 'Bảng chéo Kiểm chứng Độc lập (Tỷ lệ khách hủy % theo Hệ số giá trong CÙNG nhóm Thời gian đón)'),
            h('p', { className: 'text-xs text-slate-500 mt-0.5' }, 'Bác bỏ nhiễu tương quan đơn biến: ngay cả khi thời gian chờ cố định ở 3–5 phút, tăng giá ≥ 1,5× vẫn làm tỷ lệ khách hủy tăng gấp 2–3 lần.')
          ),
          h(
            'div',
            { className: 'inline-flex rounded-xl bg-slate-100 p-1 text-xs font-semibold gap-1' },
            [
              ['2y', 'Toàn kỳ 2024–2025 (cỡ mẫu lớn)'],
              ['q4', 'Riêng Quý 4/2025 (tập test)'],
            ].map(([k, lbl]) =>
              h('button', { key: k, type: 'button', onClick: () => setCtMode(k), className: `px-2.5 py-1 rounded-lg whitespace-nowrap ${ctMode === k ? 'bg-[#0F172A] text-[#FFC400]' : 'text-slate-600'}` }, lbl)
            )
          )
        ),
        h(
          'div',
          { className: 'overflow-x-auto' },
          h(
            'table',
            { className: 'w-full min-w-[680px] font-sans text-sm text-left border-collapse' },
            h(
              'thead',
              { className: 'bg-[#0F172A] text-white' },
              h(
                'tr',
                null,
                h('th', { className: 'py-2.5 px-3 text-xs font-semibold whitespace-nowrap' }, 'Nhóm Thời gian đón (ETA)'),
                ctMatrix.surgeBins.map((sb) => h('th', { key: sb, className: 'py-2.5 px-3 text-xs font-semibold text-right whitespace-nowrap' }, sb))
              )
            ),
            h(
              'tbody',
              { className: 'divide-y divide-slate-100' },
              ctMatrix.etaBins.map((eb) =>
                h(
                  'tr',
                  { key: eb, className: 'hover:bg-slate-50' },
                  h('td', { className: 'py-2.5 px-3 text-sm font-medium text-slate-800 whitespace-nowrap' }, eb),
                  ctMatrix.surgeBins.map((sb) => {
                    const cell = ctMatrix.lookup[`${eb}|${sb}`];
                    const val = cell ? (ctMode === '2y' ? cell.rcr_all_2y_pct : cell.rcr_q4_pct) : null;
                    const nVal = cell ? (ctMode === '2y' ? cell.n_all_2y : cell.n_q4) : 0;
                    const high = val !== null && val >= 20;
                    const mid = val !== null && val >= 12 && val < 20;
                    return h(
                      'td',
                      {
                        key: sb,
                        title: `Cỡ mẫu: ${fmtInt(nVal)} chuyến ghép`,
                        className: `py-2.5 px-3 text-right text-sm tabular-nums whitespace-nowrap ${
                          high ? 'bg-red-50 text-red-600 font-semibold' : mid ? 'bg-amber-50/70 text-amber-800 font-medium' : 'text-slate-700 font-normal'
                        }`,
                      },
                      val === null ? '—' : fmtPct(val, 2)
                    );
                  })
                )
              )
            )
          )
        ),
        h(
          'div',
          { className: 'rounded-xl p-4 bg-amber-50/70 border border-amber-200 text-xs sm:text-sm text-amber-950 leading-relaxed' },
          h('strong', null, 'Vì sao không thể kết luận "giá cao làm khách hủy" chỉ từ tương quan đơn biến? '),
          'Khi khu vực thiếu xe, cả hệ số giá và thời gian đón đều tăng cùng lúc (tương quan Pearson ',
          h('strong', { className: 'tabular-nums' }, 'r = +0,1801'),
          '). Nếu so sánh thô đơn biến, nhóm giá ≥ 1,5× hủy tới ',
          h('strong', { className: 'tabular-nums' }, '23,64%'),
          ' so với mức 1,0× là ',
          h('strong', { className: 'tabular-nums' }, '6,33%'),
          ' (+17,31 điểm %), nhưng phần lớn bị thổi phồng do thời gian chờ đi kèm cũng nhảy từ ',
          h('strong', { className: 'tabular-nums' }, '4,24 phút → 7,05 phút'),
          '. Chỉ khi giữ cố định cùng nhóm ETA ở bảng chéo trên (và PDP/SHAP), ta mới chứng minh được giá > 1,5× thực sự có tác động tăng hủy độc lập.'
        )
      )
    ),

    // =========================================================================
    // PHẦN 3: QUY ĐỔI DỰ BÁO CẦU → BẢNG SỐ TÀI XẾ CẦN BỔ SUNG 7 NGÀY ĐẦU Q4/2025
    // =========================================================================
    h(
      'div',
      { className: 'bg-white rounded-2xl p-5 border border-slate-200/90 shadow-xs space-y-4' },
      h(
        'div',
        { className: 'flex flex-wrap items-center justify-between gap-3' },
        h(
          'div',
          null,
          h('h3', { className: 'text-sm sm:text-base font-bold text-[#0F172A]' }, '3. Bảng Quy đổi Số Tài xế Cần Bổ sung (7 Ngày đầu Quý 4/2025: 01/10 – 07/10/2025)'),
          h('p', { className: 'text-xs text-slate-500 mt-0.5' }, `Tổng ${fmtInt(planSummary.total_slots || 1680)} ô dự báo · ${fmtInt(planSummary.slots_needing_extra_drivers || 442)} ô cần bổ sung (+${fmtInt(planSummary.total_extra_driver_slots || 1839)} lượt tài xế-khung).`)
        ),
        h(
          'button',
          {
            type: 'button',
            onClick: () => {
              const headers = [
                'Ngày', 'Khung 3 giờ', 'Khu vực', 'Cầu dự báo (20%)',
                'Cầu quy đổi 100% (x5)', 'Năng suất (chuyến/giờ/TX)', 'Tài xế hiện có', 'Số tài xế cần bổ sung',
              ];
              const rows = top15Slots.map((s) => [
                s.date,
                `${bucketText[s.bucket_3h] || s.bucket_3h} (${s.bucket_3h})`,
                `${s.zone_id} – ${s.zone_name}`,
                Number(s.pred_lgbm || 0).toFixed(2),
                Number(s.pred_demand_100pct || 0).toFixed(1),
                Number(s.productivity_trips_per_hr || 0).toFixed(2),
                Number(s.baseline_concurrent_drivers || 0).toFixed(1),
                s.additional_drivers_needed,
              ]);
              downloadCsv('Be_KeHoach_DieuPhoi_7Ngay_Q4_2025.csv', headers, rows);
            },
            className: 'inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FFC400] hover:bg-[#E5B000] text-[#0F172A] text-xs font-semibold shadow-xs transition-colors whitespace-nowrap no-print',
          },
          h(Icon, { name: 'download', className: 'w-3.5 h-3.5' }),
          'Xuất CSV Kế hoạch điều phối 7 ngày'
        )
      ),
      // Assumptions Callout Box right above the 7-day table
      h(
        'div',
        { className: 'rounded-xl p-3.5 bg-slate-50 border border-slate-200 grid grid-cols-1 md:grid-cols-3 gap-3 text-xs' },
        h(
          'div',
          null,
          h('div', { className: 'font-semibold text-slate-800' }, 'Giả định 1 · Hệ số mẫu 20% (×5)'),
          h('div', { className: 'text-slate-600 mt-0.5 leading-relaxed' }, 'Cầu quy đổi 100% = Dự báo LightGBM × 5 do tập trip_requests là mẫu 20% toàn TP.HCM.')
        ),
        h(
          'div',
          null,
          h('div', { className: 'font-semibold text-slate-800' }, `Giả định 2 · Năng suất TB ${fmtDec(planSummary.avg_productivity_trips_per_hr || 1.48, 2)} ch/giờ/TX`),
          h('div', { className: 'text-slate-600 mt-0.5 leading-relaxed' }, 'Tính từ tập Dev theo từng (loại khu × khung 3h × mưa); cao điểm sân bay Z13 khoảng 0,50–0,83 ch/h.')
        ),
        h(
          'div',
          null,
          h('div', { className: 'font-semibold text-slate-800' }, 'Giả định 3 · Mục tiêu hoàn thành 90%'),
          h('div', { className: 'text-slate-600 mt-0.5 leading-relaxed' }, 'TX cần = ceil((Cầu 100% × 0,90) / (Năng suất × 3h)); Bổ sung = max(0, TX cần − TX nền).')
        )
      ),
      h(
        'div',
        { className: 'overflow-x-auto' },
        h(
          'table',
          { className: 'w-full min-w-[860px] font-sans text-sm text-left border-collapse' },
          h(
            'thead',
            { className: 'bg-[#0F172A] text-white' },
            h(
              'tr',
              null,
              h('th', { className: 'py-2.5 px-3 text-xs font-semibold whitespace-nowrap' }, 'Ngày'),
              h('th', { className: 'py-2.5 px-3 text-xs font-semibold whitespace-nowrap' }, 'Khung 3 giờ'),
              h('th', { className: 'py-2.5 px-3 text-xs font-semibold whitespace-nowrap' }, 'Khu vực'),
              h('th', { className: 'py-2.5 px-3 text-xs font-semibold text-right whitespace-nowrap' }, 'Cầu dự báo (20%)'),
              h('th', { className: 'py-2.5 px-3 text-xs font-semibold text-right whitespace-nowrap' }, 'Cầu quy đổi 100% (×5)'),
              h('th', { className: 'py-2.5 px-3 text-xs font-semibold text-right whitespace-nowrap' }, 'Tài xế hiện có'),
              h('th', { className: 'py-2.5 px-3 text-xs font-semibold text-right whitespace-nowrap' }, 'Số tài xế cần bổ sung')
            )
          ),
          h(
            'tbody',
            { className: 'divide-y divide-slate-100' },
            top15Slots.slice(0, 12).map((s, idx) =>
              h(
                'tr',
                { key: idx, className: 'hover:bg-slate-50' },
                h('td', { className: 'py-2.5 px-3 text-sm font-medium text-slate-800 tabular-nums whitespace-nowrap' }, s.date),
                h('td', { className: 'py-2.5 px-3 text-sm font-normal text-slate-600 whitespace-nowrap' }, `${bucketText[s.bucket_3h] || s.bucket_3h} (${s.bucket_3h})`),
                h('td', { className: 'py-2.5 px-3 text-sm font-medium text-slate-800 whitespace-nowrap' }, `${s.zone_id} – ${s.zone_name}`),
                h('td', { className: 'py-2.5 px-3 text-right text-sm font-normal text-slate-600 tabular-nums whitespace-nowrap' }, fmtDec(s.pred_lgbm, 1)),
                h('td', { className: 'py-2.5 px-3 text-right text-sm font-medium text-slate-800 tabular-nums whitespace-nowrap' }, fmtDec(s.pred_demand_100pct, 1)),
                h('td', { className: 'py-2.5 px-3 text-right text-sm font-normal text-slate-600 tabular-nums whitespace-nowrap' }, fmtDec(s.baseline_concurrent_drivers, 1)),
                h('td', { className: 'py-2.5 px-3 text-right text-sm font-semibold text-red-600 tabular-nums whitespace-nowrap' }, `+${fmtInt(s.additional_drivers_needed)} TX`)
              )
            )
          )
        )
      )
    )
  );
}

// ============================================================================
// HẠNG MỤC E (BG5)
// ============================================================================
export function SectionE({ catalog }) {
  const verdicts = [
    ['3.1 · Điều phối', 'Mưa ở đâu cũng làm thiếu xe như nhau, không làm gì được', 'BỊ BÁC BỎ', '5 tiểu vùng ngập nặng tăng +7,2 điểm % gấp 4,5 lần 25 vùng khác (+1,6 điểm %). Vế "không làm gì được" cần thí nghiệm thưởng mưa.'],
    ['3.2 · Giá', 'Khách hủy chủ yếu vì chờ lâu, không quan tâm giá', 'BỊ BÁC BỎ', 'Hệ số giá đứng #2 về ảnh hưởng (19,5%), vượt 1,5 lần tỷ lệ hủy vọt +7,8 điểm % trong mọi nhóm thời gian chờ.'],
    ['3.3 · Tài xế', 'Tài xế nghỉ vì không quen nghề, thu nhập 2 tuần đầu không liên quan', 'BỊ BÁC BỎ', 'Nhóm thu nhập cao giữ chân sau 90 ngày tới 86,2% vs nhóm thấp chỉ 57,6% (+28,5 điểm %). Vế "không quen nghề" thiếu khảo sát định tính.'],
    ['3.4 · CSKH', 'Tài xế hủy chuyến mang tính ngẫu nhiên, không có quy luật', 'BỊ BÁC BỎ', 'Top 10% tài xế gây ra 27,3% tổng lượng hủy tài xế; cuốc ngắn ≤3km bị hủy cao nhất (4,6%).'],
    ['3.5 · Mở rộng', 'Khu ven ngoại thành ít khách nên tỷ lệ hủy cao không quan trọng', 'BỊ BÁC BỎ', 'Chỉ chiếm 5,7% cầu nhưng gánh 10,2% tổng chuyến thất thoát (khách hủy 20,4%) và tăng trưởng cầu nhanh nhất TP (+7,3% YoY).'],
    ['3.6 · Sự kiện', 'Sự kiện lớn quá thất thường, không dự đoán được', 'BỊ BÁC BỎ', '100% trong 158 sự kiện có lịch trước; đưa lịch sự kiện vào AI giảm sai lệch WAPE khung sự kiện -7,6 điểm %.'],
    ['3.7 · Giám đốc', 'Cần hệ thống cho biết ngày mai khu nào, giờ nào cần thêm bao nhiêu tài xế', 'ỦNG HỘ CÓ ĐK', 'LightGBM đạt WAPE 20,7% (Trung tâm 14,6%) đủ lập lịch nền 7 ngày, kèm điều kiện cộng cảnh báo radar mưa T-2h.'],
  ];

  return h(
    'div',
    { className: 'space-y-5' },
    h(SectionHeader, {
      code: 'Hạng mục E · BG5',
      title: 'Báo cáo Phân tích & Chẩn đoán Q1–Q8 + Phán quyết 7 Nhận định Mục 3',
      desc: 'Đủ 4 phần chuẩn mỗi câu hỏi, 10 kiểm định thống kê hợp lệ, kiểm toán khớp 22/22 con số (test_step5: 10/10 PASS).',
      docFile: 'BG5_Bao_cao_Phan_tich_va_Chan_doan.md',
    }),
    h(
      'div',
      { className: 'bg-white rounded-2xl p-5 border border-slate-200/90 shadow-xs' },
      h('h3', { className: 'text-sm font-extrabold text-[#0F172A] mb-3' }, 'Bảng phán quyết 7 Nhận định Nội bộ (Mục 3 đề bài)'),
      h(
        'div',
        { className: 'overflow-x-auto' },
        h(
          'table',
          { className: 'w-full min-w-[740px] text-xs text-left border-collapse' },
          h('thead', { className: 'bg-[#0F172A] text-white' }, h('tr', null, h('th', { className: 'py-2.5 px-3 whitespace-nowrap' }, 'Bộ phận'), h('th', { className: 'py-2.5 px-3' }, 'Nhận định gốc'), h('th', { className: 'py-2.5 px-3 text-center whitespace-nowrap' }, 'Phán quyết'), h('th', { className: 'py-2.5 px-3' }, 'Bằng chứng định lượng'))),
          h(
            'tbody',
            { className: 'divide-y divide-slate-100' },
            verdicts.map(([dept, stmt, res, ev]) =>
              h(
                'tr',
                { key: dept, className: 'hover:bg-slate-50' },
                h('td', { className: 'py-2.5 px-3 font-bold text-[#0F172A] whitespace-nowrap' }, dept),
                h('td', { className: 'py-2.5 px-3 text-slate-700 italic' }, `"${stmt}"`),
                h(
                  'td',
                  { className: 'py-2.5 px-3 text-center whitespace-nowrap' },
                  h(
                    'span',
                    {
                      className: `inline-block px-2.5 py-0.5 rounded-full text-[10.5px] font-extrabold whitespace-nowrap ${
                        res.includes('ỦNG HỘ') ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'
                      }`,
                    },
                    res
                  )
                ),
                h('td', { className: 'py-2.5 px-3 text-slate-600 leading-relaxed' }, ev)
              )
            )
          )
        )
      )
    ),
    h(
      'div',
      { className: 'space-y-5' },
      [
        ['charts/step5/02_q5_rain_supply_demand_flood.png', 'Q5 — Top 15 khu vực sốc mưa & Cơ chế Cầu tăng vs Cung đứng yên'],
        ['charts/step5/03_q6_kaplan_meier_survival.png', 'Q6 — Sống sót tài xế mới (Thu nhập phân tầng & Cắt thưởng T5/2025)'],
        ['charts/step5/04_q7_events_and_tet_balance.png', 'Q7 — Sốc khung tan sự kiện & Cân bằng Cung–Cầu Tết 2024–2025'],
        ['charts/step5/05_q8_whatif_simulation_and_pareto.png', 'Q8 — Đường cong Pareto Top 20% điểm nóng & Mô phỏng What-If'],
      ].map(([src, cap]) => h(ZoomableImageCard, { key: src, src, caption: cap }))
    )
  );
}

// ============================================================================
// HẠNG MỤC H (BG8 – BG10): 4 Sơ đồ SVG sắc nét, 2 Kịch bản thật, 5 Đề xuất, OPEX/ROI & Kho BG1–BG10
// ============================================================================
function wrapSvgText(text, maxChars) {
  const s = String(text || '').trim();
  if (!s) return [];
  if (s.length <= maxChars) return [s];
  const words = s.split(' ');
  const lines = [];
  let cur = '';
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (next.length <= maxChars || !cur) {
      cur = next;
    } else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines.slice(0, 2);
}

function SvgBox({ x, y, w, h: bh = 68, title, sub, fill = '#FFFFFF', stroke = '#CBD5E1', titleColor = '#0F172A', subColor = '#475569' }) {
  const boxH = Math.max(bh, 64);
  const innerW = Math.max(w - 28, 80); // >= 14px left & right padding
  const titleLines = wrapSvgText(title, Math.max(14, Math.floor(innerW / 6.7)));
  const subLines = sub ? wrapSvgText(sub, Math.max(16, Math.floor(innerW / 5.7))) : [];
  const cx = x + w / 2;

  const lineSpecs = [];
  titleLines.forEach((ln) => lineSpecs.push({ txt: ln, size: 12, weight: 700, color: titleColor, lh: 15 }));
  subLines.forEach((ln) => lineSpecs.push({ txt: ln, size: 10.5, weight: 500, color: subColor, lh: 13.5 }));
  const totalH = lineSpecs.reduce((acc, it) => acc + it.lh, 0);
  let curY = y + (boxH - totalH) / 2 + 11;

  return h(
    'g',
    null,
    h('rect', { x, y, width: w, height: boxH, rx: 12, fill, stroke, strokeWidth: 1.6 }),
    lineSpecs.map((it, idx) => {
      const el = h(
        'text',
        {
          key: idx,
          x: cx,
          y: curY,
          textAnchor: 'middle',
          fill: it.color,
          fontSize: it.size,
          fontWeight: it.weight,
        },
        it.txt
      );
      curY += it.lh;
      return el;
    })
  );
}

function SvgDiamond({ cx, cy, rx = 86, ry = 44, l1, l2, fill = '#FFFBEB', stroke = '#D97706' }) {
  const safeRx = Math.max(rx, 82);
  const safeRy = Math.max(ry, 42);
  const pts = `${cx},${cy - safeRy} ${cx + safeRx},${cy} ${cx},${cy + safeRy} ${cx - safeRx},${cy}`;
  return h(
    'g',
    null,
    h('polygon', { points: pts, fill, stroke, strokeWidth: 1.7 }),
    h('text', { x: cx, y: cy - (l2 ? 4 : -4), textAnchor: 'middle', fill: '#0F172A', fontSize: 11.5, fontWeight: 700 }, l1),
    l2 && h('text', { x: cx, y: cy + 12, textAnchor: 'middle', fill: '#92400E', fontSize: 10, fontWeight: 600 }, l2)
  );
}

function SvgEdgeLabel({ x, y, text, color = '#0F172A', borderColor = '#CBD5E1', bg = '#FFFFFF' }) {
  const label = String(text || '');
  const pw = Math.max(46, Math.round(label.length * 6.4 + 16));
  const ph = 20;
  return h(
    'g',
    null,
    h('rect', {
      x: x - pw / 2,
      y: y - ph / 2,
      width: pw,
      height: ph,
      rx: 6,
      fill: bg,
      stroke: borderColor,
      strokeWidth: 1.2,
    }),
    h(
      'text',
      {
        x,
        y: y + 3.6,
        textAnchor: 'middle',
        fill: color,
        fontSize: 10,
        fontWeight: 700,
      },
      label
    )
  );
}

function FlowDiagramSvg({ diagramId }) {
  const arrowDefs = h(
    'defs',
    null,
    h(
      'marker',
      { id: 'arrNavy', markerWidth: 8, markerHeight: 8, refX: 6.5, refY: 3.5, orient: 'auto' },
      h('path', { d: 'M0,0 L7,3.5 L0,7 Z', fill: '#0F172A' })
    ),
    h(
      'marker',
      { id: 'arrRed', markerWidth: 8, markerHeight: 8, refX: 6.5, refY: 3.5, orient: 'auto' },
      h('path', { d: 'M0,0 L7,3.5 L0,7 Z', fill: '#DC2626' })
    ),
    h(
      'marker',
      { id: 'arrGreen', markerWidth: 8, markerHeight: 8, refX: 6.5, refY: 3.5, orient: 'auto' },
      h('path', { d: 'M0,0 L7,3.5 L0,7 Z', fill: '#059669' })
    )
  );

  // d1: Luồng Dữ liệu Tổng thể (4 cột dọc tách rõ, mũi tên thẳng hàng ngang, gap >= 64px)
  if (diagramId === 'd1') {
    return h(
      'svg',
      { viewBox: '0 0 1160 380', className: 'w-full h-auto block', fill: 'none' },
      arrowDefs,

      // Column 1: Nguồn dữ liệu (x=14..248)
      h('rect', { x: 14, y: 14, width: 234, height: 352, rx: 14, fill: '#F8FAFC', stroke: '#E2E8F0', strokeWidth: 1.4 }),
      h('text', { x: 131, y: 38, textAnchor: 'middle', fill: '#475569', fontSize: 11, fontWeight: 700 }, '1. NGUỒN DỮ LIỆU GỐC'),
      h(SvgBox, { x: 28, y: 58, w: 206, h: 74, title: '6 File CSV Nội bộ', sub: '3.599.958 dòng · 50 cột', fill: '#FFFFFF', stroke: '#0F172A' }),
      h(SvgBox, { x: 28, y: 164, w: 206, h: 74, title: '4 File CSV Ngoài', sub: '10 URL · Ngập · Tết · TX', fill: '#FFFBEB', stroke: '#F59E0B' }),
      h(SvgBox, { x: 28, y: 270, w: 206, h: 74, title: 'Quy ước Mẫu 20%', sub: 'Nhân hệ số ×5 toàn TP.HCM', fill: '#FFFFFF', stroke: '#64748B' }),

      // Column 2: ETL & Kho Parquet (x=296..538)
      h('rect', { x: 296, y: 14, width: 242, height: 352, rx: 14, fill: '#F8FAFC', stroke: '#E2E8F0', strokeWidth: 1.4 }),
      h('text', { x: 417, y: 38, textAnchor: 'middle', fill: '#475569', fontSize: 11, fontWeight: 700 }, '2. ETL, QA & PARQUET (BG3)'),
      h(SvgBox, { x: 310, y: 58, w: 214, h: 74, title: 'Làm sạch 10 Bệnh (27s)', sub: 'Loại 4k trùng · 0 lỗi FK', fill: '#FFFFFF', stroke: '#0F172A' }),
      h(SvgBox, { x: 310, y: 164, w: 214, h: 74, title: '3 Tệp Parquet (78,5 MB)', sub: 'trips · zone_hour · cohort', fill: '#ECFDF5', stroke: '#059669', titleColor: '#065F46' }),
      h(SvgBox, { x: 310, y: 270, w: 214, h: 74, title: 'Kiểm toán QA 14/14', sub: 'Giữ 99,89% · Khớp 100%', fill: '#ECFDF5', stroke: '#059669', titleColor: '#065F46' }),

      // Column 3: Mô hình & Chẩn đoán (x=594..836)
      h('rect', { x: 594, y: 14, width: 242, height: 352, rx: 14, fill: '#F8FAFC', stroke: '#E2E8F0', strokeWidth: 1.4 }),
      h('text', { x: 715, y: 38, textAnchor: 'middle', fill: '#475569', fontSize: 11, fontWeight: 700 }, '3. MÔ HÌNH & CHẨN ĐOÁN'),
      h(SvgBox, { x: 608, y: 58, w: 214, h: 74, title: 'Dự báo LightGBM (Q2)', sub: 'WAPE 20,67% · Bảng 7 ngày', fill: '#FFFFFF', stroke: '#0F172A' }),
      h(SvgBox, { x: 608, y: 164, w: 214, h: 74, title: 'Hủy chuyến SHAP/PDP', sub: 'AUC 0,6388 · >8p & >1,5×', fill: '#FFFFFF', stroke: '#0F172A' }),
      h(SvgBox, { x: 608, y: 270, w: 214, h: 74, title: 'Chẩn đoán Q1–Q8 (BG5)', sub: 'KM · Cox PH · What-If 1,69×', fill: '#FFFFFF', stroke: '#0F172A' }),

      // Column 4: Be Mobility Studio (x=892..1146)
      h('rect', { x: 892, y: 14, width: 254, height: 352, rx: 14, fill: '#0B1120', stroke: '#FFC400', strokeWidth: 1.4 }),
      h('text', { x: 1019, y: 38, textAnchor: 'middle', fill: '#FFC400', fontSize: 11, fontWeight: 700 }, '4. BE MOBILITY STUDIO'),
      h(SvgBox, { x: 906, y: 58, w: 226, h: 74, title: 'Web Dashboard BG6', sub: '3 Trang tương tác · < 0,3s', fill: '#FFC400', stroke: '#FFC400', titleColor: '#090D16', subColor: '#1E293B' }),
      h(SvgBox, { x: 906, y: 164, w: 226, h: 74, title: 'AI Agent 4 Tools BG7', sub: '30/30 PASS · 0% bịa số', fill: '#1E293B', stroke: '#FFC400', titleColor: '#FFFFFF', subColor: '#FDE68A' }),
      h(SvgBox, { x: 906, y: 270, w: 226, h: 74, title: 'Báo cáo & Slide BG8–10', sub: '5 Đề xuất · ROI 1,37×', fill: '#1E293B', stroke: '#10B981', titleColor: '#FFFFFF', subColor: '#A7F3D0' }),

      // Horizontal orthogonal arrows (4px standoff from box edges, >= 72px gap!)
      h('path', { d: 'M238 95 L306 95', stroke: '#0F172A', strokeWidth: 1.8, markerEnd: 'url(#arrNavy)' }),
      h('path', { d: 'M238 201 L306 201', stroke: '#0F172A', strokeWidth: 1.8, markerEnd: 'url(#arrNavy)' }),
      h('path', { d: 'M238 307 L306 307', stroke: '#0F172A', strokeWidth: 1.8, markerEnd: 'url(#arrNavy)' }),

      // Internal vertical connectors in Column 2
      h('path', { d: 'M417 136 L417 160', stroke: '#0F172A', strokeWidth: 1.6, markerEnd: 'url(#arrNavy)' }),
      h('path', { d: 'M417 242 L417 266', stroke: '#059669', strokeWidth: 1.6, markerEnd: 'url(#arrGreen)' }),

      // Col 2 -> Col 3 (Green PASS flow)
      h('path', { d: 'M528 95 L604 95', stroke: '#059669', strokeWidth: 1.8, markerEnd: 'url(#arrGreen)' }),
      h('path', { d: 'M528 201 L604 201', stroke: '#059669', strokeWidth: 1.8, markerEnd: 'url(#arrGreen)' }),
      h('path', { d: 'M528 307 L604 307', stroke: '#059669', strokeWidth: 1.8, markerEnd: 'url(#arrGreen)' }),
      h(SvgEdgeLabel, { x: 566, y: 201, text: 'PASS', color: '#059669', borderColor: '#A7F3D0' }),

      // Col 3 -> Col 4 (Green delivery flow)
      h('path', { d: 'M826 95 L902 95', stroke: '#059669', strokeWidth: 1.8, markerEnd: 'url(#arrGreen)' }),
      h('path', { d: 'M826 201 L902 201', stroke: '#059669', strokeWidth: 1.8, markerEnd: 'url(#arrGreen)' }),
      h('path', { d: 'M826 307 L902 307', stroke: '#059669', strokeWidth: 1.8, markerEnd: 'url(#arrGreen)' }),
      h(SvgEdgeLabel, { x: 864, y: 201, text: 'JSON', color: '#0F172A', borderColor: '#CBD5E1' })
    );
  }

  // d2: Quy trình Điều phối Hằng ngày (Trục chính ngang phía trên, Lỗi & HITL tách rõ hàng dưới)
  if (diagramId === 'd2') {
    return h(
      'svg',
      { viewBox: '0 0 1160 380', className: 'w-full h-auto block', fill: 'none' },
      arrowDefs,

      // Main Horizontal Spine (cy = 82)
      h(SvgBox, { x: 16, y: 46, w: 156, h: 72, title: '18h00 T-1 / T-2h', sub: 'Nạp Cầu · Mưa · Sự kiện', fill: '#0B1120', stroke: '#0B1120', titleColor: '#FFC400', subColor: '#E2E8F0' }),
      h(SvgDiamond, { cx: 314, cy: 82, rx: 86, ry: 44, l1: 'Dữ liệu sạch?', l2: 'Đủ 30 khu · 0 NULL' }),
      h(SvgBox, { x: 468, y: 46, w: 174, h: 72, title: 'LightGBM + Quy đổi ×5', sub: 'Tính TX cần − TX nền', fill: '#FFFFFF', stroke: '#0F172A' }),
      h(SvgDiamond, { cx: 794, cy: 82, rx: 88, ry: 44, l1: 'Trong ngưỡng?', l2: '≤ 15 TX/ô · Không sốc' }),
      h(SvgBox, { x: 958, y: 46, w: 186, h: 72, title: 'Tự động gửi Push', sub: 'Thưởng vùng 3–5 km', fill: '#ECFDF5', stroke: '#059669', titleColor: '#065F46' }),

      // Bottom Left: Error Branch Container
      h('rect', { x: 16, y: 204, width: 424, height: 160, rx: 14, fill: '#FEF2F2', stroke: '#FCA5A5', strokeWidth: 1.4, strokeDasharray: '6 4' }),
      h('text', { x: 30, y: 226, fill: '#B91C1C', fontSize: 11, fontWeight: 700 }, 'NHÁNH LỖI DỮ LIỆU (VD: Z01 12/09/2024 NULL mưa)'),
      h(SvgBox, { x: 30, y: 244, w: 166, h: 70, title: 'Gắn cờ Data Error', sub: 'is_data_degraded = 1', fill: '#FFFFFF', stroke: '#DC2626', titleColor: '#B91C1C' }),
      h(SvgBox, { x: 254, y: 244, w: 172, h: 70, title: 'Dự phòng Nội suy', sub: 'Trạm gần · TB 4 tuần', fill: '#FFFFFF', stroke: '#DC2626', titleColor: '#B91C1C' }),
      h('text', { x: 228, y: 344, textAnchor: 'middle', fill: '#991B1B', fontSize: 10.5, fontWeight: 600 }, 'Chuyển Điều phối kiểm tra Radar trực quan trước khi duyệt'),

      // Bottom Center: Human-in-the-loop Container
      h('rect', { x: 496, y: 204, width: 416, height: 160, rx: 14, fill: '#FFFBEB', stroke: '#F59E0B', strokeWidth: 1.4, strokeDasharray: '6 4' }),
      h('text', { x: 510, y: 226, fill: '#92400E', fontSize: 11, fontWeight: 700 }, 'NHÁNH HUMAN-IN-THE-LOOP (VD: EV133 35k khách)'),
      h(SvgBox, { x: 510, y: 244, w: 166, h: 70, title: 'Trưởng ca Điều phối', sub: 'Xem Top 5 BG6 (< 2p)', fill: '#FFC400', stroke: '#0F172A', titleColor: '#090D16', subColor: '#1E293B' }),
      h(SvgBox, { x: 732, y: 244, w: 166, h: 70, title: 'Duyệt Gói đặc biệt', sub: 'Thưởng 25k · Trần 1,5×', fill: '#FFFFFF', stroke: '#D97706' }),
      h('text', { x: 704, y: 344, textAnchor: 'middle', fill: '#78350F', fontSize: 10.5, fontWeight: 600 }, 'Hoặc chọn "Chỉ giám sát" nếu sốc ảo → Giữ cấu hình nền'),

      // Bottom Right: Post-shift Measurement
      h(SvgBox, { x: 958, y: 244, w: 186, h: 70, title: 'Đo lường T+1h', sub: 'FR · ETA ≤ 8p · NDR', fill: '#0B1120', stroke: '#0B1120', titleColor: '#FFC400', subColor: '#E2E8F0' }),

      // Top Spine Connectors (4px standoff, gap >= 56px)
      h('path', { d: 'M176 82 L224 82', stroke: '#0F172A', strokeWidth: 1.8, markerEnd: 'url(#arrNavy)' }),
      h('path', { d: 'M404 82 L464 82', stroke: '#059669', strokeWidth: 1.8, markerEnd: 'url(#arrGreen)' }),
      h(SvgEdgeLabel, { x: 434, y: 82, text: 'Đạt', color: '#059669', borderColor: '#A7F3D0' }),
      h('path', { d: 'M646 82 L702 82', stroke: '#0F172A', strokeWidth: 1.8, markerEnd: 'url(#arrNavy)' }),
      h('path', { d: 'M886 82 L954 82', stroke: '#059669', strokeWidth: 1.8, markerEnd: 'url(#arrGreen)' }),
      h(SvgEdgeLabel, { x: 920, y: 82, text: 'Đạt', color: '#059669', borderColor: '#A7F3D0' }),

      // Error Branch Orthogonal Flow (Zero crossings)
      h('path', { d: 'M314 130 L314 166 L113 166 L113 240', stroke: '#DC2626', strokeWidth: 1.8, markerEnd: 'url(#arrRed)' }),
      h(SvgEdgeLabel, { x: 214, y: 166, text: 'Lỗi / NULL', color: '#DC2626', borderColor: '#FCA5A5' }),
      h('path', { d: 'M200 279 L250 279', stroke: '#DC2626', strokeWidth: 1.8, markerEnd: 'url(#arrRed)' }),
      h('path', { d: 'M430 279 L506 279', stroke: '#DC2626', strokeWidth: 1.8, markerEnd: 'url(#arrRed)' }),
      h(SvgEdgeLabel, { x: 468, y: 279, text: 'Kiểm tra', color: '#DC2626', borderColor: '#FCA5A5' }),

      // HITL Branch Orthogonal Flow (Zero crossings)
      h('path', { d: 'M794 130 L794 166 L593 166 L593 240', stroke: '#DC2626', strokeWidth: 1.8, markerEnd: 'url(#arrRed)' }),
      h(SvgEdgeLabel, { x: 694, y: 166, text: 'Vượt > 15 TX', color: '#DC2626', borderColor: '#FCA5A5' }),
      h('path', { d: 'M680 279 L728 279', stroke: '#0F172A', strokeWidth: 1.8, markerEnd: 'url(#arrNavy)' }),
      h('path', { d: 'M902 279 L954 279', stroke: '#059669', strokeWidth: 1.8, markerEnd: 'url(#arrGreen)' }),
      h(SvgEdgeLabel, { x: 928, y: 279, text: 'Duyệt', color: '#059669', borderColor: '#A7F3D0' }),

      // Auto Push -> Post-shift Measurement
      h('path', { d: 'M1051 122 L1051 240', stroke: '#0F172A', strokeWidth: 1.8, markerEnd: 'url(#arrNavy)' }),
      h(SvgEdgeLabel, { x: 1051, y: 178, text: 'Sau ca', color: '#0F172A', borderColor: '#CBD5E1' })
    );
  }

  // d3: Kiến trúc AI Agent Chống bịa số (Nhánh Từ chối tách hẳn phía trên, Tool & Trả lời thẳng hàng giữa/dưới)
  if (diagramId === 'd3') {
    const toolRows = [
      '1. query_metrics (KPI)',
      '2. compare_segments',
      '3. get_forecast_dispatch',
      '4. explain_cancellation',
    ];
    return h(
      'svg',
      { viewBox: '0 0 1160 380', className: 'w-full h-auto block', fill: 'none' },
      arrowDefs,

      // Left Entry & Guardrail Diamond
      h(SvgBox, { x: 14, y: 176, w: 148, h: 72, title: 'Câu hỏi Tiếng Việt', sub: 'Người dùng Ops / GĐ', fill: '#0B1120', stroke: '#0B1120', titleColor: '#FFC400', subColor: '#E2E8F0' }),
      h(SvgDiamond, { cx: 298, cy: 212, rx: 86, ry: 44, l1: 'Guardrail Phạm vi?', l2: 'PII · Hà Nội · 2026' }),

      // Top Isolated Refuse Branch (y=18..88)
      h(SvgBox, { x: 454, y: 18, w: 356, h: 70, title: 'NHÁNH TỪ CHỐI CHUẨN (REFUSED)', sub: 'Chặn 5/5 câu bẫy bảo mật · 0 số liệu bịa đặt', fill: '#FEF2F2', stroke: '#DC2626', titleColor: '#B91C1C', subColor: '#991B1B' }),

      // Middle-Lower 4 Python Tools Container (x=454..668, y=118..362)
      h('rect', { x: 454, y: 118, width: 214, height: 244, rx: 14, fill: '#F8FAFC', stroke: '#CBD5E1', strokeWidth: 1.5 }),
      h('text', { x: 561, y: 142, textAnchor: 'middle', fill: '#0F172A', fontSize: 10.5, fontWeight: 700 }, '4 PYTHON TOOLS (PARQUET)'),
      toolRows.map((lbl, idx) =>
        h(
          'g',
          { key: lbl },
          h('rect', { x: 468, y: 156 + idx * 50, width: 186, height: 40, rx: 10, fill: '#FFFFFF', stroke: '#0F172A', strokeWidth: 1.4 }),
          h('text', { x: 561, y: 180 + idx * 50, textAnchor: 'middle', fill: '#0F172A', fontSize: 11, fontWeight: 700 }, lbl)
        )
      ),

      // Non-empty JSON Diamond + Empty Fallback
      h(SvgDiamond, { cx: 808, cy: 212, rx: 84, ry: 44, l1: 'JSON có dữ liệu?', l2: 'record_count > 0' }),
      h(SvgBox, { x: 716, y: 298, w: 184, h: 64, title: 'Báo Không đủ dữ liệu', sub: 'Không tự suy diễn số', fill: '#FFFBEB', stroke: '#D97706', titleColor: '#92400E' }),

      // Right Output Column (Gemini + Grounded Evidence Reply)
      h(SvgBox, { x: 958, y: 118, w: 188, h: 72, title: 'Gemini 2.5 Flash', sub: 'Chỉ trích số từ JSON Tool', fill: '#FFC400', stroke: '#0F172A', titleColor: '#090D16', subColor: '#1E293B' }),
      h(SvgBox, { x: 958, y: 248, w: 188, h: 74, title: 'Trả lời + Bằng chứng', sub: 'Nguồn bảng · 195 ms', fill: '#ECFDF5', stroke: '#059669', titleColor: '#065F46' }),

      // Orthogonal Connectors (4px standoff, gap >= 50px)
      h('path', { d: 'M166 212 L208 212', stroke: '#0F172A', strokeWidth: 1.8, markerEnd: 'url(#arrNavy)' }),

      // Refuse Branch Top Arrow
      h('path', { d: 'M298 164 L298 53 L450 53', stroke: '#DC2626', strokeWidth: 1.8, markerEnd: 'url(#arrRed)' }),
      h(SvgEdgeLabel, { x: 374, y: 53, text: 'Refuse', color: '#DC2626', borderColor: '#FCA5A5' }),

      // Valid Branch -> 4 Tools
      h('path', { d: 'M388 212 L450 212', stroke: '#059669', strokeWidth: 1.8, markerEnd: 'url(#arrGreen)' }),
      h(SvgEdgeLabel, { x: 419, y: 212, text: 'Pass', color: '#059669', borderColor: '#A7F3D0' }),

      // 4 Tools -> JSON Check
      h('path', { d: 'M672 212 L720 212', stroke: '#0F172A', strokeWidth: 1.8, markerEnd: 'url(#arrNavy)' }),

      // Empty Fallback Down Arrow
      h('path', { d: 'M808 260 L808 294', stroke: '#DC2626', strokeWidth: 1.8, markerEnd: 'url(#arrRed)' }),
      h(SvgEdgeLabel, { x: 808, y: 277, text: 'Không', color: '#DC2626', borderColor: '#FCA5A5' }),

      // Valid JSON -> Gemini -> Reply
      h('path', { d: 'M896 212 L926 212 L926 154 L954 154', stroke: '#059669', strokeWidth: 1.8, markerEnd: 'url(#arrGreen)' }),
      h(SvgEdgeLabel, { x: 926, y: 184, text: 'Có', color: '#059669', borderColor: '#A7F3D0' }),
      h('path', { d: 'M1052 194 L1052 244', stroke: '#059669', strokeWidth: 1.8, markerEnd: 'url(#arrGreen)' }),
      h(SvgEdgeLabel, { x: 1052, y: 219, text: '0% bịa', color: '#059669', borderColor: '#A7F3D0' })
    );
  }

  // d4: Swimlane 4 làn ứng phó Mưa / Sự kiện (viewBox 1160 x 420, mỗi làn cao 94px >= 92px)
  const lanes = [
    ['LÀN 1 · CẢNH BÁO', 'Hệ thống Thời tiết & Sự kiện', '#F8FAFC', '#0F172A'],
    ['LÀN 2 · ĐIỀU PHỐI', 'Đội Điều phối Be TP.HCM', '#FFFBEB', '#92400E'],
    ['LÀN 3 · TÀI XẾ BE', 'Đối tác Tài xế trực tuyến', '#EFF6FF', '#1D4ED8'],
    ['LÀN 4 · KHÁCH HÀNG', 'Người đặt xe tại điểm nóng', '#ECFDF5', '#047857'],
  ];
  return h(
    'svg',
    { viewBox: '0 0 1160 420', className: 'w-full h-auto block', fill: 'none' },
    arrowDefs,
    lanes.map(([lbl, desc, bg, tc], i) => {
      const ly = 10 + i * 102;
      return h(
        'g',
        { key: lbl },
        h('rect', { x: 10, y: ly, width: 1140, height: 94, rx: 12, fill: bg, stroke: '#E2E8F0', strokeWidth: 1.4 }),
        h('rect', { x: 10, y: ly, width: 164, height: 94, rx: 12, fill: '#FFFFFF', stroke: '#CBD5E1', strokeWidth: 1.4 }),
        h('text', { x: 92, y: ly + 42, textAnchor: 'middle', fill: tc, fontSize: 11, fontWeight: 700 }, lbl),
        h('text', { x: 92, y: ly + 59, textAnchor: 'middle', fill: '#64748B', fontSize: 9.5, fontWeight: 500 }, desc)
      );
    }),

    // Lane 1 boxes (ly=10, h=94 -> box y=24, h=66, bottom=90)
    h(SvgBox, { x: 194, y: 24, w: 226, h: 66, title: 'T-2h: Radar Mưa / Sự kiện', sub: '5 rốn ngập & 6 điểm sự kiện', fill: '#0B1120', stroke: '#0B1120', titleColor: '#FFC400', subColor: '#E2E8F0' }),
    h(SvgBox, { x: 914, y: 24, w: 222, h: 66, title: 'T+1h: Tổng hợp FR & NDR', sub: 'Cập nhật Dashboard BG6', fill: '#0B1120', stroke: '#0B1120', titleColor: '#FFC400', subColor: '#E2E8F0' }),

    // Lane 2 boxes (ly=112, h=94 -> box y=126, h=66, bottom=192)
    h(SvgBox, { x: 274, y: 126, w: 226, h: 66, title: 'Xem Top 5 BG6 (< 2 phút)', sub: 'Duyệt thưởng vùng · Trần 1,5×', fill: '#FFC400', stroke: '#0F172A', titleColor: '#090D16', subColor: '#1E293B' }),
    h(SvgBox, { x: 914, y: 126, w: 222, h: 66, title: 'Khép vòng & Hiệu chỉnh', sub: 'Đo Switchback / DiD sau ca', fill: '#FFFFFF', stroke: '#D97706' }),

    // Lane 3 boxes (ly=214, h=94 -> box y=228, h=66, bottom=294)
    h(SvgBox, { x: 400, y: 228, w: 204, h: 66, title: 'Nhận Push + Bản đồ thưởng', sub: 'Di chuyển vào vùng thiếu xe', fill: '#FFFFFF', stroke: '#2563EB' }),
    h(SvgBox, { x: 656, y: 228, w: 196, h: 66, title: 'Đón khách & Nhận thưởng', sub: 'Tự động cộng ví khi xong', fill: '#FFFFFF', stroke: '#2563EB' }),

    // Lane 4 box (ly=316, h=94 -> box y=330, h=66, bottom=396)
    h(SvgBox, { x: 486, y: 330, w: 294, h: 66, title: 'Đặt xe: ETA ≤ 8p · Giá ≤ 1,5×', sub: 'Giữ cuốc & hoàn thành an toàn', fill: '#FFFFFF', stroke: '#059669', titleColor: '#065F46' }),

    // Orthogonal Cross-Lane Connectors (4px standoff + SvgEdgeLabel pills)
    h('path', { d: 'M307 94 L307 108 L387 108 L387 122', stroke: '#0F172A', strokeWidth: 1.8, markerEnd: 'url(#arrNavy)' }),
    h(SvgEdgeLabel, { x: 347, y: 108, text: 'Cảnh báo', color: '#0F172A', borderColor: '#CBD5E1' }),

    h('path', { d: 'M430 196 L430 210 L502 210 L502 224', stroke: '#0F172A', strokeWidth: 1.8, markerEnd: 'url(#arrNavy)' }),
    h(SvgEdgeLabel, { x: 466, y: 210, text: 'Đẩy Push', color: '#0F172A', borderColor: '#CBD5E1' }),

    h('path', { d: 'M545 298 L545 326', stroke: '#0F172A', strokeWidth: 1.8, markerEnd: 'url(#arrNavy)' }),
    h(SvgEdgeLabel, { x: 545, y: 312, text: 'Đủ xe', color: '#0F172A', borderColor: '#CBD5E1' }),

    h('path', { d: 'M722 326 L722 298', stroke: '#059669', strokeWidth: 1.8, markerEnd: 'url(#arrGreen)' }),
    h(SvgEdgeLabel, { x: 722, y: 312, text: 'Đặt & Đi', color: '#059669', borderColor: '#A7F3D0' }),

    h('path', { d: 'M856 261 L884 261 L884 57 L910 57', stroke: '#059669', strokeWidth: 1.8, markerEnd: 'url(#arrGreen)' }),
    h(SvgEdgeLabel, { x: 884, y: 159, text: 'Hoàn thành', color: '#059669', borderColor: '#A7F3D0' }),

    h('path', { d: 'M1025 94 L1025 122', stroke: '#0F172A', strokeWidth: 1.8, markerEnd: 'url(#arrNavy)' }),
    h(SvgEdgeLabel, { x: 1025, y: 108, text: 'KPI T+1h', color: '#0F172A', borderColor: '#CBD5E1' })
  );
}

export function SectionH({ catalog }) {
  const [activeDiagram, setActiveDiagram] = useState('d1');
  const slides = catalog?.bg9_slides || [
    { num: 1, img: '/slides/slide_01.png', title: 'Trang bìa: Khách Đặt Xe – Không Ai Nhận (DA301 - 05 · Nhóm 01)' },
    { num: 2, img: '/slides/slide_02.png', title: 'Giới thiệu Tổng quan: Công ty Cổ phần Be Group – Bài toán Doanh nghiệp' },
    { num: 3, img: '/slides/slide_03.png', title: 'Nguyên nhân Hủy chuyến & Điểm nóng Mưa ngập (ETA & Surge)' },
    { num: 4, img: '/slides/slide_04.png', title: 'Phân tích Giữ chân Tài xế mới & Nghịch lý Simpson' },
    { num: 5, img: '/slides/slide_05.png', title: 'Dashboard Phân tích Chuyên sâu (Q5 – Q8)' },
    { num: 6, img: '/slides/slide_06.png', title: 'Dự báo 7 Ngày, AI Agent Web & Chuyển đổi số theo TO-BE' },
    { num: 7, img: '/slides/slide_07.png', title: 'Dashboard Mô hình Dự báo Cầu & Khách hủy (BG4)' },
    { num: 8, img: '/slides/slide_08.png', title: 'Dashboard Bản đồ nhiệt & Dự báo AI 7 Ngày (BG6)' },
    { num: 9, img: '/slides/slide_09.png', title: '4 Hành động Ưu tiên & Kế hoạch Pilot A/B (Q8)' },
    { num: 10, img: '/slides/slide_10.png', title: 'Cảm ơn & Hỏi đáp Phản biện (Thank you for Listening · Q&A)' },
  ];
  const [slideIdx, setSlideIdx] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);
  const thumbRefs = useRef([]);
  const didMountSlideRef = useRef(false);
  const currentSlide = slides[slideIdx] || slides[0];

  // Keyboard navigation (ArrowLeft / ArrowRight whenever Section H is active; ESC closes fullscreen zoom)
  useEffect(() => {
    const onKey = (e) => {
      const tag = e.target && e.target.tagName ? e.target.tagName.toUpperCase() : '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'Escape' && zoomOpen) setZoomOpen(false);
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        setSlideIdx((i) => (i + 1) % slides.length);
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setSlideIdx((i) => (i - 1 + slides.length) % slides.length);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [zoomOpen, slides.length]);

  // Smoothly auto-center active thumbnail inside the horizontal filmstrip
  useEffect(() => {
    if (!didMountSlideRef.current) {
      didMountSlideRef.current = true;
      return;
    }
    const el = thumbRefs.current[slideIdx];
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, [slideIdx]);

  const diagramTabs = [
    ['d1', 'Sơ đồ 1 · Data Pipeline'],
    ['d2', 'Sơ đồ 2 · Điều phối (Lỗi & HITL)'],
    ['d3', 'Sơ đồ 3 · AI Agent 4 Tools'],
    ['d4', 'Sơ đồ 4 · Swimlane 4 Làn'],
  ];

  const proposals = [
    [
      'ĐX1 · Điều phối Top 20% điểm nóng (Q1, Q2, Q8)',
      'Trưởng phòng Điều phối',
      'NDR Top 48 ô < 4,2% · Ra quyết định < 2p',
      'Switchback 4 tuần',
      '+61.007 chuyến/năm (+40,7k đến +81,3k) · Net Rev +1,03 tỷ · ROI 1,69×',
    ],
    [
      'ĐX2 · Phanh chờ > 8p & Trần mềm giá 1,5× (Q4, Q1)',
      'Trưởng nhóm Định giá',
      'Khách hủy Ven < 16% · Giảm ETA > 8p -25%',
      'A/B Test 4 tuần',
      '+18.500 chuyến/năm (+13,9k đến +23,2k) · Net Rev +0,31 tỷ/năm',
    ],
    [
      'ĐX3 · Gói đệm 14 ngày tài xế mới & Trực Tết (Q6, Q7)',
      'Phát triển Tài xế',
      'Giữ chân 90 ngày 66,3% → 74–77% · Tết < 16%',
      'Cohort Trial 90 ngày',
      '+350–500 TX mới/năm (tiết kiệm 0,35–0,50 tỷ) & +12k–22k chuyến Tết',
    ],
    [
      'ĐX4 · Chế độ Mưa ngập 5 vùng & Sự kiện T-2h (Q5, Q7)',
      'Điều phối Thực thời',
      'Mức tăng thiếu xe mưa < +4,5 đ% · Sự kiện < 18%',
      'Geo-matched DiD',
      '+14.000 đến +24.000 chuyến/năm · Net Rev +0,24 đến +0,40 tỷ/năm',
    ],
    [
      'ĐX5 · Quản trị Top 10% TX hủy & AI Ops (Q3, BG7)',
      'Chất lượng TX & BI',
      'TX hủy < 3,4% · 100% ca dùng AI (0% bịa số)',
      'Thử nghiệm phân tầng',
      '+15.000 đến +25.000 chuyến/năm · Tiết kiệm 40–60 giờ công/tháng',
    ],
  ];

  const opexRows = [
    ['1. API AI Agent (Gemini 2.5 Flash)', '3.000 câu/tháng (dự phòng 3×)', '450.000 đ', '5,4 tr'],
    ['2. Hạ tầng Cloud Web App & API', 'VM 4 vCPU – 8 GB RAM (Singapore)', '3.100.000 đ', '37,2 tr'],
    ['3. Kho Parquet, ETL Cron & Weather API', 'Batch 02h00 + Retrain + 30 điểm mưa', '2.550.000 đ', '30,6 tr'],
    ['4. Nhân sự bảo trì & vận hành (Human Ops)', '0,5 FTE DE/ML + 0,25 FTE Ops Analyst', '25.500.000 đ', '306,0 tr'],
  ];

  const roiScenarios = [
    ['Thận trọng (Hấp thụ 30%)', '+1,38 tỷ', '-0,84 tỷ', '-0,38 tỷ', '+0,16 tỷ', '1,13×'],
    ['Cơ sở (Hấp thụ 45%)', '+1,99 tỷ', '-1,07 tỷ', '-0,38 tỷ', '+0,54 tỷ', '1,37×'],
    ['Lạc quan (Hấp thụ 60%)', '+2,61 tỷ', '-1,24 tỷ', '-0,38 tỷ', '+0,99 tỷ', '1,61×'],
  ];

  return h(
    'div',
    { className: 'space-y-5' },
    h(SectionHeader, {
      code: 'Hạng mục H · BG8 – BG10',
      title: '4 Sơ đồ Luồng Xử lý, 5 Đề xuất Ban Giám đốc, Dự toán OPEX/ROI & Nhật ký AI',
      desc: 'Hoàn thiện trọn bộ kiến trúc vận hành (BG8), Báo cáo Kim tự tháp & Slide 15 phút (BG9), và 21 mục Nhật ký AI (BG10).',
      docFile: 'BG9_Bao_cao_tong_hop_va_De_xuat.md',
    }),

    // QUICK ACTION BAR FOR BG8 / BG9 / SLIDE PPTX / BG10 DOWNLOADS
    h(
      'div',
      { className: 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 no-print' },
      [
        ['/docs-assets/BG9_Bao_cao_tong_hop_va_De_xuat.md', 'BG9_Bao_cao_tong_hop_va_De_xuat.md', 'Báo cáo Tổng hợp BG9', 'Kim tự tháp · 5 Đề xuất · OPEX/ROI', 'bg-[#0F172A] text-[#FFC400] hover:bg-[#1E293B]'],
        ['/slides/BG9_Slide_Thuyet_trinh.pdf', 'BG9_Slide_Thuyet_trinh.pdf', 'Slide Thuyết trình (.pdf)', 'Bộ 10 Slide Chính thức · Nhóm 01', 'bg-[#FFC400] text-[#0F172A] hover:bg-[#E5B000]'],
        ['/docs-assets/BG8_So_do_luong_xu_ly_va_Mo_phong.md', 'BG8_So_do_luong_xu_ly_va_Mo_phong.md', 'Tài liệu 4 Sơ đồ BG8', '4 Mermaid + Mô phỏng 2 kịch bản thật', 'bg-white text-[#0F172A] border border-slate-300 hover:bg-slate-50'],
        ['/docs-assets/BG10_Nhat_ky_AI.md', 'BG10_Nhat_ky_AI.md', 'Nhật ký AI BG10', '5 thành viên (100%) · 21 mục Nhật ký AI', 'bg-white text-[#0F172A] border border-slate-300 hover:bg-slate-50'],
      ].map(([href, fname, t, s, cls]) =>
        h(
          'a',
          {
            key: fname,
            href,
            download: fname,
            className: `rounded-2xl p-3.5 shadow-xs transition-all flex items-center justify-between gap-2 ${cls}`,
          },
          h('div', { className: 'min-w-0' }, h('div', { className: 'text-xs font-extrabold truncate' }, t), h('div', { className: 'text-[10.5px] opacity-85 truncate mt-0.5' }, s)),
          h(Icon, { name: 'download', className: 'w-4 h-4 shrink-0' })
        )
      )
    ),

    // INTERACTIVE OFFICIAL 10-SLIDE DECK VIEWER (BG9 PDF)
    h(
      'div',
      { className: 'be-card rounded-2xl p-5 border-t-2 border-t-[#FFC400] space-y-4' },
      h(
        'div',
        { className: 'flex flex-wrap items-center justify-between gap-3' },
        h(
          'div',
          null,
          h(
            'div',
            { className: 'inline-flex items-center gap-2' },
            h('span', { className: 'px-2.5 py-0.5 rounded-full bg-[#8B1A2B] text-white text-[10.5px] font-extrabold whitespace-nowrap tabular-nums' }, `Slide ${String(currentSlide.num).padStart(2, '0')} / ${String(slides.length).padStart(2, '0')}`),
            h('h3', { className: 'text-sm font-extrabold text-[#0F172A]' }, 'Bộ Slide Thuyết trình Chính thức (BG9_Slide_Thuyet_trinh.pdf · 10 Slides)')
          ),
          h('p', { className: 'text-xs text-slate-500 mt-1' }, currentSlide.title)
        ),
        h(
          'div',
          { className: 'flex flex-wrap items-center gap-2 no-print' },
          h(
            'button',
            {
              type: 'button',
              onClick: () => setSlideIdx((i) => (i - 1 + slides.length) % slides.length),
              className: 'px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#0F172A] text-xs font-bold whitespace-nowrap',
            },
            '← Trước'
          ),
          h(
            'button',
            {
              type: 'button',
              onClick: () => setSlideIdx((i) => (i + 1) % slides.length),
              className: 'px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#0F172A] text-xs font-bold whitespace-nowrap',
            },
            'Sau →'
          ),
          h(
            'button',
            {
              type: 'button',
              onClick: () => setZoomOpen(true),
              className: 'px-3 py-1.5 rounded-xl glossy-black bg-[#0B1120] text-[#FFC400] text-xs font-bold whitespace-nowrap',
            },
            'Phóng to ⛶'
          ),
          h(
            'a',
            {
              href: '/slides/BG9_Slide_Thuyet_trinh.pdf',
              target: '_blank',
              rel: 'noopener noreferrer',
              className: 'px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-[#0F172A] text-xs font-bold whitespace-nowrap',
            },
            'Mở PDF ↗'
          ),
          h(
            'a',
            {
              href: '/slides/BG9_Slide_Thuyet_trinh.pdf',
              download: 'BG9_Slide_Thuyet_trinh.pdf',
              className: 'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FFC400] hover:bg-[#E5B000] text-[#090D16] text-xs font-extrabold whitespace-nowrap',
            },
            h(Icon, { name: 'download', className: 'w-3.5 h-3.5' }),
            'Tải .pdf'
          )
        )
      ),
      h(
        'div',
        {
          onClick: () => setZoomOpen(true),
          title: 'Nhấp để phóng to toàn màn hình (hỗ trợ phím ← / → / ESC)',
          className: 'relative rounded-2xl overflow-hidden border border-slate-200 shadow-sm bg-slate-900 cursor-zoom-in aspect-video max-h-[560px] mx-auto',
        },
        h('img', {
          src: currentSlide.img,
          alt: currentSlide.title,
          className: 'w-full h-full object-contain bg-white',
        })
      ),
      // 1-Row Horizontal Filmstrip with Glossy Obsidian ‹ / › Controls & Auto-Center Active Slide
      h(
        'div',
        { className: 'relative flex items-center gap-2 no-print' },
        h(
          'button',
          {
            type: 'button',
            'aria-label': 'Slide trước',
            title: 'Slide trước (Phím ←)',
            onClick: () => setSlideIdx((i) => (i - 1 + slides.length) % slides.length),
            className:
              'w-9 h-9 rounded-full glossy-black bg-[#0B1120] text-[#FFC400] hover:bg-[#1E293B] border border-[#FFC400] shadow-md flex items-center justify-center text-xl leading-none font-bold shrink-0 transition-transform duration-200 hover:scale-105',
          },
          '‹'
        ),
        h(
          'div',
          { className: 'nav-tabs-scroll flex-1 flex flex-nowrap items-center gap-3 overflow-x-auto scroll-smooth py-2 px-1' },
          slides.map((sl, idx) => {
            const isActive = idx === slideIdx;
            return h(
              'button',
              {
                key: sl.num,
                ref: (el) => {
                  thumbRefs.current[idx] = el;
                },
                type: 'button',
                onClick: () => setSlideIdx(idx),
                title: sl.title,
                className: `shrink-0 w-36 sm:w-44 group rounded-xl overflow-hidden border transition-all duration-200 text-left bg-white ${
                  isActive
                    ? 'ring-2 ring-[#FFC400] border-[#FFC400] shadow-md'
                    : 'border-slate-200 opacity-80 hover:opacity-100 hover:border-slate-300'
                }`,
              },
              h('img', { src: sl.img, alt: `Slide ${sl.num}`, className: 'w-full aspect-video object-cover block', loading: 'lazy' }),
              h(
                'div',
                {
                  className: `px-2 py-1 text-[10.5px] font-bold text-center tabular-nums whitespace-nowrap ${
                    isActive ? 'bg-[#0B1120] text-[#FFC400]' : 'bg-slate-50 text-slate-600'
                  }`,
                },
                `${String(sl.num).padStart(2, '0')} / ${String(slides.length).padStart(2, '0')}`
              )
            );
          })
        ),
        h(
          'button',
          {
            type: 'button',
            'aria-label': 'Slide tiếp theo',
            title: 'Slide tiếp theo (Phím →)',
            onClick: () => setSlideIdx((i) => (i + 1) % slides.length),
            className:
              'w-9 h-9 rounded-full glossy-black bg-[#0B1120] text-[#FFC400] hover:bg-[#1E293B] border border-[#FFC400] shadow-md flex items-center justify-center text-xl leading-none font-bold shrink-0 transition-transform duration-200 hover:scale-105',
          },
          '›'
        )
      )
    ),

    // FULLSCREEN LIGHTBOX MODAL FOR SLIDE PRESENTATION
    zoomOpen &&
      h(
        'div',
        {
          onClick: () => setZoomOpen(false),
          className: 'fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-xs flex flex-col items-center justify-center p-4 sm:p-8 no-print',
        },
        h(
          'div',
          {
            onClick: (e) => e.stopPropagation(),
            className: 'w-full max-w-6xl space-y-3',
          },
          h(
            'div',
            { className: 'flex items-center justify-between text-white text-xs sm:text-sm' },
            h('div', { className: 'font-extrabold' }, `Slide ${currentSlide.num} / ${slides.length} — ${currentSlide.title}`),
            h(
              'div',
              { className: 'flex items-center gap-2' },
              h('button', { type: 'button', onClick: () => setSlideIdx((i) => (i - 1 + slides.length) % slides.length), className: 'px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 font-bold' }, '← Trước'),
              h('button', { type: 'button', onClick: () => setSlideIdx((i) => (i + 1) % slides.length), className: 'px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 font-bold' }, 'Sau →'),
              h('button', { type: 'button', onClick: () => setZoomOpen(false), className: 'px-3 py-1.5 rounded-lg bg-[#FFC400] text-[#0F172A] font-extrabold' }, 'Đóng ✕')
            )
          ),
          h('img', {
            src: currentSlide.img,
            alt: currentSlide.title,
            className: 'w-full max-h-[82vh] object-contain rounded-2xl shadow-2xl border border-white/15 bg-white',
          })
        )
      ),

    // 4 INTERACTIVE SVG FLOW DIAGRAMS (BG8)
    h(
      'div',
      { className: 'bg-white rounded-2xl p-5 border border-slate-200/90 shadow-xs space-y-4' },
      h(
        'div',
        { className: 'flex flex-wrap items-center justify-between gap-3' },
        h(
          'div',
          null,
          h('h3', { className: 'text-sm font-extrabold text-[#0F172A]' }, 'Bộ 4 Sơ đồ Luồng Xử lý Chuẩn (BG8 — Trực quan hóa SVG sắc nét)'),
          h('p', { className: 'text-xs text-slate-500 mt-0.5' }, 'Chọn từng sơ đồ để xem rõ nhánh Lỗi dữ liệu, nhánh Human-in-the-loop, nhánh Từ chối bảo mật và Swimlane 4 làn.')
        ),
        h(
          'div',
          { className: 'inline-flex flex-wrap rounded-xl bg-slate-100 p-1 text-xs font-bold gap-1' },
          diagramTabs.map(([id, lbl]) =>
            h(
              'button',
              {
                key: id,
                type: 'button',
                onClick: () => setActiveDiagram(id),
                className: `px-3 py-1.5 rounded-lg whitespace-nowrap transition-all ${activeDiagram === id ? 'glossy-black bg-[#0B1120] text-[#FFC400] shadow-xs' : 'text-slate-600 hover:text-[#0F172A]'}`,
              },
              lbl
            )
          )
        )
      ),
      h(
        'div',
        { className: 'overflow-x-auto bg-[#F8FAFC] rounded-2xl p-4 border border-slate-200/80' },
        h('div', { style: { minWidth: '920px' } }, h(FlowDiagramSvg, { diagramId: activeDiagram }))
      ),
      // 2 Real-Data Simulations (BG8)
      h(
        'div',
        { className: 'grid grid-cols-1 lg:grid-cols-2 gap-4 pt-1' },
        h(
          'div',
          { className: 'rounded-xl p-4 bg-emerald-50/60 border border-emerald-200 space-y-1.5' },
          h('div', { className: 'text-xs font-extrabold text-emerald-900' }, 'Kịch bản 1 (Bình thường) · Z19 Tân Thuận mưa chiều 06/10/2025 (B5: 15h–18h)'),
          h('p', { className: 'text-xs text-slate-700 leading-relaxed' }, 'Thứ Hai có mưa to ', h('strong', null, '23,6 mm'), ' lúc 15h tại điểm ngập nặng Z19. LightGBM dự báo ', h('strong', null, '88,6 yêu cầu (100%)'), ' → cần 43,2 TX vs nền 39,1 TX → ', h('strong', { className: 'text-emerald-800' }, 'Tự động duyệt +5 tài xế (<= 15 TX)'), '. Khung 15h–16h đạt ', h('strong', null, '0% thiếu xe'), ', cả ca hoàn thành ', h('strong', null, '86,96%'), ' (ETA 3,4–4,7p).')
        ),
        h(
          'div',
          { className: 'rounded-xl p-4 bg-amber-50/70 border border-amber-300 space-y-1.5' },
          h('div', { className: 'text-xs font-extrabold text-amber-950' }, 'Kịch bản 2 (Ngoại lệ) · Lỗi dữ liệu mưa Z01 & Sự kiện EV133 tan trễ 35.000 khách'),
          h('p', { className: 'text-xs text-slate-700 leading-relaxed' }, h('strong', null, '2A (Lỗi dữ liệu): '), '12/09/2024 18h Z01 trạm mưa trả NULL (thực tế 160 yêu cầu, NDR 25,0%) → kích hoạt nhánh nội suy + cảnh báo Điều phối. ', h('strong', null, '2B (Human-in-the-loop): '), '13/09/2025 EV133 tại Z01 tan 22h–23h cầu vọt 6,2× lên ', h('strong', null, '310 yêu cầu'), ', giá 1,68×, NDR ', h('strong', { className: 'text-red-700' }, '37,1%–42,3%'), ' → Trưởng ca duyệt thưởng 25k & trần mềm 1,5×.')
        )
      )
    ),

    // 5 EXECUTIVE PROPOSALS TABLE (BG9)
    h(
      'div',
      { className: 'bg-white rounded-2xl p-5 border border-slate-200/90 shadow-xs' },
      h('h3', { className: 'text-sm font-extrabold text-[#0F172A] mb-3' }, '5 Đề xuất Ưu tiên trình Ban Giám đốc (Truy vết Q1–Q8 & Thiết kế Thí điểm Nhân quả)'),
      h(
        'div',
        { className: 'overflow-x-auto' },
        h(
          'table',
          { className: 'w-full min-w-[840px] text-xs text-left border-collapse' },
          h(
            'thead',
            { className: 'bg-[#0F172A] text-white' },
            h(
              'tr',
              null,
              h('th', { className: 'py-2.5 px-3 whitespace-nowrap' }, 'Đề xuất & Truy vết BG5'),
              h('th', { className: 'py-2.5 px-3 whitespace-nowrap' }, 'Phụ trách'),
              h('th', { className: 'py-2.5 px-3' }, 'KPI mục tiêu'),
              h('th', { className: 'py-2.5 px-3 whitespace-nowrap' }, 'Kiểm chứng nhân quả'),
              h('th', { className: 'py-2.5 px-3' }, 'Tác động & Khoảng không chắc chắn')
            )
          ),
          h(
            'tbody',
            { className: 'divide-y divide-slate-100' },
            proposals.map(([act, owner, kpi, exp, imp]) =>
              h(
                'tr',
                { key: act, className: 'hover:bg-slate-50' },
                h('td', { className: 'py-2.5 px-3 font-bold text-[#0F172A] whitespace-nowrap' }, act),
                h('td', { className: 'py-2.5 px-3 text-slate-600 whitespace-nowrap' }, owner),
                h('td', { className: 'py-2.5 px-3 text-slate-700' }, kpi),
                h('td', { className: 'py-2.5 px-3 whitespace-nowrap' }, h('span', { className: 'inline-block px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-950 font-bold text-[10.5px] whitespace-nowrap' }, exp)),
                h('td', { className: 'py-2.5 px-3 font-semibold text-emerald-700 tabular-nums' }, imp)
              )
            )
          )
        )
      )
    ),

    // OPEX MONTHLY TABLE & ROI 3-SCENARIO COMPARISON (BG9)
    h(
      'div',
      { className: 'grid grid-cols-1 lg:grid-cols-12 gap-5' },
      h(
        'div',
        { className: 'lg:col-span-6 bg-white rounded-2xl p-5 border border-slate-200/90 shadow-xs space-y-3' },
        h('div', { className: 'flex items-center justify-between gap-2' }, h('h3', { className: 'text-sm font-extrabold text-[#0F172A]' }, 'Dự toán Chi phí Vận hành Cố định (OPEX / Tháng)'), h('span', { className: 'px-2.5 py-0.5 rounded-full bg-[#0F172A] text-[#FFC400] text-xs font-extrabold tabular-nums whitespace-nowrap' }, '31,6 triệu/tháng')),
        h(
          'div',
          { className: 'overflow-x-auto' },
          h(
            'table',
            { className: 'w-full min-w-[460px] text-xs text-left border-collapse' },
            h('thead', { className: 'bg-slate-50 text-slate-600 border-b border-slate-200' }, h('tr', null, h('th', { className: 'py-2 px-2.5' }, 'Hạng mục OPEX'), h('th', { className: 'py-2 px-2.5 text-right whitespace-nowrap' }, 'VNĐ / Tháng'), h('th', { className: 'py-2 px-2.5 text-right whitespace-nowrap' }, 'VNĐ / Năm'))),
            h(
              'tbody',
              { className: 'divide-y divide-slate-100' },
              opexRows.map(([item, note, mo, yr]) =>
                h(
                  'tr',
                  { key: item, className: 'hover:bg-slate-50' },
                  h('td', { className: 'py-2 px-2.5' }, h('div', { className: 'font-bold text-[#0F172A]' }, item), h('div', { className: 'text-[10.5px] text-slate-500' }, note)),
                  h('td', { className: 'py-2 px-2.5 text-right font-bold tabular-nums whitespace-nowrap text-[#0F172A]' }, mo),
                  h('td', { className: 'py-2 px-2.5 text-right tabular-nums whitespace-nowrap text-slate-600' }, yr)
                )
              ),
              h(
                'tr',
                { className: 'bg-amber-50/70 font-extrabold' },
                h('td', { className: 'py-2.5 px-2.5 text-[#0F172A]' }, 'TỔNG OPEX HỆ THỐNG CỐ ĐỊNH'),
                h('td', { className: 'py-2.5 px-2.5 text-right tabular-nums whitespace-nowrap text-[#0F172A]' }, '31.600.000 đ'),
                h('td', { className: 'py-2.5 px-2.5 text-right tabular-nums whitespace-nowrap text-[#0F172A]' }, '0,38 tỷ')
              )
            )
          )
        )
      ),
      h(
        'div',
        { className: 'lg:col-span-6 bg-white rounded-2xl p-5 border border-slate-200/90 shadow-xs space-y-3' },
        h('div', { className: 'flex items-center justify-between gap-2' }, h('h3', { className: 'text-sm font-extrabold text-[#0F172A]' }, 'Đối chiếu ROI 5 Đề xuất (đã trừ OPEX & chiết khấu -25%)'), h('span', { className: 'px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-extrabold whitespace-nowrap' }, 'Hòa vốn < 3 tháng')),
        h(
          'div',
          { className: 'overflow-x-auto' },
          h(
            'table',
            { className: 'w-full min-w-[460px] text-xs text-left border-collapse' },
            h('thead', { className: 'bg-slate-50 text-slate-600 border-b border-slate-200' }, h('tr', null, h('th', { className: 'py-2 px-2.5 whitespace-nowrap' }, 'Kịch bản'), h('th', { className: 'py-2 px-2.5 text-right whitespace-nowrap' }, 'Net Rev'), h('th', { className: 'py-2 px-2.5 text-right whitespace-nowrap' }, 'Thưởng'), h('th', { className: 'py-2 px-2.5 text-right whitespace-nowrap' }, 'OPEX'), h('th', { className: 'py-2 px-2.5 text-right whitespace-nowrap' }, 'Lãi ròng'), h('th', { className: 'py-2 px-2.5 text-right whitespace-nowrap' }, 'ROI'))),
            h(
              'tbody',
              { className: 'divide-y divide-slate-100' },
              roiScenarios.map(([sc, rev, inc, op, net, roi], idx) =>
                h(
                  'tr',
                  { key: sc, className: idx === 1 ? 'bg-emerald-50/70 font-bold' : 'hover:bg-slate-50' },
                  h('td', { className: 'py-2.5 px-2.5 font-bold text-[#0F172A] whitespace-nowrap' }, sc),
                  h('td', { className: 'py-2.5 px-2.5 text-right tabular-nums whitespace-nowrap text-emerald-700 font-bold' }, rev),
                  h('td', { className: 'py-2.5 px-2.5 text-right tabular-nums whitespace-nowrap text-slate-600' }, inc),
                  h('td', { className: 'py-2.5 px-2.5 text-right tabular-nums whitespace-nowrap text-slate-600' }, op),
                  h('td', { className: 'py-2.5 px-2.5 text-right tabular-nums whitespace-nowrap text-[#0F172A] font-extrabold' }, net),
                  h('td', { className: 'py-2.5 px-2.5 text-right tabular-nums whitespace-nowrap' }, h('span', { className: 'px-2 py-0.5 rounded-full bg-[#0F172A] text-[#FFC400] font-extrabold text-[11px]' }, roi))
                )
              )
            )
          )
        ),
        h('p', { className: 'text-[11px] text-slate-500 leading-relaxed' }, 'Chưa tính khoản tiết kiệm tuyển mới tài xế (+0,35 đến +0,50 tỷ/năm từ ĐX3). Riêng ĐX1 đạt ROI biến đổi 1,41× – 1,69× – 1,98× trên Doanh thu nền Be TP.HCM 72,28 tỷ/năm.')
      )
    ),

    // OFFICIAL 5-MEMBER TEAM ASSIGNMENT TABLE (BG10 — Total 100%)
    h(
      'div',
      { className: 'bg-white rounded-2xl p-5 border border-slate-200/90 shadow-xs space-y-3' },
      h(
        'div',
        { className: 'flex flex-wrap items-center justify-between gap-2' },
        h(
          'div',
          null,
          h('h3', { className: 'text-sm font-extrabold text-[#0F172A]' }, 'Bảng phân công 5 Thành viên Nhóm Dự án (BG10 — Mục 1)'),
          h('p', { className: 'text-xs text-slate-500 mt-0.5' }, 'Đồng bộ 100% với báo cáo BG10_Nhat_ky_AI.md (mỗi thành viên đóng góp 20%, tổng 100%).')
        ),
        h(
          'span',
          { className: 'px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-semibold tabular-nums whitespace-nowrap' },
          '5 thành viên · Tổng 100%'
        )
      ),
      h(
        'div',
        { className: 'overflow-x-auto' },
        h(
          'table',
          { className: 'w-full min-w-[780px] font-sans text-sm text-left border-collapse' },
          h(
            'thead',
            { className: 'bg-[#0F172A] text-white' },
            h(
              'tr',
              null,
              h('th', { className: 'py-2.5 px-3 text-xs font-semibold text-center whitespace-nowrap' }, 'STT'),
              h('th', { className: 'py-2.5 px-3 text-xs font-semibold whitespace-nowrap' }, 'Họ và tên'),
              h('th', { className: 'py-2.5 px-3 text-xs font-semibold text-center whitespace-nowrap' }, 'MSSV'),
              h('th', { className: 'py-2.5 px-3 text-xs font-semibold whitespace-nowrap' }, 'Vai trò & Nhiệm vụ chính'),
              h('th', { className: 'py-2.5 px-3 text-xs font-semibold whitespace-nowrap' }, 'Hạng mục phụ trách'),
              h('th', { className: 'py-2.5 px-3 text-xs font-semibold text-right whitespace-nowrap' }, 'Đóng góp'),
              h('th', { className: 'py-2.5 px-3 text-xs font-semibold text-center whitespace-nowrap' }, 'Xác nhận')
            )
          ),
          h(
            'tbody',
            { className: 'divide-y divide-slate-100' },
            (catalog.team_members || [
              { stt: 1, name: 'Trần Đức Minh', is_leader: true, mssv: '—', role: 'Quản lý dự án & Chiến lược kinh doanh số', scope: 'BG1, BG8, BG9, BG10', share_pct: 20, status: 'Đã xác nhận (M1–M3)' },
              { stt: 2, name: 'Đào Quỳnh Trang', is_leader: false, mssv: '—', role: 'Kỹ sư Dữ liệu (Data Engineering & QA)', scope: 'BG2, BG3, dữ liệu ngoài', share_pct: 20, status: 'Đã xác nhận (M1–M3)' },
              { stt: 3, name: 'Trần Khánh An', is_leader: false, mssv: '—', role: 'Chuyên gia Mô hình hóa & AI Agent', scope: 'BG4, BG7, BG5 (Q2, Q4, Q6)', share_pct: 20, status: 'Đã xác nhận (M1–M3)' },
              { stt: 4, name: 'Đặng Thị Linh Nhi', is_leader: false, mssv: '—', role: 'Chuyên gia Phân tích Chẩn đoán & BI', scope: 'BG5 (Q1, Q3, Q5, Q7, Q8) & Dashboard BG6', share_pct: 20, status: 'Đã xác nhận (M1–M3)' },
              { stt: 5, name: 'Nguyễn Bảo Ngọc', is_leader: false, mssv: '—', role: 'Thiết kế Trực quan hóa, Sơ đồ quy trình & Thuyết trình', scope: 'BG6, BG8, BG9 Slide & kiểm định nội dung', share_pct: 20, status: 'Đã xác nhận (M1–M3)' },
            ]).map((m) =>
              h(
                'tr',
                { key: m.name, className: m.is_leader ? 'bg-amber-50/70' : 'hover:bg-slate-50' },
                h('td', { className: 'py-2.5 px-3 text-center text-sm font-medium text-slate-600 tabular-nums whitespace-nowrap' }, m.stt),
                h(
                  'td',
                  { className: 'py-2.5 px-3 text-sm font-medium text-slate-800 whitespace-nowrap' },
                  m.name,
                  m.is_leader &&
                    h(
                      'span',
                      { className: 'ml-2 px-2 py-0.5 rounded-full bg-[#0F172A] text-[#FFC400] text-[10.5px] font-semibold whitespace-nowrap' },
                      'Nhóm trưởng'
                    )
                ),
                h('td', { className: 'py-2.5 px-3 text-center text-sm font-normal text-slate-500 whitespace-nowrap' }, m.mssv || '—'),
                h('td', { className: 'py-2.5 px-3 text-sm font-normal text-slate-700 leading-relaxed' }, m.role),
                h('td', { className: 'py-2.5 px-3 text-sm font-normal text-slate-600 whitespace-nowrap' }, m.scope),
                h('td', { className: 'py-2.5 px-3 text-right text-sm font-semibold text-[#0F172A] tabular-nums whitespace-nowrap' }, `${m.share_pct}%`),
                h(
                  'td',
                  { className: 'py-2.5 px-3 text-center whitespace-nowrap' },
                  h(
                    'span',
                    { className: 'inline-block px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-medium whitespace-nowrap' },
                    m.status || 'Đã xác nhận (M1–M3)'
                  )
                )
              )
            ),
            h(
              'tr',
              { className: 'bg-slate-50 border-t border-slate-200' },
              h('td', { colSpan: 5, className: 'py-2.5 px-3 text-sm font-semibold text-[#0F172A]' }, 'Tổng cộng (5 thành viên chính thức)'),
              h('td', { className: 'py-2.5 px-3 text-right text-sm font-semibold text-[#0F172A] tabular-nums whitespace-nowrap' }, '100%'),
              h('td', { className: 'py-2.5 px-3 text-center text-xs font-medium text-emerald-700 whitespace-nowrap' }, 'Khớp 100%')
            )
          )
        )
      )
    ),

    // Deliverable Reports Center (Full 11 Deliverables BG1 - BG10 Download Cards)
    h(
      'div',
      { className: 'bg-white rounded-2xl p-5 border border-slate-200/90 shadow-xs' },
      h('h3', { className: 'text-sm font-extrabold text-[#0F172A] mb-3' }, `Trung tâm tải trọn bộ ${(catalog.deliverables_docs || []).length} Báo cáo Dự án & Nhật ký AI (BG1 – BG10)`),
      h(
        'div',
        { className: 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3' },
        (catalog.deliverables_docs || []).map((d) =>
          h(
            'a',
            {
              key: d.code,
              href: d.url || `/docs-assets/${d.file}`,
              download: d.file,
              className: 'p-3.5 rounded-xl bg-slate-50 hover:bg-amber-50 border border-slate-200 hover:border-[#FFC400] transition-all flex flex-col justify-between gap-2',
            },
            h(
              'div',
              null,
              h('div', { className: 'text-xs font-extrabold text-[#0F172A]' }, d.code),
              h('div', { className: 'text-[11px] text-slate-600 mt-0.5 leading-snug' }, d.title)
            ),
            h('div', { className: 'text-[11px] font-bold text-[#0F172A] inline-flex items-center gap-1' }, h(Icon, { name: 'download', className: 'w-3.5 h-3.5' }), `Tải tệp ${d.ext || '.md'}`)
          )
        )
      )
    )
  );
}
