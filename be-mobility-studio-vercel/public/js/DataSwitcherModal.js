import {
  h,
  Icon,
  parseDelimitedText,
  buildCustomDatasetFromRows,
  SAMPLE_PASTE_CSV,
} from './utils.js';

const { useMemo, useState } = window.React;

export function DataSwitcherModal({ open, onClose, baseData, activeSourceMode, activeSourceLabel, user, onApplyDataset, onRestoreDefault }) {
  const [tab, setTab] = useState('default'); // 'default' | 'paste' | 'upload'
  const [pasteText, setPasteText] = useState('');
  const [uploadName, setUploadName] = useState('');
  const [uploadRows, setUploadRows] = useState(null);
  const [uploadHeaders, setUploadHeaders] = useState([]);
  const [uploadRawJson, setUploadRawJson] = useState(null);
  const [errMsg, setErrMsg] = useState('');

  const canModifyData = user?.role === 'admin';

  const parsedPaste = useMemo(() => {
    if (!pasteText.trim()) return { headers: [], rows: [] };
    return parseDelimitedText(pasteText);
  }, [pasteText]);

  if (!open) return null;

  const handleApplyPaste = () => {
    setErrMsg('');
    try {
      if (parsedPaste.rows.length === 0) {
        setErrMsg('Chưa có dữ liệu hợp lệ. Hãy dán ít nhất 1 dòng tiêu đề và 1 dòng dữ liệu CSV/TSV.');
        return;
      }
      const next = buildCustomDatasetFromRows(parsedPaste.rows, baseData, 'Dán CSV/TSV');
      onApplyDataset(next);
      onClose();
    } catch (e) {
      setErrMsg(e.message || String(e));
    }
  };

  const handleFileChange = (e) => {
    setErrMsg('');
    setUploadRows(null);
    setUploadRawJson(null);
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadName(file.name);

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const text = String(reader.result || '');
        if (file.name.toLowerCase().endsWith('.json')) {
          const obj = JSON.parse(text);
          if (Array.isArray(obj)) {
            setUploadHeaders(Object.keys(obj[0] || {}));
            setUploadRows(obj);
          } else if (obj && obj.overview && obj.dispatch) {
            setUploadRawJson(obj);
          } else {
            throw new Error('File JSON cần là mảng các bản ghi (chứa zone_id, total_requests...) hoặc gói JSON chuẩn của Be Dashboard.');
          }
        } else {
          const parsed = parseDelimitedText(text);
          if (parsed.rows.length === 0) throw new Error('File CSV không có dòng dữ liệu hợp lệ.');
          setUploadHeaders(parsed.headers);
          setUploadRows(parsed.rows);
        }
      } catch (err) {
        setErrMsg(err.message || String(err));
      }
    };
    reader.readAsText(file, 'UTF-8');
  };

  const handleApplyUpload = () => {
    setErrMsg('');
    try {
      if (uploadRawJson) {
        onApplyDataset({
          ...baseData,
          ...uploadRawJson,
          sourceMode: 'CUSTOM',
          sourceLabel: `Tải lên: ${uploadName}`,
        });
        onClose();
        return;
      }
      if (!uploadRows || uploadRows.length === 0) {
        setErrMsg('Hãy chọn tệp .csv hoặc .json trước khi áp dụng.');
        return;
      }
      const next = buildCustomDatasetFromRows(uploadRows, baseData, `File ${uploadName}`);
      onApplyDataset(next);
      onClose();
    } catch (e) {
      setErrMsg(e.message || String(e));
    }
  };

  const renderPreviewTable = (headers, rows) => {
    if (!rows || rows.length === 0) return null;
    const cols = headers.slice(0, 8);
    const sample = rows.slice(0, 5);
    return h(
      'div',
      { className: 'space-y-1.5' },
      h(
        'div',
        { className: 'flex items-center justify-between text-[11px] font-semibold text-slate-600' },
        h('span', null, `Xem trước 5 dòng đầu (tổng phát hiện: ${rows.length} dòng · ${headers.length} cột)`),
        headers.length > 8 && h('span', { className: 'text-slate-400' }, `Hiển thị 8/${headers.length} cột`)
      ),
      h(
        'div',
        { className: 'overflow-x-auto border border-slate-200 rounded-xl' },
        h(
          'table',
          { className: 'w-full text-[11px] text-left border-collapse' },
          h(
            'thead',
            { className: 'bg-slate-100 text-slate-600' },
            h('tr', null, cols.map((c) => h('th', { key: c, className: 'py-1.5 px-2.5 font-bold whitespace-nowrap' }, c)))
          ),
          h(
            'tbody',
            { className: 'divide-y divide-slate-100 bg-white' },
            sample.map((r, i) =>
              h(
                'tr',
                { key: i },
                cols.map((c) => h('td', { key: c, className: 'py-1.5 px-2.5 whitespace-nowrap text-slate-700' }, String(r[c] ?? '')))
              )
            )
          )
        )
      )
    );
  };

  return h(
    'div',
    { className: 'fixed inset-0 z-50 flex items-center justify-center p-4 no-print' },
    h('div', { className: 'fixed inset-0 bg-[#0F172A]/60 backdrop-blur-[2px]', onClick: onClose }),
    h(
      'div',
      { className: 'relative z-10 w-full max-w-3xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]' },

      // Header
      h(
        'div',
        { className: 'bg-[#0F172A] text-white px-6 py-4 flex items-center justify-between' },
        h(
          'div',
          { className: 'flex items-center gap-3' },
          h('div', { className: 'p-2 rounded-xl bg-[#FFC400] text-[#0F172A]' }, h(Icon, { name: 'database', className: 'w-5 h-5' })),
          h(
            'div',
            null,
            h('h2', { className: 'text-base font-extrabold' }, 'Quản lý Nguồn dữ liệu (Data Switcher)'),
            h('p', { className: 'text-xs text-slate-400' }, `Đang kích hoạt: ${activeSourceLabel}`)
          )
        ),
        h(
          'button',
          { onClick: onClose, className: 'p-1.5 rounded-lg text-slate-300 hover:bg-slate-800 hover:text-white' },
          h(Icon, { name: 'x', className: 'w-5 h-5' })
        )
      ),

      // Role notice if ops
      !canModifyData &&
        h(
          'div',
          { className: 'px-6 py-2.5 bg-amber-50 border-b border-amber-200 text-xs text-amber-900 font-medium' },
          'Tài khoản Nhân viên Điều phối (ops@be.com.vn) chỉ có quyền xem nguồn dữ liệu. Đăng nhập Giám đốc Vận hành (admin@be.com.vn) để nạp dữ liệu tùy chỉnh.'
        ),

      // Tabs
      h(
        'div',
        { className: 'px-6 pt-4 border-b border-slate-200 flex flex-wrap gap-2 bg-slate-50' },
        [
          ['default', '1. Dữ liệu mẫu chuẩn Be 3,6M'],
          ['paste', '2. Dán dữ liệu (Paste CSV/TSV)'],
          ['upload', '3. Tải file .CSV / .JSON'],
        ].map(([k, lbl]) =>
          h(
            'button',
            {
              key: k,
              onClick: () => {
                setTab(k);
                setErrMsg('');
              },
              className: `px-4 py-2.5 text-xs font-bold rounded-t-xl border-b-2 transition-all ${
                tab === k
                  ? 'border-[#FFC400] bg-white text-[#0F172A]'
                  : 'border-transparent text-slate-500 hover:text-[#0F172A]'
              }`,
            },
            lbl
          )
        )
      ),

      // Body
      h(
        'div',
        { className: 'p-6 overflow-y-auto space-y-4 flex-1' },

        // TAB 1: Standard Be 3.6M Dataset
        tab === 'default' &&
          h(
            'div',
            { className: 'space-y-4' },
            h(
              'div',
              { className: 'p-4 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-2' },
              h(
                'div',
                { className: 'flex items-center justify-between' },
                h('span', { className: 'text-sm font-extrabold text-emerald-900' }, 'Bộ dữ liệu chuẩn Be Group TP.HCM (BG3–BG5)'),
                h('span', { className: 'text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-600 text-white' }, activeSourceMode === 'DEFAULT' ? 'Đang sử dụng' : 'Sẵn sàng khôi phục')
              ),
              h('p', { className: 'text-xs text-emerald-800 leading-relaxed' }, 'Gồm 2.051.473 yêu cầu đặt xe sạch (mẫu 20%, quy đổi 100% = 10.257.365 đơn), 30 khu vực × 24 giờ, dự báo LightGBM Q4/2025 (WAPE 20,67%) và 5.389 tài xế mới (Kaplan-Meier).')
            ),
            h(
              'div',
              { className: 'flex justify-end' },
              h(
                'button',
                {
                  type: 'button',
                  disabled: activeSourceMode === 'DEFAULT',
                  onClick: () => {
                    onRestoreDefault();
                    onClose();
                  },
                  className: `px-5 py-2.5 rounded-xl text-xs font-extrabold transition-colors ${
                    activeSourceMode === 'DEFAULT'
                      ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                      : 'bg-[#0F172A] hover:bg-[#1E293B] text-[#FFC400]'
                  }`,
                },
                'Khôi phục dữ liệu chuẩn Be 3,6M'
              )
            )
          ),

        // TAB 2: Paste CSV/TSV
        tab === 'paste' &&
          h(
            'div',
            { className: 'space-y-3' },
            h(
              'div',
              { className: 'flex flex-wrap items-center justify-between gap-2' },
              h('p', { className: 'text-xs text-slate-600' }, 'Dán bảng trực tiếp từ Excel / Google Sheets (phân tách bằng Tab hoặc dấu phẩy, có cột ', h('code', { className: 'bg-slate-100 px-1 rounded' }, 'zone_id'), ', ', h('code', { className: 'bg-slate-100 px-1 rounded' }, 'total_requests'), ', ', h('code', { className: 'bg-slate-100 px-1 rounded' }, 'no_driver'), '...).'),
              h(
                'button',
                {
                  type: 'button',
                  onClick: () => {
                    setPasteText(SAMPLE_PASTE_CSV);
                    setErrMsg('');
                  },
                  className: 'px-3 py-1.5 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-950 text-xs font-bold',
                },
                'Tải mẫu dán thử (12 dòng)'
              )
            ),
            h('textarea', {
              rows: 6,
              value: pasteText,
              onChange: (e) => {
                setPasteText(e.target.value);
                setErrMsg('');
              },
              placeholder: 'date,zone_id,hour,bucket_3h,service,is_rain,is_event,total_requests,completed,rider_cancels,driver_cancels,no_driver,additional_drivers\n2025-10-01,Z13,18,B6,beBike,1,0,185,128,16,7,34,38',
              className: 'w-full rounded-xl border border-slate-300 p-3 text-xs font-mono text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#FFC400]',
            }),
            renderPreviewTable(parsedPaste.headers, parsedPaste.rows),
            errMsg && h('div', { className: 'p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700' }, errMsg),
            h(
              'div',
              { className: 'flex justify-end gap-2 pt-2' },
              h('button', { type: 'button', onClick: () => setPasteText(''), className: 'px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700' }, 'Xóa ô nhập'),
              h(
                'button',
                {
                  type: 'button',
                  disabled: !canModifyData || !pasteText.trim(),
                  onClick: handleApplyPaste,
                  className: `px-5 py-2 rounded-xl text-xs font-extrabold transition-colors ${
                    canModifyData && pasteText.trim()
                      ? 'bg-[#FFC400] hover:bg-[#E5B000] text-[#0F172A]'
                      : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                  }`,
                },
                'Áp dụng dữ liệu đã dán'
              )
            )
          ),

        // TAB 3: Upload .CSV / .JSON
        tab === 'upload' &&
          h(
            'div',
            { className: 'space-y-4' },
            h(
              'label',
              { className: 'flex flex-col items-center justify-center p-8 border-2 border-dashed border-slate-300 hover:border-[#FFC400] rounded-2xl bg-slate-50 cursor-pointer transition-colors text-center gap-2' },
              h(Icon, { name: 'upload', className: 'w-8 h-8 text-slate-400' }),
              h('div', { className: 'text-sm font-bold text-[#0F172A]' }, uploadName ? `Đã chọn: ${uploadName}` : 'Nhấn để chọn tệp .CSV hoặc .JSON từ máy tính'),
              h('div', { className: 'text-xs text-slate-500' }, 'Hỗ trợ CSV/TSV chuẩn UTF-8 (có cột zone_id, total_requests...) hoặc tệp JSON xuất từ hệ thống.'),
              h('input', { type: 'file', accept: '.csv,.tsv,.json,.txt', onChange: handleFileChange, className: 'hidden' })
            ),
            uploadRawJson &&
              h('div', { className: 'p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800' }, 'Đã nhận diện gói dữ liệu JSON chuẩn của Be Dashboard — sẵn sàng áp dụng!'),
            renderPreviewTable(uploadHeaders, uploadRows),
            errMsg && h('div', { className: 'p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700' }, errMsg),
            h(
              'div',
              { className: 'flex justify-end pt-2' },
              h(
                'button',
                {
                  type: 'button',
                  disabled: !canModifyData || (!uploadRawJson && (!uploadRows || uploadRows.length === 0)),
                  onClick: handleApplyUpload,
                  className: `px-5 py-2.5 rounded-xl text-xs font-extrabold transition-colors ${
                    canModifyData && (uploadRawJson || (uploadRows && uploadRows.length > 0))
                      ? 'bg-[#FFC400] hover:bg-[#E5B000] text-[#0F172A]'
                      : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                  }`,
                },
                'Áp dụng tệp dữ liệu lên toàn bộ 3 trang'
              )
            )
          )
      )
    )
  );
}
