import assert from 'node:assert/strict'
import fs from 'node:fs'
function load(name){
 const source=fs.readFileSync(new URL('./tool.js',import.meta.url),'utf8')
 return Function(source+';return tool')()
}
async function sample(name){
 const t=load(name)
 return t.run(t.sample,[],[])
}
const photo=await sample('photo-privacy-inspector')
assert.equal(photo.gpsDirectory,true)
assert.equal(photo.camera,'CAM')
console.log('photo-privacy-inspector tests passed')
