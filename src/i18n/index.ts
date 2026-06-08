import { createI18n } from "vue-i18n";
import enUS from "@/locales/en-US";
import zhCN from "@/locales/zh-CN";

export type AppLocale = "en-US" | "zh-CN";

export const SUPPORTED_LOCALES: AppLocale[] = ["en-US", "zh-CN"];
const LOCALE_STORAGE_KEY = "stackrivet.locale";
const FALLBACK_LOCALE: AppLocale = "en-US";

/** Resolve an arbitrary language tag to a supported app locale, or null. */
function matchLocale(tag: string | null | undefined): AppLocale | null {
  if (!tag) return null;
  if (SUPPORTED_LOCALES.includes(tag as AppLocale)) return tag as AppLocale;
  const lower = tag.toLowerCase();
  if (lower.startsWith("zh")) return "zh-CN";
  if (lower.startsWith("en")) return "en-US";
  return null;
}

function detectInitialLocale(): AppLocale {
  // 1. localStorage override (user clicked the switcher previously).
  const stored = (typeof localStorage !== "undefined")
    ? localStorage.getItem(LOCALE_STORAGE_KEY)
    : null;
  if (stored && SUPPORTED_LOCALES.includes(stored as AppLocale)) {
    return stored as AppLocale;
  }

  // 2. Configured product default (VITE_DEFAULT_LOCALE in .env). This is the
  //    deployment's chosen language and wins over browser auto-detect. Without
  //    it the app silently followed the browser, surfacing the zh sidebar / en
  //    page-body mix on zh-CN machines even though the configured default is en-US.
  const configured = matchLocale(import.meta.env.VITE_DEFAULT_LOCALE);
  if (configured) return configured;

  // 3. Browser language (navigator.language / navigator.languages).
  const candidates = (typeof navigator !== "undefined")
    ? [navigator.language, ...(navigator.languages ?? [])]
    : [];
  for (const tag of candidates) {
    const matched = matchLocale(tag);
    if (matched) return matched;
  }

  return FALLBACK_LOCALE;
}

export const i18n = createI18n<false>({
  legacy: false,                // Composition API
  globalInjection: true,        // expose $t() in templates without setup boilerplate
  locale: detectInitialLocale(),
  fallbackLocale: FALLBACK_LOCALE,
  messages: {
    "en-US": enUS,
    "zh-CN": zhCN,
  },
  // Missing keys: silently fall back instead of throwing in production —
  // we surface drift via the zh-CN.ts mirror invariant + a dev-time warning.
  missingWarn: import.meta.env.DEV,
  fallbackWarn: import.meta.env.DEV,
});

/** Persisted locale switch + Element Plus locale sync hook. */
export function setAppLocale(next: AppLocale) {
  if (!SUPPORTED_LOCALES.includes(next)) return;
  i18n.global.locale.value = next;
  if (typeof localStorage !== "undefined") {
    localStorage.setItem(LOCALE_STORAGE_KEY, next);
  }
  if (typeof document !== "undefined") {
    document.documentElement.lang = next;
  }
}

export function currentLocale(): AppLocale {
  return i18n.global.locale.value as AppLocale;
}
