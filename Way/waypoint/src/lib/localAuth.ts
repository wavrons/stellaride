export type LocalRole = 'admin' | 'user';

export interface LocalSession {
  email: string;
  role: LocalRole;
  loggedInAt: string;
}

const STORAGE_KEY = 'waypoint_local_session';

interface LocalAccount {
  email: string;
  password: string;
  role: LocalRole;
}

function getLocalAccounts(): LocalAccount[] {
  return [
    {
      role: 'admin',
      email: import.meta.env.VITE_LOCAL_ADMIN_EMAIL || 'john@lyra.com',
      password: import.meta.env.VITE_LOCAL_ADMIN_PASSWORD || 'admin',
    },
    {
      role: 'user',
      email: import.meta.env.VITE_LOCAL_USER_EMAIL || 'john@waypoint.com',
      password: import.meta.env.VITE_LOCAL_USER_PASSWORD || 'user',
    },
  ];
}

export function authenticateLocal(email: string, password: string): LocalSession | null {
  const normalizedEmail = email.trim().toLowerCase();
  const account = getLocalAccounts().find(
    (item) => item.email.toLowerCase() === normalizedEmail && item.password === password,
  );

  if (!account) {
    return null;
  }

  return {
    email: account.email,
    role: account.role,
    loggedInAt: new Date().toISOString(),
  };
}

export function saveLocalSession(session: LocalSession): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
}

export function getLocalSession(): LocalSession | null {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw) as LocalSession;
  } catch {
    localStorage.removeItem(STORAGE_KEY);
    return null;
  }
}

export function clearLocalSession(): void {
  localStorage.removeItem(STORAGE_KEY);
}
