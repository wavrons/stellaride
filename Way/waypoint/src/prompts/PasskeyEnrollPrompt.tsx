import { useEffect, useState } from 'react';
import { FaceMask } from '@phosphor-icons/react';
import { useAuth } from '@/hooks';
import {
  recordPromptDecision,
  registerPasskey,
  shouldOfferPasskey,
} from '@/lib/passkey';
import './PasskeyEnrollPrompt.css';

/**
 * Offered once per user per device, on the first authenticated load where the device
 * has a platform authenticator and the account has no passkey yet.
 *
 * This enrolls an ACCOUNT passkey (Supabase webauthn factor) for signing in. It is not
 * the offline cache unlock in Settings — that one is a local ceremony and stays separate.
 * The copy says which is which, because both are "Face ID" to the user.
 */
export default function PasskeyEnrollPrompt() {
  const { user, loading } = useAuth();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (loading || !user) return;
    let cancelled = false;
    void shouldOfferPasskey(user.id).then((offer) => {
      if (!cancelled && offer) setOpen(true);
    });
    return () => {
      cancelled = true;
    };
  }, [user, loading]);

  if (!open || !user) return null;

  const decline = () => {
    recordPromptDecision(user.id, 'declined');
    setOpen(false);
  };

  const enroll = async () => {
    setBusy(true);
    setError(null);
    const result = await registerPasskey();
    setBusy(false);

    if (result.ok) {
      recordPromptDecision(user.id, 'enrolled');
      setOpen(false);
      return;
    }
    if (result.reason === 'cancelled') {
      // Dismissing the system sheet is not a decision to never be asked again.
      setError('已取消，可稍後再設定');
      return;
    }
    // A genuine failure shouldn't trap the user in a modal on every launch.
    recordPromptDecision(user.id, 'declined');
    setError('目前無法設定，稍後可在 Settings 再試');
  };

  return (
    <div className="wp-passkey" role="dialog" aria-modal="true" aria-labelledby="wp-passkey-title">
      <div className="wp-passkey__backdrop" onClick={busy ? undefined : decline} />
      <div className="wp-passkey__sheet">
        <FaceMask size={32} weight="light" className="wp-passkey__icon" />
        <h2 className="wp-passkey__title" id="wp-passkey-title">
          用 Face ID 登入
        </h2>
        <p className="wp-passkey__body">
          設定後，下次登入不用輸入密碼，直接用 Face ID 就好。
        </p>
        <p className="wp-passkey__note">
          這是帳號登入用的 passkey，和 Settings 裡的「離線資料解鎖」是兩件事。
        </p>

        {error && <p className="wp-passkey__error">{error}</p>}

        <button className="wp-passkey__primary" onClick={enroll} disabled={busy}>
          {busy ? '等待 Face ID…' : '設定 Face ID'}
        </button>
        <button className="wp-passkey__secondary" onClick={decline} disabled={busy}>
          稍後再說
        </button>
      </div>
    </div>
  );
}
