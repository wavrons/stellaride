/**
 * Device gate for the offline cache.
 *
 * WHAT THIS IS: a local unlock over locally cached data. The platform authenticator
 * (Face ID / Touch ID) runs the ceremony entirely on-device, so it works with no
 * network — which is the whole point, since the gate exists precisely for the offline
 * case where no server is reachable to verify anything.
 *
 * WHAT THIS IS NOT: authentication. The assertion is never verified server-side, and
 * the cache it guards is plaintext localStorage. Someone holding the unlocked phone
 * with devtools open can read the cache regardless. That is the same security class as
 * the 4-digit PIN this replaces — both prove "you can unlock this device", nothing
 * more. It is why sensitive bookings are excluded from the bundle rather than
 * protected by this gate.
 *
 * Distinct from the Visitor PIN (`way_trips.visitor_pin`), which is a server-side
 * sharing mechanism. Never reuse values or storage between them.
 */

const CRED_KEY = 'waypoint.device-credential-id';
const PIN_KEY = 'waypoint.device-pin';
const UNLOCKED_KEY = 'waypoint.device-unlocked-at';
const LOCKOUT_KEY = 'waypoint.device-pin-lockout';
/** Failures allowed before any wait is imposed. */
const FREE_ATTEMPTS = 2;
/** An unlock lasts one foreground session. */
const UNLOCK_TTL_MS = 12 * 60 * 60 * 1000;

const RP_NAME = 'Waypoint';

function b64url(buf: ArrayBufferLike | Uint8Array): string {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

/**
 * WebAuthn wants a BufferSource. Since TS 5.7 typed arrays are generic over their
 * backing buffer, so a plain Uint8Array is `Uint8Array<ArrayBufferLike>` and does not
 * satisfy `ArrayBufferView<ArrayBuffer>`. Hand these APIs a real ArrayBuffer.
 */
function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const out = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(out).set(bytes);
  return out;
}

function randomBytes(n: number): ArrayBuffer {
  return toArrayBuffer(crypto.getRandomValues(new Uint8Array(n)));
}

function fromB64url(s: string): ArrayBuffer {
  const b64 = s.replace(/-/g, '+').replace(/_/g, '/');
  return toArrayBuffer(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)));
}

export function isBiometricsSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'PublicKeyCredential' in window &&
    typeof navigator.credentials?.get === 'function' &&
    window.isSecureContext
  );
}

/** Whether this device actually has a usable platform authenticator. */
export async function isPlatformAuthenticatorAvailable(): Promise<boolean> {
  if (!isBiometricsSupported()) return false;
  try {
    return await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
  } catch {
    return false;
  }
}

export function isBiometricsEnrolled(): boolean {
  try {
    return !!localStorage.getItem(CRED_KEY);
  } catch {
    return false;
  }
}

export function isPinSet(): boolean {
  try {
    return !!localStorage.getItem(PIN_KEY);
  } catch {
    return false;
  }
}

export function isEnrolled(): boolean {
  return isBiometricsEnrolled() || isPinSet();
}

/** Create a platform credential. Requires a user gesture. */
export async function enrollBiometrics(userLabel: string): Promise<boolean> {
  if (!(await isPlatformAuthenticatorAvailable())) return false;
  try {
    const challenge = randomBytes(32);
    const userId = randomBytes(16);

    const cred = (await navigator.credentials.create({
      publicKey: {
        challenge,
        rp: { name: RP_NAME, id: window.location.hostname },
        user: { id: userId, name: userLabel, displayName: userLabel },
        // ES256 then RS256.
        pubKeyCredParams: [
          { type: 'public-key', alg: -7 },
          { type: 'public-key', alg: -257 },
        ],
        authenticatorSelection: {
          authenticatorAttachment: 'platform',
          userVerification: 'required',
          residentKey: 'preferred',
        },
        timeout: 60_000,
        attestation: 'none',
      },
    })) as PublicKeyCredential | null;

    if (!cred) return false;
    localStorage.setItem(CRED_KEY, b64url(cred.rawId));
    return true;
  } catch {
    // User cancelled, no enrolled biometric, or the platform refused.
    return false;
  }
}

/**
 * Run the local ceremony. Resolves true when the authenticator reports success.
 *
 * NOTE: the assertion is intentionally not verified against a server — offline there
 * is none. This gates the local cache only.
 */
export async function unlockWithBiometrics(): Promise<boolean> {
  const stored = (() => {
    try {
      return localStorage.getItem(CRED_KEY);
    } catch {
      return null;
    }
  })();
  if (!stored || !isBiometricsSupported()) return false;

  try {
    const challenge = randomBytes(32);
    const assertion = await navigator.credentials.get({
      publicKey: {
        challenge,
        rpId: window.location.hostname,
        allowCredentials: [{ type: 'public-key', id: fromB64url(stored) }],
        userVerification: 'required',
        timeout: 60_000,
      },
    });
    if (!assertion) return false;
    markUnlocked();
    return true;
  } catch {
    return false;
  }
}

