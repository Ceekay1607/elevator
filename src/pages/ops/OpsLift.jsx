import { Fragment, useSyncExternalStore } from 'react'
import { FLOORS, PLAN, TOPOLOGY } from '../../ops/topology'
import { useOps } from '../../ops/useOps'
import { Expand, Heading, Icon, Kpis, Status, ZoomableSvg } from './parts'

function position(z) {
  const levels=PLAN.levels
  for(let i=1;i<levels.length;i++){
    if(z<=levels[i].elevation) return i-1+(z-levels[i-1].elevation)/(levels[i].elevation-levels[i-1].elevation)
  }
  return levels.length-1
}
function status(l,cut) {
  if(l.state==='maint') return ['Bảo trì','amber','#ae6308']
  if(cut&&l.id!=='S1')return ['Mất nguồn','danger','#cd432d']
  if(l.dwell>0)return ['Tầng '+l.floor+' · '+l.door,'blue','#087fa9']
  return [(l.dir>0?'Đi lên':'Đi xuống')+' · tới '+TOPOLOGY.liftPlan[l.id][l.seq],'ok','#1959d5']
}

function Anatomy({lift:l,color}) {
  const pos=position(l.z)/(FLOORS.length-1), cy=40+(1-pos)*150, wy=40+pos*150
  return <svg viewBox="0 0 300 260" className="anatomy" role="img" aria-label={'Cấu tạo '+l.name}>
    <rect x="70" y="6" width="90" height="28" rx="3" fill="#c9d5e1" stroke="#7d93a8"/><rect x="78" y="10" width="20" height="20" fill="#8aa0b5"/>
    <circle cx="125" cy="20" r="10" fill="white" stroke="#3d5677" strokeWidth="2.5"/><circle cx="148" cy="22" r="5" fill="white" stroke="#3d5677"/>
    <rect x="80" y="34" width="70" height="192" fill="#f3f6fa" stroke="#9db2c6"/>
    <path d="M86 34V226M144 34V226" stroke="#b9c9d8" strokeWidth="2"/>
    <path d={`M118 22V${cy}M132 22V${wy}`} stroke="#3d5677" strokeWidth="1.5"/>
    <rect x="92" y={cy} width="34" height="34" rx="3" fill={color}/><path d={`M109 ${cy+4}V${cy+30}`} stroke="white" strokeWidth="1.5"/>
    <rect x="128" y={wy} width="12" height="26" rx="2" fill="#8aa0b5"/>
    <rect x="80" y="226" width="70" height="26" fill="#d9e1e8" stroke="#9db2c6"/><path d="M101 236v14m30 0v-14" stroke="#8aa0b5" strokeWidth="8"/>
    {[[88,14,'Tủ điều khiển',12],[125,20,'Máy kéo',34],[118,Math.max(40,cy-6),'Cáp tải',70],[109,cy+17,'Cabin · tầng '+l.floor,108],[134,wy+13,'Đối trọng',146],[144,200,'Ray dẫn hướng',184],[115,240,'Hố pit · giảm chấn',232]].map(([x,y,t,ty])=>
      <g key={ty}><path d={`M${x} ${y}L170 ${ty}H178`} fill="none" stroke="#7d93a8"/><circle cx={x} cy={y} r="2" fill="#3d5677"/><text x="182" y={ty+3.5} fontSize="10.5" fontWeight="600" fill="#22406a">{t}</text></g>)}
    <g fontSize="9.5" fontWeight="700" fill="#3d5677"><text x="10" y="20">Phòng máy</text><text x="10" y="130">Giếng thang</text><text x="10" y="245">Hố pit</text></g>
  </svg>
}

