const METHODS=['get','put','post','delete','options','head','patch','trace'];
export class ContractError extends Error{}
const fail=(ok,message)=>{if(!ok)throw new ContractError(message)};
const plain=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const canonical=v=>Array.isArray(v)?'['+v.map(canonical).join(',')+']':plain(v)?'{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+canonical(v[k])).join(',')+'}':JSON.stringify(v);
export function parseContract(value){let doc=value;if(typeof value==='string'){try{doc=JSON.parse(value)}catch(e){throw new ContractError('Invalid contract JSON: '+e.message)}}fail(plain(doc),'The contract must be a JSON object.');fail(/^3\.[01]\.\d+$/.test(doc.openapi||''),'Use an OpenAPI 3.0.x or 3.1.x JSON document.');fail(plain(doc.info)&&typeof doc.info.title==='string'&&typeof doc.info.version==='string','The info object needs title and version text.');fail(plain(doc.paths),'The contract needs a paths object.');fail(JSON.stringify(doc).length<=220000,'Each contract can contain up to 220,000 characters.');fail(Object.keys(doc.paths).length<=800,'Use at most 800 paths per contract.');return doc;}
export const SUPPORTED_RULES=['operation-removed','required-parameter-added','parameter-type-changed','request-body-required','request-property-required','input-type-narrowed','input-enum-narrowed','response-status-removed','response-media-removed','response-property-removed','response-guarantee-removed','output-type-widened','output-enum-widened','authentication-required'];
export function compareContracts(beforeInput,afterInput){
 const before=parseContract(beforeInput),after=parseContract(afterInput),findings=[],seen=new Set();let compared=0;
 function add(severity,rule,location,message){const key=[rule,location,message].join('|');if(seen.has(key))return;seen.add(key);if(findings.length<1800)findings.push({id:hash(key),severity,rule,location,message});}
 function resolve(doc,v,where){let current=v,refs=new Set();while(plain(current)&&typeof current.$ref==='string'){const ref=current.$ref;if(!ref.startsWith('#/')){add('review','external-reference',where,'External references are not fetched. Bundle this reference before comparison.');return null}if(refs.has(ref)){add('review','reference-cycle',where,'A reference cycle needs manual review.');return null}refs.add(ref);let node=doc;for(const part of ref.slice(2).split('/').map(p=>p.replaceAll('~1','/').replaceAll('~0','~'))){if(node==null||!Object.hasOwn(node,part)){add('review','unresolved-reference',where,'A local reference could not be resolved: '+ref);return null}node=node[part]}current=node;}return plain(current)?current:null;}
 function schema(aRaw,bRaw,where,direction,stack=[],depth=0){
  if(!aRaw&&!bRaw)return;
  const a=resolve(before,aRaw,where),b=resolve(after,bRaw,where);if(!a||!b){if(aRaw&&bRaw&&(!a||!b))return;if(a&&!b&&direction==='response')add('breaking','response-schema-removed',where,'The previous response schema is no longer described.');return;}
  if(depth>15){add('review','schema-depth',where,'Schema comparison stopped at the depth limit.');return;}
  if(stack.some(([x,y])=>x===a&&y===b))return;
  const next=[...stack,[a,b]];
  for(const k of ['allOf','oneOf','anyOf','not','if','then','else','dependentSchemas','patternProperties','unevaluatedProperties'])if(a[k]!==undefined||b[k]!==undefined)add('review','composed-schema',where,'The '+k+' keyword is outside the supported compatibility rules.');
  const types=s=>s.type?(Array.isArray(s.type)?s.type:[s.type]).concat(s.nullable===true?['null']:[]):[];
  const at=types(a),bt=types(b),accepts=(list,t)=>list.includes(t)||(t==='integer'&&list.includes('number'));
  if(at.length&&bt.length){const bad=direction==='request'?at.some(t=>!accepts(bt,t)):bt.some(t=>!accepts(at,t));if(bad)add('breaking',direction==='request'?'input-type-narrowed':'output-type-widened',where,'Type changed from '+at.join(' | ')+' to '+bt.join(' | ')+'.');}
  if(Array.isArray(a.enum)||Array.isArray(b.enum)){
   if(direction==='request'&&Array.isArray(b.enum)&&(!Array.isArray(a.enum)||a.enum.some(v=>!b.enum.some(w=>canonical(v)===canonical(w)))))add('breaking','input-enum-narrowed',where,'The accepted enum values were narrowed.');
   if(direction==='response'&&Array.isArray(a.enum)&&(!Array.isArray(b.enum)||b.enum.some(v=>!a.enum.some(w=>canonical(v)===canonical(w)))))add('breaking','output-enum-widened',where,'The response can contain values outside the earlier enum.');
  }
  const ar=Array.isArray(a.required)?a.required:[],br=Array.isArray(b.required)?b.required:[];
  if(direction==='request'){for(const key of br)if(!ar.includes(key))add('breaking','request-property-required',where+'.'+key,'A request property became required.');}
  else {for(const key of ar)if(!br.includes(key))add('breaking','response-guarantee-removed',where+'.'+key,'A previously required response property is no longer guaranteed.');}
  const ap=plain(a.properties)?a.properties:{},bp=plain(b.properties)?b.properties:{};
  for(const key of Object.keys(ap)){
   if(!Object.hasOwn(bp,key)){if(direction==='response')add(ar.includes(key)?'breaking':'review','response-property-removed',where+'.'+key,'A response property was removed from the schema.');else if(b.additionalProperties===false)add('breaking','input-property-rejected',where+'.'+key,'The request no longer permits this property.');}
   else schema(ap[key],bp[key],where+'.'+key,direction,next,depth+1);
  }
  if(a.items||b.items)schema(a.items,b.items,where+'[]',direction,next,depth+1);
  for(const k of ['minimum','maximum','minLength','maxLength','minItems','maxItems','pattern','format','additionalProperties','const'])if(canonical(a[k])!==canonical(b[k])&&(a[k]!==undefined||b[k]!==undefined))add('review','constraint-changed',where,'Constraint '+k+' changed. Confirm compatibility with actual clients.');
 }
 const operations=doc=>{const map=new Map();for(const [path,itemRaw] of Object.entries(doc.paths)){fail(path.startsWith('/'),'OpenAPI path keys must start with /.');const item=resolve(doc,itemRaw,path);if(!item)continue;fail(item.parameters===undefined||Array.isArray(item.parameters),'Path parameters must be an array.');for(const method of METHODS)if(plain(item[method])){fail(plain(item[method].responses)&&Object.keys(item[method].responses).length>0,'Every operation needs a nonempty responses object.');fail(item[method].parameters===undefined||Array.isArray(item[method].parameters),'Operation parameters must be an array.');map.set(method.toUpperCase()+' '+path,{...item[method],globalParameters:item.parameters||[]});}}fail(map.size<=1200,'Use at most 1,200 operations.');return map;};
 const oldOps=operations(before),newOps=operations(after);
 for(const [where,old] of oldOps){const current=newOps.get(where);if(!current){add('breaking','operation-removed',where,'This operation is absent from the candidate contract.');continue;}compared++;
  const parameters=(doc,op)=>{const map=new Map();for(const raw of [...op.globalParameters,...(op.parameters||[])]){const p=resolve(doc,raw,where);if(p&&p.name&&p.in)map.set(p.in+':'+p.name,p);}return map;};
  const a=parameters(before,old),b=parameters(after,current);
  for(const [key,p] of b){const prior=a.get(key),spot=where+' / '+key;if(p.required===true&&(!prior||prior.required!==true))add('breaking','required-parameter-added',spot,'This parameter is now required.');if(prior)schema(prior.schema,p.schema,spot,'request');}
  for(const [key] of a)if(!b.has(key))add('review','parameter-removed',where+' / '+key,'A former parameter is no longer documented. Confirm how the server treats old callers.');
  const oldBody=resolve(before,old.requestBody,where),newBody=resolve(after,current.requestBody,where);
  if(newBody?.required===true&&oldBody?.required!==true)add('breaking','request-body-required',where,'The request body became required.');
  for(const [media,entry] of Object.entries(oldBody?.content||{}))if(newBody?.content?.[media])schema(entry.schema,newBody.content[media].schema,where+' / request '+media,'request');else if(newBody)add('breaking','request-media-removed',where+' / '+media,'A formerly accepted request media type was removed.');
  for(const [status,responseRaw] of Object.entries(old.responses||{})){
   if(!Object.hasOwn(current.responses||{},status)){add('breaking','response-status-removed',where+' / '+status,'This response status is no longer documented.');continue;}
   const r1=resolve(before,responseRaw,where),r2=resolve(after,current.responses[status],where);
   for(const [media,entry] of Object.entries(r1?.content||{})){if(!r2?.content?.[media])add('breaking','response-media-removed',where+' / '+status+' '+media,'A previous response media type is missing.');else schema(entry.schema,r2.content[media].schema,where+' / response '+status+' '+media,'response');}
  }
  const security1=old.security??before.security??[],security2=current.security??after.security??[];
  const authRequired=s=>Array.isArray(s)&&s.length>0&&!s.some(v=>plain(v)&&Object.keys(v).length===0);
  if(!authRequired(security1)&&authRequired(security2))add('breaking','authentication-required',where,'The candidate requires authentication where the baseline allowed an unauthenticated call.');else if(canonical(security1)!==canonical(security2))add('review','security-changed',where,'Security alternatives or scopes changed. Review them manually.');
 }
 for(const [where] of newOps)if(!oldOps.has(where))add('addition','operation-added',where,'A new operation was added.');
 const rank={breaking:0,review:1,addition:2};findings.sort((a,b)=>rank[a.severity]-rank[b.severity]||a.location.localeCompare(b.location)||a.rule.localeCompare(b.rule));
 return {baseline:{title:before.info.title,version:before.info.version,operations:oldOps.size},candidate:{title:after.info.title,version:after.info.version,operations:newOps.size},comparedOperations:compared,findings,counts:{breaking:findings.filter(f=>f.severity==='breaking').length,review:findings.filter(f=>f.severity==='review').length,addition:findings.filter(f=>f.severity==='addition').length},supportedRules:SUPPORTED_RULES,scope:'OpenAPI 3.0/3.1 JSON; listed structural rules only. External references, composition and changed constraints require review.'};
}
function hash(s){let h=2166136261;for(const c of s){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return 'finding-'+(h>>>0).toString(16)}
export function reportMarkdown(r){return ['# ContractLens compatibility report','',r.baseline.title+': '+r.baseline.version+' → '+r.candidate.version,'',`${r.counts.breaking} breaking findings · ${r.counts.review} manual-review findings · ${r.counts.addition} additions`,'',r.scope,'',...r.findings.flatMap(f=>['## '+f.severity+' · '+f.rule,'','Location: `'+f.location.replaceAll('`','')+'`','',f.message,''])].join('\n')}
export function sampleContracts(){
 const schema={type:'object',required:['id','status'],properties:{id:{type:'string'},status:{type:'string',enum:['queued','sent']}}};
 const before={openapi:'3.1.0',info:{title:'Parcel API',version:'1.0.0'},paths:{
  '/parcels':{get:{parameters:[{name:'limit',in:'query',required:false,schema:{type:'integer'}}],responses:{'200':{description:'Parcel list',content:{'application/json':{schema}}}}}},
  '/health':{get:{responses:{'200':{description:'Healthy'}}}}
 }};
 const after=structuredClone(before);after.info.version='2.0.0';delete after.paths['/health'];after.paths['/parcels'].get.parameters[0].required=true;
 const updated=after.paths['/parcels'].get.responses['200'].content['application/json'].schema;updated.required=['id'];delete updated.properties.status;
 after.paths['/tracking']={get:{responses:{'200':{description:'Tracking details'}}}};return {before,after};
}
