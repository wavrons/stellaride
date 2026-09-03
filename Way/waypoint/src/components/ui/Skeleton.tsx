import './Skeleton.css';

interface SkeletonProps {
  width?: number | string;
  height?: number | string;
  variant?: 'rect' | 'circle' | 'pill' | 'card';
  className?: string;
  style?: React.CSSProperties;
}

function Skeleton({ width, height, variant = 'rect', className = '', style }: SkeletonProps) {
  const variantClass = variant === 'rect' ? '' : `skel-${variant}`;
  return (
    <div
      className={`skel ${variantClass} ${className}`.trim()}
      style={{ width, height, ...style }}
    />
  );
}

/* ── Page-specific skeleton screens ── */

export function TripDetailSkeleton() {
  return (
    <>
      {/* Header: back + dots */}
      <div className="td-skel-header">
        <Skeleton width={24} height={24} variant="circle" />
        <Skeleton width={44} height={44} variant="circle" />
      </div>

      {/* Title */}
      <div className="td-skel-title">
        <Skeleton width="70%" height={36} />
      </div>

      {/* Tab bar */}
      <div className="td-skel-tabs">
        <Skeleton width="100%" height={51} variant="pill" />
      </div>

      {/* Info pills */}
      <div className="td-skel-pills">
        <Skeleton width="65%" height={36} variant="pill" />
        <Skeleton width="45%" height={36} variant="pill" />
        <Skeleton width="55%" height={36} variant="pill" />
      </div>

      {/* Flight card */}
      <div className="td-skel-flight">
        <Skeleton width="100%" height={176} variant="card" />
      </div>

      {/* Hotel card */}
      <div className="td-skel-hotel">
        <Skeleton width="100%" height={137} variant="card" />
      </div>
    </>
  );
}

export function ItinerarySkeleton() {
  return (
    <>
      {/* Header */}
      <div className="td-skel-header">
        <Skeleton width={24} height={24} variant="circle" />
        <Skeleton width={44} height={44} variant="circle" />
      </div>

      {/* Title */}
      <div className="td-skel-title">
        <Skeleton width="60%" height={36} />
      </div>

      {/* Tab bar */}
      <div className="td-skel-tabs">
        <Skeleton width="100%" height={51} variant="pill" />
      </div>

      {/* Day selector pills */}
      <div className="it-skel-days">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} width={52} height={68} variant="pill" style={{ flexShrink: 0 }} />
        ))}
      </div>

      {/* Activity cards */}
      <div className="it-skel-cards">
        <Skeleton width="100%" height={88} variant="card" />
        <Skeleton width="100%" height={88} variant="card" />
        <Skeleton width="100%" height={88} variant="card" />
      </div>
    </>
  );
}

export function TodoSkeleton() {
  return (
    <>
      {/* Header */}
      <div className="td-skel-header">
        <Skeleton width={24} height={24} variant="circle" />
        <Skeleton width={44} height={44} variant="circle" />
      </div>

      {/* Title */}
      <div className="td-skel-title">
        <Skeleton width="55%" height={36} />
      </div>

      {/* Tab bar */}
      <div className="td-skel-tabs">
        <Skeleton width="100%" height={51} variant="pill" />
      </div>

      {/* Progress bar */}
      <div className="todo-skel-progress">
        <Skeleton width="40%" height={16} style={{ marginBottom: 8 }} />
        <Skeleton width="100%" height={8} variant="pill" />
      </div>

      {/* Task groups */}
      <div className="todo-skel-groups">
        {Array.from({ length: 2 }).map((_, g) => (
          <div className="todo-skel-group" key={g}>
            <Skeleton width={100} height={16} />
            <Skeleton width="100%" height={52} variant="card" />
            <Skeleton width="100%" height={52} variant="card" />
            <Skeleton width="100%" height={52} variant="card" />
          </div>
        ))}
      </div>
    </>
  );
}

export function TripsSkeleton() {
  return (
    <>
      {/* Header: MY TRIPS + avatar */}
      <div className="trips-skel-header">
        <Skeleton width={157} height={28} />
        <Skeleton width={44} height={44} variant="circle" />
      </div>

      {/* Card grid */}
      <div className="trips-skel-grid">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} width={167} height={222} variant="card" style={{ borderRadius: 12 }} />
        ))}
      </div>
    </>
  );
}

export { Skeleton };
