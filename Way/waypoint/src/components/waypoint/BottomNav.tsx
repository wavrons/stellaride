import { NavLink } from 'react-router-dom';
import { BookOpen, Compass, Sun, Gear } from '@phosphor-icons/react';
import type { CSSProperties, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useRouteTransition } from './RouteTransitionContext';
import './waypoint-ui.css';

/**
 * Compact Liquid Glass bottom nav (design-spec §3.1, §14.2).
 *
 * Top-level pages only. Cluster and Photo Viewer must not render it at all — they do
 * not pass `false` to a prop, they simply do not mount this component (hard rules 14,
 * design-spec §6.7). Height is 52px plus the safe-area inset: the previously generated
 * 70–80px bar spent vertical space the Day page needs.
 *
 * Explore stays out of the DOM until it ships (§3.1).
 */
export interface BottomNavProps {
  /** Only pass true once Explore actually exists (P2). */
  showExplore?: boolean;
}

const ICON_SIZE = 20;

export function BottomNav({ showExplore = false }: BottomNavProps) {
  const { visualPath } = useRouteTransition();
  const { t } = useTranslation();
  const items: Array<{ to: string; label: string; icon: ReactNode }> = [
    { to: '/trip', label: t('nav.trip'), icon: <BookOpen size={ICON_SIZE} /> },
    { to: '/day', label: t('nav.day'), icon: <Sun size={ICON_SIZE} /> },
    ...(showExplore
      ? [{ to: '/explore', label: t('nav.explore'), icon: <Compass size={ICON_SIZE} /> }]
      : []),
    { to: '/settings', label: t('nav.settings'), icon: <Gear size={ICON_SIZE} /> },
  ];
  const activeIndex = Math.max(
    0,
    items.findIndex((item) => visualPath === item.to || visualPath.startsWith(`${item.to}/`)),
  );
  const navStyle = {
    '--wp-nav-index': activeIndex,
    '--wp-nav-count': items.length,
  } as CSSProperties;

  return (
    <nav className="wp-nav" style={navStyle} aria-label={t('nav.primary')}>
      <span className="wp-nav__indicator" aria-hidden="true" />
      {items.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          className={({ isActive }) => `wp-nav__item${isActive ? ' active' : ''}`}
        >
          {item.icon}
          <span>{item.label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
