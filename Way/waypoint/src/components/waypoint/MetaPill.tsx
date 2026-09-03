import type { ReactNode } from 'react';
import './waypoint-ui.css';

export interface MetaPillProps {
  icon?: ReactNode;
  /** Already-formatted display text. Null/empty means the caller should not render. */
  children: string;
  /** Semantic tone. Lime is reserved for real constraints; blue/cyan/gold carry metadata. */
  tone?: 'default' | 'accent' | 'transport' | 'duration' | 'price' | 'time' | 'info';
}

/**
 * Small compact pill (design-spec §5.4, §14.9). Deliberately smaller than the earlier
 * generated version, which read as a dashboard tile.
 *
 * There is no empty or placeholder state by design. A pill exists only when its fact
 * exists, so callers filter first and this component never has to render a dash.
 */
export function MetaPill({ icon, children, tone = 'default' }: MetaPillProps) {
  return (
    <span className={`wp-pill wp-pill--${tone}`}>
      {icon ? (
        <span className="wp-pill__icon" aria-hidden="true">
          {icon}
        </span>
      ) : null}
      <span className="wp-pill__label">{children}</span>
    </span>
  );
}

/**
 * Renders a row of pills, dropping the nulls. Returns null when nothing survives, so
 * the Day preview never reserves space for a fixed number of pills (§5.4).
 */
export function MetaPillRow({ children }: { children: ReactNode }) {
  return <div className="wp-pill-row">{children}</div>;
}
