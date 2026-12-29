import './build.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
const read=file=>readFileSync('site/'+file,'utf8')
const uri=(file,type)=>'data:'+type+';base64,'+readFileSync('site/'+file).toString('base64')
const css=read('style.css').replace(/url\(([^)]+.woff2)\)/g,(_,f)=>'url('+uri(f,'font/woff2')+')')
const js=read('perilune.js').replace("'sea.png'",()=>"'"+uri('sea.png','image/png')+"'")
  .replace("'eagle.png'",()=>"'"+uri('eagle.png','image/png')+"'")
const licenses=['orbitron','ibm-plex-mono','space-grotesk'].map(f=>read(f+'-LICENSE.txt')).join('\n')
const html=read('index.html').replace('href="orbit.svg"',()=> 'href="'+uri('orbit.svg','image/svg+xml')+'"')
  .replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+css+'</style>')
  .replace('<script defer src="perilune.js"></script>','')
  .replace('</body>',()=>'<script>'+js+'</script>\n<!--\n'+licenses+'\n-->\n</body>')
writeFileSync('build/Perilune.html',html)
