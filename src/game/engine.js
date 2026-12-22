// Lõi game "Tên Lửa Bắn Gà": trạng thái, điều khiển và vòng lặp requestAnimationFrame trên <canvas>. Không phụ thuộc React.
// Mỗi hệ sao có 10 đợt: lưới lượn, bay vào theo đường cong, bổ nhào, mưa thiên thạch; đợt 10 là trùm gà.
import { drawSky, drawPlanet, drawCloud, drawHen, drawRocket, drawEgg, drawShot, drawRock, drawBoss, drawItem, drawFood, drawParticle, drawHeart, drawLabel, GIFT } from './draw'

const HENS = [['#FFF6E5', '#FFD9A8'], ['#FFD6E0', '#FFB0C6'], ['#E6DCFF', '#C6B3FF'], ['#D6F6EA', '#A3E6CC'], ['#FFF3B0', '#FFDE66']]
const SPARKS = ['#FFE66D', '#FF9EC4', '#9EE6FF', '#C9B8FF', '#A8E8D0']
const SYSTEMS = [
  { sky: ['#2B2563', '#5B4BA0', '#E99BC2'], planet: ['#FFB3C7', '#FF8FB1'], ring: true },
  { sky: ['#123A5E', '#2E74A0', '#9FE3D9'], planet: ['#B5F0C8', '#7FD9A6'], ring: false },
  { sky: ['#3A1E52', '#8A4FA8', '#FFC9A3'], planet: ['#FFE08A', '#FFC24D'], ring: true },
  { sky: ['#1B2A4A', '#3F5BA8', '#C8B6FF'], planet: ['#9EE6FF', '#6CC8F0'], ring: false }
]
const KIND_TEXT = { grid: 'Đàn gà xếp hàng', curve: 'Gà bay lượn vào', dive: 'Cẩn thận gà bổ nhào!', rocks: 'Mưa thiên thạch!', boss: 'Trùm gà khổng lồ xuất hiện!' }
const WEAPON_NAME = { red: 'Đạn hồng toả', green: 'Đạn xanh mạnh', yellow: 'Tia vàng xuyên' }
const MAX_LVL = 10, FOOD_PER_BOMB = 50
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const rand = (a, b) => a + Math.random() * (b - a)
const pick = list => list[Math.floor(Math.random() * list.length)]
const ease = q => q * q * (3 - 2 * q)

