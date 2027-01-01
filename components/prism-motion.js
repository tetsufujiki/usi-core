import { gateways as gates } from "@/lib/site"
import { createTraces } from "./prism-traces"

// Project the same moving planes into a small, inverted glass image. Work in
// lens radii: the centre magnifies slightly, the edge admits a wider field.
// Curving the boundary of each face avoids sampling the main canvas pixels.
function refract(glass, lens, palette, x, y, nx, ny, span, stops, alpha, base = false) {
  const dx = nx * lens.sx
  const dy = ny * lens.sy
  const scale = Math.hypot(dx, dy)
  const distance = ((x - lens.x) * nx + (y - lens.y) * ny) / scale
  const bend = 0.76
  const edge = distance * (1 - bend)
  if (!base && edge >= 1) return

  // In coordinates aligned to the plane, x / (1 - bend * r²) = distance.
  // Fit a quadratic through the two rim crossings and the axial intercept.
  const project = (d) => (2 * d) / (1 + Math.sqrt(1 + 4 * bend * d * d))
  const middle = project(distance)
  glass.save()
  glass.rotate(Math.atan2(dy, dx))
  glass.globalAlpha = alpha
  if (!base && edge > -1) {
    const h = Math.sqrt(1 - edge * edge)
    glass.beginPath()
    glass.moveTo(edge, -h)
    glass.quadraticCurveTo(2 * middle - edge, 0, edge, h)
    glass.lineWidth = 0.015
    glass.strokeStyle = "#89e7ff64"
    glass.stroke()
    const angle = Math.acos(edge)
    glass.arc(0, 0, 1, angle, -angle, true)
    glass.clip()
    glass.lineWidth = 0.009
    glass.strokeStyle = "#ffe0aaa3"
    glass.stroke()
  }
  const gradient = glass.createLinearGradient(middle, 0, project(distance + span / scale), 0)
  for (const [at, color] of stops) gradient.addColorStop(at, palette[color] || color)
  glass.fillStyle = gradient
  glass.fillRect(-1, -1, 2, 2)
  glass.restore()
}

