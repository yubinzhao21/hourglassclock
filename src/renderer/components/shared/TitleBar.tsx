import React from 'react'
import { useLocale } from '../../i18n'

interface TitleBarProps {
  title?: string
}

export const TitleBar: React.FC<TitleBarProps> = ({ title }) => {
  const { locale, setLocale, t } = useLocale()

  return (
    <div className="title-bar">
      <span className="title">{title || t.appTitle}</span>
      <div className="controls">
        <button
          className="btn-lang"
          onClick={() => setLocale(locale === 'en' ? 'zh' : 'en')}
          title={t.language}
        >
          {t.language}
        </button>
        <button
          className="btn-minimize"
          onClick={() => window.api?.minimize()}
          title={t.minimize}
        />
        <button
          className="btn-close"
          onClick={() => window.api?.hideToTray()}
          title={t.hideToTray}
        />
      </div>
    </div>
  )
}
