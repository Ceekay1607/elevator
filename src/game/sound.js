// Âm thanh nhỏ, vui tai tạo bằng Web Audio API. Chỉ tạo AudioContext sau khi người chơi bấm (theo quy định trình duyệt).
export function createSound() {
  let ctx = null, muted = false
  const tone = (type, f0, f1, dur, vol, at = 0) => {
    if (muted || !ctx || ctx.state !== 'running') return
    const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain()
    o.type = type
    o.frequency.setValueAtTime(f0, t)
    o.frequency.exponentialRampToValueAtTime(f1, t + dur)
    g.gain.setValueAtTime(vol, t)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    o.connect(g).connect(ctx.destination)
    o.start(t)
    o.stop(t + dur + 0.02)
  }
  return {
    unlock() {
      const AC = globalThis.AudioContext || globalThis.webkitAudioContext
      if (!ctx && AC) ctx = new AC()
      if (ctx?.state === 'suspended') ctx.resume()
    },
    setMuted(v) { muted = v },
    pew() { tone('triangle', 880, 440, 0.08, 0.025) },
    pop() { tone('sine', 520, 1250, 0.12, 0.07) },
    pick() { tone('sine', 990, 1480, 0.06, 0.04) },
    power() { [660, 880, 1320].forEach((f, i) => tone('sine', f, f * 1.02, 0.1, 0.05, i * 0.07)) },
    ouch() { tone('triangle', 420, 110, 0.35, 0.08) },
    overheat() { tone('square', 240, 180, 0.18, 0.025) },
    bomb() { tone('sine', 300, 60, 0.6, 0.1); tone('triangle', 900, 1800, 0.5, 0.03, 0.55) },
    boss() { [392, 330, 262].forEach((f, i) => tone('triangle', f, f, 0.18, 0.05, i * 0.16)) },
    level() { [523, 659, 784, 1047].forEach((f, i) => tone('sine', f, f, 0.12, 0.05, i * 0.09)) },
    close() { ctx?.close?.(); ctx = null }
  }
}
