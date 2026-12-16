import { h, fmtInt, fmtPct, fmtDec, Icon } from './utils.js';

function BeCoPilotIllustration() {
  return h(
    'div',
    { className: 'relative flex flex-col items-center justify-center select-none' },
    h(
      'div',
      { className: 'relative w-[340px] sm:w-[370px] h-[258px] flex items-center justify-center' },
      // Background radar rings & HCMC dispatch satellite nodes (kept cleanly outside the portrait)
      h(
        'svg',
        {
          viewBox: '0 0 370 258',
          className: 'absolute inset-0 w-full h-full pointer-events-none',
          fill: 'none',
          xmlns: 'http://www.w3.org/2000/svg',
        },
        // Soft gold halo & dashed orbital radar rings on Obsidian backdrop
        h('circle', { cx: 185, cy: 128, r: 114, fill: '#FFC400', opacity: 0.08 }),
        h('circle', { cx: 185, cy: 128, r: 104, stroke: '#FFC400', strokeWidth: 1.8, strokeDasharray: '6 6', opacity: 0.55 }),

        // Radar links to outer HCMC dispatch zones
        h('line', { x1: 185, y1: 128, x2: 314, y2: 72, stroke: '#FFC400', strokeWidth: 1.5, opacity: 0.35 }),
        h('line', { x1: 185, y1: 128, x2: 56, y2: 88, stroke: '#FFC400', strokeWidth: 1.5, opacity: 0.35 }),
        h('line', { x1: 185, y1: 128, x2: 318, y2: 176, stroke: '#FFC400', strokeWidth: 1.5, opacity: 0.35 }),
        h('line', { x1: 185, y1: 128, x2: 52, y2: 184, stroke: '#FFC400', strokeWidth: 1.5, opacity: 0.35 }),

        // Z13 (Top-Right Hotspot)
        h('circle', { cx: 314, cy: 72, r: 19, stroke: '#EF4444', strokeWidth: 1.5, opacity: 0.45 }),
        h('circle', { cx: 314, cy: 72, r: 12, fill: '#EF4444' }),
        h('text', { x: 314, y: 76, textAnchor: 'middle', fill: '#FFFFFF', fontSize: 9.5, fontWeight: 800 }, 'Z13'),

        // Z01 (Top-Left Central)
        h('circle', { cx: 56, cy: 88, r: 12, fill: '#FFC400' }),
        h('text', { x: 56, y: 92, textAnchor: 'middle', fill: '#090D16', fontSize: 9.5, fontWeight: 800 }, 'Z01'),

        // Z21 (Bottom-Right Flood Hotspot)
        h('circle', { cx: 318, cy: 176, r: 12, fill: '#F97316' }),
        h('text', { x: 318, y: 180, textAnchor: 'middle', fill: '#FFFFFF', fontSize: 9.5, fontWeight: 800 }, 'Z21'),

        // Z29 (Bottom-Left Suburban Hotspot)
        h('circle', { cx: 52, cy: 184, r: 12, fill: '#10B981' }),
        h('text', { x: 52, y: 188, textAnchor: 'middle', fill: '#FFFFFF', fontSize: 9.5, fontWeight: 800 }, 'Z29')
      ),

      // Central Be Driver Mascot Portrait (unobstructed face & helmet)
      h('img', {
        src: '/images/be-mascot.jpg',
        alt: 'Trợ lý Be AI',
        className: 'relative z-10 w-44 h-44 sm:w-48 sm:h-48 rounded-full object-cover object-top ring-4 ring-[#FFC400] shadow-2xl bg-white',
      }),

      // Top-Left Verified Satellite Pill
      h(
        'div',
        {
          className:
            'absolute top-1 left-1 z-20 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#090D16]/90 border border-white/15 shadow-md text-[11px] font-bold text-white whitespace-nowrap tabular-nums backdrop-blur-xs',
        },
        h('span', { className: 'w-2.5 h-2.5 rounded-full bg-emerald-400 shrink-0' }),
        'WAPE 20,7% ✓'
      ),

      // Bottom-Right Verified Satellite Pill
      h(
        'div',
        {
          className:
            'absolute bottom-0 right-1 z-20 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#090D16]/90 border border-white/15 shadow-md text-[11px] font-bold text-white whitespace-nowrap tabular-nums backdrop-blur-xs',
        },
        h('span', { className: 'w-2.5 h-2.5 rounded-full bg-[#FFC400] shrink-0' }),
        '30/30 Test AI ✓'
      )
    ),
    h(
      'div',
      { className: 'mt-2.5 inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 border border-white/15 text-white text-xs font-bold shadow-md backdrop-blur-xs' },
      h('span', { className: 'w-2 h-2 rounded-full bg-[#FFC400] animate-pulse' }),
      'Be Co-Pilot • Trợ lý Điều phối'
    )
  );
}

