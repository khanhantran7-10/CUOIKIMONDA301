import { h, Icon } from './utils.js';

const { useState } = window.React;

export const AUTH_STORAGE_KEY = 'be_ops_auth_user_v1';

export const DEMO_ACCOUNTS = {
  'admin@be.com.vn': {
    password: 'be2025',
    email: 'admin@be.com.vn',
    name: 'Nguyễn Minh Quân',
    role: 'admin',
    roleLabel: 'Giám đốc Vận hành',
    permissions: ['Xem toàn bộ 3 trang', 'Xuất báo cáo CSV & PDF', 'Nạp / chuyển Nguồn dữ liệu'],
  },
  'ops@be.com.vn': {
    password: 'be2025',
    email: 'ops@be.com.vn',
    name: 'Trần Thảo Vy',
    role: 'ops',
    roleLabel: 'Nhân viên Điều phối',
    permissions: ['Xem Dashboard 3 trang', 'Xuất kế hoạch ca CSV & PDF'],
  },
};

export function LoginGate({ onLogin }) {
  const [email, setEmail] = useState('admin@be.com.vn');
  const [password, setPassword] = useState('be2025');
  const [errMsg, setErrMsg] = useState('');

  const submitLogin = (e) => {
    e.preventDefault();
    const key = email.trim().toLowerCase();
    const acc = DEMO_ACCOUNTS[key];
    if (!acc || acc.password !== password) {
      setErrMsg('Email hoặc mật khẩu chưa đúng. Hãy dùng nút điền nhanh tài khoản demo bên dưới.');
      return;
    }
    const userPayload = {
      email: acc.email,
      name: acc.name,
      role: acc.role,
      roleLabel: acc.roleLabel,
      loggedInAt: new Date().toISOString(),
    };
    try {
      window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(userPayload));
    } catch (_) {
      // ignore storage errors
    }
    onLogin(userPayload);
  };

  const quickFill = (accKey) => {
    const acc = DEMO_ACCOUNTS[accKey];
    setEmail(acc.email);
    setPassword(acc.password);
    setErrMsg('');
  };

  return h(
    'div',
    { className: 'min-h-screen bg-[#090D16] flex items-center justify-center p-4 relative overflow-hidden' },
    // Subtle decorative radial glows
    h('div', { className: 'pointer-events-none absolute -top-32 -left-32 w-96 h-96 rounded-full bg-[#FFC400]/15 blur-3xl' }),
    h('div', { className: 'pointer-events-none absolute -bottom-32 -right-32 w-96 h-96 rounded-full bg-blue-500/15 blur-3xl' }),

    h(
      'div',
      { className: 'relative z-10 w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 bg-white rounded-3xl shadow-2xl overflow-hidden border border-slate-800' },

      // Left Brand Panel (Obsidian + Be Gold)
      h(
        'div',
        { className: 'lg:col-span-5 bg-gradient-to-br from-[#0B1120] via-[#111827] to-[#1E293B] text-white p-8 flex flex-col justify-between gap-6 border-r border-white/10' },
        h(
          'div',
          { className: 'space-y-5' },
          h(
            'div',
            { className: 'flex items-center gap-3' },
            h('div', { className: 'w-12 h-12 rounded-2xl bg-[#FFC400] text-[#0F172A] font-extrabold text-2xl flex items-center justify-center shadow-lg' }, 'be'),
            h(
              'div',
              null,
              h('div', { className: 'font-extrabold text-base tracking-tight' }, 'Be Mobility Ops'),
              h('div', { className: 'text-xs text-[#FFC400] font-semibold' }, 'Khối Vận hành Di chuyển TP.HCM')
            )
          ),
          h(
            'div',
            { className: 'space-y-2' },
            h('h1', { className: 'text-2xl font-extrabold leading-tight' }, 'Trung tâm Điều phối & Chẩn đoán Dữ liệu'),
            h('p', { className: 'text-xs text-slate-300 leading-relaxed' }, 'Hệ thống hỗ trợ ra quyết định điều phối < 2 phút dựa trên 3,6 triệu bản ghi vận hành (DA301 – Đề 05).')
          ),
          h(
            'div',
            { className: 'grid grid-cols-2 gap-2.5 pt-2' },
            [
              ['WAPE 20,67%', 'Dự báo cầu Q4/2025'],
              ['30 khu × 24h', 'Bản đồ nhiệt thời gian thực'],
              ['ETA > 8p / 1,5×', 'Ngưỡng gãy khách hủy'],
              ['5.389 tài xế', 'Phân tích sống sót KM'],
            ].map(([k, v]) =>
              h(
                'div',
                { key: k, className: 'bg-white/5 border border-white/10 rounded-xl p-2.5' },
                h('div', { className: 'text-xs font-extrabold text-[#FFC400]' }, k),
                h('div', { className: 'text-[10.5px] text-slate-300 mt-0.5' }, v)
              )
            )
          )
        ),
        h(
          'div',
          { className: 'text-[11px] text-slate-400 border-t border-slate-700/80 pt-4 flex items-center gap-2' },
          h(Icon, { name: 'shield', className: 'w-4 h-4 text-[#FFC400] shrink-0' }),
          'Phiên đăng nhập được lưu cục bộ (localStorage) phục vụ phân quyền & xuất báo cáo điều hành.'
        )
      ),

      // Right Login Form
      h(
        'div',
        { className: 'lg:col-span-7 p-8 sm:p-10 flex flex-col justify-center bg-white' },
        h(
          'div',
          { className: 'mb-6' },
          h('h2', { className: 'text-xl font-extrabold text-[#0F172A]' }, 'Đăng nhập hệ thống điều hành'),
          h('p', { className: 'text-xs text-slate-500 mt-1' }, 'Chọn tài khoản demo điền nhanh hoặc nhập thông tin nội bộ Be Group.')
        ),

        h(
          'form',
          { onSubmit: submitLogin, className: 'space-y-4' },
          h(
            'div',
            null,
            h('label', { className: 'block text-xs font-bold text-slate-700 mb-1.5' }, 'Email nội bộ'),
            h('input', {
              type: 'email',
              required: true,
              value: email,
              onChange: (e) => setEmail(e.target.value),
              placeholder: 'admin@be.com.vn',
              className: 'w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-medium text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#FFC400] focus:border-[#FFC400]',
            })
          ),
          h(
            'div',
            null,
            h('label', { className: 'block text-xs font-bold text-slate-700 mb-1.5' }, 'Mật khẩu'),
            h('input', {
              type: 'password',
              required: true,
              value: password,
              onChange: (e) => setPassword(e.target.value),
              placeholder: '••••••',
              className: 'w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-medium text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#FFC400] focus:border-[#FFC400]',
            })
          ),

          errMsg &&
            h('div', { className: 'p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700' }, errMsg),

          h(
            'button',
            {
              type: 'submit',
              className: 'w-full py-3 rounded-xl bg-[#FFC400] hover:bg-[#E5B000] text-[#0F172A] font-extrabold text-sm shadow-sm transition-colors flex items-center justify-center gap-2',
            },
            h(Icon, { name: 'lock', className: 'w-4 h-4' }),
            'Đăng nhập vào Dashboard'
          )
        ),

        // Quick Demo Auto-fill Buttons (For fast presentation!)
        h(
          'div',
          { className: 'mt-6 pt-5 border-t border-slate-100 space-y-2.5' },
          h('div', { className: 'text-[11px] font-bold uppercase tracking-wider text-slate-400' }, 'Điền nhanh tài khoản demo (Thuyết trình)'),
          h(
            'div',
            { className: 'grid grid-cols-1 sm:grid-cols-2 gap-2.5' },
            h(
              'button',
              {
                type: 'button',
                onClick: () => quickFill('admin@be.com.vn'),
                className: `text-left p-3 rounded-xl border transition-all ${
                  email === 'admin@be.com.vn'
                    ? 'bg-amber-50 border-[#FFC400] ring-1 ring-[#FFC400]'
                    : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                }`,
              },
              h('div', { className: 'text-xs font-extrabold text-[#0F172A]' }, 'Giám đốc Vận hành'),
              h('div', { className: 'text-xs text-slate-600 font-sans mt-0.5' }, 'admin@be.com.vn / be2025'),
              h('div', { className: 'text-[10px] text-emerald-700 font-semibold mt-1' }, 'Toàn quyền + Xuất báo cáo + Nạp DL')
            ),
            h(
              'button',
              {
                type: 'button',
                onClick: () => quickFill('ops@be.com.vn'),
                className: `text-left p-3 rounded-xl border transition-all ${
                  email === 'ops@be.com.vn'
                    ? 'bg-amber-50 border-[#FFC400] ring-1 ring-[#FFC400]'
                    : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                }`,
              },
              h('div', { className: 'text-xs font-extrabold text-[#0F172A]' }, 'Nhân viên Điều phối'),
              h('div', { className: 'text-xs text-slate-600 font-sans mt-0.5' }, 'ops@be.com.vn / be2025'),
              h('div', { className: 'text-[10px] text-slate-500 font-semibold mt-1' }, 'Xem Dashboard + Xuất kế hoạch ca')
            )
          )
        )
      )
    )
  );
}
