import { useEffect, useRef, useState } from 'react'
import './service.css'
import { useOps } from '../../ops/useOps'
import { FLOORS, openAlerts, STATUS } from '../../ops/topology'
import { icons } from './icons'

export function Icon({name, size=18, ...props}) {
  const Glyph = icons[name] || icons.CircleDot
  return <Glyph aria-hidden="true" size={size} strokeWidth={1.8} {...props}/>
}
export function Status({children,color='ok'}) {
  return <span className={'badge '+color}><b/>{children}</span>
}
export function StBadge({alert}) {
  const [label,color] = STATUS[alert.status]
  return <Status color={color}>{label}</Status>
}
// Hàng chỉ số dùng chung cho mọi trang Vận hành: 4 thẻ rời, không biểu tượng, nhãn trên, số dưới, dòng phụ nếu có.
// Màu số theo tông: ok xanh lá, amber vàng, danger đỏ; các tông khác giữ màu chữ thường. Thẻ có action bấm được.
const TONE={ok:'tone-ok',amber:'tone-warn',danger:'tone-bad'}
export function Kpis({items}) {
  return <section className="svckpis kpis">{items.map(([,name,n,u='',col='blue',action,sub])=>{
    const inner = <><span>{name}</span><strong className={TONE[col]}>{n}{u && <small> {u}</small>}</strong>{sub && <small className="sub">{sub}</small>}</>
    return action ? <button type="button" key={name} className="panel svckpi kpi" data-act={action}>{inner}</button> : <div key={name} className="panel svckpi">{inner}</div>
  })}</section>
}
// Tiêu đề trang theo kiểu console: dòng nhỏ dự án · nhóm ở trên, tiêu đề đậm ở dưới. sub giữ làm chú thích khi rê chuột.
export function Heading({title, children, sub}) {
  return <div className="heading"><div title={sub}><small className="kicker">Northern Emerald · Vận hành</small><h1>{title}</h1></div><div className="actions">{children}</div></div>
}
export function Expand() {
  const {V} = useOps()
  return <button type="button" data-act="expand" className="square" aria-label={V.big?'Thu nhỏ sơ đồ':'Phóng to sơ đồ'}><Icon name={V.big?'Shrink':'Expand'}/></button>
}
export function FloorBar({cur,act='floor',layer}) {
  const {S,V} = useOps()
  return <nav className="floorbar" aria-label="Chọn tầng">
    {act==='floor' && <button data-act="floor:building" className={cur?'':'on'} title="Toàn tòa nhà"><Icon name="Building2"/><span>Tòa nhà</span></button>}
    {[...FLOORS].reverse().map(f=>{
      const n = openAlerts(S).filter(a=>a.floors.includes(f.key)&&a.sys===(layer||V.layer)).length
      const rb = layer==='robot' ? S.fleet.filter(r=>r.floor===f.key).length : 0
      return <button key={f.key} type="button" data-act={act+':'+f.key} data-tip={'floor:'+f.key} className={(cur===f.key?'on ':'')+(f.plan?'':'ill')} aria-label={f.name} aria-pressed={cur===f.key}>{f.key}
        {!!n && <b className="fdot" aria-label={n+' cảnh báo'}>!</b>}{!!rb && <i className="frb">{rb}</i>}</button>
    })}
  </nav>
}
export function AlertDot({x,y,alert:a,count=1,scale=1}) {
  const {V} = useOps()
  return <g className={'adot'+(a.status==='recovered'?' wait':'')+(V.drawer===a.id?' on':'')} transform={`translate(${x} ${y}) scale(${scale})`} role="button" tabIndex={0} data-act={'alert:'+a.id} data-tip={'alert:'+a.id} aria-label={'Cảnh báo '+a.title+' · '+a.t}>
    <circle className="ring" r="17"/><circle r="12" fill="#ffc21a" stroke="#7a4b00" strokeWidth="3"/><text y="5.5" textAnchor="middle" fontSize="15" fontWeight="800" fill="#4a2c00">{count>1?count:'!'}</text>
  </g>
}
export function Modal({title,children,onClose,className=''}) {
  const ref = useRef()
  useEffect(()=>{
    const el = ref.current
    el.showModal()
    return ()=>el.close()
  },[])
  return <dialog ref={ref} aria-label={title} className={className} onCancel={onClose} onClick={e=>{
    if(e.target!==ref.current) return
    const r=ref.current.getBoundingClientRect()
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom) onClose()
  }}>
    <div className="dialoghead dhead"><h2>{title}</h2><button type="button" onClick={onClose} className="square" aria-label="Đóng"><Icon name="X"/></button></div>
    <div className="dbody">{children}</div>
  </dialog>
}

