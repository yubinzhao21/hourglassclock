import React from 'react'

interface ClockFaceProps {
  remaining: number
  total: number
  mode: 'work' | 'shortBreak' | 'longBreak'
  size?: number
}

export const ClockFace: React.FC<ClockFaceProps> = ({ remaining, total, mode, size = 240 }) => {
  const radius = 100
  const strokeWidth = 8
  const center = 120
  const circumference = 2 * Math.PI * radius

  const progress = total > 0 ? remaining / total : 1
  const dashOffset = circumference * (1 - progress)

  // Color interpolation: green -> yellow -> red
  const hue = progress * 120 // 120=green, 60=yellow, 0=red
  const strokeColor = mode === 'work'
    ? `hsl(${hue}, 70%, 50%)`
    : `hsl(${160 + progress * 40}, 60%, 50%)` // blue-green for break

  const minutes = Math.floor(remaining / 60)
  const seconds = Math.floor(remaining % 60)
  const timeStr = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`

  const modeLabels = {
    work: '专注中',
    shortBreak: '短休息',
    longBreak: '长休息'
  }

  return (
    <div className="clock-container">
      <div className="clock-face" style={{ width: size, height: size }}>
        <svg viewBox="0 0 240 240">
          {/* Background circle */}
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke="rgba(0,0,0,0.06)"
            strokeWidth={strokeWidth}
          />
          {/* Minute markers */}
          {Array.from({ length: 60 }).map((_, i) => {
            const angle = (i * 6 - 90) * (Math.PI / 180)
            const isLarge = i % 5 === 0
            const inner = radius - (isLarge ? 12 : 6)
            const outer = radius - 2
            return (
              <line
                key={i}
                x1={center + inner * Math.cos(angle)}
                y1={center + inner * Math.sin(angle)}
                x2={center + outer * Math.cos(angle)}
                y2={center + outer * Math.sin(angle)}
                stroke={`rgba(0,0,0,${isLarge ? 0.2 : 0.08})`}
                strokeWidth={isLarge ? 1.5 : 0.8}
              />
            )
          })}
          {/* Progress arc */}
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            transform={`rotate(-90 ${center} ${center})`}
            style={{ transition: 'stroke-dashoffset 0.5s linear, stroke 0.5s' }}
          />
        </svg>
        <div className="clock-digits">{timeStr}</div>
      </div>
      <span className="clock-label">{modeLabels[mode]}</span>
    </div>
  )
}
