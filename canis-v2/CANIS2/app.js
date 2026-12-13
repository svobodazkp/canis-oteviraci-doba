const $=id=>document.getElementById(id),live=location.protocol==='chrome-extension:',urls=['https://www.canis.cz/mapa-prodejen','https://www.canis.sk/mapa-predajni','https://www.canis.cz/vanoce','https://www.canis.sk/vianoce','https://www.cxs.cz/polsko'],cz=['Neděle','Pondělí','Úterý','Středa','Čtvrtek','Pátek','Sobota'],sk=['Nedeľa','Pondelok','Utorok','Streda','Štvrtok','Piatok','Sobota'],country=i=>i<31?'CZ':i<36?'SK':'PL',fold=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase(),esc=s=>String(s).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;'),closed='Zavřeno'
function nextSunday(now=new Date()){
 const today=new Date(prague(now)+'T12:00Z')
 today.setUTCDate(today.getUTCDate()+(7-today.getUTCDay())%7)
 return today.toISOString().slice(0,10)
}
$('date').value=nextSunday()
let date,d,day,month,year,manual={},auto=[],filter=0,opened=false,running=false
function norm(s){
 s=s.trim()
 if(!s)return ''
 if(/^(z|zavřeno|zavreno|zatvorené|closed)$/i.test(s))return closed
 let m=s.match(/^(\d{1,2})(?:[:.](\d\d))?\s*[-–—]\s*(\d{1,2})(?:[:.](\d\d))?$/)
 if(!m)return '?'
 let [,a,b='00',c,e='00']=m
 if(+a>23||+c>24||+b>59||+e>59||(+c===24&&+e)||+a*60 + +b>=+c*60 + +e)return '?'
 return a.padStart(2,'0')+':'+b+'–'+c.padStart(2,'0')+':'+e
}
function special(i){
 let md=date.slice(5),a=year%19,b=Math.floor(year/100),c=year%100,h=(19*a+b-Math.floor(b/4)-Math.floor((b-Math.floor((b+8)/25)+1)/3)+15)%30,l=(32+2*(b%4)+2*Math.floor(c/4)-h-c%4)%7
 let n=h+l-7*Math.floor((a+11*h+22*l)/451)+114
 let offset=(Date.parse(date)-Date.UTC(year,Math.floor(n/31)-1,n%31+1))/86400000
 let days={CZ:'05-08 07-05 07-06 09-28 10-28 11-17',SK:'01-06 05-08 07-05 08-29 09-01 09-15 11-01 11-17',PL:'01-06 05-03 08-15 11-01 11-11'}
 return days[country(i)].includes(md)||['01-01','05-01','12-24','12-25','12-26','12-31'].includes(md)||(month===12&&day>=21)||(d===0&&md>='11-27'&&md<='12-24')||(i===36&&d===0)||[-2,0,1].includes(offset)||(i===36&&offset===60)
}
function regular(t,i){
 let lang=i>=31&&i<36?sk:cz
 let pos=t.indexOf(rows[i][3]||'katowice@canisbhp.pl')
 if(pos<0)return ''
 let part=t.slice(pos).split(/Zobrazit více|Zobraziť viac|CANIS SAFETY a\.s\. -|BELHURT/i)[0]
 if(!lang.slice(1,6).every(x=>part.includes(x)))return ''
 if(!part.includes(lang[d]))return d===0||d===6?closed:''
 let line=part.split(lang[d])[1].split(new RegExp(lang.join('|')))[0]
 let matches=line.match(/\d{1,2}:\d\d\s*[-–—]\s*\d{1,2}:\d\d/g)||[]
 return matches.length===1?norm(matches[0]):''
}
const aliases={20:'ostrava poruba',17:'olomouc oc hana',3:'brno videnska',26:'praha hloubetin',1:'praha kunratice',4:'ceske budejovice',25:'plzen ul u prazdroje',29:'usti nad labem',22:'pardubice'}
function advent(t){
 if(year!==2026||month!==12||![6,13,20].includes(day)||!t.includes('2027'))return null
 let block=fold(t).split(new RegExp('adventni nedele\\s*'+day+'\\.\\s*12\\.'))[1]?.split(/(?:[34]\.\s*adventni|pondeli)/)[0]
 if(!block?.includes('otevreny pouze vybrane prodejny'))return null
 let result=Array(31).fill(closed),count=0
 for(let m of block.split('prodejny').pop().matchAll(/([^0-9]+?)\s*(\d{1,2}:\d\d\s*[-–—]\s*\d{1,2}:\d\d)/g)){
 let key=m[1].replace(/[^a-z]+/g,' ').trim(),id=Object.keys(aliases).find(k=>aliases[k]===key)
 if(!id||norm(m[2])==='?'||result[id]!==closed)return null
 result[id]=norm(m[2]);count++
 }
 return count===9?result:null
}
const fb='https://www.facebook.com/canissafety',wait=ms=>new Promise(r=>setTimeout(r,ms))
const labels=['Vše','Rozdíl','Neúplné','Shoda'],names=['CANIS','Google Mapy','Mapy.cz / Firmy.cz','Živéfirmy'],languages=[cz,sk,['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'],['niedziela','poniedziałek','wtorek','środa','czwartek','piątek','sobota']]
let notes,shots,started,stopped=false,worker=null,windowId,allowShot=false,facebook='',issues=[],demo=false
function links(i){
 let [addr,id,url]=rows[i],query=encodeURIComponent('CANIS SAFETY '+addr)
 return [urls[i<31?(month===12&&special(i)?2:0):i<36?(month===12&&special(i)?3:1):4],'https://www.google.com/maps/search/?api=1&hl=cs&query='+query+'&query_place_id='+id,i<31?url||'https://www.firmy.cz/?q='+query:'',catalog[i]||'https://www.google.com/search?q='+query+'+'+(i<31?'site:zivefirmy.cz':i<36?'otvaracie+hodiny':'godziny+otwarcia')]
}
function parseHours(raw,i,j){
 const text=fold(raw).replace(/\s+/g,' '),addr=fold(rows[i][0].split(',')[0]),street=addr.replace(/\s+\d.*$/,'').replace(/^(tr\. dr\. |cs\. |al\. )/,'').split(' ').filter(x=>x.length>3).sort((a,b)=>b.length-a.length)[0]
 const digits=text.replace(/\D/g,''),email=rows[i][3]||'katowice@canisbhp.pl'
 let unknown=reason=>['',reason]
 if(!text)return unknown('Stránka není dostupná')
 if(!/canis/.test(text)||!(digits.includes(phones[i])||text.includes(email)||(street&&new RegExp(street.replace(/[^a-z0-9]/g,'.')+'[^0-9]{0,20}'+(addr.match(/\d+/)?.[0]||'---')+'(?![0-9])').test(text))))return unknown('Nepotvrzená pobočka')
 const shortDays=['ne','po','ut','st','ct','pa','so']
 const days=[...languages.map(a=>fold(a[d])),shortDays[d]+'\\b'].join('|')
 let time='(zavreno|zatvorene|closed|zamkniete|nieczynne|\\d{1,2}(?::\\d\\d)?\\s*[-–—]\\s*\\d{1,2}(?::\\d\\d)?)'
 let stamp='0?'+day+'\\s*\\.\\s*0?'+month+'\\s*\\.(?:\\s*'+year+'(?!\\d))?'
 let gap='[\\s,|():·]*'
 let exact=new RegExp('(?:^|\\s|\\()('+days+')'+gap+'(?:'+stamp+'|'+(date===prague()?'dnes|today|dzisiaj':'NEVER')+')'+gap+time+'(?![\\d:])','g')
 let weekly=new RegExp('(?:^|\\s|\\()('+days+')'+gap+time+'(?![\\d:])','g')
 function value(re,source=text){
 let hits=[...source.matchAll(re)],out=new Set()
 for(let m of hits){
 let rest=source.slice(m.index+m[0].length)
 if(/^[\s,;|]*\d{1,2}:\d\d\s*[-–—]/.test(rest))return '?'
 out.add(/^\d/.test(m[2])?norm(m[2]):closed)
 }
 return out.size>1?'?':[...out][0]
 }
 let delta=Math.round((Date.parse(date)-Date.parse(prague()))/86400000)
 let hit=delta>=-1&&delta<=14?value(exact):''
 if(hit==='?')return unknown('Více intervalů nebo rozpor')
 if(hit)return [hit,'Datum na profilu']
 // A bare "Dnes" is valid only for today. Ignore labels attached to another weekday.
 if(j===2&&delta===0){
  const allDays=[...languages.flat().map(fold),...shortDays].join('|')
  const withoutDays=text.replace(new RegExp('\\b(?:'+allDays+')\\b'+gap+'(?:dnes|today|dzisiaj)\\b','g'),' ')
  const todayRe=new RegExp('(?:^|\\s)(dnes|today|dzisiaj)'+gap+time+'(?![\\d:])','g')
  const todayValue=value(todayRe,withoutDays)
  if(todayValue==='?')return unknown('Více intervalů nebo rozpor')
  if(todayValue)return [todayValue,'Dnes na profilu']
 }
 let w=value(weekly)
 if(!w||w==='?')return unknown('Chybí jednoznačný čas')
 if(special(i)||delta<0||delta>6||/hodiny se mohou lisit|hours might differ|muze se lisit/.test(text))return unknown('Běžně '+w+' • datum nepotvrzeno')
 return [w,'Týdenní rozpis']
}
function prague(now=new Date()){return new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Prague'}).format(now)}
function reset(){
 if(!$('date').value)return
 date=$('date').value;[year,month,day]=date.split('-').map(Number);d=new Date(date).getUTCDay()
 $('day').textContent=cz[d]+' '+day+'. '+month+'. '+year
 manual={};auto=rows.map(()=>['','','','']);notes=rows.map((r,i)=>['Neověřeno','Neověřeno',i<31?'Neověřeno':'—','Neověřeno'])
 shots={};issues=[];facebook='Neověřeno';started='';filter=0;opened=false;demo=false
 $('msg').className='';$('pause').hidden=true;selected=[]
 $('progress').value=0;$('msg').textContent=live?'Připraveno • kontrola se spustí pouze na váš pokyn.':'Ukázka bez připojení • pro živou kontrolu nainstalujte rozšíření.'
 $('notice').textContent='';$('q').value='';$('country').value=''
 render()
}
function holiday(page,i,regularTime){
 if(month!==12||day<21)return ''
 const text=fold(page).replace(/\s+/g,' ')
 const weekday=fold((i<31?cz:sk)[d])
 // Require a calendar anchored to the following January. A footer year is insufficient.
 if(!new RegExp('\\b1\\.\\s*'+(year+1)+'\\b').test(text))return ''
 const marker=new RegExp('\\b'+weekday+'\\s+'+day+'\\.\\s*12\\.\\s*(?:'+year+'\\s+)?')
 const pieces=text.split(marker)
 if(pieces.length!==2)return ''
 const entry=pieces[1].split(/\b\d{1,2}\.\s*(?:12|1)\./)[0].replace(/[>|*]+/g,' ').replace(/\s+/g,' ').trim()
 if(/^(zavreno|zatvorene)\b/.test(entry))return closed
 if(i>=31||!regularTime||regularTime===closed)return ''
 if(/^otevreno bezna pracovni doba\b/.test(entry))return regularTime
 const limit=entry.match(/^otevreno zkracena pracovni doba do (\d{1,2}:\d\d)\b/)
 if(!limit)return ''
 const adjusted=norm(regularTime.split('–')[0]+'-'+limit[1])
 return adjusted==='?'?'':adjusted
}
function reference(pages){
 let adv=advent(pages[2])
 if(month===12&&pages[3]&&year===2026&&/pondelok\s+22\.\s*12\./i.test(pages[3]))issues.push('Slovenský vánoční rozpis odpovídá jinému roku.')
 for(let k=0;k<2;k++){
 let mail=[...new Set(pages[k].match(/[\w.-]+@canis\.(?:cz|sk)/gi)||[])].filter(x=>!rows.some(r=>r[3]===x)&&!/^eshop@/.test(x))
 if(mail.length)issues.push('Ověřte další kontakty v seznamu CANIS • '+mail.slice(0,6).join(', '))
 }
 rows.forEach((r,i)=>{
 let t=pages[i<31?0:i<36?1:4],v=regular(t,i);if(v==='?')v=''
 if(i<31&&adv){auto[i][0]=adv[i];notes[i][0]='Adventní rozpis'}
 else if(special(i)){
 let h=i<36?holiday(pages[i<31?2:3],i,v):''
 auto[i][0]=h;notes[i][0]=h?'Sváteční rozpis':'Výjimka neověřena'+(v?' • běžně '+v:'')
 }else{auto[i][0]=v;notes[i][0]=v?'Rozpis CANIS':'Chybí rozpis'}
 })
}
// Runs in the isolated world of the dedicated inspection tab.
function inspect(kind,weekday){
 let body=document.body?.innerText||''
 if(document.querySelector('iframe[src*="recaptcha"][src*="bframe"],#captcha-form')||/verify you are human|potvrďte, že nejste robot|před pokračováním na google|before you continue to google|než budete pokračovat na google|ověřte, že nejste robot|unusual traffic|nastavení souhlasu s personalizací/i.test(body.slice(0,1200)))return {error:'Souhlas nebo ověření'}
 if(kind===4){
 let posts=[...document.querySelectorAll('[role=article]')].map(e=>e.innerText).filter(t=>/otevírací|otvárac|advent|vánoční|vianočn/i.test(t))
 return {text:posts.length?'Nalezeny možné příspěvky • '+posts.length+' • ověřte datum a pobočky':'Relevantní veřejný příspěvek se nepodařilo ověřit'}
 }
 if(kind===1){
 let root=document.querySelector('[role=main]')||document.body
 let head=root.querySelector('h1')?.innerText||''
 let addr=root.querySelector('[data-item-id=address]')?.innerText||''
 let tel=root.querySelector('[data-item-id^="phone"]')?.innerText||''
 let table=[...root.querySelectorAll('table')].find(t=>/pondělí|monday|poniedziałek|pondelok/i.test(t.innerText))
 if(!table){
 let toggle=[...root.querySelectorAll('[aria-expanded=false],button[aria-label]')].find(e=>/otevírací doba|opening hours|týdenní otevírací|show open hours|otváracie hodiny|godziny otwarcia/i.test(e.getAttribute('aria-label')||'')&&!/upravit|edit|navrhnout/i.test(e.getAttribute('aria-label')))
 if(toggle&&!toggle.dataset.ctlClicked){toggle.dataset.ctlClicked='1';toggle.click()}
 return {pending:true}
 }
 let line=[...table.querySelectorAll('tr')].find(r=>weekday.some(w=>r.innerText.toLowerCase().includes(w.toLowerCase())))
 ;(line||table).scrollIntoView({block:'center'})
 return {text:[head,addr,tel,table.innerText].join(' ').slice(0,4500)}
 }
 if(kind===0){
 let clone=document.body.cloneNode(true)
 clone.querySelectorAll('script,style,noscript,template,svg').forEach(n=>n.remove())
 let it=document.createTreeWalker(clone,NodeFilter.SHOW_TEXT),chunks=[]
 while(it.nextNode())chunks.push(it.currentNode.nodeValue)
 let t=chunks.join(' ').replace(/\s+/g,' ')
 return t.length>250?{text:t.slice(0,300000)}:{pending:true}
 }
 if(!/canis/i.test(body))return {pending:true}
 let target=[...document.querySelectorAll('tr,li,div,span,td,th')].find(e=>e.innerText&&e.innerText.length<100&&weekday.some(w=>e.innerText.trim().toLowerCase().startsWith(w.toLowerCase())))
 if(target)target.scrollIntoView({block:'center'})
 return {text:body.slice(0,20000)}
}
function sameUrl(actual,url,kind){
 try{let a=new URL(actual),b=new URL(url)
 return a.protocol==='https:'&&(kind===1?/^www\.google\.(com|cz|sk|pl)$/.test(a.hostname)&&a.pathname.startsWith('/maps/'):a.origin===b.origin&&a.pathname.replace(/\/$/,'')===b.pathname.replace(/\/$/,''))}catch{return false}
}
async function visit(url,kind){
 if(stopped)return {error:'Zastaveno'}
 try{
 await chrome.tabs.update(worker,{url})
 let start=Date.now(),first=0
 while(!stopped&&Date.now()-start<14000){
 await wait(550)
 let tab=await chrome.tabs.get(worker)
 if(tab.windowId!==windowId){stopped=true;break}
 if(tab.status!=='complete'||tab.pendingUrl)continue
 if(!sameUrl(tab.url,url,kind)){
  if(kind===1&&(!tab.url||/^https:\/\/(?:consent\.google\.(?:com|cz|sk|pl)\/|www\.google\.(?:com|cz|sk|pl)\/sorry\/)/.test(tab.url)))
   return {error:'Souhlas nebo ověření'}
  return {error:'Přesměrování mimo profil'}
 }
 if(!first){first=Date.now();continue}
 let [{result}]=await chrome.scripting.executeScript({target:{tabId:worker},func:inspect,args:[kind,languages.map(l=>l[d])]})
 if(result&&!result.pending)return result
 if(Date.now()-first>4800)break
 }
 return {error:stopped?'Zastaveno':'Hodiny se nenačetly'}
 }catch(e){try{await chrome.tabs.get(worker)}catch{stopped=true}return {error:'Stránka není dostupná'}}
}
async function capture(url,j){
 if(!allowShot||stopped)return ''
 try{
 await wait(700)
 const valid=async()=>{let [t]=await chrome.tabs.query({active:true,windowId});return t&&t.id===worker&&t.status==='complete'&&sameUrl(t.url,url,j)&&!t.pendingUrl?t.url:''}
 let before=await valid()
 if(!before)return ''
 let image=await chrome.tabs.captureVisibleTab(windowId,{format:'jpeg',quality:74})
 if(await valid()===before)return image
 }catch{}
 return ''
}
function status(s){$('msg').textContent=s;$('notice').textContent=issues.join(' • ')}
let selected=[],resolvePause=null
function finishPause(action){
 const done=resolvePause
 resolvePause=null
 $('pause').hidden=true
 if(done)done(action)
}
$('resume').onclick=()=>finishPause('retry')
$('skipSource').onclick=()=>finishPause('skip')
$('focusWorker').onclick=async()=>{
 try{await chrome.windows.update(windowId,{focused:true})}
 catch{stopped=true;finishPause('stop')}
}
function askForHelp(j){
 status('Pozastaveno • '+names[j])
 $('pauseText').textContent='Zkontrolujte pracovní okno. Pokud web žádá o souhlas nebo ověření, vyřešte ho tam podle své volby. Poté se vraťte sem a klikněte na Pokračovat. Stejný profil se načte znovu.'
 $('pause').hidden=false
 $('pause').scrollIntoView({block:'center'})
 return new Promise(resolve=>{resolvePause=resolve})
}
async function readProfile(url,j,blocked){
 while(!stopped){
  const r=await visit(url,j)
  if(stopped||r.error!=='Souhlas nebo ověření')return r
  const choice=await askForHelp(j)
  if(choice==='skip'){
   blocked.add(j)
   issues.push(names[j]+' • uživatel přeskočil zdroj.')
   return {error:'Přeskočeno uživatelem'}
  }
 }
 return {error:'Zastaveno'}
}
function summary(){
 const count=j=>selected.filter(i=>auto[i][j]).length
 const attempted=selected.length
 const paired=selected.filter(i=>auto[i][0]&&auto[i][1]).length
 const failed=!paired
 const partial=selected.some(i=>!auto[i][0]||!auto[i][1]||(i<31&&!auto[i][2]))
 $('msg').className=failed||stopped||partial?'warning':''
 const title=stopped?'Zastaveno':!attempted?'Kontrola neproběhla – prázdný výběr':
  failed?'Kontrola neproběhla – chybí porovnatelné údaje CANIS a Google':
  partial?'Kontrola je neúplná':'Kontrola dokončena'
 return title+' • vybráno '+attempted+' • '+names.map((l,j)=>l+' '+count(j)).join('  ·  ')+' • Snímky '+Object.keys(shots).length
}
async function run(){
 if(running||!$('date').value||!confirmLoss())return
 reset();running=true;stopped=false;allowShot=false;started=new Date().toLocaleString('cs-CZ',{timeZone:'Europe/Prague'})
 let controls=['go','date','csv','report','shot','scope','extra','sample']
 controls.forEach(k=>$(k).disabled=true);$('stop').disabled=false
 try{
 if(!live)return
 if($('shot').checked){
 try{allowShot=await chrome.permissions.request({origins:['<all_urls>']})}catch{}
 if(!allowShot)issues.push('Snímky nepovoleny, pokračuji bez nich.')
 }
 let win=await chrome.windows.create({url:'about:blank',type:'popup',width:1030,height:840,focused:false})
 windowId=win.id;worker=win.tabs?.[0]?.id??(await chrome.tabs.query({windowId}))[0].id
 let pages=[]
 for(let k=0;k<5;k++){
 status('CANIS • načítám zdroj '+(k+1)+' z 5')
 if((k===2||k===3)&&month!==12){pages.push('');continue}
 let result=await visit(urls[k],0)
 pages.push(result.text||'')
 if(result.error&&!stopped)issues.push(['Mapa CZ','Mapa SK','Vánoce CZ','Vianoce SK','CXS PL'][k]+' • '+result.error)
 }
 reference(pages);render()
 let queue=[]
 rows.forEach((r,i)=>{
 if($('scope').value&&$('scope').value!==country(i)&&!($('scope').value==='open'&&auto[i][0].includes(':')))return
 selected.push(i)
 queue.push([i,1])
 if(r[2])queue.push([i,2])
 if($('extra').checked&&catalog[i])queue.push([i,3])
 })
 if(!queue.length&&!stopped)issues.push('Výběru neodpovídá žádná pobočka. Ověřte rozpis CANIS.')
 let blocked=new Set()
 for(let n=0;n<queue.length&&!stopped;n++){
 let [i,j]=queue[n],url=links(i)[j]
 $('progress').value=5+90*(n+1)/queue.length
 status((n+1)+' / '+queue.length+' • '+names[j]+' • '+rows[i][0])
 if(blocked.has(j)){notes[i][j]='Přeskočeno uživatelem';continue}
 let r=await readProfile(url,j,blocked)
 if(stopped)break
 if(r.error){
 notes[i][j]=r.error

 }else{
 let [v,reason]=parseHours(r.text,i,j)
 auto[i][j]=v;notes[i][j]=reason
 let candidate=v||reason.match(/^Běžně (Zavřeno|\d\d:\d\d–\d\d:\d\d)/)?.[1]
 if(candidate&&auto[i][0]&&auto[i][0]!==candidate&&!v)notes[i][j]='Možný rozdíl • '+reason
 if(candidate&&auto[i][0]&&auto[i][0]!==candidate&&allowShot){
 let img=await capture(url,j)
 if(img)shots[i+'-'+j]={img,at:new Date().toLocaleString('cs-CZ',{timeZone:'Europe/Prague'}),v:v||candidate+' (pouze týdenní údaj)',ref:auto[i][0]}
 else notes[i][j]+=' • snímek nedostupný'
 }
 }
 if(n%3===0)render()
 await wait(550)
 }
 if(!stopped&&queue.length&&$('extra').checked){
 status('Hledám veřejné příspěvky CANIS na Facebooku…')
 let r=await visit(fb,4);facebook=r.text||r.error;issues.push('Facebook • '+facebook)
 }
 if(!stopped)$('progress').value=100
 }catch(e){stopped=true;issues.push('Průchod se přerušil • '+e.message)}
 finally{
 if(worker!=null)try{let t=await chrome.tabs.get(worker);if(t.windowId===windowId&&(!t.url||/^https:\/\/consent\.google\.(com|cz|sk|pl)\//.test(t.url)||t.url==='about:blank'||[...urls,fb,...rows.flatMap((r,i)=>links(i).slice(1))].some(u=>u&&sameUrl(t.url,u,u.includes('google.')?1:0))))await chrome.tabs.remove(worker)}catch{}
 worker=null
 if(allowShot)try{await chrome.permissions.remove({origins:['<all_urls>']})}catch{issues.push('Ověřte odebrání oprávnění ke snímkům.')}
 finishPause('stop')
 if(!stopped){
  $('country').value=['CZ','SK','PL'].includes($('scope').value)?$('scope').value:''
  $('q').value=''
  opened=$('scope').value==='open'
  filter=selected.some(i=>state(i)===1)?1:selected.some(i=>state(i)===2)?2:0
 }
 running=false;controls.forEach(k=>$(k).disabled=false);$('stop').disabled=true
 if(live)status(summary()+' • možný rozdíl bez potvrzení data u '+notes.filter(n=>n.some(x=>x.startsWith('Možný rozdíl'))).length+' poboček.');render()
 }
}
function vals(i){return auto[i].map((x,j)=>norm(manual[i+'-'+j]||x))}
function state(i){let a=vals(i);return a[0]&&a[0]!=='?'&&a.some(v=>v&&v!=='?'&&v!==a[0])?1:a.includes('?')||!a[0]||!a[1]||(i<31&&!a[2])?2:3}
function stats(){
 let counts=[0,0,0,0]
 rows.forEach((r,i)=>{if(matches(i)){counts[0]++;counts[state(i)]++}})
 $('stats').innerHTML=labels.map((l,j)=>'<button data-idx="'+j+'" class="'+(filter===j?'active':'')+'">'+l+' · '+counts[j]+'</button>').join('')
}
function matches(i){let v=vals(i)[0];return (!$('country').value||country(i)===$('country').value)&&fold(rows[i][0]).includes(fold($('q').value))&&(!opened||v.includes(':'))}
function paint(el,i){
 let a=vals(i),s=state(i);el.className=['','bad','','ok'][s]
 el.querySelector('strong').textContent=a.includes('?')?'Opravte formát':s===2&&notes[i].some(x=>x.startsWith('Možný rozdíl'))?'Neúplné • možný rozdíl':labels[s]
 el.querySelectorAll('input').forEach(x=>{let j=+x.dataset.j;x.classList.toggle('err',a[j]==='?'||!!(j&&a[j]&&a[0]&&a[j]!==a[0]));x.nextElementSibling.textContent=x.value?'Ručně • '+(auto[i][j]||'bez podkladu'):notes[i][j]})
}
function render(){
 stats();$('list').innerHTML='';$('open').textContent=opened?'Zobrazit i ostatní':'Jen otevřené'
 rows.forEach(([addr],i)=>{
 if(!matches(i)||filter&&filter!==state(i))return
 let el=document.createElement('article'),u=links(i)
 el.innerHTML='<div><small>'+country(i)+'</small><b>'+esc(addr.split(',')[1])+'</b><small>'+esc(addr.split(',')[0])+'</small><strong></strong></div>'+u.map((url,j)=>url?'<label><a target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">'+names[j]+' ↗</a><input aria-label="'+names[j]+'" '+(running?'disabled':'')+' data-j="'+j+'" placeholder="'+(auto[i][j]||'—')+'" value="'+esc(manual[i+'-'+j]||'')+'"><small></small></label>':'<small>Firmy.cz jen v ČR</small>').join('')
 if(Object.keys(shots).some(k=>k.startsWith(i+'-')))el.querySelector('div').insertAdjacentHTML('beforeend','<small>Snímek v protokolu</small>');el.oninput=e=>{manual[i+'-'+e.target.dataset.j]=e.target.value.trim();paint(el,i);stats()}
 $('list').append(el);paint(el,i)
 })
 if(!$('list').children.length)$('list').textContent='Výběru neodpovídá žádná prodejna.'
}
$('csv').onclick=()=>{
 let data=[['Režim','Spuštění','Datum','Den','Země','Adresa','Stav',...names,...names.map(x=>'Původ '+x),...names.map(x=>'Odkaz '+x)],...rows.map(([addr],i)=>[demo?'UKÁZKA':'Kontrola',started,date,cz[d],country(i),addr,labels[state(i)],...vals(i),...auto[i].map((v,j)=>manual[i+'-'+j]?'Ručně':notes[i][j]),...links(i)])]
 let a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+data.map(r=>r.map(x=>'"'+x.replaceAll('"','""')+'"').join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}));a.download=(demo?'UKAZKA_':'')+'CANIS_'+date+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
$('mode').textContent=live?'Kontrola otevře samostatné okno. Nechte ho otevřené a během kontroly ho nepoužívejte. Při žádosti o souhlas na profilu se kontrola pozastaví. Po návratu z pracovního okna zvolte Pokračovat nebo Přeskočit zdroj. Po kontrole exportujte protokol.':'Tato verze pracuje pouze s uloženými podklady CANIS CZ a SK. Ostatní zdroje otevírejte ručně přes odkazy.'
$('links').innerHTML=urls.map((u,i)=>'<a target="_blank" href="'+u+'">'+['Prodejny CZ','Prodejny SK','Vánoce CZ','Vianoce SK','Polsko'][i]+'</a>').join(' · ')
$('date').onchange=()=>{if(!$('date').value||!confirmLoss())$('date').value=date;else reset()};$('go').onclick=run;$('q').oninput=render;$('country').onchange=render;$('open').onclick=()=>{opened=!opened;render()};$('stats').onclick=e=>{if(e.target.dataset.idx){filter=+e.target.dataset.idx;render()}}
function confirmLoss(){return !(started||Object.keys(manual).length)||confirm('Nová kontrola vymaže předchozí výsledky a snímky z paměti. Pokračovat?')}
function example(){
 $('date').value='2026-12-13';reset();demo=true;started='Ukázková data'
 reference([...saved,'',''])
 for(let i=0;i<31;i++){
 if(i===12||i===17)continue
 auto[i][1]=i===26?'08:00–14:30':auto[i][0]
 auto[i][2]=auto[i][0];notes[i][1]=notes[i][2]='Modelový údaj'
 notes[i][0]='Podklad 13. 12. 2026'
 }
 $('progress').value=100;status('UKÁZKA • modelová data mapových profilů, bez živého ověření. Zkuste filtr Rozdíl nebo export.');render()
}
function report(){
 const stamp=$('day').textContent
 let title=(demo?'UKÁZKA • ':'')+'CANIS / '+stamp
 let body='<!DOCTYPE html><html lang="cs"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(title)+'</title><style>body{font:15px/1.5 system-ui;color:#183345;max-width:1180px;margin:3% auto;padding:16px}table{width:100%;border-collapse:collapse;font-size:14px}td,th{padding:9px;text-align:left;border-bottom:1px solid #dfe6e9;vertical-align:top}th{background:#193a52;color:white}small{display:block;color:#546879}a{color:#00695e}.s1{background:#ffede9}.s2{background:#fffaf0}img{max-width:100%;max-height:70vh}figure,tr{break-inside:avoid}figure{margin:24px 0}div{overflow:auto}@media print{@page{size:A4 landscape;margin:10mm}body{margin:0;padding:0}table{font-size:10px}div{overflow:visible}td{padding:5px}}</style><h1>'+esc(title)+'</h1>'
 body+='<p>Spuštění • '+esc(started||'Ruční záznam')+' &nbsp; | &nbsp; Export • '+esc(new Date().toLocaleString('cs-CZ',{timeZone:'Europe/Prague'}))+' (Praha)</p>'
 body+='<h2>'+[1,2,3].map(n=>labels[n]+' '+rows.filter((r,i)=>state(i)===n).length).join(' &nbsp; · &nbsp; ')+'</h2>'
 body+='<p>'+esc($('msg').textContent)+'</p><p>'+esc(issues.join(' • '))+'</p><p>Shoda vyžaduje CANIS a Google, v ČR také Mapy.cz / Firmy.cz (data z Firmy.cz). Katalog je doplňkový. Pomlčka znamená chybějící údaj. Týdenní rozpis nepotvrzuje mimořádnou dobu. <a href="'+fb+'">Facebook CANIS</a> • '+esc(facebook)+'</p>'
 body+='<div><table><thead><tr><th>Provozovna</th><th>Stav</th>'+names.map(n=>'<th>'+n+'</th>').join('')+'</tr></thead><tbody>'
 for(let i of rows.map((r,i)=>i).sort((a,b)=>state(a)-state(b))){
 let u=links(i)
 body+='<tr class="s'+state(i)+'"><td>'+country(i)+' • '+esc(rows[i][0])+'</td><td>'+labels[state(i)]+'</td>'+vals(i).map((v,j)=>{
 let key=i+'-'+j,desc=manual[key]?'Ruční zadání • původně '+(auto[i][j]||'—'):notes[i][j]
 return '<td>'+(u[j]?'<a href="'+esc(u[j])+'">'+esc(v||'Ověřit')+'</a>':'—')+'<small>'+esc(desc)+'</small>'+(shots[key]?'<a href="#img'+key+'">Snímek</a>':'')+'</td>'
 }).join('')+'</tr>'
 }
 body+='</tbody></table></div>'
 for(let [key,s] of Object.entries(shots)){
 let [i,j]=key.split('-')
 body+='<figure id="img'+key+'"><h3>'+esc(rows[i][0])+'</h3><p>'+esc(names[j]+' • '+s.at+' • nalezeno '+s.v+' • CANIS '+s.ref)+'</p><img alt="Snímek zdroje" src="'+s.img+'"></figure>'
 }
 let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([body+'</html>'],{type:'text/html;charset=utf-8'}));a.download=(demo?'UKAZKA_':'')+'CANIS_protokol_'+date+'.html';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
$('report').onclick=report
$('stop').onclick=()=>{stopped=true;finishPause('stop');status('Dokončuji aktuální krok…')}
$('sample').onclick=()=>{if(confirmLoss())example()}
if(!live){
 $('settings').style.display='none';$('privacy').hidden=true;$('stop').hidden=true;$('go').textContent='Načíst uložené rozpisy'
 $('go').onclick=()=>{if(!$('date').value||!confirmLoss())return;reset();demo=true;started='Offline';reference([...saved,'','']);status('OFFLINE • pouze uložené podklady ze 13. 12. 2026, bez ověření webů.');render()}
 example()
}else reset()
