// Hình vẽ của game "Tên lửa bắn gà": tất cả vẽ tay bằng canvas, không dùng ảnh hay font tải từ mạng.
// Toạ độ tính theo điểm ảnh CSS; s là hệ số co giãn theo cỡ màn hình.

const TAU = Math.PI * 2

function circle(g, x, y, r, fill) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = fill; g.fill() }
function oval(g, x, y, rx, ry, rot, fill) { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, TAU); g.fillStyle = fill; g.fill() }

export function starPath(g, r) {
  g.beginPath()
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r
    g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr)
  }
  g.closePath()
}

export function heartPath(g, s) {
  g.beginPath()
  g.moveTo(0, s * 0.8)
  g.bezierCurveTo(-s * 1.25, 0, -s * 0.65, -s * 0.95, 0, -s * 0.35)
  g.bezierCurveTo(s * 0.65, -s * 0.95, s * 1.25, 0, 0, s * 0.8)
  g.closePath()
}

// Trời đêm pastel theo từng hệ sao: [trên, giữa, chân trời]; sao lấp lánh.
export function drawSky(g, W, H, colors, stars, t, twinkle) {
  const sky = g.createLinearGradient(0, 0, 0, H)
  sky.addColorStop(0, colors[0])
  sky.addColorStop(0.55, colors[1])
  sky.addColorStop(1, colors[2])
  g.fillStyle = sky
  g.fillRect(0, 0, W, H)
  for (const s of stars) {
    const a = twinkle ? 0.45 + 0.45 * Math.sin(t * 2.2 + s.ph) : 0.7
    g.globalAlpha = Math.max(0.1, a)
    if (s.r > 1.5) { g.save(); g.translate(s.x * W, s.y * H); starPath(g, s.r * 2.2); g.fillStyle = '#FFF6C9'; g.fill(); g.restore() }
    else circle(g, s.x * W, s.y * H, s.r, '#FFFFFF')
  }
  g.globalAlpha = 1
}

// Hành tinh của hệ sao: hình tròn hai tông, có thể có vành.
export function drawPlanet(g, x, y, r, [a, b], ring) {
  g.save()
  g.globalAlpha = 0.85
  if (ring) { g.beginPath(); g.ellipse(x, y, r * 1.7, r * 0.42, -0.35, Math.PI, Math.PI * 2); g.strokeStyle = 'rgba(255, 255, 255, 0.55)'; g.lineWidth = r * 0.14; g.stroke() }
  circle(g, x, y, r, a)
  g.save(); g.beginPath(); g.arc(x, y, r, 0, TAU); g.clip(); circle(g, x + r * 0.45, y + r * 0.35, r * 0.95, b); g.restore()
  circle(g, x - r * 0.35, y - r * 0.3, r * 0.16, 'rgba(255, 255, 255, 0.45)')
  circle(g, x + r * 0.2, y + r * 0.1, r * 0.1, 'rgba(255, 255, 255, 0.3)')
  if (ring) { g.beginPath(); g.ellipse(x, y, r * 1.7, r * 0.42, -0.35, 0, Math.PI); g.strokeStyle = 'rgba(255, 255, 255, 0.7)'; g.lineWidth = r * 0.14; g.stroke() }
  g.restore()
}

// Mây tròn mềm, ghép từ vài hình tròn.
export function drawCloud(g, x, y, k, alpha) {
  g.save()
  g.globalAlpha = alpha
  g.translate(x, y)
  g.fillStyle = '#FFF2FA'
  g.beginPath()
  for (const [cx, cy, r] of [[-38, 6, 20], [-14, -8, 26], [16, -4, 22], [38, 8, 16], [0, 10, 22]]) { g.moveTo(cx * k + r * k, cy * k); g.arc(cx * k, cy * k, r * k, 0, TAU) }
  g.fill()
  g.restore()
}

