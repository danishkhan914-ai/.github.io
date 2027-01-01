import React,{memo} from 'react'

const range=n=>Array.from({length:n},(_,i)=>i)
const noise=i=>Math.abs(Math.sin(i*108.71)*5389)%1
function Tower({x,y,s=1}){
 return <g transform={`translate(${x} ${y}) scale(${s})`}>
  <path d="M-8 0L-5-115H5L8 0ZM-6-110L-11-118H11L6-110ZM-6-78L-12-85H12L6-78ZM-5-118V-137Q-3-142 0-159Q3-142 5-137V-118Z"/>
  <path d="M-1-122v-12m-2 43v-13M1-91v-14" stroke="#ffe4a3" strokeWidth="1.5"/><path d="M-11-118H11M-12-85H12M0-154V-165" stroke="currentColor" strokeWidth="1.8"/>
  <circle cy="-162" r="2" fill="#edc375"/>
 </g>
}
function Dome({x,y,s=1}){
 return <g transform={`translate(${x} ${y}) scale(${s})`}>
 <path d="M-47 0V-21H47V0ZM-50-21H50C58-61 16-65 0-91C-16-65-58-61-50-21Z"/>
 <path d="M-48-21C-54-55-17-65 0-90C-11-64-39-58-35-21Z" fill="#f4d588" opacity=".38"/>
 <path d="M0-90v-16m-53 85H53" stroke="currentColor" strokeWidth="3"/><circle cy="-96" r="3"/>
 <path d="M-2-115A6 6 0 1 0 6-108A6 6 0 0 1-2-115" fill="#e7ad57"/>
 {range(11).map(i=><path key={i} d="M-1.7 0V-10Q0-15 1.7-10V0Z" transform={'translate('+(i*8-40)+' -3)'} fill="#ffdf9a" opacity=".84"/>)}
 </g>
}
function Skyline(){
 return <g fill="currentColor">
 <Tower x={616} y={223} s={1.13}/><Tower x={806} y={221} s={1.21}/>
 <Tower x={653} y={218} s={.8}/><Tower x={767} y={223} s={.8}/>
 <Dome x={710} y={178} s={1.12}/><Dome x={629} y={195} s={.52}/><Dome x={790} y={195} s={.52}/>
 <path d="M560 230V203H598V189H650V174H770V189H822V201H855V231Z"/>
 {range(21).map(i=><path key={i} transform={`translate(${580+i*13} 220) scale(1 ${i>5&&i<15?1.36:.92})`} d="M-4 0V-18Q-4-22 0-25Q4-22 4-18V0Z" fill="#ffe0a2" opacity={i%3===0?.85:.42}/>)}
 </g>
}
function Grove({x,y,count,depth=1}){
 return <g transform={`translate(${x} ${y}) scale(${depth})`}>{range(count).map(i=><use key={i} href="#pineH" transform={`translate(${i*7} ${4*noise(i)}) scale(${.25+noise(i+9)})`}/>)}</g>
}
export default memo(function Horizon({night,phase,position}){
 let dusk=['dusk','golden','dawn'].includes(phase),sky=night?['#173248','#42657a','#edaf87']:dusk?['#a8d1ce','#ffddac','#ffb87e']:['#98d4d6','#f8ecc4','#ffd194']
 let x=370+position*182,y=148-Math.sin(Math.PI*position)*72
 return <svg className="scenery" viewBox="0 0 960 300" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">
 <defs>
 <linearGradient id="skyH" x2="0" y2="1">{sky.map((c,i)=><stop key={i} offset={[0,.54,1][i]} stopColor={c}/>)}</linearGradient>
 <linearGradient id="lakeH" x2="0" y2="1"><stop stopColor={night?'#659498':'#b9dad1'}/><stop offset="1" stopColor={night?'#1a4754':'#73afaa'}/></linearGradient>
 <radialGradient id="haloH"><stop stopColor="#fff7ce" stopOpacity=".93"/><stop offset="1" stopColor="#ffe8a3" stopOpacity="0"/></radialGradient>
 <path id="pineH" d="M0 0L1-6L-10-5L-3-14L-8-13L-2-23L-6-21L0-42L6-21L2-23L8-13L3-14L10-5L2-6L3 0Z"/>
 <g id="birdH"><path d="M-8-2Q-2-2 0 2Q1-3 8-5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" fill="none"/></g>
 </defs>
 <rect width="960" height="300" fill="url(#skyH)"/>
 {night&&range(65).map(i=><circle key={i} cx={noise(i)*950} cy={noise(i+17)*134} r={noise(i+6)*1.2} fill="#fffad9"/>)}
 <g transform={`translate(${x} ${y})`}><circle r="148" fill="url(#haloH)" opacity={night?.2:1}/>
 {night?<path fill="#fff7de" d="M10-28A30 30 0 1 0 31 14A30 30 0 0 1 10-28"/>:<circle r="37" fill="#fffce4"/>}</g>
 <g fill="#fff" opacity={night?.09:.35} className="drift">
 <path d="M164 71L315 59 286 68 420 68 324 74Z M742 52L890 40 840 51 966 49Z M300 120L486 110 439 119 541 119Z"/>
 </g>
 <g opacity={night?.5:1}>
 <path d="M0 180L129 117 177 134 248 95 286 117 305 115 371 158 453 141 510 153 562 115 579 122 648 86 714 126 817 92 952 107 960 235H0Z" fill="#a9beb0"/>
 <path d="M0 129L137 82 237 147 284 126 334 161 356 158 420 183 487 167 517 170 606 143 653 164 754 128 782 130 960 52V235H0Z" fill="#74a8a4"/>
 <path d="M0 109Q186 139 298 174T514 191Q604 164 706 182T960 97V226H0Z" fill="#478888"/>
 </g>
 <g color={night?'#152f3d':'#174f53'}><Skyline/></g>
 <path d="M0 189Q80 149 249 188T435 214Q519 202 584 207T730 215Q850 195 960 131V242H0Z" fill="#296967"/>
 <g fill="#296967"><Grove x={536} y={214} count={22} depth={.62}/><Grove x={803} y={203} count={27} depth={.74}/></g>
 <rect y="224" width="960" height="76" fill="url(#lakeH)"/>
 <g fill="#fff8cf">{range(58).map(i=><ellipse key={i} cx={x+144*(noise(i)-.5)} cy={225+noise(i+5)*74} rx={noise(i+4)*39} ry=".92" opacity={noise(i+8)*.75}/>)}</g>
 <g fill="#144e50"><path d="M0 300V176Q127 188 221 225L410 246 299 253 456 300ZM960 300H670L597 285 765 267 713 251 817 233 960 175Z"/><Grove x={785} y={240} count={23} depth={1.25}/><Grove x={128} y={231} count={19}/></g>
 <g fill="#0b353b"><path d="M960 161V300H680L816 268Z"/><Grove x={828} y={274} count={13} depth={1.96}/><use href="#pineH" transform="translate(938 243) scale(4.6)"/><use href="#pineH" transform="translate(889 253) scale(2.9)"/></g>
 <g color={night?'#cce4e4':'#315856'} className="flock">{[[340,66,1],[373,49,.76],[352,39,.52],[539,84,.68],[563,72,.9],[527,62,.47]].map(([a,b,s],i)=><use key={i} href="#birdH" transform={`translate(${a} ${b}) scale(${s})`}/>)}</g>
 </svg>
})
