const utf8=new TextDecoder("utf-8",{fatal:true}),encoder=new TextEncoder();
const types=[Uint8Array,Uint16Array,Uint32Array,Int32Array,Float32Array,Float64Array];
const privateNames=new Set(["constructor","prototype","__proto__","defaultView","innerHTML","outerHTML","srcdoc","eval"]);
const values=[undefined,null,false,true],decode64=text=>Uint8Array.from(atob(text),c=>c.charCodeAt(0));
function typeOf(index){if(!types[index])throw new TypeError("Unknown browser buffer type");return types[index];}
const bounds=(n,max)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
function sameOrigin(url,base){ const resolved=new URL(url,base);
 if(resolved.origin!==new URL(base).origin)throw new TypeError("Cross-origin resource");
 return resolved.href;}
export function browserPort(api=globalThis){
 let wasm,next=4;const owned=new Map(),base=api.location?.href;
 const methods=new Set(["addEventListener","removeEventListener","matchMedia","requestAnimationFrame","cancelAnimationFrame",
  "setTimeout","clearTimeout","getComputedStyle","postMessage","dispatchEvent"]);
 const facts=new Set(["innerWidth","innerHeight","devicePixelRatio","parent"]);
 const surface=new Proxy(Object.create(null),{get:(_,key)=>key==="isTopLevel"?api.parent===api:facts.has(key)?api[key]:methods.has(key)?api[key].bind(api):undefined});
 const roots=["document",surface,"performance","history","navigator","URL","AudioContext","Image",
  api.createImageBitmap?.bind(api),"Event","CustomEvent","Blob","AbortSignal","crypto","localStorage","sessionStorage",
  (url,options)=>api.fetch(sameOrigin(url,base),options),"WebAssembly",null,"DataView","Uint8Array","TextDecoder","JSON","Float32Array","Uint16Array","String","Number","ArrayBuffer","TextEncoder",api.console?.error?.bind(api.console),
  (key,pairs)=>{if(typeof key!=="string"||!/^[a-z][A-Za-z0-9]*Diagnostics$/.test(key))throw TypeError("Invalid output stream");const rows=api[key]??=[];if(Array.isArray(rows))rows.push(Object.fromEntries(pairs));},decode64];
 const keep=value=>{
  const basic=values.indexOf(value);if(basic>=0)return basic;
  if(next===2147483647)throw Error("Browser handles exhausted");
  owned.set(next,value);return next++;};
 const read=id=>{
  if(id>=0&&id<values.length)return values[id];
  if(owned.has(id))return owned.get(id);
  throw new ReferenceError("Unknown browser handle");};
 const memory=()=>wasm.memory.buffer;
 const span=(Type,at,count,bytes=memory())=>{
  if(!bounds(at,bytes.byteLength)||!bounds(count,Math.floor((bytes.byteLength-at)/Type.BYTES_PER_ELEMENT)))
   throw new RangeError("Invalid browser span");
  return new Type(bytes,at,count);};
 const text=(p,n)=>utf8.decode(span(Uint8Array,p,n));
 const allowedName=key=>{
  if(typeof key!=="string"||privateNames.has(key))throw new TypeError("Unavailable browser property");
  return key;};
 const name=(p,n)=>allowedName(text(p,n)),argument=[number=>number,read];
 const args=(p,n)=>{const lanes=span(Float64Array,p,n*2);
  return Array.from({length:n},(_,i)=>argument[lanes[2*i]](lanes[2*i+1]));};
 const emit=(event,value)=>{const id=keep(value);try{return wasm.browser_event(event,id);}finally{owned.delete(id);}};
 const browser={
  root(id){
   if(!bounds(id,roots.length-1))throw new RangeError("Unknown browser root");
   const root=id===18?wasm:roots[id];return keep(typeof root==="string"?api[root]:root);},
  optional_root(id){try{return browser.root(id);}catch{return 0;}},
  optional_call(...args){try{return browser.call(...args);}catch{return -1;}},
  optional_create(...args){try{return browser.create(...args);}catch{return 0;}},
  retain:id=>keep(read(id)),
  release:id=>{if(id>=values.length&&!owned.delete(id))throw new ReferenceError("Unknown browser handle");},
  number:keep,
  numeric:id=>Number(read(id)),
  string:(p,n)=>keep(text(p,n)),
  length:id=>encoder.encode(String(read(id))).length,
  own:(id,key)=>{const source=read(id),name=allowedName(read(key));return keep(source&&typeof source==="object"?Object.getOwnPropertyDescriptor(source,name)?.value:undefined);},
  keys:id=>keep(Object.keys(read(id))),kind:id=>{const value=read(id);return value===undefined?0:value===null?1:Number.isFinite(value)?2:typeof value==="string"?3:Array.isArray(value)?4:value===true?5:value===false?6:typeof value==="object"?7:typeof value==="function"?9:typeof value==="number"?10:8;},
  encode(id,p,n){return encoder.encodeInto(String(read(id)),span(Uint8Array,p,n)).written;},
  get:(id,p,n)=>keep(Reflect.get(read(id),name(p,n))),
  set:(id,p,n,value)=>Number(Reflect.set(read(id),name(p,n),read(value))),
  call(id,p,n,list,count){
   const receiver=read(id),direct=p<0||n===-1,callee=direct?receiver:Reflect.get(receiver,name(p,n));
   return keep(Reflect.apply(callee,direct?undefined:receiver,args(list,count)));
  },
  try_call0(id,p,n){return browser.optional_call(id,p,n,0,0);},
  create:(id,p,n)=>keep(Reflect.construct(read(id),args(p,n))),
  list:(p,n)=>keep(args(p,n)),
  object:()=>keep(Object.create(null)),
  buffer(type,p,n,copy,owner=0){const value=span(typeOf(type),p,n,owner?read(owner).buffer:memory());return keep(copy?value.slice():value);},
  copy(id,type,p,count){
   const Type=typeOf(type),source=read(id);
   if(!(source instanceof Type||source instanceof ArrayBuffer))throw new TypeError("Incompatible browser buffer");
   const input=source instanceof Type?source.subarray(0,count):new Type(source,0,count);
   if(input.length!==count)throw new RangeError("Short browser buffer");
   span(Type,p,count).set(input);},
  callback:event=>keep(value=>emit(event,value)),
  guarded_callback:(event,failure)=>keep(value=>{try{return emit(event,value);}catch(error){return emit(failure,error);}}),
  settle:(id,success,failure)=>{Promise.resolve(read(id)).then(value=>emit(success,value),error=>emit(failure,error));},
 };
 return {imports:{browser},attach(exports){
  if(!(exports.memory instanceof WebAssembly.Memory)||typeof exports.browser_event!=="function")throw new TypeError("Invalid browser ABI exports");
  wasm=exports; }};
}
async function load(source,api){
 const port=browserPort(api);let module=source;
 if(!(module instanceof WebAssembly.Module)){const response=await api.fetch(sameOrigin(source,api.location.href));
  if(!response.ok)throw Error("HTTP "+response.status);module=await WebAssembly.compile(await response.arrayBuffer());}
 const wasi={proc_exit:code=>{throw Error("Application exited: "+code);}};
 const {exports}=await WebAssembly.instantiate(module,{...port.imports,wasi_snapshot_preview1:wasi});
 port.attach(exports);return exports;}
function start(exports){(exports.main??exports._start)();exports.browser_start?.();return exports;}
export async function runBrowserModule(source,api=globalThis){return start(await load(source,api));}
const script=typeof document==="undefined"?null:Array.from(document.scripts).find(node=>node.src===import.meta.url);
if(script?.dataset.wasm){
 const bytes=document.querySelector('meta[name="wasm-load-error"]')?.content;let boot;
 try{boot=await runBrowserModule(await WebAssembly.compile(decode64(bytes)));}
 catch(error){
  const notice=document.querySelector('meta[name="wasm-failure"]');if(!notice)throw error;
  document.documentElement.removeAttribute(notice.dataset.clear);
  document.getElementById(notice.dataset.target).textContent=notice.content;}
 if(boot)await runBrowserModule(script.dataset.wasm).catch(()=>boot.browser_load_failed());
}
