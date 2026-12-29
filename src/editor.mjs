// Use text nodes so pasted programs are always displayed literally.
function highlight(){
  const code=$('program').value
  const pattern=/\*>[^\n]*|\b(?:identification|data|procedure|division|program-id|local-storage|section|linkage|copy|using|compute|function|move|to|goback|end-if|if|else|then)\b|\b(?:comp-2|abs|sqrt|max|min|atan|cos|sin)\b|\b\d+(?:\.\d+)?\b/gi
  let last=0
  const out=document.createDocumentFragment()
  for(const m of code.matchAll(pattern)){
    out.append(code.slice(last,m.index))
    const token=document.createElement('span')
    token.textContent=m[0]
    token.style.color=m[0].startsWith('*>')?'#89989f':/^\d/.test(m[0])?'#ffad71':/^(comp-2|abs|sqrt|max|min|atan|cos|sin)$/i.test(m[0])?'#77e2c2':'#80bfff'
    out.append(token)
    last=m.index+m[0].length
  }
  out.append(code.slice(last)+'\n')
  $('highlight').replaceChildren(out)
  syncEditor()
}
function syncEditor(){
  const top=$('program').scrollTop
  $('numbers').scrollTop=top
  $('highlight').style.width=$('program').clientWidth+'px'
  $('highlight').style.height=$('program').clientHeight+'px'
  $('highlight').scrollTop=top
  $('highlight').scrollLeft=$('program').scrollLeft
}
