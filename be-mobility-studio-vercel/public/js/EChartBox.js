import { h, BE_FONT } from './utils.js';

const { useEffect, useRef } = window.React;

export function EChartBox({ option, height = 340, className = '' }) {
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
    const merged = {
      textStyle: { fontFamily: BE_FONT, color: '#0F172A' },
      ...option,
    };
    chartRef.current.setOption(merged, { notMerge: true, lazyUpdate: false });
  }, [option]);

  return h('div', {
    ref: boxRef,
    style: { height: typeof height === 'number' ? `${height}px` : height, width: '100%' },
    className,
  });
}
