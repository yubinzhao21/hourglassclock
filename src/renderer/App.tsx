import React, { useState, useEffect, useCallback, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { TitleBar } from './components/shared/TitleBar'
import { HourglassCanvas } from './components/hourglass/HourglassCanvas'
import { CelebrationOverlay } from './components/celebration/CelebrationOverlay'
import { TimerSettings } from './components/settings/TimerSettings'
import { HistoryView } from './components/history/HistoryView'
import { MiniHourglass } from './components/mini-hourglass/MiniHourglass'
import { useTimer } from './hooks/useTimer'
import { PomodoroStats, PomodoroRecord } from './engine/types'
import { SandGrid } from './engine/sandSimulation'
import { useLocale, format } from './i18n'

type View = 'settings' | 'compact' | 'panel' | 'completed' | 'history'

function App() {
  const hash = window.location.hash

  if (hash === '#mini') {
    return <MiniHourglass />
  }

  return <MainApp />
}

function MainApp() {
  const timer = useTimer()
  const { t } = useLocale()
  const [view, setView] = useState<View>('settings')
  const [stats, setStats] = useState<PomodoroStats>({ today: 0, thisWeek: 0, total: 0, records: [] })
  const [currentGoal, setCurrentGoal] = useState('')
  const [allRecords, setAllRecords] = useState<PomodoroRecord[]>([])

  // Persistent sand grid ref — survives view switches (compact ↔ panel)
  const sandGridRef = useRef<SandGrid | null>(null)

  const loadStats = useCallback(() => {
    window.api?.getPomodoroStats().then((s: PomodoroStats) => {
      if (s) setStats(s)
    })
  }, [])

  const loadRecords = useCallback(() => {
    window.api?.listPomodoros().then((records: PomodoroRecord[]) => {
      if (records) setAllRecords(records)
    })
  }, [])

  useEffect(() => {
    loadStats()
    loadRecords()
  }, [loadStats, loadRecords])

  useEffect(() => {
    if (timer.state === 'completed' && view !== 'completed') {
      window.api?.setFull()
      setView('completed')
      loadStats()
      loadRecords()
    }
  }, [timer.state])

  const handleStart = useCallback(
    (seconds: number, goal: string) => {
      setCurrentGoal(goal)
      sandGridRef.current = null // New timer, new grid
      timer.start(seconds, 'work', goal)
      window.api?.setCompact()
      setView('compact')
    },
    [timer]
  )

  const handleStartBreak = useCallback(() => {
    sandGridRef.current = null // New break, new grid
    timer.startBreak()
    window.api?.setCompact()
    setView('compact')
  }, [timer])

  const handleReset = useCallback(() => {
    timer.reset()
    setCurrentGoal('')
    sandGridRef.current = null // Clear grid on reset
    window.api?.setFull()
    setView('settings')
  }, [timer])

  const handlePauseToggle = useCallback(() => {
    if (timer.state === 'running') {
      timer.pause()
    } else if (timer.state === 'paused') {
      timer.resume()
    }
  }, [timer])

  const handleExpandPanel = useCallback(() => {
    window.api?.setFull()
    setView('panel')
  }, [])

  const handleCollapseToCompact = useCallback(() => {
    window.api?.setCompact()
    setView('compact')
  }, [])

  // Manual drag + click for compact mode
  const dragState = useRef<{ startScreenX: number; startScreenY: number; dragging: boolean } | null>(null)

  const handleCompactMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault()
    dragState.current = {
      startScreenX: e.screenX,
      startScreenY: e.screenY,
      dragging: false
    }
    window.api?.startDrag()

    const onMouseMove = (ev: MouseEvent) => {
      if (!dragState.current) return
      const dx = ev.screenX - dragState.current.startScreenX
      const dy = ev.screenY - dragState.current.startScreenY
      if (!dragState.current.dragging && (Math.abs(dx) > 3 || Math.abs(dy) > 3)) {
        dragState.current.dragging = true
      }
      if (dragState.current.dragging) {
        window.api?.dragMove(dx, dy)
      }
    }

    const cleanup = () => {
      window.removeEventListener('mousemove', onMouseMove, true)
      window.removeEventListener('mouseup', cleanup, true)
      if (dragState.current && !dragState.current.dragging) {
        handleExpandPanel()
      }
      dragState.current = null
    }

    // Use window-level capture to ensure events are caught even when mouse leaves the element
    window.addEventListener('mousemove', onMouseMove, true)
    window.addEventListener('mouseup', cleanup, true)
  }, [handleExpandPanel])

  const handleShowHistory = useCallback(() => {
    setView('history')
  }, [])

  const handleBackFromHistory = useCallback(() => {
    if (timer.state === 'running' || timer.state === 'paused') {
      setView('panel')
    } else if (timer.state === 'completed') {
      setView('completed')
    } else {
      setView('settings')
    }
  }, [timer.state])

  // Compact mode
  if (view === 'compact') {
    return (
      <div className="compact-container" onMouseDown={handleCompactMouseDown}>
        <HourglassCanvas
          width={140}
          height={195}
          duration={timer.total}
          isRunning={timer.state === 'running'}
          isPaused={timer.state === 'paused'}
          isBreak={timer.mode !== 'work'}
          remaining={timer.remaining}
          externalGrid={sandGridRef}
        />
        {currentGoal && (
          <div className="compact-goal">{currentGoal}</div>
        )}
      </div>
    )
  }

  return (
    <div className="app-container">
      <TitleBar
        title={
          timer.state === 'running' || timer.state === 'paused'
            ? `${formatTime(timer.remaining)} - ${timer.mode === 'work' ? t.focusMode : t.breakMode}`
            : t.appTitle
        }
      />

      <div className="main-content">
        <AnimatePresence mode="wait">
          {view === 'settings' && (
            <motion.div
              key="settings"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ duration: 0.3 }}
            >
              <TimerSettings onStart={handleStart} />
              {stats.total > 0 && (
                <div className="stats-summary">
                  <span>{t.today} {stats.today}{t.countUnit}</span>
                  <span>·</span>
                  <span>{t.thisWeek} {stats.thisWeek}{t.countUnit}</span>
                  <span>·</span>
                  <span>{t.total} {stats.total}{t.countUnit}</span>
                </div>
              )}
            </motion.div>
          )}

          {view === 'panel' && (
            <motion.div
              key="panel"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="panel-view"
            >
              <div className="panel-time">{formatTime(timer.remaining)}</div>
              <div className="panel-mode">
                {timer.mode === 'work' ? t.focusing : t.onBreak}
              </div>
              {currentGoal && (
                <div className="panel-goal">{currentGoal}</div>
              )}
              <div className="clock-controls">
                <button className="icon-btn" onClick={handlePauseToggle} title={timer.state === 'running' ? t.pause : t.resume}>
                  {timer.state === 'running' ? '⏸' : '▶'}
                </button>
                <button className="icon-btn hourglass-btn" onClick={handleCollapseToCompact} title={t.minimizeHourglass}>
                  <HourglassCanvas
                    width={32}
                    height={40}
                    duration={timer.total}
                    isRunning={timer.state === 'running'}
                    isPaused={timer.state === 'paused'}
                    isBreak={timer.mode !== 'work'}
                    remaining={timer.remaining}
                  />
                </button>
                <button className="icon-btn" onClick={handleReset} title={t.reset}>
                  ⟲
                </button>
              </div>

              <div className="panel-stats">
                <div className="pomodoro-count">
                  {Array.from({ length: timer.completedPomodoros }).map((_, i) => (
                    <span key={i}>🍅</span>
                  ))}
                  {timer.completedPomodoros === 0 && <span style={{ color: '#999', fontSize: 13 }}>{t.startFirstPomodoro}</span>}
                </div>
              </div>
            </motion.div>
          )}

          {view === 'completed' && (
            <motion.div
              key="completed"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <div className="completion-screen">
                <h2>{timer.mode === 'work' ? t.focusComplete : t.breakComplete}</h2>
                <div className="pomodoro-count">
                  {Array.from({ length: timer.completedPomodoros }).map((_, i) => (
                    <span key={i}>🍅</span>
                  ))}
                </div>
                <p>
                  {timer.mode === 'work'
                    ? format(t.todayCompleted, { count: stats.today + 1 })
                    : t.readyForNext}
                </p>
                <div style={{ display: 'flex', gap: 12, marginTop: 10 }}>
                  {timer.mode === 'work' && (
                    <button className="start-btn break-btn" onClick={handleStartBreak}>
                      {timer.completedPomodoros % 4 === 0 ? t.longBreak15 : t.shortBreak5}
                    </button>
                  )}
                  <button className="start-btn" onClick={handleReset}>
                    {timer.mode === 'work' ? t.skipBreak : t.startFocusBtn}
                  </button>
                </div>
                <div className="stats-summary" style={{ marginTop: 16 }}>
                  <span>{t.today} {stats.today}{t.countUnit}</span>
                  <span>·</span>
                  <span>{t.thisWeek} {stats.thisWeek}{t.countUnit}</span>
                  <span>·</span>
                  <span>{t.total} {stats.total}{t.countUnit}</span>
                </div>
              </div>
            </motion.div>
          )}

          {view === 'history' && (
            <motion.div
              key="history"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.3 }}
              style={{ width: '100%', height: '100%' }}
            >
              <HistoryView records={allRecords} onBack={handleBackFromHistory} />
            </motion.div>
          )}
        </AnimatePresence>

        <CelebrationOverlay active={view === 'completed' && timer.mode === 'work'} />
      </div>

      {view !== 'compact' && view !== 'history' && (
        <div className="bottom-bar">
          <button className="bottom-btn" onClick={handleShowHistory}>
            {t.history}
          </button>
        </div>
      )}
    </div>
  )
}

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = Math.floor(seconds % 60)
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export default App
