import React, { useRef, useEffect } from 'react'
import {
  SandGrid,
  createSandGrid,
  updateSandGrid,
  dropGrains,
  renderHourglass
} from '../../engine/sandSimulation'

interface HourglassCanvasProps {
  width: number
  height: number
  duration: number
  isRunning: boolean
  isPaused?: boolean
  isBreak?: boolean
  remaining?: number
  onComplete?: () => void
  externalGrid?: React.MutableRefObject<SandGrid | null>
}

export const HourglassCanvas: React.FC<HourglassCanvasProps> = ({
  width,
  height,
  duration,
  isRunning,
  isPaused = false,
  isBreak = false,
  remaining,
  onComplete,
  externalGrid
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const internalGridRef = useRef<SandGrid | null>(null)
  const gridRef = externalGrid || internalGridRef
  const rafRef = useRef(0)
  const lastFrameRef = useRef(0)
  const timeAccRef = useRef(0)
  const initializedRef = useRef(false)
  const remainingRef = useRef(duration)

  // Keep remainingRef in sync with prop
  remainingRef.current = remaining ?? duration

  // Pixel size determines grid resolution
  const pixelSize = Math.max(1.8, Math.min(3, width / 55))

  // Initialize grid when timer starts (only if no external grid or external grid is empty)
  useEffect(() => {
    if ((isRunning || isPaused) && !gridRef.current) {
      const grid = createSandGrid(width, height, pixelSize)
      gridRef.current = grid
      initializedRef.current = true
      timeAccRef.current = 0
    } else if ((isRunning || isPaused) && gridRef.current) {
      // Grid already exists (persisted from previous mount), just mark as initialized
      initializedRef.current = true
      // Immediately render the persisted grid on remount
      if (canvasRef.current) {
        const ctx = canvasRef.current.getContext('2d')
        if (ctx) {
          renderHourglass(ctx, gridRef.current, pixelSize, width, height, isBreak)
        }
      }
    }
  }, [isRunning, isPaused, width, height, pixelSize, duration])

  // Reset when timer stops (only reset internal grid, not external)
  useEffect(() => {
    if (!isRunning && !isPaused) {
      if (!externalGrid) {
        gridRef.current = null
      }
      initializedRef.current = false
      lastFrameRef.current = 0
      timeAccRef.current = 0
    }
  }, [isRunning, isPaused])

  // Render static hourglass when idle
  useEffect(() => {
    if (!isRunning && !isPaused && canvasRef.current) {
      const ctx = canvasRef.current.getContext('2d')
      if (!ctx) return
      const grid = createSandGrid(width, height, pixelSize)
      renderHourglass(ctx, grid, pixelSize, width, height, false)
    }
  }, [width, height, pixelSize, isRunning, isPaused])

  // Animation loop
  useEffect(() => {
    if (!isRunning && !isPaused) return

    const TICK_MS = 50  // Slower tick for more natural movement

    const animate = (time: number) => {
      const grid = gridRef.current
      if (!grid || !canvasRef.current) {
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

      if (isRunning && !isPaused) {
        const dt = Math.min(time - lastFrameRef.current, 100)
        timeAccRef.current += dt

        while (timeAccRef.current >= TICK_MS) {
          timeAccRef.current -= TICK_MS

          // Calculate expected grains dropped based on remaining time
          const progress = Math.max(0, Math.min(1, 1 - remainingRef.current / duration))
          const expectedDropped = Math.floor(grid.grainsTotal * progress)
          const deficit = expectedDropped - grid.grainsDropped
          if (deficit > 0) {
            // Only drop 1-2 at a time for natural flow
            dropGrains(grid, Math.min(deficit, 2))
          }

          // Update sand physics
          updateSandGrid(grid)
          needsRender = true
        }
      }

      if (needsRender || lastFrameRef.current === 0) {
        renderHourglass(ctx, grid, pixelSize, width, height, isBreak)
      }

      lastFrameRef.current = time
      rafRef.current = requestAnimationFrame(animate)
    }

    lastFrameRef.current = 0
    rafRef.current = requestAnimationFrame(animate)

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
    }
  }, [isRunning, isPaused, duration, width, height, pixelSize, isBreak])

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      style={{ width, height, pointerEvents: 'none' }}
    />
  )
}
