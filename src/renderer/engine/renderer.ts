import { Particle, HourglassGeometry } from './types'

/**
 * Realistic hourglass renderer using bezier curves.
 * Inspired by proven SVG hourglass implementations:
 * - Glass shape: cubic bezier curves for elegant hourglass silhouette
 * - Sand: filled bezier areas that drain/fill based on timer progress
 * - Stream: thin animated sand stream through the neck
 * - Glass: reflections, transparency, subtle blue tint
 * - Frame: wooden caps with brass trim
 */

export function renderFrame(
  ctx: CanvasRenderingContext2D,
  particles: Particle[],
  geometry: HourglassGeometry,
  _scale: number = 1,
  progress: number = -1,    // 0 = full top, 1 = empty top (all sand at bottom)
  isBreak: boolean = false,
  isRunning: boolean = false
): void {
  const { width, height } = geometry
  ctx.clearRect(0, 0, width, height)

  // If progress not provided, derive from particles
  let p = progress
  if (p < 0) {
    if (particles.length === 0) p = 0
    else {
      const settled = particles.filter(pp => pp.settled).length
      p = settled / particles.length
    }
  }

  const shape = computeHourglassShape(geometry)

  // Layer 1: Wooden caps (back halves, behind glass)
  drawCapsBack(ctx, shape)

  // Layer 2: Glass body (subtle fill)
  drawGlassBody(ctx, shape)

  // Layer 3: Bottom sand (fills up as progress increases)
  drawBottomSand(ctx, shape, p, isBreak)

  // Layer 4: Top sand (drains as progress increases)
  drawTopSand(ctx, shape, p, isBreak)

  // Layer 5: Sand stream through neck
  if (p > 0.01 && p < 0.99 && isRunning) {
    drawSandStream(ctx, shape, p, isBreak)
  }

  // Layer 6: Falling sand particles near neck (for visual richness)
  if (isRunning) {
    drawFallingParticles(ctx, particles, shape)
  }

  // Layer 7: Glass reflections and outline (front)
  drawGlassOverlay(ctx, shape)

  // Layer 8: Wooden caps (front halves, on top of everything)
  drawCapsFront(ctx, shape)
}

// ─── Shape definition ────────────────────────────────────────────

interface HourglassShape {
  cx: number       // center x
  topY: number     // top of glass
  botY: number     // bottom of glass
  midY: number     // neck center
  neckR: number    // neck radius (half width of neck opening)
  topW: number     // half-width at top
  botW: number     // half-width at bottom
  capH: number     // cap height
  capExtend: number // how much cap extends beyond glass
  glassInset: number // sand area inset from glass wall
}

function computeHourglassShape(g: HourglassGeometry): HourglassShape {
  const cx = g.width / 2
  const capH = Math.max(6, g.height * 0.05)
  const capExtend = Math.max(4, g.width * 0.04)

  // Glass interior boundaries (slightly inside the caps)
  const topY = g.topY + capH - 1
  const botY = g.bottomY - capH + 1
  const midY = g.midY
  const topW = (g.topRight - g.topLeft) / 2 - 2
  const botW = (g.bottomRight - g.bottomLeft) / 2 - 2
  const neckR = Math.max(3, g.neckWidth / 2 + 1)

  return {
    cx, topY, botY, midY, neckR, topW, botW, capH, capExtend,
    glassInset: 3
  }
}

// ─── Bezier glass path ───────────────────────────────────────────

/**
 * Draw the hourglass glass outline using cubic bezier curves.
 * The shape uses 4 bezier segments (top-left, top-right, bottom-right, bottom-left)
 * creating a smooth, elegant hourglass silhouette.
 */
