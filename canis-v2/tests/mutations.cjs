// Each change is made in memory only. Only an assertion failure counts as detection.
const {read,test}=require('./run.cjs')
const source=read('CANIS2/app.js')
const mutations=[
 ['Google comparison','a.some(v=>v&&','a.some((v,j)=>j!==1&&v&&'],
 ['holiday fallback','if(special(i)||delta','if(false||delta'],
 ['profile identity',"return unknown('Nepotvrzená pobočka')","void 0"],
 ['incomplete advent list','count===9','count>=1'],
 ['untrusted host','/^www\\.google\\.(com|cz|sk|pl)$/.test(a.hostname)','true'],
 ['wrong screenshot tab','t.id===worker','true'],
 ['permission cleanup',"if(allowShot)try{await chrome.permissions.remove","if(false)try{await chrome.permissions.remove"],
 ['25:00','+c>24','+c>25'],
 ['old Slovak schedule','if(month===12&&pages[3]','if(false&&pages[3]'],
 ['CSV separator',".join(';')",".join(',')"],
 ['Stop',"$('stop').onclick=()=>{stopped=true;","$('stop').onclick=()=>{stopped=false;"],
 ['Firmy.cz normal week','delta>6||','delta>6||j===2||'],
 ['Zastavit během pauzy',"$('stop').onclick=()=>{stopped=true;finishPause('stop');","$('stop').onclick=()=>{stopped=true;"]
]
async function main(){
 let passed=0
 await test()
 for(const [index,[name,from,to]] of mutations.entries()){
  if(source.split(from).length!==2)throw Error('Missing or ambiguous target • '+name)
  let changed=source.replace(from,()=>to)
  try{await test(changed)}
  catch(e){
   if(e.code!=='ERR_ASSERTION')throw e
   const pause=name==='Zastavit během pauzy'
   if(pause&&e.message!=='pauza po Zastavit neukončena')throw e
   passed++;console.log((pause?'N8':'B'+(index+1))+' detected • '+name);continue
  }
  console.error('Missed • '+name)
 }
 console.log(passed+'/'+mutations.length)
 if(passed!==mutations.length)process.exitCode=1
}
const watchdog=setTimeout(()=>process.exit(1),45000)
main().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>clearTimeout(watchdog))
