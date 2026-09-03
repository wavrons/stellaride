import { usePlaceImage } from '@/hooks/usePlaceImage';
import clusterTransparent from '@/assets/placeholders/cluster-transparent.webp';
import './cluster.css';

/**
 * A place's image as its OWN hit target (design-spec §7, hard rule 9, PRD FR-04).
 *
 *   tap image      -> Photo Viewer
 *   tap body/title -> Item Detail
 *
 * Those must stay distinct, which is why this is a sibling `<button>` rather than a
 * region inside a larger link. Nesting one interactive element in another would collapse
 * the two actions into one and break §18's requirement that each have its own accessible
 * name.
 *
 * Returns null when the image cannot be resolved — no path, offline with nothing cached,
 * or a failed fetch. The caller then has no image affordance at all, rather than a
 * broken frame or a placeholder box masquerading as a photo. Today every place has
 * `image: null`, so null is the live path.
 */
export interface PlaceMediaProps {
  path: string | null;
  name: string;
  /** Geometry class: the primary block and a walkthrough thumbnail differ in ratio. */
  variant: 'primary' | 'thumb' | 'card';
  onOpenPhoto: (url: string, alt: string) => void;
}

export function PlaceMedia({ path, name, variant, onOpenPhoto }: PlaceMediaProps) {
  const { url } = usePlaceImage(path);

  /*
   * The primary block ALWAYS keeps its wrapper mounted and holds a 4:3 frame, so the
   * Cluster page never opens as plain text and never shifts when the image resolves.
   * The placeholder is transparent on purpose: it reserves geometry and nothing else —
   * no skeleton, no shimmer, no icon, no loading label.
   *
   * Thumbnails and cards still collapse when there is no image, because there the
   * text-only row is the designed fallback rather than a gap.
   */
  if (!url && variant !== 'primary') return null;

  if (!url) {
    return (
      <div className="wp-media wp-media--primary wp-media--reserved" aria-hidden="true">
        <img src={clusterTransparent} alt="" />
      </div>
    );
  }

  return (
    <button
      type="button"
      className={`wp-media wp-media--${variant}`}
      onClick={() => onOpenPhoto(url, name)}
      aria-label={`View photo of ${name}`}
    >
      <img src={url} alt="" loading="lazy" />
    </button>
  );
}