function traceGlassPath(ctx: CanvasRenderingContext2D, s: HourglassShape): void {
  const { cx, topY, botY, midY, neckR, topW, botW } = s

  ctx.beginPath()

  // Start at top-left
  ctx.moveTo(cx - topW, topY)

  // Top edge
  ctx.lineTo(cx + topW, topY)

  // Right side: top to neck (cubic bezier for smooth curve)
  // Control points pull the curve inward toward the neck
  ctx.bezierCurveTo(
    cx + topW, topY + (midY - topY) * 0.55,     // cp1: stays wide initially
    cx + neckR, midY - (midY - topY) * 0.35,     // cp2: pulls toward neck
    cx + neckR, midY                               // end: neck right
  )

  // Right side: neck to bottom
  ctx.bezierCurveTo(
    cx + neckR, midY + (botY - midY) * 0.35,     // cp1: leaves neck
    cx + botW, botY - (botY - midY) * 0.55,      // cp2: expands outward
    cx + botW, botY                                // end: bottom right
  )

  // Bottom edge
  ctx.lineTo(cx - botW, botY)

  // Left side: bottom to neck
  ctx.bezierCurveTo(
    cx - botW, botY - (botY - midY) * 0.55,
    cx - neckR, midY + (botY - midY) * 0.35,
    cx - neckR, midY
  )

  // Left side: neck to top
  ctx.bezierCurveTo(
    cx - neckR, midY - (midY - topY) * 0.35,
    cx - topW, topY + (midY - topY) * 0.55,
    cx - topW, topY
  )

  ctx.closePath()
}

/**
 * Trace just the top chamber (from topY down to midY).
 */
function traceTopChamber(ctx: CanvasRenderingContext2D, s: HourglassShape): void {
  const { cx, topY, midY, neckR, topW } = s

  ctx.beginPath()
  ctx.moveTo(cx - topW, topY)
  ctx.lineTo(cx + topW, topY)

  // Right wall to neck
  ctx.bezierCurveTo(
    cx + topW, topY + (midY - topY) * 0.55,
    cx + neckR, midY - (midY - topY) * 0.35,
    cx + neckR, midY
  )

  // Across neck
  ctx.lineTo(cx - neckR, midY)

  // Left wall back up
  ctx.bezierCurveTo(
    cx - neckR, midY - (midY - topY) * 0.35,
    cx - topW, topY + (midY - topY) * 0.55,
    cx - topW, topY
  )

  ctx.closePath()
}

/**
 * Trace just the bottom chamber (from midY down to botY).
 */
function traceBottomChamber(ctx: CanvasRenderingContext2D, s: HourglassShape): void {
  const { cx, botY, midY, neckR, botW } = s

  ctx.beginPath()
  ctx.moveTo(cx + neckR, midY)

  // Right wall from neck to bottom
  ctx.bezierCurveTo(
    cx + neckR, midY + (botY - midY) * 0.35,
    cx + botW, botY - (botY - midY) * 0.55,
    cx + botW, botY
  )

  // Bottom edge
  ctx.lineTo(cx - botW, botY)

  // Left wall: bottom to neck
  ctx.bezierCurveTo(
    cx - botW, botY - (botY - midY) * 0.55,
    cx - neckR, midY + (botY - midY) * 0.35,
    cx - neckR, midY
  )

  ctx.closePath()
}

// ─── Get the glass wall X position at a given Y ─────────────────
// Solves the cubic bezier boundary for wall collision / sand boundary

function getGlassWallX(y: number, side: 'left' | 'right', s: HourglassShape): number {
  const { cx, topY, botY, midY, neckR, topW, botW } = s

  let t: number
  let outerW: number

  if (y <= midY) {
    // Top chamber
    t = (y - topY) / (midY - topY)
    outerW = topW
  } else {
    // Bottom chamber
    t = (y - midY) / (botY - midY)
    outerW = botW
  }

  t = Math.max(0, Math.min(1, t))

  // Approximate the bezier curve wall position using cubic interpolation
  // The bezier from outer wall to neck and back, parameterized by vertical t
  let wallDist: number

  if (y <= midY) {
    // Top: starts wide (outerW), narrows to neckR
    // Cubic easing: slow narrow at top, fast near neck
    const ease = t * t * (3 - 2 * t)  // smoothstep
    wallDist = outerW + (neckR - outerW) * ease
  } else {
    // Bottom: starts narrow (neckR), widens to outerW
    const ease = t * t * (3 - 2 * t)
    wallDist = neckR + (outerW - neckR) * ease
  }

  return side === 'left' ? cx - wallDist : cx + wallDist
}

// ─── Sand colors ─────────────────────────────────────────────────

