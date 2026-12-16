import { h, Icon } from './utils.js';

const { useEffect, useRef, useState } = window.React;

export function ExportMenu({ activeTab, onExportCsv, onPrintPdf }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    const onDocClick = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const csvDesc = {
    page1: 'Bảng kế hoạch điều phối tài xế ngày đang chọn',
    page2: 'Bảng chẩn đoán Mưa/Điểm ngập & Hủy chuyến',
    page3: 'Bảng Cohort giữ chân tài xế theo tháng (2024–2025)',
  }[activeTab];

  return h(
    'div',
    { ref: wrapRef, className: 'relative no-print' },
    h(
      'button',
      {
        type: 'button',
        onClick: () => setOpen((v) => !v),
        className: 'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-slate-100 border border-white/15 text-xs font-semibold whitespace-nowrap transition-colors',
      },
      h(Icon, { name: 'download', className: 'w-3.5 h-3.5 text-[#FFC400]' }),
      h('span', { className: 'hidden sm:inline' }, 'Xuất báo cáo'),
      h('span', { className: 'text-[10px] text-slate-300 ml-0.5' }, '▾')
    ),
    open &&
      h(
        'div',
        { className: 'absolute right-0 mt-2 w-72 bg-white rounded-2xl shadow-xl border border-slate-200 p-2 z-50 space-y-1' },
        h(
          'button',
          {
            type: 'button',
            onClick: () => {
              setOpen(false);
              onExportCsv();
            },
            className: 'w-full text-left p-2.5 rounded-xl hover:bg-slate-50 flex items-start gap-2.5 transition-colors',
          },
          h('div', { className: 'p-1.5 rounded-lg bg-emerald-50 text-emerald-700 mt-0.5' }, h(Icon, { name: 'download', className: 'w-4 h-4' })),
          h(
            'div',
            null,
            h('div', { className: 'text-xs font-bold text-[#0F172A]' }, 'Xuất CSV (UTF-8-SIG)'),
            h('div', { className: 'text-[11px] text-slate-500 mt-0.5' }, csvDesc)
          )
        ),
        h(
          'button',
          {
            type: 'button',
            onClick: () => {
              setOpen(false);
              onPrintPdf();
            },
            className: 'w-full text-left p-2.5 rounded-xl hover:bg-slate-50 flex items-start gap-2.5 transition-colors',
          },
          h('div', { className: 'p-1.5 rounded-lg bg-amber-50 text-amber-800 mt-0.5' }, h(Icon, { name: 'printer', className: 'w-4 h-4' })),
          h(
            'div',
            null,
            h('div', { className: 'text-xs font-bold text-[#0F172A]' }, 'Xuất PDF / In báo cáo điều hành'),
            h('div', { className: 'text-[11px] text-slate-500 mt-0.5' }, 'Bản in sạch ẩn Sidebar, kèm ngày giờ & người xuất')
          )
        )
      )
  );
}
