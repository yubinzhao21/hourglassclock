import React, { useState } from 'react'
import { useLocale } from '../../i18n'

interface TimerSettingsProps {
  onStart: (seconds: number, goal: string) => void
}

export const TimerSettings: React.FC<TimerSettingsProps> = ({ onStart }) => {
  const { t } = useLocale()
  const [selected, setSelected] = useState<number | null>(25)
  const [custom, setCustom] = useState('')
  const [goal, setGoal] = useState('')

  const PRESETS = [
    { label: t.min15, value: 15 },
    { label: t.min25, value: 25 },
    { label: t.min30, value: 30 },
    { label: t.min45, value: 45 },
    { label: t.min60, value: 60 },
    { label: t.min90, value: 90 }
  ]

  const handleStart = () => {
    const minutes = selected || parseInt(custom) || 25
    onStart(minutes * 60, goal)
  }

  return (
    <div className="timer-settings">
      <h2>{t.setFocusTime}</h2>
      <div className="preset-grid">
        {PRESETS.map((p) => (
          <button
            key={p.value}
            className={`preset-btn ${selected === p.value ? 'active' : ''}`}
            onClick={() => {
              setSelected(p.value)
              setCustom('')
            }}
          >
            {p.label}
          </button>
        ))}
      </div>
      <div className="custom-input-row">
        <span style={{ color: '#666', fontSize: 14 }}>{t.custom}</span>
        <input
          className="custom-input"
          type="number"
          min={1}
          max={180}
          placeholder={t.minutes}
          value={custom}
          onChange={(e) => {
            setCustom(e.target.value)
            setSelected(null)
          }}
        />
        <span style={{ color: '#999', fontSize: 13 }}>{t.minutes}</span>
      </div>
      <input
        className="goal-input"
        type="text"
        placeholder={t.goalPlaceholder}
        value={goal}
        onChange={(e) => setGoal(e.target.value)}
        maxLength={100}
      />
      <button className="start-btn" onClick={handleStart}>
        {t.startFocus}
      </button>
    </div>
  )
}
