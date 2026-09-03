import { useCallback, useEffect, useState } from 'react';
import { Backspace, X } from '@phosphor-icons/react';
import { setPin as persistPin } from '@/lib/deviceGate';
import './PinSetup.css';

const LENGTH = 6;

/**
 * Full-screen 6-digit PIN setup with confirmation.
 *
 * Entered twice; the PIN is only stored if both entries match. A mismatch discards
 * both and restarts, rather than keeping the first entry and asking again — otherwise
 * a typo in the first entry silently becomes the PIN.
 *
 * Uses its own keypad instead of a text input: the iOS keyboard covers a full-screen
 * layout, and a numeric input still allows paste and dictation, which makes the
 * confirm step meaningless.
 */
export default function PinSetup({
  onDone,
  onCancel,
}: {
  onDone: () => void;
  onCancel: () => void;
}) {
  const [step, setStep] = useState<'enter' | 'confirm'>('enter');
  const [first, setFirst] = useState('');
  const [digits, setDigits] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [shake, setShake] = useState(false);

  const fail = useCallback((message: string) => {
    setError(message);
    setShake(true);
    setDigits('');
    window.setTimeout(() => setShake(false), 420);
  }, []);

  // Runs when the sixth digit lands.
  useEffect(() => {
    if (digits.length !== LENGTH) return;

    if (step === 'enter') {
      setFirst(digits);
      setDigits('');
      setError(null);
      setStep('confirm');
      return;
    }

    if (digits !== first) {
      // Discard both: a typo in the first entry must not become the stored PIN.
      setFirst('');
      setStep('enter');
      fail('兩次輸入不一致，請重新設定');
      return;
    }

    void persistPin(digits)
      .then(onDone)
      .catch((e: Error) => {
        setFirst('');
        setStep('enter');
        fail(e.message);
      });
  }, [digits, step, first, fail, onDone]);

  const press = (d: string) => {
    if (digits.length >= LENGTH) return;
    setError(null);
    setDigits((v) => v + d);
  };

  const back = () => {
    setError(null);
    setDigits((v) => v.slice(0, -1));
  };

  return (
    <div className="wp-pin" role="dialog" aria-modal="true" aria-labelledby="wp-pin-title">
      <button className="wp-pin__close" onClick={onCancel} aria-label="取消">
        <X size={22} weight="light" />
      </button>

      <h2 className="wp-pin__title" id="wp-pin-title">
        {step === 'enter' ? '設定 6 位數 PIN' : '再輸入一次'}
      </h2>
      <p className="wp-pin__sub">
        {step === 'enter' ? 'Face ID 無法使用時的備用解鎖方式' : '確認兩次輸入相同'}
      </p>

      <div className={`wp-pin__dots ${shake ? 'is-shake' : ''}`} aria-live="polite">
        {Array.from({ length: LENGTH }, (_, i) => (
          <span key={i} className={`wp-pin__dot ${i < digits.length ? 'is-filled' : ''}`} />
        ))}
      </div>

      <p className={`wp-pin__error ${error ? 'is-visible' : ''}`} role="alert">
        {error ?? ' '}
      </p>

      <div className="wp-pin__keys">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
          <button key={d} className="wp-pin__key" onClick={() => press(d)}>
            {d}
          </button>
        ))}
        <span className="wp-pin__key wp-pin__key--empty" aria-hidden="true" />
        <button className="wp-pin__key" onClick={() => press('0')}>
          0
        </button>
        <button
          className="wp-pin__key wp-pin__key--fn"
          onClick={back}
          disabled={digits.length === 0}
          aria-label="刪除"
        >
          <Backspace size={22} weight="light" />
        </button>
      </div>
    </div>
  );
}
