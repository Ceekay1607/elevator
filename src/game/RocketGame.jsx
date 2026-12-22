// Mini game "Tên Lửa Bắn Gà" mở trong lớp phủ toàn màn hình. Đóng lớp phủ là dừng hẳn vòng lặp và âm thanh.
import { useEffect, useRef, useState } from 'react'
import { Sparkles, Volume2, VolumeX, X } from 'lucide-react'
import { createGame } from './engine'
import { createSound } from './sound'
import './rocket-game.css'

const BEST_KEY = 'elevator-rocket-best', MUTE_KEY = 'elevator-rocket-muted'
const load = (key, fallback) => { try { return localStorage.getItem(key) ?? fallback } catch { return fallback } }
const save = (key, value) => { try { localStorage.setItem(key, String(value)) } catch { /* trình duyệt chặn lưu thì bỏ qua */ } }
const reducedMotion = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches || false
// Tham số ẩn chỉ để thử: ?wave=10 vào thẳng đợt trùm, ?sys=2 chọn hệ sao.
const testParam = name => { const v = parseInt(new URLSearchParams(location.search).get(name), 10); return Number.isFinite(v) ? v : null }

export default function RocketGame({ onClose }) {
  const boxRef = useRef(), canvasRef = useRef(), playRef = useRef(), gameRef = useRef(), soundRef = useRef()
  const [phase, setPhase] = useState('ready')
  const [result, setResult] = useState(() => ({ score: 0, best: Number(load(BEST_KEY, 0)) || 0, wave: 1, sys: 1 }))
  const [muted, setMuted] = useState(() => load(MUTE_KEY, '0') === '1')

  useEffect(() => {
    const sound = createSound()
    const wave = testParam('wave'), sys = testParam('sys')
    const game = createGame(canvasRef.current, {
      sound,
      reduced: reducedMotion(),
      best: Number(load(BEST_KEY, 0)) || 0,
      firstWave: Math.min(10, Math.max(1, wave ?? 1)),
      firstSys: Math.max(1, sys ?? 1),
      onOver: r => { save(BEST_KEY, r.best); setResult(r); setPhase('over') }
    })
    soundRef.current = sound
    gameRef.current = game
    if (wave || sys) globalThis.__rocketGame = game
    return () => { game.destroy(); sound.close(); gameRef.current = soundRef.current = null; delete globalThis.__rocketGame }
  }, [])

  useEffect(() => { soundRef.current?.setMuted(muted); save(MUTE_KEY, muted ? 1 : 0) }, [muted])

  useEffect(() => {
    const esc = e => { if (e.key === 'Escape') { e.preventDefault(); onClose() } }
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    addEventListener('keydown', esc)
    return () => { removeEventListener('keydown', esc); document.body.style.overflow = overflow }
  }, [onClose])

  useEffect(() => { (phase === 'play' ? boxRef : playRef).current?.focus() }, [phase])

  const play = () => { soundRef.current?.unlock(); gameRef.current?.start(); setPhase('play') }
  const record = phase === 'over' && result.score > 0 && result.score >= result.best

  return <div ref={boxRef} className="rg theme-keep" role="dialog" aria-modal="true" aria-label="Game Tên Lửa Bắn Gà" tabIndex={-1}>
    <canvas ref={canvasRef} className="rg-canvas" aria-label="Màn chơi" />
    <div className="rg-tools">
      <button type="button" className="rg-btn" onClick={() => setMuted(m => !m)} aria-pressed={muted} aria-label={muted ? 'Bật tiếng' : 'Tắt tiếng'} title={muted ? 'Bật tiếng' : 'Tắt tiếng'}>
        {muted ? <VolumeX size={22} /> : <Volume2 size={22} />}
      </button>
      <button type="button" className="rg-btn" onClick={onClose} aria-label="Đóng game" title="Đóng (Esc)"><X size={24} /></button>
    </div>
    {phase === 'play' && <button type="button" className="rg-btn rg-bomb" onPointerDown={e => e.stopPropagation()} onClick={() => gameRef.current?.bomb()} aria-label="Thả bom sao (phím B)" title="Thả bom sao (B)">
      <Sparkles size={26} />
    </button>}
    {phase !== 'play' && <div className="rg-screen">
      <div className="rg-card">
        {phase === 'ready' ? <>
          <h2>Tên Lửa Bắn Gà</h2>
          <p>Đàn gà tinh nghịch kéo đến! Bắn cho gà “bụp” ra lông, né trứng rơi và nhặt quà nhé.</p>
          <ul>
            <li><b>Di chuyển:</b> chuột, phím mũi tên / WASD, hoặc kéo ngón tay</li>
            <li><b>Bắn:</b> giữ chuột trái hoặc Space (điện thoại: chạm giữ là tự bắn). Bắn lâu sẽ nóng, chờ nguội nhé!</li>
            <li><b>Bom sao:</b> chuột phải, phím B hoặc nút ✨ — gom đủ 50 đùi gà được 1 bom</li>
            <li><b>Quà màu</b> đổi loại đạn, cùng màu thì lên cấp. 10 đợt có trùm gà!</li>
          </ul>
          {result.best > 0 && <p className="rg-best">Kỷ lục: <b>{result.best}</b></p>}
          <button ref={playRef} type="button" className="rg-play" onClick={play}>Bấm để chơi</button>
        </> : <>
          <h2>Hết lượt rồi!</h2>
          <p className="rg-score">{result.score}</p>
          <p>Bạn đã tới <b>đợt {result.wave}/10</b> của <b>hệ sao {result.sys}</b>.</p>
          <p className="rg-best">{record ? 'Kỷ lục mới! Giỏi quá!' : <>Kỷ lục: <b>{result.best}</b></>}</p>
          <button ref={playRef} type="button" className="rg-play" onClick={play}>Chơi lại</button>
        </>}
      </div>
    </div>}
  </div>
}
