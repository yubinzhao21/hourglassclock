/**
 * Cellular automaton sand simulation for hourglass.
 * Sand flows through a narrow neck connecting two chambers.
 * The neck controls flow rate — no teleportation needed.
 */

// Cell types
const EMPTY = 0
const WALL = 1
const SAND1 = 2
const SAND2 = 3
const SAND3 = 4

export interface SandGrid {
  width: number
  height: number
  cells: Uint8Array
  grainsTotal: number
  grainsDropped: number
  leftToRight: boolean
  neckY: number
  neckOpen: boolean
}

// Color palettes — warm sand tones
const WORK_COLORS: Record<number, string> = {
  [SAND1]: '#c2b280',
  [SAND2]: '#d2b48c',
  [SAND3]: '#deb887',
}

const BREAK_COLORS: Record<number, string> = {
  [SAND1]: 'hsl(185, 50%, 55%)',
  [SAND2]: 'hsl(185, 45%, 45%)',
  [SAND3]: 'hsl(185, 60%, 60%)',
}

/**
 * Build the hourglass shape — classic symmetric curves.
 * WALL cells are invisible but block sand movement.
 * The neck is 1 cell wide.
 */
export function createSandGrid(canvasWidth: number, canvasHeight: number, pixelSize: number): SandGrid {
  const w = Math.floor(canvasWidth / pixelSize)
  const h = Math.floor(canvasHeight / pixelSize)
  const cells = new Uint8Array(w * h)
  let grainsTotal = 0

  const cx = Math.floor(w / 2)
  const neckY = Math.floor(h / 2)

  // Hourglass profile: for each row, compute the left and right wall x
  // Top half: wide at top, narrows to neck
  // Bottom half: mirror of top
  for (let y = 0; y < h; y++) {
    const distFromNeck = Math.abs(y - neckY)
    const halfH = neckY

    // Smooth curve from wide (top/bottom) to narrow (neck)
    // Use quadratic easing: width = neckWidth + (maxWidth - neckWidth) * (dist/halfH)^2
    const neckHalfWidth = 0  // neck is 1 cell wide (just center)
    const maxHalfWidth = Math.floor(w * 0.38)  // max chamber width

    let halfWidth: number
    if (halfH > 0) {
      const t = Math.min(1, distFromNeck / halfH)
      // Quadratic easing for smooth hourglass curve
      halfWidth = Math.round(neckHalfWidth + (maxHalfWidth - neckHalfWidth) * t * t)
    } else {
      halfWidth = neckHalfWidth
    }

    const leftWall = cx - halfWidth - 1
    const rightWall = cx + halfWidth + 1

    for (let x = 0; x < w; x++) {
      if (x <= leftWall || x >= rightWall) {
        cells[y * w + x] = WALL
      }
    }
  }

  // Fill the top chamber with sand (from row 1 to neckY-1)
  for (let y = 1; y < neckY; y++) {
    for (let x = 0; x < w; x++) {
      if (cells[y * w + x] === EMPTY) {
        const r = Math.random()
        if (r < 0.33) cells[y * w + x] = SAND1
        else if (r < 0.66) cells[y * w + x] = SAND2
        else cells[y * w + x] = SAND3
        grainsTotal++
      }
    }
  }

  // Block the neck initially — a gate that we open/close to control flow
  // Place a WALL at the neck row to prevent sand from falling through
  for (let x = 0; x < w; x++) {
    if (cells[neckY * w + x] === EMPTY) {
      cells[neckY * w + x] = WALL
    }
  }

  return {
    width: w,
    height: h,
    cells,
    grainsTotal,
    grainsDropped: 0,
    leftToRight: false,
    neckY,
    neckOpen: false
  }
}

/**
 * Open the neck gate — remove the blocking wall at the neck center
 * so sand can flow through naturally.
 */
export function openNeck(grid: SandGrid): void {
  if (grid.neckOpen) return
  const { width: w, cells, neckY } = grid
  const cx = Math.floor(w / 2)
  // Open just the center cell of the neck
  if (cells[neckY * w + cx] === WALL) {
    cells[neckY * w + cx] = EMPTY
  }
  grid.neckOpen = true
}

/**
 * Count how many grains are currently in the bottom chamber.
 */
export function countBottomGrains(grid: SandGrid): number {
  const { width: w, height: h, cells, neckY } = grid
  let count = 0
  for (let y = neckY + 1; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (cells[y * w + x] >= SAND1) count++
    }
  }
  return count
}

/**
 * Drop grains through the neck to match timer progress.
 * This teleports grains from just above the neck to just below.
 */