async function hashPin(pin: string, salt: string): Promise<string> {
  const data = new TextEncoder().encode(`${salt}:${pin}`);
  return b64url(await crypto.subtle.digest('SHA-256', data));
}

/**
 * Escalating lockout after repeated wrong PINs. The wait is the triangular number of
 * the attempt count, so the penalty grows by a widening step rather than doubling:
 *
 *   3rd failure ->  3 min   (2*3/2)
 *   4th failure ->  6 min   (3*4/2)
 *   5th failure -> 10 min   (4*5/2)
 *   6th failure -> 15 min, 7th -> 21 min, and so on.
 *
 * Uncapped by design — see lockoutMinutes. State is persisted so a reload does not
 * reset it; like the rest of this gate it is friction over a plaintext cache, not a
 * security boundary.
 */
export function lockoutMinutes(failCount: number): number {
  if (failCount <= FREE_ATTEMPTS) return 0;
  return ((failCount - 1) * failCount) / 2;
}

interface LockoutState {
  failCount: number;
  lockedUntil: number;
}

function readLockout(): LockoutState {
  try {
    const raw = localStorage.getItem(LOCKOUT_KEY);
    if (!raw) return { failCount: 0, lockedUntil: 0 };
    return JSON.parse(raw) as LockoutState;
  } catch {
    return { failCount: 0, lockedUntil: 0 };
  }
}

function writeLockout(state: LockoutState): void {
  try {
    localStorage.setItem(LOCKOUT_KEY, JSON.stringify(state));
  } catch {
    /* non-fatal */
  }
}

export interface PinLockStatus {
  locked: boolean;
  /** Whole seconds remaining; 0 when not locked. */
  secondsRemaining: number;
  failCount: number;
  /** Failures left before the next wait is imposed. */
  attemptsRemaining: number;
}

export function pinLockStatus(now = Date.now()): PinLockStatus {
  const { failCount, lockedUntil } = readLockout();
  const remaining = Math.max(0, lockedUntil - now);
  return {
    locked: remaining > 0,
    secondsRemaining: Math.ceil(remaining / 1000),
    failCount,
    attemptsRemaining: Math.max(0, FREE_ATTEMPTS - failCount),
  };
}

export function resetPinLockout(): void {
  try {
    localStorage.removeItem(LOCKOUT_KEY);
  } catch {
    /* non-fatal */
  }
}

/** PIN fallback for when biometrics fail or are unavailable. Exactly 6 digits. */
export async function setPin(pin: string): Promise<void> {
  if (!/^\d{6}$/.test(pin)) throw new Error('PIN 必須是 6 位數字');
  const salt = b64url(randomBytes(16));
  const hash = await hashPin(pin, salt);
  localStorage.setItem(PIN_KEY, JSON.stringify({ salt, hash }));
}

export type PinUnlockResult =
  | { ok: true }
  | { ok: false; reason: 'locked' | 'wrong' | 'not-set'; status: PinLockStatus };

export async function unlockWithPin(pin: string): Promise<PinUnlockResult> {
  const status = pinLockStatus();
  if (status.locked) return { ok: false, reason: 'locked', status };

  let stored: { salt: string; hash: string } | null = null;
  try {
    const raw = localStorage.getItem(PIN_KEY);
    stored = raw ? (JSON.parse(raw) as { salt: string; hash: string }) : null;
  } catch {
    stored = null;
  }
  if (!stored) return { ok: false, reason: 'not-set', status };

  const candidate = await hashPin(pin, stored.salt);
  // Comparison is not constant-time; irrelevant here since anyone with the stored hash
  // already has the cache this gate protects.
  if (candidate === stored.hash) {
    resetPinLockout();
    markUnlocked();
    return { ok: true };
  }

  const failCount = readLockout().failCount + 1;
  const wait = lockoutMinutes(failCount);
  writeLockout({ failCount, lockedUntil: wait ? Date.now() + wait * 60_000 : 0 });
  return { ok: false, reason: 'wrong', status: pinLockStatus() };
}

function markUnlocked(): void {
  try {
    localStorage.setItem(UNLOCKED_KEY, String(Date.now()));
  } catch {
    /* non-fatal: the gate simply asks again next launch */
  }
}

export function isUnlocked(): boolean {
  try {
    const at = Number(localStorage.getItem(UNLOCKED_KEY) ?? 0);
    return at > 0 && Date.now() - at < UNLOCK_TTL_MS;
  } catch {
    return false;
  }
}

export function lock(): void {
  try {
    localStorage.removeItem(UNLOCKED_KEY);
  } catch {
    /* nothing useful to do */
  }
}

/**
 * The gate only stands between the user and *cached* content while offline. Online the
 * Supabase session is the real authorization, so do not double-prompt.
 */
export function isGateRequired(opts: { online: boolean; hasCache: boolean }): boolean {
  if (opts.online) return false;
  if (!opts.hasCache) return false;
  if (!isEnrolled()) return false;
  return !isUnlocked();
}