// Only loaded on the home document. Navigation uses full document requests
// so that history restores the active chapter and native scroll position.
export function startPrism() {
  const $ = (q) => document.querySelector(q),
    all = (q) => [...document.querySelectorAll(q)]
  const palettes = [
    ["Ultraviolet", "190b53", "4725ec", "00ccfc", "fc55a8", "fc5410", "ffe199"],
    ["Solar", "400c27", "a51534", "ff4c11", "ffac13", "ffdd65", "fff6ce"],
    ["Jungle", "001f25", "005739", "00ba81", "c1fd30", "ff752e", "fff4b8"],
    ["Festival", "300030", "960073", "fe0165", "ff5033", "12e9b0", "fffb72"],
    ["Lagoon", "092039", "0b407f", "0085af", "17eed0", "f5af76", "ffedcb"],
    ["Orchid", "270441", "5822a0", "c778ff", "ff8294", "ffcd72", "fef5c3"],
  ]
  const hero = $("#map"),
    stage = $(".orbital-stage"),
    copy = $(".hero-copy")
  const media = matchMedia("(prefers-reduced-motion: reduce)")
  let tone = 0,
    sel = -1,
    paused = media.matches
  const art = $("#field")
  function surface(parent, w, h) {
    const el = document.createElement("canvas")
    el.width = w
    el.height = h
    parent.append(el)
    return el.getContext("2d")
  }
  const ctx = surface(art, 1200, 800),
    { sin, cos, PI } = Math
  const colors = palettes.map((p) => p.slice(1).map((h) => h.match(/../g).map((v) => parseInt(v, 16))))
  let auto = !paused,
    from = colors[0],
    current = from,
    clock = 0,
    orbit = 0,
    start = -10,
    interval = 10,
    fade = 4,
    hold = 0,
    hover = false,
    visible = true
  const sequence = [0, 5, 3, 1, 2, 4]
  const nextColor = () => sequence[(sequence.indexOf(tone) + 1) % sequence.length]
  // Each plane retains the XL path but travels on its own clock.
  let dynamics = 1,
    elapsed = 0
  const beats = [
    [13.8, 7.4],
    [11.6, 2.6],
    [10, 5],
    [14.7, 9.6],
  ]
  function place(state, fold, a, b, c, d) {
    const [ta, tb, tc, td] = state.map((x) => x * 0.29),
      w = 1.45
    fold(
      0.64 + 0.19 * w * sin(ta * 0.84),
      0.47 + 0.13 * w * sin(0.53 * ta),
      -0.64 + 0.68 * w * cos(ta + 0.65),
      a,
    )
    fold(
      0.56 + 0.17 * w * cos(tb * 0.71 + 0.74),
      0.49 + 0.105 * w * sin(0.68 * tb),
      0.44 + 0.68 * w * sin(tb * 0.92),
      b,
      0.94,
    )
    fold(
      0.74 + 0.16 * w * sin(tc + 0.9),
      0.66 + 0.155 * w * sin(0.89 * tc - 0.15),
      1.35 + 0.91 * w * sin(0.76 * tc - 0.58),
      c,
      0.93,
    )
    fold(
      0.78 + 0.16 * w * cos(0.66 * td),
      0.41 + 0.11 * w * sin(0.83 * td + 0.48),
      -0.8 + 0.74 * w * sin(td - 0.05),
      d,
      0.93,
    )
  }
  // The light bands follow the gradient stops of each prism face.
  function brightBand(i, offset) {
    return (
      (i === 0 && offset > 0.54) ||
      (i === 1 && offset > 0.23 && offset < 0.55) ||
      (i === 2 && offset < 0.16) ||
      (i === 3 && offset < 0.08)
    )
  }
  // Vary the starting position on each existing trajectory, not the beat.
  function opening() {
    // Test the visible parts of the folds, back to front, once before paint.
    // Keep space around the headline and avoid an almost single-colour start.
    let best,
      lowest = Infinity
    for (let attempt = 0; attempt < 72; attempt++) {
      const state = Array.from({ length: 4 }, () => Math.random() * 90)
      const lines = []
      place(state, (x, y, r) => lines.push([x, y, cos(r), sin(r)]))
      const area = [0, 0, 0, 0, 0]
      let bright = 0,
        glare = 0
      for (let iy = 0; iy < 12; iy++)
        for (let ix = 0; ix < 16; ix++) {
          const x = (ix + 0.5) / 16,
            y = (iy + 0.5) / 12
          let face = 0
          for (let i = 3; i >= 0; i--) {
            const [cx, cy, nx, ny] = lines[i]
            const offset = (x - cx) * nx + (y - cy) * ny
            if (offset < 0) continue
            if (brightBand(i, offset)) {
              const u = mirrored ? 1 - x : x
              if (y < 0.36 && (innerWidth <= 800 ? u < 0.89 : Math.abs(x - 0.5) < 0.31)) bright++
              if (y > 0.38 && Math.abs(x - 0.5) < (innerWidth <= 800 ? 0.43 : 0.24)) glare++
            }
            face = i + 1
            break
          }
          area[face]++
        }
      const penalty =
        Math.max(0, 31 - area[0]) +
        Math.max(0, Math.max(...area) - 110) +
        Math.max(0, 4 - area.filter((n) => n >= 12).length) * 18 +
        bright * 5 +
        Math.max(0, glare - 7)
      if (!penalty) return state
      if (penalty < lowest) {
        lowest = penalty
        best = state
      }
    }
    return best
  }
  const mirrored = Math.random() < 0.5
  const initialPlanes = opening()
  const times = initialPlanes.slice()

  const shifts = [1.2, -3.5, -1.2, 3.5]
  function rate(i, sec, level) {
    if (!level) {
      const [period, peak] = beats[i]
      return 0.008 + 2.64 * cos((PI * (sec - peak)) / period) ** 8
    }
    // Shift each clock smoothly out and back, sharing a downbeat every 40s.
    // Include the derivative so all four advance the same distance per phrase.
    const t = sec - 4
    const drift = shifts[i] * sin((PI * t) / 40) ** 2
    const tempo = 1 + shifts[i] * (PI / 40) * sin((2 * PI * t) / 40)
    return tempo * (0.008 + 2.64 * cos((PI * (t + drift)) / 10) ** 8)
  }
  // Follow the four planes together, with a slower decay than attack.
  let light = 1
  function advance(dt) {
    let speed = 0
    for (let i = 0; i < 4; i++) {
      const v = rate(i, elapsed + dt / 2, dynamics)
      times[i] += dt * v
      speed += v
    }
    elapsed += dt
    if (elapsed < 4) return
    const level = Math.min(1, speed / 8)
    light += (level - light) * (1 - Math.exp(-dt / (level > light ? 0.72 : 2.6)))
    ctx.canvas.style.setProperty(
      "--prism-light",
      `saturate(${(0.32 + 0.68 * light).toFixed(3)}) brightness(${(0.72 + 0.28 * light).toFixed(3)})`,
    )
  }
  function target(i) {
    from = current
    tone = i
    start = clock
    fade = interval
  }
  const grain = document.createElement("canvas")
  grain.width = grain.height = 160
  const g = grain.getContext("2d"),
    im = g.createImageData(160, 160)
  for (let i = 0; i < im.data.length; i += 4) {
    im.data.fill(Math.random() < 0.5 ? 0 : 255, i, i + 3)
    im.data[i + 3] = Math.random() * 13
  }
  g.putImageData(im, 0, 0)
  const pattern = ctx.createPattern(grain, "repeat")
  const heart = $("#heart")
  const glass = surface(heart, 384, 384)
  const lens = { x: 0, y: 0, sx: 0, sy: 0 }
  let lensMoved = false
  glass.canvas.setAttribute("aria-hidden", "true")

  function locateGlass(box = orb.getBoundingClientRect()) {
    const field = ctx.canvas.getBoundingClientRect()
    const ball = heart.getBoundingClientRect()
    if (!field.width || !field.height || !ball.width) return
    traces.measure(box)
    const radius = ball.width / 2
    const u = (ball.left + radius - field.left) / field.width
    lens.x = mirrored ? 1 - u : u
    lens.y = (ball.top + radius - field.top) / field.height
    lens.sx = ((mirrored ? 0.88 : -0.88) * radius) / field.width
    lens.sy = (-0.88 * radius) / field.height
    const size = Math.min(640, Math.ceil(ball.width * Math.max(1.5, devicePixelRatio)))
    if (glass.canvas.width !== size) glass.canvas.width = glass.canvas.height = size
    glass.setTransform(size / 2, 0, 0, size / 2, size / 2, size / 2)
    lensMoved = false
  }
  function draw() {
    const f = fade ? Math.min(1, (clock - start) / fade) : 1,
      k = f * 0.55 + 0.45 * f * f * (3 - 2 * f)
    current = from.map((rgb, i) => rgb.map((v, j) => Math.round(v + (colors[tone][i][j] - v) * k)))
    const p = current.map((ch) => "rgb(" + ch.join(",") + ")")
    heart.style.setProperty("--glow", p[3])
    heart.style.setProperty("--spectrum", p[2])
    heart.style.setProperty("--edge", p[4])
    heart.style.setProperty("--sun", p[5])
    // Let the inner highlight drift independently of the colour reflection.
    const tilt = 17 * sin(clock * 0.32) + 8 * sin(clock * 0.17)
    heart.style.setProperty("--glint", tilt + "deg")
    const heading = -2.25 + (clock * 2 * PI) / 23 + 0.32 * sin(clock * 0.48) - (tilt * PI) / 180
    const breath = sin((clock * 2 * PI) / 8.8 + 0.48 * sin(clock * 0.34))
    const offset = 51 + 3 * cos(clock * 0.58)
    const arc = 74 + 27 * breath
    // Hold the wide reflection across the upper arc and ease into the original thin edge.
    const spread = Math.min(1, Math.max(0, (breath + 0.72) / 1.54))
    heart.style.setProperty("--bloom", spread * spread * (3 - 2 * spread) + "%")
    heart.style.setProperty("--ray-x", 50 + offset * cos(heading) + "%")
    heart.style.setProperty("--ray-y", 50 + offset * sin(heading) + "%")
    heart.style.setProperty("--lens-x", arc - 7 * sin(clock * 0.67) + "%")
    heart.style.setProperty("--lens-y", arc + 7 * sin(clock * 0.67) + "%")
    const throughGlass = sel < 0 && !stage.inert && lens.sx !== 0
    const t = clock * 0.29
    function layer(x, y, a, b, stops) {
      const l = ctx.createLinearGradient(x, y, a, b)
      stops.forEach(([s, c]) => l.addColorStop(s, p[c] || c))
      ctx.fillStyle = l
      ctx.fillRect(-3, -3, 7, 7)
    }
    function fold(x, y, r, stops, alpha = 1) {
      const nx = cos(r), ny = sin(r)
      if (throughGlass) refract(glass, lens, p, x, y, nx, ny, 0.68, stops, alpha)
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(r)
      ctx.globalAlpha = alpha
      ctx.beginPath()
      ctx.rect(0, -3, 3, 6)
      ctx.clip()
      layer(0, 0, 0.68, 0, stops)
      ctx.lineWidth = 0.002
      ctx.strokeStyle = "#ffffff70"
      ctx.stroke()
      ctx.restore()
    }
    ctx.setTransform(mirrored ? -1200 : 1200, 0, 0, 800, mirrored ? 1200 : 0, 0)
    const base = [
      [0, 0],
      [0.37, 1],
      [0.74, 2],
      [1, 3],
    ]
    const end = 0.78 + 0.12 * sin(t)
    layer(0.07, 0.16, end, 0.67, base)
    if (throughGlass) {
      const span = Math.hypot(end - 0.07, 0.51)
      refract(glass, lens, p, 0.07, 0.16, (end - 0.07) / span, 0.51 / span, span, base, 1, true)
    }
    const a = [
      [0, 0],
      [0.13, 1],
      [0.45, 2],
      [0.65, 3],
      [1, 5],
    ]
    const b = [
      [0, 2],
      [0.12, 3],
      [0.34, 4],
      [0.58, 5],
      [0.86, 3],
      [1, 1],
    ]
    const c = [
      [0, 5],
      [0.18, 4],
      [0.46, 3],
      [1, 1],
    ]
    const d = [
      [0, "#ffffff8c"],
      [0.24, "#ffffff00"],
      [0.61, 1],
      [1, 0],
    ]
    place(times, fold, a, b, c, d)
    ctx.resetTransform()
    ctx.fillStyle = pattern
    ctx.fillRect(0, 0, 1200, 800)
  }
  const seed = Math.random() * 6
  const initial = sequence[Math.floor(seed)]
  from = colors[initial]
  start = -(seed % 1) * interval
  fade = auto ? interval : 0

  tone = auto ? sequence[(Math.floor(seed) + 1) % sequence.length] : initial
  const nav = $("header nav"),
    toggle = $("header button")
  const mark = $("#heart img").getAttribute("src")
  const orb = $("#instrument"),
    nodes = all(".starlink"),
    names = nodes.map((n) => n.querySelector("strong").textContent)
  const traces = createTraces($("#tails").getContext("2d"))
  let sweep = 0, wakeOpacity = 0

  const spots = nodes.map(() => ({ x: 0, y: 0, lit: null }))
  let near = null,
    pointer = null
  function approach(node) {
    if (node === near) return
    near?.classList.remove("near")
    near = node
    near?.classList.add("near")
  }
  function highlightNearest(box) {
    if (!pointer || sel >= 0) return
    let distance = Math.min(60, box.width * 0.12)
    let nearest = null
    spots.forEach(({ x, y }, i) => {
      const d = Math.hypot(pointer.x - box.left - x * box.width, pointer.y - box.top - y * box.height)
      if (d < distance) {
        distance = d
        nearest = nodes[i]
      }
    })
    approach(nearest)
  }
  orb.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse" || sel >= 0) return
    pointer = { x: e.clientX, y: e.clientY }
    highlightNearest(orb.getBoundingClientRect())
  })
  orb.addEventListener("pointerleave", () => {
    pointer = null
    approach(null)
  })

  let locked = false,
    pressed = false
  function select(i) {
    if (i === sel) return
    pointer = null
    approach(null)
    sel = i
    const g = gates[i]
    nodes.forEach((a, n) => a.classList.toggle("active", n === i))
    if (g) {
      heart.href = nodes[i].href
      heart.target = nodes[i].target || "_self"
      heart.rel = "noopener noreferrer"
      heart.innerHTML =
        '<i class="response" aria-hidden="true"></i><span>' +
        g.index +
        " / " +
        names[i] +
        "</span><strong>" +
        g.tagline +
        "</strong>"
      heart.classList.toggle("long-label", g.tagline.length > 8)
      const angle = Math.atan2(spots[i].y - 0.5, spots[i].x - 0.5)
      heart.style.setProperty("--response-x", 50 + 44 * cos(angle) + "%")
      heart.style.setProperty("--response-y", 50 + 44 * sin(angle) + "%")
      for (const label of heart.querySelectorAll("strong")) {
        const parts = label.textContent.match(/レコーディング|歌ってみた|[^・]+・?/g)
        if (parts?.length > 1)
          label.replaceChildren(
            ...parts.map((text) => {
              const phrase = document.createElement("bdi")
              phrase.className = "phrase"
              phrase.textContent = text
              return phrase
            }),
          )
      }
    } else {
      heart.removeAttribute("href")
      heart.innerHTML = '<img src="' + mark + '" alt="USI">'
      heart.prepend(glass.canvas)
      if (paused) draw()
    }
  }
  let timer
  function leave() {
    clearTimeout(timer)
    timer = setTimeout(() => select(-1), 320)
  }
  nodes.forEach((a, i) => {
    let touch = false
    a.onpointerenter = (e) => {
      if (e.pointerType === "mouse") {
        clearTimeout(timer)
        select(i)
      }
    }
    a.onpointerdown = (e) => {
      pressed = true
      touch = e.pointerType !== "mouse"
      clearTimeout(timer)
    }
    a.onpointerleave = (e) => {
      if (e.pointerType === "mouse" && !a.matches(":focus-visible")) leave()
    }
    a.onfocus = () => {
      if (a.matches(":focus-visible")) {
        clearTimeout(timer)
        select(i)
      }
    }
    a.onblur = leave
    a.onclick = (e) => {
      clearTimeout(timer)
      if (touch && sel !== i && e.detail) {
        e.preventDefault()
        select(i)
      }
      touch = false
    }
  })
  for (const event of ["pointerup", "pointercancel"])
    document.addEventListener(event, () => (pressed = false))
  heart.onpointerenter = () => clearTimeout(timer)
  heart.onpointerleave = (e) => {
    if (e.pointerType === "mouse" && !heart.matches(":focus-visible")) leave()
  }
  heart.onfocus = () => clearTimeout(timer)
  heart.onblur = leave
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      select(-1)
      nav.classList.remove("open")
      toggle.setAttribute("aria-expanded", "false")
    }
  })
  document.addEventListener("pointerdown", (e) => {
    if (!orb.contains(e.target)) select(-1)
  })
  // Sample the foremost fold at each dot without reading canvas pixels.
  // A glint is triggered on entry only, never on first paint or while resting.
  let lastSample = -1
  function sampleLight(force = false) {
    if (!force && clock - lastSample < 0.08) return
    const box = orb.getBoundingClientRect()
    const field = ctx.canvas.getBoundingClientRect()
    if (!field.width || !field.height || !box.width) return
    highlightNearest(box)
    const lines = []
    place(times, (x, y, r) => lines.push([x, y, cos(r), sin(r)]))
    function inLight(spot, shift) {
      const u = (box.left - field.left + spot.x * box.width + shift) / field.width
      const x = mirrored ? 1 - u : u
      const y = (box.top - field.top + spot.y * box.height) / field.height
      for (let j = lines.length - 1; j >= 0; j--) {
        const [cx, cy, nx, ny] = lines[j]
        const offset = (x - cx) * nx + (y - cy) * ny
        if (offset < 0) continue
        return brightBand(j, offset)
      }
      return false
    }
    spots.forEach((spot, i) => {
      const bright = inLight(spot, spot.labelCenter)
      if (bright !== spot.bright) nodes[i].classList.toggle("on-light", bright)
      spot.bright = bright
      const lit = inLight(spot, 0)
      if (!force && !locked && sel < 0 && lit && spot.lit === false && clock - lastSample < 0.2)
        nodes[i].classList.add("glint")
      spot.lit = lit
    })
    lastSample = clock
  }
  for (const node of nodes) {
    node.addEventListener("animationend", () => node.classList.remove("glint"))
  }
  // Ease long labels away from the right edge and the left side of the
  // lens. Keep the labels upright and measure them only on resize.
  let r = 407
  function sizeOrb(initial = false) {
    const box = orb.getBoundingClientRect()
    if (!box.width) return
    locateGlass(box)
    r = box.width < 290 ? 426 : 407
    const gutter = Math.min(20, innerWidth * 0.046)
    const leftClearance = box.width * (0.5 - r / 1000)
    const minX = gutter - box.left
    const lensEdge = (box.width - heart.offsetWidth) / 2
    nodes.forEach((node, i) => {
      const label = node.querySelector("strong").getBoundingClientRect()
      const dot = node.querySelector("i").getBoundingClientRect()
      const extent = label.right - dot.left - dot.width / 2
      spots[i].labelCenter = extent - label.width / 2
      spots[i].limit = (1000 * (innerWidth - box.left - extent - gutter)) / box.width
      const room = Math.max(minX, lensEdge - extent - 12)
      spots[i].west = (1000 * Math.max(0, leftClearance - room)) / box.width
    })
    tickOrb()
    sampleLight(true)
    if (initial === true || paused || locked) {
      draw()
      traces.paint(orbit, sweep, wakeOpacity, spots, r)
    }
  }
  function tickOrb() {
    // The eight link lenses are the only orbiting bodies. Never rotate the lettering.
    nodes.forEach((el, i) => {
      const b = ((i * 45 - 112.5) * PI) / 180 + orbit * 0.107
      const natural = 500 + r * cos(b)
      const excess = natural - spots[i].limit + 36
      const shift = excess > 0
        ? excess - 36 * (1 - Math.exp(-excess / 36))
        : spots[i].west * Math.max(0, -cos(b)) ** 2
      const x = natural - shift,
        y = 500 + r * sin(b)
      spots[i].x = x / 1000
      spots[i].y = y / 1000
      el.style.left = x / 10 + "%"
      el.style.top = y / 10 + "%"
      spots[i].angle = b
      spots[i].center = 500 - shift
    })
  }
  const paper = $("#signals"),
    holder = $("#picture"),
    lead = holder.querySelector("a"),
    img = lead.querySelector("img")
  const covers = all(".news-layout li"),
    releases = all("#sleeves .release")
  const journey = $("#journey"),
    cue = $("#cue"),
    stop = $("#brake")
  const clamp = (x) => Math.max(0, Math.min(1, x))
  function ease(a, b, p) {
    let v = clamp((p - a) / (b - a))
    return v * v * (3 - 2 * v)
  }
  stop.onclick = () => {
    locked = !locked
    stop.textContent = locked ? "▶" : "Ⅱ"
    stop.setAttribute("aria-pressed", locked)
    stop.setAttribute("aria-label", locked ? "メニューの公転を再開" : "メニューの公転を一時停止")
  }
  const poster = lead.querySelector(".poster")
  const wordmark = poster.querySelector("svg")
  const topLine = poster.querySelector(".slate")
  const cast = poster.querySelector(".cast")
  const story = poster.querySelector(".tagline")
  story.hidden = true
  const entrance = () => (media.matches ? 0 : hero.offsetHeight * 0.92)
  function showStage(p, land, open, travel, box) {
    lead.style.position = !media.matches && box.top > 1 ? "fixed" : "absolute"
    const bar = 130 * (1 - open)
    lead.style.clipPath =
      open === 1 ? "none" : "polygon(" + bar + "% 0,100% 0,100% 100%," + (bar - 30) + "% 100%)"
    lead.style.opacity = ease(0.26, 0.52, travel)
    img.style.transform = "scale(" + (1 + 0.42 * (1 - ease(0.28, 1.34, travel))) + ")"
    poster.hidden = travel < 0.39
    if (!poster.hidden) {
      const a = ease(0.47, 0.85, travel),
        b = ease(0.66, 1.02, travel),
        c = ease(0.74, 1.1, travel)
      poster.style.opacity = ease(0.39, 0.69, travel)
      wordmark.style.transform = "translateY(" + (1 - a) * 106 + "%)"
      topLine.style.opacity = b
      topLine.style.transform = "translateY(" + (1 - b) * -18 + "px)"
      cast.style.opacity = c
      cast.style.transform = "translateY(" + (1 - c) * 30 + "px)"
      story.style.opacity = ease(0.91, 1.18, travel) * (1 - ease(1.36, 1.69, travel))
    }
    paper.style.pointerEvents = travel > 0.75 ? "auto" : "none"
  }

  let scheduled = false
  let covered = false
  let last = 0,
    frame = 0
  function reveal() {
    scheduled = false
    const rect = paper.getBoundingClientRect(),
      box = holder.getBoundingClientRect()
    const travel = media.matches ? 1.92 : Math.max(0, 1 + (entrance() - rect.top) / hero.offsetHeight)
    // The sticky hero still intersects the viewport behind the opaque first poster.
    const hidden = !media.matches && travel >= 0.75
    if (hidden !== covered) {
      covered = hidden
      if (!covered) wake()
    }
    const p = clamp(travel)
    const y = media.matches ? 0 : Math.max(0, -journey.getBoundingClientRect().top)
    const vh = innerHeight
    const q = clamp(y / vh)
    const zoom = media.matches ? 0 : ease(0.06, 0.65, p)
    const close = ease(0.035, 0.385, q)
    const land = ease(1.4, 1.92, travel),
      open = ease(0.26, 0.75, travel)
    const lift = Math.min(y * 0.41, stage.offsetHeight * 0.47)
    const scaleType = 1 + 3.8 * clamp(q / 0.45) ** 1.65
    copy.style.opacity = 1 - close
    copy.querySelector(".hero-description").style.opacity = 1 - ease(0.018, 0.185, q)
    copy.style.transform = "translate3d(0," + -lift + "px,0) scale(" + scaleType + ")"
    stage.inert = !media.matches && p > 0.5
    stage.style.opacity = media.matches ? 1 : 1 - ease(0.025, 0.47, p)
    stage.style.transform = "translate3d(0," + -lift + "px,0)"
    cue.style.opacity = stop.style.opacity = 1 - close
    cue.style.visibility = stop.style.visibility = close === 1 ? "hidden" : "visible"
    art.firstChild.style.transform = "scale(" + (1 + zoom * 3.7) + ")"
    // On history restoration the first layout can be under a NEWS poster.
    // Remap the lens once the hero is visible, before the next frame's writes.
    lensMoved = true
    paper.style.setProperty("--paper", ease(1.39, 1.84, travel))
    paper.style.setProperty("--text", ease(1.58, 1.92, travel))
    showStage(p, land, open, travel, box)
    hero.style.pointerEvents = !media.matches && p > 0.32 ? "none" : "auto"
  }
  function update() {
    if (!scheduled) {
      scheduled = true
      requestAnimationFrame(reveal)
    }
  }
  window.addEventListener("scroll", update, { passive: true })
  window.addEventListener("resize", update)
  media.addEventListener("change", update)
  new ResizeObserver(update).observe(holder)
  document.fonts.ready.then(update)

  reveal()

  let drift = 1
  function step(ms) {
    frame = 0
    if (!visible || covered || paused || document.hidden) return
    if (ms - last >= 16) {
      if (lensMoved && !stage.inert) locateGlass()
      const dt = Math.min(0.08, (ms - last) / 1000)
      last = ms
      clock += dt
      advance(dt)
      if (auto && clock - start >= interval) {
        current = colors[tone]
        target(nextColor())
      }
      if (!stage.inert) sampleLight()
      const tempo = 0.92 + 0.13 * sin(clock * 0.47)
      if (!locked && !stage.inert) {
        // Coast into a hover, then ease back into the phrase on release.
        const resting = near || sel >= 0 || pressed
        const targetSpeed = resting ? 0 : 1
        drift += (targetSpeed - drift) * (1 - Math.exp(-dt / (resting ? 0.13 : 0.55)))
        if (pressed || drift < 0.005) drift = 0
        if (drift > 0) {
          // Avoid a visible jump on the outer highlight after a missed frame.
          const travel = Math.min(dt, 1 / 30) * drift * tempo
          orbit += travel
          // Start at the crest of the existing sweep, then coast as the prism brightens.
          // Orbit stays continuous across hover, pause and scroll; links keep their pace.
          const pulse = (0.5 + 0.5 * cos(orbit * 0.79)) ** 7
          sweep += travel * (0.11 + 0.78 * pulse)
          tickOrb()
        }
      }
      draw()
      if (!stage.inert && (!locked || wakeOpacity > 0)) {
        const opacity = locked ? 0 : drift
        wakeOpacity += (opacity - wakeOpacity) * (1 - Math.exp(-dt / 0.18))
        if (wakeOpacity < 0.01 && opacity === 0) wakeOpacity = 0
        traces.paint(orbit, sweep, wakeOpacity, spots, r)
      }
    }
    frame = requestAnimationFrame(step)
  }
  function wake() {
    if (!frame) frame = requestAnimationFrame(step)
  }
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting
    wake()
  }).observe(art)
  document.addEventListener("visibilitychange", wake)
  function syncMotion() {
    paused = media.matches
    auto = !paused
    if (paused && wakeOpacity > 0) {
      wakeOpacity = 0
      traces.paint(orbit, sweep, 0, spots, r)
    }
    document.body.classList.toggle("still", paused)
    stop.hidden = paused
    wake()
  }
  media.addEventListener("change", syncMotion)
  syncMotion()
  sizeOrb(true)
  window.addEventListener("resize", sizeOrb)
  document.fonts.ready.then(sizeOrb)
  function turnSleeves() {
    const disc = document.querySelector(".mini-vinyl")
    if (disc) {
      const box = disc.getBoundingClientRect()
      if (box.bottom >= 0 && box.top <= innerHeight)
        disc.style.setProperty(
          "--turn",
          media.matches ? "0deg" : ((box.top / innerHeight) * -42).toFixed(2) + "deg",
        )
    }
    const h = innerHeight
    for (const release of releases) {
      const rect = release.getBoundingClientRect()
      if (rect.top > h + 50 || rect.bottom < -50) continue
      const p = media.matches ? 1 : ease(0, 0.82, (h - rect.top) / h)
      release.style.setProperty("--spread", p.toFixed(4))
      release.style.setProperty("--turn", media.matches ? "0deg" : ((rect.top / h) * -42).toFixed(2) + "deg")
    }
  }

  const setPosition = () => {
    turnSleeves()
    const h = innerHeight
    const gap = paper.getBoundingClientRect().top
    const arrival = media.matches ? 1 : ease(0.45, 0, gap / h)
    paper.style.setProperty("--arrival", arrival)
    story.style.visibility = arrival > 0.5 ? "hidden" : "visible"
    const tops = covers.map((row) => row.getBoundingClientRect().top)
    for (const [i, row] of covers.entries()) {
      const position = media.matches ? 1 : 1 - clamp(tops[i] / h)
      const fade =
        i === covers.length - 1 || media.matches
          ? 0
          : clamp(1 - tops[i + 1] / h)
      row.style.setProperty("--veil", fade * 0.46)
      if (i > 0) {
        row.style.setProperty("--enter", ease(0.03, 0.76, position))
        row.style.setProperty("--drift", (1 - position) * -14 + "%")
      }
    }
  }
  addEventListener("scroll", setPosition, { passive: true })
  addEventListener("resize", setPosition)
  media.addEventListener("change", setPosition)
  document.fonts.ready.then(setPosition)
  new ResizeObserver(setPosition).observe(paper)
  // Stops come from the natural flow, not the top of an already pinned poster.
  const list = covers[0].parentElement
  function posterStarts() {
    let top = scrollY + list.getBoundingClientRect().top
    return [
      0,
      ...covers.map((row) => {
        const start = top
        top += row.getBoundingClientRect().height
        return Math.round(start)
      }),
    ]
  }
  const closest = (points, y) =>
    points.reduce((best, v, i) => (Math.abs(v - y) < Math.abs(points[best] - y) ? i : best), 0)
  let seeking = false
  const freeMode = () =>
    seeking ||
    document.querySelector("dialog[open]") ||
    media.matches ||
    (visualViewport?.scale ?? 1) > 1.01 ||
    nav.classList.contains("open")
  let flight = null,
    restTimer,
    dragging = false
  const moveTo = (y) => scrollTo({ top: y, behavior: "instant" })
  function abort() {
    clearTimeout(restTimer)
    if (flight) cancelAnimationFrame(flight.frame)
    flight = null
  }
  function glideTo(index) {
    abort()
    const from = scrollY,
      dest = stops()[index]
    if (dest === undefined) return
    if (media.matches || Math.abs(dest - from) < 2) {
      moveTo(dest)
      return
    }
    const intro = Math.min(from, dest) < stops()[1] - 2
    const duration =
      (intro ? 1390 : 950) * Math.min(1, Math.max(0.46, Math.sqrt(Math.abs(dest - from) / innerHeight)))
    const start = performance.now()
    const trip = (flight = { index, dir: Math.sign(dest - from), frame: 0 })
    function step(now) {
      if (trip !== flight) return
      const t = clamp((now - start) / duration)
      const blend = 1 - (1 - t) ** 3 * (1 + 3 * t)
      moveTo(from + (dest - from) * blend)
      if (t === 1) {
        moveTo(stops()[index] ?? extent)
        flight = null
      } else trip.frame = requestAnimationFrame(step)
    }
    trip.frame = requestAnimationFrame(step)
  }
  function nextIndex(dir) {
    if (freeMode()) return -1
    const points = stops()
    if (scrollY > points.at(-1) + 1) return -1
    if (flight) return dir === flight.dir ? flight.index : flight.index + dir
    const i =
      dir > 0 ? points.findIndex((y) => y > scrollY + 1) : points.findLastIndex((y) => y < scrollY - 1)
    return i
  }
  // Collapse trackpad inertia into one gesture, including the tail on the last slide.
  let lastAt = -Infinity,
    lastDir = 0,
    amount = 0,
    consumed = false
  addEventListener(
    "wheel",
    (e) => {
      if (
        e.ctrlKey ||
        e.metaKey ||
        e.shiftKey ||
        Math.abs(e.deltaX) > Math.abs(e.deltaY) ||
        !e.deltaY ||
        freeMode() ||
        !e.cancelable
      )
        return
      const now = performance.now(),
        dir = Math.sign(e.deltaY)
      if (now - lastAt > 155 || lastDir !== dir) {
        amount = 0
        consumed = false
      }
      lastAt = now
      lastDir = dir
      const index = nextIndex(dir)
      if (index < 0 && !consumed) return
      e.preventDefault()
      if (consumed || index < 0) return
      amount += Math.abs(e.deltaY) * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1)
      if (amount >= 11) {
        consumed = true
        if (!flight || flight.index !== index) glideTo(index)
      }
    },
    { passive: false },
  )
  let swipe
  addEventListener(
    "touchstart",
    (e) => {
      const point = e.touches[0]
      swipe =
        e.touches.length === 1 && !freeMode() && scrollY <= stops().at(-1) + 1
          ? { x: point.clientX, y: point.clientY, done: false }
          : null
    },
    { passive: true },
  )
  addEventListener(
    "touchmove",
    (e) => {
      if (!swipe || !e.cancelable || e.touches.length !== 1 || freeMode()) return
      if (swipe.done) {
        e.preventDefault()
        return
      }
      const dx = e.touches[0].clientX - swipe.x,
        dy = swipe.y - e.touches[0].clientY
      if (Math.abs(dx) > Math.abs(dy)) {
        swipe = null
        return
      }
      const index = nextIndex(Math.sign(dy))
      if (index < 0) {
        swipe = null
        return
      }
      e.preventDefault()
      if (Math.abs(dy) >= 22) {
        swipe.done = true
        if (!flight || flight.index !== index) glideTo(index)
      }
    },
    { passive: false },
  )
  for (const event of ["touchend", "touchcancel"])
    addEventListener(
      event,
      () => {
        swipe = null
      },
      { passive: true },
    )
  addEventListener("keydown", (e) => {
    if (
      e.altKey ||
      e.metaKey ||
      e.ctrlKey ||
      e.defaultPrevented ||
      freeMode() ||
      e.target.closest("input,select,textarea,button,[contenteditable]")
    )
      return
    const dir = { ArrowDown: 1, ArrowUp: -1, PageDown: 1, PageUp: -1, " ": e.shiftKey ? -1 : 1 }[e.key]
    if (!dir) {
      if (["Tab", "Home", "End", "Escape"].includes(e.key)) abort()
      return
    }
    const index = nextIndex(dir)
    if (index < 0) return
    e.preventDefault()
    if (!e.repeat && flight?.index !== index) glideTo(index)
  })
  cue.addEventListener("click", (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    glideTo(1)
  })
  // Do not alter the browser's saved back/forward positions or anchor history.
  function settle() {
    clearTimeout(restTimer)
    if (freeMode() || dragging || flight || swipe) return
    restTimer = setTimeout(() => {
      if (flight || dragging || swipe || freeMode()) return
      const points = stops()
      if (scrollY < 0 || scrollY > points.at(-1)) return
      const i = closest(points, scrollY)
      if (Math.abs(points[i] - scrollY) > 1) glideTo(i)
    }, 155)
  }
  addEventListener("scroll", settle, { passive: true })
  addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse" && e.clientX >= document.documentElement.clientWidth) {
      abort()
      dragging = true
    }
  })
  addEventListener("pointerup", () => {
    if (dragging) {
      dragging = false
      settle()
    }
  })
  addEventListener("pagehide", abort)
  addEventListener("pageshow", settle)
  media.addEventListener("change", abort)
  document.addEventListener("focusin", (e) => {
    if (freeMode() || !e.target.matches(":focus-visible")) return
    alignFocus(e.target)
    const i = covers.findIndex((c) => c.contains(e.target))
    if (i !== -1 || hero.contains(e.target)) {
      abort()
      moveTo(stops()[i + 1])
    }
  })
  // Wheel, swipe, keyboard and the masthead all share the same landing points.
  const sleeves = [...document.querySelectorAll("#sleeves .release")]
  const closing = document.querySelector("#resolve")
  const creditsEnd = document.querySelector("#credits-end")
  const stops = () => chapters.map((c) => c.y)
  function layoutChapters() {
    const old = chapters[closest(stops(), scrollY)]
    const foot = creditsEnd.offsetHeight + "px"
    if (closing.style.getPropertyValue("--end-height") !== foot)
      closing.style.setProperty("--end-height", foot)
    extent = Math.max(1, document.documentElement.scrollHeight - innerHeight)
    const rows = posterStarts().map((y, i) => ({ y, name: i ? "NEWS 0" + i : "TOP" }))
    const topOf = (el) => Math.round(el.getBoundingClientRect().top + scrollY)
    // On short screens keep the lower credits reachable without skipping content.
    function segment(start, end, name) {
      const span = Math.max(0, end - start)
      const count = Math.max(1, Math.ceil(span / Math.max(120, innerHeight * 0.72)))
      for (let i = 0; i < count; i++) rows.push({ y: Math.round(start + (span * i) / count), name })
    }
    sleeves.forEach((section, i) => {
      const start = topOf(section)
      const visibleEnd = Math.max(
        ...[...section.querySelectorAll(".pressing,.production,.nameplate,figcaption")].map(
          (el) => el.getBoundingClientRect().bottom + scrollY,
        ),
      )
      const last = visibleEnd + 6 > start + innerHeight ? start + section.offsetHeight - innerHeight : start
      const name = "WORKS 0" + (i + 1)
      segment(start, last, name)
      if (last > start + 1) rows.push({ y: last, name: name + " / CREDIT" })
    })
    const menuY = topOf(closing)
    finalStart = Math.min(menuY - innerHeight * 0.42, extent - innerHeight * 0.12)
    if (extent - menuY > Math.max(48, Math.min(74, innerWidth * 0.04))) segment(menuY, extent, "MENU")
    chapters = rows.filter((c) => c.y < extent - 1)
    chapters.push({ y: extent, name: "END" })
    if (old && !freeMode() && !dragging && !flight && Math.abs(old.y - scrollY) < 2) {
      const target = chapters.find((c) => c.name === old.name)
      if (target && target.y !== old.y) moveTo(target.y)
    }
  }
  function alignFocus(target) {
    if (!target.closest("#resolve,#credits-end,#sleeves")) return
    abort()
    const box = target.getBoundingClientRect()
    const top = scrollY + box.top,
      bottom = scrollY + box.bottom
    const start = target.closest(".release")
    const inset = start ? 56 : parseFloat(getComputedStyle(closing).paddingTop) - 20
    const candidates = stops().filter((y) => y + inset <= top && bottom <= y + innerHeight)
    if (candidates.length) moveTo(candidates[closest(candidates, scrollY)])
  }

  const mast = document.querySelector("header.site-header")
  // Reuse the masthead hairline as a page-length transport.
  const rail = document.createElement("span")
  rail.id = "seekbar"
  rail.tabIndex = 0
  rail.setAttribute("role", "slider")
  rail.setAttribute("aria-label", "ページ内を移動")
  rail.setAttribute("aria-valuemin", "0")
  rail.setAttribute("aria-valuemax", "100")
  mast.append(rail)
  let chapters = [],
    extent = 1,
    heldId = null,
    finalStart = Infinity
  function followHeader() {
    if (!seeking) {
      const finale = scrollY >= finalStart
      mast.classList.toggle("compact", scrollY > 24 && !finale)
      mast.classList.toggle("finale", finale)
    }
    const pct = Math.min(100, Math.max(0, (scrollY / extent) * 100))
    rail.style.setProperty("--progress", pct + "%")
    rail.setAttribute("aria-valuenow", Math.round(pct))
    const current =
      chapters[
        closest(
          chapters.map((s) => s.y),
          scrollY,
        )
      ]
    rail.setAttribute("aria-valuetext", current.name + " · " + Math.round(pct) + "%")
  }
  function indexPage() {
    extent = Math.max(1, document.documentElement.scrollHeight - innerHeight)
    layoutChapters()
    rail.replaceChildren(
      ...chapters.map((c) => {
        const dot = document.createElement("i")
        dot.style.left = (c.y / extent) * 100 + "%"
        return dot
      }),
    )
    followHeader()
  }
  function seekFrom(e, finish) {
    const rect = rail.getBoundingClientRect()
    const x = Math.max(0, Math.min(rect.width, e.clientX - rect.left))
    const y = (extent * x) / rect.width
    const nearest =
      chapters[
        closest(
          chapters.map((c) => c.y),
          y,
        )
      ].y
    moveTo(finish && (Math.abs(y - nearest) * rect.width) / extent < 12 ? nearest : y)
    followHeader()
  }
  rail.addEventListener("touchstart", (e) => e.stopPropagation(), { passive: true })
  rail.addEventListener("pointerdown", (e) => {
    if (!e.isPrimary || e.button !== 0 || seeking) return
    e.preventDefault()
    abort()
    swipe = null
    heldId = e.pointerId
    seeking = true
    rail.setPointerCapture(heldId)
    rail.classList.add("held")
    seekFrom(e, false)
  })
  rail.addEventListener("pointermove", (e) => {
    if (e.pointerId === heldId) seekFrom(e, false)
  })
  function releaseSeek(e) {
    if (!seeking || (e.pointerId != null && e.pointerId !== heldId)) return
    if (e.type === "pointerup") seekFrom(e, true)
    heldId = null
    seeking = false
    rail.classList.remove("held")
    followHeader()
    settle()
  }
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"])
    rail.addEventListener(type, releaseSeek)
  addEventListener("blur", releaseSeek)
  rail.addEventListener("keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || seeking) return
    let to
    if (e.key === "Home") to = 0
    else if (e.key === "End") to = extent
    else if (["ArrowRight", "ArrowDown", "PageDown"].includes(e.key))
      to = chapters.find((c) => c.y > scrollY + 1)?.y ?? extent
    else if (["ArrowLeft", "ArrowUp", "PageUp"].includes(e.key))
      to =
        chapters
          .slice()
          .reverse()
          .find((c) => c.y < scrollY - 1)?.y ?? 0
    else return
    e.preventDefault()
    e.stopPropagation()
    abort()
    moveTo(to)
    followHeader()
  })
  addEventListener("scroll", followHeader, { passive: true })
  addEventListener("resize", indexPage)
  addEventListener("pageshow", indexPage)
  const sizing = new ResizeObserver(indexPage)
  for (const el of [document.body, list, ...sleeves, closing, creditsEnd]) sizing.observe(el)
  indexPage()

  nav.id = "mobile-nav"
  const icon = toggle.querySelector("svg"),
    bars = icon.innerHTML
  function expand(on) {
    nav.classList.toggle("open", on)
    mast.classList.toggle("expanded", on)
    toggle.setAttribute("aria-expanded", String(on))
    toggle.querySelector(".sr-only").textContent = on ? "メニューを閉じる" : "メニューを開く"
    icon.innerHTML = on ? '<path d="M5 5l14 14M19 5L5 19"/>' : bars
  }
  toggle.onclick = () => expand(!nav.classList.contains("open"))
  addEventListener("keydown", (event) => {
    if (event.key === "Escape" && mast.classList.contains("expanded")) {
      expand(false)
      toggle.focus({ preventScroll: true })
    }
  })
  mast.addEventListener("click", (event) => {
    const a = event.target.closest("a")
    if (!a || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return
    expand(false)
    if (a.getAttribute("href") === "#map") {
      event.preventDefault()
      glideTo(0)
    }
  })
  for (const name of ["pointerdown", "focusin"])
    document.addEventListener(name, (e) => {
      if (mast.classList.contains("expanded") && !mast.contains(e.target)) expand(false)
    })
  matchMedia("(min-width:768px)").addEventListener("change", () => expand(false))

  setPosition()
}
