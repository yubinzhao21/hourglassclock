import React, { useEffect, useRef } from 'react'
import confetti from 'canvas-confetti'

interface CelebrationOverlayProps {
  active: boolean
}

export const CelebrationOverlay: React.FC<CelebrationOverlayProps> = ({ active }) => {
  const firedRef = useRef(false)

  useEffect(() => {
    if (active && !firedRef.current) {
      firedRef.current = true

      // Center burst
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.5, x: 0.5 },
        colors: ['#ff6b6b', '#ffd93d', '#6bcb77', '#4d96ff', '#9b59b6']
      })

      // Left burst
      setTimeout(() => {
        confetti({
          particleCount: 50,
          angle: 60,
          spread: 55,
          origin: { x: 0.1, y: 0.8 },
          colors: ['#ff6b6b', '#ffd93d', '#6bcb77']
        })
      }, 200)

      // Right burst
      setTimeout(() => {
        confetti({
          particleCount: 50,
          angle: 120,
          spread: 55,
          origin: { x: 0.9, y: 0.8 },
          colors: ['#4d96ff', '#9b59b6', '#ffd93d']
        })
      }, 400)

      // Final shower
      setTimeout(() => {
        confetti({
          particleCount: 150,
          spread: 100,
          gravity: 0.8,
          origin: { y: 0.3, x: 0.5 },
          colors: ['#ff6b6b', '#ffd93d', '#6bcb77', '#4d96ff', '#9b59b6']
        })
      }, 800)
    }

    if (!active) {
      firedRef.current = false
    }
  }, [active])

  return null // confetti creates its own canvas
}