// Chú gà tròn: thân tròn, mào ba chấm, mắt to long lanh, má hồng, mỏ cam, cánh vẫy.
export function drawHen(g, x, y, r, [body, wing], t, ph, calm) {
  const flap = Math.sin(t * (calm ? 4 : 10) + ph)
  g.save()
  g.translate(x, y)
  g.rotate(Math.sin(t * 2 + ph) * 0.08)
  for (const side of [-1, 1]) {
    g.save()
    g.translate(side * r * 0.82, r * 0.05)
    g.rotate(side * (0.35 + flap * 0.35))
    oval(g, side * r * 0.18, 0, r * 0.5, r * 0.3, 0, wing)
    g.restore()
  }
  for (const i of [-1, 0, 1]) circle(g, i * r * 0.27, -r * 0.93 + Math.abs(i) * r * 0.1, r * 0.21, '#FF7A9A')
  g.lineWidth = Math.max(1.5, r * 0.09)
  g.lineCap = 'round'
  for (const side of [-1, 1]) { g.beginPath(); g.moveTo(side * r * 0.3, r * 0.88); g.lineTo(side * r * 0.36, r * 1.12); g.strokeStyle = '#FFA94D'; g.stroke() }
  circle(g, 0, 0, r, body)
  g.strokeStyle = 'rgba(80, 55, 120, 0.28)'
  g.lineWidth = Math.max(1, r * 0.07)
  g.stroke()
  oval(g, 0, r * 0.4, r * 0.55, r * 0.4, 0, 'rgba(255, 255, 255, 0.55)')
  for (const side of [-1, 1]) {
    circle(g, side * r * 0.36, -r * 0.14, r * 0.27, '#FFFFFF')
    circle(g, side * r * 0.33, -r * 0.1, r * 0.17, '#2B2340')
    circle(g, side * r * 0.27, -r * 0.19, r * 0.065, '#FFFFFF')
    oval(g, side * r * 0.64, r * 0.2, r * 0.15, r * 0.09, 0, 'rgba(255, 120, 160, 0.55)')
  }
  g.beginPath()
  g.moveTo(-r * 0.16, r * 0.06)
  g.quadraticCurveTo(0, r * 0.02, r * 0.16, r * 0.06)
  g.lineTo(0, r * 0.32)
  g.closePath()
  g.fillStyle = '#FFA94D'
  g.fill()
  g.restore()
}

// Tên lửa nhỏ: thân trắng hồng, mũi hồng, cửa sổ tròn xanh, vây bạc hà, lửa nhỏ lập loè.
export function drawRocket(g, x, y, s, t, alpha, tilt, calm) {
  const fl = calm ? 1 : 1 + Math.sin(t * 38) * 0.18
  g.save()
  g.translate(x, y)
  g.rotate(tilt)
  g.globalAlpha = alpha
  oval(g, 0, 27 * s, 7.5 * s, 12 * s * fl, 0, '#FFB347')
  oval(g, 0, 25 * s, 4 * s, 7 * s * fl, 0, '#FFF3A0')
  g.fillStyle = '#7EE3C4'
  for (const side of [-1, 1]) {
    g.beginPath()
    g.moveTo(side * 10 * s, 2 * s)
    g.quadraticCurveTo(side * 24 * s, 12 * s, side * 22 * s, 24 * s)
    g.lineTo(side * 10 * s, 18 * s)
    g.closePath()
    g.fill()
  }
  const body = () => {
    g.beginPath()
    g.moveTo(0, -31 * s)
    g.bezierCurveTo(15 * s, -22 * s, 15 * s, 4 * s, 11 * s, 20 * s)
    g.lineTo(-11 * s, 20 * s)
    g.bezierCurveTo(-15 * s, 4 * s, -15 * s, -22 * s, 0, -31 * s)
    g.closePath()
  }
  body()
  g.fillStyle = '#FFF8FB'
  g.fill()
  g.save()
  g.clip()
  g.fillStyle = '#FF8FB1'
  g.fillRect(-20 * s, -40 * s, 40 * s, 22 * s)
  g.fillRect(-20 * s, 14 * s, 40 * s, 8 * s)
  g.restore()
  body()
  g.strokeStyle = 'rgba(80, 55, 120, 0.35)'
  g.lineWidth = 1.5 * s
  g.stroke()
  circle(g, 0, -3 * s, 7.5 * s, '#B7A8FF')
  circle(g, 0, -3 * s, 5.5 * s, '#8FD3FF')
  circle(g, -2 * s, -5 * s, 1.8 * s, '#FFFFFF')
  g.restore()
}

export function drawEgg(g, x, y, s, rot) {
  g.save()
  g.translate(x, y)
  g.rotate(rot)
  oval(g, 0, 0, 6.5 * s, 8.5 * s, 0, '#FFF4DC')
  g.strokeStyle = 'rgba(160, 120, 90, 0.5)'
  g.lineWidth = 1.2 * s
  g.stroke()
  circle(g, -2 * s, -2 * s, 1.3 * s, '#F2CFA0')
  circle(g, 2.2 * s, 2.5 * s, 1.1 * s, '#F2CFA0')
  g.restore()
}

