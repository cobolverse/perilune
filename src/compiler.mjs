// Single pass, free-format COBOL subset -> WebAssembly binary.
// Numeric data items are mutable f64 globals. No eval, imports of user
// functions, branches backwards, dynamic addresses or indirect calls.
const utf8 = new TextEncoder()
function size(n) {
  const out = []
  do { const b = n & 127; n >>>= 7; out.push(b | (n ? 128 : 0)) } while (n)
  return out
}
const block = bytes => [...size(bytes.length), ...bytes]
const section = (n, bytes) => [n, ...block(bytes)]
const name = s => block([...utf8.encode(s)])
const number = v => {
  const bytes = new Uint8Array(8)
  new DataView(bytes.buffer).setFloat64(0, v, true)
  return [0x44, ...bytes]
}
const operators = {
  '+':[1,0xa0], '-':[1,0xa1], '*':[2,0xa2], '/':[2,0xa3]
}
const comparisons = {'=':0x61,'<>':0x62,'<':0x63,'>':0x64,'<=':0x65,'>=':0x66}
const builtin = {ABS:0x99, SQRT:0x9f, MIN:0xa4, MAX:0xa5}
const trig = ['SIN','COS','ATAN']
function tokenize(text) {
  if (text.length > 16000) throw Error('Source exceeds 16,000 characters')
  const list = []
  const lines = text.toUpperCase().split(/\r?\n/)
  for (const [i, line] of lines.entries()) {
    for (const m of line.split('*>')[0].matchAll(/[A-Z][A-Z0-9]*(?:-[A-Z0-9]+)*|\d+(?:\.\d+)?|<=|>=|<>|\S/g)) {
      list.push({word:m[0], line:i+1})
    }
  }
  return list.concat({word:'',line:lines.length})
}

export function compile(text, record, outputs) {
  const tokens = tokenize(text), fields = [], code = [], assigned = new Set()
  let cursor = 0
  const peek = () => tokens[cursor].word
  const fail = msg => { throw Error('Line '+tokens[cursor].line+' · '+msg) }
  const take = word => peek() === word && (++cursor > 0)
  const need = word => { if (!take(word)) fail('Expected '+word+', found '+(peek() || 'end of file')) }
  const identifier = () => {
    if (!/^[A-Z]/.test(peek())) fail('Expected a name')
    return tokens[cursor++].word
  }
  function declare(id) {
    if (fields.includes(id)) fail('Duplicate field '+id)
    fields.push(id)
  }
  const field = () => {
    const i = fields.indexOf(peek())
    if (i < 0) fail('Unknown field '+(peek() || 'at end of file'))
    ++cursor
    return size(i)
  }
  const phrase = s => s.split(' ').forEach(need)
  phrase('IDENTIFICATION DIVISION . PROGRAM-ID .')
  const program = identifier()
  phrase('. DATA DIVISION .')
  if (take('LOCAL-STORAGE')) {
    phrase('SECTION .')
    while (take('01')) {
      declare(identifier())
      phrase('COMP-2 .')
    }
  }
  const locals = fields.length
  phrase('LINKAGE SECTION . COPY FLIGHT . PROCEDURE DIVISION USING FLIGHT-DATA .')
  for (const id of record) declare(id)
  for (let i=0; i<locals; i++) code.push(...number(0),0x24,...size(i))
  function expression(minimum = 0, depth = 0) {
    if (depth > 48) fail('Expression too deep')
    if (take('-')) {
      expression(3,depth+1)
      code.push(0x9a)
    } else if (take('(')) {
      expression(0,depth+1)
      need(')')
    } else if (take('FUNCTION')) {
      const id = identifier(), index = trig.indexOf(id)
      need('(')
      expression(0,depth+1)
      if (id === 'MAX' || id === 'MIN') {
        need(',')
        expression(0,depth+1)
      }
      need(')')
      if (index >= 0) code.push(0x10,index)
      else if (Object.hasOwn(builtin,id)) code.push(builtin[id])
      else fail('Unsupported function '+id)
    } else if (/^\d/.test(peek())) {
      if (!Number.isFinite(+peek())) fail('Literal out of range')
      code.push(...number(+tokens[cursor++].word))
    } else {
      code.push(0x23,...field())
    }
    while (Object.hasOwn(operators,peek()) && operators[peek()][0]>=minimum) {
      const [precedence,op] = operators[peek()]
      cursor++
      expression(precedence+1,depth+1)
      code.push(op)
    }
  }
  function target() {
    const id = peek()
    if (outputs && record.includes(id) && !outputs.includes(id)) fail(id+' is a read-only sensor')
    assigned.add(id)
    return field()
  }
  function statements(depth) {
    if (depth > 24) fail('Too many nested IFs')
    while (true) {
      if (take('COMPUTE')) {
        const dest = target()
        need('=')
        expression()
        code.push(0x24,...dest)
      } else if (take('MOVE')) {
        expression()
        need('TO')
        code.push(0x24,...target())
      } else if (take('IF')) {
        expression()
        const op = comparisons[peek()]
        if (!op) fail('Expected comparison')
        ++cursor
        expression()
        code.push(op,0x04,0x40)
        take('THEN')
        statements(depth+1)
        if (take('ELSE')) {
          code.push(0x05)
          statements(depth+1)
        }
        need('END-IF')
        code.push(0x0b)
      } else break
      if (!depth) take('.')
    }
  }
  statements(0)
  phrase('GOBACK .')
  if (peek()) fail('Unexpected '+peek())
  for (const id of outputs || []) if (!assigned.has(id)) fail('Missing command '+id)
  const body = [0,...code,0x0b]
  const wasm = new Uint8Array([0,97,115,109,1,0,0,0,
    ...section(1,[2,0x60,1,0x7c,1,0x7c,0x60,0,0]),
    ...section(2,[3,...trig.flatMap(s=>[...name('math'),...name(s),0,0])]),
    ...section(3,[1,1]),
    ...section(6,[...size(fields.length),...fields.flatMap(()=>[0x7c,1,...number(0),0x0b])]),
    ...section(7,[...size(fields.length+1),...name('run'),0,3,
      ...fields.flatMap((s,i)=>[...name(s),3,...size(i)])]),
    ...section(10,[1,...block(body)])
  ])
  const module = new WebAssembly.Module(wasm)
  function create() {
    return new WebAssembly.Instance(module,{math:{SIN:Math.sin,COS:Math.cos,ATAN:Math.atan}}).exports
  }
  return {program,wasm,create,fields}
}
