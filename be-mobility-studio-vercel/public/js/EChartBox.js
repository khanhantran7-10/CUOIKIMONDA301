import { h, BE_FONT } from './utils.js';

const { useEffect, useRef, useState } = window.React;

export const BE_CHART_COLORS = ['#0F172A', '#FFC400', '#10B981', '#EF4444', '#3B82F6', '#64748B'];

function enhanceOptionTypography(option) {
  if (!option || typeof option !== 'object') return option;
  const out = {
    color: BE_CHART_COLORS,
    textStyle: { fontFamily: BE_FONT, fontSize: 12.5, color: '#334155' },
    ...option,
  };
  if (out.legend && !Array.isArray(out.legend)) {
    out.legend = {
      ...out.legend,
      textStyle: {
        fontFamily: BE_FONT,
        fontSize: 13,
        color: '#334155',
        ...(out.legend.textStyle || {}),
        fontSize: Math.max(13, Number(out.legend.textStyle?.fontSize || 13)),
      },
    };
  }
  const boostAxis = (ax) => {
    if (!ax) return ax;
    if (Array.isArray(ax)) return ax.map(boostAxis);
    return {
      ...ax,
      axisLabel: {
        fontFamily: BE_FONT,
        color: '#334155',
        ...(ax.axisLabel || {}),
        fontSize: Math.max(12, Number(ax.axisLabel?.fontSize || 12)),
      },
      nameTextStyle: ax.name
        ? {
            fontFamily: BE_FONT,
            fontWeight: 600,
            color: '#334155',
            ...(ax.nameTextStyle || {}),
            fontSize: Math.max(12.5, Number(ax.nameTextStyle?.fontSize || 12.5)),
          }
        : ax.nameTextStyle,
    };
  };
  if (out.xAxis) out.xAxis = boostAxis(out.xAxis);
  if (out.yAxis) out.yAxis = boostAxis(out.yAxis);
  return out;
}

function EChartCanvas({ option, height, className = '' }) {
  const boxRef = useRef(null);
  const chartRef = useRef(null);

  useEffect(() => {
    const el = boxRef.current;
    if (!el || !window.echarts) return undefined;

    const inst = window.echarts.init(el, null, { renderer: 'canvas' });
    chartRef.current = inst;

    const onResize = () => inst.resize();
    const ro = new ResizeObserver(onResize);
    ro.observe(el);
    window.addEventListener('beforeprint', onResize);
    window.addEventListener('afterprint', onResize);

    return () => {
      window.removeEventListener('beforeprint', onResize);
      window.removeEventListener('afterprint', onResize);
      ro.disconnect();
      inst.dispose();
      chartRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!chartRef.current || !option) return;
    const merged = enhanceOptionTypography(option);
    chartRef.current.setOption(merged, { notMerge: true, lazyUpdate: false });
  }, [option]);

  return h('div', {
    ref: boxRef,
    style: { height: typeof height === 'number' ? `${height}px` : height, width: '100%' },
    className,
  });
}

export function EChartBox({ option, height = 400, className = '', title = '', expandable = true }) {
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    if (!expanded) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setExpanded(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [expanded]);

  return h(
    'div',
    { className: `relative w-full ${className}` },
    expandable &&
      h(
        'div',
        { className: 'flex justify-end mb-1.5 no-print' },
        h(
          'button',
          {
            type: 'button',
            onClick: () => setExpanded(true),
            title: 'Phóng to biểu đồ toàn màn hình để trình chiếu',
            className:
              'inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-[#0F172A] text-slate-700 hover:text-[#FFC400] border border-slate-200 text-xs font-medium transition-colors whitespace-nowrap',
          },
          'Phóng to ⤢'
        )
      ),
    h(EChartCanvas, { option, height }),
    expanded &&
      h(
        'div',
        {
          onClick: () => setExpanded(false),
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
            { className: 'px-5 py-3.5 obsidian-header text-white flex items-center justify-between gap-3 shrink-0' },
            h(
              'div',
              { className: 'min-w-0' },
              h('div', { className: 'text-sm sm:text-base font-semibold text-white truncate' }, title || 'Chế độ Phóng to Biểu đồ (Trình chiếu)'),
              h('div', { className: 'text-xs text-slate-300' }, 'Nhấn phím ESC hoặc nút Đóng để quay lại')
            ),
            h(
              'button',
              {
                type: 'button',
                onClick: () => setExpanded(false),
                className: 'px-3.5 py-1.5 rounded-xl bg-[#FFC400] hover:bg-[#E5B000] text-[#0F172A] text-xs font-semibold whitespace-nowrap shrink-0',
              },
              'Đóng ✕'
            )
          ),
          h(
            'div',
            { className: 'flex-1 p-4 sm:p-6 min-h-0' },
            h(EChartCanvas, { option, height: '100%' })
          )
        )
      )
  );
}
