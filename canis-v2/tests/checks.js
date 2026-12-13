return (async()=>{
 const setDay=value=>{$('date').value=value;reset()}
 const atMidnight=nextSunday(new Date('2026-12-12T23:30Z'))
 assert.equal(atMidnight,'2026-12-13')
 assert.equal(nextSunday(new Date('2026-12-12T22:30Z')),atMidnight)
 assert.equal(nextSunday(new Date('2026-12-13T23:30Z')),'2026-12-20')
 prague=()=> '2026-12-13'
 example()
 assert.equal($('day').textContent,'Neděle 13. 12. 2026')
 const openList=()=>auto.flatMap((a,i)=>a[0].includes(':')?[i]:[])
 assert.deepEqual(openList(),[1,3,4,17,20,22,25,26,29])
 assert.equal(advent(saved[2].replaceAll('Pardubice: 8:00 - 14:00','')),null)
 assert.equal(state(26),1)
 assert.equal(state(17),2)
 assert.equal(state(20),3)
 manual['26-1']='8-14'
 assert.equal(state(26),3)
 delete manual['26-1']
 assert.equal(state(26),1)
 assert.equal(sameUrl('https://consent.google.com/',links(26)[1],1),false)
 assert.equal(sameUrl('https://example.org/maps/test',links(26)[1],1),false)
 const check=(s,j=1)=>parseHours('CANIS SAFETY Poděbradská 260/59 '+s,26,j)[0]
 for(const line of ['Ne 13. 12. 8:00–14:00 Po 14. 12. 7:00–18:00','ne 13.12. 8:00 – 14:00']){
  assert.deepEqual(parseHours('CANIS SAFETY 602 385 267 '+line,26,2),['08:00–14:00','Datum na profilu'])
 }
 assert.equal(check('Ne 8:00–14:00',2),'')
 assert.equal(check('Ne 13.12.2025 8:00–14:00',2),'')
 assert.equal(check('Ne13.12. 8:00–14:00',2),'')
 assert.equal(check('Po Dnes 8:00–14:00',2),'')
 assert.equal(check('Ne Dnes 8:00–14:00',2),'08:00–14:00')
 assert.equal(check('Neděle 13. 12. 8:00–14:30'),'08:00–14:30')
 assert.equal(check('Neděle 13. 12. 2026 8:00–14:30'),'08:00–14:30')
 assert.equal(check('Neděle 13. 12. 2025 8:00–14:30'),'')
 assert.equal(check('Neděle 8:00–14:30'),'')
 assert.equal(check('Neděle 8:00–14:30',2),'')
 assert.equal(check('Dnes 8:00–14:30',2),'08:00–14:30')
 assert.equal(check('Pátek Dnes 8:00–14:30',2),'')
 assert.equal(parseHours('CANIS SAFETY Kudeříkové 1874 Neděle 13. 12. 8:00–14:30',26,1)[0],'')
 assert.equal(check('Neděle 20. 12. 8:00–14:30'),'')
 assert.equal(check('Neděle 13. 12. 8:00–12:00 13:00–14:30'),'')
 assert.equal(parseHours('',26,1)[0],'')
 assert.equal(norm('8-12,13-17'),'?')
 assert.equal(norm('25:00–26:00'),'?')
 assert.equal(norm('8-25:00'),'?')
 assert.equal(norm('Z'),closed)
 assert.equal(norm('8:30-16'),'08:30–16:00')
 assert.equal(parseHours('CANIS '+phones[36]+' Niedziela 9:00–13:00',36,1)[0],'')
 reference([...saved,'Pondelok 22. 12. Otvorené',''])
 assert.ok(issues.some(t=>t.includes('Slovenský')))
 assert.equal(auto[31][0],'')
 assert.equal(rows.slice(0,31).filter(r=>r[2]).length,31)
 assert.match(rows[12][2],/12932621-canis/)
 assert.match(rows[17][2],/14053637-canis/)
 for(let n=20;n<=31;n++){
  setDay('2026-12-'+n)
  reference([...saved,'',''])
  if(n===20){assert.deepEqual(openList(),[1,3,4,17,20,22,25,26,29]);continue}
  for(let i=0;i<31;i++){
   const regularValue=regular(saved[0],i)
   const expected=n<=22?regularValue:[23,28,29,30].includes(n)?regularValue.slice(0,6)+'16:00':closed
   assert.equal(auto[i][0],expected,'CZ '+i+' on '+date)
   assert.ok(auto[i][0])
  }
  assert.equal(auto[26][0],n<=22?'07:00–18:00':[23,28,29,30].includes(n)?'07:00–16:00':closed)
 }
 setDay('2026-12-23')
 reference([...saved,'',''])
 assert.equal(auto[26][0],'07:00–16:00')
 ;[auto[26][2],notes[26][2]]=parseHours('CANIS SAFETY 602 385 267 St 23. 12. 7:00–18:00',26,2)
 assert.equal(auto[26][2],'07:00–18:00')
 assert.equal(notes[26][2],'Datum na profilu')
 assert.equal(labels[state(26)],'Rozdíl')
 assert.equal(check('St Dnes 7:00–18:00',2),'')
 setDay('2026-12-24')
 prague=()=> '2026-12-23'
 assert.equal(check('Čt 7:00–18:00',2),'')
 prague=()=> '2026-12-13'
 for(const [k,abbr] of ['Po','Út','St','Čt','Pá','So'].entries()){
  setDay('2026-12-'+(14+k))
  assert.equal(check(abbr+' 7:00–18:00',2),'07:00–18:00')
 }
 setDay('2026-12-23')
 assert.equal(holiday(saved[2].replaceAll('2027','2026'),26,'07:00–18:00'),'')
 assert.equal(holiday(saved[2].replaceAll('16:00','25:00'),26,'07:00–18:00'),'')
 setDay('2026-12-14')
 assert.equal(check('Pondělí 07:00–18:00'),'07:00–18:00')
 assert.equal(check('Pondělí 07:00–18:00',2),'07:00–18:00')
 assert.equal(check('Dnes 07:00–18:00',2),'')
 setDay('2027-01-17');prague=()=>date
 reference([...saved,'',''])
 assert.equal(auto[26][0],closed)
 assert.equal(check('Neděle Zavřeno'),closed)
 setDay('2026-12-13')
 const begin=(scope,options={})=>{
  mock={visits:[],captured:0,...options}
  $('scope').value=scope;$('extra').checked=true;$('shot').checked=true
  return run()
 }
 const maps=()=>mock.visits.filter(u=>u.includes('/maps/'))
 await begin('SK')
 assert.deepEqual(maps(),[31,32,33,34,35].map(i=>links(i)[1]))
 assert.match($('msg').textContent,/neproběhla/)
 await begin('CZ',{offline:true})
 assert.match($('msg').textContent,/neproběhla/)
 assert.equal($('go').disabled,false)
 assert.ok(auto.every((a,i)=>state(i)===2))
 const pending=begin('CZ',{consent:true})
 await new Promise(resolve=>setImmediate(resolve))
 assert.ok(resolvePause)
 assert.equal($('pause').hidden,false)
 $('resume').onclick()
 await pending
 assert.equal(maps().length,32)
 assert.equal(maps()[0],maps()[1])
 assert.equal(auto.filter(a=>a[1]).length,31)
 assert.equal(filter,1)
 const skip=begin('CZ',{consent:true})
 await new Promise(resolve=>setImmediate(resolve))
 $('skipSource').onclick()
 await skip
 assert.equal(maps().length,1)
 assert.equal(auto.filter(a=>a[2]).length,31)
 const interrupted=begin('CZ',{consent:true})
 await new Promise(resolve=>setImmediate(resolve))
 $('stop').onclick()
 // mock.js advances a simulated clock. Use a real deadline for the pending promise.
 const timers=require('node:timers')
 let deadline
 try{
  await Promise.race([interrupted,new Promise((_,reject)=>{
   deadline=timers.setTimeout(()=>reject(new assert.AssertionError({
    message:'pauza po Zastavit neukončena'
   })),1000)
  })])
 }finally{timers.clearTimeout(deadline)}
 assert.ok(stopped&&mock.closed&&mock.removed)
 await begin('CZ',{wrongTab:true})
 assert.equal(mock.captured,0)
 assert.match(notes[26][1],/nedostupný/)
 assert.ok(mock.removed)
 await begin('CZ',{deny:true})
 assert.equal(mock.captured,0)
 assert.ok(issues.some(t=>t.includes('nepovoleny')))
 await begin('CZ',{interrupt:true})
 assert.ok(stopped&&mock.removed&&mock.closed)
 assert.equal(maps().length,1)
 await begin('')
 assert.ok(mock.removed&&mock.closed)
 assert.deepEqual([0,1,2,3].map(j=>auto.filter(a=>a[j]).length),[31,37,31,29])
 assert.ok(shots['26-1'])
 report()
 const html=await resultBlob.text()
 assert.ok(html.includes('data:image/jpeg'))
 assert.ok(!html.includes('<script'))
 assert.ok(html.includes('Mapy.cz / Firmy.cz'))
 assert.equal(html.split('<tr class=').length,38)
 $('csv').onclick()
 const bytes=Buffer.from(await resultBlob.arrayBuffer())
 assert.deepEqual([...bytes.slice(0,3)],[239,187,191])
 const csv=bytes.toString().split('\r\n')
 assert.equal(csv.length,38)
 assert.ok(csv.every(line=>line.split('";"').length===19))
 assert.match(csv[27],/Rozdíl.*08:00–14:00.*08:00–14:30/)
 manual['26-1']='8-14'
 await begin('SK')
 assert.equal(Object.keys(shots).length,0)
 assert.deepEqual(manual,{})
 console.log('PASS • S1–S15, P1–P9, 31 českých profilů, 20.–31. 12. 2026')
})()
