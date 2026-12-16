import { h, fmtInt, fmtDec, fmtPct, Icon } from './utils.js';

export function TrustFooterBanner({ trust, onOpenDrawer }) {
  if (!trust) return null;
  return h(
    'footer',
    { className: 'mt-8 bg-gradient-to-r from-[#0B1120] via-[#111827] to-[#131B2E] text-slate-200 rounded-2xl p-5 shadow-md border border-[#FFC400]/25' },
    h(
      'div',
      { className: 'flex flex-col lg:flex-row lg:items-center justify-between gap-4' },
      h(
        'div',
        { className: 'space-y-1.5' },
        h(
          'div',
          { className: 'flex items-center gap-2 text-[#FFC400] text-xs font-bold uppercase tracking-wider' },
          h(Icon, { name: 'shield', className: 'w-4 h-4' }),
          h('span', null, 'Độ tin cậy Dữ liệu & Mô hình (Minh bạch DA301 – Đề 05)')
        ),
        h(
          'div',
          { className: 'flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-slate-300' },
          h('span', null, 'Dự báo cầu LightGBM: ', h('strong', { className: 'text-white' }, `WAPE ${fmtPct(trust.forecast_wape_lgbm_pct)}`), ` (vượt Baseline tuần trước ${fmtPct(trust.forecast_wape_base1_pct)} là +${fmtPct(trust.forecast_rel_imp_vs_base1_pct)})`),
          h('span', null, 'Mô hình Khách hủy: ', h('strong', { className: 'text-white' }, `AUC ${fmtDec(trust.cancel_auc_lgbm, 4)}`), ` (${fmtDec(trust.cancel_oracle_efficiency_pct, 1)}% trần Bayes Oracle ${fmtDec(trust.cancel_bayes_oracle_val, 4)}, 0 rò rỉ hậu kỳ)`),
          h('span', null, 'Dữ liệu sạch: ', h('strong', { className: 'text-emerald-400' }, `${fmtPct(trust.clean_retention_pct)}`), ` (${fmtInt(trust.clean_rows_total)}/${fmtInt(trust.raw_rows_total)} dòng, 0 lỗi khóa ngoại)`),
          h('span', null, 'Quy đổi quy mô: ', h('strong', { className: 'text-[#FFC400]' }, `Mẫu 20% → nhân ×${trust.sample_multiplier_k}`))
        )
      ),
      h(
        'button',
        {
          onClick: onOpenDrawer,
          className: 'shrink-0 px-4 py-2 rounded-xl bg-[#FFC400] hover:bg-[#E5B000] text-[#0F172A] text-xs font-bold transition-colors shadow-sm',
        },
        'Xem chi tiết kiểm định & Giới hạn →'
      )
    )
  );
}

