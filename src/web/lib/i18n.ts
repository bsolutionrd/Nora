import { useCallback, useSyncExternalStore } from 'react';
import es from '../locales/es.json' with { type: 'json' };
import en from '../locales/en.json' with { type: 'json' };

export type UiLanguage = 'es' | 'en';

export const defaultLanguage: UiLanguage = 'es';

const storageKey = 'nora.language';
const changeEvent = 'nora:language';

type Dictionary = Record<string, string>;

const dictionaries: Record<UiLanguage, Dictionary> = { es, en };

function savedLanguage(): UiLanguage {
  try {
    if (typeof window === 'undefined') return defaultLanguage;
    return window.localStorage.getItem(storageKey) === 'en' ? 'en' : 'es';
  } catch {
    return defaultLanguage;
  }
}

let current: UiLanguage = savedLanguage();

const listeners = new Set<() => void>();

function applyLanguage(language: UiLanguage) {
  current = language;
  try {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = language === 'es' ? 'es-419' : 'en';
    }
  } catch {}
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(storageKey, language);
      window.dispatchEvent(new Event(changeEvent));
    }
  } catch {}
  for (const listener of listeners) listener();
}

export function getLanguage(): UiLanguage {
  return current;
}

export function setLanguage(language: UiLanguage) {
  if (language === current) return;
  applyLanguage(language);
}

export function subscribeLanguage(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useLanguage(): UiLanguage {
  return useSyncExternalStore(subscribeLanguage, getLanguage, () => defaultLanguage);
}

function interpolate(value: string, vars?: Record<string, string | number>): string {
  if (!vars) return value;
  return value.replace(/\{(\w+)\}/g, (_, name: string) =>
    vars[name] === undefined ? `{${name}}` : String(vars[name]),
  );
}

export function translate(
  language: UiLanguage,
  key: string,
  vars?: Record<string, string | number>,
): string {
  const value = dictionaries[language]?.[key] ?? dictionaries.en[key] ?? key;
  return interpolate(value, vars);
}

export function t(key: string, vars?: Record<string, string | number>): string {
  return translate(current, key, vars);
}

export function useT(): (key: string, vars?: Record<string, string | number>) => string {
  const language = useLanguage();
  return useCallback(
    (key: string, vars?: Record<string, string | number>) => translate(language, key, vars),
    [language],
  );
}