// Đạn theo loại: đỏ là viên tròn hồng, xanh lá là tia to, vàng là vệt laser mảnh.
export function drawShot(g, sh, s) {
  if (sh.kind === 'red') { circle(g, sh.x, sh.y, 5 * s, 'rgba(255, 122, 162, 0.45)'); circle(g, sh.x, sh.y, 3.2 * s, '#FF7AA2'); circle(g, sh.x, sh.y, 1.4 * s, '#FFFFFF') }
  else if (sh.kind === 'green') { oval(g, sh.x, sh.y, 7 * s, 12 * s, 0, 'rgba(92, 214, 138, 0.45)'); oval(g, sh.x, sh.y, 4.2 * s, 9 * s, 0, '#7CF0A6'); oval(g, sh.x, sh.y, 1.8 * s, 5 * s, 0, '#FFFFFF') }
  else {
    g.lineCap = 'round'
    g.strokeStyle = 'rgba(255, 228, 92, 0.5)'; g.lineWidth = 6 * s
    g.beginPath(); g.moveTo(sh.x, sh.y - 12 * s); g.lineTo(sh.x, sh.y + 12 * s); g.stroke()
    g.strokeStyle = '#FFF7C2'; g.lineWidth = 2.4 * s; g.stroke()
  }
}

// Thiên thạch tròn lổn nhổn màu tím xám, có miệng hố.
export function drawRock(g, x, y, r, rot, shape) {
  g.save()
  g.translate(x, y)
  g.rotate(rot)
  g.beginPath()
  shape.forEach((k, i) => { const a = i / shape.length * TAU; g.lineTo(Math.cos(a) * r * k, Math.sin(a) * r * k) })
  g.closePath()
  g.fillStyle = '#C3B8E3'
  g.fill()
  g.strokeStyle = '#7C6FA8'
  g.lineWidth = Math.max(1.5, r * 0.1)
  g.stroke()
  circle(g, -r * 0.3, -r * 0.2, r * 0.22, '#A194CC')
  circle(g, r * 0.32, r * 0.25, r * 0.16, '#A194CC')
  circle(g, r * 0.1, -r * 0.45, r * 0.1, '#A194CC')
  g.restore()
}

// Trùm: gà khổng lồ đội vương miện. hit > 0 thì loé sáng khi trúng đạn.
export function drawBoss(g, x, y, R, t, rot, hit, calm) {
  g.save()
  g.translate(x, y)
  g.rotate(rot)
  drawHen(g, 0, 0, R, ['#FFE3EE', '#FFB0C6'], t * 0.6, 0, calm)
  g.beginPath()
  g.moveTo(-R * 0.42, -R * 1.02)
  g.lineTo(-R * 0.5, -R * 1.45)
  g.lineTo(-R * 0.22, -R * 1.22)
  g.lineTo(0, -R * 1.55)
  g.lineTo(R * 0.22, -R * 1.22)
  g.lineTo(R * 0.5, -R * 1.45)
  g.lineTo(R * 0.42, -R * 1.02)
  g.closePath()
  g.fillStyle = '#FFD54A'
  g.fill()
  g.strokeStyle = '#E0A800'
  g.lineWidth = Math.max(2, R * 0.04)
  g.stroke()
  circle(g, 0, -R * 1.2, R * 0.07, '#FF7AA2')
  circle(g, -R * 0.3, -R * 1.15, R * 0.05, '#7EE3C4')
  circle(g, R * 0.3, -R * 1.15, R * 0.05, '#9EE6FF')
  if (hit > 0) { g.globalAlpha = 0.35; circle(g, 0, 0, R, '#FFFFFF') }
  g.restore()
}

export const GIFT = { red: '#FF6B8B', green: '#4FD18B', yellow: '#FFC93C' }

function roundRect(g, x, y, w, h, r) { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h) }

