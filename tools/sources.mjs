import {readFileSync,mkdirSync} from 'node:fs'
mkdirSync('build',{recursive:true})
const read=path=>readFileSync(path,'utf8').replaceAll('\r','')
export const sources = {
  guide:read('cobol/guide.cob'),
  step:read('cobol/step.cob'),
  copy:read('cobol/flight.cpy')
}
