import { useCallback, useRef } from 'react'

export function useAnimationFrame(callback: (dt: number) => void): {
  start: () => void
  stop: () => void
} {
  const rafRef = useRef<number>(0)
  const lastTimeRef = useRef<number>(0)
  const callbackRef = useRef(callback)
  callbackRef.current = callback

  const animate = useCallback((time: number) => {
    if (lastTimeRef.current === 0) {
      lastTimeRef.current = time
    }
    const dt = Math.min((time - lastTimeRef.current) / 1000, 0.05) // cap at 50ms
    lastTimeRef.current = time
    callbackRef.current(dt)
    rafRef.current = requestAnimationFrame(animate)
  }, [])

  const start = useCallback(() => {
    lastTimeRef.current = 0
    rafRef.current = requestAnimationFrame(animate)
  }, [animate])

  const stop = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = 0
    }
  }, [])

  return { start, stop }
}