export function createGame(canvas, { sound, reduced, best, onOver, firstWave = 1, firstSys = 1 }) {
  const g = canvas.getContext('2d')
  const MAXP = reduced ? 70 : 150
  let W = 1, H = 1, S = 1, dpr = 1, raf = 0, last = 0, time = 0, phase = 'ready', record = best
  const input = { left: false, right: false, up: false, down: false, space: false, mouse: null, mouseFire: false, touch: null }
  const stars = Array.from({ length: 90 }, () => ({ x: Math.random(), y: Math.random() * 0.8, r: rand(0.6, 1.8), ph: rand(0, 6.3) }))
  const clouds = Array.from({ length: 6 }, (_, i) => ({ x: Math.random(), y: 0.22 + i * 0.13, k: rand(0.7, 1.25), v: rand(0.006, 0.016) * (i % 2 ? 1 : -1) }))
  const st = {}

  function resize() {
    const r = canvas.getBoundingClientRect()
    W = Math.max(1, r.width); H = Math.max(1, r.height)
    dpr = Math.min(globalThis.devicePixelRatio || 1, 2.5)
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr)
    S = clamp(Math.min(W, H * 0.8) / 600, 0.65, 1.35)
    if (st.ship) clampShip()
  }
  const clampShip = () => { const sh = st.ship; sh.x = clamp(sh.x, 22 * S, W - 22 * S); sh.y = clamp(sh.y, H * 0.5, H - 40 * S) }
  const diff = () => 1 + 0.18 * (st.sys - 1) + 0.025 * (st.wave - 1)
  const cellW = () => Math.min(62 * S, (W - 24) / st.cols)
  const henR = () => Math.min(20 * S, cellW() * 0.38)
  const bossR = () => 66 * S
  const fs = () => Math.max(17, 20 * S)
  const addPart = p => { if (st.parts.length < MAXP) st.parts.push(p) }
  const say = (text, x, y, color = '#FFE66D') => { if (st.texts.length < 14) st.texts.push({ text, x, y, life: 0.9, color }) }

  function reset() {
    Object.assign(st, {
      score: 0, lives: 3, sys: firstSys, wave: firstWave - 1, weapon: 'red', lvl: 1, heat: 0, hot: false, food: 0, bombs: 0,
      shots: [], eggs: [], items: [], parts: [], texts: [], hens: [], rocks: [], boss: null, bomb: null, flash: 0, shake: 0,
      banner: 0, title: '', sub: '', gap: 0.5, cool: 0, pewT: 0, overT: 0, kind: 'grid', sway: 0, eggT: 2, diveT: 2, spawn: null, cols: 6, rows: 3
    })
    st.ship = { x: W / 2, y: H - 70 * S, inv: 0, dead: 0, tilt: 0, px: W / 2 }
  }

  // ---- Các kiểu đợt ----
  function formation(kind) {
    st.cols = clamp(Math.floor((W - 32 * S) / (62 * S)), 4, 8)
    st.rows = Math.min(5, 3 + (st.wave >= 5 ? 1 : 0) + (st.sys > 1 ? 1 : 0))
    const hp = 1 + 0.7 * (st.sys - 1) + (st.wave >= 5 ? 0.5 : 0)
    st.hens = []
    for (let r = 0; r < st.rows; r++) for (let c = 0; c < st.cols; c++) {
      const h = { r, c, hp, color: HENS[r % HENS.length], ph: rand(0, 6.3), mode: 'enter', t: 0, x: 0, y: -80 }
      if (kind === 'curve') {
        const side = r % 2 ? 1 : -1
        h.p0 = { x: side < 0 ? -40 * S : W + 40 * S, y: H * 0.3 }
        h.p1 = { x: W / 2 - side * W * 0.25, y: H * 0.75 }
        h.delay = (r * st.cols + c) * 0.07
      } else { h.p0 = { x: null, y: -40 * S - (st.rows - r) * 30 * S }; h.delay = r * 0.12 + c * 0.03 }
      st.hens.push(h)
    }
  }

  function startWave() {
    st.wave++
    if (st.wave > 10) { st.wave = 1; st.sys++; say('Hệ sao mới!', W / 2, H * 0.6, '#9EE6FF') }
    const w = st.wave
    st.kind = w === 10 ? 'boss' : ['grid', 'curve', 'dive', 'rocks'][(w - 1) % 4]
    if (w === 9) st.kind = 'dive'
    st.banner = 2.2
    st.title = `Đợt ${w}/10 · Hệ sao ${st.sys}`
    st.sub = KIND_TEXT[st.kind]
    st.sway = 0; st.eggT = 2.2; st.diveT = 2.5
    if (st.kind === 'rocks') st.spawn = { left: Math.round(14 + 4 * st.sys), t: 1.4 }
    else if (st.kind === 'boss') {
      const hp = 110 * (1 + 0.7 * (st.sys - 1))
      st.boss = { x: W / 2, y: -140 * S, tx: W / 2, ty: H * 0.25, hp, max: hp, eggT: 2.5, hit: 0, leave: 0, rot: 0, aimT: 4 }
      sound.boss()
    } else formation(st.kind)
  }

  const waveDone = () => st.kind === 'boss' ? !st.boss : st.kind === 'rocks' ? st.spawn.left === 0 && !st.rocks.length : !st.hens.length

  function slot(h) {
    const cw = cellW(), ch = 52 * S, fw = cw * st.cols
    const room = Math.max(10 * S, (W - fw) / 2 - 12)
    const y0 = Math.max(125, 115 * S) + henR()
    return {
      x: (W - fw) / 2 + Math.sin(st.sway) * room + cw / 2 + h.c * cw + Math.sin(time * 2 + h.ph) * 3 * S,
      y: y0 + h.r * ch + Math.sin(time * 3 + h.c) * 4 * S
    }
  }

  function updateHens(dt, playing) {
    st.sway += dt * (0.6 + 0.12 * diff())
    for (const h of st.hens) {
      if (h.mode === 'enter') {
        const s = slot(h), p0x = h.p0.x ?? s.x
        if (h.delay > 0) { h.delay -= dt; h.x = p0x; h.y = h.p0.y; continue }
        h.t = Math.min(1, h.t + dt / 1.5)
        const q = ease(h.t), u = 1 - q
        if (h.p1) { h.x = u * u * p0x + 2 * u * q * h.p1.x + q * q * s.x; h.y = u * u * h.p0.y + 2 * u * q * h.p1.y + q * q * s.y }
        else { h.x = p0x + (s.x - p0x) * q; h.y = h.p0.y + (s.y - h.p0.y) * q }
        if (h.t >= 1) h.mode = 'form'
      } else if (h.mode === 'form') { const s = slot(h); h.x = s.x; h.y = s.y }
      else if (playing) {
        h.x += h.vx * dt; h.y += h.vy * dt
        if (h.y > H + 30 * S) Object.assign(h, { mode: 'enter', t: 0, delay: 0.3, p0: { x: null, y: -40 * S }, p1: null })
      }
    }
  }

  // ---- Bắn trúng, rơi đồ, mất mạng ----
  function burst(x, y, color, n = 8) {
    for (let i = 0; i < (reduced ? n / 2 : n); i++) {
      const a = rand(0, 6.3), v = rand(60, 180) * S
      addPart({ kind: 'star', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, gr: 120 * S, life: 0.7, max: 0.7, size: rand(4, 8) * S, rot: rand(0, 6), vr: rand(-6, 6), color: SPARKS[i % SPARKS.length] })
    }
    if (color) for (let i = 0; i < (reduced ? 2 : 5); i++) {
      addPart({ kind: 'feather', x: x + rand(-10, 10) * S, y, vx: rand(-50, 50) * S, vy: rand(-80, -20) * S, gr: 90 * S, drag: true, life: 1.3, max: 1.3, size: rand(4, 7) * S, rot: rand(-1, 1), vr: rand(-2, 2), color: i % 2 ? color[0] : color[1], ph: rand(0, 6) })
    }
  }

  function drop(type, x, y, color) {
    if (st.items.length >= 60) return
    st.items.push({ type, color, x, y, vx: rand(-40, 40) * S, vy: rand(-110, -30) * S, rot: rand(-0.3, 0.3), vr: rand(-1.5, 1.5) })
  }
  function dropRandom(x, y) {
    const r = Math.random()
    if (r < 0.004) drop('life', x, y)
    else if (r < 0.04) drop('gift', x, y, pick(['red', 'green', 'yellow']))
    else if (r < 0.075) drop('energy', x, y)
    else if (r < 0.1) drop('coin', x, y)
    else if (r < 0.55) drop('food', x, y)
  }

  function popHen(h) {
    h.dead = true
    burst(h.x, h.y, h.color)
    st.score += 10
    say('+10', h.x, h.y)
    sound.pop()
    dropRandom(h.x, h.y)
  }
  function hitHen(h, dmg) { h.hp -= dmg; if (h.hp <= 0 && !h.dead) popHen(h) }

  function hitRock(rk, dmg, split = true) {
    rk.hp -= dmg
    if (rk.hp > 0 || rk.dead) return
    rk.dead = true
    burst(rk.x, rk.y, null, 4)
    st.score += 5 * rk.size
    sound.pop()
    if (split && rk.size > 1) for (const side of [-1, 1]) st.rocks.push(makeRock(rk.x, rk.y, rk.size - 1, side * rand(60, 140) * S, rk.vy * 0.9))
    else if (Math.random() < 0.08) drop(Math.random() < 0.5 ? 'coin' : 'food', rk.x, rk.y)
  }
  function makeRock(x, y, size, vx, vy) {
    return { x, y, size, vx, vy, r: [9, 16, 26][size - 1] * S, hp: [0.6, 1.5, 3 + 0.5 * st.sys][size - 1], rot: rand(0, 6), vr: rand(-2, 2), shape: Array.from({ length: 9 }, () => rand(0.8, 1.05)) }
  }

  function hitBoss(dmg) {
    const b = st.boss
    if (!b || b.leave) return
    b.hp -= dmg; b.hit = 0.08
    if (Math.random() < 0.15) burst(b.x + rand(-1, 1) * bossR() * 0.5, b.y + bossR() * 0.4, null, 2)
    if (b.hp <= 0) {
      b.leave = 0.001
      st.score += 500
      say('+500', b.x, b.y, '#FFFFFF')
      burst(b.x, b.y, ['#FFE3EE', '#FFB0C6'], 16)
      sound.level()
      for (let i = 0; i < 20; i++) drop('food', b.x + rand(-40, 40) * S, b.y + rand(-20, 20) * S)
      drop('gift', b.x - 20 * S, b.y, pick(['red', 'green', 'yellow']))
      drop('energy', b.x + 20 * S, b.y)
      drop('coin', b.x, b.y)
      if (Math.random() < 0.5) drop('life', b.x, b.y)
    }
  }

  function loseLife() {
    const sh = st.ship
    if (sh.inv > 0 || sh.dead > 0 || phase !== 'play') return
    st.lives--
    sh.dead = 1.6
    burst(sh.x, sh.y, null, 14)
    st.lvl = Math.max(1, st.lvl - 1)
    st.heat = 0; st.hot = false
    st.shake = reduced ? 0 : 0.4
    sound.ouch()
    if (st.lives <= 0) st.overT = 1.4
  }

  // Chữ báo khi nhặt đồ: xếp chồng lên nhau để không đè chữ.
  const shipSay = (text, color) => say(text, st.ship.x, st.ship.y - 40 * S - st.texts.filter(t => t.life > 0.55 && Math.abs(t.x - st.ship.x) < 60 * S).length * 20 * S, color)

  function collect(it) {
    if (it.type === 'food') {
      st.food++; st.score += 5
      if (st.food >= FOOD_PER_BOMB) { st.food -= FOOD_PER_BOMB; st.bombs++; shipSay('Có bom sao!', '#9EE6FF'); sound.power() } else sound.pick()
      return
    }
    if (it.type === 'gift') {
      if (it.color === st.weapon) { st.lvl = Math.min(MAX_LVL, st.lvl + 1); shipSay('Cấp ' + st.lvl) }
      else { st.weapon = it.color; shipSay(WEAPON_NAME[it.color], GIFT[it.color]) }
    } else if (it.type === 'energy') { st.lvl = Math.min(MAX_LVL, st.lvl + 1); shipSay('Cấp ' + st.lvl, '#9EE6FF') }
    else if (it.type === 'coin') { st.score += 50; shipSay('+50') }
    else if (it.type === 'life') { st.lives = Math.min(5, st.lives + 1); shipSay('+1 mạng', '#FF9EC4') }
    sound.power()
  }

  function fire() {
    const L = st.lvl, sh = st.ship, y = sh.y - 30 * S
    let heat, cool
    if (st.weapon === 'red') {
      const n = Math.min(L, 7), dmg = 1 + Math.max(0, L - 7) * 0.4, spread = n > 4 ? 0.1 : 0.12
      for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * spread; st.shots.push({ kind: 'red', x: sh.x + (i - (n - 1) / 2) * 3 * S, y, vx: Math.sin(a) * 620 * S, vy: -Math.cos(a) * 620 * S, dmg, r: 4 * S }) }
      heat = 0.09; cool = 0.2
    } else if (st.weapon === 'green') {
      const n = L >= 7 ? 3 : L >= 4 ? 2 : 1, dmg = 2.6 + L * 0.55
      for (let i = 0; i < n; i++) st.shots.push({ kind: 'green', x: sh.x + (i - (n - 1) / 2) * 14 * S, y, vx: 0, vy: -520 * S, dmg, r: 8 * S })
      heat = 0.16; cool = 0.36 - L * 0.012
    } else {
      const n = L >= 8 ? 3 : L >= 5 ? 2 : 1, dmg = 0.9 + L * 0.22
      for (let i = 0; i < n; i++) st.shots.push({ kind: 'yellow', x: sh.x + (i - (n - 1) / 2) * 10 * S, y, vx: 0, vy: -900 * S, dmg, r: 4 * S, pierce: new Set() })
      heat = 0.07; cool = 0.15
    }
    st.cool = cool
    st.heat += heat
    if (st.heat >= 1) { st.heat = 1; st.hot = true; sound.overheat() }
    if (st.pewT <= 0) { sound.pew(); st.pewT = 0.12 }
  }

  function useBomb() {
    const sh = st.ship
    if (phase !== 'play' || st.bombs <= 0 || st.bomb || sh.dead > 0) return
    st.bombs--
    st.bomb = { x: sh.x, y: sh.y, x0: sh.x, y0: sh.y, t: 0, boom: false }
    sound.bomb()
  }
  function boom() {
    st.bomb.boom = true
    st.flash = reduced ? 0 : 0.5
    for (const h of st.hens) if (!h.dead) popHen(h)
    for (const rk of st.rocks) hitRock(rk, 99, false)
    st.eggs = []
    if (st.boss) hitBoss(st.boss.max * 0.3)
  }

  // ---- Vòng lặp ----
  function update(dt) {
    time += dt
    for (const c of clouds) { c.x += c.v * dt; if (c.x > 1.2) c.x = -0.2; if (c.x < -0.2) c.x = 1.2 }
    updateHens(dt, phase === 'play')
    if (phase === 'play') play(dt)
    for (const p of st.parts) {
      p.life -= dt; p.vy += p.gr * dt
      if (p.drag) { p.vx *= 1 - dt * 2; p.vy = Math.min(p.vy, 45 * S); p.x += Math.sin(time * 5 + p.ph) * 30 * S * dt }
      p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt
    }
    st.parts = st.parts.filter(p => p.life > 0)
    for (const t of st.texts) { t.life -= dt; t.y -= 40 * S * dt }
    st.texts = st.texts.filter(t => t.life > 0)
  }

  function play(dt) {
    const sh = st.ship, sp = 460 * S, D = diff()
    st.banner = Math.max(0, st.banner - dt)
    st.shake = Math.max(0, st.shake - dt)
    st.flash = Math.max(0, st.flash - dt)
    st.pewT -= dt

    if (st.overT > 0) { st.overT -= dt; if (st.overT <= 0) return gameOver() }
    if (sh.dead > 0) {
      sh.dead -= dt
      if (sh.dead <= 0 && st.lives > 0) Object.assign(sh, { x: W / 2, y: H - 70 * S, inv: 3, dead: 0 })
    } else {
      // Di chuyển: phím trong nửa dưới màn hình; chuột thì bay theo con trỏ; ngón tay kéo đến đâu tên lửa trượt theo đến đó.
      const dx = (input.right ? 1 : 0) - (input.left ? 1 : 0), dy = (input.down ? 1 : 0) - (input.up ? 1 : 0)
      if (dx || dy) { input.mouse = null; sh.x += dx * sp * dt; sh.y += dy * sp * dt }
      else if (input.mouse) {
        const ex = input.mouse.x - sh.x, ey = input.mouse.y - sh.y, d = Math.hypot(ex, ey), m = Math.min(d, 1100 * S * dt)
        if (d > 0.5) { sh.x += ex / d * m; sh.y += ey / d * m }
      }
      clampShip()
      sh.inv = Math.max(0, sh.inv - dt)
      // Bắn: giữ Space, giữ chuột trái hoặc chạm giữ màn hình. Bắn lâu thì nóng, quá nóng phải chờ nguội.
      st.cool -= dt
      if ((input.space || input.mouseFire || input.touch) && !st.hot && st.cool <= 0) fire()
    }
    sh.tilt += (clamp((sh.x - sh.px) / (sp * dt || 1), -1, 1) * 0.25 - sh.tilt) * Math.min(1, dt * 10)
    sh.px = sh.x
    st.heat = Math.max(0, st.heat - dt * (st.hot ? 0.45 : 0.28))
    if (st.hot && st.heat <= 0.25) st.hot = false

    for (const s of st.shots) { s.x += s.vx * dt; s.y += s.vy * dt }

    // Đạn trúng gà, thiên thạch, trùm.
    const hr = henR()
    for (const s of st.shots) {
      for (const h of st.hens) {
        if (h.dead || h.y < -20 || (s.x - h.x) ** 2 + (s.y - h.y) ** 2 > (hr + s.r) ** 2) continue
        if (s.pierce) { if (s.pierce.has(h)) continue; s.pierce.add(h) } else s.dead = true
        hitHen(h, s.dmg)
        if (s.dead) break
      }
      if (s.dead) continue
      for (const rk of st.rocks) {
        if (rk.dead || (s.x - rk.x) ** 2 + (s.y - rk.y) ** 2 > (rk.r + s.r) ** 2) continue
        if (s.pierce) { if (s.pierce.has(rk)) continue; s.pierce.add(rk) } else s.dead = true
        hitRock(rk, s.dmg)
        if (s.dead) break
      }
      if (s.dead || !st.boss) continue
      const b = st.boss
      if (!b.leave && (s.x - b.x) ** 2 + (s.y - b.y) ** 2 < (bossR() * 0.95) ** 2) {
        if (s.pierce) { if (!s.pierce.has(b)) { s.pierce.add(b); hitBoss(s.dmg) } } else { s.dead = true; hitBoss(s.dmg) }
      }
    }
    st.shots = st.shots.filter(s => !s.dead && s.y > -30 && s.x > -30 && s.x < W + 30)
    st.hens = st.hens.filter(h => !h.dead)
    st.rocks = st.rocks.filter(r => !r.dead)

    // Gà thả trứng, gà bổ nhào.
    const formed = st.hens.filter(h => h.mode === 'form')
    st.eggT -= dt
    if (st.eggT <= 0 && formed.length && st.banner < 1.2) {
      const h = pick(formed)
      st.eggs.push({ x: h.x, y: h.y + hr, vx: 0, vy: (150 + 20 * st.sys) * S, rot: rand(-0.3, 0.3), vr: rand(-2, 2) })
      st.eggT = rand(0.5, 1.4) / D
    }
    if (st.kind === 'dive') {
      st.diveT -= dt
      if (st.diveT <= 0 && formed.length) {
        const h = pick(formed)
        Object.assign(h, { mode: 'dive', vx: (sh.x - h.x) * 0.55, vy: 250 * S * D })
        st.diveT = rand(0.8, 1.8) / D
      }
    }

    // Thiên thạch lăn chéo qua màn hình.
    if (st.kind === 'rocks' && st.spawn.left > 0) {
      st.spawn.t -= dt
      if (st.spawn.t <= 0) {
        const side = Math.random() < 0.5 ? -1 : 1
        st.rocks.push(makeRock(side < 0 ? -30 * S : W + 30 * S, rand(-0.05, 0.3) * H, 3, -side * rand(90, 170) * S * D, rand(70, 140) * S * D))
        st.spawn.left--
        st.spawn.t = rand(0.35, 0.8) / D
      }
    }
    for (const rk of st.rocks) {
      rk.x += rk.vx * dt; rk.y += rk.vy * dt; rk.rot += rk.vr * dt
      if (rk.x < -80 * S || rk.x > W + 80 * S || rk.y > H + 60 * S) rk.dead = true
    }

    // Trùm: bay tới điểm ngẫu nhiên ở nửa trên, rải trứng thành chùm, thỉnh thoảng nhắm vào tên lửa.
    const b = st.boss
    if (b) {
      b.hit = Math.max(0, b.hit - dt)
      if (b.leave) {
        b.leave += dt; b.y -= 280 * S * dt; b.rot += 3 * dt
        if (Math.random() < 0.3) burst(b.x, b.y, null, 2)
        if (b.y < -220 * S) st.boss = null
      } else {
        const ex = b.tx - b.x, ey = b.ty - b.y, d = Math.hypot(ex, ey), m = Math.min(d, (b.y < 0 ? 220 : 120 + 30 * st.sys) * S * dt)
        if (d > 1) { b.x += ex / d * m; b.y += ey / d * m }
        if (d < 8 * S) { b.tx = rand(bossR(), W - bossR()); b.ty = rand(Math.max(150, H * 0.18), H * 0.4) }
        b.eggT -= dt
        if (b.eggT <= 0 && b.y > 0) {
          const n = 3 + Math.min(4, st.sys), v = (170 + 15 * st.sys) * S
          for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * 0.22; st.eggs.push({ x: b.x, y: b.y + bossR() * 0.8, vx: Math.sin(a) * v, vy: Math.cos(a) * v, rot: 0, vr: rand(-2, 2) }) }
          b.eggT = rand(1, 1.7) / D
        }
        b.aimT -= dt
        if (b.aimT <= 0 && b.y > 0) {
          const ex2 = sh.x - b.x, ey2 = sh.y - b.y, d2 = Math.hypot(ex2, ey2) || 1, v = 230 * S
          st.eggs.push({ x: b.x, y: b.y + bossR() * 0.8, vx: ex2 / d2 * v, vy: ey2 / d2 * v, rot: 0, vr: 3 })
          b.aimT = rand(1.2, 2.2) / D
        }
      }
    }

    // Va chạm với tên lửa.
    if (sh.dead <= 0 && sh.inv <= 0) {
      const near = (x, y, r) => Math.abs(x - sh.x) < r + 12 * S && Math.abs(y - sh.y) < r + 22 * S
      for (const e of st.eggs) if (!e.dead && near(e.x, e.y, 4 * S)) { e.dead = true; loseLife(); break }
      for (const h of st.hens) if (h.mode === 'dive' && near(h.x, h.y, hr * 0.7)) { popHen(h); loseLife(); break }
      for (const rk of st.rocks) if (near(rk.x, rk.y, rk.r * 0.7)) { hitRock(rk, 99); loseLife(); break }
      if (b && !b.leave && Math.hypot(b.x - sh.x, b.y - sh.y) < bossR() * 0.8 + 14 * S) loseLife()
    }
    for (const e of st.eggs) {
      e.x += e.vx * dt; e.y += e.vy * dt; e.rot += e.vr * dt
      if (e.y > H - 10 * S) { e.dead = true; if (st.parts.length < MAXP - 20) burst(e.x, H - 12 * S, null, 2) }
    }
    st.eggs = st.eggs.filter(e => !e.dead && e.x > -20 && e.x < W + 20)
    st.hens = st.hens.filter(h => !h.dead)

    // Vật phẩm rơi: chạm tên lửa thì nhặt, rơi khỏi đáy thì mất.
    for (const it of st.items) {
      it.vy = Math.min(it.vy + 300 * S * dt, 140 * S); it.vx *= 1 - dt
      it.x += it.vx * dt; it.y += it.vy * dt; it.rot += it.vr * dt
      if (sh.dead <= 0 && Math.hypot(it.x - sh.x, it.y - sh.y) < 28 * S) { it.dead = true; collect(it) }
      else if (it.y > H + 20) it.dead = true
    }
    st.items = st.items.filter(it => !it.dead)

    if (st.bomb) {
      const bm = st.bomb
      bm.t += dt
      const q = ease(Math.min(1, bm.t / 0.6))
      bm.x = bm.x0 + (W / 2 - bm.x0) * q; bm.y = bm.y0 + (H * 0.35 - bm.y0) * q
      if (bm.t >= 0.6 && !bm.boom) boom()
      if (bm.t > 1.5) st.bomb = null
    }

    // Hết đợt: cộng thưởng, nghỉ chút rồi sang đợt kế.
    if (st.gap > 0) { st.gap -= dt; if (st.gap <= 0) startWave() }
    else if (waveDone()) { if (st.wave) { st.score += 50; say('Hết đợt! +50', W / 2, H * 0.45) } st.gap = 1.3 }
  }

  function gameOver() {
    phase = 'over'
    if (st.score > record) record = st.score
    onOver({ score: st.score, best: record, wave: st.wave, sys: st.sys })
  }

  function draw() {
    const sys = SYSTEMS[(st.sys - 1) % SYSTEMS.length], F = fs()
    g.setTransform(dpr, 0, 0, dpr, 0, 0)
    drawSky(g, W, H, sys.sky, stars, time, !reduced)
    drawPlanet(g, W * 0.86, H * 0.58, 46 * S, sys.planet, sys.ring)
    for (const c of clouds) drawCloud(g, c.x * W, c.y * H, c.k * S, 0.14 + c.y * 0.18)
    const shake = st.shake > 0 ? st.shake / 0.4 * 6 * S : 0
    if (shake) g.translate(rand(-shake, shake), rand(-shake, shake))
    for (const rk of st.rocks) drawRock(g, rk.x, rk.y, rk.r, rk.rot, rk.shape)
    const hr = henR()
    for (const h of st.hens) drawHen(g, h.x, h.y, hr, h.color, time, h.ph, reduced)
    if (st.boss) drawBoss(g, st.boss.x, st.boss.y, bossR(), time, st.boss.rot, st.boss.hit, reduced)
    for (const e of st.eggs) drawEgg(g, e.x, e.y, S, e.rot)
    for (const it of st.items) drawItem(g, it, S)
    for (const s of st.shots) drawShot(g, s, S)
    const sh = st.ship
    if (phase === 'ready') drawRocket(g, W / 2, H - 70 * S + Math.sin(time * 2) * (reduced ? 0 : 4 * S), S, time, 1, 0, reduced)
    else if (phase === 'play' && sh.dead <= 0) {
      const alpha = sh.inv > 0 ? (reduced ? 0.5 : (Math.floor(time * 12) % 2 ? 0.3 : 1)) : 1
      drawRocket(g, sh.x, sh.y, S, time, alpha, sh.tilt, reduced)
    }
    if (st.bomb) {
      const bm = st.bomb
      if (!bm.boom) drawRocket(g, bm.x, bm.y, S * 0.6, time, 1, 0, reduced)
      else {
        const k = (bm.t - 0.6) / 0.9, R = k * Math.max(W, H) * 0.8
        g.save(); g.globalAlpha = Math.max(0, 1 - k); g.strokeStyle = '#FFE66D'; g.lineWidth = 10 * S; g.beginPath(); g.arc(W / 2, H * 0.35, R, 0, Math.PI * 2); g.stroke(); g.restore()
      }
    }
    for (const p of st.parts) drawParticle(g, p)
    for (const t of st.texts) { g.globalAlpha = Math.min(1, t.life * 2); drawLabel(g, t.text, t.x, t.y, F * 0.85, 'center', t.color) }
    g.globalAlpha = 1
    g.setTransform(dpr, 0, 0, dpr, 0, 0)
    if (st.flash > 0) { g.fillStyle = `rgba(255, 250, 220, ${st.flash * 0.8})`; g.fillRect(0, 0, W, H) }
    if (phase !== 'ready') hud(F)
  }

  function hud(F) {
    const pad = 14
    for (let i = 0; i < Math.max(3, st.lives); i++) drawHeart(g, pad + 10 + i * F * 1.4, 26, F * 0.5, i < st.lives)
    drawLabel(g, 'Điểm ' + st.score, pad, 26 + F * 1.25, F)
    // Dòng 3: loại đạn và cấp, đùi gà, bom.
    const y3 = 26 + F * 2.45, f3 = F * 0.85
    let x = pad
    g.beginPath(); g.arc(x + 7, y3, 7, 0, Math.PI * 2); g.fillStyle = GIFT[st.weapon]; g.fill(); g.strokeStyle = '#FFFFFF'; g.lineWidth = 2; g.stroke()
    x += 20
    let txt = 'Cấp ' + st.lvl
    drawLabel(g, txt, x, y3, f3); x += g.measureText(txt).width + 18
    drawFood(g, x + 4, y3, 0.85)
    txt = st.food + '/' + FOOD_PER_BOMB
    drawLabel(g, txt, x + 14, y3, f3); x += 14 + g.measureText(txt).width + 18
    drawRocket(g, x + 6, y3, 0.38, time, 1, 0.5, true)
    drawLabel(g, '×' + st.bombs, x + 16, y3, f3)
    // Thanh nhiệt.
    const y4 = y3 + F * 1.05, bw = 120
    g.fillStyle = 'rgba(255, 255, 255, 0.25)'; g.beginPath(); g.roundRect ? g.roundRect(pad, y4 - 5, bw, 10, 5) : g.rect(pad, y4 - 5, bw, 10); g.fill()
    g.fillStyle = st.hot ? '#FF6B6B' : st.heat > 0.7 ? '#FFA94D' : '#7EE3C4'
    g.beginPath(); g.roundRect ? g.roundRect(pad, y4 - 5, Math.max(10, bw * st.heat), 10, 5) : g.rect(pad, y4 - 5, bw * st.heat, 10); g.fill()
    if (st.hot && (reduced || Math.floor(time * 4) % 2)) drawLabel(g, 'Nóng quá!', pad + bw + 8, y4, f3 * 0.9, 'left', '#FFB3B3')
    // Đợt và hệ sao.
    const wide = W >= 700, label = `Đợt ${Math.max(1, st.wave)}/10 · Hệ sao ${st.sys}`
    if (wide) drawLabel(g, label, W / 2, 26, F, 'center')
    else drawLabel(g, label, W - pad, 88, f3, 'right')
    // Máu trùm.
    const b = st.boss
    if (b && !b.leave && b.y > -60 * S) {
      const w = Math.min(W * 0.6, 420), y = wide ? 58 : 116, x0 = (W - w) / 2
      g.fillStyle = 'rgba(59, 47, 115, 0.7)'; g.fillRect(x0 - 2, y - 7, w + 4, 14)
      g.fillStyle = '#FF7AA2'; g.fillRect(x0, y - 5, w * Math.max(0, b.hp / b.max), 10)
      drawLabel(g, 'Trùm gà', W / 2, y + 18, f3 * 0.9, 'center')
    }
    if (st.banner > 0) {
      g.globalAlpha = Math.min(1, st.banner * 2)
      drawLabel(g, st.title, W / 2, H * 0.44, Math.max(26, 38 * S), 'center', '#FFE66D')
      drawLabel(g, st.sub, W / 2, H * 0.44 + Math.max(34, 46 * S), Math.max(18, 24 * S), 'center')
      g.globalAlpha = 1
    }
  }

  function frame(now) {
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0
    last = now
    update(dt)
    draw()
    raf = requestAnimationFrame(frame)
  }

  // ---- Điều khiển ----
  const KEY = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', Space: 'space' }
  const onKey = down => e => {
    const k = KEY[e.code]
    if (k) { input[k] = down; if (phase === 'play') e.preventDefault() }
    else if (down && e.code === 'KeyB' && !e.repeat) useBomb()
  }
  const keyDown = onKey(true), keyUp = onKey(false)
  const at = e => { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top } }
  const pDown = e => {
    const p = at(e)
    if (e.pointerType === 'mouse') {
      if (e.button === 2) { useBomb(); return }
      if (e.button !== 0) return
      input.mouseFire = true; input.mouse = p
    } else input.touch = { id: e.pointerId, ...p }
    canvas.setPointerCapture?.(e.pointerId)
  }
  const pMove = e => {
    const p = at(e)
    if (e.pointerType === 'mouse') { if (phase === 'play') input.mouse = p }
    else if (input.touch?.id === e.pointerId && phase === 'play' && st.ship.dead <= 0) {
      st.ship.x += (p.x - input.touch.x) * 1.4; st.ship.y += (p.y - input.touch.y) * 1.4
      input.touch.x = p.x; input.touch.y = p.y
      clampShip()
    }
  }
  const pUp = e => { if (e.pointerType === 'mouse') { if (e.button === 0) input.mouseFire = false } else if (input.touch?.id === e.pointerId) input.touch = null }
  const noMenu = e => e.preventDefault()
  const blur = () => Object.assign(input, { left: false, right: false, up: false, down: false, space: false, mouseFire: false, touch: null })
  const ro = new ResizeObserver(resize)

  resize()
  reset()
  formation('grid')
  ro.observe(canvas)
  addEventListener('keydown', keyDown)
  addEventListener('keyup', keyUp)
  addEventListener('blur', blur)
  canvas.addEventListener('pointerdown', pDown)
  canvas.addEventListener('pointermove', pMove)
  canvas.addEventListener('pointerup', pUp)
  canvas.addEventListener('pointercancel', pUp)
  canvas.addEventListener('contextmenu', noMenu)
  raf = requestAnimationFrame(frame)

  return {
    start() { blur(); reset(); phase = 'play'; last = 0 },
    bomb: useBomb,
    destroy() {
      cancelAnimationFrame(raf)
      ro.disconnect()
      removeEventListener('keydown', keyDown)
      removeEventListener('keyup', keyUp)
      removeEventListener('blur', blur)
      canvas.removeEventListener('pointerdown', pDown)
      canvas.removeEventListener('pointermove', pMove)
      canvas.removeEventListener('pointerup', pUp)
      canvas.removeEventListener('pointercancel', pUp)
      canvas.removeEventListener('contextmenu', noMenu)
    },
    // Chỉ để kiểm thử tự động (RocketGame chỉ lộ ra khi URL có ?wave hoặc ?sys): đọc và chỉnh nhanh trạng thái.
    debug(patch) { const { inv, ...rest } = patch; Object.assign(st, rest); if (inv) st.ship.inv = inv },
    peek: () => ({ phase, sx: Math.round(st.ship.x), sy: Math.round(st.ship.y), bx: st.boss && Math.round(st.boss.x), items: st.items.length, score: st.score, lives: st.lives, wave: st.wave, sys: st.sys, kind: st.kind, boss: st.boss && Math.round(st.boss.hp), weapon: st.weapon, lvl: st.lvl, food: st.food, bombs: st.bombs, heat: +st.heat.toFixed(2), parts: st.parts.length })
  }
}
