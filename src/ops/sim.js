// Mô phỏng chuyển động thang, chép từ src/ops/source.js (advanceLift) trong T-EstateOne.
import { PLAN, TOPOLOGY, seed } from './topology'

export function advanceLift(l, plan, elevations, dt, cut) {
  if (l.state === 'maint' || (cut && l.id !== 'S1')) return { ...l, v: 0, dir: 0 }
  if (l.dwell > 0) {
    const dwell = Math.max(0, l.dwell - dt)
    return { ...l, dwell, door: dwell > 6.5 ? 'Đang mở cửa' : dwell > 2.5 ? 'Cửa mở' : dwell > 0 ? 'Đang đóng cửa' : 'Đóng' }
  }
  const target = plan[l.seq], distance = elevations[target] - l.z, remaining = Math.abs(distance)
  if (remaining < .005) return { ...l, z: elevations[target], floor: target, v: 0, dir: 0, dwell: 9, door: 'Đang mở cửa',
    seq: (l.seq + 1) % plan.length, trips: l.trips + 1, load: l.id === 'S1' ? 12 : Math.round(seed(l.id + l.trips) * 60) }
  // Gia tốc 1 m/s², giới hạn tốc độ theo quãng phanh còn lại.
  const v = Math.min(l.id === 'S1' ? 1.75 : 2.5, l.v + dt, Math.sqrt(2 * remaining))
  const z = l.z + Math.sign(distance) * Math.min(remaining, (v + l.v) * dt / 2)
  const floor = Object.keys(elevations).reduce((a, b) => Math.abs(elevations[a] - z) < Math.abs(elevations[b] - z) ? a : b)
  return { ...l, v, dir: Math.sign(distance), z, floor }
}

export function createLiftSource() {
  const elevations = Object.fromEntries(PLAN.levels.map(l => [l.label, l.elevation]))
  const listeners = new Set()
  let lifts = TOPOLOGY.lifts.map(l => ({ ...l, z: elevations[l.floor], dwell: 5, dir: 0, v: 0, door: 'Cửa mở' }))
  let interval = null, still = false
  return {
    getLifts: () => lifts,
    subscribeLifts: fn => { listeners.add(fn); return () => listeners.delete(fn) },
    setStill: on => { still = on },
    start() {
      if (interval) return () => {}
      let last = performance.now()
      interval = setInterval(() => {
        const now = performance.now(), dt = Math.min(.5, (now - last) / 1000)
        last = now
        if (document.hidden || still) return
        lifts = lifts.map(l => advanceLift(l, TOPOLOGY.liftPlan[l.id], elevations, dt, false))
        listeners.forEach(fn => fn())
      }, 100)
      return () => { clearInterval(interval); interval = null }
    }
  }
}
