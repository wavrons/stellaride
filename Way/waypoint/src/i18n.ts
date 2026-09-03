import i18n from 'i18next';
import { initReactI18next, useTranslation } from 'react-i18next';

export const SUPPORTED_LOCALES = ['en', 'zh-Hant'] as const;
export type AppLocale = (typeof SUPPORTED_LOCALES)[number];

const STORAGE_KEY = 'waypoint.locale';

export function normalizeLocale(value: string | null | undefined): AppLocale {
  const lang = value?.toLowerCase() ?? '';
  if (lang.startsWith('zh')) return 'zh-Hant';
  if (lang.startsWith('en')) return 'en';
  return 'en';
}

function storedLocale(): AppLocale | null {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return SUPPORTED_LOCALES.includes(value as AppLocale) ? (value as AppLocale) : null;
  } catch {
    return null;
  }
}

function detectedLocale(): AppLocale {
  if (typeof navigator === 'undefined') return 'en';
  return normalizeLocale(navigator.languages?.[0] ?? navigator.language);
}

export function currentLocale(): AppLocale {
  return normalizeLocale(i18n.resolvedLanguage ?? i18n.language ?? storedLocale() ?? detectedLocale());
}

export async function setAppLocale(locale: AppLocale) {
  try {
    localStorage.setItem(STORAGE_KEY, locale);
  } catch {
    // Private mode just means the choice lasts for this session.
  }
  await i18n.changeLanguage(locale);
}