function sandColor(isBreak: boolean): { base: string, light: string, dark: string, stream: string } {
  if (isBreak) {
    return {
      base: 'rgba(100, 185, 205, 0.88)',
      light: 'rgba(140, 210, 225, 0.92)',
      dark: 'rgba(75, 155, 175, 0.85)',
      stream: 'rgba(110, 190, 210, 0.75)'
    }
  }
  return {
    base: 'rgba(212, 172, 110, 0.92)',
    light: 'rgba(235, 200, 145, 0.95)',
    dark: 'rgba(185, 145, 85, 0.9)',
    stream: 'rgba(210, 170, 109, 0.8)'
  }
}

// ─── Drawing functions ───────────────────────────────────────────

function drawGlassBody(ctx: CanvasRenderingContext2D, s: HourglassShape): void {
  ctx.save()
  traceGlassPath(ctx, s)

  // Very subtle glass fill - slightly blue-tinted transparent
  const gradient = ctx.createLinearGradient(s.cx - s.topW, 0, s.cx + s.topW, 0)
  gradient.addColorStop(0, 'rgba(200, 220, 240, 0.08)')
  gradient.addColorStop(0.3, 'rgba(230, 240, 255, 0.05)')
  gradient.addColorStop(0.5, 'rgba(245, 250, 255, 0.03)')
  gradient.addColorStop(0.7, 'rgba(230, 240, 255, 0.05)')
  gradient.addColorStop(1, 'rgba(200, 220, 240, 0.08)')
  ctx.fillStyle = gradient
  ctx.fill()

  ctx.restore()
}

function drawTopSand(ctx: CanvasRenderingContext2D, s: HourglassShape, progress: number, isBreak: boolean): void {
  // Progress: 0 = full, 1 = empty
  const topFill = 1 - progress  // how full the top is (1 = full, 0 = empty)
  if (topFill <= 0.01) return

  const colors = sandColor(isBreak)
  const { cx, topY, midY, neckR, topW } = s
  const inset = s.glassInset

  ctx.save()

  // Clip to top chamber
  traceTopChamber(ctx, s)
  ctx.clip()

  // Calculate the sand surface Y level
  // When full (topFill=1), surface is near midY
  // When empty (topFill=0), surface is at topY
  const chamberH = midY - topY - inset * 2
  const sandSurfaceY = topY + inset + chamberH * (1 - topFill)

  // Get wall positions at sand surface
  const surfaceLeftX = getGlassWallX(sandSurfaceY, 'left', s) + inset
  const surfaceRightX = getGlassWallX(sandSurfaceY, 'right', s) - inset

  // Draw sand body
  const sandGrad = ctx.createLinearGradient(0, topY, 0, sandSurfaceY + 10)
  sandGrad.addColorStop(0, colors.dark)
  sandGrad.addColorStop(0.4, colors.base)
  sandGrad.addColorStop(0.8, colors.light)
  sandGrad.addColorStop(1, colors.base)

  ctx.beginPath()

  // Sand surface: concave (draining funnel shape toward center)
  const dipAmount = Math.min(12, 4 + topFill * 8)

  // Start from top-left corner
  ctx.moveTo(cx - topW - 5, topY - 5)
  // Top edge
  ctx.lineTo(cx + topW + 5, topY - 5)
  // Right side down to sand surface level
  ctx.lineTo(surfaceRightX, sandSurfaceY)

  // Concave sand surface: curves down toward center (funnel drain)
  ctx.quadraticCurveTo(
    cx, sandSurfaceY + dipAmount,
    surfaceLeftX, sandSurfaceY
  )

  // Left side back up
  ctx.lineTo(cx - topW - 5, topY - 5)
  ctx.closePath()

  ctx.fillStyle = sandGrad
  ctx.fill()

  // Sand grain texture on the surface
  drawSandGrain(ctx, surfaceLeftX, surfaceRightX, topY + inset, sandSurfaceY, colors, 0.1)

  ctx.restore()
}