const DEFAULT_TEAM_MEMBERS = [
  {
    stt: 1,
    name: 'Trần Đức Minh',
    is_leader: true,
    mssv: '—',
    role: 'Quản lý dự án & Chiến lược kinh doanh số',
    scope: 'BG1, BG8, BG9, BG10',
    share_pct: 20,
    status: 'Đã xác nhận (M1–M3)',
  },
  {
    stt: 2,
    name: 'Đào Quỳnh Trang',
    is_leader: false,
    mssv: '—',
    role: 'Kỹ sư Dữ liệu (Data Engineering & QA)',
    scope: 'BG2, BG3, dữ liệu ngoài',
    share_pct: 20,
    status: 'Đã xác nhận (M1–M3)',
  },
  {
    stt: 3,
    name: 'Trần Khánh An',
    is_leader: false,
    mssv: '—',
    role: 'Chuyên gia Mô hình hóa & AI Agent',
    scope: 'BG4, BG7, BG5 (Q2, Q4, Q6)',
    share_pct: 20,
    status: 'Đã xác nhận (M1–M3)',
  },
  {
    stt: 4,
    name: 'Đặng Thị Linh Nhi',
    is_leader: false,
    mssv: '—',
    role: 'Chuyên gia Phân tích Chẩn đoán & BI',
    scope: 'BG5 (Q1, Q3, Q5, Q7, Q8) & Dashboard BG6',
    share_pct: 20,
    status: 'Đã xác nhận (M1–M3)',
  },
  {
    stt: 5,
    name: 'Nguyễn Bảo Ngọc',
    is_leader: false,
    mssv: '—',
    role: 'Thiết kế Trực quan hóa, Sơ đồ quy trình & Thuyết trình',
    scope: 'BG6, BG8, BG9 Slide & kiểm định nội dung',
    share_pct: 20,
    status: 'Đã xác nhận (M1–M3)',
  },
];

