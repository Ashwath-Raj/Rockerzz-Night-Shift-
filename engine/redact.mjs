const sensitive = /(?:token|secret|password|passphrase|api[_-]?key|access[_-]?key|authorization|cookie|private[_-]?key|credentials?)$/i
const mask = '[redacted]'

function replacements() {
  const values=new Set()
  for(const [name,value] of Object.entries(process.env)) {
    if (!sensitive.test(name) || !value) continue
    values.add(value)
    values.add(encodeURIComponent(value))
    values.add(JSON.stringify(value).slice(1,-1))
    if (value.length>=3) {
      values.add(Buffer.from(value).toString('base64'))
      values.add(Buffer.from(value).toString('base64url'))
    }
  }
  return [...values].sort((a,b)=>b.length-a.length)
}
function clean(text,values) {
  for(const value of values) {
    if (value.length<4) {
      const escaped=value.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')
      text=text.replace(new RegExp('(?<![a-zA-Z0-9])'+escaped+'(?![a-zA-Z0-9])','g'),mask)
    } else text=text.replaceAll(value,mask)
  }
  return text.replace(/\bBearer\s+[^\s"',]+/gi,'Bearer '+mask)
    .replace(/\b(?:token|password|secret|api[_-]?key)\s*[=:]\s*[^\s"',]+/gi,mask)
    .replace(/\b(?:gh[pousr]_|github_pat_|squ_|sqp_|sqa_)[a-zA-Z0-9_-]{18,}/g,mask)
}
export const redact = text => clean(text,replacements())

// Mask before serialization so substitutions cannot corrupt JSON. Do not
// confuse a token count or an ordinary analysis key with a credential.
export function sanitized(value) {
  const values=replacements()
  function visit(v) {
    if (typeof v==='string') return clean(v,values)
    if (v instanceof Error) return {message:clean(v.message,values)}
    if (Array.isArray(v)) return v.map(visit)
    if (!v || typeof v!=='object') return v
    return Object.fromEntries(Object.entries(v).map(([key,item])=>{
      const hidden=key==='stack' || (sensitive.test(key) && !(typeof item==='number' && /tokens?(?:Count)?$/i.test(key)))
      return [clean(key,values),hidden?mask:visit(item)]
    }))
  }
  return visit(value)
}

// Code and accepted byte records must never be silently modified by masking.
export function assertPublishable(text) {
  if (redact(text)!==text) throw new Error('Sensitive value in generated output. Held.')
}

// Never forward an assertion diff, stack or child-process output to the CLI.
export function safeErrors() {
  process.once('uncaughtException',error=>{
    const line=error?.message?.split('\n')[0]??''
    const known=/^(Operator stop requested\. Holding\.|Run already closed|Another run is active|Clean checkout required|Repair release changed|Release mismatch|Main gate held|Missing or ambiguous local model|Cloud repair requires GEMINI_API_KEY|Invalid repair command)$/
    console.error(known.test(line)?redact(line):'Held. Check input, run records, release identity and service availability.')
    process.exit(1)
  })
}
