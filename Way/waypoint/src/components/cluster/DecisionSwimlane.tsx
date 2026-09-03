import type { BundlePlace, FlowSwimlaneNode } from '@/types/bundle';
import { formatPrice, pickText } from '@/components/waypoint';
import { useAppLocale } from '@/i18n';
import { PlaceMedia } from './PlaceMedia';
import './cluster.css';

/**
 * Alternatives at ONE decision point (design-spec §6.6, §14.14, PRD FR-03).
 *
 *   附近晚餐
 *   [ Puntulina ] [ Konoba Kantinon ] →
 *
 * One horizontal decision block with local scrolling. These cards are genuine
 * alternatives — "eat at one of these" — not a category listing. Not every food or
 * coffee group becomes a swimlane (§6.6); the authoring decides, and every swimlane in
 * the bundle carries 2+ options by validator rule.
 *
 * The label is authored and localized: "附近晚餐", "Brera 晚餐", "返回 Premantura 後".
 * It is not generated from the places' roles.
 */
export function DecisionSwimlane({
  node,
  places,
  onOpenDetail,
  onOpenPhoto,
}: {
  node: FlowSwimlaneNode;
  places: Record<string, BundlePlace>;
  onOpenDetail: (place: BundlePlace) => void;
  onOpenPhoto: (url: string, alt: string) => void;
}) {
  const locale = useAppLocale();
  const label = pickText(node.label, locale);
  const options = node.placeSlugs
    .map((slug) => places[slug])
    .filter((place): place is BundlePlace => !!place);

  if (options.length < 2) return null;

  return (
    <section className="wp-lane" aria-label={label ?? 'Options'}>
      {label ? <h3 className="wp-lane__label">{label}</h3> : null}

      <div className="wp-lane__track">
        {options.map((place) => {
          const title = pickText(place.localizedName, locale) ?? place.name;
          const price = formatPrice(place.price);
          return (
            <article className="wp-lane__card" key={place.slug}>
              <PlaceMedia
                path={place.image}
                name={title}
                variant="card"
                onOpenPhoto={onOpenPhoto}
              />
              <button
                type="button"
                className="wp-lane__body"
                onClick={() => onOpenDetail(place)}
              >
                <span className="wp-lane__title">{title}</span>
                {price ? <span className="wp-lane__meta">{price}</span> : null}
              </button>
            </article>
          );
        })}
      </div>
    </section>
  );
}