i18n.use(initReactI18next).init({
  resources: {
    en: {
      translation: {
        auth: {
          quote: 'The world is like a book, and those who do not travel read only one page.',
          bonVoyage: 'Bonvoyage',
          passkeyLogin: 'Passkey login',
          passwordLogin: 'Password login',
          loading: 'Loading',
          passkeyBusy: 'Waiting for passkey...',
          passwordBusy: 'Signing in...',
          passkeyCancelled: 'Passkey login was cancelled.',
          passkeyFailed: 'Passkey login could not be completed.',
          loginFailed: 'Sign-in failed',
          signupTagline: 'Sign up with invitation code',
          displayName: 'Display name',
          email: 'Email',
          password: 'Password',
          invitationCode: 'Invitation code',
          signupBusy: 'Signing up...',
          signupSubmit: 'Sign up',
          signupFailed: 'Sign-up failed',
          signupLink: 'No account yet? Sign up with an invitation code',
          loginLink: 'Already have an account? Sign in',
          backToLoginOptions: 'Back to login options',
        },
        nav: {
          trip: 'Trip',
          day: 'Day',
          explore: 'Explore',
          settings: 'Settings',
          primary: 'Primary',
        },
        status: {
          loading: 'Loading...',
          noTrip: 'This account has not joined a trip yet.',
          notAuthorized: 'You do not have access to this trip.',
          loadTripFailed: 'Unable to load the trip. Check the connection and try again.',
          dayMissing: 'Day {{dayNo}} is not part of this trip.',
          clusterMissing: 'That cluster is not part of this trip.',
        },
        settings: {
          title: 'Settings',
          security: 'Security',
          accountPasskey: 'Passkey sign-in',
          offlineUnlock: 'Offline data unlock',
          backupPin: 'Backup PIN',
          device: 'Device',
          offlineData: 'Offline data',
          lastSync: 'Last sync',
          account: 'Account',
          signOut: 'Sign out',
          language: 'Language',
          followDevice: 'Default follows this device. Unknown languages fall back to English.',
          english: 'English',
          traditionalChinese: 'Traditional Chinese',
          unsupported: 'Not supported',
          ready: 'Set up',
          done: 'Set',
          busy: 'Waiting...',
          unknown: '-',
          pinDone: 'Set · Change',
          uncached: 'None',
          cached: 'Cached',
          offline: 'Offline',
          neverSynced: 'Not synced',
          justNow: 'Just now',
          minutesAgo: '{{count}} min ago',
          hoursAgo: '{{count}} hr ago',
          passkeySet: 'Passkey is set',
          passkeyCancelled: 'Cancelled',
          passkeyFailed: 'Unable to set passkey right now',
          unlockSet: 'Offline unlock is enabled',
          unlockFailed: 'Setup was not completed',
          pinSet: 'Backup PIN is set',
          passkeyNoteLead: 'Passkey sign-in',
          passkeyNote:
            ' verifies the account and can replace the password. It needs a network connection.',
          unlockNoteLead: 'Offline data unlock',
          unlockNote:
            ' only protects the offline cache on this device. Sensitive booking data is not cached.',
        },
        detail: {
          duration: 'Duration',
          hours: 'Hours',
          lastEntry: 'Last entry',
          admission: 'Admission',
          reservation: 'Reservation',
          address: 'Address',
          closeDetails: 'Close details',
          closePhoto: 'Close photo',
        },
        trip: {
          days: '{{count}} days',
        },
      },
    },
    'zh-Hant': {
      translation: {
        auth: {
          quote: 'The world is like a book, and those who do not travel read only one page.',
          bonVoyage: 'Bonvoyage',
          passkeyLogin: 'Passkey login',
          passwordLogin: 'Password login',
          loading: 'Loading',
          passkeyBusy: '等待 Passkey...',
          passwordBusy: '登入中...',
          passkeyCancelled: '已取消 Passkey 登入。',
          passkeyFailed: 'Passkey 登入未完成。',
          loginFailed: '登入失敗',
          signupTagline: '使用邀請碼註冊',
          displayName: 'Display name',
          email: 'Email',
          password: 'Password',
          invitationCode: 'Invitation code',
          signupBusy: '註冊中...',
          signupSubmit: '註冊',
          signupFailed: '註冊失敗',
          signupLink: '還沒有帳號？使用邀請碼註冊',
          loginLink: '已經有帳號？登入',
          backToLoginOptions: '返回登入選項',
        },
        nav: {
          trip: 'Trip',
          day: 'Day',
          explore: 'Explore',
          settings: 'Settings',
          primary: 'Primary',
        },
        status: {
          loading: '讀取中...',
          noTrip: '這個帳號還沒有加入任何行程。',
          notAuthorized: '沒有這個行程的存取權限。',
          loadTripFailed: '目前無法載入行程，請檢查連線後重試。',
          dayMissing: 'Day {{dayNo}} 不在這趟行程裡。',
          clusterMissing: '這個 Cluster 不在這趟行程裡。',
        },
        settings: {
          title: 'Settings',
          security: '安全',
          accountPasskey: 'Passkey 登入',
          offlineUnlock: '離線資料解鎖',
          backupPin: '備用 PIN',
          device: '裝置',
          offlineData: '離線資料',
          lastSync: '最後同步',
          account: '帳號',
          signOut: '登出',
          language: '語言',
          followDevice: '預設讀取這台裝置的語言；不支援的語言會使用英文。',
          english: 'English',
          traditionalChinese: '繁體中文',
          unsupported: '裝置不支援',
          ready: '設定',
          done: '已設定',
          busy: '等待驗證...',
          unknown: '-',
          pinDone: '已設定 · 變更',
          uncached: '無',
          cached: '已快取',
          offline: '離線中',
          neverSynced: '尚未同步',
          justNow: '剛剛',
          minutesAgo: '{{count}} 分鐘前',
          hoursAgo: '{{count}} 小時前',
          passkeySet: 'Passkey 已設定',
          passkeyCancelled: '已取消',
          passkeyFailed: '目前無法設定',
          unlockSet: '離線解鎖已啟用',
          unlockFailed: '設定未完成',
          pinSet: '備用 PIN 已設定',
          passkeyNoteLead: 'Passkey 登入',
          passkeyNote: '是帳號驗證，可取代密碼，需要網路。',
          unlockNoteLead: '離線資料解鎖',
          unlockNote: '只保護這台裝置上的離線快取。敏感訂位資料不會存入快取。',
        },
        detail: {
          duration: '停留',
          hours: '營業',
          lastEntry: '最後入場',
          admission: '門票',
          reservation: '訂位',
          address: '地址',
          closeDetails: '關閉詳細資訊',
          closePhoto: '關閉照片',
        },
        trip: {
          days: '{{count}} 天',
        },
      },
    },
  },
  lng: storedLocale() ?? detectedLocale(),
  fallbackLng: 'en',
  supportedLngs: [...SUPPORTED_LOCALES],
  interpolation: { escapeValue: false },
});

document.documentElement.lang = currentLocale();
i18n.on('languageChanged', () => {
  document.documentElement.lang = currentLocale();
});

export function useAppLocale(): AppLocale {
  const { i18n: instance } = useTranslation();
  return normalizeLocale(instance.resolvedLanguage ?? instance.language);
}

export default i18n;