function drawBottomSand(ctx: CanvasRenderingContext2D, s: HourglassShape, progress: number, isBreak: boolean): void {
  // Progress: 0 = empty bottom, 1 = full bottom
  if (progress <= 0.01) return

  const colors = sandColor(isBreak)
  const { cx, botY, midY, neckR, botW } = s
  const inset = s.glassInset

  ctx.save()

  // Clip to bottom chamber
  traceBottomChamber(ctx, s)
  ctx.clip()

  // Calculate sand surface Y level
  const chamberH = botY - midY - inset * 2
  const sandSurfaceY = botY - inset - chamberH * progress

  // Get wall positions at sand surface
  const surfaceLeftX = getGlassWallX(sandSurfaceY, 'left', s) + inset
  const surfaceRightX = getGlassWallX(sandSurfaceY, 'right', s) - inset

  // Draw sand body
  const sandGrad = ctx.createLinearGradient(0, sandSurfaceY - 5, 0, botY)
  sandGrad.addColorStop(0, colors.light)
  sandGrad.addColorStop(0.3, colors.base)
  sandGrad.addColorStop(0.7, colors.dark)
  sandGrad.addColorStop(1, colors.dark)

  ctx.beginPath()

  // Sand surface: slightly convex (mound shape from sand landing)
  const moundAmount = Math.min(6, 2 + progress * 4)

  ctx.moveTo(surfaceLeftX, sandSurfaceY)

  // Surface curve: slight mound in the center
  ctx.quadraticCurveTo(
    cx, sandSurfaceY - moundAmount,
    surfaceRightX, sandSurfaceY
  )

  // Right side down
  ctx.lineTo(cx + botW + 5, botY + 5)
  // Bottom
  ctx.lineTo(cx - botW - 5, botY + 5)
  // Left side up
  ctx.lineTo(surfaceLeftX, sandSurfaceY)

  ctx.closePath()
  ctx.fillStyle = sandGrad
  ctx.fill()

  // Sand grain texture
  drawSandGrain(ctx, surfaceLeftX, surfaceRightX, sandSurfaceY, botY - inset, colors, 0.08)

  ctx.restore()
}

function drawSandStream(ctx: CanvasRenderingContext2D, s: HourglassShape, progress: number, isBreak: boolean): void {
  const colors = sandColor(isBreak)
  const { cx, midY } = s

  // Stream length varies: longer when more sand is flowing
  const streamTop = midY - 8
  const streamBot = midY + 15

  ctx.save()

  // Clip to glass shape
  traceGlassPath(ctx, s)
  ctx.clip()

  // Main stream: thin line through the neck
  const streamWidth = 1.5 + Math.sin(Date.now() / 200) * 0.3 // subtle pulsing

  ctx.beginPath()
  ctx.moveTo(cx - streamWidth, streamTop)
  ctx.lineTo(cx + streamWidth, streamTop)
  ctx.lineTo(cx + streamWidth * 1.3, streamBot)
  ctx.lineTo(cx - streamWidth * 1.3, streamBot)
  ctx.closePath()
  ctx.fillStyle = colors.stream
  ctx.fill()

  // Tiny spatter particles at the stream end (where sand hits bottom pile)
  ctx.globalAlpha = 0.5
  for (let i = 0; i < 3; i++) {
    const spx = cx + (Math.random() - 0.5) * 8
    const spy = streamBot + Math.random() * 6
    ctx.beginPath()
    ctx.arc(spx, spy, 0.5 + Math.random() * 0.8, 0, Math.PI * 2)
    ctx.fillStyle = colors.base
    ctx.fill()
  }

  ctx.restore()
}

function drawFallingParticles(ctx: CanvasRenderingContext2D, particles: Particle[], s: HourglassShape): void {
  // Draw a few particles in the falling zone (between chambers) for visual richness
  const { midY } = s
  let drawn = 0

  for (const p of particles) {
    if (p.settled) continue
    // Only draw particles near the neck area transitioning
    if (p.y > midY - 25 && p.y < midY + 30 && drawn < 8) {
      ctx.beginPath()
      ctx.arc(p.x, p.y, p.radius * 0.7, 0, Math.PI * 2)
      ctx.fillStyle = p.color
      ctx.fill()
      drawn++
    }
  }
}

function drawSandGrain(
  ctx: CanvasRenderingContext2D,
  leftX: number, rightX: number,
  topY: number, botY: number,
  colors: { light: string, dark: string },
  opacity: number
): void {
  ctx.save()
  ctx.globalAlpha = opacity

  const w = rightX - leftX
  const h = botY - topY
  if (w <= 0 || h <= 0) { ctx.restore(); return }

  const count = Math.min(50, Math.floor(w * h / 30))
  for (let i = 0; i < count; i++) {
    const gx = leftX + Math.random() * w
    const gy = topY + Math.random() * h
    ctx.beginPath()
    ctx.arc(gx, gy, 0.4 + Math.random() * 0.6, 0, Math.PI * 2)
    ctx.fillStyle = Math.random() > 0.5 ? colors.light : colors.dark
    ctx.fill()
  }

  ctx.restore()
}

