import mark from "./mark.svg?raw"
import React,{useState,useEffect,memo} from 'react'
import {createRoot} from 'react-dom/client'
import {flushSync} from 'react-dom'
import {Sun,Moon,CalendarDays,SlidersHorizontal,Palette,LayoutGrid,ChartNoAxesCombined,Clapperboard,Wallet,ChartPie,ChevronLeft,ChevronRight,MapPin,Pencil,Check,CloudCheck,CloudOff,UserRound,MoonStar,HeartPulse,ListChecks,BookOpen,NotebookPen,Footprints,Droplets,Scale,ArrowUpRight,Clock3,Cloud,PanelsTopLeft,RefreshCcw,ArrowDownToLine,Link2,Sunrise,Sunset,Plus,Compass,Target,ChevronDown} from 'lucide-react'
import Horizon from './Horizon'

const tabs=[[0,'Daily',LayoutGrid],[1,'Progress',ChartNoAxesCombined],[3,'Work',Clapperboard],[2,'Finance',Wallet],[4,'Summary',ChartPie]]
const kinds=[['Islamic',MoonStar],['Discipline',ListChecks],['Health',HeartPulse],['Content',Clapperboard]]
const panelIcons=[MoonStar,ListChecks,BookOpen,NotebookPen,HeartPulse,Clapperboard]
function Tool({icon:Icon,label,onClick,children,styleName=''}){return <button type="button" className={'tool '+styleName} title={label} aria-label={label} onClick={onClick}><Icon/>{children}</button>}
function Branding(){return <button className="logoH" onClick={()=>view(0)}>
 <i className="hayatMark" aria-hidden="true" dangerouslySetInnerHTML={{__html:mark}}/>
 <span>Hayat<small>Planner 2027</small></span></button>}
