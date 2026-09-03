import { supabase } from '@/lib/supabase';
import { isPlatformAuthenticatorAvailable } from '@/lib/deviceGate';

/**
 * Account passkeys, registered with Supabase Auth Passkey.
 *
 * NOT the same thing as `lib/deviceGate.ts`, and the difference matters:
 *
 *   passkey.ts   -> server-registered credential. Real authentication. Needs network.
 *   deviceGate.ts -> local ceremony, never verified server-side. Gates the offline
 *                    cache when there is no server to verify against.
 *
 * Both use Face ID, so the UI must never label them identically or a user will think
 * enrolling one gives them the other.
 *
 * Supabase marks the passkey API experimental, so every call is defensive: if the
 * surface is missing at runtime we report "unsupported" rather than throwing.
 */

/** Set once per user after they enroll or decline, so we ask at most once. */
const PROMPT_KEY = 'waypoint.passkey-prompt';

function browserSupportsPasskeys(): boolean {
  return typeof PublicKeyCredential !== 'undefined';
}

export function isPasskeySupported(): boolean {
  return (
    browserSupportsPasskeys() &&
    typeof supabase.auth.signInWithPasskey === 'function' &&
    typeof supabase.auth.registerPasskey === 'function'
  );
}

/** Whether this account already has a verified passkey. Null when it can't be determined. */
export async function hasPasskey(): Promise<boolean | null> {
  try {
    const { data, error } = await supabase.auth.passkey.list();
    if (!error && Array.isArray(data)) return data.length > 0;
  } catch {
    // Fall back to the older WebAuthn MFA factor check below.
  }

  try {
    const { data, error } = await supabase.auth.mfa.listFactors();
    if (error || !data) return null;
    const all = (data.all ?? []) as Array<{ factor_type?: string; status?: string }>;
    return all.some((f) => f.factor_type === 'webauthn' && f.status === 'verified');
  } catch {
    return null;
  }
}

export interface PasskeyPromptDecision {
  userId: string;
  decision: 'enrolled' | 'declined';
  at: string;
}

export function readPromptDecision(userId: string): PasskeyPromptDecision | null {
  try {
    const raw = localStorage.getItem(`${PROMPT_KEY}.${userId}`);
    return raw ? (JSON.parse(raw) as PasskeyPromptDecision) : null;
  } catch {
    return null;
  }
}

export function recordPromptDecision(userId: string, decision: 'enrolled' | 'declined'): void {
  try {
    localStorage.setItem(
      `${PROMPT_KEY}.${userId}`,
      JSON.stringify({ userId, decision, at: new Date().toISOString() }),
    );
  } catch {
    // Private mode. Worst case the user is asked again next launch; not harmful.
  }
}

/**
 * Should we offer passkey enrollment to this user right now?
 *
 * Asks only when all of these hold, so it never nags:
 *   - the device actually has a platform authenticator (Face ID / Touch ID)
 *   - the Supabase passkey API is present
 *   - we are online (registration is a server ceremony)
 *   - the account has no verified passkey yet
 *   - this user has not already enrolled or declined on this device
 */
export async function shouldOfferPasskey(userId: string): Promise<boolean> {
  if (!navigator.onLine) return false;
  if (!isPasskeySupported()) return false;
  if (readPromptDecision(userId)) return false;
  if (!(await isPlatformAuthenticatorAvailable())) return false;

  const already = await hasPasskey();
  // null means we could not tell; don't prompt on a guess.
  return already === false;
}

export type PasskeyResult =
  | { ok: true }
  | { ok: false; reason: 'unsupported' | 'cancelled' | 'failed'; message?: string };

function passkeyFailure(e: unknown): PasskeyResult {
  const message = (e as { message?: string })?.message ?? '';
  const cancelled = /NotAllowed|AbortError|abort|cancel/i.test(message);
  return { ok: false, reason: cancelled ? 'cancelled' : 'failed', message };
}

/** Runs the full sign-in ceremony: challenge, Face ID / security key, verify. */
export async function signInWithPasskey(): Promise<PasskeyResult> {
  if (!isPasskeySupported()) return { ok: false, reason: 'unsupported' };

  try {
    const { error } = await supabase.auth.signInWithPasskey();
    if (error) return passkeyFailure(error);
    return { ok: true };
  } catch (e) {
    return passkeyFailure(e);
  }
}

/** Runs the full register ceremony for the signed-in account. */
export async function registerPasskey(): Promise<PasskeyResult> {
  if (!isPasskeySupported()) return { ok: false, reason: 'unsupported' };

  try {
    const { error } = await supabase.auth.registerPasskey();
    if (error) return passkeyFailure(error);
    return { ok: true };
  } catch (e) {
    return passkeyFailure(e);
  }
}