export function dropGrains(grid: SandGrid, count: number): number {
  const { width: w, cells, neckY } = grid
  const cx = Math.floor(w / 2)
  let dropped = 0

  for (let i = 0; i < count; i++) {
    if (grid.grainsDropped >= grid.grainsTotal) break

    // Find a grain above the neck (search near center first)
    let found = false
    for (let dy = 1; dy <= 3 && !found; dy++) {
      const srcY = neckY - dy
      if (srcY < 0) continue
      for (let dx = 0; dx <= 5 && !found; dx++) {
        for (const sign of [0, 1, -1]) {
          const sx = cx + sign * dx
          if (sx < 0 || sx >= w) continue
          if (cells[srcY * w + sx] >= SAND1) {
            // Find empty spot below the neck
            let placed = false
            for (let by = 1; by <= 3 && !placed; by++) {
              const dstY = neckY + by
              if (dstY >= grid.height) continue
              for (let bdx = 0; bdx <= 3 && !placed; bdx++) {
                for (const bsign of [0, 1, -1]) {
                  const bx = cx + bsign * bdx
                  if (bx < 0 || bx >= w) continue
                  if (cells[dstY * w + bx] === EMPTY) {
                    cells[dstY * w + bx] = cells[srcY * w + sx]
                    cells[srcY * w + sx] = EMPTY
                    grid.grainsDropped++
                    dropped++
                    placed = true
                    found = true
                    break
                  }
                }
              }
            }
          }
        }
      }
    }
    if (!found) break
  }
  return dropped
}

/**
 * Update one simulation tick — process all sand cells with gravity.
 */
export function updateSandGrid(grid: SandGrid): void {
  const { width: w, height: h, cells } = grid
  const neckY = grid.neckY

  grid.leftToRight = !grid.leftToRight

  for (let y = h - 2; y >= 1; y--) {
    const xStart = grid.leftToRight ? w - 2 : 1
    const xEnd = grid.leftToRight ? 0 : w - 1
    const xStep = grid.leftToRight ? -1 : 1

    for (let x = xStart; x !== xEnd; x += xStep) {
      const idx = y * w + x
      const cell = cells[idx]
      if (cell < SAND1) continue

      const below = cells[(y + 1) * w + x]
      const belowLeft = x > 0 ? cells[(y + 1) * w + (x - 1)] : WALL
      const belowRight = x < w - 1 ? cells[(y + 1) * w + (x + 1)] : WALL

      if (below === EMPTY) {
        cells[(y + 1) * w + x] = cell
        cells[idx] = EMPTY
      } else if (belowLeft === EMPTY && belowRight === EMPTY) {
        // Random choice when both diagonals are open
        const target = Math.random() < 0.5 ? (x - 1) : (x + 1)
        cells[(y + 1) * w + target] = cell
        cells[idx] = EMPTY
      } else if (belowLeft === EMPTY) {
        cells[(y + 1) * w + (x - 1)] = cell
        cells[idx] = EMPTY
      } else if (belowRight === EMPTY) {
        cells[(y + 1) * w + (x + 1)] = cell
        cells[idx] = EMPTY
      } else {
        // Lateral movement to funnel toward center (upper) or spread (lower)
        const left = x > 0 ? cells[y * w + (x - 1)] : WALL
        const right = x < w - 1 ? cells[y * w + (x + 1)] : WALL
        const cx = Math.floor(w / 2)

        if (y < neckY) {
          // Upper chamber: funnel toward center
          if (x < cx && right === EMPTY) {
            cells[y * w + (x + 1)] = cell
            cells[idx] = EMPTY
          } else if (x > cx && left === EMPTY) {
            cells[y * w + (x - 1)] = cell
            cells[idx] = EMPTY
          }
        } else {
          // Lower chamber: spread outward (less aggressive)
          if (Math.random() < 0.15) {
            if (x < cx && left === EMPTY) {
              cells[y * w + (x - 1)] = cell
              cells[idx] = EMPTY
            } else if (x > cx && right === EMPTY) {
              cells[y * w + (x + 1)] = cell
              cells[idx] = EMPTY
            }
          }
        }
      }
    }
  }
}

/**
 * Render the sand grid to canvas — only sand, no walls (invisible boundaries).
 */
export function renderSandGrid(
  ctx: CanvasRenderingContext2D,
  grid: SandGrid,
  pixelSize: number,
  canvasWidth: number,
  canvasHeight: number,
  isBreak: boolean
): void {
  const { width: w, height: h, cells } = grid
  const colors = isBreak ? BREAK_COLORS : WORK_COLORS

  const offsetX = (canvasWidth - w * pixelSize) / 2
  const offsetY = (canvasHeight - h * pixelSize) / 2

  ctx.clearRect(0, 0, canvasWidth, canvasHeight)

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const cell = cells[y * w + x]
      if (cell < SAND1) continue  // Skip EMPTY and WALL

      const color = colors[cell] || WORK_COLORS[SAND1]
      ctx.fillStyle = color
      ctx.fillRect(
        offsetX + x * pixelSize,
        offsetY + y * pixelSize,
        pixelSize,
        pixelSize
      )
    }
  }
}

