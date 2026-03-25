import React, { useState, useMemo } from 'react'
import { PomodoroRecord } from '../../engine/types'
import { useLocale } from '../../i18n'

interface HistoryViewProps {
  records: PomodoroRecord[]
  onBack: () => void
}

function getWeekStart(date: Date): Date {
  const d = new Date(date)
  const day = d.getDay()
  const diff = day === 0 ? 6 : day - 1 // Monday as start
  d.setDate(d.getDate() - diff)
  d.setHours(0, 0, 0, 0)
  return d
}

function formatDate(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export const HistoryView: React.FC<HistoryViewProps> = ({ records, onBack }) => {
  const { t } = useLocale()
  const [weekOffset, setWeekOffset] = useState(0)

  const weekStart = useMemo(() => {
    const now = new Date()
    const start = getWeekStart(now)
    start.setDate(start.getDate() + weekOffset * 7)
    return start
  }, [weekOffset])

  const weekDays = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(weekStart)
      d.setDate(d.getDate() + i)
      return d
    })
  }, [weekStart])

  const weekEnd = weekDays[6]

  const weekRecords = useMemo(() => {
    const startStr = formatDate(weekStart)
    const endStr = formatDate(weekEnd)
    return records.filter(r => r.date >= startStr && r.date <= endStr)
  }, [records, weekStart, weekEnd])

  const dayNames = [t.mon, t.tue, t.wed, t.thu, t.fri, t.sat, t.sun]

  return (
    <div className="history-view">
      <div className="history-header">
        <button className="history-nav-btn" onClick={() => setWeekOffset(w => w - 1)}>
          ◀
        </button>
        <span className="history-range">
          {formatDate(weekStart)} ~ {formatDate(weekEnd)}
        </span>
        <button
          className="history-nav-btn"
          onClick={() => setWeekOffset(w => w + 1)}
          disabled={weekOffset >= 0}
        >
          ▶
        </button>
      </div>

      <div className="history-list">
        {weekDays.map((day, i) => {
          const dateStr = formatDate(day)
          const dayRecords = weekRecords.filter(r => r.date === dateStr)
          const isToday = dateStr === formatDate(new Date())

          return (
            <div key={i} className={`history-day-row ${isToday ? 'today' : ''}`}>
              <div className="day-label">
                <span className="day-name">{dayNames[i]}</span>
                <span className="day-date">{day.getMonth() + 1}/{day.getDate()}</span>
              </div>
              <div className="day-content">
                {dayRecords.length === 0 ? (
                  <div className="no-records-inline">-</div>
                ) : (
                  dayRecords.map((rec) => {
                    const startTime = new Date(rec.startTime)
                    const timeStr = `${String(startTime.getHours()).padStart(2, '0')}:${String(startTime.getMinutes()).padStart(2, '0')}`
                    const durationMin = Math.round(rec.duration / 60)
                    return (
                      <div key={rec.id} className={`record-row ${rec.completed ? 'completed' : 'incomplete'}`}>
                        <span className="record-icon">{rec.mode === 'work' ? '🍅' : '🌿'}</span>
                        <span className="record-time">{timeStr}</span>
                        <span className="record-duration">{durationMin}{t.minuteUnit}</span>
                        <span className="record-status">{rec.completed ? '✓' : '✗'}</span>
                        {rec.goal && <span className="record-goal">{rec.goal}</span>}
                      </div>
                    )
                  })
                )}
              </div>
            </div>
          )
        })}
      </div>

      <div className="history-footer">
        <button className="bottom-btn" onClick={onBack}>{t.back}</button>
      </div>
    </div>
  )
}
