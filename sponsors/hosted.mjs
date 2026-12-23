import assert from 'node:assert/strict'

// A hosted release records the provider and model ID. Only the provider has
// the weights. Never invent a digest or change providers during a repair.
export const hosted = Object.freeze({provider:'google',name:'gemini-3.1-flash-lite'})
const endpoint = 'https://generativelanguage.googleapis.com/v1beta/models/'+hosted.name+':generateContent'

export function apiKey() {
  const key = process.env.GEMINI_API_KEY
  if (!key || /\s/.test(key)) throw new Error('Cloud repair requires GEMINI_API_KEY')
  return key
}

function requestBody(messages,schema) {
  const parts = messages.map(({role,content})=>{
    assert.ok(['system','developer','user'].includes(role) && typeof content==='string')
    return {text:content}
  })
  return JSON.stringify({
    contents:[{role:'user',parts}],
    generationConfig:{maxOutputTokens:512,
      responseFormat:{text:{mimeType:'APPLICATION_JSON',schema}}},
  })
}

function decisionText(reply,field,options) {
  const candidate = reply.candidates?.[0]
  if (reply.modelVersion!==hosted.name || candidate?.finishReason!=='STOP')
    throw new Error('Incomplete hosted decision')
  const parts = candidate.content.parts.filter(p=>!p.thought)
  assert.equal(parts.length,1)
  const value = JSON.parse(parts[0].text)
  if (!options.includes(value?.[field]) || Object.keys(value).length!==1)
    throw new Error('Unexpected hosted decision')
  return JSON.stringify({[field]:value[field]})
}

// Only text from the two decision roles and the enum schema leave Omega.
// Never persist headers, raw failures or an invalid reply.
export function hostedProvider(role,schema,guard,log) {
  const {id,field,options} = role
  return {
    id,supports:['text'],requestModel:hosted.name,
    async generate({messages,tools,signal}) {
      assert.equal(tools.length,0)
      const deadline = AbortSignal.timeout(60000)
      const body = requestBody(messages,schema)
      const headers = {'content-type':'application/json','x-goog-api-key':apiKey()}
      guard()
      log('agent.request',{role:id,model:hosted.name,provider:hosted.provider})
      console.log('Omega ·',id,'·',hosted.name)
      const response = await fetch(endpoint,{
        method:'POST',redirect:'error',headers,body,
        signal:signal ? AbortSignal.any([deadline,signal]) : deadline,
      })
      if (!response.ok) {
        log('agent.held',{role:id,status:response.status})
        console.error('Gemini HTTP',response.status,'· check access and quota in Google AI Studio')
        throw new Error('Hosted decision unavailable')
      }
      return {content:decisionText(await response.json(),field,options)}
    },
  }
}
