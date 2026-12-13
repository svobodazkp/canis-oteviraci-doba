const fs = require('node:fs')
const path = require('node:path')
const files = ['tests/mock.js','CANIS2/data.js','CANIS2/app.js','tests/checks.js']
const code = files.map(file => fs.readFileSync(path.resolve(__dirname,'..',file),'utf8')).join('\n')
new Function('require',code)(require)
