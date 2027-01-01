import {defineConfig} from 'vite'
import fs from 'node:fs'
export default defineConfig({
 base:'./',
 define:{'process.env.NODE_ENV':JSON.stringify('production')},
 build:{lib:{entry:'src/App.jsx',name:'Hayat',formats:['iife'],fileName:()=> 'app.js'},target:'es2020',minify:true,cssCodeSplit:false},
 plugins:[{name:'single-page',closeBundle(){
 const read=p=>fs.readFileSync(p,'utf8')
 let css=read('src/panels.css')+'\n'+read('src/design.css')
 for(let family of ['lora','manrope']){
  let bytes=fs.readFileSync('node_modules/@fontsource-variable/'+family+'/files/'+family+'-latin-wght-normal.woff2')
  css+='@font-face{font-family:'+family+';font-weight:400 800;font-display:swap;src:url(data:font/woff2;base64,'+bytes.toString('base64')+') format("woff2")}'
 }
 fs.writeFileSync('dist/index.html',`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#145d50"><link rel="manifest" href="./manifest.webmanifest?v=2"><link rel="icon" href="./icon-192.png?v=2"><link rel="apple-touch-icon" href="./icon-192.png?v=2"><title>Hayat Planner 2027</title><style>${css}</style></head><body><canvas aria-hidden="true" id="hayatIntro" style="position:fixed;inset:0;width:100%;height:100%;z-index:99999;background:#010806"></canvas><script>setTimeout(()=>document.getElementById('hayatIntro')?.remove(),3200);${read('src/splash.js')}</script><div id="app"></div><dialog id="box"></dialog><script>${read('node_modules/@supabase/supabase-js/dist/umd/supabase.js')}
</script><script>${read('src/planner.js')}</script><script>${read('dist/app.js').replaceAll('</script', '<'+String.fromCharCode(92)+'/script')}</script></body></html>`)
 }}]
})