// Vật phẩm rơi: hộp quà màu, năng lượng, đùi gà, đồng xu, quà thêm mạng.
export function drawItem(g, it, s) {
  g.save()
  g.translate(it.x, it.y)
  g.rotate(it.rot)
  const k = s
  if (it.type === 'gift') {
    roundRect(g, -11 * k, -9 * k, 22 * k, 20 * k, 4 * k); g.fillStyle = GIFT[it.color]; g.fill()
    g.strokeStyle = 'rgba(255, 255, 255, 0.9)'; g.lineWidth = 1.5 * k; g.stroke()
    g.fillStyle = '#FFFFFF'; g.fillRect(-2 * k, -9 * k, 4 * k, 20 * k); g.fillRect(-11 * k, -1 * k, 22 * k, 4 * k)
    oval(g, -5 * k, -12 * k, 5 * k, 3.5 * k, -0.4, '#FFFFFF'); oval(g, 5 * k, -12 * k, 5 * k, 3.5 * k, 0.4, '#FFFFFF')
  } else if (it.type === 'energy') {
    circle(g, 0, 0, 12 * k, 'rgba(158, 230, 255, 0.45)'); circle(g, 0, 0, 8.5 * k, '#9EE6FF')
    g.beginPath(); g.moveTo(1.5 * k, -7 * k); g.lineTo(-4 * k, 1 * k); g.lineTo(0, 1 * k); g.lineTo(-1.5 * k, 7 * k); g.lineTo(4 * k, -1 * k); g.lineTo(0, -1 * k); g.closePath()
    g.fillStyle = '#FFFFFF'; g.fill()
  } else if (it.type === 'food') drawFood(g, 0, 0, k)
  else if (it.type === 'coin') {
    circle(g, 0, 0, 9 * k, '#FFD54A'); g.strokeStyle = '#E0A800'; g.lineWidth = 2 * k; g.stroke()
    g.save(); starPath(g, 4.5 * k); g.fillStyle = '#FFF6C9'; g.fill(); g.restore()
  } else if (it.type === 'life') {
    circle(g, 0, 0, 12 * k, 'rgba(255, 255, 255, 0.85)'); g.strokeStyle = '#FF9EC4'; g.lineWidth = 2 * k; g.stroke()
    heartPath(g, 7 * k); g.fillStyle = '#FF6F9F'; g.fill()
  }
  g.restore()
}

// Đùi gà: phần thịt nâu vàng và khúc xương trắng.
export function drawFood(g, x, y, k) {
  g.save()
  g.translate(x, y)
  g.rotate(-0.6)
  g.fillStyle = '#FFF8EC'
  g.fillRect(-1.8 * k, 3 * k, 3.6 * k, 8 * k)
  circle(g, -2.2 * k, 11.5 * k, 2.4 * k, '#FFF8EC'); circle(g, 2.2 * k, 11.5 * k, 2.4 * k, '#FFF8EC')
  oval(g, 0, -2 * k, 7 * k, 8 * k, 0, '#E89B57')
  oval(g, -2 * k, -4 * k, 2.5 * k, 3.5 * k, 0, 'rgba(255, 255, 255, 0.35)')
  g.restore()
}

export function drawParticle(g, p) {
  g.save()
  g.globalAlpha = Math.max(0, Math.min(1, p.life / p.max * 1.4))
  g.translate(p.x, p.y)
  g.rotate(p.rot)
  g.fillStyle = p.color
  if (p.kind === 'star') { starPath(g, p.size); g.fill() }
  else if (p.kind === 'heart') { heartPath(g, p.size); g.fill() }
  else if (p.kind === 'feather') {
    g.beginPath(); g.ellipse(0, 0, p.size * 0.45, p.size, 0, 0, TAU); g.fill()
    g.strokeStyle = 'rgba(255, 255, 255, 0.8)'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, -p.size); g.lineTo(0, p.size * 1.2); g.stroke()
  } else { g.beginPath(); g.arc(0, 0, p.size, 0, TAU); g.fill() }
  g.restore()
}

export function drawHeart(g, x, y, size, full) {
  g.save()
  g.translate(x, y)
  heartPath(g, size)
  g.fillStyle = full ? '#FF6F9F' : 'rgba(255, 255, 255, 0.25)'
  g.fill()
  g.lineWidth = 2
  g.strokeStyle = full ? '#FFFFFF' : 'rgba(255, 255, 255, 0.6)'
  g.stroke()
  g.restore()
}

// Chữ to có viền tím đậm để đọc rõ trên nền trời.
export function drawLabel(g, text, x, y, size, align = 'left', fill = '#FFFFFF') {
  g.font = `800 ${size}px 'Be Vietnam Pro', system-ui, sans-serif`
  g.textAlign = align
  g.textBaseline = 'middle'
  g.lineJoin = 'round'
  g.lineWidth = Math.max(3, size * 0.22)
  g.strokeStyle = '#3B2F73'
  g.strokeText(text, x, y)
  g.fillStyle = fill
  g.fillText(text, x, y)
}
