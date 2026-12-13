const assert=require('node:assert/strict'),location={protocol:'chrome-extension:'},els={},document={getElementById:k=>els[k]??={value:'',children:[],style:{},append(a){this.children.push(a)}},createElement:()=>({querySelector:()=>({insertAdjacentHTML(){}}),querySelectorAll:()=>[],click(){}})},confirm=()=>true
let resultBlob,now=0,current='',removed=false
URL.createObjectURL=b=>{resultBlob=b;return 'blob:demo'}
Date.now=()=>now
const setTimeout=(f,ms)=>{now+=ms;f()}
const chrome={permissions:{request:async()=>true,remove:async()=>{removed=true}},windows:{create:async()=>({id:1,tabs:[{id:2}]})},tabs:{
 update:async(id,o)=>{current=o.url},get:async()=>({windowId:1,id:2,url:current,status:'complete'}),query:async()=>[await chrome.tabs.get()],captureVisibleTab:async()=>'data:image/jpeg;base64,abc',remove:async()=>{}
},scripting:{executeScript:async()=>{let idx=urls.indexOf(current);let i=rows.findIndex((r,k)=>links(k).includes(current));return [{result:{text:idx>=0?saved[idx]||'':i>=0?'CANIS SAFETY '+phones[i]+' Neděle 13. 12. '+(i===26&&links(i)[1]===current?'8:00–14:30':'Zavřeno'):'FB'}}]}}}
