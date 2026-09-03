import type { BundlePlace } from '@/types/bundle';
import {
  formatDurationMax,
  formatOpeningHours,
  formatPriceDetail,
  formatReservation,
  formatTime,
  paragraphs,
  pickText,
} from '@/components/waypoint';
import { useTranslation } from 'react-i18next';
import { useAppLocale } from '@/i18n';
import './overlay.css';

/**
 * THE Item Detail content contract (design-spec §8.1, PRD FR-05).
 *
 * One content model, rendered identically by the Bottom Sheet and the Side Panel. The
 * presentations differ in geometry and choreography only — if a field appears in one it
 * appears in the other, which is the whole point of sharing this component.
 *
 * NO IMAGE, EVER (hard rule 8). Not a prop, not a slot, not conditional. Place imagery
 * has its own full-screen Photo Viewer, and the sheet is the text/operational layer.
 *
 * Null rows disappear completely (§8.1). With `description` null for 64 of 65 places,
 * most of this is currently the absent path, and a place with only a name and an address
 * must still look deliberate.
 */

export interface ItemDetailContentProps {
  place: BundlePlace;
  /** For the "name + city" map fallback when a place has no coordinates. */
  city?: string;
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="wp-detail__row">
      <dt className="wp-detail__label">{label}</dt>
      <dd className="wp-detail__value">{value}</dd>
    </div>
  );
}

export function ItemDetailContent({ place }: ItemDetailContentProps) {
  const { t } = useTranslation();
  const locale = useAppLocale();
  // One active language, never a bilingual pair (design-spec §17).
  const title = pickText(place.localizedName, locale) ?? place.name;

  const body = paragraphs(pickText(place.description, locale));
  const duration = formatDurationMax(place.durationMinutes, locale);
  const hours = formatOpeningHours(place.openingHours, locale);
  const lastEntry = formatTime(place.lastEntry);
  const price = formatPriceDetail(place.price, locale);
  const reservation = formatReservation(
    place.reservation,
    place.reservationTime,
    place.reservationApproximate,
    locale,
  );
  const hoursNote = pickText(place.openingHours?.note ?? null, locale);
  const note = pickText(place.note, locale);
  const why = place.why.map((entry) => pickText(entry, locale)).filter((v): v is string => !!v);

  return (
    <div className="wp-detail">
      <h2 className="wp-detail__title">{title}</h2>

      {body.length ? (
        <div className="wp-detail__prose">
          {body.map((paragraph, index) => (
            <p key={index}>{paragraph}</p>
          ))}
        </div>
      ) : null}

      {why.length ? (
        <ul className="wp-detail__why">
          {why.map((entry, index) => (
            <li key={index}>{entry}</li>
          ))}
        </ul>
      ) : null}

      <dl className="wp-detail__rows">
        {duration ? <Row label={t('detail.duration')} value={duration} /> : null}
        {hours ? <Row label={t('detail.hours')} value={hours} /> : null}
        {lastEntry ? <Row label={t('detail.lastEntry')} value={lastEntry} /> : null}
        {price ? <Row label={t('detail.admission')} value={price} /> : null}
        {reservation ? <Row label={t('detail.reservation')} value={reservation} /> : null}
        {place.address ? <Row label={t('detail.address')} value={place.address} /> : null}
      </dl>

      {hoursNote ? <p className="wp-detail__note">{hoursNote}</p> : null}
      {note ? <p className="wp-detail__note">{note}</p> : null}
    </div>
  );
}