const clamp=(n,min,max)=>Math.max(min,Math.min(max,n))

// Store the box, in drawing coordinates, separately for each floor and layer.
// focus: khung mở đầu (tọa độ bản vẽ) khác khung đầy đủ; có thêm nút quay về khung đó. fitLabel đổi tên nút vừa khung.
export function ZoomableSvg({viewKey, width,height,viewBox,label='Sơ đồ',className='art',focus,fitLabel='Vừa khung',focusLabel='Về vị trí đang chọn',maxZoom=6,dwgToggle=true,children,...rest}) {
  const {zoom, V} = useOps()
  const drawing=dwgToggle&&/\bdwg\b/.test(className)
  const svg=useRef(), drag=useRef(), suppressClick=useRef(false)
  const [,draw]=useState(0)
  const base=viewBox ? String(viewBox).trim().split(/[ ,]+/).map(Number) : [0,0,+width,+height]
  const [bx,by,bw,bh]=base
  const current=()=>zoom.get(viewKey)||focus||base
  const box=current(), factor=bw/box[2]
  function save([x,y,w,h]){
    zoom.set(viewKey,[clamp(x,bx,bx+bw-w),clamp(y,by,by+bh-h),w,h])
    draw(n=>n+1)
  }
  function change(mult,point) {
    const [x,y,w,h]=current(), z=clamp(bw/w*mult,1,maxZoom)
    const u=point?clamp((point.x-x)/w,0,1):.5, v=point?clamp((point.y-y)/h,0,1):.5
    save([x+u*(w-bw/z), y+v*(h-bh/z), bw/z,bh/z])
  }
  useEffect(()=>{
    const el=svg.current
    const wheel=e=>{
      if(!e.deltaY) return
      e.preventDefault()
      change(e.deltaY>0?1/1.2:1.2, new DOMPoint(e.clientX,e.clientY).matrixTransform(el.getScreenCTM().inverse()))
    }
    el.addEventListener('wheel',wheel,{passive:false})
    return ()=>el.removeEventListener('wheel',wheel)
  },[viewKey,bw,bh,zoom])
  function start(e){
    suppressClick.current=false
    if(factor>1 && e.button===0) drag.current={x:e.clientX,y:e.clientY,box,scale:svg.current.getScreenCTM().a}
  }
  function move(e){
    const d=drag.current
    if(!d) return
    const dx=e.clientX-d.x,dy=e.clientY-d.y
    if(Math.hypot(dx,dy)<4 && !suppressClick.current) return
    if(!suppressClick.current) svg.current.setPointerCapture(e.pointerId)
    suppressClick.current=true
    save([d.box[0]-dx/d.scale,d.box[1]-dy/d.scale,...d.box.slice(2)])
  }
  return <>
    <svg {...rest} ref={svg} className={'art '+className} viewBox={box.join(' ')} role="group" aria-label={label}
      style={{...rest.style,...(factor>1?{cursor:'grab',touchAction:'none'}:{})}}
      onPointerDown={start} onPointerMove={move} onPointerUp={()=>{drag.current=null}} onPointerCancel={()=>{drag.current=null}}
      onClickCapture={e=>{if(suppressClick.current&&e.detail){e.stopPropagation();suppressClick.current=false}}}>{children}</svg>
    <div className="zoomctl">{[['Plus','Phóng to',1.25],['Minus','Thu nhỏ',.8],['Maximize',fitLabel,0]].map(([name,title,z])=>
      <button type="button" key={name} title={title} aria-label={title} disabled={z>1?factor>=maxZoom:factor<=1} onClick={()=>change(z)}><Icon name={name}/></button>)}
      {focus && <button type="button" title={focusLabel} aria-label={focusLabel} onClick={()=>save(focus)}><Icon name="Scan"/></button>}
      {/* Bản vẽ kỹ thuật: nút đổi nền sáng/tối nằm cùng cụm phóng to. */}
      {drawing && <button type="button" data-act="dwg" aria-pressed={V?.dwg==='dark'} title={V?.dwg==='dark'?'Nền sáng':'Nền tối kiểu CAD'} aria-label={V?.dwg==='dark'?'Bản vẽ nền sáng':'Bản vẽ nền tối'}><Icon name={V?.dwg==='dark'?'SunMedium':'Moon'}/></button>}</div>
  </>
}
