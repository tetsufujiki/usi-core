// Sample by distance, not angle: a fixed section of an ellipse should not
// stretch at its ends. Build these two small paths only once.
const count = 256
const turn = 2 * Math.PI
function ellipse(rx, ry, tilt) {
  const distance = new Float32Array(count + 1)
  for (let i = 1; i <= count; i++) {
    const a = (i - 0.5) * turn / count
    distance[i] = distance[i - 1] + Math.hypot(rx * Math.sin(a), ry * Math.cos(a))
  }
  const angles = new Float32Array(count + 1)
  let j = 0
  for (let i = 0; i < count; i++) {
    const d = distance[count] * i / count
    while (distance[j + 1] < d) j++
    angles[i] = (j + (d - distance[j]) / (distance[j + 1] - distance[j])) * turn / count
  }
  angles[count] = turn
  function angleAt(phase) {
    const pos = ((phase % turn + turn) % turn) * count / turn
    const k = Math.floor(pos)
    return angles[k] + (angles[k + 1] - angles[k]) * (pos - k)
  }
  return { rx, ry, tilt, angleAt }
}

export function createTraces(ctx) {
  const outer = ellipse(475, 315, -0.49)
  const inner = ellipse(322, 446, 0.58)

  function measure(box) {
    const size = Math.min(1000, Math.ceil(box.width * Math.max(1.5, devicePixelRatio)))
    if (ctx.canvas.width !== size) {
      ctx.canvas.width = ctx.canvas.height = size
      ctx.setTransform(size / 1000, 0, 0, size / 1000, 0, 0)
    }
  }

  // One stroke per fixed ellipse. Only the light travels, always clockwise.
  function reflection({ rx, ry, tilt, angleAt }, phase, span, strength) {
    const start = angleAt(phase - span / 2)
    const end = angleAt(phase + span / 2)
    const peak = angleAt(phase + 0.07 * span)
    const x = rx * Math.cos(start), y = ry * Math.sin(start)
    const dx = rx * Math.cos(end) - x, dy = ry * Math.sin(end) - y
    // Pin the brightest point to the moving arc, not the changing chord.
    const offset = ((rx * Math.cos(peak) - x) * dx + (ry * Math.sin(peak) - y) * dy) / (dx * dx + dy * dy)
    ctx.save()
    ctx.translate(500, 500)
    ctx.rotate(tilt)
    const shine = ctx.createLinearGradient(x, y, x + dx, y + dy)
    shine.addColorStop(0, "#ffffff00")
    shine.addColorStop(offset * 0.44, "#dcf8ff36")
    shine.addColorStop(offset, "#fff")
    shine.addColorStop(offset + (1 - offset) * 0.35, "#fff5e785")
    shine.addColorStop(1, "#ffffff00")
    ctx.globalAlpha = strength
    ctx.lineWidth = 2.4
    ctx.strokeStyle = shine
    ctx.beginPath()
    ctx.ellipse(0, 0, rx, ry, 0, start, end < start ? end + turn : end)
    ctx.stroke()
    ctx.restore()
  }

  function paint(orbit, sweep, opacity, spots, radius) {
    ctx.clearRect(0, 0, 1000, 1000)
    reflection(outer, sweep - 1.72, 2.35, 0.74)
    reflection(inner, 1.18 + orbit * 0.115, 2.06, 0.48)
    if (!opacity) return
    ctx.globalAlpha = 0.32 * opacity
    ctx.lineWidth = 2.5
    const length = 0.5
    for (const spot of spots) {
      const start = spot.angle - length
      const grad = ctx.createLinearGradient(
        spot.center + radius * Math.cos(start), 500 + radius * Math.sin(start),
        1000 * spot.x, 1000 * spot.y,
      )
      grad.addColorStop(0, "#ffffff00")
      grad.addColorStop(0.65, "#fff9")
      grad.addColorStop(1, "white")
      ctx.strokeStyle = grad
      ctx.beginPath()
      ctx.arc(spot.center, 500, radius, start, spot.angle)
      ctx.stroke()
    }
  }
  return { measure, paint }
}