export function StudioHome({ catalog, filteredKpi, onNavigate, onOpenAiQuick }) {
  const rawFiles = catalog?.raw_files || [];
  const totalRaw = catalog?.total_raw_rows || 3599958;
  const totalRawCols = catalog?.total_raw_cols || rawFiles.reduce((acc, f) => acc + Number(f.cols || 0), 0) || 50;
  const teamMembers = catalog?.team_members && catalog.team_members.length ? catalog.team_members : DEFAULT_TEAM_MEMBERS;
  const totalSharePct = teamMembers.reduce((acc, m) => acc + Number(m.share_pct || 0), 0);

  return h(
    'div',
    { className: 'space-y-5' },

    // HERO BANNER (Executive Obsidian Gradient + Be Gold Accent)
    h(
      'section',
      {
        className:
          'rounded-3xl bg-gradient-to-br from-[#0B1120] via-[#111827] to-[#1E293B] border border-white/10 p-5 sm:p-7 shadow-xl text-white relative overflow-hidden',
      },
      h('div', { className: 'pointer-events-none absolute -top-24 -right-16 w-80 h-80 rounded-full bg-[#FFC400]/10 blur-3xl' }),
      h(
        'div',
        { className: 'relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center' },

        // Left Copy & 3 CTAs
        h(
          'div',
          { className: 'lg:col-span-7 space-y-4' },
          h(
            'div',
            { className: 'inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-[#FFC400]/35 text-[11px] font-bold uppercase tracking-wider text-[#FFC400]' },
            h('span', { className: 'w-2 h-2 rounded-full bg-[#FFC400]' }),
            'HỆ THỐNG PHÂN TÍCH CUNG – CẦU & ĐIỀU PHỐI BE TP.HCM'
          ),
          h(
            'h1',
            { className: 'text-2xl sm:text-4xl font-extrabold text-white leading-[1.18] tracking-tight' },
            'Khách Đặt Xe, Không Ai Nhận: ',
            h('span', { className: 'text-[#FFC400]' }, 'Dự Báo, Kiểm Chứng & Tối Ưu.')
          ),
          h(
            'p',
            { className: 'text-sm text-slate-300 leading-relaxed max-w-2xl' },
            'Không gian làm việc hợp nhất cho dự án ',
            h('strong', { className: 'text-white' }, 'DA301 – Đề 05 (BE-MOB-DA-05)'),
            ': khai thác toàn diện ',
            h('strong', { className: 'text-white tabular-nums' }, `${fmtInt(totalRaw)} dòng dữ liệu thực (2024–2025)`),
            ' trên 30 khu vực TP.HCM để trả lời trọn vẹn 8 câu hỏi kinh doanh Q1–Q8, vận hành Dashboard điều phối < 2 phút và tích hợp Trợ lý AI chống bịa số (30/30 PASS).'
          ),

          // Quick Verified Highlight Pills (High-Contrast on Obsidian)
          h(
            'div',
            { className: 'flex flex-wrap gap-2 text-xs' },
            [
              [`Hoàn thành toàn TP: ${fmtPct(filteredKpi.frPct, 2)}`, 'bg-emerald-500/15 text-emerald-300 border-emerald-400/35'],
              [`Thiếu xe toàn TP: ${fmtPct(filteredKpi.ndrPct, 2)}`, 'bg-red-500/15 text-red-300 border-red-400/35'],
              ['Dự báo cầu: Sai lệch 20,7%', 'bg-white/10 text-slate-100 border-white/15'],
              ['What-If Top 20%: +61.007 chuyến/năm', 'bg-[#FFC400]/15 text-[#FFC400] border-[#FFC400]/35'],
            ].map(([txt, cls]) =>
              h('span', { key: txt, className: `px-3 py-1 rounded-full border font-semibold tabular-nums whitespace-nowrap transition-all duration-200 hover:-translate-y-0.5 ${cls}` }, txt)
            )
          ),

          // 3 Primary CTAs (Gold Primary + Frosted White-Bordered Secondaries)
          h(
            'div',
            { className: 'flex flex-wrap items-center gap-3 pt-1' },
            h(
              'button',
              {
                type: 'button',
                onClick: () => onNavigate('secF'),
                className: 'px-5 py-3 rounded-2xl bg-[#FFC400] hover:bg-[#E5B000] text-[#090D16] text-xs sm:text-sm font-extrabold shadow-md transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg inline-flex items-center gap-2',
              },
              'Mở Ngay Dashboard 3 Trang (BG6) →'
            ),
            h(
              'button',
              {
                type: 'button',
                onClick: onOpenAiQuick,
                className: 'pl-2.5 pr-4 py-2.5 rounded-2xl bg-white/10 hover:bg-white/15 text-white border border-white/25 text-xs sm:text-sm font-semibold shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md inline-flex items-center gap-2',
              },
              h('img', {
                src: '/images/be-mascot.jpg',
                alt: 'Trợ lý Be AI',
                className: 'w-6 h-6 rounded-full object-cover object-top ring-1 ring-[#FFC400]/80 shrink-0 bg-white',
              }),
              'Hỏi Trợ lý Be AI'
            ),
            h(
              'button',
              {
                type: 'button',
                onClick: () => onNavigate('secG', 'eval30'),
                className: 'px-4 py-3 rounded-2xl bg-white/5 hover:bg-white/15 text-slate-100 border border-white/20 text-xs sm:text-sm font-semibold transition-all duration-200 hover:-translate-y-0.5',
              },
              'Kiểm thử 30 Câu AI (BG7)'
            )
          )
        ),

        // Right Illustration
        h('div', { className: 'lg:col-span-5 flex justify-center' }, h(BeCoPilotIllustration))
      )
    ),

    // SECTION 1B: OFFICIAL 5-MEMBER TEAM ROSTER (Crisp White Cards on Slate Canvas)
    h(
      'section',
      { className: 'be-card rounded-2xl p-5 border-t-2 border-t-[#FFC400] space-y-4' },
      h(
        'div',
        { className: 'flex flex-wrap items-center justify-between gap-2' },
        h(
          'div',
          null,
          h('h2', { className: 'text-base sm:text-lg font-extrabold text-[#0F172A]' }, 'Nhóm Thực hiện Dự án DA301 – Đề 05 (BE-MOB-DA-05)'),
          h('p', { className: 'text-xs text-slate-500 mt-0.5' }, 'Danh sách 5 thành viên chính thức phân công đồng bộ toàn bộ hồ sơ BG1 – BG10 (Tổng tỷ lệ đóng góp = 100%).')
        ),
        h(
          'div',
          { className: 'flex items-center gap-2' },
          h(
            'span',
            { className: 'px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-semibold tabular-nums whitespace-nowrap' },
            `${teamMembers.length} thành viên · Tổng ${totalSharePct}%`
          ),
          h(
            'button',
            {
              type: 'button',
              onClick: () => onNavigate('secH'),
              className: 'px-3 py-1 rounded-full bg-slate-100 hover:bg-[#0B1120] text-slate-700 hover:text-[#FFC400] border border-slate-200 text-xs font-semibold whitespace-nowrap transition-colors',
            },
            'Xem BG10 →'
          )
        )
      ),
      h(
        'div',
        { className: 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3' },
        teamMembers.map((m) =>
          h(
            'div',
            {
              key: m.name,
              className: `rounded-2xl p-3.5 border border-t-2 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md flex flex-col justify-between gap-2.5 ${
                m.is_leader
                  ? 'bg-amber-50/45 border-amber-200 border-t-[#FFC400] shadow-xs'
                  : 'bg-white border-slate-200 border-t-[#0F172A] shadow-2xs'
              }`,
            },
            h(
              'div',
              { className: 'space-y-1.5' },
              h(
                'div',
                { className: 'flex items-center justify-between gap-1.5' },
                m.is_leader
                  ? h(
                      'span',
                      { className: 'px-2.5 py-0.5 rounded-full glossy-black bg-[#0B1120] text-[#FFC400] text-[10.5px] font-bold whitespace-nowrap shadow-xs' },
                      '★ Nhóm trưởng'
                    )
                  : h(
                      'span',
                      { className: 'px-2.5 py-0.5 rounded-full bg-slate-700 text-slate-100 text-[10.5px] font-semibold tabular-nums whitespace-nowrap' },
                      `Thành viên #${m.stt}`
                    ),
                h(
                  'span',
                  { className: 'px-2 py-0.5 rounded-full bg-slate-100 text-[#0F172A] border border-slate-200 text-[10.5px] font-semibold tabular-nums whitespace-nowrap' },
                  `${m.share_pct}%`
                )
              ),
              h('div', { className: 'text-sm font-semibold text-[#0F172A] leading-snug' }, m.name),
              h('div', { className: 'text-xs font-normal text-slate-600 leading-relaxed' }, m.role)
            ),
            h(
              'div',
              { className: 'pt-2 border-t border-slate-200/80 text-[11px] font-medium text-slate-700 leading-snug' },
              m.scope
            )
          )
        )
      )
    ),

    // SECTION 2: 6 RAW DATA CARDS (Read-Only Verified with Semantic Top Accent Border)
    h(
      'section',
      { className: 'space-y-3.5' },
      h(
        'div',
        { className: 'flex flex-wrap items-end justify-between gap-2' },
        h(
          'div',
          null,
          h('h2', { className: 'text-base sm:text-lg font-extrabold text-[#0F172A]' }, 'Nguồn dữ liệu đã khảo sát nguyên trạng (Read-Only)'),
          h('p', { className: 'text-xs text-slate-500 mt-0.5' }, '6 tệp CSV gốc trong /data/raw/ được đối soát khớp 100% (tổng 3.599.958 dòng) trước khi làm sạch sang định dạng Parquet.')
        ),
        h(
          'span',
          { className: 'px-3 py-1 rounded-full bg-white border border-slate-200 text-slate-700 text-xs font-semibold tabular-nums whitespace-nowrap shadow-2xs' },
          `Tổng cộng: ${fmtInt(totalRaw)} dòng · ${totalRawCols} cột gốc`
        )
      ),

      h(
        'div',
        { className: 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4' },
        rawFiles.map((f) => {
          const topAccent = {
            'trip_requests.csv': 'border-t-[#FFC400]',
            'driver_shifts.csv': 'border-t-[#0F172A]',
            'weather_hourly.csv': 'border-t-[#EF4444]',
            'drivers.csv': 'border-t-[#10B981]',
            'events.csv': 'border-t-[#FFC400]',
            'zones.csv': 'border-t-[#0F172A]',
          }[f.file] || 'border-t-[#0F172A]';
          return h(
            'div',
            {
              key: f.file,
              className: `be-card rounded-2xl p-4 border-t-2 ${topAccent} transition-all duration-200 hover:-translate-y-0.5 flex flex-col justify-between gap-2.5`,
            },
            h(
              'div',
              { className: 'flex items-start justify-between gap-2' },
              h('div', { className: 'font-sans text-sm font-semibold text-slate-800 break-all' }, f.file),
              h('span', { className: 'px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200 text-[10px] font-bold whitespace-nowrap shrink-0 tabular-nums' }, `${f.cols} cột`)
            ),
            h(
              'div',
              { className: 'text-2xl font-extrabold text-[#0F172A] tabular-nums tracking-tight' },
              fmtInt(f.rows),
              h('span', { className: 'text-xs font-semibold text-slate-400 ml-1.5' }, 'dòng')
            ),
            h('p', { className: 'text-xs text-slate-600 leading-relaxed' }, f.role),
            h(
              'div',
              { className: 'pt-2 border-t border-slate-100 flex items-center justify-between gap-2 text-[10.5px]' },
              h('span', { className: 'text-slate-500 font-sans truncate' }, `Khóa chính: ${f.key}`),
              h('span', { className: 'font-bold text-[#0F172A] whitespace-nowrap' }, f.badge)
            )
          );
        })
      )
    ),

    // Quick Navigation Roadmap across Hạng mục A -> H
    h(
      'section',
      { className: 'be-card rounded-2xl p-5 border-t-2 border-t-[#0F172A]' },
      h(
        'div',
        { className: 'flex flex-wrap items-center justify-between gap-2 mb-3' },
        h('h3', { className: 'text-sm font-extrabold text-[#0F172A]' }, 'Lộ trình bàn giao đầy đủ 8 Hạng mục (BG1 – BG10)'),
        h('span', { className: 'text-xs text-emerald-700 font-bold' }, 'Toàn bộ kiểm thử tự động 100% PASS')
      ),
      h(
        'div',
        { className: 'grid grid-cols-2 sm:grid-cols-4 gap-2.5' },
        [
          ['secA', 'A · BG1', 'Kế hoạch & KPI'],
          ['secB', 'B · BG2', 'Khám phá & ERD'],
          ['secC', 'C · BG3', 'Làm sạch Parquet'],
          ['secD', 'D · BG4', 'Mô hình Dự báo & Hủy'],
          ['secE', 'E · BG5', 'Chẩn đoán Q1–Q8'],
          ['secF', 'F · BG6', 'Dashboard 3 Trang'],
          ['secG', 'G · BG7', 'AI Agent 30 Câu'],
          ['secH', 'H · BG8–10', '4 Sơ đồ IT & Đề xuất'],
        ].map(([id, code, lbl]) =>
          h(
            'button',
            {
              key: id,
              type: 'button',
              onClick: () => onNavigate(id),
              className: 'text-left p-3 rounded-xl bg-slate-50/80 hover:bg-amber-50 border border-slate-200/90 hover:border-[#FFC400] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md',
            },
            h('div', { className: 'text-[11px] font-extrabold text-[#0F172A]' }, code),
            h('div', { className: 'text-xs text-slate-600 mt-0.5 truncate' }, lbl)
          )
        )
      )
    ),

    // Academic Simulation Disclaimer (Required by DA301 – Đề 05)
    h(
      'div',
      {
        className:
          'rounded-2xl px-4 py-3 bg-slate-50 border border-slate-200/90 text-xs text-slate-600 leading-relaxed flex items-start gap-2.5',
      },
      h(
        'span',
        { className: 'px-2 py-0.5 rounded-md bg-slate-200/80 text-slate-700 font-semibold text-[11px] whitespace-nowrap shrink-0 mt-0.5' },
        'Lưu ý học tập'
      ),
      h(
        'p',
        null,
        h('strong', { className: 'font-semibold text-slate-800' }, 'Lưu ý học tập (DA301 – Đề 05): '),
        'Đây là tình huống mô phỏng phục vụ học tập. Toàn bộ dữ liệu và nhân vật là giả định, không phản ánh số liệu hay nhận định chính thức về Be Group.'
      )
    )
  );
}
