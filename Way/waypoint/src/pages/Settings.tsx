import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ArrowClockwise,
  CloudSlash,
  FaceMask,
  Fingerprint,
  Globe,
  Keyhole,
  SignOut,
  UserCircle,
} from '@phosphor-icons/react';
import { BottomNav } from '@/components/waypoint';
import { useAuth } from '@/hooks';
import { setAppLocale, useAppLocale, type AppLocale } from '@/i18n';
import { readCache, type CachedBundle } from '@/lib/tripCache';
import {
  enrollBiometrics,
  isBiometricsEnrolled,
  isPinSet,
  isPlatformAuthenticatorAvailable,
} from '@/lib/deviceGate';
import { hasPasskey, isPasskeySupported, recordPromptDecision, registerPasskey } from '@/lib/passkey';
import PinSetup from '@/prompts/PinSetup';
import './Settings.css';

/**
 * Global/device utility only (design-spec §9, PRD FR-06). Flights, stays, transport and
 * trip bookings belong to Trip and must not be repeated here.
 */

/** One state machine for every security row, so the three stay consistent. */
type RowState = 'unsupported' | 'ready' | 'done' | 'busy' | 'unknown';

function SecurityRow({
  icon,
  label,
  state,
  value,
  onPress,
}: {
  icon: ReactNode;
  label: string;
  state: RowState;
  value: string;
  onPress?: () => void;
}) {
  const actionable = state === 'ready' && !!onPress;
  return (
    <button
      className={`wp-set__row wp-set__row--action ${state === 'done' ? 'is-done' : ''}`}
      onClick={actionable ? onPress : undefined}
      disabled={!actionable}
      aria-disabled={!actionable}
    >
      {icon}
      <span className="wp-set__label">{label}</span>
      <span className={`wp-set__value ${state === 'done' ? 'wp-set__value--done' : ''}`}>
        {value}
      </span>
    </button>
  );
}

