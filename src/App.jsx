// Trang thang máy tách riêng từ màn Vận hành > Sơ đồ thang máy của T-EstateOne, chạy độc lập không cần API.
import { Suspense, lazy, useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Moon, Rocket, Sun } from 'lucide-react'
import { OpsContext } from './ops/useOps'
import { createLiftSource } from './ops/sim'
import { theme } from './theme'
import OpsLift from './pages/ops/OpsLift'
import './pages/ops/ops.css'
import './pages/ops/layout.css'

// Mini game chỉ tải khi bấm nút tên lửa.
const RocketGame = lazy(() => import('./game/RocketGame'))

const reduced = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches || false

function Tip({ node }) {
  const ref = useRef()
  const text = node.dataset.tip, lines = text.startsWith('txt:') ? text.slice(4).split(' · ') : null
  useLayoutEffect(() => {
    const el = ref.current, r = node.getBoundingClientRect()
    if (!el) return
    const w = el.offsetWidth, h = el.offsetHeight
    el.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px'
    el.style.top = Math.min(innerHeight - h - 8, r.top < h + 16 ? r.bottom + 8 : r.top - h - 8) + 'px'
  }, [node, text])
  return lines ? <div ref={ref} id="tip" className="on" role="tooltip"><b>{lines[0]}</b>{lines.slice(1).map((s, i) => <span key={i}>{s}</span>)}</div> : null
}

export default function App() {
  const [source] = useState(createLiftSource)
  const [V, setV] = useState(() => ({ page: 'lift', lift: 'S1', big: false, still: reduced() }))
  const [zoom] = useState(() => new Map())
  const [tip, setTip] = useState(null)
  const [game, setGame] = useState(false)
  const rocketRef = useRef()
  const closeGame = useCallback(() => { setGame(false); requestAnimationFrame(() => rocketRef.current?.focus()) }, [])
  const mode = useSyncExternalStore(theme.subscribe.bind(theme), () => theme.value)
  useEffect(() => source.start(), [source])
  useEffect(() => source.setStill(V.still), [source, V.still])
  useEffect(() => {
    const escape = e => { if (e.key === 'Escape') { setTip(null); setV(v => ({ ...v, big: false })) } }
    document.addEventListener('keydown', escape)
    return () => document.removeEventListener('keydown', escape)
  }, [])
  const act = action => {
    const [key, value] = action.split(':')
    if (key === 'lift') setV(v => ({ ...v, lift: value }))
    else if (key === 'expand') setV(v => ({ ...v, big: !v.big }))
    else if (key === 'motion') setV(v => ({ ...v, still: !v.still }))
  }
  const ctx = { S: { cut: false, alerts: [] }, V, source, zoom, act, setView: patch => setV(v => ({ ...v, ...patch })) }
  const hide = () => setTip(null), hover = e => setTip(e.target.closest('[data-tip]'))
  return <OpsContext.Provider value={ctx}>
    <div className="lift-app">
      <main className={'ops' + (V.still ? ' still' : '')} onFocus={hover} onBlur={hide} onMouseOver={hover} onMouseLeave={hide} onScrollCapture={hide}
        onClick={e => { hide(); const action = e.target.closest('[data-act]')?.dataset.act; if (action) act(action) }}
        onKeyDown={e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('g[data-act]')) { e.preventDefault(); hide(); act(e.target.dataset.act) } }}>
        <div className={'ops-main fit ' + (V.big ? 'big' : '')}><OpsLift /></div>
        {tip?.isConnected && <Tip node={tip} />}
      </main>
      <button type="button" className="lift-theme" onClick={() => theme.toggle()} aria-label={mode === 'light' ? 'Giao diện tối' : 'Giao diện sáng'} title={mode === 'light' ? 'Giao diện tối' : 'Giao diện sáng'}>
        {mode === 'light' ? <Moon size={18} /> : <Sun size={18} />}
      </button>
      <button ref={rocketRef} type="button" className="lift-rocket" onClick={() => setGame(true)} aria-label="Chơi game tên lửa" title="Chơi game tên lửa">
        <Rocket size={20} />
      </button>
      {game && <Suspense fallback={null}><RocketGame onClose={closeGame} /></Suspense>}
    </div>
  </OpsContext.Provider>
}
