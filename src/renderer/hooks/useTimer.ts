import { useCallback, useEffect, useRef } from 'react'
import { useTimerStore } from '../store/timerStore'
import { TimerMode, PomodoroRecord } from '../engine/types'

export function useTimer() {
  const store = useTimerStore()
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const startTimeRef = useRef<number>(0)
  const pausedRemainingRef = useRef<number>(0)
  const sessionStartRef = useRef<string>('')
  const goalRef = useRef<string>('')

  const clearTimer = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current)
      intervalRef.current = null
    }
  }, [])

  const savePomodoroRecord = useCallback((mode: TimerMode, duration: number, completed: boolean) => {
    const now = new Date()
    const record: PomodoroRecord = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      date: now.toISOString().slice(0, 10),
      startTime: sessionStartRef.current,
      endTime: now.toISOString(),
      duration,
      mode,
      completed,
      goal: goalRef.current || undefined
    }
    window.api?.savePomodoro(record)
  }, [])

  const tick = useCallback(() => {
    const elapsed = (Date.now() - startTimeRef.current) / 1000
    const remaining = Math.max(0, pausedRemainingRef.current - elapsed)
    store.setRemaining(remaining)

    if (window.api) {
      window.api.syncTimer({
        state: store.state,
        mode: store.mode,
        remaining,
        total: store.total,
        completedPomodoros: store.completedPomodoros
      })
    }

    if (remaining <= 0) {
      clearTimer()
      store.setState('completed')
      if (store.mode === 'work') {
        store.incrementPomodoros()
      }
      // Save completed record
      savePomodoroRecord(store.mode, store.total, true)
      if (window.api) {
        window.api.hideMini()
      }
    }
  }, [store, clearTimer, savePomodoroRecord])

  const start = useCallback((duration: number, mode: TimerMode = 'work', goal: string = '') => {
    clearTimer()
    sessionStartRef.current = new Date().toISOString()
    goalRef.current = goal
    store.setTotal(duration)
    store.setRemaining(duration)
    store.setMode(mode)
    store.setState('running')
    startTimeRef.current = Date.now()
    pausedRemainingRef.current = duration
    intervalRef.current = setInterval(tick, 200)

    if (window.api) {
      window.api.showMini()
    }
  }, [store, clearTimer, tick])

  const pause = useCallback(() => {
    if (store.state === 'running') {
      clearTimer()
      pausedRemainingRef.current = store.remaining
      store.setState('paused')
    }
  }, [store, clearTimer])

  const resume = useCallback(() => {
    if (store.state === 'paused') {
      startTimeRef.current = Date.now()
      store.setState('running')
      intervalRef.current = setInterval(tick, 200)
    }
  }, [store, tick])

  const reset = useCallback(() => {
    // Save incomplete record if was running
    if (store.state === 'running' || store.state === 'paused') {
      savePomodoroRecord(store.mode, store.total - store.remaining, false)
    }
    clearTimer()
    goalRef.current = ''
    store.setState('idle')
    store.setRemaining(0)
    store.setTotal(0)
    if (window.api) {
      window.api.hideMini()
    }
  }, [store, clearTimer, savePomodoroRecord])

  const startBreak = useCallback(() => {
    const isLong = store.completedPomodoros > 0 && store.completedPomodoros % 4 === 0
    const duration = isLong ? 15 * 60 : 5 * 60
    const mode: TimerMode = isLong ? 'longBreak' : 'shortBreak'
    start(duration, mode)
  }, [store.completedPomodoros, start])

  useEffect(() => {
    return () => clearTimer()
  }, [clearTimer])

  return {
    state: store.state,
    mode: store.mode,
    remaining: store.remaining,
    total: store.total,
    completedPomodoros: store.completedPomodoros,
    start,
    pause,
    resume,
    reset,
    startBreak
  }
}
