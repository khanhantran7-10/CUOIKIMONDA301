import { h, fmtInt, fmtNowVN, fmtDateVN, downloadCsv, Icon } from './utils.js';
import { calcOperationalKpis, calcPointDiff, roundTo } from './metrics.js';
import { StudioHome } from './StudioHome.js';
import { SectionA, SectionB, SectionC, SectionD, SectionE, SectionH } from './StudioSections.js';
import { Page1Dispatch, getDispatchAction } from './Page1Dispatch.js';
import { Page2Cancellations } from './Page2Cancellations.js';
import { Page3Survival } from './Page3Survival.js';
import { Page4Agent } from './Page4Agent.js';
import { TrustFooterBanner, TrustDrawer } from './TrustDrawer.js';
import { LoginGate, AUTH_STORAGE_KEY } from './LoginGate.js';
import { ExportMenu } from './ExportMenu.js';
import { DataSwitcherModal } from './DataSwitcherModal.js';

const { createContext, useEffect, useMemo, useRef, useState } = window.React;

export const DashboardContext = createContext(null);

function loadStoredUser() {
  try {
    const raw = window.localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.email && parsed.role) return parsed;
  } catch (_) {
    // ignore
  }
  return null;
}

const DOC_DROPDOWN_ITEMS = [
  { id: 'secA', shortLabel: 'A · BG1', title: 'A · BG1 – Kế hoạch phân tích & Thị trường', sub: 'Kế hoạch Q1–Q8, Định nghĩa KPI & 10 nguồn thị trường' },
  { id: 'secB', shortLabel: 'B · BG2', title: 'B · BG2 – Khám phá dữ liệu & ERD', sub: 'Profiling 6 file CSV (3,6M dòng), Đối soát 20% & ERD' },
  { id: 'secC', shortLabel: 'C · BG3', title: 'C · BG3 – Chất lượng dữ liệu & Làm sạch', sub: 'Quy trình 2 bước Trước → Sau & 3 bảng chuẩn Parquet' },
  { id: 'secD', shortLabel: 'D · BG4', title: 'D · BG4 – Mô hình Dự báo & Hủy chuyến', sub: 'Dự báo cầu LightGBM (WAPE 20,7%) & Hủy chuyến (SHAP/PDP)' },
  { id: 'secE', shortLabel: 'E · BG5', title: 'E · BG5 – Báo cáo Chẩn đoán Q1–Q8', sub: 'Phân tích Q1–Q8 & Kiểm định 7 Nhận định Mục 3' },
  { id: 'secH', shortLabel: 'H · BG8–10', title: 'H · BG8–10 – Sơ đồ luồng, Đề xuất ROI & Nhật ký AI', sub: '4 Sơ đồ IT, 5 Đề xuất, Slide 15p & Nhật ký AI 5 thành viên' },
];

const ALL_NAV_META = {
  home: { title: 'Tổng quan', sub: 'Giới thiệu dự án, 5 thành viên & KPI cốt lõi' },
  secF: { title: 'Dashboard Điều phối (BG6)', sub: '3 Trang tương tác: Cung–Cầu, Hủy chuyến & Giữ chân Tài xế' },
  secG: { title: 'Trợ lý Be AI (BG7)', sub: 'AI Agent Điều phối chống bịa số & Kiểm thử 30 câu' },
  ...Object.fromEntries(DOC_DROPDOWN_ITEMS.map((d) => [d.id, { title: d.title, sub: d.sub }])),
};

const SEARCH_INDEX = [
  { label: 'Trang Chủ — Hero Banner & 6 File CSV (3,6M dòng)', tags: 'trang chu home hero csv 3.6m tong quan', sec: 'home' },
  { label: 'Q1 — Cung – Cầu & Bản đồ nhiệt 30 khu × 24h', tags: 'q1 cung cau ban do nhiet heatmap ndr fr hoan thanh', sec: 'secF', dashTab: 'page1' },
  { label: 'Q2 — Dự báo cầu LightGBM (WAPE 20,7%) & Điều phối 7 ngày', tags: 'q2 du bao wape lightgbm ngay mai bo sung tai xe bg4', sec: 'secD' },
  { label: 'Q3 — Kiểm định 7 nhận định nội bộ Mục 3 (6 bác bỏ, 1 ủng hộ)', tags: 'q3 nhan dinh muc 3 bac bo ung ho bg5', sec: 'secE' },
  { label: 'Q4 — Nguyên nhân khách hủy, ngưỡng chờ > 8 phút & giá > 1,5 lần', tags: 'q4 huy chuyen eta surge shap pdp auc 0.6388', sec: 'secF', dashTab: 'page2' },
  { label: 'Q5 — Sốc mưa & 5 khu vực ngập nặng (Z21, Z11, Z29, Z09, Z19)', tags: 'q5 mua ngap lu lut thao dien binh thanh nha be tan thuan', sec: 'secF', dashTab: 'page2' },
  { label: 'Q6 — Tài xế mới, Kaplan-Meier, cắt thưởng T5/2025 & Nghịch lý Simpson', tags: 'q6 tai xe moi giu chan survival kaplan meier cohort simpson cat thuong', sec: 'secF', dashTab: 'page3' },
  { label: 'Q7 — Sự kiện lớn (Phố đi bộ Z01, QK7 Z13) & Chu kỳ Tết 2024–2025', tags: 'q7 su kien tet can tet trong tet pho di bo', sec: 'secE' },
  { label: 'Q8 — Mô phỏng What-If Top 20% điểm nóng (+61.007 chuyến, ROI 1,69×)', tags: 'q8 what-if pareto de xuat roi doanh thu', sec: 'secH' },
  { label: 'Hạng mục A (BG1) — Định nghĩa KPI & Ma trận Q1–Q8', tags: 'bg1 hang muc a kpi thi truong ke hoach', sec: 'secA' },
  { label: 'Hạng mục B (BG2) — 10 bệnh dữ liệu & Đối soát mẫu 20%', tags: 'bg2 hang muc b profiling erd 20%', sec: 'secB' },
  { label: 'Hạng mục C (BG3) — Làm sạch 99,89% & 3 Bảng Parquet', tags: 'bg3 hang muc c lam sach parquet trung lap', sec: 'secC' },
  { label: 'Hạng mục G (BG7) — Chat AI Agent Điều phối chống bịa số', tags: 'bg7 hang muc g ai agent tro ly chat tool calling', sec: 'secG', agentTab: 'chat' },
  { label: 'Hạng mục G (BG7) — Bảng Kiểm thử 30 câu (Vòng 1 vs Vòng 2)', tags: 'bg7 30 cau kiem thu test vong 1 vong 2 guardrail cau bay', sec: 'secG', agentTab: 'eval30' },
  { label: 'Hạng mục H (BG8–BG10) — 4 Sơ đồ IT, Đề xuất & Nhật ký AI', tags: 'bg8 bg9 bg10 hang muc h so do it kien truc nhat ky ai', sec: 'secH' },
];

