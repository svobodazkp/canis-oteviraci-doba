const fs = require('node:fs')
const path = require('node:path')
const read=file=>fs.readFileSync(path.resolve(__dirname,'..',file),'utf8')
function test(app=read('CANIS2/app.js')){
 const code=[read('tests/mock.js'),read('CANIS2/data.js'),app,read('tests/checks.js')].join('\n')
 return new Function('require',code)(require)
}
if(require.main===module){
 const watchdog=setTimeout(()=>{console.error('Timeout');process.exit(1)},15000)
 test().catch(error=>{console.error(error);process.exitCode=1}).finally(()=>clearTimeout(watchdog))
}
module.exports={read,test}