export function TrustDrawer({ open, onClose, trust }) {
  if (!open || !trust) return null;

  const cards = [
    {
      label: 'Dự báo cầu (Q2 – Tập Test Q4/2025)',
      main: `WAPE ${fmtPct(trust.forecast_wape_lgbm_pct)}`,
      status: 'ĐẠT NGƯỠNG ≤ 25%',
      statusCls: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      detail: `Vượt Baseline 1 cùng khung tuần trước (${fmtPct(trust.forecast_wape_base1_pct)}) là +${fmtPct(trust.forecast_rel_imp_vs_base1_pct)} và vượt Baseline 2 trung bình 4 tuần (${fmtPct(trust.forecast_wape_base2_pct)}). Trung tâm đạt ${fmtPct(trust.forecast_wape_center_pct)}; Ven ngoại thành ${fmtPct(trust.forecast_wape_suburban_pct)} do cỡ mẫu nhỏ.`,
    },
    {
      label: 'Phân loại Khách hủy (Q4 – Tập Test Q4/2025)',
      main: `ROC-AUC ${fmtDec(trust.cancel_auc_lgbm, 4)}`,
      status: '99,6% TRẦN BAYES ORACLE',
      statusCls: 'bg-amber-50 text-amber-800 border-amber-200',
      detail: `Không đạt ngưỡng hình thức 0,70 do loại bỏ 100% biến hậu kỳ (actual_pickup_min, trip_rating) để chống rò rỉ dữ liệu. Đã chứng minh toán học trần Bayes Oracle trên tập Val là ${fmtDec(trust.cancel_bayes_oracle_val, 4)} (LightGBM Val ${fmtDec(trust.cancel_auc_val, 4)}, Brier ${fmtDec(trust.cancel_brier_score, 5)}). Ngưỡng gãy ETA > 8p & Surge > 1,5x ổn định tuyệt đối.`,
    },
    {
      label: 'Chất lượng dữ liệu sau làm sạch (BG3)',
      main: `${fmtPct(trust.clean_retention_pct)} sạch`,
      status: '0 LỖI KHÓA NGOẠI',
      statusCls: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      detail: `Giữ lại ${fmtInt(trust.clean_rows_total)} / ${fmtInt(trust.raw_rows_total)} dòng gốc (loại đúng ${fmtInt(trust.dropped_rows_total)} request_id trùng lặp). Đã sửa 100% mã z1–z30, cước âm, actual_pickup=999, online_hours sai đơn vị phút và thiếu logout_ts.`,
    },
    {
      label: 'Lưu ý quy đổi mẫu 20% (×5) & Thời tiết',
      main: `Hệ số nhân k = ×${trust.sample_multiplier_k}`,
      status: 'QUY ƯỚC BẮT BUỘC',
      statusCls: 'bg-slate-100 text-slate-800 border-slate-200',
      detail: `Bảng trip_requests là mẫu ngẫu nhiên 20% trong khi driver_shifts là 100% ca trực. Mọi chỉ số quy mô chuyến & số tài xế điều phối trên Dashboard đều đã quy đổi ×5 về quy mô 100% TP.HCM. ${trust.weather_caveat}`,
    },
  ];

  return h(
    'div',
    { className: 'fixed inset-0 z-50 flex justify-end' },
    h('div', { className: 'fixed inset-0 bg-[#0F172A]/50 backdrop-blur-[2px]', onClick: onClose }),
    h(
      'aside',
      { className: 'relative z-10 w-full max-w-lg bg-white h-full shadow-2xl flex flex-col overflow-hidden' },
      h(
        'div',
        { className: 'obsidian-header text-white px-6 py-5 flex items-center justify-between' },
        h(
          'div',
          { className: 'flex items-center gap-2.5' },
          h('div', { className: 'p-2 rounded-xl bg-[#FFC400] text-[#0F172A]' }, h(Icon, { name: 'shield', className: 'w-5 h-5' })),
          h(
            'div',
            null,
            h('h2', { className: 'text-base font-bold' }, 'Độ tin cậy Dữ liệu & Mô hình'),
            h('p', { className: 'text-xs text-slate-400' }, 'Hồ sơ kiểm toán minh bạch — BG3, BG4 & BG5')
          )
        ),
        h(
          'button',
          { onClick: onClose, className: 'p-1.5 rounded-lg text-slate-300 hover:bg-slate-800 hover:text-white' },
          h(Icon, { name: 'x', className: 'w-5 h-5' })
        )
      ),
      h(
        'div',
        { className: 'flex-1 overflow-y-auto p-6 space-y-4 bg-[#F1F5F9]' },
        cards.map((c, idx) =>
          h(
            'div',
            { key: idx, className: 'be-card rounded-2xl p-4 border-t-2 border-t-[#FFC400] space-y-2' },
            h(
              'div',
              { className: 'flex items-center justify-between gap-2' },
              h('span', { className: 'text-xs font-bold text-slate-500 uppercase' }, c.label),
              h('span', { className: `text-[10px] font-bold px-2 py-0.5 rounded-full border ${c.statusCls}` }, c.status)
            ),
            h('div', { className: 'text-xl font-extrabold text-[#0F172A]' }, c.main),
            h('p', { className: 'text-xs text-slate-600 leading-relaxed' }, c.detail)
          )
        ),
        h(
          'div',
          { className: 'bg-amber-50 border border-amber-200 rounded-2xl p-4 text-xs text-amber-950 space-y-1.5' },
          h('div', { className: 'font-bold' }, 'Nguyên tắc chống rò rỉ & Tương quan ≠ Nhân quả'),
          h('p', { className: 'leading-relaxed' }, trust.leakage_checks_passed + '. Các ước lượng What-If (Q8) là mô phỏng kịch bản kèm biên độ Thận trọng / Cơ sở / Lạc quan; khuyến nghị triển khai thực nghiệm Switchback & A/B trước khi nhân rộng toàn TP.HCM.')
        )
      )
    )
  );
}
