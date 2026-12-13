const assert=require('node:assert/strict')
const location={protocol:'chrome-extension:'},els={},confirm=()=>true
const document={
 getElementById:k=>els[k]??={value:'',children:[],style:{},append(a){this.children.push(a)},scrollIntoView(){}},
 createElement:()=>({querySelector:()=>({insertAdjacentHTML(){}}),querySelectorAll:()=>[],click(){}})
}
let resultBlob,now=0,current='',mock={}
URL.createObjectURL=b=>{resultBlob=b;return 'blob:demo'}
Date.now=()=>now
const setTimeout=(f,ms)=>{now+=ms;f()}
const chrome={
 permissions:{
  request:async()=>!mock.deny,
  remove:async()=>{mock.removed=true;return true}
 },
 windows:{create:async()=>({id:1,tabs:[{id:2}]}),update:async()=>{}},
 tabs:{
  update:async(id,o)=>{
   current=o.url
   mock.visits.push(current)
   if(current.includes('/maps/')&&mock.interrupt)$('stop').onclick()
   if(current.includes('/maps/')&&mock.consent){
    mock.consent=false
    current='https://consent.google.com/'
   }
  },
  get:async()=>({windowId:1,id:2,url:current,status:'complete'}),
  query:async()=>[{...await chrome.tabs.get(),id:mock.wrongTab?7:2}],
  captureVisibleTab:async()=>{mock.captured++;return 'data:image/jpeg;base64,abc'},
  remove:async()=>{mock.closed=true}
 },
 scripting:{executeScript:async()=>{
  if(mock.offline)throw Error('offline')
  let idx=urls.indexOf(current)
  if(idx>=0)return [{result:{text:saved[idx]||''}}]
  const i=rows.findIndex((r,k)=>links(k).includes(current))
  if(i<0)return [{result:{text:'FB'}}]
  let time=i===26&&links(i)[1]===current?'8:00–14:30':auto[i][0]||'Zavřeno'
  return [{result:{text:'CANIS SAFETY '+phones[i]+' Neděle 13. 12. '+time}}]
 }}
}
