import { useEffect, useState } from 'react';
import {
  enrollBiometrics,
  isBiometricsEnrolled,
  isBiometricsSupported,
  isPinSet,
  isPlatformAuthenticatorAvailable,
  isUnlocked,
  lock,
  setPin,
  unlockWithBiometrics,
  unlockWithPin,
} from '@/lib/deviceGate';

/**
 * Diagnostic route for the offline device gate. Reachable in production on purpose:
 * WebAuthn binds credentials to the RP ID (the hostname), and it requires a secure
 * context, so the only way to learn whether the ceremony works on the real phone
 * against the real origin is to run it there. Touches nothing but localStorage and the
 * platform authenticator — no trip data, no network.
 *
 * Not linked from anywhere. Delete once A7 verification is signed off.
 */
export default function DeviceGateTest() {
  const [log, setLog] = useState<string[]>([]);
  const [caps, setCaps] = useState<Record<string, unknown>>({});
  const [pin, setPinValue] = useState('');

  const say = (m: string) =>
    setLog((l) => [`${new Date().toLocaleTimeString()}  ${m}`, ...l].slice(0, 30));

  const refresh = async () => {
    setCaps({
      online: navigator.onLine,
      secureContext: window.isSecureContext,
      hostname: window.location.hostname,
      webauthnSupported: isBiometricsSupported(),
      platformAuthenticator: await isPlatformAuthenticatorAvailable(),
      biometricsEnrolled: isBiometricsEnrolled(),
      pinSet: isPinSet(),
      unlocked: isUnlocked(),
    });
  };

  useEffect(() => {
    void refresh();
    const h = () => void refresh();
    window.addEventListener('online', h);
    window.addEventListener('offline', h);
    return () => {
      window.removeEventListener('online', h);
      window.removeEventListener('offline', h);
    };
  }, []);

  const btn: React.CSSProperties = {
    display: 'block',
    width: '100%',
    padding: '14px',
    margin: '8px 0',
    fontSize: 16,
    borderRadius: 10,
    border: '1px solid #444',
    background: '#15171B',
    color: '#F5F5F2',
  };

  return (
    <div
      style={{
        background: '#08090B',
        color: '#F5F5F2',
        minHeight: '100vh',
        padding: 20,
        fontFamily: '-apple-system, system-ui, sans-serif',
      }}
    >
      <h1 style={{ fontSize: 20, marginBottom: 4 }}>Device gate diagnostic</h1>
      <p style={{ color: '#7E8692', fontSize: 13, marginTop: 0 }}>
        Enroll online, then switch to airplane mode and unlock. That is the test.
      </p>

      <pre
        style={{
          background: '#101216',
          padding: 12,
          borderRadius: 10,
          fontSize: 12,
          overflowX: 'auto',
          border: '1px solid rgba(255,255,255,.1)',
        }}
      >
        {JSON.stringify(caps, null, 2)}
      </pre>

      <button
        style={btn}
        onClick={async () => {
          say('enrolling…');
          const ok = await enrollBiometrics('waypoint-traveler');
          say(ok ? '✅ enrolled' : '❌ enroll failed / cancelled');
          await refresh();
        }}
      >
        1 · Enroll Face ID
      </button>

      <button
        style={btn}
        onClick={async () => {
          const t0 = performance.now();
          say(`unlocking… (online=${navigator.onLine})`);
          const ok = await unlockWithBiometrics();
          const ms = Math.round(performance.now() - t0);
          say(
            ok
              ? `✅ unlocked in ${ms}ms — online=${navigator.onLine}`
              : `❌ unlock failed after ${ms}ms — online=${navigator.onLine}`,
          );
          await refresh();
        }}
      >
        2 · Unlock with Face ID {caps.online === false ? '(OFFLINE — the real test)' : ''}
      </button>

      <div style={{ display: 'flex', gap: 8, margin: '8px 0' }}>
        <input
          value={pin}
          onChange={(e) => setPinValue(e.target.value)}
          placeholder="PIN (4–8 digits)"
          inputMode="numeric"
          style={{
            flex: 1,
            padding: 14,
            fontSize: 16,
            borderRadius: 10,
            border: '1px solid #444',
            background: '#15171B',
            color: '#F5F5F2',
          }}
        />
      </div>
      <button
        style={btn}
        onClick={async () => {
          try {
            await setPin(pin);
            say('✅ PIN set');
          } catch (e) {
            say(`❌ ${(e as Error).message}`);
          }
          await refresh();
        }}
      >
        3 · Set PIN fallback
      </button>
      <button
        style={btn}
        onClick={async () => {
          const ok = await unlockWithPin(pin);
          say(ok ? '✅ PIN accepted' : '❌ PIN rejected');
          await refresh();
        }}
      >
        4 · Unlock with PIN
      </button>
      <button
        style={{ ...btn, borderColor: '#FF6961', color: '#FF6961' }}
        onClick={async () => {
          lock();
          say('locked');
          await refresh();
        }}
      >
        Lock again
      </button>

      <h2 style={{ fontSize: 14, marginTop: 24, color: '#B5BAC3' }}>Log</h2>
      <pre style={{ fontSize: 12, color: '#B5BAC3', whiteSpace: 'pre-wrap' }}>
        {log.join('\n') || '—'}
      </pre>
    </div>
  );
}
