import React, { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { Translations } from './types'
import { en } from './en'
import { zh } from './zh'

export type Locale = 'en' | 'zh'

const translations: Record<Locale, Translations> = { en, zh }

interface LocaleContextValue {
  locale: Locale
  setLocale: (l: Locale) => void
  t: Translations
}

const LocaleContext = createContext<LocaleContextValue>({
  locale: 'zh',
  setLocale: () => {},
  t: zh
})

export function LocaleProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>('zh')

  // Load saved locale from settings on mount
  useEffect(() => {
    window.api?.loadSettings().then((settings: any) => {
      if (settings?.locale && (settings.locale === 'en' || settings.locale === 'zh')) {
        setLocaleState(settings.locale)
      }
    })
  }, [])

  const setLocale = useCallback((l: Locale) => {
    setLocaleState(l)
    // Persist to settings and rebuild tray
    window.api?.loadSettings().then((settings: any) => {
      window.api?.saveSettings({ ...settings, locale: l }).then(() => {
        window.api?.rebuildTray()
      })
    })
  }, [])

  const t = translations[locale]

  return (
    <LocaleContext.Provider value={{ locale, setLocale, t }}>
      {children}
    </LocaleContext.Provider>
  )
}

export function useLocale() {
  return useContext(LocaleContext)
}

/**
 * Simple template interpolation: replaces {key} with values
 * Usage: format(t.todayCompleted, { count: 5 }) => "Completed today: 5"
 */
export function format(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, key) => String(vars[key] ?? ''))
}

export type { Translations }