function Header({state:{page,night,name}}){
 const [auth,setAuth]=useState({signed:false,text:'Email sign-in'})
 useEffect(()=>{window.hayatStatus=(text,signed)=>setAuth({text,signed})},[])
 const CloudIcon=auth.text.includes('Synced')?CloudCheck:auth.text.includes('paused')?CloudOff:Cloud
 return <div className="mast"><div className="mastIn">
 <Branding/>
 <div className="routes" role="navigation" aria-label="Planner">
 {tabs.map(([id,label,Icon])=><button key={id} onClick={()=>view(id)} aria-current={id===page?'page':undefined}><Icon/>{label}</button>)}
 </div>
 <div className="tools">
 <Tool label="Themes" icon={Palette} onClick={()=>looks()}/>
 <Tool label={night?'Switch to light mode':'Switch to AMOLED dark mode'} icon={night?Sun:Moon} onClick={()=>switchMode()}/>
 <Tool label="Settings" icon={SlidersHorizontal} onClick={()=>settings()}/>
 <button className="account" onClick={()=>openAccount()} title={auth.text} aria-label={'Account and sync · '+auth.text}>
 {auth.signed?<b>{name.slice(0,1).toUpperCase()}</b>:<UserRound/>}<span>{auth.signed?'Account':'Sign in'}</span>
 {auth.signed&&<CloudIcon className="cloudIcon"/>}</button>
 </div></div>
 {(auth.signed||/offline/i.test(auth.text))&&<button onClick={()=>openAccount()} className="syncChip" role="status"><CloudIcon/>{auth.text}</button>}
 </div>
}
function Hero({state:{name,day,night}}){
 const [now,setNow]=useState(Date.now)
 useEffect(()=>{let id=setInterval(()=>setNow(Date.now()),1000);return()=>clearInterval(id)},[])
 const sky=rampurSky(now),[next,time]=nextPrayer(now)
 const label=hStamp(day,now).replace('☾ ','')
 return <div className="welcome">
 <Horizon night={!sky.light} phase={sky.phase} position={Math.round(sky.fraction*100)/100}/>
 <div className="atmosphere"/>
 <div className="intro">
 <button className="when" onClick={()=>calendar()}><CalendarDays/>{fmt(day,{weekday:'long',day:'numeric',month:'long',year:'numeric'})}<ChevronDown/></button>
 <h1>Assalamu Alaikum,<br/><button onClick={()=>nameForm17()} title="Edit name"><bdi id="greet17">{name}</bdi><Pencil/></button></h1>
 <div className="hij"><MoonStar/>{label}</div>
 </div>
 <div className="glassClock">
 <span><MapPin/>Rampur, UP</span><strong>{sky.time}</strong>
 <button onClick={()=>timingInfo()}><span>Next · {next}</span><b>{time}</b></button>
 </div>
 </div>
}
function Scoreboard({state:s}){
 let p=s.average
 return <div className="totalsH">
 <button className="totalH" onClick={()=>avgDetails()}>
 <span className="donut"><svg viewBox="0 0 80 80"><circle cx="40" cy="40" r="35"/><circle cx="40" cy="40" r="35" pathLength="100" strokeDasharray="100" style={{strokeDashoffset:100-p}}/></svg><b>{Math.round(p)}%</b></span>
 <span><strong>Overall <ArrowUpRight/></strong><small>{s.habits.join(' / ')} habits</small></span></button>
 <Metrics state={s}/> {s.bars.map(([value,detail],i)=>{
 let [label,Icon]=kinds[i],prev=s.previous?.[i][0],delta=value!=null&&prev!=null?Math.round(value-prev):0
 return <button className={'areaH k'+i} key={label} onClick={()=>jumpGauge(i)}>
 <span><Icon/>{label}<b>{value==null?'—':Math.round(value)+'%'}</b></span>
 <div className="trackH"><div style={{width:(value||0)+'%'}}/></div>
 <small>{detail}{!!delta&&<em>{delta>0?'↑':'↓'}{Math.abs(delta)}%</em>}</small></button>})}
 </div>
}
function Dates({state:{start,day,today}}){
 return <div className="datesH">
 <Tool icon={ChevronLeft} label="Previous week" onClick={()=>go(day-7)}/>
 {Array.from({length:7},(_,n)=>{let i=start+n
 return <button key={i} className="dateH" aria-label={key(i)+' · '+hDate(i).label} aria-pressed={day===i} onClick={()=>go(i)}>
 <span>{fmt(i,{weekday:'short'})}</span><strong>{date(i).getDate()}</strong><small>☾ {hDate(i).day}</small>{i===today&&<i/>}</button>})}
 <Tool icon={ChevronRight} label="Next week" onClick={()=>go(day+7)}/>
 <button className="jumpH" onClick={()=>calendar()}><CalendarDays/>Calendar</button>
 </div>
}
function Metrics({state:s}){
 const [index,set]=useState(0),[label,Icon,unit]=[['Steps',Footprints,''],['Water',Droplets,'L'],['Weight',Scale,'kg']][index]
 return <button className="metricH" title="Change metric" onClick={()=>set((index+1)%3)}><Icon/>{label} <b>{s.metric[index]||'—'} / {s.limits[index]} {unit}</b><ChevronRight/></button>
}
const Raw=memo(function Raw({html,cls}){return <div className={cls} dangerouslySetInnerHTML={{__html:html}}/>})
function panelTemplates(html){
 let doc=document.createElement('template');doc.innerHTML=html
 let panels=[]
 doc.content.querySelectorAll('.grid>div>section').forEach((s,i)=>{
  const id=[0,2,4,5,1,3][i],head=s.querySelector('h2')
  const detail=head.querySelector('small')?.textContent
  head.remove()
  panels[id]={cls:s.className,title:sectionNames[id],detail,html:s.innerHTML}
 })
 return panels
}
const foldKey='hayat.daily.collapsed.v1'
let folded=0
try{folded=Number(localStorage.getItem(foldKey))&63}catch{}
function HabitPanel({panel,id,closed,toggle}){
 const Icon=panelIcons[id]
 return <section data-panel={id} className={'cardH '+panel.cls}>
 <h2>
 <button type="button" className="foldH" aria-expanded={!closed} aria-controls={'dailyBody'+id} onClick={toggle}>
 <span className="panelBadge"><Icon/></span><span>{panel.title}</span>
 {panel.detail&&<small>{panel.detail}</small>}<ChevronDown className="caretH"/>
 </button>
 {id===1&&!closed&&<button className="end" onClick={()=>goals()} title="Enter actual amounts, including 0. Tap ✎ for notes.">Targets</button>}
 </h2>
 <div id={'dailyBody'+id} className="foldBody" inert={closed} aria-hidden={closed}>
 <div><Raw cls="panelContent" html={panel.html}/></div></div>
 </section>
}
function Daily({panels,state,serial}){
 const [mask,setMask]=useState(folded)
 const change=value=>{
  folded=value
  try{localStorage.setItem(foldKey,String(value))}catch{}
  setMask(value)
 }
 const [wide,setWide]=useState(()=>innerWidth>800)
 useEffect(()=>{let mq=matchMedia('(min-width:801px)'),f=()=>{if(mq.matches!==wide){setWide(mq.matches);requestAnimationFrame(()=>view(0))}};mq.addEventListener('change',f);return()=>mq.removeEventListener('change',f)},[wide])
 return <>
 <div className="sectionTitle"><h2>Daily routine</h2><Metrics state={state}/><button className="foldAll" onClick={()=>change(mask===63?0:63)}>{mask===63?'Expand all':'Collapse all'}</button><button onClick={()=>editLayout()}><PanelsTopLeft/>Edit layout</button></div>
 <div className="dayGrid">{[0,1].map(col=><div key={col} hidden={!!col&&!wide}>{state.order.filter((_,i)=>wide?i%2===col:col===0).map(id=><HabitPanel closed={!!(mask&(1<<id))} toggle={()=>change(mask^(1<<id))} key={serial+"-"+id} panel={panels[id]} id={id}/>)}</div>)}</div>
 </>
}
function PageTitle({state:s}){
 const [,title,Icon]=tabs.find(t=>t[0]===s.page)
 return <div className="pageH"><h1><Icon/>{title}</h1><button onClick={()=>calendar()}><CalendarDays/>{fmt(s.day,{day:'numeric',month:'short',year:'numeric'})}<ChevronDown/></button></div>
}
function App({state:s,pageData,serial}){
 return <>
 <Header state={s}/>
 <div className="layoutH">
 {s.page===0?<><Hero state={s}/><Scoreboard state={s}/></>:<PageTitle state={s}/>}
 {(s.page===0||s.page===3)&&<Dates state={s}/>}
 <div id="bodyArea" key={s.page}>{s.page===0?<Daily panels={pageData} state={s} serial={serial}/>:<Raw cls="moduleH" key={serial} html={pageData}/>}</div>
 <div className="footH"><button onClick={()=>connections()}><Link2/>Connections</button><button onClick={()=>settings()}><ArrowDownToLine/>Backup & restore</button><button onClick={()=>jumpToday()}><CalendarDays/>Today</button></div>
 <small id="statusLine"></small>
 </div>
 </>
}
const root=createRoot(document.getElementById('app'))
let pageData,serial=0
function render(){root.render(<App state={plannerSnapshot()} pageData={pageData} serial={serial}/>)}
window.hayatRefresh=()=>{if(pageData)render()}
window.hayatRender=html=>{
 serial++
 pageData=plannerSnapshot().page===0?panelTemplates(html):html
 flushSync(render)
}
view(0)
MizanSync.start()