function drawGlassOverlay(ctx: CanvasRenderingContext2D, s: HourglassShape): void {
  const { cx, topY, botY, midY, neckR, topW, botW } = s

  ctx.save()

  // Glass outline
  traceGlassPath(ctx, s)
  ctx.strokeStyle = 'rgba(140, 130, 110, 0.45)'
  ctx.lineWidth = 1.2
  ctx.lineJoin = 'round'
  ctx.stroke()

  // Left highlight (light from left side)
  ctx.beginPath()
  const hlLeft = cx - topW + 4
  ctx.moveTo(hlLeft, topY + 5)
  ctx.bezierCurveTo(
    hlLeft, topY + (midY - topY) * 0.55,
    cx - neckR + 3, midY - (midY - topY) * 0.3,
    cx - neckR + 2, midY
  )
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)'
  ctx.lineWidth = 2
  ctx.lineCap = 'round'
  ctx.stroke()

  // Left highlight bottom chamber
  ctx.beginPath()
  ctx.moveTo(cx - neckR + 2, midY)
  ctx.bezierCurveTo(
    cx - neckR + 3, midY + (botY - midY) * 0.3,
    cx - botW + 4, botY - (botY - midY) * 0.55,
    cx - botW + 5, botY - 5
  )
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)'
  ctx.lineWidth = 1.5
  ctx.stroke()

  // Right subtle shadow
  ctx.beginPath()
  const shRight = cx + topW - 2
  ctx.moveTo(shRight, topY + 5)
  ctx.bezierCurveTo(
    shRight, topY + (midY - topY) * 0.55,
    cx + neckR - 1, midY - (midY - topY) * 0.3,
    cx + neckR, midY
  )
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.06)'
  ctx.lineWidth = 2
  ctx.stroke()

  // Central vertical reflection strip (left of center, typical glass reflection)
  ctx.beginPath()
  const reflX = cx - topW * 0.32
  const reflNeckX = cx - neckR * 0.25
  ctx.moveTo(reflX, topY + 10)
  ctx.bezierCurveTo(
    reflX - 1, topY + (midY - topY) * 0.5,
    reflNeckX + 1, midY - (midY - topY) * 0.25,
    reflNeckX, midY - 3
  )
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)'
  ctx.lineWidth = 2.5
  ctx.lineCap = 'round'
  ctx.stroke()

  // Bottom chamber central reflection
  ctx.beginPath()
  const bReflX = cx - botW * 0.32
  ctx.moveTo(reflNeckX, midY + 3)
  ctx.bezierCurveTo(
    reflNeckX + 1, midY + (botY - midY) * 0.25,
    bReflX - 1, botY - (botY - midY) * 0.5,
    bReflX, botY - 10
  )
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)'
  ctx.lineWidth = 2
  ctx.stroke()

  ctx.restore()
}

// ─── Wooden caps ─────────────────────────────────────────────────

function drawCapsBack(ctx: CanvasRenderingContext2D, s: HourglassShape): void {
  // Draw the back portion of the caps (behind the glass)
  const { cx, topY, botY, topW, botW, capH, capExtend } = s

  ctx.save()

  // Very subtle shadow behind the caps
  ctx.shadowColor = 'rgba(60, 40, 20, 0.15)'
  ctx.shadowBlur = 6
  ctx.shadowOffsetY = 2

  drawSingleCap(ctx, cx, topY, topW, capExtend, capH, true)
  drawSingleCap(ctx, cx, botY, botW, capExtend, capH, false)

  ctx.restore()
}

function drawCapsFront(ctx: CanvasRenderingContext2D, s: HourglassShape): void {
  // Draw the front portion of caps (highlights, trim, decorations)
  const { cx, topY, botY, topW, botW, capH, capExtend } = s

  ctx.save()

  // Top cap front details
  drawCapHighlight(ctx, cx, topY, topW, capExtend, capH, true)
  // Bottom cap front details
  drawCapHighlight(ctx, cx, botY, botW, capExtend, capH, false)

  // Brass trim lines at glass-cap junction
  drawBrassTrim(ctx, cx, topY, topW, capExtend)
  drawBrassTrim(ctx, cx, botY, botW, capExtend)

  // Top decorative finial
  drawFinial(ctx, cx, topY - capH)

  ctx.restore()
}

