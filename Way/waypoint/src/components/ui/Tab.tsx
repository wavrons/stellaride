import { useState, useRef, useEffect, type CSSProperties } from 'react';
import './Tab.css';

interface TabItem {
  label: string;
  value: string;
}

interface TabProps {
  tabs: TabItem[];
  activeTab?: string;
  onChange?: (value: string) => void;
  className?: string;
}

export function Tab({ tabs, activeTab, onChange, className = '' }: TabProps) {
  const [selected, setSelected] = useState(activeTab || tabs[0]?.value || '');
  const [indicatorStyle, setIndicatorStyle] = useState<CSSProperties>({});
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (activeTab) setSelected(activeTab);
  }, [activeTab]);

  useEffect(() => {
    const idx = tabs.findIndex(t => t.value === selected);
    const el = tabRefs.current[idx];
    if (el && containerRef.current) {
      const containerRect = containerRef.current.getBoundingClientRect();
      const elRect = el.getBoundingClientRect();
      setIndicatorStyle({
        width: elRect.width,
        transform: `translateX(${elRect.left - containerRect.left}px)`,
      });
    }
  }, [selected, tabs]);

  const handleSelect = (value: string) => {
    setSelected(value);
    onChange?.(value);
  };

  return (
    <div className={`tab-bar ${className}`} ref={containerRef}>
      <div className="tab-indicator" style={indicatorStyle} />
      {tabs.map((tab, i) => (
        <button
          key={tab.value}
          ref={el => { tabRefs.current[i] = el; }}
          className={`tab-item ${selected === tab.value ? 'tab-active' : ''}`}
          onClick={() => handleSelect(tab.value)}
          role="tab"
          aria-selected={selected === tab.value}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}
