const MizanSync=(()=>{
 const url='https://uxyxgsxpurukzqaduopc.supabase.co', key='sb_publishable_EZAtHnJ9oST5N4Cqsaw3bA_CwqOw50L'
 const table='mizan_2027', get=id=>document.getElementById(id)
 let client,user,channel,rev=null,dirty=false,conflict=null,working=false,again=false,timer,epoch=0,active=false,notice='',loading=false
 const dataKey=()=>user&&active?'mizan27:'+user.id:'mizan27'
 const accountOpen=()=>box.open&&get('syncNotice')
 function status(text){
  notice=text
  for(let id of ['syncNotice','syncState'])if(get(id))get(id).textContent=text
  window.hayatStatus?.(text,!!user);if(get('syncTitle'))get('syncTitle').textContent=user?'My account':'Email sign-in'
 }
 function persist(){
  const raw=JSON.stringify(db)
  if(active){
   localStorage.setItem(dataKey(),JSON.stringify({raw,rev,dirty:true}))
   dirty=true;status('Saved locally · sync pending');schedule()
  }else localStorage.mizan27=raw
 }
 function schedule(ms=950){clearTimeout(timer);timer=setTimeout(run,ms)}
 function summary(raw){
  let x=parseBackup(raw)
  return recordedDays(x).length+' days · '+(x.ledger||[]).length+' transactions · '+(x.projects||[]).length+' ideas'
 }
 function panel(){
  let html='<p id="syncNotice" role="status">'+esc(notice)+'</p>'
  if(!url)html+='<p>Email sync is awaiting the site owner’s Supabase connection. Entries stay in this browser.</p>'
  else if(!client)html+='<button class="monthly" onclick="MizanSync.start()">Retry connection</button>'
  else if(!user)html+='<form id="syncForm"><label>Email<input name="email" type="email" required autocomplete="email"></label><label>Password<input name="pass" type="password" required minlength="8" autocomplete="current-password" placeholder="8+ characters"></label><button type="submit" class="monthly active">Sign in</button><button type="submit" value="new" class="monthly">Create account</button></form><small>First time? Create an account with your Supabase team email and a new planner password. Confirm the email, then return here and sign in on both devices. Sign in only on trusted devices.</small>'
  else{
   html+='<b style="overflow-wrap:anywhere">'+esc(user.email)+'</b>'
   if(conflict){
    html+='<p>Choose one copy. Entries include your private journal, health and finances. Copies are not merged.</p><p>Device · '+summary(JSON.stringify(db))+'</p>'
    if(conflict.row)html+='<p>Account · '+summary(conflict.row.payload)+'<br>'+esc(new Date(conflict.row.updated_at).toLocaleString())+'</p><button class="monthly active" onclick="MizanSync.choose(false)">Open account copy</button><button class="monthly" onclick="MizanSync.other()">Download account backup</button>'
    html+='<button class="monthly" onclick="MizanSync.choose(true)">'+(conflict.row?'Replace account with device copy':'Save this planner to my account')+'</button>'
   }else html+='<button class="monthly active" onclick="MizanSync.run()">Sync now</button>'
   html+='<button class="monthly" onclick="MizanSync.logout()">Sign out</button><small>Sign out removes this account’s cache. Original guest entries remain on this device.</small>'
  }
  showPanel('Account & sync',html+'<button class="monthly" onclick="backup()">Download device backup</button>')
  if(get('syncForm'))get('syncForm').onsubmit=auth
 }
 async function auth(e){
  e.preventDefault()
  let f=e.target,signup=e.submitter?.value==='new'
  if(f.dataset.sent)return
  f.dataset.sent='1';status('Connecting…')
  try{
   let args={email:f.elements.email.value.trim(),password:f.elements.pass.value}
   let res=signup?await client.auth.signUp({...args,options:{emailRedirectTo:'https://danishkhan914-ai.github.io/.github.io/'}}):await client.auth.signInWithPassword(args)
   if(res.error)throw res.error
   f.elements.pass.value=''
   if(!res.data.session)status('Check your inbox to confirm your email, then sign in here.')
   else connect(res.data.session.user)
  }catch(err){status(err.message||'Sign-in failed. Try again.')}
  finally{delete f.dataset.sent}
 }
 function switchTo(raw){
  let old=db
  try{db=parseBackup(raw);migrateExtras();applyLook();view(mode)}
  catch(e){db=old;applyLook();view(mode);throw e}
 }
 function connect(u){
  if(!u||user?.id===u.id)return
  if(user){location.reload();return}
  user=u;epoch++
  try{
   let c=JSON.parse(localStorage.getItem('mizan27:'+u.id)||'null')
   if(c){switchTo(c.raw);active=true;rev=c.rev;dirty=c.dirty;status(c.dirty?'Pending changes':'Checking account…')}
  }catch{status('Local account data unavailable. Review account copy.')}
  channel=client.channel('planner-'+u.id).on('postgres_changes',{event:'*',schema:'public',table,filter:'owner_id=eq.'+u.id},()=>schedule(250)).subscribe()
  run()
 }
 function accept(raw,version){
  localStorage.setItem('mizan27:'+user.id,JSON.stringify({raw,rev:version,dirty:false}))
  active=true;rev=version;dirty=false;conflict=null
 }
 function review(row){
  if(row)parseBackup(row.payload)
  conflict={row,local:JSON.stringify(db)}
  status('Choose a copy · sync paused')
  if(!box.open||accountOpen())panel()
 }
 function other(){if(conflict?.row)downloadText('Hayat-Planner-2027-account.json',conflict.row.payload,'application/json')}
 function choose(upload){
  if(!conflict||working)return
  if(conflict.row&&!confirm(upload?'Replace your entire account copy with this device’s data?':'Load your account copy instead of the current planner?'))return
  run(upload)
 }
 async function run(choice=null){
  if(!user||!client)return
  if(working){again=true;return}
  if(conflict&&choice===null)return
  working=true
  let ticket=epoch,id=user.id,first=!active,prior=conflict
  try{
   let {data:row,error}=await client.from(table).select('*').eq('owner_id',id).maybeSingle()
   if(ticket!==epoch)return
   if(error)throw error
   let raw=JSON.stringify(db),version=row?.revision||null
   if(choice!==null){
    if(!prior||prior.local!==raw||(prior.row?.revision||null)!==version)return review(row)
    if(!choice&&row){
     localStorage.setItem('mizanUndo:'+id,raw);previousCopy=active?raw:null
     switchTo(row.payload);accept(row.payload,version)
    }
   }else if(!active){
    if(row&&row.payload===raw)accept(raw,version)
    else if(row&&!localStorage.mizan27&&!box.open){switchTo(row.payload);accept(row.payload,version)}
    else return review(row)
   }else if(version!==rev){
    if(row&&row.payload===raw)accept(raw,version)
    else if(dirty||!row)return review(row)
    else if((box.open&&!accountOpen())||['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName)){status('Update waiting · finish editing');schedule(3000);return}
    else{switchTo(row.payload);accept(row.payload,version)}
   }
   if(choice===true||dirty){
    parseBackup(raw)
    let q=client.from(table)
    let res=await (row?q.update({payload:raw}).eq('owner_id',id).eq('revision',version):q.insert({payload:raw})).select('revision').maybeSingle()
    if(ticket!==epoch)return
    if(res.error&&res.error.code!=='23505')throw res.error
    if(!res.data){conflict=null;status('Account changed · checking again');again=true;return}
    accept(raw,res.data.revision)
    if(raw!==JSON.stringify(db))persist()
   }
   if(!dirty)status('Synced · '+new Date().toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'}))
   if(choice!==null&&accountOpen())box.close()
  }catch(e){if(ticket===epoch)status('Sync paused · check connection and retry')}
  finally{
   if(ticket===epoch){
    working=false
    if((first||choice!==null)&&accountOpen())panel()
    if(again){again=false;schedule(350)}
   }
  }
 }
 async function logout(){
  if(working){status('Please wait for sync to finish');return}
  if(dirty){status('Unsynced changes · sync or download a backup before signing out');if(!confirm('Discard unsynced account changes on this device and sign out?'))return}
  const id=user.id
  epoch++;clearTimeout(timer)
  dirty=false;let result=await client.auth.signOut({scope:'local'})
  if(result.error){status('Sign-out failed · retry');return}
  localStorage.removeItem('mizan27:'+id);localStorage.removeItem('mizanUndo:'+id);location.reload()
 }
 async function start(){
  if(!url||loading||client)return
  loading=true
  try{
   client=window.supabase.createClient(url,key,{auth:{flowType:'pkce',storageKey:'mizan-session',detectSessionInUrl:false}})
   client.auth.onAuthStateChange((event,session)=>{
    if(event==='SIGNED_OUT'&&user){epoch++;if(!dirty){localStorage.removeItem('mizan27:'+user.id);localStorage.removeItem('mizanUndo:'+user.id)}location.reload()}
    else if(session?.user)setTimeout(()=>connect(session.user),0)
   })
   status('Saved on device')
   if(accountOpen())panel()
   window.addEventListener('online',()=>schedule())
   window.addEventListener('focus',()=>schedule())
   setInterval(()=>{if(user&&!document.hidden&&!working&&!conflict)run()},60000)
  }catch{status('Offline · tap to retry')}
  finally{loading=false}
 }
 return {panel,persist,start,run,logout,choose,other}
})()

const paths=['M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12Z','M2 20h20M3 16h18M7 16a5 5 0 0 1 10 0M12 2v5M4 7l2 2M20 7l-2 2','M12 7a5 5 0 1 0 .01 0M12 1v2M12 21v2M1 12h2M21 12h2M4 4l2 2M18 18l2 2M4 20l2-2M18 6l2-2','M2 18h20M6 21h12M6 18a6 6 0 0 1 12 0M12 2v6m-3-3 3 3 3-3M4 9l2 2M20 9l-2 2','M12 21C-10 7 6-3 12 7C18-3 34 7 12 21ZM3 13h5l2-3 3 6 2-3h6','M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5Q17 3 12 6v14','M2 5h14v14H2ZM16 10l6-4v12l-6-4','M3 5h18v16H3ZM3 10h18M8 3v4M16 3v4','M4 6h16M4 12h16M4 18h16M9 4v4M15 10v4M8 16v4','M15 6l-6 6 6 6','M9 6l6 6-6 6','M4 20v-6M11 20V4M18 20V9']
const icon=n=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[n]+'"/></svg>'
let warned=false,cached;try{cached=JSON.parse(localStorage.mizan27||'null')}catch{statusLine.textContent='Storage unavailable · Download a backup before closing'}
let db=cached||{days:{},habits:[],goal:70}
const prayers=['Fajr','Dhuhr','Asr','Maghrib','Isha'], metrics=['Weight (kg)','Steps','Sleep (h)','Water (L)','Strength (min)','Intake (kcal)','Cycling (km)','Protein (g)','Screen (h)','Total burn','Active burn','YouTube (min)','Showers','Added sugar (g)','Fast food (servings)','After 6 PM (meals)','Audiobook (min)'],tasks=['Research & ideas','Write script','Shoot video','Edit video','Publish'],date=i=>new Date(2027,0,i+1,12),fmt=(i,o)=>date(i).toLocaleDateString('en-GB',o),key=i=>fmt(i,{year:'numeric',month:'2-digit',day:'2-digit'}).split('/').reverse().join('-'),esc=x=>String(x??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;')
function istDay(ms=Date.now()){return Math.max(0,Math.min(364,Math.floor((ms+19800000-Date.UTC(2027,0,1))/86400000)))}
function refreshDay(){
 const next=istDay()
 if(next===today||box.open||['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName))return
 let follow=d===today;today=next;if(db.rotateLook)applyLook();if(follow){d=next;view(mode)}
}
setInterval(refreshDay,15000)
document.addEventListener('visibilitychange',refreshDay)
function salah(i){
 const rad=Math.PI/180,lat=28.8014*rad,lon=79.0284,day=Date.UTC(2027,0,i+1)/86400000-10957.5
 function event(angle,sign){
 let time=12
 for(let k=0;k<3;k++){
 let n=day+(time-5.5)/24,g=(357.529+.98560028*n)*rad,q=(280.459+.98564736*n)*rad,L=q+rad*(1.915*Math.sin(g)+.020*Math.sin(2*g)),e=(23.439-.00000036*n)*rad
 let decl=Math.asin(Math.sin(e)*Math.sin(L)),ra=Math.atan2(Math.cos(e)*Math.sin(L),Math.cos(L)),eq=Math.atan2(Math.sin(q-ra),Math.cos(q-ra))/rad
 let alt=angle===null?Math.atan(1/((db.standardAsr?1:2)+Math.tan(Math.abs(lat-decl)))):angle*rad
 let arc=sign?Math.acos((Math.sin(alt)-Math.sin(lat)*Math.sin(decl))/(Math.cos(lat)*Math.cos(decl)))/rad:0
 time=17.5+(sign*arc-lon-eq)/15
 }
 return Math.round(time*60)
 }
 return [event(-18,-1),event(0,0)+1,event(null,1),event(-.833,1),event(-18,1),event(-.833,-1)]
}
function clock(v){return (Math.floor(v/60)%12||12)+':'+String(v%60).padStart(2,'0')+' '+(v>=720?'PM':'AM')}
function timingInfo(){
modal('Rampur · Uttar Pradesh','<p>Local prayer start estimates in IST, calculated offline for each date. Karachi method, Fajr and Isha at 18°. Dhuhr includes one minute after solar noon.</p><label>Asr calculation<select onchange="db.standardAsr=this.value===\x271\x27;save();view(0)"><option value="2">Hanafi</option><option value="1" '+(db.standardAsr?'selected':'')+'>Standard</option></select></label><p>Check your masjid for local azaan, jamaat and Jumuah times.</p><button class="active" onclick="box.close()">Done</button>')
}
function noteBtn(k){return '<button title="Add or edit note" class="memo '+(r['memo'+k]?'written':'')+'" aria-label="Note for '+esc(typeof k==='number'?names[k]:'habit')+'" onclick="editMemo(this.dataset.key)" data-key="'+k+'">✎</button>'}
function editMemo(k){let field='memo'+k;modal('Daily note','<form><label>'+esc(names[k]||prayers[Number(k.replace('prayer',''))]||db.custom?.find(h=>'custom'+h.id===k)?.name||'Extra habit')+'<textarea autofocus maxlength="500" rows="4" placeholder="Write details…">'+esc(r[field])+'</textarea></label><button class="active">Save note</button></form>');box.querySelector('form').onsubmit=e=>{e.preventDefault();r[field]=e.target.elements[0].value.trim();save();box.close();view(0)}}
const surahs=[[1, "Al-Fatihah", [["بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ", "Allah ke naam se, jo nihayat meherban, baar baar reham farmane wala hai.", "In the name of Allah, the Most Compassionate, the Merciful."], ["ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَـٰلَمِينَ", "Saari tareef Allah ke liye hai, jo tamaam jahaanon ka Rabb hai.", "All praise belongs to Allah, Lord of all worlds,"], ["ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ", "Jo nihayat meherban, baar baar reham farmane wala hai.", "the Most Compassionate, the Merciful,"], ["مَـٰلِكِ يَوْمِ ٱلدِّينِ", "Badle ke din ka Maalik hai.", "Master of the Day of Recompense."], ["إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ", "Hum sirf Teri ibaadat karte hain aur sirf Tujh se madad maangte hain.", "You alone we worship, and You alone we ask for help."], ["ٱهْدِنَا ٱلصِّرَٰطَ ٱلْمُسْتَقِيمَ", "Hamein seedhi raah dikha.", "Guide us along the straight path,"], ["صِرَٰطَ ٱلَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ ٱلْمَغْضُوبِ عَلَيْهِمْ وَلَا ٱلضَّآلِّينَ", "Un logon ki raah jin par Tu ne inaam farmaya, unki nahin jin par ghazab hua, aur na gumraahon ki.", "the path of those You have favoured, away from those who incurred wrath and those who went astray."]]], [93, "Ad-Duha", [["وَٱلضُّحَىٰ", "Chaasht ke waqt ki qasam,", "By the morning brightness,"], ["وَٱلَّيْلِ إِذَا سَجَىٰ", "Aur raat ki jab woh chha kar pur-sukoon ho jaaye.", "and by the night when it falls still,"], ["مَا وَدَّعَكَ رَبُّكَ وَمَا قَلَىٰ", "Aap ke Rabb ne na aap ko chhoda hai aur na aap se naraaz hua hai.", "your Lord has neither abandoned you nor grown displeased with you."], ["وَلَلْـَٔاخِرَةُ خَيْرٌ لَّكَ مِنَ ٱلْأُولَىٰ", "Yaqeenan aakhirat aap ke liye duniya se behtar hai.", "The life to come is better for you than this one."], ["وَلَسَوْفَ يُعْطِيكَ رَبُّكَ فَتَرْضَىٰٓ", "Aap ka Rabb aap ko itna dega ke aap raazi ho jaayenge.", "Your Lord will give you until you are content."], ["أَلَمْ يَجِدْكَ يَتِيمًا فَـَٔاوَىٰ", "Kya Us ne aap ko yateem paaya aur panaah di?", "Did He not find you an orphan and shelter you?"], ["وَوَجَدَكَ ضَآلًّا فَهَدَىٰ", "Aur aap ko raah se nawaaqif paaya to raah dikhaayi.", "He found you unaware of the way and guided you."], ["وَوَجَدَكَ عَآئِلًا فَأَغْنَىٰ", "Aur aap ko zarooratmand paaya to be-niyaaz kar diya.", "He found you in need and gave you enough."], ["فَأَمَّا ٱلْيَتِيمَ فَلَا تَقْهَرْ", "To yateem par sakhti na karein.", "So do not oppress the orphan."], ["وَأَمَّا ٱلسَّآئِلَ فَلَا تَنْهَرْ", "Aur maangne wale ko na jhidkein.", "Do not scold the one who asks."], ["وَأَمَّا بِنِعْمَةِ رَبِّكَ فَحَدِّثْ", "Aur apne Rabb ki ne'mat ka zikr karein.", "And speak of your Lord’s blessings."]]], [94, "Ash-Sharh", [["أَلَمْ نَشْرَحْ لَكَ صَدْرَكَ", "Kya Hum ne aap ka seena aap ke liye khol nahin diya?", "Have We not opened your heart for you,"], ["وَوَضَعْنَا عَنكَ وِزْرَكَ", "Aur aap se aap ka bojh utaar diya,", "and lifted from you the burden"], ["ٱلَّذِىٓ أَنقَضَ ظَهْرَكَ", "Jis ne aap ki kamar jhuka di thi?", "that weighed so heavily on your back?"], ["وَرَفَعْنَا لَكَ ذِكْرَكَ", "Aur Hum ne aap ke zikr ko buland kiya.", "And We raised your renown."], ["فَإِنَّ مَعَ ٱلْعُسْرِ يُسْرًا", "Pas mushkil ke saath aasaani hai.", "Surely ease accompanies hardship."], ["إِنَّ مَعَ ٱلْعُسْرِ يُسْرًا", "Beshak mushkil ke saath aasaani hai.", "Indeed, ease accompanies hardship."], ["فَإِذَا فَرَغْتَ فَٱنصَبْ", "To jab aap faarigh hon, ibaadat mein mehnat karein.", "When you are free, devote yourself to worship,"], ["وَإِلَىٰ رَبِّكَ فَٱرْغَب", "Aur apne Rabb hi ki taraf dil lagaayein.", "and turn your longing to your Lord alone."]]], [97, "Al-Qadr", [["إِنَّآ أَنزَلْنَـٰهُ فِى لَيْلَةِ ٱلْقَدْرِ", "Beshak Hum ne Qur'an ko Shab-e-Qadr mein naazil kiya.", "We sent the Quran down on the Night of Decree."], ["وَمَآ أَدْرَىٰكَ مَا لَيْلَةُ ٱلْقَدْرِ", "Aur aap kya jaanein ke Shab-e-Qadr kya hai?", "What can make you grasp what the Night of Decree is?"], ["لَيْلَةُ ٱلْقَدْرِ خَيْرٌ مِّنْ أَلْفِ شَهْرٍ", "Shab-e-Qadr hazaar maheenon se behtar hai.", "The Night of Decree is better than a thousand months."], ["تَنَزَّلُ ٱلْمَلَـٰٓئِكَةُ وَٱلرُّوحُ فِيهَا بِإِذْنِ رَبِّهِم مِّن كُلِّ أَمْرٍ", "Is raat farishte aur Rooh apne Rabb ke hukm se har kaam ke liye utarte hain.", "On it the angels and the Spirit descend by their Lord’s permission for every matter."], ["سَلَـٰمٌ هِىَ حَتَّىٰ مَطْلَعِ ٱلْفَجْرِ", "Yeh raat fajr ke tuloo tak salaamati hi salaamati hai.", "It is peace until dawn breaks."]]], [99, "Az-Zalzalah", [["إِذَا زُلْزِلَتِ ٱلْأَرْضُ زِلْزَالَهَا", "Jab zameen apne zabardast zalzale se hila di jaayegi,", "When the earth is shaken by its mighty quake,"], ["وَأَخْرَجَتِ ٱلْأَرْضُ أَثْقَالَهَا", "Aur zameen apne bojh baahar nikaal degi,", "and casts out its burdens,"], ["وَقَالَ ٱلْإِنسَـٰنُ مَا لَهَا", "Aur insaan kahega ke ise kya hua?", "and people ask, “What has happened to it?”"], ["يَوْمَئِذٍ تُحَدِّثُ أَخْبَارَهَا", "Us din woh apni khabrein sunaayegi,", "that day it will tell its news,"], ["بِأَنَّ رَبَّكَ أَوْحَىٰ لَهَا", "Kyunki aap ke Rabb ne use hukm diya hoga.", "for your Lord will have instructed it."], ["يَوْمَئِذٍ يَصْدُرُ ٱلنَّاسُ أَشْتَاتًا لِّيُرَوْا۟ أَعْمَـٰلَهُمْ", "Us din log alag alag lautenge taaki unke aamaal unhein dikhaaye jaayen.", "That day people will go forth in groups to be shown their deeds."], ["فَمَن يَعْمَلْ مِثْقَالَ ذَرَّةٍ خَيْرًا يَرَهُۥ", "Jis ne zarra bhar bhalaai ki hogi, woh use dekh lega.", "Whoever did even a speck of good will see it."], ["وَمَن يَعْمَلْ مِثْقَالَ ذَرَّةٍ شَرًّا يَرَهُۥ", "Aur jis ne zarra bhar buraai ki hogi, woh bhi use dekh lega.", "Whoever did even a speck of evil will see it."]]], [101, "Al-Qari'ah", [["ٱلْقَارِعَةُ", "Woh dil dehla dene wali aafat!", "The shattering calamity!"], ["مَا ٱلْقَارِعَةُ", "Kya hai woh dil dehla dene wali aafat?", "What is the shattering calamity?"], ["وَمَآ أَدْرَىٰكَ مَا ٱلْقَارِعَةُ", "Aur aap kya jaanein woh dil dehla dene wali aafat kya hai?", "What can make you grasp what it is?"], ["يَوْمَ يَكُونُ ٱلنَّاسُ كَٱلْفَرَاشِ ٱلْمَبْثُوثِ", "Us din log bikhre hue patangon jaise honge.", "That day people will be like scattered moths,"], ["وَتَكُونُ ٱلْجِبَالُ كَٱلْعِهْنِ ٱلْمَنفُوشِ", "Aur pahaad dhuni hui rangeen oon jaise honge.", "and mountains like fluffed wool of many colours."], ["فَأَمَّا مَن ثَقُلَتْ مَوَٰزِينُهُۥ", "Phir jis ke aamaal ka palra bhaari hoga,", "Those whose scales weigh heavy"], ["فَهُوَ فِى عِيشَةٍ رَّاضِيَةٍ", "Woh pasandeeda zindagi mein hoga.", "will enjoy a life of contentment."], ["وَأَمَّا مَنْ خَفَّتْ مَوَٰزِينُهُۥ", "Aur jis ke aamaal ka palra halka hoga,", "But those whose scales weigh light"], ["فَأُمُّهُۥ هَاوِيَةٌ", "Us ka thikaana Haawiyah hoga.", "will have the abyss as their home."], ["وَمَآ أَدْرَىٰكَ مَا هِيَهْ", "Aur aap kya jaanein woh kya hai?", "What can make you grasp what that is?"], ["نَارٌ حَامِيَةٌۢ", "Bhadakti hui aag.", "A blazing fire."]]], [102, "At-Takathur", [["أَلْهَىٰكُمُ ٱلتَّكَاثُرُ", "Zyaada se zyaada haasil karne ki hod ne tumhein ghaafil rakha,", "Rivalry for more has distracted you"], ["حَتَّىٰ زُرْتُمُ ٱلْمَقَابِرَ", "Yahaan tak ke tum qabron tak ja pahunche.", "until you reached the graves."], ["كَلَّا سَوْفَ تَعْلَمُونَ", "Hargiz nahin! Jald tum jaan loge.", "No indeed! You will soon know."], ["ثُمَّ كَلَّا سَوْفَ تَعْلَمُونَ", "Phir hargiz nahin! Jald tum jaan loge.", "Again, no! You will soon know."], ["كَلَّا لَوْ تَعْلَمُونَ عِلْمَ ٱلْيَقِينِ", "Hargiz nahin! Kaash tum yaqeen ke saath jaante.", "No! If only you knew with certainty."], ["لَتَرَوُنَّ ٱلْجَحِيمَ", "Tum zaroor Jahannam ko dekhoge.", "You will surely see Hell."], ["ثُمَّ لَتَرَوُنَّهَا عَيْنَ ٱلْيَقِينِ", "Phir use apni aankhon se yaqeenan dekhoge.", "Then you will see it with your own eyes, beyond all doubt."], ["ثُمَّ لَتُسْـَٔلُنَّ يَوْمَئِذٍ عَنِ ٱلنَّعِيمِ", "Phir us din tum se ne'maton ke baare mein zaroor poochha jaayega.", "Then, on that day, you will be questioned about the blessings you enjoyed."]]], [103, "Al-'Asr", [["وَٱلْعَصْرِ", "Zamaane ki qasam!", "By time,"], ["إِنَّ ٱلْإِنسَـٰنَ لَفِى خُسْرٍ", "Beshak insaan nuqsaan mein hai,", "humanity is truly at a loss,"], ["إِلَّا ٱلَّذِينَ ءَامَنُوا۟ وَعَمِلُوا۟ ٱلصَّـٰلِحَـٰتِ وَتَوَاصَوْا۟ بِٱلْحَقِّ وَتَوَاصَوْا۟ بِٱلصَّبْرِ", "Siwaaye unke jo imaan laaye, nek kaam kiye, aur ek doosre ko haq aur sabr ki naseehat ki.", "except those who believe, do good, and urge one another to uphold truth and persevere."]]], [104, "Al-Humazah", [["وَيْلٌ لِّكُلِّ هُمَزَةٍ لُّمَزَةٍ", "Har taana dene aur aib nikaalne wale ke liye tabaahi hai,", "Woe to every slanderer and fault-finder"], ["ٱلَّذِى جَمَعَ مَالًا وَعَدَّدَهُۥ", "Jo maal jama karta aur use gin gin kar rakhta hai.", "who gathers wealth and keeps counting it,"], ["يَحْسَبُ أَنَّ مَالَهُۥٓ أَخْلَدَهُۥ", "Woh samajhta hai ke us ka maal use hamesha zinda rakhega.", "thinking that wealth will make him live forever."], ["كَلَّا ۖ لَيُنۢبَذَنَّ فِى ٱلْحُطَمَةِ", "Hargiz nahin! Woh zaroor Hutamah mein phenk diya jaayega.", "No! He will be thrown into the Crusher."], ["وَمَآ أَدْرَىٰكَ مَا ٱلْحُطَمَةُ", "Aur aap kya jaanein Hutamah kya hai?", "What can make you grasp what the Crusher is?"], ["نَارُ ٱللَّهِ ٱلْمُوقَدَةُ", "Allah ki bhadkaayi hui aag,", "It is Allah’s kindled fire"], ["ٱلَّتِى تَطَّلِعُ عَلَى ٱلْأَفْـِٔدَةِ", "Jo dilon tak ja pahunchti hai.", "that reaches into hearts."], ["إِنَّهَا عَلَيْهِم مُّؤْصَدَةٌ", "Woh un par band kar di jaayegi,", "It will close in over them"], ["فِى عَمَدٍ مُّمَدَّدَةٍۭ", "Lambe lambe sutoonon mein.", "amid towering columns."]]], [105, "Al-Fil", [["أَلَمْ تَرَ كَيْفَ فَعَلَ رَبُّكَ بِأَصْحَـٰبِ ٱلْفِيلِ", "Kya aap ne nahin dekha ke aap ke Rabb ne haathi waalon ke saath kya kiya?", "Have you considered how your Lord dealt with the army of the elephant?"], ["أَلَمْ يَجْعَلْ كَيْدَهُمْ فِى تَضْلِيلٍ", "Kya Us ne unki chaal nakaam nahin kar di?", "Did He not cause their scheme to fail?"], ["وَأَرْسَلَ عَلَيْهِمْ طَيْرًا أَبَابِيلَ", "Aur un par jhund ke jhund parinde bheje,", "He sent flocks of birds against them,"], ["تَرْمِيهِم بِحِجَارَةٍ مِّن سِجِّيلٍ", "Jo un par paki mitti ke patthar phenkte the.", "pelting them with stones of baked clay,"], ["فَجَعَلَهُمْ كَعَصْفٍ مَّأْكُولٍۭ", "Phir unhein khaaye hue bhoose jaisa kar diya.", "leaving them like chewed straw."]]], [106, "Quraysh", [["لِإِيلَـٰفِ قُرَيْشٍ", "Quraysh ko maanoos karne ki khaatir,", "For the security and familiarity enjoyed by Quraysh,"], ["إِۦلَـٰفِهِمْ رِحْلَةَ ٱلشِّتَآءِ وَٱلصَّيْفِ", "Unhein sardi aur garmi ke safar se maanoos karne ki khaatir,", "their accustomed journeys in winter and summer,"], ["فَلْيَعْبُدُوا۟ رَبَّ هَـٰذَا ٱلْبَيْتِ", "Unhein chaahiye ke is Ghar ke Rabb ki ibaadat karein,", "let them worship the Lord of this House,"], ["ٱلَّذِىٓ أَطْعَمَهُم مِّن جُوعٍ وَءَامَنَهُم مِّنْ خَوْفٍۭ", "Jis ne unhein bhook mein khaana diya aur khauf se aman diya.", "who fed them in hunger and gave them safety from fear."]]], [107, "Al-Ma'un", [["أَرَءَيْتَ ٱلَّذِى يُكَذِّبُ بِٱلدِّينِ", "Kya aap ne us shakhs ko dekha jo jaza aur saza ko jhutlaata hai?", "Have you seen the one who denies the Reckoning?"], ["فَذَٰلِكَ ٱلَّذِى يَدُعُّ ٱلْيَتِيمَ", "Wahi hai jo yateem ko dhakke deta hai,", "That is the one who pushes away the orphan"], ["وَلَا يَحُضُّ عَلَىٰ طَعَامِ ٱلْمِسْكِينِ", "Aur miskeen ko khaana khilaane ki targhib nahin deta.", "and does not encourage feeding the needy."], ["فَوَيْلٌ لِّلْمُصَلِّينَ", "To aise namaaziyon ke liye tabaahi hai,", "So woe to those who pray"], ["ٱلَّذِينَ هُمْ عَن صَلَاتِهِمْ سَاهُونَ", "Jo apni namaaz se ghaafil hain,", "yet neglect their prayers,"], ["ٱلَّذِينَ هُمْ يُرَآءُونَ", "Jo dikhaawa karte hain,", "who act to be seen"], ["وَيَمْنَعُونَ ٱلْمَاعُونَ", "Aur maamooli madad bhi rok lete hain.", "and withhold even small kindnesses."]]], [108, "Al-Kawthar", [["إِنَّآ أَعْطَيْنَـٰكَ ٱلْكَوْثَرَ", "Beshak Hum ne aap ko Kausar ata ki.", "We have given you abundant good, Al-Kawthar."], ["فَصَلِّ لِرَبِّكَ وَٱنْحَرْ", "Pas apne Rabb ke liye namaaz padhein aur qurbaani karein.", "So pray to your Lord and offer sacrifice."], ["إِنَّ شَانِئَكَ هُوَ ٱلْأَبْتَرُ", "Yaqeenan aap se bughz rakhne wala hi be-naam-o-nishaan rahega.", "It is the one who hates you who will be cut off."]]], [109, "Al-Kafirun", [["قُلْ يَـٰٓأَيُّهَا ٱلْكَـٰفِرُونَ", "Keh dijiye, ai kaafiro,", "Say, “O disbelievers,"], ["لَآ أَعْبُدُ مَا تَعْبُدُونَ", "Main unki ibaadat nahin karta jin ki tum ibaadat karte ho.", "I do not worship what you worship,"], ["وَلَآ أَنتُمْ عَـٰبِدُونَ مَآ أَعْبُدُ", "Aur tum Us ki ibaadat nahin karte jis ki main ibaadat karta hoon.", "and you do not worship the One I worship."], ["وَلَآ أَنَا۠ عَابِدٌ مَّا عَبَدتُّمْ", "Aur main unki ibaadat karne wala nahin jin ki tum ne ibaadat ki hai.", "I will not worship what you have worshipped,"], ["وَلَآ أَنتُمْ عَـٰبِدُونَ مَآ أَعْبُدُ", "Aur tum Us ki ibaadat karne wale nahin jis ki main ibaadat karta hoon.", "nor will you worship the One I worship."], ["لَكُمْ دِينُكُمْ وَلِىَ دِينِ", "Tumhaare liye tumhaara deen aur mere liye mera deen.", "You have your faith, and I have mine.”"]]], [110, "An-Nasr", [["إِذَا جَآءَ نَصْرُ ٱللَّهِ وَٱلْفَتْحُ", "Jab Allah ki madad aur fatah aa jaaye,", "When Allah’s help and victory arrive,"], ["وَرَأَيْتَ ٱلنَّاسَ يَدْخُلُونَ فِى دِينِ ٱللَّهِ أَفْوَاجًا", "Aur aap logon ko giroh dar giroh Allah ke deen mein daakhil hote dekhein,", "and you see people entering Allah’s religion in crowds,"], ["فَسَبِّحْ بِحَمْدِ رَبِّكَ وَٱسْتَغْفِرْهُ ۚ إِنَّهُۥ كَانَ تَوَّابًۢا", "To apne Rabb ki tareef ke saath Us ki tasbeeh karein aur Us se maghfirat maangein. Beshak Woh bahut tauba qubool karne wala hai.", "glorify your Lord with praise and ask His forgiveness. He continually accepts repentance."]]], [111, "Al-Masad", [["تَبَّتْ يَدَآ أَبِى لَهَبٍ وَتَبَّ", "Abu Lahab ke dono haath tabaah hon, aur woh tabaah hua.", "May the hands of Abu Lahab perish, and he has perished."], ["مَآ أَغْنَىٰ عَنْهُ مَالُهُۥ وَمَا كَسَبَ", "Us ka maal aur us ki kamaai us ke kaam na aayi.", "His wealth and earnings did him no good."], ["سَيَصْلَىٰ نَارًا ذَاتَ لَهَبٍ", "Woh jald bhadakti hui aag mein daakhil hoga,", "He will enter a flaming fire,"], ["وَٱمْرَأَتُهُۥ حَمَّالَةَ ٱلْحَطَبِ", "Aur us ki biwi bhi, jo lakdiyaan uthaane wali hai.", "as will his wife, the carrier of firewood,"], ["فِى جِيدِهَا حَبْلٌ مِّن مَّسَدٍۭ", "Us ki gardan mein bati hui rassi hogi.", "with a rope of twisted fibre around her neck."]]], [112, "Al-Ikhlas", [["قُلْ هُوَ ٱللَّهُ أَحَدٌ", "Keh dijiye, Woh Allah ek hai.", "Say, “He is Allah, the One."], ["ٱللَّهُ ٱلصَّمَدُ", "Allah be-niyaaz hai, sab Us ke mohtaaj hain.", "Allah is self-sufficient, the One on whom all depend."], ["لَمْ يَلِدْ وَلَمْ يُولَدْ", "Na Us ki koi aulaad hai, na Woh kisi ki aulaad hai.", "He has no offspring, nor was He born."], ["وَلَمْ يَكُن لَّهُۥ كُفُوًا أَحَدٌۢ", "Aur koi Us ke baraabar nahin.", "There is none equal to Him.”"]]], [113, "Al-Falaq", [["قُلْ أَعُوذُ بِرَبِّ ٱلْفَلَقِ", "Keh dijiye, main subah ke Rabb ki panaah maangta hoon,", "Say, “I seek refuge in the Lord of daybreak"], ["مِن شَرِّ مَا خَلَقَ", "Har us cheez ke shar se jo Us ne paida ki,", "from the evil in what He created,"], ["وَمِن شَرِّ غَاسِقٍ إِذَا وَقَبَ", "Aur andheri raat ke shar se jab woh chha jaaye,", "from the evil of night as darkness falls,"], ["وَمِن شَرِّ ٱلنَّفَّـٰثَـٰتِ فِى ٱلْعُقَدِ", "Aur girhon mein phoonkne waaliyon ke shar se,", "from the evil of those who blow on knots,"], ["وَمِن شَرِّ حَاسِدٍ إِذَا حَسَدَ", "Aur hasad karne wale ke shar se jab woh hasad kare.", "and from the evil of the envious when they envy.”"]]], [114, "An-Nas", [["قُلْ أَعُوذُ بِرَبِّ ٱلنَّاسِ", "Keh dijiye, main insaanon ke Rabb ki panaah maangta hoon,", "Say, “I seek refuge in the Lord of humanity,"], ["مَلِكِ ٱلنَّاسِ", "Insaanon ke Baadshah ki,", "the King of humanity,"], ["إِلَـٰهِ ٱلنَّاسِ", "Insaanon ke Maabood ki,", "the God of humanity,"], ["مِن شَرِّ ٱلْوَسْوَاسِ ٱلْخَنَّاسِ", "Us waswasa daalne wale ke shar se jo peechhe hat jaata hai,", "from the evil of the whisperer who retreats,"], ["ٱلَّذِى يُوَسْوِسُ فِى صُدُورِ ٱلنَّاسِ", "Jo logon ke seenon mein waswase daalta hai,", "who whispers into people’s hearts,"], ["مِنَ ٱلْجِنَّةِ وَٱلنَّاسِ", "Chahe woh jinnon mein se ho ya insaanon mein se.", "whether from jinn or humans.”"]]]],reports=[[5027, "خَيْرُكُمْ مَنْ تَعَلَّمَ الْقُرْآنَ وَعَلَّمَهُ", "Tum mein sab se behtar woh hai jo Qur'an seekhe aur use sikhaaye.", "The best among you are those who learn the Quran and teach it."], [13, "لا يُؤْمِنُ أَحَدُكُمْ حَتَّى يُحِبَّ لأَخِيهِ مَا يُحِبُّ لِنَفْسِهِ", "Tum mein se kisi ka imaan mukammal nahin hota jab tak woh apne bhai ke liye bhi wahi pasand na kare jo apne liye pasand karta hai.", "Your faith is incomplete until you love for your brother what you love for yourself."], [69, "يَسِّرُوا وَلاَ تُعَسِّرُوا، وَبَشِّرُوا وَلاَ تُنَفِّرُوا", "Aasaani paida karo, mushkil na banao. Khushkhabri do, logon ko door na bhagaao.", "Make things easy, avoid making them difficult, give glad tidings and do not drive people away."], [6021, "كُلُّ مَعْرُوفٍ صَدَقَةٌ", "Har nek kaam sadaqah hai.", "Every kindness is charity."], [6114, "لَيْسَ الشَّدِيدُ بِالصُّرَعَةِ، إِنَّمَا الشَّدِيدُ الَّذِي يَمْلِكُ نَفْسَهُ عِنْدَ الْغَضَبِ", "Taaqatwar woh nahin jo kushti mein doosron ko pachhaad de. Taaqatwar woh hai jo ghusse mein khud par qaabu rakhe.", "Strength lies in controlling yourself when angry, rather than defeating others in wrestling."], [6013, "مَنْ لاَ يَرْحَمُ لاَ يُرْحَمُ", "Jo reham nahin karta, us par reham nahin kiya jaata.", "Whoever shows no mercy is shown no mercy."], [3559, "إِنَّ مِنْ خِيَارِكُمْ أَحْسَنَكُمْ أَخْلاَقًا", "Tumhaare behtareen logon mein woh hain jin ke akhlaaq sab se achhe hain.", "Those with the finest character are among the best of you."], [6412, "نِعْمَتَانِ مَغْبُونٌ فِيهِمَا كَثِيرٌ مِنَ النَّاسِ، الصِّحَّةُ وَالْفَرَاغُ", "Do ne'matein aisi hain jin mein bahut se log ghaate mein rehte hain, sehat aur fursat.", "Many people lose out on two blessings, good health and free time."], [10, "الْمُسْلِمُ مَنْ سَلِمَ الْمُسْلِمُونَ مِنْ لِسَانِهِ وَيَدِهِ، وَالْمُهَاجِرُ مَنْ هَجَرَ مَا نَهَى اللَّهُ عَنْهُ", "Muslim woh hai jiski zabaan aur haath se doosre Musalmaan mehfooz rahein. Muhaajir woh hai jo Allah ki mana ki hui cheezon ko chhod de.", "A Muslim keeps other Muslims safe from their tongue and hands. A true emigrant leaves behind what Allah forbids."], [15, "لاَ يُؤْمِنُ أَحَدُكُمْ حَتَّى أَكُونَ أَحَبَّ إِلَيْهِ مِنْ وَالِدِهِ وَوَلَدِهِ وَالنَّاسِ أَجْمَعِينَ", "Tum mein se kisi ka imaan mukammal nahin hota jab tak main use uske waalid, uski aulaad aur sab logon se zyaada mehboob na ho jaaun.", "Your faith is incomplete until I am dearer to you than your father, your children and all people."], [6116, "لاَ تَغْضَبْ", "Ghussa mat karo.", "Do not give in to anger."], [6018, "وَمَنْ كَانَ يُؤْمِنُ بِاللَّهِ وَالْيَوْمِ الآخِرِ فَلْيَقُلْ خَيْرًا أَوْ لِيَصْمُتْ", "Aur jo Allah aur aakhiri din par imaan rakhta hai, woh bhali baat kahe ya khaamosh rahe.", "Whoever believes in Allah and the Last Day should speak good or keep silent."], [6464, "سَدِّدُوا وَقَارِبُوا، وَاعْلَمُوا أَنْ لَنْ يُدْخِلَ أَحَدَكُمْ عَمَلُهُ الْجَنَّةَ، وَأَنَّ أَحَبَّ الأَعْمَالِ أَدْوَمُهَا إِلَى اللَّهِ، وَإِنْ قَلَّ", "Seedhi raah par chalo aur jitna ho sake us ke qareeb raho. Jaan lo ke sirf amal tum mein se kisi ko Jannat mein daakhil nahin karega. Allah ko sab se mehboob amal woh hai jo paabandi se ho, chahe thoda ho.", "Aim for what is right and come as close as you can. Deeds alone will not admit you to Paradise. Allah loves regular deeds most, even small ones."], [5351, "إِذَا أَنْفَقَ الْمُسْلِمُ نَفَقَةً عَلَى أَهْلِهِ وَهْوَ يَحْتَسِبُهَا، كَانَتْ لَهُ صَدَقَةً", "Jab Musalmaan apne ghar waalon par sawaab ki niyyat se kharch karta hai, to woh us ke liye sadaqah hota hai.", "When Muslims provide for their family seeking reward from Allah, it counts as charity."], [1426, "خَيْرُ الصَّدَقَةِ مَا كَانَ عَنْ ظَهْرِ غِنًى، وَابْدَأْ بِمَنْ تَعُولُ", "Behtareen sadaqah woh hai jo apni zarooratein poori karne ke baad diya jaaye. Shuruaat un se karo jin ki zimmedaari tum par hai.", "The best charity comes from what you can spare. Begin with your dependants."], [6406, "كَلِمَتَانِ خَفِيفَتَانِ عَلَى اللِّسَانِ، ثَقِيلَتَانِ فِي الْمِيزَانِ، حَبِيبَتَانِ إِلَى الرَّحْمَنِ، سُبْحَانَ اللَّهِ الْعَظِيمِ، سُبْحَانَ اللَّهِ وَبِحَمْدِهِ", "Do kalime zabaan par halke, taraazoo mein bhaari aur Rahman ko mehboob hain. Subhanallahi-l-Azeem, Subhanallahi wa bihamdihi. Allah, jo azeem hai, paak hai. Allah paak hai aur usi ki hamd hai.", "Two phrases are easy to say, weigh heavily in the balance and are dear to the Most Merciful. Glory to Allah the Magnificent. Glory and praise to Allah."], [6012, "مَا مِنْ مُسْلِمٍ غَرَسَ غَرْسًا فَأَكَلَ مِنْهُ إِنْسَانٌ أَوْ دَابَّةٌ إِلاَّ كَانَ لَهُ صَدَقَةً", "Koi Musalmaan pauda lagaaye aur us mein se koi insaan ya jaanwar khaaye, to yeh us ke liye sadaqah hai.", "When a Muslim plants something and a person or animal eats from it, that counts as charity for the planter."], [6236, "تُطْعِمُ الطَّعَامَ، وَتَقْرَأُ السَّلاَمَ عَلَى مَنْ عَرَفْتَ، وَعَلَى مَنْ لَمْ تَعْرِفْ", "Logon ko khaana khilaao aur salaam karo, chahe unhein jaante ho ya na jaante ho.", "Feed people and greet those you know and those you do not know with peace."], [6416, "كُنْ فِي الدُّنْيَا كَأَنَّكَ غَرِيبٌ، أَوْ عَابِرُ سَبِيلٍ", "Duniya mein aise raho jaise tum ajnabi ho ya raah se guzarne wale musaafir.", "Live in this world like a stranger or a traveller passing through."], [5984, "لاَ يَدْخُلُ الْجَنَّةَ قَاطِعٌ", "Rishtedaari ke taalluqaat kaatne wala Jannat mein daakhil nahin hoga.", "One who severs family ties will not enter Paradise."]]
const indoAyat=["فَاِنَّ مَعَ الْعُسْرِ یُسْرًا ۟ۙ", "اِیَّاكَ نَعْبُدُ وَاِیَّاكَ نَسْتَعِیْنُ ۟ؕ", "مَا وَدَّعَكَ رَبُّكَ وَمَا قَلٰی ۟ؕ", "فَمَنْ یَّعْمَلْ مِثْقَالَ ذَرَّةٍ خَیْرًا یَّرَهٗ ۟ؕ", "قُلْ هُوَ اللّٰهُ اَحَدٌ ۟ۚ", "لَیْلَةُ الْقَدْرِ ۙ۬— خَیْرٌ مِّنْ اَلْفِ شَهْرٍ ۟ؕؔ", "وَاَمَّا بِنِعْمَةِ رَبِّكَ فَحَدِّثْ ۟۠", "اِهْدِنَا الصِّرَاطَ الْمُسْتَقِیْمَ ۟ۙ", "وَاِلٰی رَبِّكَ فَارْغَبْ ۟۠", "اِنَّاۤ اَعْطَیْنٰكَ الْكَوْثَرَ ۟ؕ", "وَلَسَوْفَ یُعْطِیْكَ رَبُّكَ فَتَرْضٰی ۟ؕ", "اَلْحَمْدُ لِلّٰهِ رَبِّ الْعٰلَمِیْنَ ۟ۙ", "اِنَّ مَعَ الْعُسْرِ یُسْرًا ۟ؕ", "فَسَبِّحْ بِحَمْدِ رَبِّكَ وَاسْتَغْفِرْهُ ؔؕ— اِنَّهٗ كَانَ تَوَّابًا ۟۠", "الَّذِیْۤ اَطْعَمَهُمْ مِّنْ جُوْعٍ ۙ۬— وَّاٰمَنَهُمْ مِّنْ خَوْفٍ ۟۠", "فَاَمَّا الْیَتِیْمَ فَلَا تَقْهَرْ ۟ؕ", "اَللّٰهُ الصَّمَدُ ۟ۚ", "فَاِذَا فَرَغْتَ فَانْصَبْ ۟ۙ", "وَاَمَّا السَّآىِٕلَ فَلَا تَنْهَرْ ۟ؕ", "فَصَلِّ لِرَبِّكَ وَانْحَرْ ۟ؕ", "بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِیْمِ ۟", "اَلَمْ یَجِدْكَ یَتِیْمًا فَاٰوٰی ۪۟", "وَرَفَعْنَا لَكَ ذِكْرَكَ ۟ؕ"]
const selections=[[94,5],[1,5],[93,3],[99,7],[112,1],[97,3],[93,11],[1,6],[94,8],[108,1],[93,5],[1,2],[94,6],[110,3],[106,4],[93,9],[112,2],[94,7],[93,10],[108,2],[1,1],[93,6],[94,4]]
const gentle=reports.filter(t=>![5984,15,10].includes(t[0]))
function reading(){
 const [id,verse]=selections[d%selections.length], [,title,lines]=surahs.find(t=>t[0]===id)
 let [num,a,u,e]=gentle[d%gentle.length]
 let block=([ar,ur,en],label,link)=>`<article><a href="${link}" target="_blank" rel="noopener noreferrer">${label} ↗</a><div class="arabic" lang="ar" dir="rtl">${ar}</div><p lang="ur-Latn">${ur}</p><p lang="en">${en}</p></article>`
 return `<section class="reading sola"><h2><i>${icon(5)}</i>Daily reading<small>${short(d)}</small></h2>
 ${block([indoAyat[d%selections.length],...lines[verse-1].slice(1)],'Surah '+title+' · '+id+':'+verse,'https://quran.com/'+id+'/'+verse)}
 ${block([a,u,e],'Sahih al-Bukhari · '+num,'https://sunnah.com/bukhari:'+num)}
</section>`
}
function migrateExtras(){
 if(!db.habits.length)return
 db.custom=db.custom??[]
 for(let name of db.habits){
 let h={name,id:db.custom.length,unit:'done',goal:1,check:true,max:false,deen:true,start:0,end:365}
 db.custom.push(h)
 let field='custom'+h.id,old='memoextra'+encodeURIComponent(name).replace(/'/g,'%27')
 for(let x of Object.values(db.days)){
 if(x.h.includes(name))x[field]='1'
 if(x[old])x['memo'+field]=x[old]
 x.h=x.h.filter(n=>n!==name);delete x[old]
 }
 }
 db.habits=[]
}
function deenCount(x,i){return points(x,0,8)+customFor(i).filter(h=>h.deen&&passed(x,h)).length}
function orderKeys(group){
 let base=group?[0,1,5,2,3,4,6,7]:Array.from({length:14},(_,i)=>8+i)
 let ids=base.map(i=>'b'+i).concat((db.custom||[]).filter(h=>!!h.deen===!!group&&h.end>h.start).map(h=>'c'+h.id))
 let order=db['order'+group]
 return [...new Set([...(Array.isArray(order)?order:[]),...ids])].filter(id=>ids.includes(id))
}
function activeBase(id,day){
 const changes=db.disciplineChanges?.[id];if(!changes)return true
 for(let j=day;j>=0;j--)if(Object.hasOwn(changes,j))return !!changes[j]
 return true
}
function setBase(id,enabled){
 db.disciplineChanges??={}
 const changes=db.disciplineChanges[id]??={}
 for(const j of Object.keys(changes))if(+j>=d)delete changes[j]
 changes[d]=enabled
 box.close();save();view(0)
}
function inactiveBase(){return Object.keys(targets).map(Number).filter(i=>!activeBase(i,d))}
function restoreBase(){
 modal('Removed habits',inactiveBase().map(i=>`<button class="monthly" onclick="setBase(${i},true)">${names[i]} · Restore from ${short(d)}</button>`).join(''))
}
function disciplineInfo(key){
 const c=key[0]==='c',id=+key.slice(1),h=c?db.custom[id]:null
 const t=c?null:targets[id],field=c?'custom'+id:t[0]
 const unit=c?h.unit:t[2],name=c?h.name:names[id]
 return {c,id,h,t,field,name,unit,note:c?field:id}
}
function answerOptions(key){
 const {h,field,name}=disciplineInfo(key),hidden=!!db.hideAnswers?.[key]
 const direct=h?.check&&r[field]!=null&&r[field]!==''
 const manual=direct||r['answer'+key]
 const setup=h?.check&&!db.answerUnits?.[key]
 modal(esc(name),`<p>Yes / No buttons · All dates</p>
 <button class="monthly active" onclick="changeAnswers('${key}',${!hidden})">${hidden?'＋ Add Yes / No':'Remove Yes / No'}</button>
 <small>${setup?'Choose a unit and target before switching to numbers. ':' '}Saved answers and notes stay intact. Entering a new amount switches that day to automatic scoring.</small>
 ${manual?`<button class="monthly warn" onclick="clearAnswerOnly('${key}')">Delete answer · ${short(d)}</button><small>Keep the amount and note. Any amount will be scored automatically.</small>`:''}
 <button class="monthly" onclick="entryMenu('${key}')">Delete entry or remove habit…</button><button onclick="box.close()">Cancel</button>`)
}
function clearAnswerOnly(key){
 const {h,field}=disciplineInfo(key)
 if(h?.check)delete r[field]
 delete r['answer'+key]
 box.close();save();view(0)
}
function changeAnswers(key,hide){
 const {h,name}=disciplineInfo(key)
 if(hide&&h?.check&&!db.answerUnits?.[key]){
 modal(esc(name),`<form><label>Unit<input name="unit" required maxlength="15" placeholder="min, km, times…" pattern=".*\\S.*"></label><label>Target<select name="op"><option>At least</option><option>At most</option></select></label><label>Amount<input name="goal" required type="number" min="0" step="any" value="1"></label><button class="active">Save and remove Yes / No</button><button type="button" onclick="box.close()">Cancel</button></form>`)
 box.querySelector('form').onsubmit=e=>{
 e.preventDefault()
 const f=e.target.elements
 db.answerUnits??={}
 db.answerUnits[key]={unit:f.unit.value.trim(),goal:+f.goal.value,max:f.op.selectedIndex===1}
 changeAnswers(key,true)
 }
 return
 }
 db.hideAnswers??={};db.hideAnswers[key]=hide
 box.close();save();view(0)
}
function answerScore(x,h){
 const key='c'+h.id,config=db.answerUnits?.[key],v=x['amount'+key]
 if(!config||v==null||v==='')return null
 return config.max?+v<=config.goal:+v>=config.goal
}
function disciplineRow(key){
 const {c,id,h,t,field,name,unit,note}=disciplineInfo(key)
 const config=h?.check&&db.answerUnits?.[key],hide=db.hideAnswers?.[key]
 const qty=config?'amount'+key:field,units=config?config.unit:unit
 const goal=config?(config.max?'≤':'≥')+' '+config.goal:c?(h.max?'≤':'≥')+' '+h.goal:t[3]+' '+limit(r,id)
 const title=h?.check&&!config?'Yes / No':goal+' '+units
 const input=h?.check&&!config?'':`<label class="qtyD"><input type="number" min="0" step="${!c&&[8,13,18].includes(id)?1:'any'}" inputmode="${!c&&[8,13,18].includes(id)?'numeric':'decimal'}" placeholder="—" aria-label="${esc(c?name+' '+units:metrics[field])}" value="${esc(r[qty])}" ${c?'data-field="'+qty+'"':'data-sync="'+field+'"'} oninput="disciplineInput(this,'${key}')"><span>${esc(!c&&id===18?'meals':units)}</span></label>`
 return `<div class="disciplineD" data-habit="${key}">
 <div class="dHead"><strong>${esc(name)}</strong><button class="optionsD" aria-label="Yes / No settings for ${esc(name)}" onclick="answerOptions('${key}')">•••</button>${noteBtn(note)}<button class="trashD" aria-label="Delete entry or remove ${esc(name)}" onclick="entryMenu('${key}')"><svg width="17" height="17" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7"/></svg></button></div>
 <div class="dLine"><small>${esc(title)}</small><span class="dState"></span></div>
 <div class="dControls">${input}${hide?'':`<button onclick="answerD('${key}',1)" aria-label="${esc(name)} Yes">Yes</button><button onclick="answerD('${key}',-1)" aria-label="${esc(name)} No">No</button>`}</div>
 ${r['memo'+note]?'<small class="dNote">'+esc(r['memo'+note])+'</small>':''}</div>`
}
function disciplineInput(el,key){
 const {c,field,id}=disciplineInfo(key)
 delete r['answer'+key]
 if(!c)return updateEntry(el,field)
 if(el.value<0)el.value=0
 if(db.answerUnits?.[key]){delete r[field];r['amount'+key]=el.value}else r[field]=el.value;save();paint()
}
function answerD(key,v){
 const {h,field}=disciplineInfo(key)
 if(h?.check&&!db.answerUnits?.[key]){const a=v===1?'1':'0';if(r[field]===a)delete r[field];else r[field]=a}
 else if(+r['answer'+key]===v)delete r['answer'+key]
 else {if(h?.check)delete r[field];r['answer'+key]=String(v)}
 save();paint()
}
function paintDiscipline(){
 for(const node of document.querySelectorAll('.disciplineD')){
 const key=node.dataset.habit,{c,id,h,field}=disciplineInfo(key)
 const v=c?(passed(r,h)?1:r['answer'+key]||answerScore(r,h)!=null||r[field]!=null&&r[field]!==''?-1:0):state(r,id)
 node.querySelectorAll('.dControls button').forEach((b,j)=>b.setAttribute('aria-pressed',String(v===(j?-1:1))))
 const manual=r['answer'+key]||h?.check&&r[field]
 node.querySelector('.dState').textContent=v?(manual?'Manual':'Auto')+(db.hideAnswers?.[key]?(v===1?' · Yes':' · No'):''):''
 }
}
function entryMenu(key){
 const {c,id,name,note,field}=disciplineInfo(key)
 const has=r['amount'+key]||r[field]!=null&&r[field]!==''||r['answer'+key]||r['memo'+note]||!c&&r['mark'+id]
 modal(esc(name),`<p>${short(d)} · Discipline routine</p>
 <button class="monthly warn" ${has?'':'disabled'} onclick="clearDiscipline('${key}')">Delete entry for ${short(d)}</button>
 <small>Clears this date’s answer, amount and note${!c&&healthKeys.includes(field)?', including the linked Health value':''}. Other dates stay unchanged.${!c&&id===12?' Work logs stay saved and may still count automatically.':''}</small>
 <button class="monthly" onclick="${c?'box.close();askRemove('+id+')':'setBase('+id+',false)'}">Remove habit${c?'…':' from '+short(d)+' onward'}</button>
 <small>${c?'Choose which dates to remove.':'Keeps your entries. Restore it from Removed habits.'}</small><button onclick="box.close()">Cancel</button>`)
}
function clearDiscipline(key){
 const {c,id,field,note}=disciplineInfo(key)
 delete r[field];delete r['amount'+key];delete r['answer'+key];delete r['memo'+note]
 if(!c){delete r['mark'+id];delete r['goal'+id];if(id===10)delete r.liftGoal}
 box.close();save();view(0)
}

function shown(group){return orderKeys(group).filter(k=>k[0]==='b'?group||activeBase(+k.slice(1),d):customFor(d).some(h=>'c'+h.id===k))}
function moveRoutine(g,j,step){
 let ids=shown(g),order=orderKeys(g),a=order.indexOf(ids[j]),b=order.indexOf(ids[j+step])
 if(a<0||b<0)return
 ;[order[a],order[b]]=[order[b],order[a]];db['order'+g]=order;save();view(0)
 document.getElementById('item'+ids[j])?.scrollIntoView?.({block:'nearest'})
}
let moving=[false,false]
function routineMeters(){
 const a=deenCount(r,d),n=8+customFor(d).filter(x=>x.deen).length,[p,t]=result(r,d)
 for(let [j,count,total] of [[1,a,n],[0,p-a,t-n]]){
 let meter=document.getElementById('routineMeter'+j)
 if(meter)meter.innerHTML='<div class="row"><span>'+count+' of '+total+' complete</span><b>'+Math.round(100*count/(total||1))+'%</b></div>'+miniBar(100*count/(total||1))
 }
}
function routine(g,prayerBlock=''){
 let ids=shown(g)
 return `<div class="routineTop" id="routineMeter${g}"></div><div class="row editRow"><button class="active" onclick="customForm(${g})">＋ Add habit</button><button class="end" onclick="moving[${g}]=!moving[${g}];view(0)">${moving[g]?'Done':'↕ Reorder'}</button></div>${g?'':'<small class="tipD">Enter an amount for automatic scoring or choose Yes / No. Use ••• to add or remove Yes / No, or delete just the answer.</small>'+(inactiveBase().length?'<button onclick="restoreBase()">Removed habits ('+inactiveBase().length+')</button>':'')}`+ids.map((key,j)=>{
 let c=key[0]==='c',id=+key.slice(1),h=c?db.custom[id]:null
 let label=c?h.name:names[id]
 let tools=moving[g]?`<div class="row sortLine"><b>${esc(label)}</b><button class="end" aria-label="Move up" onclick="moveRoutine(${g},${j},-1)" ${j?'':'disabled'}>↑</button><button aria-label="Move down" onclick="moveRoutine(${g},${j},1)" ${j<ids.length-1?'':'disabled'}>↓</button></div>`:''
 let body=!g?disciplineRow(key):c?customRow(h):habit(id)+(id===1?prayerBlock:'')
 return '<div id="item'+key+'">'+(tools||body)+(c&&g?'<div class="extraFoot"><small>'+esc(r['memocustom'+id]||'')+'</small><button class="warn" onclick="askRemove('+id+')">Delete</button></div>':'')+'</div>'
 }).join('')
}
function askRemove(id){
 modal('Delete habit?',`<p>${esc(db.custom[id].name)}</p><button class="monthly" onclick="removeCustom(${id},false)">Remove from ${short(d)} onward</button><small>Earlier days keep their scores and notes.</small><button class="warn monthly" onclick="removeCustom(${id},true)">Delete from all dates</button><small>This also removes this habit’s history and notes.</small><button onclick="box.close()">Cancel</button>`)
}
function removeCustom(id,all){
 let h=db.custom[id];h.end=all?h.start:d
 let k='custom'+id
 for(let [i,x] of Object.entries(db.days))if(all||+i>=d){delete x[k];delete x['amountc'+id];delete x['answerc'+id];delete x['memo'+k]}
 if(all)h.name=''
 box.close();save();view(0)
}

migrateExtras()
const customFor=i=>(db.custom||[]).filter(h=>h.start<=i&&i<h.end)
const passed=(x,h)=>x['answerc'+h.id]?+x['answerc'+h.id]===1:answerScore(x,h)??(x['custom'+h.id]!==undefined&&x['custom'+h.id]!==''&&(h.max?+x['custom'+h.id]<=h.goal:+x['custom'+h.id]>=h.goal))
const templates=[['Reading','pages',10],['Stretching','min',10],['Walking','km',3],['Fibre','g',30],['Family time','min',30],['Meditation','min',5]]
function presetHabit(i){
 let f=box.querySelector('form').elements,[name,unit,goal]=templates[i];f[0].value=name;f[1].value=unit;f[2].selectedIndex=0;f[3].value=goal;previewHabit()
}
function previewHabit(){
 let f=box.querySelector('form').elements,check=f[2].selectedIndex===2
 f[1].disabled=f[3].disabled=check;f[1].closest('label').hidden=f[3].closest('label').hidden=check
 document.getElementById('sampleHabit').textContent=(f[0].value||'Your habit')+'  ·  '+(check?'Yes / No':(f[2].selectedIndex?'≤ ':'≥ ')+f[3].value+' '+f[1].value)
}
function chooseExtra(i,g){box.querySelectorAll('.preset button').forEach((el,j)=>el.setAttribute('aria-pressed',String(i===j)));let f=box.querySelector('form').elements;f[0].value=g?['Dua','Istighfar','Sadaqah','Durood','Ishraq'][i]:templates[i][0];if(!g){f[2].selectedIndex=0;f[1].value=templates[i][1];f[3].value=templates[i][2]}previewHabit()}
function customForm(group=0){
 modal(group?'New Islamic habit':'New discipline habit','<div class="habitMaker"><small>Choose a starter or write your own.</small><div class="preset">'+(group?['Dua','Istighfar','Sadaqah','Durood','Ishraq']:templates.map(t=>t[0])).map((v,i)=>'<button onclick="chooseExtra('+i+','+group+')"><i>'+(group?['☾','✧','♡','۞','☀']:['▤','↔','↟','❧','♡','◉'])[i]+'</i>'+v+'</button>').join('')+'</div><form oninput="previewHabit()"><label>Habit name<input required maxlength="60" placeholder="Enter a habit" autofocus></label><label>Unit<input required maxlength="15" value="min" list="units"></label><datalist id="units">'+['min','hours','times','pages','km','g','L','reps'].map(u=>'<option>'+u+'</option>').join('')+'</datalist><label>How to track<select onchange="previewHabit()"><option>At least</option><option>At most</option><option selected>Yes / No</option></select></label><label>Daily target<input required type="number" min="0" step="any" value="10"></label><p class="format" id="sampleHabit"></p><small>Every day from '+short(d)+' through 31 Dec. Adds one point to the daily goal.</small><button class="active">Add to routine</button></form></div>')
 previewHabit()
 box.querySelector('form').onsubmit=e=>{e.preventDefault();let f=e.target.elements,name=f[0].value.trim(),check=f[2].selectedIndex===2,unit=check?'done':f[1].value.trim();if(!unit||!name||names.concat(customFor(d).map(h=>h.name)).some(n=>n.toLowerCase()===name.toLowerCase()))return alert('Use a unique habit name and enter its unit.');db.custom=db.custom??[];db.custom.push({id:db.custom.length,start:d,end:365,name,unit,check,deen:!!group,max:f[2].selectedIndex===1,goal:check?1:+f[3].value});moving[group]=false;save();box.close();view(0);document.getElementById('itemc'+(db.custom.length-1))?.classList?.add('fresh10');document.getElementById('itemc'+(db.custom.length-1))?.scrollIntoView?.({block:'center'})}
}
function customMark(id,v){let k='custom'+id;r[k]=r[k]===v?'':v;save();view(0)}
function checkRow(h){let k='custom'+h.id;return `<div class="habit"><div>${esc(h.name)}</div><button class="${r[k]==='1'?'yes':''}" onclick="customMark(${h.id},'1')">Yes</button><button class="${r[k]==='0'?'no':''}" onclick="customMark(${h.id},'0')">No</button>${noteBtn(k)}</div>`}
function archiveHabit(id){if(confirm('Stop tracking from this date? Earlier days will stay unchanged.')){db.custom[id].end=d;save();view(0)}}
function customRow(h){if(h.check)return checkRow(h);let k='custom'+h.id;return '<div class="habit"><div>'+esc(h.name)+'<small>'+(h.max?'≤ ':'≥ ')+h.goal+' '+esc(h.unit)+'</small></div><input style="width:64px" type="number" min="0" step="any" placeholder="—" aria-label="'+esc(h.name+' '+h.unit)+'" value="'+esc(r[k])+'" oninput="if(this.value<0)this.value=0;r[this.dataset.field]=this.value;save();paint()" data-field="'+k+'"><b id="flag'+h.id+'"></b>'+noteBtn(k)+'</div>'}
function result(x,i){let c=customFor(i);let ids=Object.keys(targets).map(Number).filter(id=>activeBase(id,i));return [points(x,0,8)+ids.filter(id=>state(x,id)===1).length+c.filter(h=>passed(x,h)).length,8+ids.length+c.length]}
function safeCustom(c){return Array.isArray(c)&&c.every((h,j)=>h&&h.id===j&&typeof h.name==='string'&&typeof h.unit==='string'&&Number.isFinite(h.goal)&&Number.isInteger(h.start)&&Number.isInteger(h.end))}
let lastScore=0,lastDay=-1
let barHistory=[]
const healthKeys=[0,5,9,10,1,4,6,3]
function health(x={}){
 const has=k=>x[k]!=null&&x[k]!==''&&Number.isFinite(+x[k])&&+x[k]>=0
 const val=k=>has(k)?+x[k]:0
 const target=(i,def)=>limit(x,i)>0?limit(x,i):def
 const lift=+x.liftGoal||+db.liftGoal||30,cycle=target(9,5),food=target(16,1900),steps=target(8,8000),water=target(11,3.5)
 const cap=v=>Math.max(0,Math.min(1,v))
 const validBurn=!(has(9)&&has(10)&&val(10)>val(9))
 const rest=x.recovery==='yes'
 const rows=[
 ['Weight logged',5,val(0)>0?1:0],
 ['Total burn logged',5,val(9)>0&&validBurn?1:0],
 ['Active burn logged',5,has(10)&&validBurn?1:0],
 ['Intake · '+food+' kcal',20,cap(1-Math.abs(val(5)-food)/food)],
 ['Steps · '+steps.toLocaleString('en-IN'),25,cap(val(1)/steps)],
 ['Water · '+water+' L',15,cap(val(3)/water)]]
 if(!rest)rows.push(['Strength · '+lift+' min or cycling · '+cycle+' km',25,cap(val(4)/lift+val(6)/cycle)])
 let raw=rows.reduce((s,[,n,v])=>s+n*v,0),max=rest?75:100,count=healthKeys.filter(has).length
 return {rows,count,max,rest,validBurn,score:count?Math.round(1000*raw/max)/10:null}
}
function healthPanel(){
 let h=health(r),p=h.score??0,place=document.getElementById('healthDial')
 if(!place)return
 place.innerHTML=`<div class="healthTitle"><div><small>HEALTH · ${short(d)}</small><h3>${h.score==null?'Log your day':h.count+' of 8 entries'}</h3></div><b>${h.score==null?'—':p+'%'}</b></div>
 <div class="pieces">${h.rows.map(([name,n,v],j)=>'<span title="'+esc(name)+'" style="flex:'+n+'"><i style="width:'+100*v+'%;background:var(--c'+(j%4)+')"></i></span>').join('')}</div>
 <div class="row"><button onclick="healthDetails()">Score details</button><button aria-pressed="${h.rest}" onclick="restMode()">${h.rest?'✓ Rest day':'Rest day'}</button></div>
 ${h.validBurn?'':'<p>Active burn exceeds total burn. Check both entries.</p>'}`
}
function restMode(){r.recovery=r.recovery==='yes'?'':'yes';save();paint()}
function healthDetails(){
 let h=health(r)
 modal('Health score',`<p>Personal goal tracking, not a medical assessment. Each row shows points earned.</p>${h.rows.map(([n,t,v])=>'<div class="scoreRow"><div class="row">'+esc(n)+'<b class="end">'+(v*t).toFixed(1)+' / '+t+'</b></div>'+miniBar(100*v)+'</div>').join('')}
 <p>${h.rest?'Rest day · training excluded. Points are scaled from 75 to 100.':'Training combines both activities, capped at 25 points. Half of each goal earns the full 25.'}</p>
 <small>Weight and burn earn points for logging only. Intake scores closeness to your target on either side. Steps and water stop earning points at the target. Missing entries earn zero. No entries means no Health score.</small>
 <button class="active monthly" onclick="goals()">Edit personal targets</button>`)
}
function trendPanel(a,b){
 let days=Array.from({length:b-a+1},(_,j)=>j+a)
 let scores=days.map(i=>health(db.days[i]).score).filter(v=>v!=null)
 let w=days.filter(i=>+db.days[i]?.[0]>0).map(i=>+db.days[i][0])
 let columns=span===3?Array.from({length:12},(_,m)=>[dayIndex(m),dayIndex(m+1)-1]):days.map(i=>[i,i])
 let avg=values=>values.length?values.reduce((x,y)=>x+y,0)/values.length:null
 return `<section class="healthTrend"><div class="row"><h2>Health trend</h2><b class="end">${scores.length?avg(scores).toFixed(1)+'%':'—'}</b></div>
 <small>${scores.length} days with entries · ${span===3?'Monthly averages':'Daily scores'}</small>
 <div class="skyBars">${columns.map(([i,end],j)=>{
 let vals=Array.from({length:end-i+1},(_,k)=>health(db.days[i+k]).score).filter(v=>v!=null),v=avg(vals),label=span===3?fmt(i,{month:'short'}):short(i)
 return '<button aria-label="'+label+' '+(v==null?'No data':v.toFixed(1)+'%')+'" title="'+label+' · '+(v==null?'—':v.toFixed(1)+'%')+'" onclick="openPeak('+i+')"><span><i style="height:'+(v==null?0:Math.max(v,2))+'%;animation-delay:'+j*17+'ms"></i></span><small>'+(span===3?label:columns.length<=7||j%5===0?date(i).getDate():'')+'</small></button>'
 }).join('')}</div>
 <div class="healthFoot"><div><small>Weight change</small><b>${w.length>1?(w[w.length-1]-w[0]).toFixed(1)+' kg':'—'}</b></div><div><small>Strength</small><b>${days.reduce((s,i)=>s+(+db.days[i]?.[4]||0),0)} min</b></div><div><small>Cycling</small><b>${days.reduce((s,i)=>s+(+db.days[i]?.[6]||0),0).toFixed(1)} km</b></div></div></section>`
}

function barData(i){
 const x=db.days[i], [p,t]=x?result(x,i):[0,22+customFor(i).length-Object.keys(targets).filter(k=>!activeBase(k,i)).length],islam=x?deenCount(x,i):0,disc=p-islam,den=8+customFor(i).filter(h=>h.deen).length
 let h=health(x)
 let c=workSteps(i)
 return [[100*islam/den,islam+' / '+den+' habits'],[t===den?null:100*disc/(t-den),disc+' / '+(t-den)+' habits'],[h.score,h.count?h.count+' / 8 entries':'Log your day'],[c*25,c+' / 4 activities']]
}
function jumpGauge(j){
 if(j===3){workSpan=0;view(3);return}
 let node=document.querySelector(['[data-panel="0"]','.routinePanel','.health'][j])
 node?.querySelector('.foldH[aria-expanded=false]')?.click()
 node?.scrollIntoView({behavior:db.still||matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'})
}

function scoreBar(){
 window.hayatRefresh?.()
 for(let h of customFor(d)){if(!h.deen||h.check||moving[h.deen?1:0])continue;let b=document.getElementById('flag'+h.id),v=r['custom'+h.id];b.className=passed(r,h)?'yes':v?'no':'';b.textContent=passed(r,h)?'✓':v?'×':'–'}
}
document.addEventListener('click',e=>{
let b=e.target.closest('button');if(!b||db.still||matchMedia('(prefers-reduced-motion: reduce)').matches)return
let pos=b.getBoundingClientRect(),ring=document.createElement('span');ring.className='pulse';ring.style.left=(e.detail?e.clientX:pos.left+pos.width/2)+'px';ring.style.top=(e.detail?e.clientY:pos.top+pos.height/2)+'px';document.body.append(ring);
if(b.matches('.face,.prayers button,.task,.dueRow button,.habit button[id^=y],.active'))for(let j=0;j<8;j++){
 let q=document.createElement('span'),a=j*Math.PI/4;q.className='spark';q.style.left=ring.style.left;q.style.top=ring.style.top;q.style.background=['#ebb84c','#41bf98','#9f91e5'][j%3];q.style.setProperty('--x',Math.cos(a)*35+'px');q.style.setProperty('--y',Math.sin(a)*35+'px');document.body.append(q);setTimeout(()=>q.remove(),550)
}
setTimeout(()=>ring.remove(),500)
},true)

let today=istDay()
let d=today,mode=0,r,year=false
const names=['Wake before Fajr','All 5 prayers','Morning adhkar','Quran with translation','Evening adhkar','All 5 with jamaat','Tahajjud','Adhkar before sleep','Steps','Cycling','Strength training','Water','YouTube work','Shower','No added sugar','No fast food','Calorie intake','Protein','No eating after 6 PM','Screen time','Sleep','Listen to an audiobook']
const targets={8:[1,8000,'steps','≥'],9:[6,5,'km','≥'],10:[4,1,'min','≥'],11:[3,3.5,'L','≥'],16:[5,1900,'kcal','≤'],17:[7,65,'g','≥'],19:[8,2,'h','<'],20:[2,7,'h','≥'],12:[11,1,'min','≥'],13:[12,1,'times','≥'],14:[13,0,'g','≤'],15:[14,0,'servings','≤'],18:[15,0,'snacks / meals','≤'],21:[16,1,'min','≥']}
function limit(x,i){return +(x['goal'+i]??db.limits?.[i]??targets[i][1])}
function state(x,i){
if(i===1||i===5)return prayers.every(a=>x.p.includes(a)&&(i===1||x.j?.includes(a)))?1:0
if(i in targets){if(x["answerb"+i])return +x["answerb"+i];let [m,,,op]=targets[i],v=x[m],t=limit(x,i);if(v==null||v==='')return i===12&&(x.w.length||x.clips?.slice(1).some(c=>c&&(c.minutes||c.counts.some(Boolean))))?1:Number(x['mark'+i])||0;return (op==='≥'?+v>=t:op==='≤'?+v<=t:+v<t)?1:-1}

return Number(x['mark'+i])||0}
function points(x,a=0,b=22){return names.slice(a,b).filter((_,j)=>state(x,a+j)===1).length}
function mark(i,v){r['mark'+i]=state(r,i)===v?'':String(v);save();paint()}
function congregation(i){let a=prayers[i];r.j=r.j??[];if(r.j.includes(a))r.j=r.j.filter(b=>b!==a);else{r.j.push(a);if(!r.p.includes(a))r.p.push(a)}save();view(0)}
function entry(j,label){return '<label>'+label+'<input '+'data-sync="'+j+'" '+(j===5?'data-intake ':'')+'aria-label="'+(j===5?label:metrics[j]||label)+'" type="number" min="0" step="any" placeholder="—" value="'+esc(r[j])+'" oninput="updateEntry(this,'+j+')"></label>'}
function habit(i){
let t=targets[i],auto=i===1||i===5||i===12&&r.w.length
return '<div class="habit"><div>'+names[i]+(t?'<small>'+t[3]+' '+limit(r,i)+' '+t[2]+'</small>':'')+'</div>'+(t?entry(t[0],t[2]):'')+(auto||t?'<b id="s'+i+'"></b>':'<button aria-label="'+names[i]+' done" onclick="mark('+i+',1)" id="y'+i+'">✓</button><button aria-label="'+names[i]+' missed" onclick="mark('+i+',-1)" id="n'+i+'">×</button>')+noteBtn(i)+'</div>'}
function paint(){energy();healthPanel();routineMeters();
scoreBar();paintDiscipline()
names.forEach((_,i)=>{if(i>=8||moving[1])return;let v=state(r,i),el=document.getElementById('s'+i)
if(el){el.textContent=i===1?r.p.length+'/5':i===5?(r.j?.length||0)+'/5':v===1?'✓':v?'×':'–';el.className=v===1?'yes':v?'no':''}
else{document.getElementById('y'+i).className=v===1?'yes':'';document.getElementById('n'+i).className=v===-1?'no':''}})
let first=Object.keys(db.days).map(Number).sort((a,b)=>a-b).find(i=>i<=d&&+db.days[i][0]>0)
baseline.textContent='Starting weight '+(first==null?'—':+db.days[first][0]+' kg')+' · Goal '+db.goal+' kg'
}
const feelings=[
 ['😄','Happy','#f6ba41','What made you smile?'],
 ['🥹','Grateful','#3db99b','What are you grateful for?'],
 ['😌','Calm','#69b9e9','What helped you feel at ease?'],
 ['😴','Sleepy','#aa93ea','How was your sleep? What drained your energy?'],
 ['😢','Sad','#789bea','What’s been on your mind?'],
 ['😣','Very bad','#ef8075','What made today difficult?']
]
let journalPage=0,journalDate=-1
function journal(){
 if(journalDate!==d){journalDate=d;journalPage=0}
 return `<div class="diaryBox"><div class="journalTabs" role="group" aria-label="Journal section">
 <button aria-pressed="${journalPage===0}" onclick="journalSwitch(0)">Mood</button>
 <button aria-pressed="${journalPage===1}" onclick="journalSwitch(1)">Notes</button>
 </div>
 <div id="moodPanel" class="jPanel" ${journalPage?'hidden':''}>
 <div class="row"><b>How are you feeling?</b><small class="end">${short(d)}</small></div>
 <div class="faceGrid" role="group" aria-label="Choose a mood">${feelings.map(([emoji,name,tone],i)=>`<button class="face" style="--inkMood:${tone};--lag:${i*45}ms" aria-pressed="${r.feeling===name}" onclick="pickFace(${i})"><span aria-hidden="true">${emoji}</span>${name}</button>`).join('')}</div>
 <label>What made you feel this way?<textarea id="moodWhy" rows="3" placeholder="${esc(feelings.find(f=>f[1]===r.feeling)?.[3]||'Write a little about your day…')}" oninput="r.mood=this.value;save()">${esc(r.mood)}</textarea></label></div>
 <div id="notesPanel" class="jPanel" ${journalPage?'':'hidden'}><label>Notes · ${short(d)}<textarea rows="8" placeholder="Anything you want to remember…" oninput="r.note=this.value;save()">${esc(r.note)}</textarea></label></div></div>`
}
function journalSwitch(i){
 journalPage=i
 document.querySelectorAll('.journalTabs button').forEach((el,j)=>el.setAttribute('aria-pressed',String(i===j)))
 document.getElementById('moodPanel').hidden=i!==0
 document.getElementById('notesPanel').hidden=i!==1
}
function pickFace(i){
 const f=feelings[i],on=r.feeling!==f[1]
 r.feeling=on?f[1]:''
 document.querySelectorAll('.face').forEach((el,j)=>el.setAttribute('aria-pressed',String(on&&i===j)))
 document.getElementById('moodWhy').placeholder=on?f[3]:'Write a little about your day…'
 save()
}
function overall(i){
 const available=barData(i).map(a=>a[0]).filter(Number.isFinite)
 return [available.reduce((sum,n)=>sum+n,0)/available.length,available.length]
}
let lastAvg=0
function avgDetails(){
 let [pct,n]=overall(d)
 modal('Overall average',barData(d).map(([v],j)=>'<div class="habit"><div>'+['Islamic','Discipline','Health','Content'][j]+'</div><b style="width:auto">'+(v==null?'No entries':v.toFixed(1)+'%')+'</b></div>').join('')+'<p><strong>'+pct.toFixed(1)+'% across '+n+' areas</strong></p><small>Each area counts equally. Health uses your daily entries and targets. Until the first health entry, only three areas count. The habit score counts completed habits separately.</small><button class="active" onclick="box.close()">Done</button>')
}
function goals(){box.close();modal('Daily targets','<p>Changes apply to new entries. Logged values keep their original targets.</p><form>'+Object.entries(targets).map(([i,t])=>'<label>'+names[i]+' '+t[3]+' '+t[2]+'<input required type="number" step="any" min="0" name="'+i+'" value="'+limit({},i)+'"></label>').join('')+'<label>Health · strength minutes for full training credit<input required type="number" min="1" step="any" name="lift" value="'+esc(db.liftGoal||30)+'"></label><button class="active">Save targets</button></form>');box.querySelector('form').onsubmit=e=>{e.preventDefault();for(let x of Object.values(db.days))for(let [i,[m]] of Object.entries(targets))if(x[m])x['goal'+i]=x['goal'+i]??limit(x,i);for(let x of Object.values(db.days))if(x[4])x.liftGoal=x.liftGoal??(db.liftGoal||30);db.limits=Object.fromEntries(new FormData(e.target));db.liftGoal=+db.limits.lift||30;delete db.limits.lift;box.close();save();view(mode)}}
function save(){try{MizanSync.persist()}catch{statusLine.textContent='Unsaved · Download backup in Settings';if(!warned){warned=true;alert('Storage full or disabled. Download a backup.')}}}
function startDay(){return Math.min(358,Math.floor(d/7)*7)}
function go(i){d=Math.max(0,Math.min(364,i));view(mode)}

function display17(){return typeof db.displayName==='string'&&db.displayName.trim()?db.displayName.trim():'Friend'}
function canMove17(){return typeof window!=='undefined'&&!db.still&&!matchMedia('(prefers-reduced-motion: reduce)').matches}
function motion17(node,frames,duration=460,delay=0){
 if(!node?.animate||!canMove17())return
 node.animate(frames,{duration,delay,fill:'backwards',easing:'cubic-bezier(.2,.82,.26,1)'})
}
function nameForm17(){
 modal('Edit name',`<form id="nameForm17"><label>Display name<input id="full17" required maxlength="64" autocomplete="name" dir="auto" value="${esc(display17())}"></label><div class="preview17" dir="auto"></div><div class="settingsGrid"><button type="button" onclick="box.close()">Cancel</button><button class="active" type="submit">Save name</button></div></form>`)
 let field=document.getElementById('full17')
 field.oninput=()=>{field.setCustomValidity(field.value.trim()?'':'Enter a name');box.querySelector('.preview17').textContent='Assalamu Alaikum, '+field.value.trim()}
 field.oninput()
 box.querySelector('form').onsubmit=e=>{e.preventDefault();if(!field.value.trim())return;db.displayName=field.value.trim();save();box.close();syncName17();motion17(document.getElementById('greet17'),[{opacity:.2,filter:'blur(4px)'},{opacity:1,filter:'blur(0)'}])}
}
function syncName17(){window.hayatRefresh?.()}
function view(m){
 const changed=m!==mode
 if(m!==0)moving=[false,false]
 mode=m
 document.documentElement.dataset.pane=m
 if(changed)window.scrollTo(0,0)
 if(m===4)return overview16();if(m===3)return studio();if(m===2)return finance();if(m)return summary()
r=db.days[d]??(db.days[d]={p:[],h:[],w:[],extra:[]})
const times=salah(d),list=k=>k==='p'?prayers:k==='h'?db.habits:tasks.concat(r.extra),head=(n,t,k)=>'<h2><i>'+icon(n)+'</i>'+t+(k?'<small>'+list(k).filter(a=>r[k].includes(a)).length+' / '+list(k).length+' done</small>':'')+'</h2>',checks=k=>list(k).map((a,j)=>{let b=r[k].includes(a),p=k==='p';return (p?'':'<div class="row">')+'<button aria-pressed="'+b+'" class="'+(p?'':'task ')+(b?'done':'')+'" onclick="toggle(\''+k+'\','+j+')">'+(p?icon([1,2,1,3,0][j])+a+'<time>'+clock(times[j]).replace(' ','<small>')+'</small></time>':'')+'<span class="check">'+(b?'✓':'')+'</span>'+(p?'':esc(a))+'</button>'+((k==='h'||k==='w'&&j>=5)?'<button aria-label="Remove" class="plain muted" onclick="removeItem(\''+k+'\','+j+')">×</button>':'')+(k==='h'?noteBtn('extra'+encodeURIComponent(a).replace(/'/g,'%27')):'')+(p?'':'</div>')}).join('')
window.hayatRender('<div class="row dailyTools"><small>Daily · '+short(d)+'</small><button class="end" onclick="editLayout()">↕ Edit layout</button></div><div class="grid"><div><section>'+head(0,'Islamic routine')+routine(1,'<div class="row location"><span>Rampur, UP · IST<br>Sunrise '+clock(times[5])+'</span><button class="end" onclick="timingInfo()">Karachi · '+(db.standardAsr?'Standard':'Hanafi')+' ⚙</button></div><div class="prayers">'+checks('p')+'</div><div class="prayers">'+prayers.map((a,i)=>'<button aria-label="'+a+' jamaat" class="'+(r.j?.includes(a)?'active':'')+'" onclick="congregation('+i+')">'+(r.j?.includes(a)?'✓ ':'')+'Jamaat</button>').join('')+'</div><div class="prayerNotes">'+prayers.map((a,i)=>noteBtn('prayer'+i)).join('')+'</div>')+'</section>'+reading()+'<section class="health">'+head(4,'Health & energy')+'<div class="healthPanel" id="healthDial"></div><p id="baseline"></p><div class="metrics">'+entry(0,'Weight (kg)')+entry(5,'Calories eaten (kcal)')+entry(9,'Total burn (kcal)')+entry(10,'Active burn (kcal)')+entry(1,'Steps')+entry(4,'Strength (min)')+entry(6,'Cycling (km)')+entry(3,'Water (L)')+'</div><div class="energy" id="energyLine"></div><small>Balance uses total burn, including active calories. Weight average uses recorded days only.</small></section><section class="work">'+head(6,'Content creation')+dailyStudio()+'<details><summary>Optional task checklist</summary>'+'<input aria-label="Project" style="margin:0 0 12px" placeholder="Video title or topic" value="'+esc(r.topic)+'" oninput="r.topic=this.value;save()">'+checks('w')+'<button class="add" onclick="add(0)">＋ Add task</button></details></section></div><div><section class="routinePanel">'+head(4,'Discipline routine')+''+routine(0)+'</section><section>'+head(5,'Daily journal')+journal()+'</section></div></div>')
paint()
}
function toggle(k,j){let a=(k==='p'?prayers:k==='h'?db.habits:tasks.concat(r.extra))[j];r[k]=r[k].includes(a)?r[k].filter(x=>x!==a):r[k].concat(a);if(k==="p"&&!r.p.includes(a))r.j=(r.j||[]).filter(b=>b!==a);save();view(0)}
function removeItem(k,j){if(k==='h'){if(!confirm('Remove from the daily list for all dates? Past completions stay in Progress.'))return;db.habits.splice(j,1)}else{let a=r.extra.splice(j-5,1)[0];r.w=r.w.filter(x=>x!==a)}save();view(0)}
function modal(title,html){if(box.open)box.close();box.innerHTML='<h2>'+title+'<button class="end plain" onclick="box.close()">✕</button></h2>'+html;box.showModal();motion17(box,[{opacity:0,transform:'translateY(55px) scale(.93)'},{opacity:1,transform:'translateY(-3px) scale(1.004)',offset:.76},{opacity:1,transform:'translateY(0) scale(1)'}],430)}
function add(h){modal(h?'New daily habit':'New task','<form><input required maxlength="100" aria-label="Name" autofocus><button class="active">Add</button></form>');box.querySelector('form').onsubmit=e=>{e.preventDefault();let v=e.target.elements[0].value.trim();if(!v||(h?db.habits:tasks.concat(r.extra)).includes(v))return alert('Enter a unique name');(h?db.habits:r.extra).push(v);box.close();save();view(0)}}
// Umm al-Qura month starts, as day offsets from 1 January 2027.
// One date key per Gregorian day keeps logs stable across moon-sighting adjustments.
const hStart=[-22,8,38,67,97,126,156,185,214,244,273,303,332,362,392]
const hNames=['Muharram','Safar','Rabi al-Awwal','Rabi al-Thani','Jumada al-Ula','Jumada al-Thani','Rajab','Sha’ban','Ramadan','Shawwal','Dhul Qa’dah','Dhul Hijjah']
function hShift(){return [-1,1].includes(db.hijriShift)?db.hijriShift:0}
function hDate(i){
 let n=i+hShift(),k=0
 while(k<13&&n>=hStart[k+1])k++
 let month=(k+6)%12,year=k>=6?1449:1448
 let day=n-hStart[k]+1,name=hNames[month]
 return {day,month,year,name,k,label:day+' '+name+' '+year+' AH'}
}
function hToday(ms){
 const i=Math.floor((ms+19800000-Date.UTC(2027,0,1))/86400000)
 return i+Number(((ms+19800000)%86400000)/60000>=salah(i)[3])
}
function hStamp(i,ms=Date.now()){
 let live=hToday(ms),night=live===i+1&&i===istDay(ms)
 return '☾ '+hDate(night?live:i).label+(night?' · After Maghrib':'')
}
let hFocus=0,hMode=false
function calendar(){
 hFocus=d;hMode=false
 modal('Calendar','<div id="dualCal">'+renderDual(true)+'</div>')
}
function hBounds(){
 if(hMode){let k=hDate(hFocus).k;return [hStart[k]-hShift(),hStart[k+1]-hShift()]}
 let mon=date(hFocus).getMonth(),a=hFocus-date(hFocus).getDate()+1
 return [a,a+new Date(2027,mon+1,0).getDate()]
}
function turnMonth(step){
 let [a,b]=hBounds()
 hFocus=Math.max(0,Math.min(364,step<0?a-1:b))
 renderDual()
}
function hAdjust(v){
 db.hijriShift=Number(v);save();view(mode);renderDual()
}
function hOpen(i){box.close();go(i)}
function renderDual(initial=false){
 let [a,b]=hBounds(),first=Math.max(0,a),last=Math.min(364,b-1)
 let h=hDate(hFocus),label=hMode?h.name+' '+h.year+' AH':fmt(hFocus,{month:'long',year:'numeric'})
 let sub=i=>hMode?fmt(i,{month:'short',year:'numeric'}):hDate(i).name+' '+hDate(i).year+' AH'
 let subtitle=sub(first)+(sub(first)===sub(last)?'':' – '+sub(last))
 let cells='<span></span>'.repeat(date(a).getDay())
 for(let i=a;i<b;i++){
  if(i<0||i>364){cells+='<span></span>';continue}
  let x=hDate(i),g=date(i).getDate(),small=hMode?g:x.day
  cells+='<button aria-label="'+fmt(i,{weekday:'long',day:'numeric',month:'long'})+' · '+x.label+'" aria-pressed="'+(i===d)+'" '+(i===istDay()?'aria-current="date" ':'')+'onclick="hOpen('+i+')" class="dualDay '+(i===d?'active':'')+'"><b>'+(hMode?x.day:g)+'</b><span class="'+(small===1?'newMonth':'')+'">'+small+'</span></button>'
 }
 let content=`
 <div class="calSwitch">${['Gregorian','☾ Hijri'].map((t,k)=>'<button aria-pressed="'+(!!k===hMode)+'" class="'+(!!k===hMode?'active':'')+'" onclick="hMode='+!!k+';renderDual()">'+t+'</button>').join('')}</div>
 <div class="calNav"><button aria-label="Previous month" onclick="turnMonth(-1)" ${a<=0?'disabled':''}>‹</button><div aria-live="polite"><strong>${label}</strong><small>${subtitle}</small></div><button aria-label="Next month" onclick="turnMonth(1)" ${b>=365?'disabled':''}>›</button></div>
 <div class="dualGrid">${['Su','Mo','Tu','We','Th','Fr','Sa'].map(s=>'<b>'+s+'</b>').join('')}${cells}</div>
 <small class="calHint">${hMode?'Hijri above · Gregorian below':'Gregorian above · Hijri below'} · Tap a day to open</small>
 <div class="calJump"><input type="date" aria-label="Jump to Gregorian date" min="2027-01-01" max="2027-12-31" value="${key(hFocus)}"><button onclick="pick()">Open</button><button onclick="hOpen(today=istDay())">Today</button></div>
 <label class="calAdjust">Local moon sighting<select aria-label="Hijri date adjustment" onchange="hAdjust(this.value)">${[-1,0,1].map(v=>'<option value="'+v+'" '+(v===hShift()?'selected':'')+'>'+['−1 day','Default','+1 day'][v+1]+'</option>').join('')}</select></label>
 <small class="calHint">Umm al-Qura estimate · Grid shows daytime dates. Today’s Hijri date changes at Maghrib in Rampur. Logs follow midnight IST.</small>`
 if(initial)return content
 document.getElementById('dualCal').innerHTML=content
 let grid=document.querySelector('.dualGrid')
 if(grid)motion17(grid,[{opacity:.35,transform:'translateY(5px)'},{opacity:1,transform:'none'}],220)
}
function pick(){let a=box.querySelector('#dualCal input');if(a.value&&a.reportValidity()){box.close();go((a.valueAsNumber-Date.UTC(2027,0,1))/86400000)}}
const skins=[["Light", "Garden", 0, "f5f7f2 ffffff 193e35 526e64 dce6de e6f2ea 155f4e fff1d1 133f36", "5bdbc1 fbc975 8bbef8 e9aafc"], ["Dark", "Garden", 1, "0f1918 192825 edf9f3 b2cbc1 374c45 263d38 216c59 46432d 103d34", "60e3b1 fbd17e 90d3ff dba0ff"], ["Ocean", "Wave", 0, "ecf5f9 fcfeff 133753 40627a cfdfec dceff7 126694 ccedef 103e67", "68edda ffd186 86cfff ffa7b9"], ["Rose", "Journal", 0, "faf2f3 fffdfc 552337 7e5061 ecd7dd fae6eb 933c59 ffe6cf 672c49", "ffcabe ffe392 80eee3 e9b6ff"], ["Midnight", "Orbit", 1, "101226 1b203b f2f1ff bcbedf 383e63 2c3154 5953a9 453350 28265a", "76f3db f9c462 9fb6ff f9a5ef"], ["Saffron", "Journal", 0, "fbf4e5 fffdf8 462c18 725534 e9d5b1 f9edd0 9a4b0b f6d089 50240e", "ffd989 fda89b 98ebca c0d1ff"], ["Graphite", "Grid", 1, "111214 1d1f22 f3f5f6 c2c6cd 3c3f46 282c30 454b56 36383b 121418", "e8ff6e ffe3aa 92c5fa f4a4f1"], ["Lavender", "Wave", 0, "f3efff fefdff 342854 695786 e4daf5 eee5ff 634594 fde5f6 342157", "ecc0ff 96e4ff ffd6a5 c5ffba"], ["Matcha", "Garden", 0, "f1f3e5 fffff8 2d391e 52633e d8dfbf e8edcf 4e6827 ffefbe 27381a", "def994 ffc467 88e0ca ffbdc4"], ["Noir", "Journal", 1, "100f0e 1b1917 fff3da cdbfa2 443b30 302a22 79572b 51412c 201b15", "f4d5a0 ffebaa f5bc82 f8cece"], ["Arctic", "Grid", 0, "edf2fa ffffff 1e324c 465978 c9d8ed e2edfc 2450a5 dee1fc 112c64", "84e3fc b5d6ff a8ffd1 ffd689"], ["Cherry", "Orbit", 1, "200d19 301623 ffeef4 ebc3d5 583048 422137 903255 592539 470e2a", "ffbbd1 ffe07a 90e9e9 d7b6ff"], ["Terracotta", "Journal", 0, "faf0e9 fffcf8 482b23 765346 ebd3c3 f5dfce 98402b fbd8a9 562719", "ffbca5 fde78e 99ebd8 c1cefc"], ["Lagoon", "Wave", 1, "071d2c 0d2b3a e7fbff acd3dc 275063 17394a 10627a 124855 072d42", "63f2e4 b0e0ff ffda86 f8a4d7"], ["Mint", "Grid", 0, "ebfaf5 fbfffc 143630 3b655b c7e8dd ddf4eb 136854 b8edd6 13453c", "77ffdc ffc37e b0e7ff c8b6ff"], ["Plum", "Garden", 1, "21132b 301e40 faf0ff ddc0ec 553769 422955 754284 6b4165 421854", "e2b4ff ffcb84 89efd5 f9aec5"], ["Espresso", "Journal", 1, "201711 31241e fcf1df dac2b2 5f463a 44332a 825432 663725 3b2017", "ffda9a fba88a cadd9b d0c2ff"], ["Aurora", "Orbit", 1, "071822 102633 e3fffa b7d5e1 29465a 193844 365986 304953 0c2640", "64ffdf c6f876 96baff e4aaff"], ["Cobalt", "Grid", 1, "080e25 111d40 f4f7ff bdcafa 2e4070 1b2b55 294eaf 17284a 0e215b", "83f2e4 ffd878 84ccff fcb3ed"], ["Sunrise", "Wave", 0, "fff4e9 fffffd 502740 78465f f1d4cc ffe5d8 943c60 ffd789 602246", "ffc68e fde69e 94ebe9 f3a4f6"], ["Peony", "Garden", 0, "f9f0f2 fefbfc 33151c 623c45 e7d0d5 f5e0e5 90374c f4e2d2 3f1821", "f48b8e f4bc8b 8bf4cf 8bf499"], ["Flamingo", "Wave", 0, "f9f0f2 fefbfc 331519 623c42 e7d0d3 f5e0e3 a52236 f1f4d2 480f17", "f4908b ebf48b 8bf4d8 8bf4d9"], ["Mars", "Orbit", 0, "f9f1f0 fefbfb 331815 62403c e7d2d0 f5e2e0 a03327 d7f4d2 461611", "f4aa8b 9bf48b 8bf4f2 8bbef4"], ["Signal", "Grid", 0, "f9f0f1 fefbfb 331516 623c3d e7d0d1 f5e0e1 b0171c d2f4e5 4d0a0c", "f49c8b 8bf4c6 8bf4e4 a38bf4"], ["Clay", "Journal", 0, "f9f2f0 fefcfb 331b15 62443c e7d5d0 f5e5e0 884f3f f4d2e1 3b221b", "f4b78b f48bba 8be9f4 ddf48b"], ["Coral", "Garden", 0, "f9f2f0 fefcfb 331915 62423c e7d3d0 f5e3e0 904437 eff4d2 3f1e18", "f4b08b e6f48b 8bf0f4 8bf4df"], ["Apricot", "Wave", 0, "f9f4f0 fefcfb 332115 624b3c e7d9d0 f5e9e0 a15421 d5f4d2 48260f", "f4ca8b 94f48b 8bd6f4 8bb7f4"], ["Ember", "Orbit", 0, "f9f3f0 fefcfb 331d15 62473c e7d6d0 f5e6e0 a04927 d2f4dd 462011", "f4be8b 8bf4ac 8be2f4 8b8df4"], ["Copper", "Grid", 0, "f9f3f0 fefcfb 331f15 62493c e7d7d0 f5e7e0 b04a17 d2ecf4 4d200a", "f4c38b 8bddf4 8bddf4 e78bf4"], ["Peach", "Journal", 0, "f9f4f0 fefcfb 332215 624d3c e7dad0 f5eae0 88603f f4d4d2 3b2a1b", "f4cf8b f4928b 8bd1f4 a7f48b"], ["Hibiscus", "Garden", 0, "f9f0f5 fefbfd 331525 623c51 e7d0dc f5e0ec 903768 f4ead2 3f182d", "f48bb0 f4d68b 8bf4ae 8bf4b3"], ["Dune", "Wave", 0, "f9f6f0 fefdfb 332715 62533c e7ded0 f5ede0 8c5f1d d2f4e0 48310f", "f4df8b 8bf4b5 8bc1f4 928bf4"], ["Solar", "Orbit", 0, "f9f7f0 fefdfb 332a15 62573c e7e0d0 f5efe0 836620 d2f3f4 463611", "f4e98b 8bf2f4 8bb7f4 d28bf4"], ["Amber", "Grid", 0, "f9f7f0 fefdfb 332b15 62593c e7e1d0 f5f0e0 836611 d2d5f4 4d3c0a", "f4ee8b 8b94f4 8bb1f4 f48bb7"], ["Maple", "Journal", 0, "f9f5f0 fefdfb 332515 62513c e7dcd0 f5ece0 85643d f4e1d2 3b2d1b", "f4d98b f4ba8b 8bc6f4 8bf497"], ["Honey", "Garden", 0, "f9f6f0 fefdfb 332915 62563c e7dfd0 f5eee0 7e6530 e7f4d2 3f3318", "f4e78b cbf48b 8bb8f4 8beef4"], ["Citrus", "Wave", 0, "f9f8f0 fefdfb 333015 625e3c e7e4d0 f5f3e0 726917 d2f4d7 48420f", "e9f48b 8bf499 8ba2f4 8ba0f4"], ["Comet", "Orbit", 0, "f9f9f0 fefefb 323315 61623c e6e7d0 f4f5e0 686b1a d2f4ec 444611", "dbf48b 8bf4dd 8b94f4 ba8bf4"], ["Lime", "Grid", 0, "f6f9f0 fdfefb 293315 55623c dfe7d0 eef5e0 50710f d2d4f4 364d0a", "bcf48b 8b92f4 a28bf4 f48bb5"], ["Sand", "Journal", 0, "f9f6f0 fefdfb 332815 62553c e7dfd0 f5eee0 7e663a f4d2d3 3b301b", "f4e48b f48b8d 8bbcf4 b0f48b"], ["Olive", "Garden", 0, "f7f9f0 fdfefb 2c3315 5a623c e2e7d0 f0f5e0 606f2a d2f4d9 363f18", "c8f48b 8bf4a0 958bf4 8b99f4"], ["Reef", "Wave", 0, "f0f9f4 fbfefc 153321 3c624c d0e7d9 e0f5e9 187740 d2d4f4 0f4827", "8bf4cb 8b92f4 f48bd4 f48bb5"], ["Nebula", "Orbit", 0, "f6f9f0 fdfefb 273315 53623c dee7d0 edf5e0 50731c d2e5f4 314611", "b5f48b 8bc6f4 a98bf4 f48be9"], ["Forest", "Grid", 0, "f0f9f0 fbfefb 153315 3c623c d0e7d0 e0f5e0 107a10 f0d2f4 0a4d0a", "8bf4a0 e78bf4 e78bf4 f4c48b"], ["Wheat", "Journal", 0, "f9f8f0 fefdfb 332d15 625b3c e7e3d0 f5f1e0 736835 f4e1d2 3b361b", "f2f48b f4b88b 8baaf4 8bf495"], ["Fern", "Garden", 0, "f1f9f0 fbfefb 173315 3f623c d2e7d0 e2f5e0 33762d d2eef4 1b3f18", "8bf497 8be0f4 df8bf4 e48bf4"], ["Palm", "Wave", 0, "f0f9f7 fbfefd 15332a 3c6257 d0e7e0 e0f5ef 18775c e4d2f4 0f4838", "8bf4eb c18bf4 f48bb5 f49e8b"], ["Pulsar", "Orbit", 0, "f0f9f2 fbfefc 15331b 3c6244 d0e7d5 e0f5e5 1d7730 e4d2f4 11461c", "8bf4b7 c38bf4 f48be9 f4a08b"], ["Circuit", "Grid", 0, "f0f9f5 fbfefc 153324 3c6250 d0e7dc e0f5eb 107a47 f4d2dd 0a4d2c", "8bf4d6 f48bac f48bca cff48b"], ["Sage", "Journal", 0, "f4f9f0 fcfefb 223315 4d623c dae7d0 eaf5e0 517335 e5f4d2 2a3b1b", "a5f48b c4f48b b88bf4 8be7f4"], ["Moss", "Garden", 0, "f4f9f0 fcfefb 213315 4c623c d9e7d0 e9f5e0 49732b d2f4dc 283f18", "a2f48b 8bf4a9 bc8bf4 8b90f4"], ["Sea Mist", "Wave", 0, "f0f9f8 fbfefd 15332f 3c625d d0e7e4 e0f5f2 18776a d5d2f4 0f4840", "8bedf4 958bf4 f48ba5 f48ba3"], ["Borealis", "Orbit", 0, "f0f9f7 fbfefd 15332c 3c625a d0e7e2 e0f5f0 1d7764 e4d2f4 11463a", "8bf4f2 c38bf4 f48bae f4a08b"], ["Matrix", "Grid", 0, "f0f9f7 fbfefd 15332c 3c6259 d0e7e1 e0f5f0 0f755e f4d2e7 0a4d3d", "8bf4f0 f48bcd f48bb0 f0f48b"], ["Willow", "Journal", 0, "f0f9f1 fbfefc 153319 3c6241 d0e7d3 e0f5e3 37773f e4f4d2 1b3b20", "8bf4ae c3f48b f48bf2 8be6f4"], ["Jade", "Garden", 0, "f0f9f6 fbfefd 153328 3c6254 d0e7de e0f5ed 2d765b d2dff4 183f31", "8bf4e2 8bb3f4 f48bbe f48bd6"], ["Surf", "Wave", 0, "f0f9f9 fbfefe 153133 3c6062 d0e6e7 e0f4f5 187277 e5d2f4 0f4548", "8bd9f4 c68bf4 f48b92 f4a38b"], ["Venus", "Orbit", 0, "f0f9f9 fbfefe 153233 3c6162 d0e6e7 e0f4f5 1d7477 f4d2f2 114446", "8bdbf4 f48bed f48b94 f4d88b"], ["Teal", "Grid", 0, "f0f9f9 fbfefe 153331 3c625f d0e7e5 e0f5f3 0f756f f4d2d8 0a4d48", "8be6f4 f48b9e f48b9e c1f48b"], ["Eucalyptus", "Journal", 0, "f0f9f5 fbfefc 153324 3c6250 d0e7dc e0f5eb 357355 d2f4d7 1b3b2c", "8bf4d6 8bf499 f48bca 8ba0f4"], ["Clover", "Garden", 0, "f0f9f3 fbfefc 15331e 3c6247 d0e7d7 e0f5e7 2d7643 d2e1f4 183f24", "8bf4bf 8bb8f4 f48be0 f48bdb"], ["Aqua", "Wave", 0, "f0f8f9 fbfdfe 152e33 3c5c62 d0e3e7 e0f1f5 1b7283 f3d2f4 0f3e48", "8bcdf4 f08bf4 f4908b f4cd8b"], ["Neptune", "Orbit", 0, "f0f4f9 fbfcfe 152333 3c4e62 d0dbe7 e0eaf5 275fa0 f4d2d7 112a46", "8ba7f4 f48b9b f4b78b bef48b"], ["Cyan", "Grid", 0, "f0f8f9 fbfdfe 152f33 3c5d62 d0e4e7 e0f2f5 117483 f4dcd2 0a444d", "8bd1f4 f4aa8b f48d8b 8ef48b"], ["Pine", "Journal", 0, "f0f9f8 fbfefd 15332e 3c625c d0e7e3 e0f5f1 357369 d2f4eb 1b3b36", "8bf0f4 8bf4d8 f48ba9 b58bf4"], ["Cypress", "Garden", 0, "f0f9f8 fbfefd 15332e 3c625c d0e7e3 e0f5f1 2b7367 d2e2f4 183f38", "8bf0f4 8bbcf4 f48ba9 f48bdf"], ["Tide", "Wave", 0, "f0f6f9 fbfdfe 152833 3c5562 d0dfe7 e0eef5 1f6e98 e6d2f4 0f3448", "8bbaf4 c88bf4 f4a38b f4a58b"], ["Galaxy", "Orbit", 0, "f0f1f9 fbfbfe 151833 3c4162 d0d3e7 e0e3f5 2735a0 f4d2de 111746", "948bf4 f48bb1 f4db8b d4f48b"], ["Ice Blue", "Grid", 0, "f0f6f9 fbfdfe 152933 3c5662 d0dfe7 e0eef5 146f99 f4d2d5 0a384d", "8bbef4 f48b94 f4a08b b7f48b"], ["Seafoam", "Journal", 0, "f0f9f9 fbfefe 153133 3c5f62 d0e5e7 e0f3f5 377377 d2f4e0 1b393b", "8bd8f4 8bf4b5 f48b90 928bf4"], ["Spruce", "Garden", 0, "f0f9f9 fbfefe 153133 3c5f62 d0e5e7 e0f3f5 2d7176 d4d2f4 183c3f", "8bd8f4 908bf4 f48b90 f48ba9"], ["Pacific", "Wave", 0, "f0f5f9 fbfcfe 152433 3c5062 d0dce7 e0ebf5 2266a5 f4d2f4 0f2c48", "8bacf4 f48bf4 f4b18b f4d18b"], ["Cosmos", "Orbit", 0, "f1f0f9 fbfbfe 181533 403c62 d2d0e7 e2e0f5 3327a0 f4d7d2 161146", "aa8bf4 f4998b f4f28b a0f48b"], ["Azure", "Grid", 0, "f0f4f9 fbfcfe 152233 3c4d62 d0dae7 e0eaf5 175cb0 f4e1d2 0a284d", "8ba5f4 f4b88b f4b88b 8bf495"], ["Ink", "Journal", 0, "f0f6f9 fbfdfe 152633 3c5262 d0dde7 e0ecf5 3f6a88 d2f3f4 1b2e3b", "8bb3f4 8bf0f4 f4aa8b d48bf4"], ["Iris", "Garden", 0, "f0f0f9 fbfbfe 151533 3c3d62 d0d0e7 e0e1f5 373890 f4d2eb 18183f", "9e8bf4 f48bd9 f4e68b f4eb8b"], ["Glacier", "Wave", 0, "f0f4f9 fbfcfe 152033 3c4a62 d0d8e7 e0e8f5 2252a5 f4d2e5 0f2448", "8b9cf4 f48bc6 f4c18b e9f48b"], ["Eclipse", "Orbit", 0, "f3f0f9 fcfbfe 1e1533 483c62 d7d0e7 e7e0f5 4d27a0 f4e7d2 221146", "c18bf4 f4cd8b dff48b 8bf4aa"], ["Denim", "Grid", 0, "f0f3f9 fbfcfe 151e33 3c4862 d0d7e7 e0e7f5 1747b0 f4efd2 0a1f4d", "8b97f4 f4e48b f4c68b 8bf4c1"], ["Rain", "Journal", 0, "f0f3f9 fbfcfe 151f33 3c4962 d0d8e7 e0e8f5 3f5888 d2e1f4 1b273b", "8b9bf4 8bbaf4 f4c38b f48bdd"], ["Lilac", "Garden", 0, "f4f0f9 fcfbfe 201533 4a3c62 d8d0e7 e8e0f5 583790 f4d2f2 26183f", "c68bf4 f48bed d9f48b f4d88b"], ["Fjord", "Wave", 0, "f0f2f9 fbfcfe 151b33 3c4462 d0d5e7 e0e5f5 223ea5 f4d2f3 0f1b48", "8b8df4 f48bf2 f4d18b f4d28b"], ["Nova", "Orbit", 0, "f6f0f9 fdfbfe 261533 523c62 ddd0e7 ece0f5 6e27a0 f4ddd2 301146", "dd8bf4 f4ae8b c3f48b 8bf48b"], ["Electric", "Grid", 0, "f0f0f9 fbfbfe 151533 3d3c62 d0d0e7 e1e0f5 1917b0 f4e7d2 0b0a4d", "a28bf4 f4cb8b f4e98b 8bf4a9"], ["Porcelain", "Journal", 0, "f0f2f9 fbfcfe 151933 3c4262 d0d3e7 e0e3f5 3f4a88 d2eef4 1b203b", "908bf4 8be0f4 f4d88b e48bf4"], ["Orchid", "Garden", 0, "f7f0f9 fdfbfe 2b1533 593c62 e1d0e7 f0e0f5 7a3790 f4d2db 35183f", "ee8bf4 f48ba7 b1f48b caf48b"], ["Indigo", "Wave", 0, "f1f0f9 fbfbfe 171533 3f3c62 d2d0e7 e2e0f5 2d22a5 f4d2e0 140f48", "a98bf4 f48bb5 f4f08b d8f48b"], ["Saturn", "Orbit", 0, "f8f0f9 fdfbfe 2f1533 5d3c62 e4d0e7 f2e0f5 9027a0 f4f0d2 3f1146", "f48bed f4e98b a5f48b 8bf4c6"], ["Pixel", "Grid", 0, "f4f0f9 fcfbfe 211533 4b3c62 d9d0e7 e9e0f5 5417b0 eaf4d2 250a4d", "ca8bf4 d6f48b d6f48b 8bf4ee"], ["Wisteria", "Journal", 0, "f5f0f9 fcfbfe 241533 4f3c62 dbd0e7 ebe0f5 633f88 d6d2f4 2b1b3b", "d48bf4 978bf4 cbf48b f48ba2"], ["Heather", "Garden", 0, "f9f0f9 fefbfe 331533 623c62 e7d0e7 f5e0f5 903790 f4dbd2 3f183f", "f48bdf f4a78b 97f48b 92f48b"], ["Bay", "Wave", 0, "f4f0f9 fcfbfe 221533 4d3c62 dad0e7 e9e0f5 5b22a5 f4dad2 280f48", "cd8bf4 f4a38b d2f48b 95f48b"], ["Violet", "Orbit", 0, "f9f0f9 fefbfe 331532 623c61 e7d0e6 f5e0f4 a0279c e8f4d2 461144", "f48bdb cff48b 94f48b 8bf2f4"], ["Magenta", "Grid", 0, "f9f0f8 fefbfd 331530 623c5e e7d0e4 f5e0f3 b017a1 d2f4db 4d0a46", "f48bd4 8bf4a7 8df48b 8b92f4"], ["Mulberry", "Journal", 0, "f9f0f8 fefbfd 33152e 623c5c e7d0e3 f5e0f1 883f7c f4d2f2 3b1b36", "f48bcd f48bed 8bf490 f4d88b"], ["Lotus", "Garden", 0, "f9f0f7 fefbfd 33152b 623c58 e7d0e1 f5e0ef 903778 f4d2d3 3f1834", "f48bc3 f48b8e 8bf49b b1f48b"], ["Shell", "Wave", 0, "f9f0f4 fefbfc 331521 623c4c e7d0d9 f5e0e9 a52259 f4eed2 480f27", "f48ba2 f4e08b 8bf4bc 8bf4be"], ["Supermoon", "Orbit", 0, "f9f0f6 fefbfd 331529 623c55 e7d0df f5e0ee a02778 f1f4d2 461134", "f48bbc ebf48b 8bf4a2 8bf4d9"], ["Ruby", "Grid", 0, "f9f0f4 fefbfc 331520 623c4a e7d0d8 f5e0e8 b0174f d2f4da 4d0a22", "f48b9c 8bf4a3 8bf4c1 8b95f4"], ["Blush", "Journal", 0, "f9f0f4 fefbfc 331520 623c4a e7d0d8 f5e0e8 883f5a f3d2f4 3b1b27", "f48b9c f08bf4 8bf4c1 f4cd8b"]],reverseSkins=[["0d1b18 182a26 f1f8f7 bbd8d1 365951 223f38 2d7665 283c4d 153730", "8bf4f0 8bc2f4 f48baf f48be5"], ["f0f9f7 fbfefd 15332b 3c6258 d0e7e1 e0f5f0 2d7664 d2e5f4 183f35", "8bf4ee 8bc5f4 f48bb2 f48be8"], ["0d161b 18242a f1f6f8 bbced8 364c59 22353f 1f6e98 3e284d 0d2e3f", "8bbaf4 c88bf4 f4a48b f4a68b"], ["1b0d12 2a181e f8f1f4 d8bbc5 593642 3f222c 9a4762 4d284d 341822", "f48b99 f48bf4 8bf4c4 f4d18b"], ["f1f0f9 fbfbfe 171533 3f3c62 d1d0e7 e2e0f5 2f27a0 f4d2d8 151146", "a78bf4 f48b9e f4ef8b c1f48b"], ["1b140d 2a2018 f8f4f1 d8c8bb 594636 3f2f22 88603f 4d2830 342518", "f4cf8b f48ba2 8bd1f4 c5f48b"], ["f0f3f9 fbfcfe 151f33 3c4962 d0d8e7 e0e8f5 174db0 f4dad2 0a224d", "8b9bf4 f4a58b f4c28b 94f48b"], ["130d1b 1f182a f4f1f8 c6bbd8 433659 2d223f 5e26ba 4d2836 200d3f", "c88bf4 f48bb3 d8f48b d6f48b"], ["161b0d 232a18 f6f8f1 ccd8bb 4b5936 333f22 56732b 284d2c 2a3715", "b5f48b 8bf495 a98bf4 8ba3f4"], ["f9f5f0 fefdfb 332615 62513c e7ddd0 f5ece0 81633b f4d2d6 3b2d1b", "f4db8b f48b96 8bc5f4 b9f48b"], ["0d121b 181e2a f1f4f8 bbc5d8 364259 222c3f 1a55c7 4d3228 091d44", "8b9af4 f4a68b f4c48b 93f48b"], ["f9f0f4 fefbfc 331520 623c4a e7d0d8 f5e0e8 a02754 e7f4d2 461125", "f48b9d ccf48b 8bf4c0 8beff4"], ["1b100d 2a1b18 f8f3f1 d8c1bb 593d36 3f2822 9a5747 4d283a 341e18", "f4b48b f48bbd 8becf4 dff48b"], ["f0f7f9 fbfdfe 152c33 3c5962 d0e2e7 e0f0f5 1d738c e2d2f4 0f3b48", "8bc7f4 bb8bf4 f4968b f4988b"], ["0d1b18 182a26 f1f8f7 bbd8d1 365950 223f38 0f755d 4d2840 094436", "8bf4f0 f48bcd f48bb0 f0f48b"], ["f7f0f9 fdfbfe 2c1533 593c62 e2d0e7 f0e0f5 7c3790 f4d2e4 36183f", "f18bf4 f48bc2 aff48b e5f48b"], ["f9f4f0 fefcfb 332115 624c3c e7dad0 f5e9e0 885e3f f4d2da 3b291b", "f4cc8b f48ba4 8bd3f4 c7f48b"], ["f0f4f9 fbfcfe 152233 3c4d62 d0dae7 e0e9f5 275ca0 f4d2e9 112846", "8ba4f4 f48bd3 f4ba8b f4f18b"], ["f0f3f9 fbfcfe 151d33 3c4762 d0d6e7 e0e6f5 1741b0 f4ddd2 0a1c4d", "8b93f4 f4ad8b f4ca8b 8cf48b"], ["1b0d13 2a181f f8f1f4 d8bbc7 593644 3f222e ba2663 4d4728 3f0d22", "f48ba1 f4e18b 8bf4bd 8bf4be"], ["1b0d11 2a181c f8f1f3 d8bbc2 59363e 3f2229 a33e55 4d3928 37151d", "f48b8e f4bc8b 8bf4cf 8bf499"], ["1b0d10 2a181b f8f1f2 d8bbbf 59363b 3f2226 ba263c 4a4d28 3f0d15", "f4908b ebf48b 8bf4d8 8bf4d9"], ["1b0f0d 2a1a18 f8f2f1 d8bebb 593a36 3f2522 b5392c 2e4d28 3e140f", "f4aa8b 9bf48b 8bf4f2 8bbef4"], ["1b0d0e 2a1818 f8f1f1 d8bbbc 593637 3f2223 c71a20 284d3d 44090b", "f49c8b 8bf4c6 8bf4e4 a38bf4"], ["1b100d 2a1c18 f8f3f1 d8c1bb 593e36 3f2822 9a5947 4d2839 341e18", "f4b78b f48bba 8be9f4 ddf48b"], ["1b100d 2a1b18 f8f2f1 d8bfbb 593b36 3f2622 a34d3e 484d28 371a15", "f4b08b e6f48b 8bf0f4 8bf4df"], ["1b130d 2a1f18 f8f4f1 d8c7bb 594436 3f2e22 a15421 2b4d28 3f210d", "f4ca8b 94f48b 8bd6f4 8bb7f4"], ["1b110d 2a1d18 f8f3f1 d8c3bb 594036 3f2a22 a84d29 284d34 3e1c0f", "f4be8b 8bf4ac 8be2f4 8b8df4"], ["1b120d 2a1e18 f8f4f1 d8c5bb 594236 3f2c22 b04a17 28454d 441c09", "f4c38b 8bddf4 8bddf4 e78bf4"], ["1b140d 2a2018 f8f4f1 d8c8bb 594636 3f2f22 88603f 4d2a28 342518", "f4cf8b f4928b 8bd1f4 a7f48b"], ["1b0d15 2a1822 f8f1f5 d8bbcb 593649 3f2232 a33e75 4d4328 371528", "f48bb0 f4d68b 8bf4ae 8bf4b3"], ["1b160d 2a2318 f8f6f1 d8ccbb 594b36 3f3322 8c5f1d 284d37 3f2b0d", "f4df8b 8bf4b5 8bc1f4 928bf4"], ["1b170d 2a2518 f8f6f1 d8cfbb 594e36 3f3622 836620 284d4d 3e300f", "f4e98b 8bf2f4 8bb7f4 d28bf4"], ["1b180d 2a2618 f8f7f1 d8d1bb 595036 3f3822 836611 282b4d 443509", "f4ee8b 8b94f4 8bb1f4 f48bb7"], ["1b150d 2a2218 f8f5f1 d8cbbb 594936 3f3222 85643d 4d3928 342818", "f4d98b f4ba8b 8bc6f4 8bf497"], ["1b170d 2a2518 f8f6f1 d8cfbb 594e36 3f3622 7e6530 3f4d28 372d15", "f4e78b cbf48b 8bb8f4 8beef4"], ["1b1a0d 2a2918 f8f8f1 d8d5bb 595536 3f3c22 726917 284d2d 3f3a0d", "e9f48b 8bf499 8ba2f4 8ba0f4"], ["1b1b0d 2a2a18 f8f8f1 d7d8bb 575936 3e3f22 686b1a 284d45 3c3e0f", "dbf48b 8bf4dd 8b94f4 ba8bf4"], ["171b0d 242a18 f6f8f1 ced8bb 4d5936 353f22 50710f 282a4d 304409", "bcf48b 8b92f4 a28bf4 f48bb5"], ["1b160d 2a2418 f8f6f1 d8cebb 594d36 3f3522 7e663a 4d2829 342a18", "f4e48b f48b8d 8bbcf4 b0f48b"], ["181b0d 262a18 f7f8f1 d2d8bb 515936 393f22 606f2a 284d2f 303715", "c8f48b 8bf4a0 958bf4 8b99f4"], ["0d1b13 182a20 f1f8f4 bbd8c7 365945 223f2e 187740 282a4d 0d3f22", "8bf4cb 8b92f4 f48bd4 f48bb5"], ["161b0d 232a18 f6f8f1 ccd8bb 4b5936 333f22 50731c 283d4d 2b3e0f", "b5f48b 8bc6f4 a98bf4 f48be9"], ["0d1b0d 182a18 f1f8f1 bbd8bb 365936 223f22 107a10 49284d 094409", "8bf4a0 e78bf4 e78bf4 f4c48b"], ["1b190d 2a2718 f8f7f1 d8d3bb 595236 3f3a22 736835 4d3828 342f18", "f2f48b f4b88b 8baaf4 8bf495"], ["0f1b0d 192a18 f2f8f1 bdd8bb 395936 243f22 33762d 28474d 183715", "8bf497 8be0f4 df8bf4 e48bf4"], ["0d1b17 182a25 f1f8f6 bbd8d0 36594f 223f37 18775c 3b284d 0d3f31", "8bf4eb c18bf4 f48bb5 f49e8b"], ["0d1b10 182a1c f1f8f3 bbd8c1 36593e 223f28 1d7730 3c284d 0f3e19", "8bf4b7 c38bf4 f48be9 f4a08b"], ["0d1b15 182a21 f1f8f5 bbd8ca 365948 223f31 107a47 4d2834 094427", "8bf4d6 f48bac f48bca cff48b"], ["141b0d 202a18 f4f8f1 c8d8bb 465936 2f3f22 517335 3d4d28 253418", "a5f48b c4f48b b88bf4 8be7f4"], ["131b0d 202a18 f4f8f1 c7d8bb 455936 2e3f22 49732b 284d33 233715", "a2f48b 8bf4a9 bc8bf4 8b90f4"], ["0d1b19 182a28 f1f8f7 bbd8d4 365954 223f3b 18776a 2c284d 0d3f39", "8bedf4 958bf4 f48ba5 f48ba3"], ["0d1b18 182a26 f1f8f7 bbd8d2 365951 223f39 1d7764 3c284d 0f3e33", "8bf4f2 c38bf4 f48bae f4a08b"], ["0d1b18 182a26 f1f8f7 bbd8d1 365951 223f38 0f755e 4d2840 094436", "8bf4f0 f48bcd f48bb0 f0f48b"], ["0d1b0f 182a1a f1f8f2 bbd8bf 36593b 223f26 37773f 3c4d28 18341c", "8bf4ae c3f48b f48bf2 8be6f4"], ["0d1b16 182a24 f1f8f6 bbd8cd 36594c 223f34 2d765b 28364d 15372b", "8bf4e2 8bb3f4 f48bbe f48bd6"], ["0d1b1b 182a2a f1f8f8 bbd6d8 365759 223e3f 187277 3d284d 0d3d3f", "8bd9f4 c68bf4 f48b92 f4a38b"], ["0d1b1b 182a2a f1f8f8 bbd7d8 365759 223e3f 1d7477 4d284b 0f3c3e", "8bdbf4 f48bed f48b94 f4d88b"], ["0d1b1a 182a29 f1f8f8 bbd8d6 365956 223f3d 0f756f 4d282f 094440", "8be6f4 f48b9e f48b9e c1f48b"], ["0d1b15 182a21 f1f8f5 bbd8ca 365948 223f31 357355 284d2d 183427", "8bf4d6 8bf499 f48bca 8ba0f4"], ["0d1b12 182a1d f1f8f3 bbd8c4 365941 223f2b 2d7643 28384d 15371f", "8bf4bf 8bb8f4 f48be0 f48bdb"], ["0d191b 18272a f1f7f8 bbd3d8 365359 223a3f 1b7283 4c284d 0d373f", "8bcdf4 f08bf4 f4908b f4cd8b"], ["0d141b 18212a f1f5f8 bbc8d8 364659 222f3f 2b69b1 4d282e 0f253e", "8ba7f4 f48b9b f4b78b bef48b"], ["0d191b 18282a f1f7f8 bbd4d8 365459 223b3f 117483 4d3328 093c44", "8bd1f4 f4aa8b f48d8b 8ef48b"], ["0d1b19 182a27 f1f8f7 bbd8d3 365953 223f3a 357369 284d43 183430", "8bf0f4 8bf4d8 f48ba9 b58bf4"], ["0d1b19 182a27 f1f8f7 bbd8d3 365953 223f3a 2b7367 28394d 153732", "8bf0f4 8bbcf4 f48ba9 f48bdf"], ["0d161b 18242a f1f6f8 bbced8 364d59 22353f 1f6e98 3e284d 0d2e3f", "8bbaf4 c88bf4 f4a38b f4a58b"], ["0d0f1b 181a2a f1f2f8 bbbed8 363a59 22253f 2c3cb5 4d2836 0f143e", "948bf4 f48bb1 f4db8b d4f48b"], ["0d171b 18252a f1f6f8 bbcfd8 364e59 22363f 146f99 4d282b 093144", "8bbef4 f48b94 f4a08b b7f48b"], ["0d1a1b 18292a f1f8f8 bbd6d8 365659 223d3f 377377 284d37 183334", "8bd8f4 8bf4b5 f48b90 928bf4"], ["0d1a1b 18292a f1f8f8 bbd6d8 365659 223d3f 2d7176 2a284d 153537", "8bd8f4 908bf4 f48b90 f48ba9"], ["0d151b 18212a f1f5f8 bbcad8 364859 22313f 246bae 4d284d 0d273f", "8bacf4 f48bf4 f4b18b f4d18b"], ["0f0d1b 1a182a f2f1f8 bebbd8 3a3659 25223f 392cb5 4d2d28 140f3e", "aa8bf4 f4998b f4f28b a0f48b"], ["0d141b 18202a f1f4f8 bbc8d8 364659 222f3f 1a68c7 4d3828 092344", "8ba5f4 f4b88b f4b88b 8bf495"], ["0d161b 18232a f1f5f8 bbccd8 364a59 22333f 406c8c 284c4d 182934", "8bb3f4 8bf0f4 f4aa8b d48bf4"], ["0d0e1b 18182a f1f1f8 bbbbd8 363759 22223f 3e3fa3 4d2844 151637", "9e8bf4 f48bd9 f4e68b f4eb8b"], ["0d131b 181f2a f1f4f8 bbc6d8 364359 222d3f 265cba 4d283d 0d203f", "8b9cf4 f48bc6 f4c18b e9f48b"], ["120d1b 1e182a f3f1f8 c4bbd8 413659 2b223f 572cb5 4d4028 1e0f3e", "c18bf4 f4cd8b dff48b 8bf4aa"], ["0d121b 181e2a f1f3f8 bbc4d8 364159 222b3f 1a51c7 4d4828 091b44", "8b97f4 f4e48b f4c68b 8bf4c1"], ["0d121b 181e2a f1f4f8 bbc5d8 364259 222c3f 47649a 28394d 182234", "8b9bf4 8bbaf4 f4c38b f48bdd"], ["130d1b 1f182a f4f1f8 c6bbd8 433659 2d223f 633ea3 4d284b 221537", "c68bf4 f48bed d9f48b f4d88b"], ["0d101b 181c2a f1f3f8 bbc1d8 363e59 22283f 2646ba 4d284d 0d183f", "8b8df4 f48bf2 f4d18b f4d28b"], ["160d1b 23182a f5f1f8 ccbbd8 4a3659 33223f 7c2cb5 4d3428 2a0f3e", "dd8bf4 f4ae8b c3f48b 8bf48b"], ["0e0d1b 18182a f1f1f8 bbbbd8 373659 22223f 1d1ac7 4d3f28 0a0944", "a28bf4 f4cb8b f4e98b 8bf4a9"], ["0d101b 181b2a f1f2f8 bbbfd8 363b59 22263f 47539a 28474d 181c34", "908bf4 8be0f4 f4d88b e48bf4"], ["180d1b 26182a f7f1f8 d1bbd8 503659 38223f 893ea3 4d2832 2f1537", "ee8bf4 f48ba7 b1f48b caf48b"], ["0f0d1b 19182a f2f1f8 bdbbd8 393659 24223f 3226ba 4d2837 110d3f", "a98bf4 f48bb5 f4f08b d8f48b"], ["190d1b 28182a f7f1f8 d4bbd8 543659 3b223f a22cb5 4d4a28 370f3e", "f48bed f4e98b a5f48b 8bf4c6"], ["130d1b 1f182a f4f1f8 c7bbd8 443659 2e223f 5f1ac7 434d28 200944", "ca8bf4 d6f48b d6f48b 8bf4ee"], ["140d1b 21182a f5f1f8 c9bbd8 473659 30223f 70479a 2c284d 261834", "d48bf4 978bf4 cbf48b f48ba2"], ["1b0d1b 2a182a f8f1f8 d8bbd8 593659 3f223f a33ea3 4d3228 371537", "f48bdf f4a78b 97f48b 92f48b"], ["130d1b 20182a f4f1f8 c8bbd8 453659 2f223f 6626ba 4d3128 230d3f", "cd8bf4 f4a38b d2f48b 95f48b"], ["1b0d1b 2a182a f8f1f8 d8bbd7 593657 3f223e b12bac 404d28 3e0f3c", "f48bdb cff48b 94f48b 8bf2f4"], ["1b0d1a 2a1829 f8f1f8 d8bbd5 593655 3f223c b918a9 284d32 44093e", "f48bd4 8bf4a7 8df48b 8b92f4"], ["1b0d19 2a1827 f8f1f7 d8bbd3 593653 3f223a 9a478c 4d284b 341830", "f48bcd f48bed 8bf490 f4d88b"], ["1b0d18 2a1825 f8f1f6 d8bbd0 59364f 3f2237 a33e88 4d2829 37152e", "f48bc3 f48b8e 8bf49b b1f48b"], ["1b0d13 2a1820 f8f1f4 d8bbc7 593645 3f222e ba2664 4d4728 3f0d22", "f48ba2 f4e08b 8bf4bc 8bf4be"], ["1b0d17 2a1824 f8f1f6 d8bbce 59364d 3f2235 b52c87 4a4d28 3e0f2e", "f48bbc ebf48b 8bf4a2 8bf4d9"], ["1b0d13 2a181f f8f1f4 d8bbc6 593643 3f222d c71a59 284d31 44091e", "f48b9c 8bf4a3 8bf4c1 8b95f4"], ["1b0d13 2a181f f8f1f4 d8bbc6 593643 3f222d 9a4765 4c284d 341822", "f48b9c f08bf4 8bf4c1 f4cd8b"]]
const palettes=skins.map(s=>s[0])
function themeIndex(){
 let at=Math.max(0,palettes.indexOf(db.look))
 if(!db.rotateLook||!Number.isInteger(db.lookStart))return at
 let offset=((today-db.lookStart)%skins.length+skins.length)%skins.length
 if(Array.isArray(db.shuffleOrder)&&db.shuffleOrder.length===skins.length&&db.shuffleOrder[0]===at&&Number.isInteger(db.shuffleOrder[offset])&&skins[db.shuffleOrder[offset]])return db.shuffleOrder[offset]
 return (at+offset)%skins.length
}
function visibleSkin(){return skins[themeIndex()]}
function darkNow(){return typeof db.nightMode==='boolean'?db.nightMode:!!visibleSkin()[2]}
function themePair(i,night){
 let a=skins[i]
 return !!a[2]===night?a:[a[0],a[1],+night,...reverseSkins[i]]
}
function randomOrder(start){
 const a=skins.map((_,i)=>i).filter(i=>i!==start)
 for(let j=a.length-1;j>0;j--){let i=Math.floor(Math.random()*(j+1));[a[i],a[j]]=[a[j],a[i]]}
 return [start,...a]
}
function setRotation(value){
 const i=themeIndex()
 db.nightMode=darkNow();db.look=palettes[i];db.lookStart=today;db.rotateLook=value!=='fixed'
 db.shuffleOrder=value==='shuffle'?randomOrder(i):null;applyLook();save()
}
function rotateSkins(on){setRotation(on?'sequence':'fixed')}
function applyLook(){
 const root=document.documentElement,z=themePair(themeIndex(),darkNow());root.style?.setProperty('--readSize',arabicSize()+'px')
 root.dataset.look=z[0];root.dataset.style=z[1];root.dataset.shade=z[2]?'night':'day';root.dataset.motion=db.still?'off':'on'
 root.dataset.glass=db.glass===false?'off':'on'
 let v=(z[3]+' '+z[4]).split(' ')
 if(z[2])v.splice(0,6,'000000','090a0a','f4f6f6','b6bdbc','303433','181b1b')
 document.querySelector('meta[name=theme-color]')?.setAttribute('content',z[2]?'#000000':'#145d50')
 ;['bg','paper','ink','soft','line','tint','accent','wash','deep','c0','c1','c2','c3'].forEach((k,i)=>root.style?.setProperty('--'+k,'#'+v[i]))
 window.hayatRefresh?.();document.querySelectorAll('.shadeToggle').forEach(b=>{
 let txt=z[2]?'☀':'☾',name=z[2]?'Switch to light mode':'Switch to AMOLED dark mode'
 b.textContent=b.id==='themeMode'?txt+(z[2]?' Light':' AMOLED'):txt;b.title=name;b.setAttribute('aria-label',name)
 })
}
let findTheme='',styleChoice='All'
function themeTiles(){
 return skins.map((s,i)=>{
 let [v,style,dark,p,colors]=themePair(i,darkNow())
 if((styleChoice!=='All'&&style!==styleChoice)||!v.toLowerCase().includes(findTheme.toLowerCase().trim()))return ''
 let c=p.split(' '),g=colors.split(' ')
 return `<button aria-pressed="${themeIndex()===i}" onclick="chooseLook(${i})"><span class="sample" style="background:linear-gradient(130deg,#${c[8]},#${c[6]} 62%,#${c[7]});border-radius:${style==='Grid'?4:13}px"><i style="background:#${g[0]}"></i><i style="background:#${g[1]}"></i><i style="background:#${g[2]}"></i></span><b>${v}</b><small>${style}</small></button>`
 }).join('')||'<p>No matches</p>'
}
function redrawThemes(reveal=false){
 let node=document.querySelector('#themeTiles')
 if(!node)return
 node.innerHTML=themeTiles()
 document.getElementById('themeName').textContent=visibleSkin()[0]+' · '+(darkNow()?'AMOLED':'Light')
 if(reveal)node.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest'})
}
function switchMode(){db.nightMode=!darkNow();applyLook();save();redrawThemes()}
function looks(){
 findTheme='';styleChoice='All'
 modal('Themes',`<div class="themeControls"><div class="row"><b id="themeName">${visibleSkin()[0]} · ${darkNow()?'AMOLED':'Light'}</b><button class="end shadeToggle" id="themeMode" onclick="switchMode()">${darkNow()?'☀ Light':'☾ AMOLED'}</button><button onclick="randomTheme()">⤨ Random</button></div>
 <div class="row"><input id="themeFind" type="search" aria-label="Find theme" placeholder="Search 100 themes" oninput="findTheme=this.value;redrawThemes()"><select aria-label="Filter styles" id="themeStyle" onchange="styleChoice=this.value;redrawThemes()"><option value="All">All styles</option>${[...new Set(skins.map(t=>t[1]))].map(n=>'<option>'+n+'</option>').join('')}</select></div></div>
 <div class="swatches" id="themeTiles">${themeTiles()}</div>
 <label>Change theme daily · IST<select onchange="setRotation(this.value)"><option value="fixed">Keep this theme</option><option value="sequence" ${db.rotateLook&&!db.shuffleOrder?'selected':''}>Daily · in order</option><option value="shuffle" ${db.rotateLook&&db.shuffleOrder?'selected':''}>Daily · shuffled</option></select></label>
 <div class="row themeBottom"><label class="row"><input type="checkbox" style="width:auto" ${db.glass!==false?'checked':''} onchange="db.glass=this.checked;applyLook();save()">Liquid glass</label><label class="row"><input style="width:auto" type="checkbox" ${db.still?'checked':''} onchange="db.still=this.checked;applyLook();save()">Reduce motion</label><button class="active end" onclick="box.close()">Done</button></div>`)
}
function chooseLook(i){
 db.nightMode=darkNow();db.look=palettes[i];db.lookStart=today
 if(db.rotateLook&&db.shuffleOrder)db.shuffleOrder=randomOrder(i)
 applyLook();save();redrawThemes()
}
function randomTheme(){
 let i=Math.floor(Math.random()*(skins.length-1));if(i>=themeIndex())i++
 findTheme='';styleChoice='All';document.getElementById('themeFind').value='';document.getElementById('themeStyle').value='All'
 chooseLook(i);redrawThemes(true)
}
function nextStyle(){chooseLook((themeIndex()+1)%skins.length)}
function orbit(n,index){
 return `<svg class="orb" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="20" stroke="#ffffff24"/><circle class="sweep" cx="24" cy="24" r="20" pathLength="100" stroke="var(--tone)" stroke-linecap="round" stroke-dasharray="${n||0} 100" opacity="${n?1:0}"/><g transform="translate(12 12)" stroke="var(--tone)" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="${[paths[0],'M3 12l6 6L21 5M3 4h5M16 20h5',paths[4],paths[6]][index]}"/></g></svg>`
}
const art=[
 '<rect x="34" y="11" width="68" height="68" rx="20"/><circle cx="68" cy="45" r="16"/><circle cx="89" cy="25" r="3" fill="white"/>',
 '<g transform="rotate(-23 70 45)"><rect x="45" y="9" width="50" height="72" rx="13"/><path d="M54 18h32M64 70h12"/></g><path fill="white" d="M63 36v20l17-10Z"/>',
 '<rect x="22" y="23" width="73" height="49" rx="9"/><path d="M96 40l22-11v36L96 54M37 14h43M35 36h10"/><circle cx="68" cy="48" r="13"/>'
]
function cover(k,c){
 return `<span class="cover"><svg viewBox="0 0 140 90" fill="none" stroke="white" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${art[k]}</svg><span><b>${c.minutes}</b> min<br>${c.counts[3]} posted</span></span>`
}
function timeline(modeKey,m){
 const isCash=modeKey===2
 let bins=Array.from({length:isCash?12:7},(_,j)=>{
 let i=isCash?dayIndex(j):startDay()+j
 let v=isCash?totals(j).values:formats.map((_,k)=>workData(i,i,k).minutes)
 let sum=v[0]+v[1]+v[2]
 return {i,j,v,sum,tag:fmt(i,isCash?{month:'short'}:{weekday:'short'}),selected:isCash?j===m:i===d}
 })
 let top=Math.max(1,...bins.map(z=>z.sum))
 return `<div class="timeline"><div class="row"><b>${isCash?'2027 · Monthly allocations':'Studio time'}</b><small class="end">${isCash?inr(bins.reduce((s,z)=>s+z.sum,0)):short(bins[0].i)+' – '+short(bins[6].i)}</small></div>
 <div class="columns">${bins.map(z=>`<button class="${z.selected?'here':''}" title="${z.tag} · ${isCash?inr(z.sum):z.sum+' min'}" onclick="${isCash?'monthTo('+z.j+')':'go('+z.i+')'}"><span class="post">${z.v.slice(0,3).map((n,k)=>'<i style="height:'+(100*n/top)+'%;background:'+(isCash?'var(--cash'+k+')':colors[k])+';animation-delay:'+z.j*28+'ms"></i>').join('')}</span>${z.tag}</button>`).join('')}</div>
 <div class="key9">${(isCash?types.slice(0,3):formats).map((x,k)=>'<small><i style="background:'+(isCash?'var(--cash'+k+')':colors[k])+'"></i>'+x+'</small>').join('')}</div></div>`
}
function allocation(v,available){
 let parts=[...v.slice(0,3),Math.max(0,available)],total=parts.reduce((a,b)=>a+b,0)
 let start=0,ring=parts.map((x,k)=>{
 let n=total?100*x/total:0,off=start;start+=n
 return n?`<circle class="segment" cx="70" cy="70" r="56" pathLength="100" stroke="var(--cash${k})" stroke-dasharray="${Math.max(.04,n-.6)} 100" stroke-dashoffset="${-off}"/>`:''
 }).join('')
 return `<div class="allocation"><div class="wheel"><svg viewBox="0 0 140 140" aria-hidden="true"><circle cx="70" cy="70" r="56" stroke="var(--line)"/>${ring}</svg><div><strong>${v[3]?(100*v[1]/v[3]).toFixed(1)+'%':'—'}</strong><small>Saved</small></div></div><div class="cashList"><b>Money this month</b>${parts.map((n,k)=>'<div><i style="background:var(--cash'+k+')"></i>'+['Needs','Savings','Wants','Available'][k]+'<strong>'+inr(n)+'</strong></div>').join('')}</div></div>`
}
function yearTiles(){
 let vals=Array.from({length:365},(_,i)=>grade(i))
 return `<section class="heat"><h2>Year in colour <small>${vals.filter(t=>t!=null).length} / 365 days</small></h2>
 <div class="heatRows">${Array.from({length:12},(_,m)=>'<div style="--wait:'+m*32+'ms"><small>'+fmt(dayIndex(m),{month:'short'})+'</small>'+vals.slice(dayIndex(m),dayIndex(m+1)).map((v,j)=>{
 let i=dayIndex(m)+j,name=short(i)+' · '+(v==null?'No entries':v.toFixed(1)+'%')
 return '<button class="'+(i===d?'chosen':'')+'" title="'+name+'" aria-label="'+name+'" onclick="d='+i+';view(0)" style="--level:'+(v==null?0:20+v*.8)+'%"></button>'
 }).join('')+'</div>').join('')}</div><div class="key9"><small>Tap a day to open</small><small class="end">Low</small><span class="heatScale"></span><small>100%</small></div></section>`
}
function energy(){
 const node=document.getElementById('energyLine')
 if(!node)return
 const diff=Math.round(+r[9]-r[5]),weight=[]
 for(let j=Math.max(0,d-6);j<=d;j++){let w=+db.days[j]?.[0];if(w>0)weight.push(w)}
 node.innerHTML='<div><small>Calorie balance</small><strong>'+(r[9]&&r[5]?Math.abs(diff)+' kcal '+(diff>0?'deficit':diff<0?'surplus':'balanced'):'—')+'</strong></div><div><small>7-day avg weight</small><strong>'+(weight.length?(weight.reduce((a,b)=>a+b,0)/weight.length).toFixed(1)+' kg':'—')+'</strong></div>'
}
function updateEntry(el,k){
 if([1,12,15].includes(k)&&el.value!==''&&!Number.isInteger(+el.value)){el.value=r[k]??'';el.setCustomValidity('Enter a whole number');el.reportValidity();el.setCustomValidity('');return}
 for(const [id,t] of Object.entries(targets))if(t[0]===k)delete r['answerb'+id]
 if(el.value===''){for(const [id,t] of Object.entries(targets))if(t[0]===k){delete r['goal'+id];delete r['mark'+id]}if(k===4)delete r.liftGoal}
 if(el.value<0)el.value=0
 r[k]=el.value
 document.querySelectorAll('[data-sync="'+k+'"]').forEach(n=>{if(n!==el)n.value=el.value})
 save();paint()
}
const buckets16=['Emergency fund','Investments','Goal savings'], giving16=['Zakat','Sadaqah','Donation']
const goals16=()=>db.funds16||[{name:'Emergency fund',target:50000000,opening:0}]
const sum16=(rows,fn)=>rows.reduce((n,t)=>n+fn(t),0)
function valid16(b){
 const money=x=>Number.isSafeInteger(x)&&x>=0&&x<=1e12
 return (b.funds16===undefined||Array.isArray(b.funds16)&&b.funds16.length>0&&b.funds16.every(f=>f&&typeof f.name==='string'&&f.name.trim()&&money(f.opening)&&money(f.target)&&f.target>0))&&
 (b.wealth16===undefined||b.wealth16&&typeof b.wealth16==='object'&&Object.entries(b.wealth16).every(([i,x])=>validDay(+i)&&x&&money(x.assets)&&money(x.debt)))&&
 (b.ledger||[]).every(t=>t.tag16==null||typeof t.tag16==='string'&&(t.tag16===''||giving16.includes(t.tag16)||['SIP','Stocks','Gold','PPF','Other investment'].includes(t.tag16)||(/^fund\d+$/.test(t.tag16)&&+t.tag16.slice(4)<(b.funds16?.length||1))))
}
function label16(t){return t.tag16?.startsWith('fund')?goals16()[+t.tag16.slice(4)]?.name||'Goal':t.tag16||''}
function tagMenu16(k,tag=''){
 let choices=k===1?[...goals16().map((f,j)=>['fund'+j,f.name]),...['SIP','Stocks','Gold','PPF','Other investment'].map(x=>[x,x])]:k===0||k===2?giving16.map(x=>[x,x]):[]
 return choices.length?'<label>Purpose<select name="purpose"><option value="">General</option>'+choices.map(([id,n])=>'<option value="'+esc(id)+'" '+(tag===id?'selected':'')+'>'+esc(n)+'</option>').join('')+'</select></label>':''
}
function add16(k,tag){transaction(-1,k);box.querySelector('form').elements.purpose.value=tag}
function amount16(n,key,value='',min=0){
 return '<label>'+n+' (₹)<input type="number" name="'+key+'" min="'+min+'" max="10000000000" step="0.01" required value="'+(value===''?'':value/100)+'"></label>'
}
function fundForm16(j=-1){
 let funds=goals16().slice(),f=funds[j]||{name:'',target:'',opening:0}
 modal(j<0?'New savings goal':'Edit goal',`<form><label>Name<input name="title16" required maxlength="48" ${j===0?'readonly':''} value="${esc(f.name)}"></label>${amount16('Target','goal16',f.target,.01)}${amount16('Saved before 2027','initial16',f.opening)}<small>Opening savings affect the goal only. Add 2027 contributions as savings transactions.</small><button class="active monthly">Save goal</button>${j>0?'<button type="button" class="monthly warn" onclick="drop16('+j+')">Remove goal</button>':''}</form>`)
 box.querySelector('form').onsubmit=e=>{
 e.preventDefault();let a=e.target.elements,name=a.title16.value.trim()
 if(!name||funds.some((x,i)=>i!==j&&x.name.toLowerCase()===name.toLowerCase()))return alert('Use a unique name.')
 funds[j<0?funds.length:j]={name,target:Math.round(a.goal16.value*100),opening:Math.round(a.initial16.value*100)}
 db.funds16=funds;save();box.close();view(2)
 }
}
function drop16(j){
 if((db.ledger||[]).some(t=>t.tag16==='fund'+j))return modal('Goal in use','Edit its savings transactions and change the purpose first.')
 db.funds16.splice(j,1)
 for(let t of db.ledger||[])if(t.tag16?.startsWith('fund')&&+t.tag16.slice(4)>j)t.tag16='fund'+(+t.tag16.slice(4)-1)
 save();box.close();view(2)
}
function worth16(end){
 let i=Object.keys(db.wealth16||{}).map(Number).filter(x=>x<=end).sort((a,b)=>b-a)[0]
 if(i==null)return null
 let x=db.wealth16[i];return {...x,i,net:x.assets-x.debt}
}
function worthForm16(i=d){
 let x=worth16(i)
 modal('Net worth',`<form><label>As of<input type="date" name="asof" required min="2027-01-01" max="2027-12-31" value="${key(i)}"></label>${amount16('Assets · cash, investments and property','assets',x?.assets)}${amount16('Liabilities · all loan and card balances','debt',x?.debt)}<small>Enter complete balances. Plans and savings are not added again. Saving replaces the snapshot for that date.</small><button class="monthly active">Save snapshot</button>${db.wealth16?.[i]?'<button type="button" class="monthly" onclick="delete db.wealth16['+i+'];save();box.close();view(2)">Delete snapshot</button>':''}</form>`)
 box.querySelector('form').onsubmit=e=>{e.preventDefault();let a=e.target.elements,i=(a.asof.valueAsNumber-Date.UTC(2027,0,1))/86400000
 if(!validDay(i))return
 db.wealth16=db.wealth16||{};db.wealth16[i]={assets:Math.round(a.assets.value*100),debt:Math.round(a.debt.value*100)}
 d=i;save();box.close();view(2)}
}
function money16(a,b){
 let rows=totals().items.filter(t=>t.i>=a&&t.i<=b),value=fn=>sum16(rows,t=>fn(t)?t.v:0)
 let [needs,saved,wants,income]=[0,1,2,3].map(k=>value(t=>t.k===k))
 let split=[value(t=>t.tag16==='fund0'),value(t=>t.k===1&&t.tag16&&!t.tag16.startsWith('fund')),value(t=>t.tag16?.startsWith('fund')&&t.tag16!=='fund0')]
 let plans=Array.from({length:12},(_,j)=>installments(j)).flat().filter(t=>t.day>=a&&t.day<=b)
 return {rows,needs,wants,income,saved,split,flow:income-needs-wants,available:income-needs-wants-saved,gifts:giving16.map(k=>value(t=>t.tag16===k)),plans,worth:worth16(b)}
}
function stats16(pairs){return '<div class="stats16">'+pairs.map(([k,v])=>'<div><small>'+esc(k)+'</small><strong>'+esc(v)+'</strong></div>').join('')+'</div>'}
function goalCards16(end,edit=false){
 return goals16().map((f,j)=>{
 let v=f.opening+sum16(db.ledger||[],t=>t.i<=end&&t.tag16==='fund'+j?t.v:0)
 return `<div class="goal16">${circle16(v*100/f.target,(v>=f.target?'100%':Math.floor(v*100/f.target)+'%'),0)}<div><b>${esc(f.name)}</b><small>${inr(v)} of ${inr(f.target)}</small>${edit?'<button onclick="add16(1,\'fund'+j+'\')">＋ Save</button> <button onclick="fundForm16('+j+')">Edit</button>':''}</div></div>`
 }).join('')
}
function extras16(m){
 let end=dayIndex(m+1)-1,t=money16(dayIndex(m),end),w=t.worth
 return `<section><h2>Monthly cash flow</h2>${stats16([['Income',inr(t.income)],['Expenses',inr(t.needs+t.wants)],['Before savings',inr(t.flow)],['After savings',inr(t.available)]])}</section>
 <section><h2>Savings plan <small>30% of income</small></h2><small>Three 10% targets. Only amounts you log count as saved.</small>
 <div class="rings16 triple16">${buckets16.map((n,i)=>ring16(n,t.income?t.split[i]*1000/t.income:null,inr(t.split[i]),'Target '+inr(Math.round(t.income/10)),i)).join('')}</div>
 <small>General savings · ${inr(t.saved-sum16(t.split,x=>x))}</small>
 <div class="settingsGrid"><button onclick="add16(1,'SIP')">＋ Investment</button><button onclick="fundForm16()">＋ New goal</button></div>
 ${stats16(['SIP','Stocks','Gold','PPF','Other investment'].map(n=>[n,inr(sum16(t.rows,r=>r.tag16===n?r.v:0))]))}
 <h3>Goal balances through ${short(end)}</h3>${goalCards16(end,true)}</section>
 <section><h2>Charity <small>${inr(sum16(t.gifts,x=>x))}</small></h2><small>Included in Needs by default. Choose Wants instead if preferred.</small><div class="quick15">${giving16.map((n,i)=>'<button onclick="add16(0,\''+n+'\')">＋ '+n+' · '+inr(t.gifts[i])+'</button>').join('')}</div></section>
 <section><h2>Net worth <small>${w?'As of '+short(w.i):'No snapshot yet'}</small></h2>
 ${w?stats16([['Assets',inr(w.assets)],['Liabilities',inr(w.debt)],['Net worth',inr(w.net)]]):''}
 <button class="monthly" onclick="worthForm16()">＋ Record balances</button><details><summary>2027 snapshots</summary>${Object.keys(db.wealth16||{}).reverse().map(i=>'<button class="monthly" onclick="worthForm16('+i+')">'+short(+i)+' · '+inr(worth16(+i).net)+' · Edit</button>').join('')}</details></section>`
}
function circle16(p,txt,i){
 let fill=Math.max(0,Math.min(100,p||0)),size=String(txt).length
 return `<div class="circle16" style="--stroke:${['#20b796','#a38bef','#ed9952','#469cda','#e37892'][i%5]};--arc:${fill}"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="51" opacity=".13" stroke="currentColor"/><circle cx="60" cy="60" r="51" pathLength="100" stroke="var(--stroke)" stroke-linecap="round" stroke-dasharray="${fill} 101" opacity="${fill?1:0}" transform="rotate(-90 60 60)"/></svg><strong class="value18">${esc(txt)}</strong></div>`
}
function ring16(label,p,text,sub,i){
 if(String(text).includes('₹')){
 let ratio=p==null?'—':p>999?'999%+':p>0&&p<1?'<1%':(p<100?Math.floor(p):Math.round(p))+'%'
 return '<div>'+circle16(p,ratio,i)+'<b>'+esc(label)+'</b><span class="amt18">'+esc(text)+'</span><small>'+esc(sub)+'</small></div>'
 }
 return '<div>'+circle16(p,text,i)+'<b>'+esc(label)+'</b><small>'+esc(sub)+'</small></div>'
}
function overview16(){
 let [a,b]=period(span),ids=recordedDays(db,a,b),rows=ids.map(readDay),n=ids.length,w=workData(a,b),t=money16(a,b)
 let avg=arr=>arr.length?sum16(arr,x=>x)/arr.length:null,pct=x=>x==null?'—':x.toFixed(1)+'%',overall16=avg(ids.map(grade)),bars=ids.map(barData)
 let amount=k=>sum16(rows,x=>+x[k]||0),last=rows.filter(x=>+x[0]>0).slice(-1)[0],moods=rows.filter(x=>x.feeling),lastMood=moods.length?moods[moods.length-1].feeling:'—'
 let dues=sum16(t.plans,x=>x.value),paid=sum16(t.plans,x=>x.paidNow),donated=sum16(t.gifts,x=>x),income=t.income
 let prayers16=sum16(rows,x=>x.p.length),jamaat=sum16(rows,x=>x.j?.length||0)
 let counts=ids.reduce((o,i)=>{let [x,y]=result(readDay(i),i);return [o[0]+x,o[1]+y]},[0,0])
 window.hayatRender(`<div class="money recap16 ${db.big18?'large18':''}"><div class="row text18"><h2>Reporting period</h2><button id="larger18" aria-pressed="${!!db.big18}" onclick="db.big18=!db.big18;save();overview16()">${db.big18?'A− Standard text':'A+ Larger text'}</button></div>${toolbar(span)}
 <section class="main16"><div><h2>Overall progress</h2><p>${n} of ${b-a+1} days logged · ${counts[0]} habits completed</p><small>Only logged days count. Health joins the average when you log it.</small></div>${circle16(overall16,pct(overall16),0)}</section>
 <section><h2>Daily averages <button class="end" onclick="view(1)">Progress ↗</button></h2><div class="rings16">${['Islamic','Discipline','Health','Content'].map((name,j)=>{let v=bars.map(row=>row[j][0]).filter(Number.isFinite),p=avg(v);return ring16(name,p,pct(p),v.length+(v.length===1?' day':' days'),j)}).join('')}</div>
 ${stats16([['Namaz',prayers16+' / '+n*5],['Jamaat',jamaat],['Quran reading days',rows.filter(x=>state(x,3)===1).length],['Tahajjud days',rows.filter(x=>state(x,6)===1).length],['Habits',counts.join(' / ')],['Latest mood',lastMood],['Mood entries',moods.length],['Days with notes',rows.filter(x=>x.note?.trim()).length]])}</section>
 <section><h2>Health & energy</h2>${stats16([['Latest weight',last?last[0]+' kg':'—'],['Steps',amount(1).toLocaleString('en-IN')],['Water',+amount(3).toFixed(2)+' L'],['Sleep',+amount(2).toFixed(2)+' h'],['Strength',amount(4)+' min'],['Cycling',+amount(6).toFixed(2)+' km'],['Intake',amount(5)+' kcal'],['Total burn',amount(9)+' kcal'],['Active burn',amount(10)+' kcal'],['Protein',+amount(7).toFixed(1)+' g'],['Screen time',+amount(8).toFixed(1)+' h'],['Added sugar',+amount(13).toFixed(1)+' g']])}</section>
 <section><h2>Content studio <button class="end" onclick="view(3)">Work ↗</button></h2>
 ${stats16([['Work',w.minutes+' min'],['Ideas / research',w.ideas],['Made',w.made],['Edited',w.edited],['Posted',w.posted],...formats.map((f,i)=>{let k=workData(a,b,i);return [f,k.minutes+' min · '+k.posted+' posted']})])}</section>
 <section><h2>Cash flow <button class="end" onclick="view(2)">Finance ↗</button></h2>
 <div class="rings16 money18">${[income,t.needs,t.wants,t.saved].map((v,i)=>{let p=income?100*v/income:null;return ring16(['Income','Needs','Wants','Savings'][i],p,inr(v),i?(i===3?'Goal ':'Limit ')+[0,50,20,30][i]+'%':bySource15(t.rows).length+' income source'+(bySource15(t.rows).length===1?'':'s'),i)}).join('')}</div>
 <small>Rings show whole percentages of income. A dash means no income was logged.</small>
 ${stats16([['Before savings',inr(t.flow)],['After savings',inr(t.available)],['Charity',inr(donated)],...giving16.map((k,i)=>[k,inr(t.gifts[i])]),['Net worth',t.worth?inr(t.worth.net)+' · '+short(t.worth.i):'—'],...buckets16.map((s,i)=>[s,inr(t.split[i])]),...bySource15(t.rows).map(x=>[x.name,inr(x.v)])])}
 <h3>Goal balances through ${short(b)}</h3>${goalCards16(b)}
 <h3>Bills and payments · ${inr(paid)} of ${inr(dues)} paid</h3>
 <div class="rings16 money18">${['Loan','EMI','Credit card','Subscription'].map((name,j)=>{let list=t.plans.filter(x=>x.kind===name),due=sum16(list,x=>x.value),done=sum16(list,x=>x.paidNow);return ring16(name,due?100*done/due:null,inr(done),due?inr(due-done)+' pending':'No payment due',j)}).join('')}</div></section></div>`)
}

function validPlans(a){
 return Array.isArray(a)&&a.every(p=>p&&['Loan','EMI','Credit card','Subscription'].includes(p.kind)&&(p.bucket16==null||[0,2].includes(p.bucket16))&&typeof p.name==='string'&&Number.isSafeInteger(p.amount)&&p.amount>0&&Number.isSafeInteger(p.balance)&&p.balance>=0&&Number.isInteger(p.start)&&p.start>=0&&p.start<365&&Number.isInteger(p.count)&&p.count>0&&p.count<=600&&Array.isArray(p.paid)&&p.paid.length<=12&&p.paid.every(v=>v==null||Number.isSafeInteger(v)&&v>0))
}
function installments(m){
 return (db.plans||[]).flatMap((p,id)=>{
 let first=date(p.start),num=m-first.getMonth()+1
 if(num<1||num>p.count)return []
 let due=Math.min(first.getDate(),new Date(2027,m+1,0).getDate()),day=(Date.UTC(2027,m,due)-Date.UTC(2027,0,1))/86400000
 return [{...p,id,num,day,paidNow:p.paid[m]||0,value:p.paid[m]||p.amount}]
 })
}
function planForm(kind,id=-1){
 let p=db.plans?.[id]||{kind,bucket16:kind==='Subscription'?2:0,name:'',start:d,count:12,paid:[]}
 modal((id<0?'Add ':'Edit ')+p.kind,`<form><label>${p.kind} name<input required maxlength="60" value="${esc(p.name)}" placeholder="${p.kind==='Loan'?'Home loan':'Phone EMI'}"></label>
 <label>Monthly payment (₹)<input type="number" required min=".01" max="999999999.99" step=".01" value="${p.amount?p.amount/100:''}"></label>
 <label>First due date in 2027<input type="date" required min="2027-01-01" max="2027-12-31" value="${key(p.start)}"></label>
 <label>Payments left at start<input type="number" required min="1" max="600" value="${p.count}"></label>
 <label>Current outstanding (₹) · optional<input type="number" min="0" max="9999999999" step=".01" value="${p.balance?p.balance/100:''}"></label>
 <label>Budget category<select name="bucket16"><option value="0">Needs</option><option value="2" ${p.bucket16===2?'selected':''}>Wants</option></select></label>
 <small>Update outstanding from your statement. Paid amounts are kept when you edit future payments. Only 2027 dues appear.</small>
 <div class="row"><button class="active">Save ${p.kind}</button>${id<0?'':'<button class="end warn" type="button" onclick="deletePlan('+id+')">Delete</button>'}</div></form>`)
 box.querySelector('form').onsubmit=e=>{
 e.preventDefault();let f=e.target.elements
 let next={kind:p.kind,bucket16:+f.bucket16.value,name:f[0].value.trim(),amount:Math.round(f[1].value*100),start:(f[2].valueAsNumber-Date.UTC(2027,0,1))/86400000,count:+f[3].value,balance:Math.round(f[4].value*100),paid:p.paid}
 if(!next.name||!validPlans([next]))return alert('Check name, payment and dates.')
 let start=date(next.start).getMonth()
 if(next.paid.some((v,m)=>v&&(m<start||m>=start+next.count)))return alert('Undo payments outside the new schedule first.')
 db.plans=db.plans??[];db.plans[id<0?db.plans.length:id]=next;save();box.close();let current=date(d).getMonth();if(id>=0&&current>=start&&current<start+next.count)finance();else monthTo(start)
 }
}
function deletePlan(id){modal('Remove plan?', '<p>Remove all 2027 payments for '+esc(db.plans[id].name)+'?</p><button onclick="box.close()">Cancel</button><button class="warn" onclick="db.plans.splice('+id+',1);save();box.close();finance()">Remove plan</button>')}
function payPlan(id,m){let p=db.plans[id];p.paid[m]=p.paid[m]?null:p.amount;save();finance()}
function debts(m,available){
 let rows=installments(m),sum=(list,key)=>list.reduce((a,t)=>a+t[key],0),pending=sum(rows,'value')-sum(rows,'paidNow')
 let all=Array.from({length:12},(_,j)=>installments(j)).flat()
 return `<section class="debts"><h2>Loans & EMIs · Bills<small>${rows.length} due this month</small></h2>
 <div class="row"><button onclick="planForm('Loan')">＋ Loan</button><button onclick="planForm('EMI')">＋ EMI</button><button onclick="planForm('Credit card')">＋ Credit card</button><button onclick="planForm('Subscription')">＋ Subscription</button></div>
 <div class="stats16 billFigures ${Math.max(...[sum(rows,'value'),pending,available-pending].map(n=>inr(n).length))>10?'wideAmounts':''}">
 ${['Loan','EMI'].map(k=>'<div><small>'+k+' this month</small><strong>'+inr(sum(rows.filter(t=>t.kind===k),'value'))+'</strong></div>').join('')}
 <div><small>Still due</small><strong>${inr(pending)}</strong></div>
 <div class="${available<pending?'shortfall':''}"><small>After dues</small><strong>${inr(available-pending)}</strong></div></div>
 <small>Mark paid to count it in the selected budget on its due date. For cards, record either the bill here or individual purchases in Transactions. Recording both doubles spending.</small>
 ${rows.map(t=>`<div class="dueRow"><div><strong>${esc(t.name)}</strong><small>${t.kind} · ${t.num} of ${t.count} · ${t.paidNow?'Paid · due':t.day<istDay()?'Overdue':'Due'} ${fmt(t.day,{day:'numeric',month:'short'})}</small>${t.balance?'<small>Last reported outstanding '+inr(t.balance)+'</small>':''}</div><b>${inr(t.value)}</b><button onclick="planForm(null,${t.id})">Edit</button><button class="${t.paidNow?'active':''}" onclick="payPlan(${t.id},${m})">${t.paidNow?'✓ Paid · Undo':'Mark paid'}</button></div>`).join('')}
 <details><summary>2027 schedule · ${inr(sum(all,'value'))} total</summary><p>Paid ${inr(sum(all,'paidNow'))} · Remaining ${inr(sum(all,'value')-sum(all,'paidNow'))}</p>${Array.from({length:12},(_,j)=>{let l=installments(j);return l.length?'<button class="monthly" onclick="monthTo('+j+')">'+new Date(2027,j,1).toLocaleString('en',{month:'short'})+'<span class="end">'+inr(sum(l,'paidNow'))+' / '+inr(sum(l,'value'))+'</span></button>':''}).join('')}</details></section>`
}

applyLook()
let pending=null,restoreSeq=0,cloudMessage='',previousCopy=null,pendingRev=null



function showPanel(title,html){if(box.open)box.close();modal(title,html)}
function settings(){showPanel('Settings',`<button class="name17" onclick="nameForm17()"><span><small>Display name</small>${esc(display17())}</span><b>Edit name</b></button><div class="settingsGrid"><button onclick="box.close();looks()">Themes & motion</button><button onclick="goals()">Daily targets</button></div><button class="monthly" onclick="editLayout()">↕ Edit daily layout</button><label>Weight goal (kg)<input type="number" min="1" value="${esc(db.goal)}" onchange="if(+this.value>0){db.goal=+this.value;save();view(mode)}"></label><h3>Backup & restore</h3>
 <small>Backups include private journal, health and finance entries. Keep your file private.</small>
 <button class="active monthly" onclick="backup()">↓ Download backup (.json)</button>
 <button class="monthly" onclick="restoreMenu()">↑ Restore backup</button>
 <button class="monthly" onclick="connections()">Connections · Space, Library & Claude ↗</button>
 <details><summary>Script & font credit</summary><small>Indo-Pak text and font by Ayman Siddiqui and R. Siddiqua for QuranWBW.com and Quran.com. Sadaqa-e-Jaria, personal noncommercial use. Do not sell or modify the text or font. Keep these credits.</small><a target="_blank" rel="noopener" href="https://github.com/junnunkarim/backup__indopak_quran_text">Indo-Pak source ↗</a></details>
 <small id="exportInfo" role="status">Saved in this browser when storage is available.</small>`)}
function downloadText(name,raw,type='application/json'){
 let url=URL.createObjectURL(new Blob([raw],{type})),a=document.createElement('a')
 a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)
}
function backup(){downloadText('Hayat-Planner-2027-'+new Date().toISOString().slice(0,19).replace(/:/g,'-')+'.json',JSON.stringify(db,null,2));let info=document.getElementById('exportInfo');if(info)info.textContent='Check Downloads for your JSON file.'}
function restoreMenu(){
 pending=null;pendingRev=null;restoreSeq++
 showPanel('Restore backup',`<p>Choose your Hayat Planner 2027 JSON from Downloads.</p><input type="file" aria-label="Select backup" accept=".json,application/json,text/plain" onchange="restore(this.files[0])">
 <details><summary>Or paste backup text</summary><textarea id="pasteData" rows="4"></textarea><button onclick="previewBackup(document.getElementById('pasteData').value)">Check backup</button></details>
 <div id="reviewData" role="status">Choose a file to enable Restore.</div>
 <button class="active monthly" id="restoreOK" disabled onclick="confirmRestore()">OK · Restore now</button>
 <button class="monthly" onclick="settings()">Cancel</button>
 ${previousCopy?'<button class="monthly" onclick="previewBackup(previousCopy)">Review previous data</button>':''}`)
}
function parseBackup(raw){
 let b=JSON.parse(raw.replace(/^\uFEFF/,''))
 const list=a=>Array.isArray(a)&&a.every(s=>typeof s==='string')
 if(!b||typeof b!=='object'||!list(b.habits)||!b.days||Array.isArray(b.days)||typeof b.days!=='object'||(b.goal!=null&&!(Number.isFinite(+b.goal)&&+b.goal>0))||(b.projects!==undefined&&!validProjects(b.projects))||(b.plans!==undefined&&!validPlans(b.plans))||(b.custom!==undefined&&!safeCustom(b.custom))||(b.ledger!==undefined&&!validLedger(b.ledger))||Object.entries(b.days).some(([i,x])=>!/^\d{1,3}$/.test(i)||String(+i)!==i||+i>364||!x||typeof x!=='object'||!validClips(x.clips)||['p','h','w','extra'].some(k=>!list(x[k]))||(x.j!==undefined&&!list(x.j))))throw Error('Invalid Hayat Planner 2027 file')
 if((b.displayName!=null&&(typeof b.displayName!=="string"||b.displayName.length>64||!b.displayName.trim()))||!valid16(b))throw Error('Invalid financial data')
 b.goal=+b.goal||70
 return b
}
function previewBackup(raw,version=null){
 restoreSeq++;pending=null;pendingRev=null
 let info=document.getElementById('reviewData'),ok=document.getElementById('restoreOK');ok.disabled=true
 try{
 let b=parseBackup(raw)
 let n=recordedDays(b).length
 info.innerHTML='<b>2027 · '+n+' days with entries</b><p>'+(b.ledger?.length||0)+' transactions · '+(b.plans?.length||0)+' payment plans · '+((b.custom?.length||0)+b.habits.length)+' custom habits</p><small>This replaces local data. Download your current backup first if needed.</small><button onclick="backup()">Download current data</button>'
 pending=b;pendingRev=version;ok.disabled=false;return true
 }catch{info.textContent='Invalid or incomplete backup. Current data is unchanged.';return false}
}
async function restore(f){
 let ticket=++restoreSeq;pending=null
 let info=document.getElementById('reviewData'),ok=document.getElementById('restoreOK');ok.disabled=true
 if(!f)return
 info.textContent='Checking file…'
 try{let text=await f.text();if(ticket===restoreSeq)previewBackup(text)}catch{info.textContent='Could not read file. Try pasting its JSON text.'}
}
function confirmRestore(){
 if(!pending)return
 let old=db,prior=JSON.stringify(db)
 try{
 db=pending;migrateExtras();applyLook();view(mode)
 MizanSync.persist()
 }catch{
 db=old;applyLook();view(mode);document.getElementById('reviewData').textContent='Restore failed. Check browser storage and file format. Your previous entries are still active.';return
 }
 previousCopy=prior;pending=null;pendingRev=null
 showPanel('Restore complete','<p>Your entries have been restored.</p><button class="active monthly" onclick="box.close()">OK</button><button class="monthly" onclick="restoreMenu();previewBackup(previousCopy)">Undo · review previous data</button>')
}
function aiText(span=365){
 let data=recordedDays(db,span===365?0:Math.max(0,d-span+1),span===365?364:d).map(i=>{
 let x=readDay(i),w=workData(i,i)
 return [key(i),health(x).score??'—',overall(i)[0].toFixed(1),...[0,1,5].map(k=>x[k]!==''&&x[k]!=null&&Number.isFinite(+x[k])?+x[k]:'—'),w.minutes,w.posted].join(' | ')
 })
 return 'Hayat Planner 2027 · daily summary\nHealth is a personal goal score. Dates are IST.\nDate | Health % | Overall % | kg | Steps | kcal | Work minutes | Posted\n'+data.join('\n')
}
function fullText(){
 return aiText()+'\n\nFull data · private. Day 0 is 1 January 2027. Day numeric fields in order from zero: '+metrics.join(', ')+'. Finance amounts in paise. Income source is stored in source. Ledger k = needs, savings, wants, income (0 to 3). Prayer entries p, congregation j. Custom habit numbers refer to custom IDs. Work clips in order: '+formats.join(', ')+'. Activity counts: '+activities.join(', ')+'.\n'+JSON.stringify(db)
}
async function shareJson(){
 try{
 let f=new File([JSON.stringify(db)],'Hayat-Planner-2027.json',{type:'application/json'})
 if(navigator.canShare?.({files:[f]})){await navigator.share({files:[f],title:'Hayat Planner 2027'});return}
 }catch(e){if(e.name==='AbortError')return}
 backup();cloudStatus('Share unavailable. Upload the downloaded JSON manually.')
}
function cloudStatus(msg){
 cloudMessage=msg
 let n=document.getElementById('cloudMsg');if(n)n.textContent=msg
 if(typeof statusLine!=='undefined')statusLine.textContent=msg
}
function project13(raw){
 try{let u=new URL(raw);if(u.origin==='https://claude.ai'&&!u.username&&!u.password&&/^\/project\/[a-z0-9_-]+\/?$/i.test(u.pathname))return u.origin+u.pathname}catch{}
 return ''
}
function saved13(){try{return project13(localStorage.mizanProject13)}catch{return ''}}
function pin13(){
 let input=document.getElementById('project13'),raw=input.value.trim(),url=project13(raw)
 if(raw&&!url){input.setCustomValidity('Use https://claude.ai/project/…');input.reportValidity();return}
 try{localStorage.mizanProject13=url;connections()}catch{cloudStatus('Browser storage unavailable')}
}
async function copy13(){
 let area=document.getElementById('preview13'),msg=document.getElementById('copy13')
 try{await navigator.clipboard.writeText(area.value);msg.textContent='Copied. Paste into your Space or Claude project.'}
 catch{area.focus();area.select();msg.textContent='Text selected. Choose Copy on your device.'}
}
function connections(){
 let pinned=saved13()
 let destinations=[
 ['ChatGPT Space','Open ChatGPT','https://chatgpt.com/','#196c5b','M3 6h7l2 3h9v11H3Z'],
 ['ChatGPT Library','Open Library','https://chatgpt.com/library','#6356b1','M4 4v16M9 4v16M14 5l5 15'],

 ['Claude Projects',pinned?'Saved project':'Choose a project',pinned||'https://claude.ai/projects','#ae522d','M12 2v20M2 12h20M5 5l14 14M5 19L19 5']]
 showPanel('Connections',`<div class="connect10">
 <small>Links open separately. Account sync is managed above.</small>
 <div class="dest13">${destinations.map(([name,desc,url,c,path])=>'<a target="_blank" rel="noopener noreferrer" style="--tone:'+c+'" href="'+esc(url)+'"><i><svg width="21" height="21" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"><path d="'+path+'"/></svg></i><b>'+name+' ↗</b><small>'+desc+'</small></a>').join('')}</div>
 <small>Opening a link sends no entries. Use your own Library account. Copy a summary to update Space or Claude manually.</small>
 <div class="review13"><b>Review before sharing</b>
 <select aria-label="Summary period" onchange="document.getElementById('preview13').value=aiText(+this.value);document.getElementById('copy13').textContent=''"><option value="7">7 days ending ${key(d)}</option><option value="1">Selected day</option><option value="30">Last 30 days to selection</option><option value="365">All of 2027</option></select>
 <textarea aria-label="Editable summary" id="preview13">${esc(aiText(7))}</textarea>
 <small>Logged days only · No notes or finance. Edit before copying.</small>
 <div class="settingsGrid"><button class="active" onclick="copy13()">Copy summary</button><button onclick="downloadText('Hayat-Planner-2027-summary.txt',document.getElementById('preview13').value,'text/plain')">Save TXT</button></div><small role="status" id="copy13"></small></div>
 <div class="settingsGrid"><button onclick="backup()">↓ Backup JSON</button><button onclick="restoreMenu()">↑ Restore</button></div>
 <button class="monthly" onclick="MizanSync.panel()">Account &amp; sync</button>





 <p id="cloudMsg" role="status">${esc(cloudMessage)}</p>
 <details><summary>Choose a Claude project</summary><p>Paste a project link to save it in this browser. Clear it and save to remove.</p><input id="project13" aria-label="Claude project URL" value="${esc(pinned)}" oninput="this.setCustomValidity('')" placeholder="https://claude.ai/project/…"><button class="monthly" onclick="pin13()">Save link</button></details>

 <button class="monthly" onclick="settings()">Back to settings</button></div>`)
}



















const types=['Needs','Savings','Wants','Income'],pct=[50,30,20],inr=n=>(n<0?'−':'')+'₹'+(Math.abs(n)/100).toLocaleString('en-IN',{maximumFractionDigits:2})
function validLedger(a){return Array.isArray(a)&&a.every(t=>t&&Number.isInteger(t.k)&&t.k>=0&&t.k<4&&Number.isInteger(t.i)&&t.i>=0&&t.i<365&&Number.isSafeInteger(t.v)&&t.v>0&&t.v<=99999999999&&(t.source==null||typeof t.source==='string')&&typeof t.note==='string')}
function totals(m){
let values=[0,0,0,0],items=[]
;(db.ledger||[]).forEach((t,j)=>{if(m==null||date(t.i).getMonth()===m){values[t.k]+=t.v;items.push({...t,j})}})
for(let j of m==null?Array.from({length:12},(_,i)=>i):[m])for(let t of installments(j))if(t.paidNow){values[t.bucket16||0]+=t.paidNow;items.push({i:t.day,k:t.bucket16||0,v:t.paidNow,note:t.kind+' · '+t.name+' (due date)',plan:true})}
let [needs,savings,wants,income]=values,n=Math.round(income/2),s=Math.round(income*3/10)
return {values,items:items.reverse().sort((a,b)=>b.i-a.i),budget:[n,s,income-n-s],available:income-needs-savings-wants}
}
function monthTo(m){d=Math.round((Date.UTC(2027,m,1)-Date.UTC(2027,0,1))/86400000);view(2)}
function finance(){
let m=date(d).getMonth(),{values,items,budget,available}=totals(m),annual=totals(),labels=['Bills, groceries, fuel','Investments, emergency fund','Eating out, shopping, hobbies']
window.hayatRender(`<div class="money">
<div class="row month"><button aria-label="Previous month" onclick="monthTo(${m-1})" ${m?'':'disabled'}>‹</button><h2>${fmt(d,{month:'long',year:'numeric'})}</h2><button aria-label="Next month" onclick="monthTo(${m+1})" ${m===11?'disabled':''}>›</button></div>
<div class="walletGrid"><section class="wallet">
<div><div class="walletTag">${available<0?'Shortfall':'Available after savings'} · ${fmt(d,{month:'short'})} 2027</div><div class="balance">${inr(Math.abs(available))}</div></div>
<div class="cashDetail"><div><small>Take-home income</small><b>${inr(values[3])}</b></div><div><small>Spent on needs & wants</small><b>${inr(values[0]+values[2])}</b></div></div>
<div class="row"><button onclick="transaction(-1,3)">＋ Income</button><button onclick="transaction()">＋ Expense / savings</button></div></section>
<section>${allocation(values,available)}</section></div>
${income15(m,items,annual)}<div class="buckets">${budget.map((b,k)=>{
let used=values[k],gap=b-used,bad=k!==1&&gap<0
return `<section class="envelope" style="--stripe:var(--cash${k})"><h2><i>${icon([7,11,0][k])}</i>${types[k]} <small>${pct[k]}% · ${k===1?'goal':'limit'}</small></h2><small>${labels[k]}</small><div class="amount">${inr(used)} <small> / ${inr(b)}</small></div><div class="track"><div style="width:${b?Math.min(100,100*used/b):used?100:0}%;background:${bad?'#bc493b':'var(--cash'+k+')'}"></div></div><span class="${bad?'warn':''}">${!values[3]?'Add income to set budget':k===1?(gap>0?inr(gap)+' to save':'Goal reached'):(inr(Math.abs(gap))+(bad?' over budget':' left'))}</span></section>`}).join('')}</div>
${debts(m,available)}${extras16(m)}
<section><h2>Transactions <small>${items.length} entries</small></h2>${items.map(t=>`<div class="ledger15"><div><b>${esc(t.k===3?source15(t):t.note||types[t.k])}</b><small>${short(t.i)} · ${types[t.k]}${t.tag16?" · "+esc(label16(t)):""}${t.k===3&&t.note?' · '+esc(t.note):''}</small></div><strong>${t.k===3?'+':'−'}${inr(t.v)}</strong>${t.plan?'<small>Paid · manage under Bills</small>':'<aside><button onclick="transaction('+t.j+')">Edit</button><button class="warn" onclick="removeTx('+t.j+')">Delete</button></aside>'}</div>`).join('')||'<p>Start with your monthly take-home income. Add expenses and money actually saved as separate entries.</p>'}</section>
<section><h2>2027 overview</h2>${timeline(2,m)}<div class="scroll"><table><tr><th>Month</th><th>Income</th><th>Needs</th><th>Savings</th><th>Wants</th><th>Available</th></tr>${Array.from({length:13},(_,i)=>{let a=i===12?annual:totals(i);return i<12&&!a.items.length?'':`<tr><td>${i===12?'Total':'<button onclick="monthTo('+i+')">'+new Date(2027,i,1).toLocaleString('en',{month:'short'})+'</button>'}</td>${[3,0,1,2].map(k=>'<td>'+inr(a.values[k])+'</td>').join('')}<td>${inr(a.available)}</td></tr>`}).join('')}</table></div></section></div>`)
}
const sources15=['Salary','YouTube','Freelancing','Instagram','Business','Affiliate','Bonus','Other']
function source15(t){return String(t.source||t.incomeSource||'Other').trim()||'Other'}
function bySource15(items){
 let groups=new Map()
 for(let t of items)if(t.k===3){
 let name=source15(t),id=name.toLowerCase(),row=groups.get(id)||{name,v:0,n:0}
 row.v+=t.v;row.n++;groups.set(id,row)
 }
 return [...groups.values()].sort((a,b)=>b.v-a.v)
}
function income15(m,items,annual){
 let rows=bySource15(items),yearly=bySource15(annual.items),total=rows.reduce((a,b)=>a+b.v,0)
 return `<section class="income15"><h2>Income sources <small>${fmt(d,{month:'short'})} · ${inr(total)}</small></h2>
 <div class="quick15">${sources15.slice(0,3).map((s,i)=>'<button onclick="transaction(-1,3,'+i+')">＋ '+s+'</button>').join('')}<button onclick="transaction(-1,3,7)">＋ Custom</button></div>
 ${rows.map((x,i)=>'<div class="stream15"><b>'+esc(x.name)+'</b><strong>'+inr(x.v)+'</strong><small>'+x.n+(x.n===1?' payment':' payments')+' · '+(100*x.v/total).toFixed(1)+'%</small><div class="track"><div style="width:'+100*x.v/total+'%;background:var(--cash'+i%3+')"></div></div></div>').join('')||'<p>Add each payment separately. All sources count toward your monthly budget.</p>'}
 <details><summary>2027 income by source · ${inr(annual.values[3])}</summary>${yearly.map(x=>'<div class="stream15"><b>'+esc(x.name)+'</b><strong>'+inr(x.v)+'</strong></div>').join('')||'<p>No income yet.</p>'}</details></section>`
}
function sourceState15(){
 let f=box.querySelector('form').elements,on=f.kind.value==='3',custom=on&&f.origin15.value==='Custom'
 document.getElementById('sourceFields15').hidden=!on
 document.getElementById('name15').hidden=!custom
 f.extra15.required=custom;f.extra15.disabled=!custom
}
function transaction(j=-1,k=0,preset=0){
 let t=db.ledger?.[j]||{k,i:d,note:''},name=j>=0&&t.k===3?source15(t):sources15[preset],custom=!sources15.includes(name)||j<0&&preset===7
 let options=[...new Set([...sources15,...bySource15(db.ledger||[]).map(x=>x.name)])].filter(x=>x!=='Custom')
 modal(j<0?(k===3?'Add income':'Add transaction'):'Edit transaction',`<form><label>Type<select name="kind" onchange="sourceState15();document.getElementById('tags16').innerHTML=tagMenu16(+this.value)">${types.map((a,i)=>'<option value="'+i+'" '+(t.k===i?'selected':'')+'>'+a+'</option>').join('')}</select></label>
 <div id="tags16">${tagMenu16(t.k,t.tag16)}</div><div id="sourceFields15"><label>Income source<select name="origin15" onchange="sourceState15()">${options.map(x=>'<option '+(!custom&&x===name?'selected':'')+'>'+esc(x)+'</option>').join('')}<option value="Custom" ${custom?'selected':''}>Custom source…</option></select></label>
 <label id="name15">Source name<input name="extra15" maxlength="60" placeholder="e.g. Solar consulting" value="${custom&&j>=0?esc(name):''}"></label></div>
 <label>Amount (₹)<input required type="number" inputmode="decimal" name="amount" step=".01" min=".01" max="999999999.99" value="${t.v?t.v/100:''}" autofocus></label><label>Date<input required type="date" name="when" min="2027-01-01" max="2027-12-31" value="${key(t.i)}"></label><label>Note<input name="memo" maxlength="80" placeholder="Optional details" value="${esc(t.note)}"></label><div class="row"><button class="active">Save entry</button>${j>=0?'<button type="button" class="end warn" onclick="removeTx('+j+')">Delete</button>':''}</div></form>`)
 sourceState15()
 box.querySelector('form').onsubmit=e=>{
 e.preventDefault();let f=e.target.elements,tx={k:+f.kind.value,v:Math.round(+f.amount.value*100),i:(f.when.valueAsNumber-Date.UTC(2027,0,1))/86400000,note:f.memo.value.trim()}
 if(tx.k===3){tx.source=f.origin15.value==='Custom'?f.extra15.value.trim():f.origin15.value;if(!tx.source){f.extra15.value='';f.extra15.reportValidity();return}}
 if(f.purpose?.value)tx.tag16=f.purpose.value;putTx(j,tx)
 }
}
function removeTx(j){
 let t=db.ledger[j]
 modal('Delete transaction?',`<p>${esc(t.k===3?source15(t):types[t.k])} · ${inr(t.v)} · ${short(t.i)}</p><p>${esc(t.note)}</p><div class="settingsGrid"><button onclick="box.close()">Cancel</button><button id="delete15" class="warn">Delete entry</button></div>`)
 document.getElementById('delete15').onclick=()=>{if(db.ledger[j]!==t)return;db.ledger.splice(j,1);save();box.close();view(2)}
}
function putTx(j,t){if(!validLedger([t]))return alert('Check date and amount');db.ledger=db.ledger??[];db.ledger[j<0?db.ledger.length:j]=t;d=t.i;save();box.close();view(2)}
let span=2,workSpan=0,filterKind=-1,filterStage=-1
const formats=['Instagram','YouTube Shorts','YouTube Videos'], stages=['Idea','In progress','Created','Posted']
const dayIndex=(m,j=1)=>(Date.UTC(2027,m,j)-Date.UTC(2027,0,1))/86400000
const short=i=>fmt(i,{day:'numeric',month:'short'})
function period(s,i=d){
 let m=date(i).getMonth(),mon=i-(date(i).getDay()+6)%7
 return [[i,i],[Math.max(0,mon),Math.min(364,mon+6)],[dayIndex(m),dayIndex(m+1)-1],[0,364]][s]
}
function changePeriod(s,dir=0){
 let [a,b]=period(s)
 if(dir)d=Math.min(364,Math.max(0,dir<0?a-1:b+1))
 if(mode===3)workSpan=s;else span=s
 view(mode)
}
function toolbar(s){
 let [a,b]=period(s)
 return `<div class="period"><div class="row">${['Day','Week','Month','Year'].map((n,j)=>'<button class="'+(s===j?'active':'')+'" onclick="changePeriod('+j+')">'+n+'</button>').join('')}</div><div class="row"><button aria-label="Previous period" ${a?'':'disabled'} onclick="changePeriod(${s},-1)">‹</button><b>${[short(d),short(a)+' – '+short(b),fmt(d,{month:'long',year:'numeric'}),'2027'][s]}</b><button aria-label="Next period" ${b===364?'disabled':''} onclick="changePeriod(${s},1)">›</button></div></div>`
}
function miniBar(p){return '<div class="track"><div style="background:var(--accent);width:'+Math.min(100,p)+'%"></div></div>'}
const validDay=i=>Number.isInteger(i)&&i>=0&&i<365
let ideaQuery='',ideaFilter='all',ideaPlatform=-1
const phases=['made','edited','post'],phaseTitles=['Video made','Edited','Posted']
function currentPhase(t){return t.post!=null?3:t.edited!=null?2:t.made!=null?1:0}
function validIdea(t){
 return !!t&&typeof t.title==='string'&&typeof t.notes==='string'&&Number.isInteger(t.kind)&&!!formats[t.kind]&&validDay(t.start)&&(t.made===null||validDay(t.made)&&t.made>=t.start)&&(t.edited==null||validDay(t.edited)&&t.made!=null&&t.edited>=t.made)&&(t.post===null||validDay(t.post)&&t.made!=null&&t.post>=(t.edited??t.made))&&!!t.logs&&Object.entries(t.logs).every(([i,v])=>validDay(+i)&&+i>=t.start&&Number.isInteger(v)&&v>=0&&v<=1440)
}
function validProjects(arr){return Array.isArray(arr)&&arr.every(validIdea)}
function ideaList(){
 const rows=(db.projects||[]).map((t,id)=>({...t,id})).reverse().filter(t=>(ideaPlatform<0||ideaPlatform===t.kind)&&(ideaFilter==='all'||(ideaFilter==='open'?t.post==null:currentPhase(t)===+ideaFilter))&&(t.title+' '+t.notes).toLowerCase().includes(ideaQuery.trim().toLowerCase()))
 return rows.map(t=>`<article class="ideaCard" style="--channel:${colors[t.kind]}">
 <div class="row"><small>${formats[t.kind]} · ${short(t.start)}</small><button class="end" onclick="projectForm(${t.id})">Edit</button></div>
 <h3>${esc(t.title)}</h3>${t.notes?'<p>'+esc(t.notes)+'</p>':''}
 <div class="journey">${phases.map((key,j)=>`<button aria-pressed="${t[key]!=null}" onclick="stageClick(${t.id},${j})"><span>${t[key]==null?j+1:'✓'}</span>${phaseTitles[j]}<small>${t[key]==null?'—':short(t[key])}</small></button>`).join('')}</div>
 <small>${Object.values(t.logs).reduce((a,b)=>a+b,0)} min total</small></article>`).join('')||'<div class="ideaBlank">'+((db.projects||[]).length?'No ideas match these filters.':'Save your first idea, then tap each step as you complete it.')+'</div>'
}
function ideaBank(){
 let list=db.projects||[],done=list.filter(t=>t.post!=null).length
 return `<section class="ideas12" id="ideas"><div class="row"><h2>Idea Bank</h2><button class="active end" onclick="projectForm()">＋ New idea</button></div>
 <p>${list.length-done} open · ${done} posted · All dates</p>
 <small>Minutes alone earn one of four Content steps. When stages are logged, each distinct stage earns one step instead. Tap a step to log it on ${short(d)}. These counts are included in Work. Use the channel cards only for other work.</small>
 <div class="ideaFilters"><input type="search" placeholder="Search ideas or notes" aria-label="Search ideas" value="${esc(ideaQuery)}" oninput="ideaQuery=this.value;filterIdeas()"><select aria-label="Channel" onchange="ideaPlatform=+this.value;filterIdeas()">${['All channels',...formats].map((s,j)=>'<option value="'+(j-1)+'" '+(j-1===ideaPlatform?'selected':'')+'>'+s+'</option>').join('')}</select>
 <select aria-label="Idea status" onchange="ideaFilter=this.value;filterIdeas()">${[['all','All stages'],['open','Not posted'],['0','Idea only'],['1','Video made'],['2','Edited'],['3','Posted']].map(([v,n])=>'<option value="'+v+'" '+(ideaFilter===v?'selected':'')+'>'+n+'</option>').join('')}</select></div>
 <div id="ideaCards">${ideaList()}</div></section>`
}
function filterIdeas(){document.getElementById('ideaCards').innerHTML=ideaList()}
function stageClick(id,j){
 let t=db.projects[id],key=phases[j],next={...t,[key]:t[key]==null?d:null}
 if(!validIdea(next)){
 modal('Check the dates','<p>Mark the video as made before editing or posting. Keep the dates in order. To undo a step, clear any dependent step first.</p><button class="active" onclick="projectForm('+id+')">Edit dates</button>');return
 }
 let offset=document.getElementById('ideaCards')?.scrollTop||0;db.projects[id]=next;save();view(mode);let list=document.getElementById('ideaCards');if(list)list.scrollTop=offset
}
function projectForm(id=-1){
 let t=db.projects?.[id]||{title:'',notes:'',kind:ideaPlatform<0?0:ideaPlatform,start:d,made:null,edited:null,post:null,logs:{}}
 let dt=(n,k)=>'<label>'+n+'<input name="'+k+'" type="date" min="2027-01-01" max="2027-12-31" '+(k==='start'?'required':'')+' value="'+(t[k]==null?'':key(t[k]))+'"></label>'
 modal(id<0?'New idea':'Edit idea',`<form class="ideaForm"><label>Title or hook<input required maxlength="120" name="caption" value="${esc(t.title)}" placeholder="What’s the video about?" autofocus></label>
 <label>Channel<select name="channel">${formats.map((f,i)=>'<option '+(i===t.kind?'selected':'')+'>'+f+'</option>').join('')}</select></label>
 <label>Notes, script or link<textarea name="notes" rows="3" maxlength="3000">${esc(t.notes)}</textarea></label>
 <label>Minutes for ${short(d)} · optional<input name="minutes" type="number" min="0" max="1440" placeholder="0" value="${t.logs[d]||''}"></label>
 <details ${id<0?'':'open'}><summary>Dates · idea saved on ${short(t.start)}</summary>${dt('Idea','start')}${phases.map((k,j)=>dt(phaseTitles[j],k)).join('')}</details>
 <small id="ideaError" role="alert"></small>
 <div class="row"><button class="active">Save idea</button>${id<0?'':'<button type="button" class="end warn" onclick="dropProject('+id+')">Delete</button>'}</div></form>`)
 box.querySelector('form').onsubmit=e=>{
 e.preventDefault();let f=e.target.elements,get=k=>f[k].value?(f[k].valueAsNumber-Date.UTC(2027,0,1))/86400000:null,logs={...t.logs}
 if(+f.minutes.value)logs[d]=+f.minutes.value;else delete logs[d]
 let p={title:f.caption.value.trim(),kind:f.channel.selectedIndex,start:get('start'),made:get('made'),edited:get('edited'),post:get('post'),notes:f.notes.value.trim(),logs}
 if(!p.title||!validIdea(p)){document.getElementById('ideaError').textContent='Check the title and dates. The idea comes first, then filming, optional editing and posting.';return}
 db.projects=db.projects??[];db.projects[id<0?db.projects.length:id]=p
 ideaFilter='all';ideaPlatform=-1;ideaQuery='';save();box.close();view(mode)
 }
}
function dropProject(id){
 modal('Delete idea?', '<p>'+esc(db.projects[id].title)+'</p><p>This removes the idea and its linked work counts and minutes.</p><div class="row"><button onclick="projectForm('+id+')">Cancel</button><button class="warn end" onclick="deleteIdea('+id+')">Delete idea</button></div>')
}
function deleteIdea(id){db.projects.splice(id,1);save();box.close();view(mode)}
function channelLog(i,k){
 let c=clipsFor(i,k),w=workData(i,i,k)
 return {...c,minutes:w.minutes,counts:[w.ideas,w.made,w.edited,w.posted]}
}
function workData(a,b,kind=-1){
 let within=i=>i!=null&&i>=a&&i<=b,ideas=0,made=0,edited=0,posted=0,minutes=0,projects=[]
 ;(db.projects||[]).forEach((t,id)=>{
 if(kind!==-1&&t.kind!==kind)return
 let mins=Object.entries(t.logs).reduce((sum,[i,v])=>sum+(within(+i)?v:0),0)
 ideas+=+within(t.start);made+=+within(t.made);edited+=+within(t.edited);posted+=+within(t.post);minutes+=mins
 let stage=t.post!=null?3:t.made!=null?2:Object.keys(t.logs).length?1:0
 projects.push({...t,id,mins,stage,active:!!(mins||within(t.start)||within(t.made)||within(t.edited)||within(t.post))})
 })
 for(let i=a;i<=b;i++)for(let k=0;k<3;k++){
 if(kind!==-1&&k!==kind)continue
 let c=db.days[i]?.clips?.[k];if(!c)continue
 ideas+=c.counts[0];made+=c.counts[1];edited+=c.counts[2];posted+=c.counts[3];minutes+=c.minutes
 }
 return {ideas,made,edited,posted,minutes,projects}
}
function workCounts(w){
 return '<div class="counts">'+['Research','Created','Posted','Minutes'].map((n,j)=>'<div><small>'+n+'</small><b>'+[w.ideas,w.made,w.posted,w.minutes][j]+'</b></div>').join('')+'</div>'
}
const activities=['Research','Video made','Edited','Posted']
const colors=['#c23e82','#dc493d','#7759bc']
function blankClip(){return {counts:[0,0,0,0],minutes:0,note:''}}
function validClips(c){return c==null||Array.isArray(c)&&c.length<=3&&c.every(v=>v==null||Array.isArray(v.counts)&&v.counts.length===4&&v.counts.every(n=>Number.isInteger(n)&&n>=0&&n<=999)&&Number.isInteger(v.minutes)&&v.minutes>=0&&v.minutes<=1440&&typeof v.note==='string')}
function clipsFor(i,k){return db.days[i]?.clips?.[k]||blankClip()}
function saveClip(k,c){
 if(!validClips([c]))return alert('Please check amounts and minutes.')
 let x=db.days[d]??(db.days[d]={p:[],h:[],w:[],extra:[]})
 x.clips=x.clips??[]
 x.clips[k]=c.minutes||c.note||c.counts.some(Boolean)?c:null
 if(!x.clips.some(Boolean))delete x.clips
 save();box.close();view(mode)
}
function adjustCount(i,delta){
 let n=document.getElementById('qty'+i)
 n.value=delta===0?(+n.value?0:1):Math.min(999,Math.max(0,+n.value+delta))
 lightStage(i)
}
function lightStage(i){
 let b=document.getElementById('pick'+i),on=+document.getElementById('qty'+i).value>0
 b.setAttribute('aria-pressed',String(on));b.firstElementChild.textContent=on?'✓':''
}
function clipForm(k){
 let c=clipsFor(d,k)
 modal(formats[k],`<form class="clipForm" style="--tone:${colors[k]}"><small>${fmt(d,{weekday:'long',month:'long',day:'numeric'})} · Extra work only. Idea Bank activity is counted separately.</small>
 ${activities.map((n,i)=>`<div class="stepper"><button type="button" id="pick${i}" aria-pressed="${!!c.counts[i]}" onclick="adjustCount(${i},0)"><span>${c.counts[i]?'✓':''}</span>${n}</button><button type="button" aria-label="Decrease ${n}" onclick="adjustCount(${i},-1)">−</button><input id="qty${i}" type="number" inputmode="numeric" aria-label="${n} count" value="${c.counts[i]}" min="0" max="999" oninput="lightStage(${i})"><button type="button" aria-label="Increase ${n}" onclick="adjustCount(${i},1)">+</button></div>`).join('')}
 <label>Minutes worked<input type="number" inputmode="numeric" name="mins" min="0" max="1440" placeholder="0" value="${c.minutes||''}"></label>
 <label>Ideas & notes<textarea name="notes" rows="3" maxlength="1200" placeholder="Aaj kya kiya? Kal kya karna hai?">${esc(c.note)}</textarea></label>
 <button class="active monthly">Save · ${short(d)}</button></form>`)
 box.querySelector('form').onsubmit=e=>{e.preventDefault();let f=e.target.elements;saveClip(k,{minutes:+f.mins.value,note:f.notes.value.trim(),counts:activities.map((_,i)=>+f['qty'+i].value)})}
}
function workSteps(i){
 let x=db.days[i],steps=activities.map((_,j)=>formats.some((_,k)=>clipsFor(i,k).counts[j]>0))
 if(x?.w){[0,0,1,2,3].forEach((j,k)=>{if(x.w.includes(tasks[k]))steps[j]=true})}
 for(let t of db.projects||[]){if(t.start===i)steps[0]=true;if(t.made===i)steps[1]=true;if(t.edited===i)steps[2]=true;if(t.post===i)steps[3]=true}
 if(!steps.some(Boolean)&&((x?.clips||[]).some(c=>c?.minutes>0)||(db.projects||[]).some(t=>t.logs[i]>0)))return 1
 return steps.filter(Boolean).length
}
function dailyStudio(){
 let w=workData(d,d)
 return '<div id="studioBrief">'+workCounts(w)+formats.map((n,k)=>{let c=channelLog(d,k);return '<button class="monthly channelLink" style="--tone:'+colors[k]+'" onclick="clipForm('+k+')">'+n+'<small class="end">'+c.minutes+' min · '+c.counts[3]+' posted</small>＋</button>'}).join('')+'<button class="quick" onclick="workSpan=0;view(3)">Open Content studio ↗</button></div>'
}
function studio(){
 let [a,b]=period(workSpan),w=workData(a,b)
 window.hayatRender(`<div class="money"><section class="studioNew"><div class="row"><h2>Content studio</h2><small class="end">${short(d)}</small></div>
 <div class="row"><small>Log work for ${short(d)}.</small><button class="end" onclick="document.getElementById('ideas').scrollIntoView({block:'start'})">Idea Bank ↓</button></div>
 <div class="channels">${formats.map((n,k)=>{
 let c=channelLog(d,k),done=c.counts.filter(Boolean).length
 return `<button class="channel" style="--tone:${colors[k]}" onclick="clipForm(${k})">
 ${cover(k,c)}<span class="row"><b>${n}</b><span class="end">＋</span></span>
 <span class="chips">${activities.map((name,i)=>'<span class="'+(c.counts[i]?'on':'')+'">'+(c.counts[i]?'✓ ':'')+name+(c.counts[i]>1?' ×'+c.counts[i]:'')+'</span>').join('')}</span>
 <span class="linebar"><span style="width:${done*25}%"></span></span>

 ${c.note?'<span class="clipNote">'+esc(c.note)+'</span>':''}</button>`
 }).join('')}</div></section>
 ${ideaBank()}<section>${timeline(3)}<h2>Work summary</h2>${toolbar(workSpan)}${workCounts(w)}
 <div class="scroll"><table><tr><th>Channel</th><th>Research</th><th>Made</th><th>Edited</th><th>Posted</th><th>Min</th></tr>${formats.map((n,k)=>{let t=workData(a,b,k);return '<tr><td>'+n+'</td><td>'+t.ideas+'</td><td>'+t.made+'</td><td>'+t.edited+'</td><td>'+t.posted+'</td><td>'+t.minutes+'</td></tr>'}).join('')}</table></div>
 ${studioDays(a,b)}
</section></div>`)
}
function logged(i,data=db){
 if(!Number.isInteger(i)||i<0||i>=365)return false
 return Object.values(data.days[i]||{}).some(v=>v?.length||typeof v==='number')||
 (data.projects||[]).some(t=>t.start===i||t.made===i||t.edited===i||t.post===i||t.logs[i]>0)
}
function recordedDays(data=db,lo=0,hi=364){
 return Array.from({length:hi-lo+1},(_,j)=>lo+j).filter(i=>logged(i,data))
}
function readDay(i){return db.days[i]||{p:[],h:[],w:[],extra:[]}}
function grade(i){return logged(i)?overall(i)[0]:null}
function breakdown(s){
 let j=0,rows=''
 while(j<365){
 let [a,b]=period(s,j),v=[]
 for(let i=a;i<=b;i++)if(logged(i))v.push(grade(i))
 let n=v.length?v.reduce((u,x)=>u+x,0)/v.length:0
 rows+='<button class="roll" onclick="d='+a+';changePeriod('+s+')"><span>'+(s===2?fmt(a,{month:'long'}):short(a)+' – '+short(b))+'</span><span>'+miniBar(n)+'</span><small>'+v.length+'/'+(b-a+1)+'</small><b>'+(v.length?n.toFixed(1)+'%':'—')+'</b></button>'
 j=b+1
 }
 return '<details class="rolls"><summary>'+(s===2?'All months':'All weeks')+' · 2027</summary><p><small>Days logged / days in period · average score</small></p>'+rows+'</details>'
}
function studioDays(a,b){
 let items=''
 for(let i=b;i>=a;i--){
 let w=workData(i,i)
 if(!db.days[i]?.clips?.some(Boolean)&&!w.projects.some(t=>t.active))continue
 items+='<button class="monthly" onclick="d='+i+';workSpan=0;filterStage=-2;filterKind=-1;view(3)"><b>'+short(i)+'</b><small class="end">'+w.made+' made · '+w.posted+' posted · '+w.minutes+' min</small></button>'
 }
 return items?'<details class="rolls"><summary>Activity by date</summary>'+items+'</details>':''
}

function ridge(){
 let [a,b]=period(span),vals=Array.from({length:365},(_,i)=>grade(i)),part=vals.slice(a,b+1).filter(v=>v!=null)
 const avg=x=>x.length?x.reduce((n,v)=>n+v,0)/x.length:null
 const percent=n=>n==null?'—':n.toFixed(1)+'%'
 const byMonth=span===3
 let bins=byMonth?Array.from({length:12},(_,m)=>{let i=dayIndex(m);return {i,y:avg(vals.slice(i,dayIndex(m+1)).filter(v=>v!=null)),label:fmt(i,{month:'short'})}}):Array.from({length:b-a+1},(_,j)=>({i:a+j,y:vals[a+j],label:short(a+j)}))
 let W=720,n=bins.length,X=j=>40+(j+.5)*670/n,Y=v=>191-1.65*v
 let path='',dots='',labels='',hit=''
 for(let j=0;j<n;j++){
 let {i,y,label}=bins[j],x=X(j),w=670/n
 if(y!=null){
 let prev=bins[j-1]?.y,next=bins[j+1]?.y
 let left=prev==null?x-w*.43:X(j-1),right=x+w*.43
 if(prev==null)path+=' M'+left+' 191'
 path+=' L'+x+' '+Y(y)
 if(next==null)path+=' L'+right+' 191 Z'
 dots+='<circle cx="'+x+'" cy="'+Y(y)+'" r="5" fill="#ffcd68" stroke="#204f49" stroke-width="2"/>'
 }else dots+='<circle cx="'+x+'" cy="191" r="3" fill="none" stroke="currentColor" opacity=".45"/>'
 if(n<=12||j%5===0)labels+='<text x="'+x+'" y="217" text-anchor="middle">'+(n>12?date(i).getDate():label)+'</text>'
 hit+='<rect role="button" tabindex="0" aria-label="'+label+' '+percent(y)+'" x="'+(x-w/2)+'" width="'+w+'" height="222" fill="transparent" onclick="inspectPeak('+j+')" onkeydown="if(event.key===&quot;Enter&quot;)inspectPeak('+j+')"><title>'+label+' · '+percent(y)+'</title></rect>'
 }
 let total=vals.reduce((s,v)=>s+(v||0),0)/365,score=avg(part),peak=part.length?Math.max(...part):null
 let summit=total/100,px=32+636*summit,py=160-129*summit
 let ix=byMonth?date(d).getMonth():d-a
 return `<div class="money">${toolbar(span)}
 <section class="ridge"><h2>${byMonth?'Monthly':'Daily'} scores <small>${part.length} / ${b-a+1} days logged</small></h2>
 <div class="counts"><div><small>Average</small><b>${percent(score)}</b></div><div><small>Best day</small><b>${percent(peak)}</b></div><div><small>Full scores</small><b>${part.filter(v=>v===100).length}</b></div><div><small>Habits done</small><b>${vals.slice(a,b+1).reduce((s,v,j)=>s+(v==null?0:result(readDay(a+j),a+j)[0]),0)}</b></div></div>
 <svg class="land" viewBox="0 0 720 230" aria-label="Overall progress percentage"><defs><linearGradient id="hill" x2="0" y2="1"><stop stop-color="#2d9a85"/><stop offset="1" stop-color="#2d9a85" stop-opacity=".12"/></linearGradient></defs>
 ${[0,50,100].map(v=>'<text x="0" y="'+(Y(v)+5)+'">'+v+'</text><path d="M40 '+Y(v)+'H710" stroke="currentColor" opacity=".16" stroke-dasharray="4 6"/>').join('')}
 <path d="${path}" fill="url(#hill)" stroke="#319c89" stroke-width="2.5" stroke-linejoin="round"/>${dots+labels+hit}</svg>
 <label class="slider">Explore ${byMonth?'months':'dates'}<input type="range" aria-label="Inspect score" min="0" max="${n-1}" value="${ix}" oninput="inspectPeak(+this.value)" ${n===1?'disabled':''}></label>
 <div class="row" id="pointRead"></div><small>Scores match Daily’s overall average. Health joins the average when logged. Hollow circles mark days without entries.</small></section>
 <section class="ascent"><h2>2027 · The climb <small>${total.toFixed(2)}% of annual goal</small></h2>
 <svg class="land" viewBox="0 0 720 185" aria-label="Annual goal progress"><circle cx="540" cy="46" r="34" fill="#f2c26d"/><path fill="#accdc1" d="M0 126L82 69 111 97 184 38 282 125 358 56 448 113 506 80 620 135 720 72V185H0Z"/><path fill="#629e90" d="M0 168L77 120 145 152 240 87 318 129 457 63 560 142 636 82 720 149V185H0Z"/><path fill="#225b54" d="M0 176L32 160 668 31 720 126V185H0Z"/><path fill="#edf4eb" d="M561 53L668 31 693 77 655 59 629 71 616 57Z"/>
 <path d="M32 160L668 31" stroke="#fff" stroke-dasharray="6 6" stroke-width="3"/><path class="trail" pathLength="100" d="M32 160L668 31" stroke="#ffcf66" stroke-width="6" stroke-dasharray="${total} 100"/><path d="M668 31V3h27l-9 7 9 7h-27" stroke="#924f2c" fill="#e98b43"/><circle cx="${px}" cy="${py}" r="9" fill="#ffcf66" stroke="#173f36" stroke-width="4"/></svg>
 <div class="row"><strong>${(total*3.65).toFixed(2)} / 365</strong><small class="end">Full-score days earned</small></div>
 ${miniBar(total)}<small>Each 100% day adds one day to the climb. A 50% day adds half. Blank days add nothing.</small>${breakdown(2)}${breakdown(1)}</section>${trendPanel(a,b)}${yearTiles()}</div>`
}
function inspectPeak(j){
 let i=span===3?dayIndex(j):period(span)[0]+j,[a,b]=span===3?period(2,i):[i,i],v=[]
 for(let k=a;k<=b;k++)if(logged(k))v.push(grade(k))
 let node=document.getElementById('pointRead')
 node.innerHTML='<b>'+(span===3?fmt(i,{month:'long'}):short(i))+' · '+(v.length?(v.reduce((s,x)=>s+x,0)/v.length).toFixed(1)+'%':'No entry')+'</b><button class="end" onclick="openPeak('+i+')">Open '+(span===3?'month':'day')+' ↗</button>'
 let bar=document.querySelector('.slider input');if(bar)bar.value=j
}
function openPeak(i){d=i;if(span===3){span=2;view(1)}else view(0)}

function summary(){
let [lo,hi]=period(span)
let entries=recordedDays(db,lo,hi),rows=entries.map(readDay),sum=k=>rows.reduce((s,x)=>s+(+x[k]||0),0),count=k=>rows.reduce((s,x)=>s+x[k].length,0),weights=rows.filter(x=>x[0]).map(x=>+x[0]),last=weights[weights.length-1]
window.hayatRender(ridge()+'<section><h2>Period details</h2>'+workCounts(workData(lo,hi))+'<div class="metrics">'+['Namaz','Deen completions','Content tasks','Steps','Strength (min)','Latest weight (kg)'].map((t,j)=>'<div><small>'+t+'</small><div class="stats">'+[count('p'),rows.reduce((s,x,j)=>s+deenCount(x,entries[j]),0),entries.reduce((s,i)=>s+workSteps(i),0),sum(1),sum(4),last??'—'][j]+'</div></div>').join('')+'</div><p>Weight goal '+esc(db.goal)+' kg · Change '+(weights.length>1?(last-weights[0]).toFixed(1)+' kg':'—')+'</p><p>Habit average · '+(rows.length?(rows.reduce((s,x,j)=>{let [p,t]=result(x,entries[j]);return s+100*p/t},0)/rows.length).toFixed(1)+'% over '+rows.length+' logged days':'—')+'</p><details><summary>Habit breakdown</summary>'+names.map((n,i)=>'<div class="habit"><div>'+n+'</div>'+rows.filter(x=>state(x,i)===1).length+' / '+rows.length+'</div>').join('')+(db.custom||[]).map(h=>{let eligible=entries.filter(i=>i>=h.start&&i<h.end);return eligible.length?'<div class="habit"><div>'+esc(h.name)+'</div>'+eligible.filter(i=>passed(readDay(i),h)).length+' / '+eligible.length+'</div>':''}).join('')+'</details><div class="scroll"><table><tr><th>Date</th><th>Habit score</th><th>Overall</th><th>Health</th><th>Mood</th><th>Namaz</th><th>Jamaat</th><th>Earlier habits</th>'+metrics.map(t=>'<th>'+t+'</th>').join('')+'<th>Custom habits</th><th>Studio minutes</th><th>Content</th></tr>'+entries.map((i,j)=>{let x=rows[j];return '<tr><td><button onclick="d='+i+';view(0)">'+short(i)+'</button></td><td>'+result(x,i).join('/')+'</td><td>'+overall(i)[0].toFixed(1)+'%</td><td>'+(health(x).score==null?'—':health(x).score+'%')+'</td><td>'+esc(feelings.find(f=>f[1]===x.feeling)?.slice(0,2).join(' ')||'—')+'</td><td>'+x.p.length+'/5</td><td>'+(x.j?.length||0)+'/5</td><td>'+esc(x.h.join(', '))+'</td>'+metrics.map((_,n)=>'<td>'+esc(x[n]||'—')+'</td>').join('')+'<td>'+esc(customFor(i).map(h=>h.name+' '+(h.check?({'1':'Yes','0':'No'}[x['custom'+h.id]]||'—'):(x['custom'+h.id]||'—')+' '+h.unit)).join(', '))+'</td><td>'+workData(i,i).minutes+'</td><td>'+esc([x.topic,...x.w].filter(Boolean).join(', '))+'</td></tr>'}).join('')+'</table></div>'+(!entries.length?'<p>Daily mein entries add karein. Progress yahan dikhegi.</p>':'')+'</section>')
inspectPeak(span===3?date(d).getMonth():d-lo)
}
const sectionNames=['Islamic routine','Discipline routine','Daily reading','Daily journal','Health & energy','Content creation']
const sectionIcons=[0,4,5,7,4,6]
function panelOrder(){
 let a=db.panelOrder
 return Array.isArray(a)&&a.length===6&&new Set(a).size===6&&a.every(i=>Number.isInteger(i)&&i>=0&&i<6)?a.slice():[0,1,2,3,4,5]
}
function organizeDaily(){view(0)}
let arrangement=[]
function editLayout(){
 arrangement=panelOrder()
 showPanel('Daily layout',`<small>Drag the handle or use the arrows. On wide screens the order runs left to right, then down.</small><div id="layoutList"></div><div class="row"><button onclick="arrangement=[0,1,2,3,4,5];drawLayout()">Reset</button><button class="active end" onclick="keepLayout()">Save layout</button></div>`)
 drawLayout()
}
function keepLayout(){db.panelOrder=arrangement.slice();save();box.close();organizeDaily()}
function swapPanel(i,j){
 if(i===j||Math.min(i,j)<0||Math.max(i,j)>5)return
 arrangement.splice(j,0,arrangement.splice(i,1)[0]);drawLayout(j)
}
function drawLayout(active=-1){
 const list=document.getElementById('layoutList')
 list.innerHTML=arrangement.map((n,j)=>`<div class="panelLine ${active===j?'landed':''}"><span class="grip" onpointerdown="pickPanel(event,${j})" aria-hidden="true">⠿</span><i>${icon(sectionIcons[n])}</i><b>${sectionNames[n]}</b><button aria-label="Move ${sectionNames[n]} up" onclick="swapPanel(${j},${j-1})" ${j===0?'disabled':''}>↑</button><button aria-label="Move ${sectionNames[n]} down" onclick="swapPanel(${j},${j+1})" ${j===5?'disabled':''}>↓</button></div>`).join('')
 if(active>=0)list.children[active].scrollIntoView({block:'nearest'})
}
function pickPanel(e,i){
 if(!e.isPrimary||e.button!==0)return
 const grip=e.currentTarget,row=grip.parentElement,rows=Array.from(row.parentElement.children),y=e.clientY
 let target=i
 grip.setPointerCapture(e.pointerId);row.classList.add('lifted')
 const centers=rows.map(el=>{let b=el.getBoundingClientRect();return b.top+b.height/2})
 grip.onpointermove=ev=>{
 let delta=Math.max(centers[0]-centers[i],Math.min(centers[5]-centers[i],ev.clientY-y))
 row.style.transform='translateY('+delta+'px)'
 target=centers.reduce((best,v,j)=>Math.abs(v-centers[i]-delta)<Math.abs(centers[best]-centers[i]-delta)?j:best,i)
 rows.forEach((el,j)=>el.classList.toggle('dest',j===target&&i!==j))
 }
 grip.onpointerup=()=>target===i?drawLayout():swapPanel(i,target)
 grip.onpointercancel=()=>drawLayout()
}
function arabicSize(){return 28}
function rampurSky(ms){
 const day=Math.floor((ms+19800000-Date.UTC(2027,0,1))/86400000)
 const m=((ms+19800000)%86400000)/60000
 const times=salah(day),rise=times[5],set=times[3],light=m>=rise&&m<set
 const start=light?rise:m<rise?salah(day-1)[3]-1440:set
 const end=light?set:m<rise?rise:salah(day+1)[5]+1440
 const fraction=(m-start)/(end-start)
 const phase=light?(m-rise<55?'morning':set-m<=55?'golden':'day'):(rise-m>0&&rise-m<=40?'dawn':m-set>=0&&m-set<40?'dusk':'night')
 const h=Math.floor(m/60),pad=v=>String(Math.floor(v)).padStart(2,'0')
 return {light,phase,rise,set,fraction,day,time:(h%12||12)+':'+pad(m%60)+':'+pad(Math.floor(ms/1000)%60)+(h>=12?' PM':' AM')}
}
document.addEventListener('pointermove',e=>{
 if(db.still||db.glass===false||e.pointerType==='touch'||matchMedia('(prefers-reduced-motion: reduce)').matches)return
 let btn=e.target.closest('button')
 if(!btn)return
 let b=btn.getBoundingClientRect()
 btn.style.setProperty('--mx',(e.clientX-b.left)+'px')
 btn.style.setProperty('--my',(e.clientY-b.top)+'px')
},{passive:true})


// Snapshot for React. Keep all date indexes and persistence keys used by the existing planner.
function plannerSnapshot(){
 const x=db.days[d]||{p:[],w:[],h:[],extra:[]}
 return {page:mode,day:d,today,name:display17(),night:darkNow(),order:panelOrder(),bars:barData(d),previous:d&&logged(d-1)?barData(d-1):null,average:overall(d)[0],habits:result(x,d),start:startDay(),metric:[x[1],x[3],x[0]],limits:[limit(x,8),limit(x,11),db.goal],logged:logged(d),times:salah(d),prayers,done:x.p,showJamaat:x.j||[]}
}
function openAccount(){MizanSync.panel()}
function jumpToday(){go(today=istDay())}
function nextPrayer(now){
 let day=istDay(now),mins=((now+19800000)%86400000)/60000,times=salah(day),j=times.slice(0,5).findIndex(t=>t>mins)
 return [prayers[j<0?0:j],clock(j<0?salah(day+1)[0]:times[j])]
}