function Shafts({lifts,selected,cut}) {
  return <ZoomableSvg viewKey="lift" width={780} height={570} label="Giếng thang B2 đến tầng 19">
    {FLOORS.map((f,j)=><g key={f.key} transform={`translate(0 ${490-j*22})`}>
      <text x="58" y="4" fill="#415f7e" fontSize="13" fontWeight="600" textAnchor="end">{f.key}</text>
      <path d="M70 0H744" stroke="#c5d5e7" strokeDasharray="4 3"/>
    </g>)}
    {lifts.map((l,j)=>{
      const [label,,color]=status(l,cut),y=490-position(l.z)*22, on=selected===l.id
      return <g key={l.id} transform={`translate(${148+j*128} 0)`} role="button" aria-label={l.name} tabIndex={0} data-act={'lift:'+l.id} data-tip={'txt:'+l.name+' · '+label} style={{cursor:'pointer'}}>
        <rect x="-52" y="4" width="104" height="502" rx="10" fill={on?'#e1edff':'#ebf0f6'} fillOpacity=".8" stroke={on?'#1959d5':'#c5d5e7'} strokeWidth={on?2:1}/>
        <text y="26" fontSize="18" fontWeight="800" textAnchor="middle" fill={color}>{l.id}</text>
        <path d="M-37 40V498M37 40V498" stroke="#a1b7cb" strokeWidth="3"/>
        <path d={`M-6 36V${y}M6 36V${y}`} stroke="#697e99" strokeWidth="2"/>
        <rect x="-32" y={y-15} width="64" height="30" rx="5" fill={color} stroke="white" strokeWidth="2"/>
        <text y={y+5} fontSize="14" fontWeight="700" textAnchor="middle" fill="white">{l.floor} {l.dir>0?'▲':l.dir<0?'▼':''}</text>
        <text y="530" textAnchor="middle" fontSize="13" fontWeight="700" fill={color}>{label.split(' · ')[0]}{l.dir?' '+TOPOLOGY.liftPlan[l.id][l.seq]:''}</text>
        <text y="550" textAnchor="middle" fontSize="12" fill="#4b627b">{l.dir?l.v.toFixed(1).replace('.',',')+' m/s':l.door}</text>
      </g>
    })}
  </ZoomableSvg>
}

export default function OpsLift(){
  const {S,V,source}=useOps()
  const lifts=useSyncExternalStore(source.subscribeLifts,source.getLifts)
  const l=lifts.find(x=>x.id===V.lift)||lifts[0], [label,tone,color]=status(l,S.cut)
  const available=lifts.filter(x=>x.state==='run'&&(!S.cut||x.id==='S1')).length
  const facts=[
    ['Tầng hiện tại',l.floor],['Cửa',l.door],['Tải',l.load+'% · '+l.cap],['Tốc độ',l.v.toFixed(2).replace('.',',')+' m/s · tối đa '+l.speed],
    ['Cao độ',l.z.toFixed(1).replace('.',',')+' m'],['Chuyến hôm nay',l.trips],['Nguồn',S.cut?(l.robot?'Máy phát':'Đã ngắt'):'Điện lưới'],
    ['Bảo trì',l.maint],...(l.robot?[['Robot','RB-01 giao hàng lên tầng 8 · NE-0807']]:[])
  ]
  return <>
    <Heading title="Thang máy" sub="5 thang · B2 đến tầng 19">
      <div className="seg">{lifts.map(x=><button key={x.id} data-act={'lift:'+x.id} className={l.id===x.id?'active':''}>{x.id}</button>)}</div>
    </Heading>
    <Kpis items={[
      ['SquareStack','Thang hoạt động',available+'/'+lifts.length,'','blue','',S.cut?'Chỉ S1 chạy máy phát':lifts.filter(x=>x.state==='maint').length+' thang bảo trì'],
      ['Activity','Chuyến hôm nay',lifts.reduce((n,x)=>n+x.trips,0),'chuyến','ok'],['Timer','Thời gian chờ trung bình',S.cut?'—':38,'giây','violet'],['PlugZap','Ưu tiên khi mất lưới','S1','','amber','','Thang dịch vụ, robot dùng chung']
    ]}/>
    <div className="workspace util">
      <section className="panel mapPanel"><div className="panelhead"><h2><Icon name="Layers"/>Sơ đồ giếng thang</h2><div className="legend">{['Đang chạy','Dừng tầng','Bảo trì','Mất nguồn'].map((t,i)=><span key={t} className="legenditem"><b style={{'--color':['#1959d5','#087fa9','#ae6308','#cd432d'][i]}}/>{t}</span>)}</div><Expand/></div>
        <div className="sheet"><Shafts lifts={lifts} selected={l.id} cut={S.cut}/></div></section>
      <section className="panel utilities" id="liftside"><div className="panelhead"><h2><Icon name="SquareStack"/>{l.name}</h2></div><Anatomy lift={l} color={color}/>
        <div className="detailbody"><div className="liftst"><Status color={tone}>{label}</Status></div><dl className="facts">{facts.map(([k,v])=><Fragment key={k}><dt>{k}</dt><dd>{v}</dd></Fragment>)}</dl></div></section>
    </div>
  </>
}
