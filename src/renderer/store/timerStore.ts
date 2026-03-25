import { create } from 'zustand'
import { TimerState, TimerMode } from '../engine/types'

interface TimerStore {
  state: TimerState
  mode: TimerMode
  remaining: number
  total: number
  completedPomodoros: number
  setState: (state: TimerState) => void
  setMode: (mode: TimerMode) => void
  setRemaining: (remaining: number) => void
  setTotal: (total: number) => void
  incrementPomodoros: () => void
  resetPomodoros: () => void
}

export const useTimerStore = create<TimerStore>((set) => ({
  state: 'idle',
  mode: 'work',
  remaining: 0,
  total: 0,
  completedPomodoros: 0,
  setState: (state) => set({ state }),
  setMode: (mode) => set({ mode }),
  setRemaining: (remaining) => set({ remaining }),
  setTotal: (total) => set({ total }),
  incrementPomodoros: () => set((s) => ({ completedPomodoros: s.completedPomodoros + 1 })),
  resetPomodoros: () => set({ completedPomodoros: 0 })
}))
