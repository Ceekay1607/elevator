// Bản rút gọn của src/ops/topology.js trong T-EstateOne: tầng, cao độ và thang máy của Northern Emerald.
// Dữ liệu chép từ public/models/northern-plan.json và northern-ops.json (mục lifts, liftPlan).
import data from '../data/lifts.json'

export const PLAN = { levels: data.levels }
export const FLOORS = data.levels.map(l => ({ key: l.label, n: l.floor, name: (l.floor < 0 ? 'Hầm ' : 'Tầng ') + l.label, plan: l.plan }))
export const TOPOLOGY = { lifts: data.lifts, liftPlan: data.liftPlan }
export const openAlerts = S => S.alerts || []
export const STATUS = {}
export const seed = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; return (h >>> 0) / 4294967296 }
