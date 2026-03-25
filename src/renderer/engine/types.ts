export interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  radius: number
  color: string
  settled: boolean
  alpha: number
}

export interface HourglassGeometry {
  width: number
  height: number
  topLeft: number
  topRight: number
  bottomLeft: number
  bottomRight: number
  neckX: number
  neckWidth: number
  neckY: number
  topY: number
  bottomY: number
  midY: number
}

export interface SimulationConfig {
  gravity: number
  friction: number
  particleCount: number
  neckFlowRate: number
}

export type TimerState = 'idle' | 'running' | 'paused' | 'completed'
export type TimerMode = 'work' | 'shortBreak' | 'longBreak'

export interface TimerData {
  state: TimerState
  mode: TimerMode
  remaining: number
  total: number
  completedPomodoros: number
}

export interface PomodoroRecord {
  id: string
  date: string        // YYYY-MM-DD
  startTime: string   // ISO string
  endTime: string     // ISO string
  duration: number    // seconds
  mode: TimerMode
  completed: boolean
  goal?: string
}

export interface PomodoroStats {
  today: number
  thisWeek: number
  total: number
  records: PomodoroRecord[]
}