function App() {
  const [user, setUser] = useState(() => loadStoredUser());
  const [baseData, setBaseData] = useState(null);
  const [activeData, setActiveData] = useState(null);
  const [catalog, setCatalog] = useState(null);
  const [error, setError] = useState(null);
  const [loadMs, setLoadMs] = useState(0);

  // Studio Navigation State
  const [activeSection, setActiveSection] = useState('home'); // 'home' | 'secA'..'secH'
  const [dashTab, setDashTab] = useState('page1'); // Inside secF (BG6): 'page1' | 'page2' | 'page3'
  const [agentSubTab, setAgentSubTab] = useState('chat'); // Inside secG (BG7): 'chat' | 'eval30'
  const [selectedDay, setSelectedDay] = useState('2025-10-01');

  const [trustOpen, setTrustOpen] = useState(false);
  const [dataModalOpen, setDataModalOpen] = useState(false);
  const [docsMenuOpen, setDocsMenuOpen] = useState(false);
  const [toast, setToast] = useState(null);

  const docsMenuRef = useRef(null);
  const docsHoverTimerRef = useRef(null);

  // Quick Search State
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const searchRef = useRef(null);

  // Unified Global Filters (Synchronized across all BG6 pages + KPIs!)
  const [filters, setFilters] = useState({
    period: 'ALL',
    zoneScope: 'ALL',
    service: 'ALL',
    weather: 'ALL',
  });

  const showToast = (msg, tone = 'success') => {
    setToast({ msg, tone });
    setTimeout(() => setToast((cur) => (cur && cur.msg === msg ? null : cur)), 4200);
  };

  useEffect(() => {
    const t0 = performance.now();
    Promise.all([
      fetch('./data/overview_and_filters.json').then((r) => r.json()),
      fetch('./data/dispatch_tomorrow.json').then((r) => r.json()),
      fetch('./data/cancellations_diagnostics.json').then((r) => r.json()),
      fetch('./data/driver_survival.json').then((r) => r.json()),
      fetch('./data/studio_catalog.json').then((r) => r.json()),
    ])
      .then(([overview, dispatch, cancelData, survival, studioCatalog]) => {
        const bundle = {
          sourceMode: 'DEFAULT',
          sourceLabel: 'Dữ liệu chuẩn Be 3,6M',
          overview,
          dispatch,
          cancelData,
          survival,
        };
        setBaseData(bundle);
        setActiveData(bundle);
        setCatalog(studioCatalog);
        setSelectedDay(dispatch.default_tomorrow_date);
        setLoadMs(Math.round(performance.now() - t0));
      })
      .catch((err) => setError(String(err)));
  }, []);

  // ESC clears quick search & closes Hồ sơ dropdown; click-outside closes dropdown
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setSearchQuery('');
        setSearchFocused(false);
        setDocsMenuOpen(false);
        searchRef.current?.blur();
      }
    };
    const onClickOutside = (e) => {
      if (docsMenuRef.current && !docsMenuRef.current.contains(e.target)) {
        setDocsMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onClickOutside);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onClickOutside);
      if (docsHoverTimerRef.current) clearTimeout(docsHoverTimerRef.current);
    };
  }, []);

  const openDocsMenu = () => {
    if (docsHoverTimerRef.current) clearTimeout(docsHoverTimerRef.current);
    setDocsMenuOpen(true);
  };

  const scheduleCloseDocsMenu = () => {
    if (docsHoverTimerRef.current) clearTimeout(docsHoverTimerRef.current);
    docsHoverTimerRef.current = setTimeout(() => setDocsMenuOpen(false), 150);
  };

  const navigateTo = (secId, subOpt = null) => {
    setActiveSection(secId);
    if (secId === 'secF' && subOpt) setDashTab(subOpt);
    if (secId === 'secG' && subOpt) setAgentSubTab(subOpt);
    setSearchQuery('');
    setSearchFocused(false);
    setDocsMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLogout = () => {
    try {
      window.localStorage.removeItem(AUTH_STORAGE_KEY);
    } catch (_) {
      // ignore
    }
    setUser(null);
  };

  const handleApplyDataset = (nextBundle) => {
    setActiveData(nextBundle);
    setSelectedDay(nextBundle.dispatch.default_tomorrow_date);
    setFilters({ period: 'ALL', zoneScope: 'ALL', service: 'ALL', weather: 'ALL' });
    showToast(`Đã áp dụng ${nextBundle.sourceLabel} — toàn bộ Dashboard đã đồng bộ!`);
  };

  const handleRestoreDefault = () => {
    if (!baseData) return;
    setActiveData(baseData);
    setSelectedDay(baseData.dispatch.default_tomorrow_date);
    setFilters({ period: 'ALL', zoneScope: 'ALL', service: 'ALL', weather: 'ALL' });
    showToast('Đã khôi phục bộ dữ liệu chuẩn Be 3,6M (khớp 100% BG5).');
  };

  const selectedZonesSet = useMemo(() => {
    if (!activeData) return new Set();
    const all = activeData.overview.zones;
    if (filters.zoneScope === 'ALL') return new Set(all.map((z) => z.zone_id));
    if (filters.zoneScope.startsWith('ZT:')) {
      const zt = filters.zoneScope.slice(3);
      return new Set(all.filter((z) => z.zone_type === zt).map((z) => z.zone_id));
    }
    return new Set([filters.zoneScope]);
  }, [activeData, filters.zoneScope]);

  const filteredKpi = useMemo(() => {
    if (!activeData) return calcOperationalKpis({});
    const pObj = activeData.overview.periods.find((p) => p.id === filters.period) || activeData.overview.periods[0];
    const allowedP = new Set(pObj.codes);
    const svcFilter = filters.service === 'ALL' ? null : Number(filters.service);

    let req = 0, comp = 0, rc = 0, dc = 0, nd = 0;
    for (const row of activeData.overview.kpi_cube) {
      const [p, z, si, r, q, c, rcn, dcn, ndn] = row;
      if (!allowedP.has(p)) continue;
      if (!selectedZonesSet.has(z)) continue;
      if (svcFilter !== null && si !== svcFilter) continue;
      if (filters.weather === 'RAIN' && r !== 1) continue;
      if (filters.weather === 'DRY' && r !== 0) continue;
      req += q; comp += c; rc += rcn; dc += dcn; nd += ndn;
    }
    return calcOperationalKpis({ req, comp, rc, dc, nd });
  }, [activeData, filters, selectedZonesSet]);

  const tomorrowSlots = useMemo(() => {
    if (!activeData) return [];
    return activeData.dispatch.slots_7d
      .filter((s) => {
        if (s.d !== selectedDay) return false;
        if (!selectedZonesSet.has(s.z)) return false;
        if (filters.weather === 'RAIN' && s.rn !== 1) return false;
        if (filters.weather === 'DRY' && s.rn !== 0) return false;
        return true;
      })
      .sort((a, b) => b.add_drv - a.add_drv || b.pred100 - a.pred100);
  }, [activeData, selectedDay, selectedZonesSet, filters.weather]);

  // Live Quick Search matches (sections + Q1-Q8 + 30 zones!)
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
    if (!q) return [];
    const hits = [];
    for (const item of SEARCH_INDEX) {
      const hay = (item.label + ' ' + item.tags).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
      if (hay.includes(q)) hits.push({ type: 'section', ...item });
    }
    if (activeData) {
      for (const z of activeData.overview.zones) {
        const zHay = `${z.zone_id} ${z.zone_name} ${z.district}`.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
        if (zHay.includes(q)) {
          hits.push({
            type: 'zone',
            label: `Lọc khu vực ${z.zone_id} – ${z.zone_name} (${z.zone_type}) trong Dashboard BG6`,
            zoneId: z.zone_id,
          });
        }
      }
    }
    return hits.slice(0, 7);
  }, [searchQuery, activeData]);

  // Login Gate
  if (!user) {
    return h(LoginGate, {
      onLogin: (u) => {
        setUser(u);
        showToast(`Chào mừng ${u.name} (${u.roleLabel}) vào Be Mobility Studio!`);
      },
    });
  }

  if (error) {
    return h(
      'div',
      { className: 'min-h-screen flex items-center justify-center p-6' },
      h('div', { className: 'max-w-md bg-white rounded-2xl p-6 shadow-md border border-red-200 text-center space-y-2' }, h('div', { className: 'text-red-600 font-bold text-base' }, 'Không thể tải dữ liệu Be Mobility Studio'), h('p', { className: 'text-xs text-slate-600' }, error))
    );
  }

  if (!activeData || !catalog) {
    return h(
      'div',
      { className: 'min-h-screen flex items-center justify-center bg-[#F8FAFC]' },
      h(
        'div',
        { className: 'text-center space-y-3' },
        h('div', { className: 'inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-[#FFC400] text-[#0F172A] font-extrabold text-2xl shadow-md animate-pulse' }, 'be'),
        h('p', { className: 'text-sm font-semibold text-slate-600' }, 'Đang khởi chạy Be Mobility Studio (3,6M dòng dữ liệu)...')
      )
    );
  }

  const handleExportCurrentCsv = () => {
    if (activeSection === 'secG') {
      const headers = ['Mã', 'Nhóm', 'Câu hỏi', 'Tool', 'Vòng 1', 'Vòng 2', 'Độ trễ (ms)'];
      const rows = (catalog.bg7_eval_30 || []).map((r) => [r.id, r.category, r.question, r.tool, r.r1_label, r.r2_label, r.ms]);
      downloadCsv('Be_KiemThu_30Cau_AI_Agent.csv', headers, rows);
      showToast('Đã xuất bảng kết quả kiểm thử 30 câu AI Agent (UTF-8-SIG).');
      return;
    }
    if (activeSection === 'secF' && dashTab === 'page2') {
      const headers = [
        'Mã khu', 'Tên khu vực', 'Quận/Huyện', 'Loại khu', 'Cảnh báo ngập',
        'Thiếu xe (Khô %)', 'Thiếu xe (Mưa %)', 'Mức tăng thiếu xe (điểm %)',
        'Khách hủy Khô (%)', 'Khách hủy Mưa (%)', 'Biến động Cầu (%)', 'Biến động Cung (%)',
      ];
      const rows = activeData.cancelData.rain_flood_30zones
        .filter((z) => selectedZonesSet.has(z.zone_id))
        .map((z) => [
          z.zone_id, z.zone_name, z.district, z.zone_type,
          z.is_lowlying_5 ? 'Ngập nặng' : z.is_flood_ext ? 'Quận ngập' : 'Bình thường',
          roundTo(z.ndr_dry, 1), roundTo(z.ndr_wet, 1), calcPointDiff(z.ndr_wet, z.ndr_dry, 1),
          roundTo(z.rcr_dry, 1), roundTo(z.rcr_wet, 1), roundTo(z.d_req_pct, 1), roundTo(z.d_sup_pct, 1),
        ]);
      downloadCsv('Be_ChanDoan_HuyChuyen_MuaNgap.csv', headers, rows);
      showToast(`Đã xuất ${rows.length} khu vực chẩn đoán hủy chuyến & mưa ngập (UTF-8-SIG).`);
      return;
    }
    if (activeSection === 'secF' && dashTab === 'page3') {
      const headers = ['Lứa tháng', 'Giai đoạn thưởng', 'Số tài xế', 'Thu nhập/giờ (k)', 'Sau 30 ngày (%)', 'Sau 60 ngày (%)', 'Sau 90 ngày (%)', 'Sau 180 ngày (%)'];
      const rows = activeData.survival.monthly_cohorts.map((c) => [c.ym, c.phase, c.n, c.med_geph_k, c.s30 ?? '', c.s60 ?? '', c.s90 ?? '', c.s180 ?? '']);
      downloadCsv('Be_Cohort_GiuChan_TaiXeMoi.csv', headers, rows);
      showToast(`Đã xuất ${rows.length} lứa Cohort giữ chân tài xế mới (UTF-8-SIG).`);
      return;
    }
    // Default / Page 1 Dispatch Plan CSV
    const headers = [
      'Ngày', 'Khung giờ', 'Mã khu', 'Tên khu vực', 'Loại khu', 'Nhu cầu dự báo (100%)',
      'Tài xế hiện có', 'Tài xế cần có', 'Cần bổ sung', 'Có mưa', 'Sự kiện', 'Hành động điều phối',
    ];
    const rows = tomorrowSlots.map((s) => [
      s.d, `${s.bt} (${s.b})`, s.z, s.zn, s.zt, s.pred100, s.base_drv, s.req_drv, s.add_drv,
      s.rn ? 'Có' : 'Không', s.ev ? 'Có' : 'Không', getDispatchAction(s),
    ]);
    downloadCsv(`Be_KeHoach_DieuPhoi_${selectedDay}.csv`, headers, rows);
    showToast(`Đã xuất ${rows.length} dòng kế hoạch điều phối ngày ${fmtDateVN(selectedDay)} (UTF-8-SIG).`);
  };

  const isFiltered =
    filters.period !== 'ALL' || filters.zoneScope !== 'ALL' || filters.service !== 'ALL' || filters.weather !== 'ALL';
  const resetFilters = () => setFilters({ period: 'ALL', zoneScope: 'ALL', service: 'ALL', weather: 'ALL' });

  const activeDocItem = DOC_DROPDOWN_ITEMS.find((x) => x.id === activeSection) || null;
  const activeNavObj = ALL_NAV_META[activeSection] || ALL_NAV_META.home;

  return h(
    DashboardContext.Provider,
    { value: { activeData, filters, filteredKpi, selectedZonesSet, user, catalog } },
    h(
      'div',
      { className: 'min-h-screen bg-[#F1F5F9] p-2 sm:p-3 lg:p-4' },

      // Toast Notification
      toast &&
        h(
          'div',
          { className: 'fixed bottom-5 right-5 z-50 bg-[#0F172A] text-white px-4 py-3 rounded-2xl shadow-2xl border border-[#FFC400]/50 flex items-center gap-2.5 text-xs font-semibold no-print' },
          h('span', { className: 'w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0' }, h(Icon, { name: 'check', className: 'w-3.5 h-3.5' })),
          h('span', null, toast.msg)
        ),

      // UNIFIED MODERN APP SHELL WINDOW FRAME (overflow-x-clip keeps sticky header + tabs working cleanly)
      h(
        'div',
        { className: 'max-w-[1680px] mx-auto bg-white rounded-3xl shadow-xl border border-slate-200/90 overflow-x-clip flex flex-col min-h-[calc(100vh-2rem)]' },

        // STICKY TOP CHROME: OBSIDIAN EXECUTIVE HEADER + FROSTED WHITE 4-ITEM NAVIGATION BAR
        h(
          'div',
          { className: 'no-print sticky top-0 z-40 rounded-t-3xl shadow-sm' },

          // ROW 1: OBSIDIAN GLOSSY BLACK HEADER BAR
          h(
            'header',
            { className: 'obsidian-header rounded-t-3xl px-3 sm:px-5 py-2.5 flex flex-wrap lg:flex-row items-center justify-between gap-2.5 text-white' },

            // Left: Brand Logo + Be Mobility Studio (White / Be Gold)
            h(
              'button',
              { type: 'button', onClick: () => navigateTo('home'), className: 'flex items-center gap-2.5 text-left group shrink-0' },
              h('div', { className: 'w-9 h-9 rounded-xl bg-[#FFC400] text-[#090D16] font-extrabold text-lg flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform shrink-0' }, 'be'),
              h(
                'div',
                null,
                h(
                  'div',
                  { className: 'font-extrabold text-sm sm:text-[15px] text-white tracking-tight leading-tight flex items-center gap-1.5' },
                  'Be Mobility ',
                  h('span', { className: 'text-[#FFC400]' }, 'Studio')
                ),
                h('div', { className: 'hidden sm:block text-[11px] text-slate-300 font-medium leading-tight' }, 'Vận hành Di chuyển TP.HCM • BE-MOB-DA-05')
              )
            ),

            // Center: Executive Glossy Black Quick Search
            h(
              'div',
              { className: 'relative flex-1 min-w-[200px] max-w-sm order-3 xl:order-2' },
              h(
                'div',
                { className: 'relative flex items-center' },
                h('span', { className: 'absolute left-3 text-[#FFC400] pointer-events-none z-10' }, h(Icon, { name: 'search', className: 'w-3.5 h-3.5' })),
                h('input', {
                  ref: searchRef,
                  type: 'text',
                  value: searchQuery,
                  onFocus: () => setSearchFocused(true),
                  onBlur: () => setTimeout(() => setSearchFocused(false), 180),
                  onChange: (e) => setSearchQuery(e.target.value),
                  placeholder: 'Tìm Q1–Q8, chỉ số, khu vực... [ESC]',
                  className: 'glossy-search w-full pl-8 pr-11 py-1.5 rounded-xl text-xs font-medium text-white placeholder-slate-400 caret-[#FFC400]',
                }),
                h('span', { className: 'absolute right-2 px-1.5 py-0.5 rounded bg-white/10 text-[10px] font-semibold text-slate-300 border border-white/15 pointer-events-none' }, 'ESC')
              ),
              searchFocused &&
                searchQuery.trim().length > 0 &&
                h(
                  'div',
                  { className: 'absolute left-0 right-0 mt-1.5 bg-white rounded-2xl shadow-2xl border border-slate-200 p-1.5 z-50 space-y-0.5 text-[#0F172A]' },
                  searchResults.length === 0
                    ? h('div', { className: 'p-3 text-xs text-slate-500 text-center' }, 'Không tìm thấy mục khớp từ khóa.')
                    : searchResults.map((hit, idx) =>
                        h(
                          'button',
                          {
                            key: idx,
                            type: 'button',
                            onMouseDown: (e) => {
                              e.preventDefault();
                              if (hit.type === 'zone') {
                                setFilters((f) => ({ ...f, zoneScope: hit.zoneId }));
                                navigateTo('secF', 'page1');
                                showToast(`Đã lọc nhanh khu vực ${hit.zoneId} trên Dashboard BG6.`);
                              } else {
                                navigateTo(hit.sec, hit.dashTab || hit.agentTab || null);
                              }
                            },
                            className: 'w-full text-left px-3 py-2 rounded-xl hover:bg-amber-50 text-xs font-semibold text-[#0F172A] flex items-center justify-between gap-2',
                          },
                          h('span', { className: 'truncate' }, hit.label),
                          h('span', { className: 'text-[10px] font-bold text-slate-400 shrink-0' }, 'Mở →')
                        )
                      )
                )
            ),

            // Right: Translucent Dark Action Buttons + Trust Badge + User Pill + Logout
            h(
              'div',
              { className: 'flex flex-wrap items-center gap-1.5 sm:gap-2 order-2 xl:order-3' },
              h(
                'button',
                {
                  type: 'button',
                  onClick: () => setDataModalOpen(true),
                  className: 'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-slate-100 border border-white/15 text-xs font-semibold whitespace-nowrap transition-colors',
                  title: `Nguồn hiện tại: ${activeData.sourceLabel}`,
                },
                h(Icon, { name: 'database', className: 'w-3.5 h-3.5 text-[#FFC400]' }),
                h('span', { className: 'hidden sm:inline' }, 'Nguồn dữ liệu'),
                activeData.sourceMode === 'CUSTOM' && h('span', { className: 'w-2 h-2 rounded-full bg-[#FFC400]' })
              ),
              h(ExportMenu, {
                activeTab: dashTab,
                onExportCsv: handleExportCurrentCsv,
                onPrintPdf: () => window.print(),
              }),
              h(
                'button',
                {
                  type: 'button',
                  onClick: () => setTrustOpen(true),
                  title: `Độ tin cậy Dữ liệu & Mô hình (Tải ${loadMs} ms)`,
                  className: 'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-slate-100 border border-white/15 text-xs font-semibold whitespace-nowrap transition-colors',
                },
                h(Icon, { name: 'shield', className: 'w-3.5 h-3.5 text-emerald-400 shrink-0' }),
                h('span', null, 'Độ tin cậy')
              ),
              h(
                'div',
                {
                  title: `${user.name} · ${user.roleLabel}`,
                  className: 'hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/10 border border-white/15 text-xs whitespace-nowrap max-w-[190px]',
                },
                h('span', { className: 'w-2 h-2 rounded-full bg-[#FFC400] shrink-0' }),
                h('span', { className: 'font-semibold text-slate-100 truncate' }, user.name)
              ),
              h(
                'button',
                {
                  type: 'button',
                  onClick: handleLogout,
                  title: `Đăng xuất (${user.name} · ${user.roleLabel})`,
                  className: 'inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-red-500/25 text-slate-100 hover:text-red-200 border border-white/15 text-xs font-semibold whitespace-nowrap transition-colors',
                },
                h(Icon, { name: 'logout', className: 'w-3.5 h-3.5' }),
                h('span', { className: 'hidden lg:inline' }, 'Đăng xuất')
              )
            )
          ),

          // ROW 2: FROSTED WHITE 4-ITEM EXECUTIVE NAVIGATION BAR (Active = Obsidian Glossy Black + Be Gold)
          h(
            'nav',
            {
              'aria-label': 'Điều hướng chính Be Mobility Studio',
              className: 'bg-white/95 backdrop-blur-md border-b border-slate-200 px-3 sm:px-5 py-1.5',
            },
            h(
              'div',
              { className: 'flex flex-wrap items-center gap-1.5 sm:gap-2' },
              // Mục 1: Tổng quan -> StudioHome
              h(
                'button',
                {
                  type: 'button',
                  onClick: () => navigateTo('home'),
                  title: 'Tổng quan — Danh sách 5 thành viên & KPI cốt lõi',
                  className: `inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border text-xs font-semibold whitespace-nowrap transition-all duration-200 ${
                    activeSection === 'home'
                      ? 'glossy-black bg-[#0B1120] text-[#FFC400] border-[#0B1120] ring-1 ring-[#FFC400]/50 shadow-md'
                      : 'bg-transparent text-[#475569] border-transparent hover:bg-[#F1F5F9] hover:text-[#0F172A]'
                  }`,
                },
                h(Icon, { name: 'home', className: 'w-3.5 h-3.5 shrink-0' }),
                h('span', null, 'Tổng quan')
              ),

              // Mục 2: Dashboard Điều phối -> Hạng mục F (BG6)
              h(
                'button',
                {
                  type: 'button',
                  onClick: () => navigateTo('secF'),
                  title: 'Dashboard Điều phối (BG6) — 3 Trang Cung–Cầu, Hủy chuyến & Tài xế mới',
                  className: `inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border text-xs font-semibold whitespace-nowrap transition-all duration-200 ${
                    activeSection === 'secF'
                      ? 'glossy-black bg-[#0B1120] text-[#FFC400] border-[#0B1120] ring-1 ring-[#FFC400]/50 shadow-md'
                      : 'bg-transparent text-[#475569] border-transparent hover:bg-[#F1F5F9] hover:text-[#0F172A]'
                  }`,
                },
                h(Icon, { name: 'radar', className: 'w-3.5 h-3.5 shrink-0' }),
                h('span', null, 'Dashboard Điều phối')
              ),

              // Mục 3: Trợ lý Be AI -> Hạng mục G (BG7)
              h(
                'button',
                {
                  type: 'button',
                  onClick: () => navigateTo('secG', 'chat'),
                  title: 'Trợ lý Be AI (BG7) — AI Agent Điều phối & Kiểm thử 30 câu',
                  className: `inline-flex items-center gap-1.5 pl-2 pr-3.5 py-1 rounded-xl border text-xs font-semibold whitespace-nowrap transition-all duration-200 ${
                    activeSection === 'secG'
                      ? 'glossy-black bg-[#0B1120] text-[#FFC400] border-[#0B1120] ring-1 ring-[#FFC400]/50 shadow-md'
                      : 'bg-transparent text-[#475569] border-transparent hover:bg-[#F1F5F9] hover:text-[#0F172A]'
                  }`,
                },
                h('img', {
                  src: '/images/be-mascot.jpg',
                  alt: 'Trợ lý Be AI',
                  className: 'w-5 h-5 rounded-full object-cover object-top ring-1 ring-[#FFC400]/80 shrink-0 bg-white',
                }),
                h('span', null, 'Trợ lý Be AI')
              ),

              // Mục 4: Hồ sơ & Báo cáo (BG1–BG10) ▾ -> Dropdown Menu (A, B, C, D, E, H)
              h(
                'div',
                {
                  ref: docsMenuRef,
                  onMouseEnter: openDocsMenu,
                  onMouseLeave: scheduleCloseDocsMenu,
                  className: 'relative',
                },
                h(
                  'button',
                  {
                    type: 'button',
                    'aria-expanded': docsMenuOpen,
                    'aria-haspopup': 'menu',
                    onClick: () => setDocsMenuOpen((o) => !o),
                    title: activeDocItem ? `${activeDocItem.title} — ${activeDocItem.sub}` : 'Mở danh sách Hồ sơ & Báo cáo BG1–BG10',
                    className: `inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border text-xs font-semibold whitespace-nowrap transition-all duration-200 ${
                      activeDocItem
                        ? 'glossy-black bg-[#0B1120] text-[#FFC400] border-[#0B1120] ring-1 ring-[#FFC400]/50 shadow-md'
                        : docsMenuOpen
                          ? 'bg-[#F1F5F9] text-[#0F172A] border-slate-200'
                          : 'bg-transparent text-[#475569] border-transparent hover:bg-[#F1F5F9] hover:text-[#0F172A]'
                    }`,
                  },
                  h(Icon, { name: 'folder', className: 'w-3.5 h-3.5 shrink-0' }),
                  h(
                    'span',
                    null,
                    activeDocItem ? `Hồ sơ: ${activeDocItem.shortLabel} ▾` : 'Hồ sơ & Báo cáo (BG1–BG10) ▾'
                  )
                ),

                docsMenuOpen &&
                  h(
                    'div',
                    {
                      role: 'menu',
                      onMouseEnter: openDocsMenu,
                      onMouseLeave: scheduleCloseDocsMenu,
                      className:
                        'absolute right-0 sm:left-0 sm:right-auto mt-1.5 w-[330px] sm:w-[375px] max-w-[calc(100vw-1.5rem)] bg-white rounded-2xl shadow-2xl border border-slate-200 p-2 z-50 space-y-1',
                    },
                    h(
                      'div',
                      { className: 'px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-400 flex items-center justify-between' },
                      h('span', null, 'Hồ sơ bàn giao BG1 – BG10'),
                      h('span', { className: 'text-emerald-600 normal-case font-semibold' }, '6 mục chuyên sâu')
                    ),
                    DOC_DROPDOWN_ITEMS.map((item) => {
                      const isCur = activeSection === item.id;
                      return h(
                        'button',
                        {
                          key: item.id,
                          role: 'menuitem',
                          type: 'button',
                          onClick: () => navigateTo(item.id),
                          className: `w-full text-left px-3 py-2.5 rounded-xl border transition-all flex items-start justify-between gap-2.5 ${
                            isCur
                              ? 'bg-amber-50/90 border-[#FFC400] text-[#0F172A]'
                              : 'bg-white border-transparent hover:bg-slate-50 hover:border-slate-200 text-slate-700'
                          }`,
                        },
                        h(
                          'div',
                          { className: 'min-w-0' },
                          h('div', { className: `text-xs font-semibold leading-snug ${isCur ? 'text-[#0F172A]' : 'text-slate-800'}` }, item.title),
                          h('div', { className: 'text-[11px] text-slate-500 mt-0.5 leading-snug truncate' }, item.sub)
                        ),
                        isCur
                          ? h(
                              'span',
                              { className: 'w-5 h-5 rounded-full bg-[#0F172A] text-[#FFC400] flex items-center justify-center shrink-0 mt-0.5' },
                              h(Icon, { name: 'check', className: 'w-3 h-3' })
                            )
                          : h('span', { className: 'text-[11px] font-semibold text-slate-400 shrink-0 mt-0.5' }, '→')
                      );
                    })
                  )
              )
            )
          )
        ),

        // FULL-WIDTH MAIN VIEWPORT (Above-the-fold visible immediately!)
        h(
          'div',
          { className: 'flex-1 flex flex-col min-h-0' },
          h(
            'main',
            { className: 'flex-1 min-w-0 p-4 sm:p-5 lg:p-6 bg-[#F1F5F9]/80 overflow-x-hidden' },

            // PRINT-ONLY EXECUTIVE HEADER
            h(
              'div',
              { className: 'print-only mb-5 pb-4 border-b-2 border-[#0F172A]' },
              h(
                'div',
                { className: 'flex items-center justify-between' },
                h(
                  'div',
                  null,
                  h('div', { className: 'text-lg font-extrabold text-[#0F172A]' }, `BE MOBILITY STUDIO — ${activeNavObj.title}`),
                  h('div', { className: 'text-xs text-slate-600' }, activeNavObj.sub)
                ),
                h(
                  'div',
                  { className: 'text-right text-xs text-slate-600' },
                  h('div', { className: 'font-bold text-[#0F172A]' }, `Người xuất: ${user.name} (${user.roleLabel})`),
                  h('div', null, `Thời điểm: ${fmtNowVN()} · Nguồn: ${activeData.sourceLabel}`)
                )
              )
            ),

            // SECTION ROUTING
            activeSection === 'home' &&
              h(StudioHome, {
                catalog,
                filteredKpi,
                onNavigate: navigateTo,
                onOpenAiQuick: () => navigateTo('secG', 'chat'),
              }),
            activeSection === 'secA' && h(SectionA, { catalog }),
            activeSection === 'secB' && h(SectionB, { catalog }),
            activeSection === 'secC' && h(SectionC, { catalog }),
            activeSection === 'secD' && h(SectionD, { catalog }),
            activeSection === 'secE' && h(SectionE, { catalog }),

            // HẠNG MỤC F (BG6): INTEGRATED 3-PAGE INTERACTIVE DASHBOARD + GLOBAL FILTERS
            activeSection === 'secF' &&
              h(
                'div',
                { className: 'space-y-5' },
                // 3 Sub-tabs Bar + Global Filter Bar
                h(
                  'div',
                  { className: 'be-card rounded-2xl p-3.5 border-t-2 border-t-[#0F172A] space-y-3 no-print' },
                  h(
                    'div',
                    { className: 'flex flex-wrap items-center justify-between gap-2' },
                    h(
                      'div',
                      { className: 'inline-flex flex-wrap rounded-xl bg-slate-100 p-1 text-xs font-bold gap-1' },
                      [
                        ['page1', 'Trang 1 · Cung–Cầu & Điều phối ngày mai'],
                        ['page2', 'Trang 2 · Chẩn đoán Hủy chuyến & Mưa ngập'],
                        ['page3', 'Trang 3 · Tài xế mới & Giữ chân Cohort'],
                      ].map(([k, lbl]) =>
                        h(
                          'button',
                          {
                            key: k,
                            type: 'button',
                            onClick: () => setDashTab(k),
                            className: `px-3.5 py-2 rounded-lg whitespace-nowrap transition-all ${
                              dashTab === k ? 'glossy-black bg-[#0B1120] text-[#FFC400] shadow-xs' : 'text-slate-600 hover:text-[#0F172A]'
                            }`,
                          },
                          lbl
                        )
                      )
                    ),
                    h(
                      'span',
                      { className: `px-2.5 py-1 rounded-full text-[11px] font-bold whitespace-nowrap ${activeData.sourceMode === 'DEFAULT' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-[#FFC400] text-[#0F172A]'}` },
                      activeData.sourceLabel
                    )
                  ),

                  // Global Synchronized Filters
                  h(
                    'div',
                    { className: 'pt-2.5 border-t border-slate-100 flex flex-wrap items-center gap-3' },
                    h('div', { className: 'flex items-center gap-1.5 text-xs font-bold text-[#0F172A]' }, h(Icon, { name: 'filter', className: 'w-4 h-4 text-[#FFC400]' }), 'Bộ lọc đồng bộ:'),
                    h(
                      'select',
                      {
                        value: filters.period,
                        onChange: (e) => setFilters((f) => ({ ...f, period: e.target.value })),
                        className: 'text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-[#0F172A]',
                      },
                      activeData.overview.periods.map((p) => h('option', { key: p.id, value: p.id }, p.label))
                    ),
                    h(
                      'select',
                      {
                        value: filters.zoneScope,
                        onChange: (e) => setFilters((f) => ({ ...f, zoneScope: e.target.value })),
                        className: 'text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-[#0F172A] max-w-[220px]',
                      },
                      h('option', { value: 'ALL' }, 'Tất cả 30 khu vực TP.HCM'),
                      h('optgroup', { label: 'Theo Loại khu vực' }, h('option', { value: 'ZT:Trung tâm' }, 'Nhóm: Trung tâm (6 khu)'), h('option', { value: 'ZT:Nội thành' }, 'Nhóm: Nội thành (18 khu)'), h('option', { value: 'ZT:Ven ngoại thành' }, 'Nhóm: Ven ngoại thành (6 khu)')),
                      h('optgroup', { label: 'Từng Khu vực' }, activeData.overview.zones.map((z) => h('option', { key: z.zone_id, value: z.zone_id }, `${z.zone_id} – ${z.zone_name}`)))
                    ),
                    h(
                      'select',
                      {
                        value: filters.service,
                        onChange: (e) => setFilters((f) => ({ ...f, service: e.target.value })),
                        className: 'text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-[#0F172A]',
                      },
                      h('option', { value: 'ALL' }, 'Tất cả dịch vụ'),
                      activeData.overview.services.map((s, idx) => h('option', { key: s, value: String(idx) }, s))
                    ),
                    h(
                      'div',
                      { className: 'inline-flex rounded-xl bg-slate-100 p-0.5 text-xs font-semibold' },
                      [['ALL', 'Tất cả'], ['RAIN', 'Có mưa'], ['DRY', 'Không mưa']].map(([k, lbl]) =>
                        h('button', { key: k, type: 'button', onClick: () => setFilters((f) => ({ ...f, weather: k })), className: `px-2.5 py-1 rounded-lg whitespace-nowrap transition-all ${filters.weather === k ? 'glossy-black bg-[#0B1120] text-[#FFC400]' : 'text-slate-600 hover:text-[#0F172A]'}` }, lbl)
                      )
                    ),
                    isFiltered &&
                      h('button', { type: 'button', onClick: resetFilters, className: 'ml-auto inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold' }, h(Icon, { name: 'reset', className: 'w-3.5 h-3.5' }), 'Đặt lại')
                  )
                ),

                dashTab === 'page1' &&
                  h(Page1Dispatch, {
                    overview: activeData.overview,
                    dispatch: activeData.dispatch,
                    filters,
                    filteredKpi,
                    selectedZonesSet,
                    selectedDay,
                    setSelectedDay,
                    tomorrowSlots,
                    onExportPage1Csv: handleExportCurrentCsv,
                    sourceMode: activeData.sourceMode,
                  }),
                dashTab === 'page2' &&
                  h(Page2Cancellations, {
                    overview: activeData.overview,
                    cancelData: activeData.cancelData,
                    filters,
                    filteredKpi,
                    selectedZonesSet,
                  }),
                dashTab === 'page3' &&
                  h(Page3Survival, {
                    survival: activeData.survival,
                    filters,
                    filteredKpi,
                    overview: activeData.overview,
                    sourceMode: activeData.sourceMode,
                  })
              ),

            // HẠNG MỤC G (BG7): AI AGENT CHAT + 30-QUESTION EVALUATION TAB
            activeSection === 'secG' &&
              h(Page4Agent, {
                user,
                catalog,
                initialSubTab: agentSubTab,
              }),

            // HẠNG MỤC H (BG8-BG10): 4 IT FLOWS, 4 PROPOSALS & REPORT CENTER
            activeSection === 'secH' && h(SectionH, { catalog }),

            // TRUST FOOTER BANNER
            h(TrustFooterBanner, {
              trust: activeData.overview.meta_trust,
              onOpenDrawer: () => setTrustOpen(true),
            }),

            // GLOBAL ACADEMIC DISCLAIMER FOOTER
            h(
              'footer',
              { className: 'mt-4 pt-3 border-t border-slate-200/80 text-[11.5px] text-slate-500 text-center leading-relaxed' },
              'Lưu ý học tập (DA301 – Đề 05): Đây là tình huống mô phỏng phục vụ học tập. Toàn bộ dữ liệu và nhân vật là giả định, không phản ánh số liệu hay nhận định chính thức về Be Group.'
            )
          )
        )
      ),

      // MODALS & DRAWERS
      h(TrustDrawer, {
        open: trustOpen,
        onClose: () => setTrustOpen(false),
        trust: activeData.overview.meta_trust,
      }),
      h(DataSwitcherModal, {
        open: dataModalOpen,
        onClose: () => setDataModalOpen(false),
        baseData,
        activeSourceMode: activeData.sourceMode,
        activeSourceLabel: activeData.sourceLabel,
        user,
        onApplyDataset: handleApplyDataset,
        onRestoreDefault: handleRestoreDefault,
      })
    )
  );
}

const root = window.ReactDOM.createRoot(document.getElementById('root'));
root.render(h(App));