export default function Settings() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const locale = useAppLocale();
  const { user, signOut } = useAuth();

  const [cache, setCache] = useState<CachedBundle | null>(null);
  const [online, setOnline] = useState(() => navigator.onLine);
  const [canBiometric, setCanBiometric] = useState<boolean | null>(null);
  const [biometricOn, setBiometricOn] = useState(false);
  const [pinOn, setPinOn] = useState(false);
  const [passkeyOn, setPasskeyOn] = useState<boolean | null>(null);
  const [busy, setBusy] = useState<null | 'unlock' | 'passkey'>(null);
  const [showPinSetup, setShowPinSetup] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());

  const rowValue: Record<RowState, string> = {
    unsupported: t('settings.unsupported'),
    ready: t('settings.ready'),
    done: t('settings.done'),
    busy: t('settings.busy'),
    unknown: t('settings.unknown'),
  };

  const refresh = useCallback(async () => {
    setNow(Date.now());
    setCache(readCache());
    setBiometricOn(isBiometricsEnrolled());
    setPinOn(isPinSet());
    setCanBiometric(await isPlatformAuthenticatorAvailable());
    setPasskeyOn(isPasskeySupported() ? await hasPasskey() : null);
  }, []);

  useEffect(() => {
    const initialRefresh = window.setTimeout(() => void refresh(), 0);
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.clearTimeout(initialRefresh);
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, [refresh]);

  // --- row states -----------------------------------------------------------
  const passkeyState: RowState = (() => {
    if (busy === 'passkey') return 'busy';
    if (!isPasskeySupported() || canBiometric === false) return 'unsupported';
    if (passkeyOn === true) return 'done';
    if (passkeyOn === false) return 'ready';
    return 'unknown'; // listFactors unreachable — don't claim either way
  })();

  const unlockState: RowState = (() => {
    if (busy === 'unlock') return 'busy';
    if (canBiometric === null) return 'unknown';
    if (canBiometric === false) return 'unsupported';
    return biometricOn ? 'done' : 'ready';
  })();

  // PIN deliberately stays actionable once set: it is the fallback when biometrics
  // fail, and locking it would leave no way to change a forgotten PIN mid-trip.
  const pinState: RowState = pinOn ? 'done' : 'ready';

  const syncedLabel = (() => {
    if (!cache?.fetchedAt) return t('settings.neverSynced');
    const then = new Date(cache.fetchedAt);
    const mins = Math.round((now - then.getTime()) / 60000);
    if (mins < 1) return t('settings.justNow');
    if (mins < 60) return t('settings.minutesAgo', { count: mins });
    const hrs = Math.round(mins / 60);
    if (hrs < 24) return t('settings.hoursAgo', { count: hrs });
    return then.toLocaleDateString(locale === 'zh-Hant' ? 'zh-TW' : 'en-US');
  })();

  // --- actions --------------------------------------------------------------
  const handlePasskey = async () => {
    setBusy('passkey');
    setMessage(null);
    const r = await registerPasskey();
    if (r.ok && user) recordPromptDecision(user.id, 'enrolled');
    setMessage(
      r.ok
        ? t('settings.passkeySet')
        : r.reason === 'cancelled'
          ? t('settings.passkeyCancelled')
          : t('settings.passkeyFailed'),
    );
    setBusy(null);
    await refresh();
  };

  const handleUnlock = async () => {
    setBusy('unlock');
    setMessage(null);
    // The ceremony measured 3.5-3.8s on device; the busy state is not decorative.
    const ok = await enrollBiometrics(user?.email ?? 'waypoint');
    setMessage(ok ? t('settings.unlockSet') : t('settings.unlockFailed'));
    setBusy(null);
    await refresh();
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/login', { replace: true });
  };

  return (
    <>
      <main className="wp-set">
        <h1 className="wp-set__title">{t('settings.title')}</h1>

        <section className="wp-set__section">
          <h2 className="wp-set__heading">{t('settings.security')}</h2>

          <SecurityRow
            icon={<FaceMask size={20} weight="light" className="wp-set__icon" />}
            label={t('settings.accountPasskey')}
            state={passkeyState}
            value={rowValue[passkeyState]}
            onPress={handlePasskey}
          />

          <SecurityRow
            icon={<Fingerprint size={20} weight="light" className="wp-set__icon" />}
            label={t('settings.offlineUnlock')}
            state={unlockState}
            value={rowValue[unlockState]}
            onPress={handleUnlock}
          />

          <button
            className={`wp-set__row wp-set__row--action ${pinState === 'done' ? 'is-done' : ''}`}
            onClick={() => setShowPinSetup(true)}
            disabled={busy !== null}
          >
            <Keyhole size={20} weight="light" className="wp-set__icon" />
            <span className="wp-set__label">{t('settings.backupPin')}</span>
            <span
              className={`wp-set__value ${pinState === 'done' ? 'wp-set__value--done' : ''}`}
            >
              {pinOn ? t('settings.pinDone') : rowValue.ready}
            </span>
          </button>


          <p className="wp-set__note">
            <strong>{t('settings.passkeyNoteLead')}</strong>
            {t('settings.passkeyNote')}
            <br />
            <strong>{t('settings.unlockNoteLead')}</strong>
            {t('settings.unlockNote')}
          </p>
        </section>

        <section className="wp-set__section">
          <h2 className="wp-set__heading">{t('settings.device')}</h2>

          <div className="wp-set__row">
            <CloudSlash size={20} weight="light" className="wp-set__icon" />
            <span className="wp-set__label">{t('settings.offlineData')}</span>
            <span className="wp-set__value">
              {cache ? t('settings.cached') : t('settings.uncached')}
              {!online && <span className="wp-set__badge">{t('settings.offline')}</span>}
            </span>
          </div>

          <div className="wp-set__row">
            <ArrowClockwise size={20} weight="light" className="wp-set__icon" />
            <span className="wp-set__label">{t('settings.lastSync')}</span>
            <span className="wp-set__value">{syncedLabel}</span>
          </div>
        </section>

        <section className="wp-set__section">
          <h2 className="wp-set__heading">{t('settings.language')}</h2>

          <div className="wp-set__row">
            <Globe size={20} weight="light" className="wp-set__icon" />
            <span className="wp-set__label">{t('settings.language')}</span>
            <span className="wp-set__value">
              {locale === 'zh-Hant' ? t('settings.traditionalChinese') : t('settings.english')}
            </span>
          </div>

          <div className="wp-set__language" role="group" aria-label={t('settings.language')}>
            {(['en', 'zh-Hant'] as AppLocale[]).map((option) => (
              <button
                key={option}
                type="button"
                className={`wp-set__language-option${locale === option ? ' is-active' : ''}`}
                onClick={() => void setAppLocale(option)}
                aria-pressed={locale === option}
              >
                {option === 'zh-Hant'
                  ? t('settings.traditionalChinese')
                  : t('settings.english')}
              </button>
            ))}
          </div>

          <p className="wp-set__note">{t('settings.followDevice')}</p>
        </section>

        <section className="wp-set__section">
          <h2 className="wp-set__heading">{t('settings.account')}</h2>

          <div className="wp-set__row">
            <UserCircle size={20} weight="light" className="wp-set__icon" />
            <span className="wp-set__label">{t('settings.account')}</span>
            <span className="wp-set__value wp-set__value--truncate">
              {user?.email ?? t('settings.unknown')}
            </span>
          </div>

          <button className="wp-set__row wp-set__row--action" onClick={handleSignOut}>
            <SignOut size={20} weight="light" className="wp-set__icon wp-set__icon--danger" />
            <span className="wp-set__label wp-set__label--danger">{t('settings.signOut')}</span>
          </button>
        </section>

        {message && (
          <p className="wp-set__message" role="status">
            {message}
          </p>
        )}
      </main>
      <BottomNav />

      {showPinSetup && (
        <PinSetup
          onDone={() => {
            setShowPinSetup(false);
            setMessage(t('settings.pinSet'));
            void refresh();
          }}
          onCancel={() => setShowPinSetup(false)}
        />
      )}
    </>
  );
}