function drawSingleCap(
  ctx: CanvasRenderingContext2D,
  cx: number, y: number,
  halfW: number, extend: number, h: number,
  isTop: boolean
): void {
  const left = cx - halfW - extend
  const right = cx + halfW + extend
  const capW = right - left
  const r = Math.min(4, h * 0.4) // corner radius

  const yTop = isTop ? y - h : y - 1
  const yBot = isTop ? y + 1 : y + h

  // Wood grain gradient
  const grad = ctx.createLinearGradient(0, yTop, 0, yBot)
  grad.addColorStop(0, 'rgba(95, 55, 22, 0.94)')
  grad.addColorStop(0.15, 'rgba(130, 85, 40, 0.94)')
  grad.addColorStop(0.4, 'rgba(155, 110, 55, 0.92)')
  grad.addColorStop(0.6, 'rgba(145, 100, 50, 0.93)')
  grad.addColorStop(0.85, 'rgba(130, 85, 40, 0.94)')
  grad.addColorStop(1, 'rgba(100, 60, 25, 0.94)')

  roundedRect(ctx, left, yTop, capW, yBot - yTop, r)
  ctx.fillStyle = grad
  ctx.fill()
}

function drawCapHighlight(
  ctx: CanvasRenderingContext2D,
  cx: number, y: number,
  halfW: number, extend: number, h: number,
  isTop: boolean
): void {
  const left = cx - halfW - extend
  const right = cx + halfW + extend

  // Top highlight line
  const hlY = isTop ? y - h + 1.5 : y + 1.5
  ctx.beginPath()
  ctx.moveTo(left + 4, hlY)
  ctx.lineTo(right - 4, hlY)
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)'
  ctx.lineWidth = 0.8
  ctx.stroke()
}

function drawBrassTrim(ctx: CanvasRenderingContext2D, cx: number, y: number, halfW: number, extend: number): void {
  const left = cx - halfW - extend + 1
  const right = cx + halfW + extend - 1

  // Thin brass-colored line at the glass junction
  const brassGrad = ctx.createLinearGradient(left, 0, right, 0)
  brassGrad.addColorStop(0, 'rgba(180, 155, 80, 0.4)')
  brassGrad.addColorStop(0.3, 'rgba(220, 200, 120, 0.6)')
  brassGrad.addColorStop(0.5, 'rgba(245, 230, 160, 0.7)')
  brassGrad.addColorStop(0.7, 'rgba(220, 200, 120, 0.6)')
  brassGrad.addColorStop(1, 'rgba(180, 155, 80, 0.4)')

  ctx.beginPath()
  ctx.moveTo(left, y)
  ctx.lineTo(right, y)
  ctx.strokeStyle = brassGrad
  ctx.lineWidth = 1.5
  ctx.stroke()
}

function drawFinial(ctx: CanvasRenderingContext2D, cx: number, capTopY: number): void {
  // Small decorative knob on top of the hourglass
  const knobR = 3.5
  const knobY = capTopY - 0.5

  const grad = ctx.createRadialGradient(cx - 0.5, knobY - 1, 0, cx, knobY, knobR)
  grad.addColorStop(0, 'rgba(200, 170, 100, 0.9)')
  grad.addColorStop(0.7, 'rgba(140, 95, 45, 0.9)')
  grad.addColorStop(1, 'rgba(100, 65, 28, 0.85)')

  ctx.beginPath()
  ctx.arc(cx, knobY, knobR, Math.PI, 0)
  ctx.fillStyle = grad
  ctx.fill()

  // Tiny highlight
  ctx.beginPath()
  ctx.arc(cx - 1, knobY - 0.5, 1, 0, Math.PI * 2)
  ctx.fillStyle = 'rgba(255, 255, 255, 0.25)'
  ctx.fill()
}

// ─── Utility ─────────────────────────────────────────────────────

function roundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.lineTo(x + w - r, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + r)
  ctx.lineTo(x + w, y + h - r)
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  ctx.lineTo(x + r, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - r)
  ctx.lineTo(x, y + r)
  ctx.quadraticCurveTo(x, y, x + r, y)
  ctx.closePath()
}