/**
 * Render the hourglass outline and sand.
 * Draws a complete closed hourglass glass shape, then sand inside.
 */
export function renderHourglass(
  ctx: CanvasRenderingContext2D,
  grid: SandGrid,
  pixelSize: number,
  canvasWidth: number,
  canvasHeight: number,
  isBreak: boolean
): void {
  const { width: w, height: h } = grid
  const cx = Math.floor(w / 2)
  const neckY = grid.neckY

  const offsetX = (canvasWidth - w * pixelSize) / 2
  const offsetY = (canvasHeight - h * pixelSize) / 2
  const pxW = w * pixelSize
  const pxH = h * pixelSize

  ctx.clearRect(0, 0, canvasWidth, canvasHeight)

  const centerPx = offsetX + cx * pixelSize
  const topPx = offsetY + 2
  const botPx = offsetY + pxH - 2
  const midPx = offsetY + neckY * pixelSize

  // Max half-width at top/bottom
  const maxHW = Math.floor(w * 0.38) * pixelSize
  // Neck half-width
  const neckHW = 1.5 * pixelSize

  // Cap height (decorative top/bottom bars)
  const capH = 4

  // --- Draw the full hourglass glass path (closed shape) ---
  ctx.save()

  // Build the complete hourglass path for clipping and outline
  const buildPath = () => {
    ctx.beginPath()
    // Top cap: left to right
    ctx.moveTo(centerPx - maxHW - 2, topPx)
    ctx.lineTo(centerPx + maxHW + 2, topPx)
    // Top cap bottom-right corner
    ctx.lineTo(centerPx + maxHW + 2, topPx + capH)
    ctx.lineTo(centerPx + maxHW, topPx + capH)
    // Right side: top → neck (inward curve)
    ctx.quadraticCurveTo(
      centerPx + maxHW * 0.12, midPx - (midPx - topPx) * 0.25,
      centerPx + neckHW, midPx
    )
    // Right side: neck → bottom (outward curve)
    ctx.quadraticCurveTo(
      centerPx + maxHW * 0.12, midPx + (botPx - midPx) * 0.25,
      centerPx + maxHW, botPx - capH
    )
    // Bottom cap top-right corner
    ctx.lineTo(centerPx + maxHW + 2, botPx - capH)
    ctx.lineTo(centerPx + maxHW + 2, botPx)
    // Bottom cap: right to left
    ctx.lineTo(centerPx - maxHW - 2, botPx)
    // Bottom cap top-left corner
    ctx.lineTo(centerPx - maxHW - 2, botPx - capH)
    ctx.lineTo(centerPx - maxHW, botPx - capH)
    // Left side: bottom → neck (inward curve)
    ctx.quadraticCurveTo(
      centerPx - maxHW * 0.12, midPx + (botPx - midPx) * 0.25,
      centerPx - neckHW, midPx
    )
    // Left side: neck → top (outward curve)
    ctx.quadraticCurveTo(
      centerPx - maxHW * 0.12, midPx - (midPx - topPx) * 0.25,
      centerPx - maxHW, topPx + capH
    )
    // Top cap bottom-left corner
    ctx.lineTo(centerPx - maxHW - 2, topPx + capH)
    ctx.closePath()
  }

  // Fill glass background (very subtle)
  buildPath()
  ctx.fillStyle = 'rgba(200, 215, 225, 0.08)'
  ctx.fill()

  // Render sand inside
  renderSandGrid(ctx, grid, pixelSize, canvasWidth, canvasHeight, isBreak)

  // Draw the outline on top
  buildPath()
  ctx.strokeStyle = 'rgba(140, 155, 165, 0.55)'
  ctx.lineWidth = 1.5
  ctx.stroke()

  // Top & bottom cap fills (wooden/metal look)
  ctx.fillStyle = 'rgba(120, 110, 95, 0.35)'
  // Top cap
  ctx.fillRect(centerPx - maxHW - 2, topPx, (maxHW + 2) * 2, capH)
  // Bottom cap
  ctx.fillRect(centerPx - maxHW - 2, botPx - capH, (maxHW + 2) * 2, capH)

  // Glass highlight (left side specular)
  const hlGrad = ctx.createLinearGradient(
    centerPx - maxHW * 0.7, 0,
    centerPx - maxHW * 0.3, 0
  )
  hlGrad.addColorStop(0, 'rgba(255, 255, 255, 0)')
  hlGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.1)')
  hlGrad.addColorStop(1, 'rgba(255, 255, 255, 0)')

  // Clip highlight to hourglass shape
  buildPath()
  ctx.clip()
  ctx.fillStyle = hlGrad
  ctx.fillRect(offsetX, offsetY, pxW, pxH)

  ctx.restore()
}
