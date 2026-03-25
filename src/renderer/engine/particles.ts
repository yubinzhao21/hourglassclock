import { Particle, HourglassGeometry, SimulationConfig } from './types'

const SAND_COLORS = [
  'rgba(210, 170, 109,',
  'rgba(194, 154, 97,',
  'rgba(224, 186, 126,',
  'rgba(200, 160, 100,',
  'rgba(218, 178, 115,',
  'rgba(230, 195, 140,',
  'rgba(205, 165, 105,',
]

const BREAK_COLORS = [
  'rgba(100, 180, 210,',
  'rgba(120, 200, 190,',
  'rgba(90, 170, 200,',
  'rgba(110, 190, 180,',
  'rgba(130, 195, 200,',
]

export function createParticles(
  count: number,
  geometry: HourglassGeometry,
  isBreak: boolean = false
): Particle[] {
  const particles: Particle[] = []
  const colors = isBreak ? BREAK_COLORS : SAND_COLORS
  const { topY, midY, neckX } = geometry

  // Create fewer particles — they are now just for the flowing stream effect
  const streamCount = Math.min(count, 30)
  const sandTop = topY + 8
  const sandBottom = midY - 18

  for (let i = 0; i < streamCount; i++) {
    const y = sandTop + Math.random() * (sandBottom - sandTop)
    const leftW = getWallX(y, 'left', geometry)
    const rightW = getWallX(y, 'right', geometry)
    const margin = 4
    const x = leftW + margin + Math.random() * (rightW - leftW - margin * 2)

    const colorBase = colors[Math.floor(Math.random() * colors.length)]
    const alpha = 0.75 + Math.random() * 0.25

    particles.push({
      x,
      y,
      vx: 0,
      vy: 0,
      radius: 1.5 + Math.random() * 1.0,
      color: `${colorBase} ${alpha})`,
      settled: false,
      alpha
    })
  }

  return particles
}

export function getHourglassGeometry(width: number, height: number): HourglassGeometry {
  const padX = width * 0.12
  const padY = height * 0.1
  const neckWidth = Math.max(6, width * 0.04)
  return {
    width,
    height,
    topLeft: padX,
    topRight: width - padX,
    bottomLeft: padX,
    bottomRight: width - padX,
    neckX: width / 2,
    neckWidth,
    neckY: height / 2,
    topY: padY,
    bottomY: height - padY,
    midY: height / 2
  }
}

// Curved wall boundary — smoothstep bezier approximation
export function getWallX(y: number, side: 'left' | 'right', geometry: HourglassGeometry): number {
  const { topLeft, topRight, bottomLeft, bottomRight, neckX, neckWidth, topY, bottomY, midY } = geometry
  const neckL = neckX - neckWidth / 2
  const neckR = neckX + neckWidth / 2
  const topW = (topRight - topLeft) / 2
  const botW = (bottomRight - bottomLeft) / 2

  if (y <= midY) {
    const t = Math.max(0, Math.min(1, (y - topY) / (midY - topY)))
    // Smoothstep easing for natural bezier-like curve
    const ease = t * t * (3 - 2 * t)
    if (side === 'left') return neckX - topW + ease * (topW - neckWidth / 2)
    return neckX + topW - ease * (topW - neckWidth / 2)
  } else {
    const t = Math.max(0, Math.min(1, (y - midY) / (bottomY - midY)))
    const ease = t * t * (3 - 2 * t)
    if (side === 'left') return neckX - neckWidth / 2 - ease * (botW - neckWidth / 2)
    return neckX + neckWidth / 2 + ease * (botW - neckWidth / 2)
  }
}

let lastFlowTime = 0
let flowingParticle: Particle | null = null

export function resetHeightMap(_width: number): void {
  // No longer needed for rendering, but reset flow state
  lastFlowTime = 0
  flowingParticle = null
}

export function updateParticles(
  particles: Particle[],
  dt: number,
  geometry: HourglassGeometry,
  config: SimulationConfig,
  elapsed: number
): void {
  const { neckX, neckWidth, midY, topY, bottomY } = geometry
  const flowInterval = 1 / config.neckFlowRate

  for (const p of particles) {
    if (p.settled) continue

    // Apply gravity
    p.vy += config.gravity * dt
    p.vx += (Math.random() - 0.5) * 30 * dt

    // Apply velocity
    p.x += p.vx * dt
    p.y += p.vy * dt

    // Damping
    p.vx *= 0.96
    p.vy *= 0.995

    // Wall collisions
    const leftWall = getWallX(p.y, 'left', geometry)
    const rightWall = getWallX(p.y, 'right', geometry)

    if (p.x - p.radius < leftWall) {
      p.x = leftWall + p.radius
      p.vx = Math.abs(p.vx) * config.friction
      p.vy *= 0.9
    }
    if (p.x + p.radius > rightWall) {
      p.x = rightWall - p.radius
      p.vx = -Math.abs(p.vx) * config.friction
      p.vy *= 0.9
    }

    // Top boundary
    if (p.y - p.radius < topY) {
      p.y = topY + p.radius
      p.vy = Math.abs(p.vy) * config.friction
    }

    // Neck zone: funnel particles into center and throttle
    const neckZoneTop = midY - 20
    const neckZoneBottom = midY + 12

    if (p.y > neckZoneTop && p.y < neckZoneBottom) {
      if (p.y < midY) {
        const distFromCenter = p.x - neckX
        p.vx -= distFromCenter * 3 * dt

        if (Math.abs(p.x - neckX) < neckWidth && Math.abs(p.y - midY) < 8) {
          if (elapsed - lastFlowTime < flowInterval && flowingParticle !== p) {
            p.vy = Math.min(p.vy, -20)
            p.y = Math.min(p.y, midY - 8)
          } else {
            lastFlowTime = elapsed
            flowingParticle = p
            p.x = neckX + (Math.random() - 0.5) * neckWidth * 0.3
            p.vx = 0
          }
        }
      }
    }

    // Bottom settling — particles just settle when they reach the bottom chamber
    if (p.y > midY + 30) {
      const settleY = bottomY - 10
      if (p.y > settleY) {
        p.settled = true
        p.vx = 0
        p.vy = 0
      }
    }

    // Particle-particle collision near neck
    if (p.y > neckZoneTop - 10 && p.y < midY) {
      for (const other of particles) {
        if (other === p || other.settled) continue
        if (Math.abs(other.y - p.y) > 6 || Math.abs(other.x - p.x) > 6) continue
        const dx = p.x - other.x
        const dy = p.y - other.y
        const dist = Math.sqrt(dx * dx + dy * dy)
        const minDist = p.radius + other.radius
        if (dist < minDist && dist > 0) {
          const push = (minDist - dist) * 0.3
          p.x += (dx / dist) * push
          p.y += (dy / dist) * push
        }
      }
    }
  }
}

export function getProgress(particles: Particle[]): number {
  if (particles.length === 0) return 0
  const settled = particles.filter(p => p.settled).length
  return settled / particles.length
}

export function getTopSandLevel(particles: Particle[], geometry: HourglassGeometry): number {
  const unsettled = particles.filter(p => !p.settled)
  if (unsettled.length === 0) return geometry.midY
  let maxY = geometry.topY
  for (const p of unsettled) {
    if (p.y > maxY && p.y < geometry.midY) {
      maxY = p.y
    }
  }
  return maxY
}

// Keep for backward compatibility but no longer used for rendering
export function getBottomSandHeight(): Float32Array {
  return new Float32Array(0)
}
