import React, { useRef, useEffect, useState } from 'react'
import {
  SandGrid,
  createSandGrid,
  updateSandGrid,
  dropGrains,
  renderHourglass
} from '../../engine/sandSimulation'
import { TimerData } from '../../engine/types'
import { useLocale } from '../../i18n'

export const MiniHourglass: React.FC = () => {
  const { t } = useLocale()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const gridRef = useRef<SandGrid | null>(null)
  const rafRef = useRef(0)
  const lastFrameRef = useRef(0)
  const timeAccRef = useRef(0)
  const totalDurationRef = useRef(0)
  const [remaining, setRemaining] = useState(0)
  const [isRunning, setIsRunning] = useState(false)
  const [hovered, setHovered] = useState(false)
  const isBreakRef = useRef(false)
  const remainingRef = useRef(0)

  const width = 60
  const height = 90
  const pixelSize = 1.2

  // Listen for timer sync from main window
  useEffect(() => {
    const cleanup = window.api?.onTimerSync((state: TimerData) => {
      setRemaining(state.remaining)
      remainingRef.current = state.remaining
      const running = state.state === 'running'

      if (running && !isRunning) {
        isBreakRef.current = state.mode !== 'work'
        totalDurationRef.current = state.total
        const grid = createSandGrid(width, height, pixelSize)
        gridRef.current = grid
        timeAccRef.current = 0
      }

      setIsRunning(running)
    })

    return cleanup
  }, [isRunning])

  // Animation loop
  useEffect(() => {
    const TICK_MS = 50

    const animate = (time: number) => {
      const grid = gridRef.current
      if (!canvasRef.current) {
        rafRef.current = requestAnimationFrame(animate)
        return
      }
      const ctx = canvasRef.current.getContext('2d')
      if (!ctx) {
        rafRef.current = requestAnimationFrame(animate)
        return
      }

      if (lastFrameRef.current === 0) lastFrameRef.current = time

      let needsRender = false

      if (isRunning && grid) {
        const dt = Math.min(time - lastFrameRef.current, 100)
        timeAccRef.current += dt

        while (timeAccRef.current >= TICK_MS) {
          timeAccRef.current -= TICK_MS

          const totalDur = totalDurationRef.current
          if (totalDur > 0) {
            const progress = Math.max(0, Math.min(1, 1 - remainingRef.current / totalDur))
            const expectedDropped = Math.floor(grid.grainsTotal * progress)
            const deficit = expectedDropped - grid.grainsDropped
            if (deficit > 0) {
              dropGrains(grid, Math.min(deficit, 2))
            }
          }

          updateSandGrid(grid)
          needsRender = true
        }
      }

      if (grid && (needsRender || !isRunning)) {
        renderHourglass(ctx, grid, pixelSize, width, height, isBreakRef.current)
      } else if (!grid) {
        const idleGrid = createSandGrid(width, height, pixelSize)
        renderHourglass(ctx, idleGrid, pixelSize, width, height, false)
      }

      lastFrameRef.current = time
      rafRef.current = requestAnimationFrame(animate)
    }

    lastFrameRef.current = 0
    rafRef.current = requestAnimationFrame(animate)

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
      lastFrameRef.current = 0
    }
  }, [isRunning, remaining])

  const handleClick = () => {
    window.api?.miniClick()
  }

  const minutes = Math.floor(remaining / 60)
  const seconds = Math.floor(remaining % 60)
  const timeStr = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`

  return (
    <div
      className="mini-container"
      onClick={handleClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        style={{ width, height }}
      />
      <div
        className="mini-tooltip"
        style={{ opacity: hovered ? 1 : 0 }}
      >
        {isRunning ? timeStr : t.notTiming}
      </div>
    </div>
  )
}
