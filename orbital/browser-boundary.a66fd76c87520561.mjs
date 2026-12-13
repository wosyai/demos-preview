// Shader compilation consumes only authored GLSL and the supplied argument values.
// This API deliberately rejects missing wire slots instead of supplying default GLSL.
export async function readShader(url) {
 const response = await fetch(url);
 if(!response.ok)throw new Error("Shader source unavailable: "+url.pathname+" ("+response.status+")");
 return response.text();
}
export function composeShader(source,...values) {
 return source.replace(/\{\{orbital:(\d+)\}\}/g,(_,slot)=>{
  if(Number(slot)>=values.length)throw new Error("Missing shader source slot "+slot);
  return values[Number(slot)];
 });
}
// Declarative shader input holes name the WOSY packet, lanes, and GLSL lexical precision.
// No coefficient, geometry, mix or choice is implemented by this renderer.
export function bindShader(source,packets,includes={}){
 return source.replace(/\{\{([A-Za-z]+):([A-Za-z]+|\d+)(?::(\d+):(\d+))?\}\}/g,(_,kind,lane,length,places)=>{
  if(kind==="include"){
   if(typeof includes[lane]!=="string")throw Error("Missing shader include "+lane);
   return includes[lane];
  }
  const packet=packets[kind],count=Number(length),start=Number(lane);
  if(!packet||!Number.isInteger(start)||!(count>0)||start+count>packet.length)throw Error("Missing shader packet lanes: "+kind+":"+lane);
  return Array.from(packet.subarray(start,start+count),value=>value.toFixed(Number(places))).join(",");
 });
}


// Abortable native wait. A WOSY receipt supplies both timeout and next action.
export async function waitForSuit(bodyPromise,timeout){
 let timer;
 try{
  return await Promise.race([bodyPromise,new Promise((_,reject)=>{
   timer=setTimeout(()=>reject(Error("The EVA suit did not finish loading.")),timeout);
  })]);
 }finally{clearTimeout(timer);}
}

// WebAudio handles, storage and browser activation belong to this boundary.
export function createSuitAudio(options = {}) {
  const browser = options.browser ?? globalThis;
  const createContext = options.createContext ?? (() => new browser.AudioContext());
  let synthesis, ctx, master;
  const buffers = new Map(), voices = new Set();
  const command=(op,x=0,y=0,z=0,level=0)=>synthesis?.output(op,+x,+y,+z,level)??0;
  const running=()=>ctx?.state==="running";
  let liveArc,liveArcGain,arcLoop;
  function bufferFor(kind,looping=false) {
    const plan=synthesis.renderPlan(kind,ctx.sampleRate,looping);
    const buffer=ctx.createBuffer(1,plan.length,ctx.sampleRate);
    plan.copyTo(buffer.getChannelData(0));
    return buffer;
  }
  function stopArc() {
    if (!liveArc) return;
    const src=liveArc,gain=liveArcGain;
    liveArc=liveArcGain=null;
    gain.gain.value=0;
    try { src.stop(); } catch {}
  }
  function setArc(level) {
    const effect=command(4,running(),!!liveArc,!!arcLoop,level);
    if(!effect){stopArc();return;}
    if(effect!==1){
      if(effect===3)arcLoop=bufferFor(command(8),true);
      const src=ctx.createBufferSource(),gain=ctx.createGain();
      src.buffer=arcLoop;src.loop=true;gain.gain.value=0;
      src.connect(gain).connect(master);
      src.onended=()=>{src.disconnect();gain.disconnect();};
      liveArc=src;liveArcGain=gain;src.start();
    }
    liveArcGain.gain.value=synthesis.arcGain(level);
  }
  function silence() {
    stopArc();
    for (const s of [...voices]) { try { s.stop(); } catch {} }
  }
  function setMuted(value) {
    const muted=!!value,silent=command(0,muted);
    if (master) master.gain.value = synthesis.masterGain(muted);
    if (silent) silence();
  }
  function setActive(value) {
    if(command(1,value))silence();
  }
  async function unlock(evt) {
    const activation=browser.navigator?.userActivation?.isActive;
    if(!synthesis?.unlock(evt?.type??"",+!!evt?.isTrusted,+!!evt?.repeat,activation==null?-1:+activation))return false;
    try {
      if (!ctx) {
        ctx = createContext(); master = ctx.createGain();
        master.gain.value = synthesis.masterGain(command(7)); master.connect(ctx.destination);
      }
      if (ctx.state !== "running") await ctx.resume();
      return Boolean(command(6,running()));
    } catch { return false; }
  }
  const reset=silence;
  function emit(kind,contact,strength,serial,haptic) {
    const effect=command(5,running(),haptic);
    if(!effect)return 0;
    const src = ctx.createBufferSource(), gain = ctx.createGain();
    if(command(9,buffers.has(kind)))buffers.set(kind,bufferFor(kind));
    src.buffer = buffers.get(kind);
    src.playbackRate.value = synthesis.playback(strength);
    gain.gain.value = synthesis.gain(strength,contact);
    src.connect(gain).connect(master);
    src.onended = () => { voices.delete(src); src.disconnect(); gain.disconnect(); };
    voices.add(src);  src.start();
    if (effect===2) {
      options.onHapticHint?.({ kind: "contact", strength, serial });
    }
    return true;
  }
  async function dispose() {
    if (!command(2)) return; silence(); buffers.clear(); master?.disconnect();
    if (ctx && ctx.state !== "closed") await ctx.close();
  }
  return { setSynthesis:api=>{synthesis=api;command(0,false);}, clock:()=>ctx?.state==="running"?ctx.currentTime:-1, voices:()=>voices.size, unlock, emit, setArc, setMuted, setActive, reset, dispose };
}

export async function bindAudio({module,engine,device,continuousRelay=false,present=()=>{}}) {
 const names=["network_route","cargo_event","field_event","field_event_strength","suit_event","power_part","relay_effects"];
 let policy, target, nativeEventType;
 const scene=Object.fromEntries(names.map(name=>[name,(n)=>engine()[name](n)]));
 const instance=await WebAssembly.instantiate(module,{wasi_snapshot_preview1:nativeWasi("Suit audio"),scene,audio_event:{unit_at:index=>nativeEventType.charCodeAt(index)},sound:{
   caption:(p,n)=>present(new TextDecoder().decode(new Uint8Array(policy.memory.buffer,p,n))),voices:device.voices,clock:device.clock,continuous:v=>device.setArc(v),
   pcm:(offset,p,count)=>{
    target.set(new Float32Array(policy.memory.buffer,p,count),offset);
   },
   cue:(k,p,s,id,h)=>Number(device.emit(k,p,s,id,h))
 }});
 policy=(instance.instance??instance).exports;policy.__original_main();
 device.setSynthesis?.({
  renderPlan(kind,rate,looping){
   const length=policy.audio_buffer_length(kind,rate,Number(looping));
   return {length,copyTo(channel){
    target=channel;
    try{policy.audio_render(kind,rate);}finally{target=null;}
   }};
  },
  unlock(type,trusted,repeat,activation){
   nativeEventType=type;
   try{return policy.audio_unlock(type.length,trusted,repeat,activation);}finally{nativeEventType=null;}
  },
  output:policy.audio_output,gain:policy.audio_gain,playback:policy.audio_playback,arcGain:policy.audio_arc_gain,masterGain:policy.audio_master_gain
 });
 return {sample:()=>policy.audio_sample(Number(continuousRelay)),reset:()=>{policy.audio_reset();device.reset();},
   switch:policy.audio_switch,preference:policy.audio_preference,mute:op=>Boolean(policy.audio_mute(op))};
}
export function bindSwitch({policy,audio,button,storage,invalidate=()=>{}}) {
 const key="wosy.orbital.soundMuted";let saved,pending=null;
 try{saved=storage?.getItem(key);}catch{}
 const apply=muted=>{audio.setMuted(muted);button.setAttribute?.("aria-pressed",String(Boolean(policy.preference(2,0,0))));invalidate();};
 apply(Boolean(policy.preference(0,saved?.length??0,saved?.charCodeAt(0)??0)));
 const activate=e=>{
  if(!policy.switch(0,+!!e?.isTrusted,+!!e?.repeat))return pending??Promise.resolve(!!policy.switch(3,0,0));
  audio.setActive(true);pending=Promise.resolve(audio.unlock(e)).then(ok=>!!policy.switch(1,+(ok===true),0),()=>!!policy.switch(1,0,0)).finally(()=>{pending=null;});return pending;
 };
 button.addEventListener("click",e=>{
  const outcome=policy.switch(2,+!!e.isTrusted,0);if(!(outcome&1))return;
  const muted=!!(outcome&2);apply(muted);
  try{storage?.setItem(key,String.fromCharCode(policy.preference(1,0,0)));}catch{}
  if(outcome&4)activate(e);
 });
 return {activate,ready:()=>!!policy.switch(3,0,0),enabled:()=>!policy.mute(-1)};
}

// Pointer events are raw browser facts and semantic ownership stays with WOSY.
export async function bindPointerIntent(bytes,camera,look,stick,useRay,view,pickPoint){
 const wasm=(await WebAssembly.instantiate(bytes,{pointer_view:{camera,look,stick,use_ray:useRay,view,pick_point:pickPoint??(()=>{})},wasi_snapshot_preview1:nativeWasi("Pointer controls")})).instance.exports;
 wasm._start();
 return wasm;
}

// Raw native event transport. WOSY owns both registrations and counts.
export function createPointerContacts(policy,reportFailure) {
 const event=(op,id,active=0,up=0,x=0,y=0)=>{
  const command=policy()?.contact_event(op,id,active,up,x,y)??0;
  if(command<0)reportFailure();
  return command;
 };
 return {
  touchDown:id=>event(1,id),
  touchUp:id=>event(2,id),
  releaseRoute:(nativeTouch,id)=>event(6,id,nativeTouch),
  touchCount:()=>policy()?.active_touches()??0,
  beginFree:(e,active)=>event(3,e.pointerId,active,0,e.clientX,e.clientY)===1,
  moveFree:e=>event(4,e.pointerId,0,0,e.clientX,e.clientY),
  endFree:(e,up)=>event(5,e.pointerId,0,up,e.clientX,e.clientY)===1,
  canMouse:active=>event(7,0,active)===1,
  beginMouse:e=>event(8,e.pointerId,0,0,e.clientX,e.clientY),
  moveMouse(e,phase){policy().mouse_input(3,e.pointerId,0,0,phase,e.clientX,e.clientY);},
  endMouse(e,up){return policy().mouse_input(up?4:5,e.pointerId,0,0,0,e.clientX,e.clientY)===1;},
  clear(){policy()?.pointer_event(0,0,0,0,0,0,0);}
 };
}

// Native WebGL transaction boundary; callers apply their WOSY receipt only after success.
export function nativeWasi(component){
 return {proc_exit(code){throw Error(component+" exited: "+code);}};
}
export function requireCleanGpu(gl){
 if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR||gl.isContextLost())throw Error("WebGL upload failed.");
}

export async function bindSceneRenderPolicy(bytes,shadow_bias,label=""){
 let suitAddress,eyeAddress,wasm,packet={},gripRow,earthCss;
 let colorEffect,overlayEffect;
 const {instance}=await WebAssembly.instantiate(bytes,{wasi_snapshot_preview1:nativeWasi("Scene rendering"),render_scene_browser:{
  color_command:command=>colorEffect(command)??0,
  overlay_command:command=>overlayEffect(command)??0,
  grip_uniforms(...values){gripRow=values;},
  shadow_bias,renderer_char:i=>label.charCodeAt(i),earth_css_char:i=>earthCss.charCodeAt(i),
  suit_wire(p,n,e,m){
   if(n!==38||m!==3)throw Error("Bad suit packet");
   suitAddress=p;eyeAddress=e;
  }
 }});
 wasm=instance.exports;
 wasm._start();wasm.scene_suit_wire();
 const api=Object.fromEntries(Object.keys(wasm).filter(k=>k.startsWith("scene_")).map(k=>[
  k.slice(6).replace(/_(.)/g,(_,c)=>c.toUpperCase()),wasm[k]
 ]));
 return {...api,bias:api.shadowBias,
  executeColor(passes,apple,body,pick,effect){
   colorEffect=effect;
   try{return wasm.scene_render_color(passes,apple,body,pick);}
   finally{colorEffect=null;}
  },
  executeOverlays(effect){
   overlayEffect=effect;
   try{return wasm.scene_render_overlays();}
   finally{overlayEffect=null;}
  },
  cssInset(raw){
   earthCss=raw;
   try{return wasm.scene_css_inset(raw.length);}
   finally{earthCss=undefined;}
  },
  materialTiles(asset){
   const tile=(ordinal,lane)=>wasm.scene_material_tile(asset,ordinal,lane);
   return Array.from({length:tile(0,0)},(_,ordinal)=>[1,2,3,4,5,6,7].map(lane=>tile(ordinal,lane)));
  },
  earthAsset(raw,sky){
   earthCss=raw;
   try{
    const receipt=lane=>wasm.scene_earth_css(lane,raw.length,+sky);
    return {effects:receipt(0),url:raw.slice(receipt(1),receipt(2))};
   }finally{earthCss=undefined;}
  },
  grip(passes,p){
   wasm.scene_grip(passes,p[0],p[1],p[2],p[3],p[12],p[4]);
   return gripRow;
  },
  suit(viewport,transfer,pose,eye){
   const flags=wasm.scene_suit_packet(viewport,transfer);
   if(flags&1){
    new Float64Array(wasm.memory.buffer,suitAddress,38).set(pose);
    new Float64Array(wasm.memory.buffer,eyeAddress,3).set(eye);
    wasm.scene_suit_rebase();
    pose=new Float64Array(wasm.memory.buffer,suitAddress,38).slice();
    eye=new Float64Array(wasm.memory.buffer,eyeAddress,3).slice();
   }
   packet.flags=flags;packet.pose=pose;packet.eye=eye;return packet;
  }
 };
}


// The session provides complete UTF-8 report and HUD streams. This adapter
// only borrows native frame facts and copies byte spans out of WASM memory.
export function createFlightTraceTransport(getSession,getFrame,frameHooks={}){
 let target,openingFacts,openingRow,publishOpeningRecord;
 const frameFact=lane=>getFrame()?.[lane];
 const openingFact=(bank,lane)=>{
  const value=openingFacts?.[bank]?.[lane];
  return typeof value==="boolean"?+value:value;
 };
 const finitePayload=value=>Number.isFinite(value)?value:0;
 const imports={wasi_snapshot_preview1:nativeWasi("Flight Session"),flight_frame_browser:{
  fact:index=>frameHooks.fact(index),effect:(...fields)=>frameHooks.effect(...fields),
  input_frame:(...fields)=>frameHooks.inputFrame(...fields),
 },flight_lifecycle_browser:{
  fact:index=>frameHooks.lifecycleFact(index),effect:(...fields)=>frameHooks.lifecycleEffect(...fields),
  panel_command:code=>frameHooks.panelCommand(code),panel_back:()=>frameHooks.panelBack(),
  camera_toggle:(...facts)=>frameHooks.cameraToggle(...facts),camera_gesture:(...facts)=>frameHooks.cameraGesture(...facts),
 },flight_trace_view:{
  bytes(address,length){
   if(!target)throw Error("A WOSY timing output was not requested.");
   target.push(new Uint8Array(getSession().memory.buffer,address,length).slice());
  },
  frame_present:lane=>+Number.isFinite(frameFact(lane)),
  frame_lane:lane=>finitePayload(frameFact(lane)),
  opening_present:(bank,lane)=>+Number.isFinite(openingFact(bank,lane)),
  opening_value:(bank,lane)=>finitePayload(openingFact(bank,lane)),
  opening_length:bank=>openingFacts[bank]?.length??-1,
  opening_field(key,keyLength,kind,data,count,present){
   const memory=getSession().memory.buffer,decoder=new TextDecoder();
   const name=decoder.decode(new Uint8Array(memory,key,keyLength));
   const numeric=()=>new Float64Array(memory,data,count);
   const wire=[()=>undefined,()=>null,()=>Boolean(numeric()[0]),()=>numeric()[0],
    ()=>Array.from(numeric(),(value,slot)=>present&(1<<slot)?value:null),()=>decoder.decode(new Uint8Array(memory,data,count))];
   openingRow[name]=wire[kind]();
  },
  opening_done(){publishOpeningRecord(openingRow);},
 }};
 function collect(emit){
  const out=[];target=out;
  try{emit();return out;}
  finally{target=null;}
 }
 return {imports,collect,opening(facts,observe,publish){
  openingFacts=facts;openingRow={};publishOpeningRecord=publish;
  try{
   if(observe()<0)throw Error("WOSY opening diagnostic storage unavailable.");
  }finally{openingFacts=null;openingRow=null;publishOpeningRecord=null;}
 },text(emit){
  const decoder=new TextDecoder();
  return collect(emit).map(span=>decoder.decode(span,{stream:true})).join("")+decoder.decode();
 }};
}

// Typed receipt boundaries: DOM rectangles or native borrowed GPU buffer views.

// Canvas/CSS boundary: collect typed rectangles returned by Wosy.
export function createHologramLayout(getPolicy) {
 let rows=null;
 const view={rect(slot,x,y,w,h){rows[slot]=[x,y,w,h];}};
 const insets=s=>[Number(s.left),Number(s.right),Number(s.top),Number(s.bottom)];
 return {
  view,
  waypoint(layout,target){
   rows=[];
   getPolicy().waypoint_zone(layout.width,layout.height,target.edge,target.x,target.y,...layout.route,...layout.status);
   const [rect]=rows;
   rows=null;
   return rect;
  },
  menu(width,height,safe,count){
   rows=[];
   getPolicy().menu_zones(width,height,...insets(safe),count);
   const [menu,panel,...all]=rows;
   rows=null;
   return {menu,panel,rows:all};
  },
  visor(width,height,coarse,safe,leaveWindow,statusSlot){
   rows=[];
   const ok=getPolicy()?.visor_zones(width,height,coarse,...insets(safe),leaveWindow,statusSlot);
   const [route,status,meta]=rows;
   rows=null;
   if(!ok)return null;
   const [alertW,alertH,portrait,low]=meta;
   return {route,status,alertW,alertH,width,height,portrait:!!portrait,low:!!low};
  }
 };
}

// Browser boundary: immutable asset/memory transfer and receipt binding only.
export async function bindSpacecraftArt(engine,wasm,bytes){
 let e,mesh,ranges=[],verticesView,elementsView;
 let assemblyViews,rangeSource,visibleRows;
 const {instance}=await WebAssembly.instantiate(wasm,{ship_scene:engine,ship_io:{
  range_bound:(i,lane)=>rangeSource[i].bounds[lane<3?0:1][lane%3],
  select_range:i=>visibleRows.push(rangeSource[i]),
  static_index:i=>elementsView[i],
  static_word:i=>verticesView[i],
  asset_section(offset,p,n){new Uint8Array(e.memory.buffer,p,n).set(new Uint8Array(bytes,offset,n));},
  assembly_section(tag,p,n){const source=assemblyViews[tag];new Uint8Array(e.memory.buffer,p,n).set(new Uint8Array(source.buffer,source.byteOffset,n));},
  mesh(p,n,q,m){mesh={vertices:new Float32Array(e.memory.buffer,p,n).slice(),elements:new Uint16Array(e.memory.buffer,q,m).slice()};},
  range(site,start,count,lx,ly,lz,hx,hy,hz){ranges[site-1]={start,count,bounds:[[lx,ly,lz],[hx,hy,hz]]};}
 },wasi_snapshot_preview1:{proc_exit(code){throw Error("Spacecraft exited: "+code);}}});
 e=instance.exports;e._start();
 if(e.load_static_asset(bytes.byteLength)!==1)throw Error("Unexpected spacecraft mesh bytes");
 function capture(vertices,elements,receipt,label,...layout){
  verticesView=vertices;elementsView=elements;
  try{if(!receipt(...layout,vertices.length,elements.length))throw Error(`Invalid Wosy ${label} extent`);}
  finally{verticesView=elementsView=undefined;}
 }
 return {
  assemble(vertices,elements){
   assemblyViews=[vertices,elements];
   try{if(e.load_assembly(vertices.byteLength,elements.byteLength)!==1)throw Error("Spacecraft input exceeds transfer buffer");}
   finally{assemblyViews=undefined;}
   mesh=null;ranges=[];
   if(e.assemble(vertices.length,elements.length)!==1||!mesh)throw Error("Invalid Wosy spacecraft assembly receipt");
   return {...mesh,ranges};
  },
  captureHull:(vertices,elements)=>capture(vertices,elements,e.capture_hull,"hull"),
  captureRoom:(vertices,elements)=>capture(vertices,elements,e.capture_room,"room"),
  captureRoomSlice:(id,base,start,vertices,elements)=>capture(vertices,elements,e.capture_room_slice,"room slice",id,base,start),
  invalidateRoom:()=>e.invalidate_room(),
  roomVisible(station,{eye,basis,optics,roll}){
   return e.room_visible(station,...eye,...basis,...optics,...roll)===1;
  },
  hullVisible({eye,basis,optics,roll}){
   return e.hull_visible(...eye,...basis,...optics,...roll)===1;
  },
  rackRedraw(exterior,changed,{eye,basis,optics,roll}){
   return e.rack_redraw(exterior,changed,...eye,...basis,...optics,...roll)===1;
  },
  visible(ranges,{eye,basis,optics,roll}){
   rangeSource=ranges;visibleRows=[];
   try{e.collect_visible_ranges(ranges.length,...eye,...basis,...optics,...roll);return visibleRows;}
   finally{rangeSource=visibleRows=null;}
  }
 };
}

export async function bindTurnedMesh(bytes,engine){
 let model,power=null;
 const output={
  buffer(pointer,length,count){
   model={data:new Float32Array(api.memory.buffer,pointer,length).slice(),count};
  },
  power(_tag,x,y,z,sx,sy,sz,reach){
   position[0]=x;position[1]=y;position[2]=z;extent[0]=sx;extent[1]=sy;extent[2]=sz;
   power={position,extent,reach};
  },
  turn(c,s){rotation[0]=c;rotation[1]=s;}
 };
 const position=new Float32Array(3),extent=new Float32Array(3),rotation=new Float32Array(2);
 const {instance}=await WebAssembly.instantiate(bytes,{wasi_snapshot_preview1:nativeWasi("Turned mesh"),scene:{power_part:i=>engine.power_part(i)},mesh:output});
 const api=instance.exports;api.__original_main();
 function read(id){
  model=null;
  const count=api.mesh_model(id);
  if(!model||count!==model.count)throw Error("Unexpected turned mesh schema");
  return model.data;
 }
 return {cartridge:read(1),power:read(2),powerVertices:api.mesh_layout(2,0),
  rotation(yaw){api.cartridge_turn(yaw);return rotation;},
  powerPose(visible){power=null;api.power_pose(Number(visible));return power;}};
}

// Core geometry API handles.
let effectShaders;
export let interactionSurfaceMix;
export function bindBrowserEffects(gl,program,view,policy){
 function mesh(role,vertices,indices){
  const vao=gl.createVertexArray();
  gl.bindVertexArray(vao);
  if(vertices){
   const stride=policy.fxLayout(role,-1,1);
   gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
   gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);
   for(let i=0,n=policy.fxLayout(role,-1,0);i<n;i++){
    const location=policy.fxLayout(role,i,0),extent=policy.fxLayout(role,i,1),offset=policy.fxLayout(role,i,2);
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location,extent,gl.FLOAT,false,stride,offset);
   }
  }
  if(indices){
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
   gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
  }
  gl.bindVertexArray(null);
  return vao;
 }
 function make(role,ports){
  const [vs,fs]=effectShaders[role];
  const shader=program(composeShader(vs,view),composeShader(fs,interactionSurfaceMix));
  const u=Object.fromEntries(ports.map(name=>[name,gl.getUniformLocation(shader.p,name)]));
  function draw(vao,count){
   gl.bindVertexArray(vao);
   let depth,cull;
   const drawTriangles=()=>gl.drawArrays(gl.TRIANGLES,0,count);
   function spark(edge){
    gl.uniform1i(u.edge,edge);
    gl.uniform1f(u.width,policy.spark(edge,gl.drawingBufferWidth,gl.canvas.clientWidth));
    drawTriangles();
   }
   const commands=[
    null,
    ()=>{depth=gl.getParameter(gl.DEPTH_WRITEMASK);gl.depthMask(false);},
    ()=>{gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE);},
    drawTriangles,
    ()=>gl.disable(gl.BLEND),
    ()=>gl.depthMask(true),
    ()=>{cull=gl.isEnabled(gl.CULL_FACE);if(cull)gl.disable(gl.CULL_FACE);},
    ()=>{if(cull)gl.enable(gl.CULL_FACE);},
    ()=>gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,0),
    ()=>spark(1),
    ()=>spark(0),
    ()=>gl.depthMask(depth)
   ];
   for(let slot=0,length=policy.fxStep(role,-1);slot<length;slot++)commands[policy.fxStep(role,slot)]();
  }
  return {shader,u,draw};
 }
 return {
  reentry(vertices,count){
   const role=0,{shader,u,draw}=make(role,['origin','axis','crossX','crossY','basis','optics','roll','heat','clock']);
   const vao=mesh(role,vertices);
   return (sample,basis,optics,roll)=>{
    gl.useProgram(shader.p);
    gl.uniform3fv(u.origin,sample.subarray(0,3));gl.uniform3fv(u.axis,sample.subarray(3,6));
    gl.uniform3fv(u.crossX,sample.subarray(6,9));gl.uniform3fv(u.crossY,sample.subarray(9,12));
    gl.uniform4fv(u.basis,basis);gl.uniform2fv(u.optics,optics);gl.uniform2fv(u.roll,roll);
    gl.uniform1f(u.heat,sample[12]);gl.uniform1f(u.clock,sample[13]);draw(vao,count);
   };
  },
  power(model){
   const role=1,vao=mesh(role,model.power),{shader,u,draw}=make(role,["center","halfExtent","sun","reachable"]);
   return (bind,clip,sun,center,extent,reach)=>{
    bind(shader);gl.uniform2fv(shader.depthClip,clip);
    gl.uniform3fv(u.center,center);gl.uniform3fv(u.halfExtent,extent);
    gl.uniform3fv(u.sun,sun);gl.uniform1i(u.reachable,Number(reach));
    draw(vao,model.powerVertices);
   };
  },
  cartridge(model,count){
   const role=2,vao=mesh(role,model.cartridge),{shader,u,draw}=make(role,["center","dimensions","turn","sun","reachable","fillLevel"]);
   return (bind,clip,sun,center,extent,heading,reach,fill)=>{
    bind(shader);gl.uniform2fv(shader.depthClip,clip);
    gl.uniform3fv(u.center,center);gl.uniform3fv(u.dimensions,extent);gl.uniform2fv(u.turn,model.rotation(heading));
    gl.uniform3fv(u.sun,sun);gl.uniform1f(u.reachable,Number(Boolean(reach)));gl.uniform1f(u.fillLevel,fill);
    draw(vao,count);
   };
  },
  async debris(asset,decode,cache,deadline){
   const response=await fetch(asset,{signal:AbortSignal.timeout(deadline),cache});
   if(!response.ok)throw Error("Relay debris asset unavailable");
   const meshes=decode(await response.arrayBuffer()),role=3;
   const {shader,u,draw}=make(role,["center","bodyAxes","radius","sun","reachable"]);
   const native=new Map(Array.from(meshes,([id,{verts,indices}])=>[id,{vao:mesh(role,verts,indices),count:indices.length}]));
   return (bind,clip,sun,pose)=>{
    const row=native.get(pose?.id);if(!row)return;
    bind(shader);gl.uniform2fv(shader.depthClip,clip);
    gl.uniform3fv(u.center,pose.center);gl.uniformMatrix3fv(u.bodyAxes,false,pose.axes);
    gl.uniform1i(u.reachable,Number(pose.reachable));gl.uniform1f(u.radius,pose.radius);gl.uniform3fv(u.sun,sun);
    draw(row.vao,row.count);
   };
  },
  sparks(){
   const role=4,{shader,u,draw}=make(role,["knots[0]","rasterSize","strength","width","edge"]);
   const vao=gl.createVertexArray();
   return (bind,clip,frame)=>{
    bind(shader);gl.uniform2fv(shader.depthClip,clip);gl.uniform3fv(u["knots[0]"],frame.points);
    gl.uniform2f(u.rasterSize,gl.drawingBufferWidth,gl.drawingBufferHeight);
    gl.uniform1f(u.strength,frame.strength);draw(vao,policy.sparkCount());
   };
  }
 };
}

// Contact atlas: Canvas2D and WebGL receipt sink.
let contact_ink_cargo_cycle_glsl1,contact_ink_cargo_cycle_glsl2;
export async function bindContactLayout(engine,bytes,sink){
 let rows,policy;
 const decode=new TextDecoder();
 const {instance}=await WebAssembly.instantiate(bytes,{contact_engine:engine,contact_ink:sink.ink,contact_scene:{
  field(i,lane){return Number(rows[i][lane]);},
 },wasi_snapshot_preview1:{proc_exit(code){throw Error("Contact presentation exited: "+code);}},contact_view:{
  vertices(effect,pointer,length,count,w,h){
   sink.vertices({effect,span:new Float32Array(policy.memory.buffer,pointer,length).slice(),count,w,h});
  },
  copy(i,lane,pointer,length){
   sink.text(i,lane,decode.decode(new Uint8Array(policy.memory.buffer,pointer,length)));
  },
  number(i,value){sink.text(i,1,String(value));},
  theme(i,key,p,n){sink.theme?.(i,key,decode.decode(new Uint8Array(policy.memory.buffer,p,n)));},
 }});
 policy=instance.exports;policy._start();policy.contact_theme();
 const packet=(source,w,h,scan,cargoScan)=>{
  rows=source;
  return policy.contact_layout(rows.length,scan,cargoScan,w,h);
 };
 packet.paint=policy.contact_ink;packet.atlas=policy.contact_atlas;return packet;
}

export async function createContactInk(gl,program,engine,bytes,{canvasFactory=()=>document.createElement("canvas")}={}){
 const sheet=canvasFactory(),ctx=sheet.getContext("2d");
 if(!ctx)throw Error("Contact text surface unavailable");

 const p=program(contact_ink_cargo_cycle_glsl1,contact_ink_cargo_cycle_glsl2);
 const vao=gl.createVertexArray(),vbo=gl.createBuffer(),tex=gl.createTexture();
 const uSurface=gl.getUniformLocation(p.p,"surface"),uSheet=gl.getUniformLocation(p.p,"sheet");
 gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vbo);
 gl.vertexAttribPointer(0,4,gl.FLOAT,false,16,0);gl.enableVertexAttribArray(0);gl.bindVertexArray(null);
 gl.activeTexture(gl.TEXTURE10);gl.bindTexture(gl.TEXTURE_2D,tex);
 for(const name of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,name,gl.LINEAR);
 for(const name of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,name,gl.CLAMP_TO_EDGE);
 let pending,draw;

 const path=["beginPath","closePath","stroke","fill",null,"save","restore"];
 const point=["moveTo","lineTo","translate"];
 const styles=[],fonts=[],properties=["shadowColor","strokeStyle","fillStyle"];
 const ink={path(code){ctx[path[code]]();},point(code,x,y){ctx[point[code]](x,y);},
  rect(x,y,w,h){ctx.fillRect(x,y,w,h);},style(i){const [key,value]=styles[i];ctx[properties[key]]=value;},
  width(w){ctx.lineWidth=w;},blur(b){ctx.shadowBlur=b;},
  text(slot,lane,x,y,max){ctx.font=fonts[lane];ctx.fillText(text[lane][slot],x,y,max);}
 };
 function upload(){
  ctx.clearRect(0,0,width,height);contactPacket.paint();
  for(const lane of text)lane.fill("");
  gl.activeTexture(gl.TEXTURE10);gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,sheet);
 }
 const contactPacket=await bindContactLayout(engine,bytes,{ink,
  theme(i,key,value){if(key<0)fonts[i]=value;else styles[i]=[key,value];},
  vertices(receipt){pending=receipt;},
  text(i,lane,value){text[lane][i]+=value;},
 });
 const [width,height,maxSlots,vertexBytes]=[0,1,2,4].map(contactPacket.atlas);
 const text=[new Array(maxSlots).fill(""),new Array(maxSlots).fill("")];
 sheet.width=width;sheet.height=height;
 gl.bindBuffer(gl.ARRAY_BUFFER,vbo);gl.bufferData(gl.ARRAY_BUFFER,vertexBytes,gl.DYNAMIC_DRAW);
 return {
  prepare(rows,w,h,scan,cargoScan){
   pending=undefined;
   const dirty=contactPacket(rows,w,h,scan,cargoScan);
   if(!dirty)return false;
   requireCleanGpu(gl);
   if(dirty&2)upload();
   if(pending?.effect===1){
    gl.bindBuffer(gl.ARRAY_BUFFER,vbo);gl.bufferSubData(gl.ARRAY_BUFFER,0,pending.span);
   }
   requireCleanGpu(gl);
   if(pending)draw=pending.effect===1?{count:pending.count,w:pending.w,h:pending.h}:undefined;
   return true;
  },
  render(){
   if(!draw)return;
   const depth=gl.isEnabled(gl.DEPTH_TEST),cull=gl.isEnabled(gl.CULL_FACE),blend=gl.isEnabled(gl.BLEND),mask=gl.getParameter(gl.DEPTH_WRITEMASK);
   const old=[gl.BLEND_SRC_RGB,gl.BLEND_DST_RGB,gl.BLEND_SRC_ALPHA,gl.BLEND_DST_ALPHA].map(k=>gl.getParameter(k));
   gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.enable(gl.BLEND);gl.depthMask(false);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
   gl.useProgram(p.p);gl.activeTexture(gl.TEXTURE10);gl.bindTexture(gl.TEXTURE_2D,tex);
   gl.uniform1i(uSheet,10);gl.uniform2f(uSurface,draw.w,draw.h);gl.bindVertexArray(vao);gl.drawArrays(gl.TRIANGLES,0,draw.count);gl.bindVertexArray(null);
   gl.blendFuncSeparate(...old);gl.depthMask(mask);
   if(depth)gl.enable(gl.DEPTH_TEST);if(cull)gl.enable(gl.CULL_FACE);if(!blend)gl.disable(gl.BLEND);
  }
 };
}

// Drift uniform sink.
let drift_projection_glsl1,drift_projection_glsl2;
// WebAssembly receives the exact frame lanes and publishes typed draw uniforms.
export async function bindDriftPolicy(engine,bytes,draw){
 let currentBind,currentClip,rasterScale;
 const {instance}=await WebAssembly.instantiate(bytes,{drift_scene:engine,drift_view:{
  draw(x,y,z,vx,vy,vz,horizon,count,contact,r,g,b,vertexCount){
   draw(currentBind,currentClip,rasterScale,x,y,z,vx,vy,vz,horizon,count,contact,r,g,b,vertexCount);
  }
 }});
 const policy=instance.exports;policy._start();
 return {
  clear:policy.drift_clear,
  step(bind,clip,raster,active,playing,station,hidden,mode,tracked,now,frame){
   currentBind=bind;currentClip=clip;rasterScale=raster;
   policy.drift_packet(active,playing,station,hidden,mode,tracked,now,frame[0],frame[1],frame[2],frame[5],frame[6],frame[7]);
  }
 };
}

export function createDriftProjection(gl,program,view){
 const {p}=program(composeShader(drift_projection_glsl1,view),drift_projection_glsl2);
 const o={p};
 for(const k of ["eye","basis","optics","roll","origin","drift","depthClip","horizon","dotCount","raster","contact","tint"])
  o[k]=gl.getUniformLocation(p,k);
 const vao=gl.createVertexArray();
 if(!vao)throw Error("Drift projection VAO unavailable");
 return function draw(bind,clip,rasterScale,x,y,z,vx,vy,vz,horizon,count,contact,r,g,b,vertexCount){
  bind(o);
  gl.uniform2fv(o.depthClip,clip);gl.uniform3f(o.origin,x,y,z);
  gl.uniform3f(o.drift,vx,vy,vz);
  gl.uniform1f(o.horizon,horizon);gl.uniform1f(o.dotCount,count);gl.uniform1f(o.raster,rasterScale);
  gl.uniform1i(o.contact,contact);
  gl.uniform3f(o.tint,r,g,b);
  gl.bindVertexArray(vao);gl.depthMask(false);gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
  gl.drawArrays(gl.POINTS,0,vertexCount);
  gl.disable(gl.BLEND);gl.depthMask(true);gl.bindVertexArray(null);
 };
}

// WebGL depth and pixel-readback sink.
let equipment_pick_glsl1,equipment_pick_glsl2;
// Bind pick and highlight to the same authored station surfaces; bounds and
// actionability are supplied by the current Wosy mission state.
export let targetSurface;
export let pickFragment;
export function bindEquipment(gl,locations,row,visible,scenePolicy){
 const id=scenePolicy.equipmentId(visible,row?.[8]??0);
 gl.uniform1i(locations.equipmentId,id);
 gl.uniform1i(locations.equipmentRailCue,scenePolicy.equipmentSurface(id,4));
 if(id){
  const tag=scenePolicy.equipmentSurface;
  gl.uniform1f(locations.equipmentSurfaceEpsilon,tag(id,0));
  gl.uniform3f(locations.equipmentSurfaceTags,tag(id,1),tag(id,2),tag(id,3));
  gl.uniform3fv(locations.equipmentLow,row.subarray(9,12));
  gl.uniform3fv(locations.equipmentHigh,row.subarray(12,15));
 }
 return id;
}
export function equipmentPicker(gl,program,drawWorld,pick,scenePolicy){
 const fbo=gl.createFramebuffer(),color=gl.createRenderbuffer(),depth=gl.createRenderbuffer(),sample=new Uint8Array(4);
 gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
 gl.bindRenderbuffer(gl.RENDERBUFFER,color);
 gl.renderbufferStorage(gl.RENDERBUFFER,gl.RGBA8,1,1);
 gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,color);
 gl.bindRenderbuffer(gl.RENDERBUFFER,depth);
 gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,1,1);
 gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);
 if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error("Equipment selection buffer is unavailable");
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);
 return (x,y,camera,row)=>{
  const {w,h,eye,basis,optics,roll,depthClip,eva,drawOccluder}=camera;
  gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
  try{
   gl.viewport(-pick.equipment_pixel(x,w),-pick.equipment_pixel(y,h),w,h);
   gl.depthMask(true);gl.enable(gl.DEPTH_TEST);
   gl.clearBufferfv(gl.COLOR,0,[0,0,0,0]);gl.clearBufferfv(gl.DEPTH,0,[1]);
   gl.useProgram(program.p);
   gl.uniform3fv(program.eye,eye);gl.uniform4fv(program.basis,basis);
   gl.uniform2fv(program.optics,optics);gl.uniform2fv(program.roll,roll);gl.uniform2fv(program.depthClip,depthClip);
   gl.colorMask(false,false,false,false);
   bindEquipment(gl,program,row,false,scenePolicy);drawOccluder(program);
   gl.colorMask(true,true,true,true);gl.useProgram(program.p);
   const id=bindEquipment(gl,program,row,true,scenePolicy);
   drawWorld(program,eva);
   gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,sample);
   return pick.equipment_hit(sample[0],id);
  }finally{
   gl.colorMask(true,true,true,true);
   gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,w,h);
  }
 };
}

// Canvas path/text and native observation sink.
let hologram_controls_held_glsl1,hologram_controls_held_glsl2;
const ALIGN=["left","center","right"];
export function bindMenuCSS(){
 let node;
 return {
  view:{pixel(slot,value,precision){
   const property=["left","top","width","height"][slot];
   const formatted=value.toFixed(precision)+"px";
   if(node.style[property]!==formatted)node.style[property]=formatted;
  }},
  position(policy,target,...facts){node=target;try{policy.menu_position(...facts);}finally{node=null;}}
 };
}
const color=(r,g,b,a)=>"rgba("+r+","+g+","+b+","+a+")";

// Wire tags describe raw JavaScript values only. WOSY performs normalization,
 // comparison, grouping and memo ownership.
function appendObservation(wire,value){
 if(value===undefined||typeof value==="symbol"||typeof value==="function"){wire.push(0);return;}
 if(value===null){wire.push(1);return;}
 if(typeof value==="boolean"){wire.push(value?3:2);return;}
 if(typeof value==="number"){wire.push(4,value);return;}
 if(typeof value==="string"){
  wire.push(5,value.length);
  for(let i=0;i<value.length;i++)wire.push(value.charCodeAt(i));
  return;
 }
 if(Array.isArray(value)){
  wire.push(6,value.length);
  for(const item of value)appendObservation(wire,item);
  return;
 }
 const keys=Object.keys(value);wire.push(7,keys.length);
 for(const key of keys){appendObservation(wire,key);appendObservation(wire,value[key]);}
}
export function createControlInkTransport(){
 let ctx,copy,gradient,knobs,memory,fields;
 const observation={
  length:i=>fields[i].length,
  lane:(i,at)=>fields[i][at],
 };
 function observe(values,callback,rawKnobs){
  fields=values.map(value=>{const row=[];appendObservation(row,value);return row;});
  if(rawKnobs)fields.push(rawKnobs);
  try{
   const result=callback();
   if(result<0)throw Error("WOSY presentation observation storage unavailable.");
   return result;
  }finally{fields=null;}
 }
 const decoder=new TextDecoder();
 const view={
  op(code){
   if(code===0)ctx.beginPath();
   else if(code===1)ctx.closePath();
   else if(code===2)ctx.fill();
   else if(code===3)ctx.save();
   else if(code===4)ctx.restore();
   else if(code===5)ctx.fillStyle=gradient;
  },
  line_cap(value){ctx.lineCap=["butt","round","square"][value];},
  point(code,x,y){if(code===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);},
  arc(x,y,r,start,end){ctx.arc(x,y,r,start,end);},
  color(kind,r,g,b,a){ctx[kind===0?"fillStyle":"strokeStyle"]=color(r,g,b,a);},
  stroke(width){ctx.lineWidth=width;ctx.stroke();},
  gradient(x,y,x1,y1){gradient=ctx.createLinearGradient(x,y,x1,y1);},
  stop(frac,r,g,b,a){gradient.addColorStop(frac,color(r,g,b,a));},
  text(slot,x,y,size,max,weight,align,address,length){
   const face=decoder.decode(new Uint8Array(memory.buffer,address,length));
   ctx.font=weight+" "+size+"px "+face;ctx.textAlign=ALIGN[align];
   ctx.fillText(copy[slot],x,y,max);
  },
  thumb(index,x,y,r){knobs.set([x,y,r],index*3);},
 };
 function paint(policy,canvas,kind,rect,words,focus,hover,caption,danger,value,mark){
  ctx=canvas;copy=words;memory=policy.memory;
  try{policy.ink_item(kind,...rect,focus,hover,caption,danger,value,mark);}
  finally{ctx=null;copy=null;gradient=null;memory=null;}
 }
 return {observe,imports:{wasi_snapshot_preview1:nativeWasi("Menu Presentation"),menu_css_browser:bindMenuCSS().view,menu_ink_view:view,menu_observation_view:observation},
 paint(policy,canvas,item){
  paint(policy,canvas,item.kind,item.rect,[item.label,item.value,item.mark],!!item.focus,!!item.hover,
   item.caption==null?-1:Number(item.caption),!!item.danger,!!item.value,!!item.mark);
 },
 paintPanel(policy,canvas,panel){
  paint(policy,canvas,0,panel.rect,[panel.tag,panel.title,panel.status],0,0,-1,0,0,0);
 },knob(policy,target,index,rect,motion){
  knobs=target;
  try{policy.ink_thumb(index,...rect,...motion);}
  finally{knobs=null;}
 }};
}

export function createHologramControls(gl,program,policy,transport,{canvasFactory=()=>document.createElement("canvas")}={}){
 const sheet=canvasFactory(),ctx=sheet.getContext("2d");
 if(!ctx)throw Error("Hologram controls could not create an ink surface");
 const p=program(hologram_controls_held_glsl1,hologram_controls_held_glsl2);
 const vao=gl.createVertexArray(),texture=gl.createTexture();
 const sampler=gl.getUniformLocation(p.p,"ink"),dusk=gl.getUniformLocation(p.p,"dusk"),layoutSize=gl.getUniformLocation(p.p,"layoutSize"),stickData=gl.getUniformLocation(p.p,"knobs[0]");
 gl.activeTexture(gl.TEXTURE8);gl.bindTexture(gl.TEXTURE_2D,texture);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 let fade=0,cssWidth=0,cssHeight=0;
 const thumbs=new Float32Array(6),nextThumbs=new Float32Array(6);
 return {
  prepare({width,height,visible,panel,items,density}){
   const gate=policy.menu_ink_receipt(0,visible,0,width,height);
   if(gate!==2)return gate===1;
   cssWidth=width;cssHeight=height;
   nextThumbs.fill(0);
   const staticItems=items.map(item=>{
    const slot=policy.menu_ink_receipt(1,item.kind,0,0,0);
    if(slot<0)return item;
    const {motion,...rest}=item;
    transport.knob(policy,nextThumbs,slot,rest.rect,motion);
    return rest;
   });
   const inkPlan=transport.observe([[width,height,density,panel,staticItems]],policy.menu_observe,nextThumbs);
   thumbs.set(nextThumbs);
   if(inkPlan!==2)return inkPlan===1;
   const nextFade=policy.ink_veil(panel!==null);
   requireCleanGpu(gl);
   const [w,h,sx,sy]=[0,1,2,3].map(lane=>policy.menu_ink_canvas(lane,width,height,density,panel!==null));
   if(sheet.width!==w)sheet.width=w;if(sheet.height!==h)sheet.height=h;
   ctx.setTransform(sx,0,0,sy,0,0);ctx.clearRect(0,0,width,height);
   if(panel)transport.paintPanel(policy,ctx,panel);
   for(const item of staticItems)transport.paint(policy,ctx,item);
   gl.activeTexture(gl.TEXTURE8);gl.bindTexture(gl.TEXTURE_2D,texture);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,sheet);
   requireCleanGpu(gl);
   policy.menu_observed();fade=nextFade;
   return true;
  },
  render(){
   if(!policy.menu_ink_receipt(4,0,0,0,0))return;
   const hadDepth=gl.isEnabled(gl.DEPTH_TEST),hadCull=gl.isEnabled(gl.CULL_FACE),hadBlend=gl.isEnabled(gl.BLEND),depthMask=gl.getParameter(gl.DEPTH_WRITEMASK);
   const old=[gl.BLEND_SRC_RGB,gl.BLEND_DST_RGB,gl.BLEND_SRC_ALPHA,gl.BLEND_DST_ALPHA].map(k=>gl.getParameter(k));
   gl.disable(gl.CULL_FACE);gl.disable(gl.DEPTH_TEST);gl.depthMask(false);
   gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
   gl.useProgram(p.p);gl.activeTexture(gl.TEXTURE8);gl.bindTexture(gl.TEXTURE_2D,texture);
   gl.uniform1i(sampler,8);gl.uniform1f(dusk,fade);gl.uniform2f(layoutSize,cssWidth,cssHeight);gl.uniform3fv(stickData,thumbs);
   gl.bindVertexArray(vao);gl.drawArrays(gl.TRIANGLES,0,3);gl.bindVertexArray(null);
   gl.blendFuncSeparate(...old);gl.depthMask(depthMask);
   if(!hadBlend)gl.disable(gl.BLEND);if(hadDepth)gl.enable(gl.DEPTH_TEST);if(hadCull)gl.enable(gl.CULL_FACE);
  }
 };
}

// Boot buffer and WebGL draw sink.
let visor_boot_lidar_wosy_glsl1,visor_boot_lidar_wosy_glsl2;
export function createVisorBoot(gl,program,art,drawRecords){
 const p0=program(visor_boot_lidar_wosy_glsl1,visor_boot_lidar_wosy_glsl2);
 const p=p0.p,vao=gl.createVertexArray(),buf=gl.createBuffer();
 const vp=gl.getUniformLocation(p,'viewport'),progress=gl.getUniformLocation(p,'progress');
 gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buf);
 for(const [i,sz,offset] of [[0,2,0],[1,2,8],[2,3,16]]){
  gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,sz,gl.FLOAT,false,28,offset);
 }
 gl.bindVertexArray(null);
 let count=0;
 return (phase,{width,height,safe},panels)=>{
  if(!art.bootObserve(width,height,safe,panels)){
   const mesh=art.boot(width,height,safe,panels);
   gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,mesh,gl.STATIC_DRAW);
   count=drawRecords(mesh.length);art.bootObserved();
  }
  if(!count)return false;
  gl.useProgram(p);gl.uniform2f(vp,width,height);gl.uniform1f(progress,art.progress(phase));
  gl.disable(gl.DEPTH_TEST);gl.depthMask(false);gl.enable(gl.BLEND);
  gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  gl.bindVertexArray(vao);gl.drawArrays(gl.TRIANGLES,0,count);
  gl.disable(gl.BLEND);gl.depthMask(true);gl.enable(gl.DEPTH_TEST);
  return true;
 };
}

// Visor canvas and packed uniform sink.
let visor_holograph_thin_glsl1,visor_holograph_thin_glsl2;
export async function bindVisorText(bytes){
 let policy,ctx,encoded,lines,state;
 const encoder=new TextEncoder(),decoder=new TextDecoder("utf-8",{fatal:true,ignoreBOM:true});
 const bytesAt=(address,length)=>new Uint8Array(policy.memory.buffer,address,length);
 function fieldBytes(source,id){
  const cache=state.encoded[source];
  if(cache.has(id))return cache.get(id);
  const raw=[()=>state.words[id],()=>state.art.label(id)][source]();
  const value=raw==null?null:encoder.encode(String(raw));
  cache.set(id,value);
  return value;
 }
 const {instance}=await WebAssembly.instantiate(bytes,{visor_text_canvas:{
  fill_source(address,length){bytesAt(address,length).set(encoded);},
  width(address,length){return ctx.measureText(decoder.decode(bytesAt(address,length))).width;},
  line(address,length){
   const text=decoder.decode(bytesAt(address,length));
   if(state)ctx.fillText(text,state.x,state.y);else lines.push(text);
  },
 },visor_panel_canvas:{
  size(source,id){return BigInt(fieldBytes(source,id)?.byteLength??-1);},
  field(source,id,address,length){bytesAt(address,length).set(fieldBytes(source,id));},
  art(method,slot,a,b,c,d){
   const art=state.art;
   if(method===0)return art.inkMetrics(slot)[a];
   if(method===1)return art.textWidth(slot,a);
   if(method===2)return art.layoutRule(slot,a,b);
   return art.type(slot,a,b,c,d)[method-3];
  },
  font(x,y,size,weight,tone,accent,address,length){
   state.x=x;state.y=y;
   ctx.font=weight+' '+size+'px '+decoder.decode(bytesAt(address,length));
   ctx.fillStyle=state.art.color(tone,accent);
  },
  tint(property,palette,accent){
   ctx[["fillStyle","strokeStyle","shadowColor"][property]]=state.art.color(palette,accent);
  },
  primitive(op,a,b,c,d){
   const actions=[
    ()=>ctx.save(),()=>ctx.restore(),
    ()=>tracePath(ctx,state.art.path(a,b,c)),()=>ctx.stroke(),
    ()=>{ctx.lineWidth=a;},()=>{ctx.shadowBlur=a;},
    ()=>ctx.arc(a,b,c,0,d),()=>ctx.closePath(),()=>ctx.fill(),()=>ctx.beginPath()
   ];
   actions[op]();
  },
  scrim_color(address,length){ctx.fillStyle=decoder.decode(bytesAt(address,length));},
  bar(...facts){
   state.art.segments(...facts,(x,y,w,h,_reserved,op)=>{
    const actions=[
     ()=>ctx.fillRect(x,y,w,h),
     ()=>{ctx.fillStyle=state.art.color(x,y);},
     ()=>{ctx.shadowBlur=x;}
    ];
    actions[op]();
   });
  },
 },wasi_snapshot_preview1:{proc_exit(code){throw Error("Visor text presentation exited: "+code);}}});
 policy=instance.exports;policy._start();
 const fit=(context,value,maxWidth,role=0,height=0,start=0,prompt=false)=>{
  ctx=context;encoded=encoder.encode(String(value??''));lines=[];
  policy.visor_text(encoded.length,maxWidth,role,height,start,prompt);
  return lines;
 };
 fit.panel=(context,art,tile,layout,report,width,height)=>{
  ctx=context;
  const t=report.telemetry??{};
  const words=[report.section,report.objective,report.help,report.compact,report.prompt,report.contact,report.alert,report.zoom,
   t.state,t.speed,t.fuel,t.oxygen,t.altitude,t.capacity,t.other];
  state={art,words,encoded:[new Map(),new Map()]};
  ctx.save();
  try{policy.visor_panel(tile,width,height,layout.status[2],layout.status[3],layout.low,layout.portrait,report.burn,t.fuelRatio??-1);}
  finally{ctx.restore();state=null;}
 };
 fit.samePrompt=(first,second)=>{
  state={words:[first,second],encoded:[new Map(),new Map()]};
  try{return Boolean(policy.visor_same_prompt(0,1));}
  finally{state=null;}
 };
 return fit;
}
function tracePath(ctx,pts){
 ctx.beginPath();for(const [x,y,op] of pts)ctx[["moveTo","lineTo"][op]](x,y);
}
function contents(ctx,paint,layout,report,tile,art){
 const {width,height,clearWidth,clearHeight,sx,sy}=art.tile(tile,layout);
 ctx.clearRect(0,0,clearWidth,clearHeight);
 ctx.save();ctx.scale(sx,sy);
 try{paint.panel(ctx,art,tile,layout,report,width,height);}finally{ctx.restore();}
}

// One WebGL draw for curved visor glass and WOSY direction marks.
export function createVisorInstrument(gl,program,{fitText,art,canvasFactory=()=>document.createElement('canvas')}={}){
 const layers=[0,1,2].map(()=>{
  const sheet=canvasFactory(),ctx=sheet.getContext('2d');
  if(!ctx)throw Error('Visor text canvas is unavailable');
  return {sheet,ctx};
 });
 const pipeline=program(visor_holograph_thin_glsl1,visor_holograph_thin_glsl2);
 const prog=pipeline.p??pipeline;
 const atlas=gl.createTexture(),vao=gl.createVertexArray();
 const loc=name=>gl.getUniformLocation(prog,name);
 const v=loc('viewport'),z=loc('zones[0]'),tc=loc('texCoords[0]'),mt=loc('motion[0]'),inkLoc=loc('visorInk'),surfaceLoc=loc('detached'),revealLoc=loc('inkReveal');
 gl.activeTexture(gl.TEXTURE6);gl.bindTexture(gl.TEXTURE_2D,atlas);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 const hardware=gl.getParameter(gl.MAX_TEXTURE_SIZE);
 if(!Number.isInteger(hardware)||hardware<1)throw Error("Visor texture limit is unavailable");
 let drawLayout=null,wire=null;
 function prepare({layout,report,detached=false,density=1}){
  if(!layout)return Boolean(art.cache(0)&8);
  const r=report;
  const snapshot=[
   layout.route[2],layout.route[3],layout.low,layout.portrait,r.section,r.objective,r.help,r.compact,r.prompt,r.contact,
   layout.status[2],layout.status[3],r.telemetry,r.zoom,r.burn,
   layout.alertW,layout.alertH,r.alert,layout,r.target,r.marker,r.warning,detached,
  ];
  const plan=art.observe(snapshot,density,hardware,!!r.alert),raster=plan>>>8;
  for(const [i,l] of layers.entries()){
   if(plan&16){
    const [,,width,height,scale]=art.raster(i,raster);
    l.sheet.width=width;l.sheet.height=height;
    l.ctx.setTransform(scale,0,0,scale,0,0);
   }
   if(plan&(1<<i))contents(l.ctx,fitText,layout,r,i,art);
  }
  if(plan&8){drawLayout={...layout,detached};wire=art.packedCompose(drawLayout,r);}
  return Boolean(plan&8);
 }
 function render(reveal=1){
  const plan=art.cache(1),raster=plan>>>8;
  if(!(plan&8))return false;
  const d=drawLayout;
  if(plan&23)requireCleanGpu(gl);
  gl.activeTexture(gl.TEXTURE6);gl.bindTexture(gl.TEXTURE_2D,atlas);
  if(plan&16){
   const [width,height]=art.raster(3,raster);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,width,height,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
   requireCleanGpu(gl);
   art.cache(2,0,0,0,16);
  }
  for(const [i,l] of layers.entries()){
   if(!(plan&(1<<i)))continue;
   const [x,y]=art.raster(i,raster);
   gl.texSubImage2D(gl.TEXTURE_2D,0,x,y,gl.RGBA,gl.UNSIGNED_BYTE,l.sheet);
   requireCleanGpu(gl);
   art.cache(2,0,0,0,1<<i);
  }
  gl.useProgram(prog);gl.uniform1i(inkLoc,6);gl.uniform1f(revealLoc,reveal);gl.uniform1i(surfaceLoc,Number(d.detached));gl.uniform2f(v,d.width,d.height);
  gl.uniform4fv(z,wire.zones);gl.uniform4fv(tc,wire.coords);gl.uniform1fv(mt,wire.motion);gl.bindVertexArray(vao);
  gl.disable(gl.DEPTH_TEST);gl.depthMask(false);gl.enable(gl.BLEND);
  gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  gl.drawArrays(gl.TRIANGLES,0,art.drawRecords());
  gl.disable(gl.BLEND);gl.depthMask(true);gl.enable(gl.DEPTH_TEST);
  return true;
 }
 return {prepare,render};
}

// Readable on demand, not a live countdown. Behind takes precedence over projection.

// Native decoded image and WebGL resource transactions.

// Ground truth is the same VIIRS acquisition at two scales. Only the visible
// fine luminance pages live on the GPU; the base photograph owns global color.
export function earthDetail(gl,program,invalidate,query,residency) {
 const raster=fine=>[0,1,2,3].map(lane=>residency.raster(fine,lane));
 const fineRaster=raster(1),[S,slots,levels]=fineRaster,unit=8;
 const resizeQuality=["pixelated","low","medium","high"][residency.raster(1,4)];
 const [pagesLoc,mapLoc,pixelLoc]=['earthPages[0]','earthFine','earthTexelAngle'].map(k=>gl.getUniformLocation(program,k));
 let gpu=gl.createTexture(),pixelAngle=1;
 const bind=(texture=gpu)=>{gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D_ARRAY,texture);};
 const allocate=(texture,w,d,n,mipmapped)=>{bind(texture);gl.texStorage3D(gl.TEXTURE_2D_ARRAY,n,gl.R8,w,w,d);
   gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MIN_FILTER,mipmapped?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);
   gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MAX_LEVEL,n-1);
   gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
   for(const dir of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D_ARRAY,dir,gl.CLAMP_TO_EDGE);
 };
 function readFault(stage){
   const errors=[];
   let lost=gl.isContextLost();
   while(!lost){
     const error=gl.getError();
     if(error===gl.NO_ERROR)break;
     errors.push(error);
     lost=error===gl.CONTEXT_LOST_WEBGL||gl.isContextLost();
   }
   lost=lost||gl.isContextLost();
   if(lost||errors.length)console.error("Earth WebGL",stage,{lost,errors});
   return lost?-3:errors.length?-1:0;
 }
 if(!gpu||readFault("before placeholder allocation"))throw Error("Earth texture initialization started with a WebGL error");
 allocate(gpu,...raster(0));
 if(readFault("placeholder allocation"))throw Error("Earth texture initialization failed");
 function upload(layer,transfer,image,mips){
   // Existing WebGL errors belong to the commands before this transaction.
   const prior=readFault("before tile upload");
   if(prior)return residency.uploadResult(0,prior===-3,0);
   let candidate=null,mayHaveOverwritten=false;
   try{
     if(transfer===2){
       candidate=gl.createTexture();
       if(!candidate)return residency.uploadResult(1,readFault("texture creation")===-3,0);
       allocate(candidate,...fineRaster);
       const allocationFault=readFault("atlas allocation");
       if(allocationFault)return allocationFault;
     }
     bind(candidate??gpu);
     const bindingFault=readFault("tile texture binding");
     if(bindingFault)return bindingFault;
     mayHaveOverwritten=candidate===null;
     gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,layer,S,S,1,gl.RED,gl.UNSIGNED_BYTE,image);
     for(let m=1;m<levels;m++){
       const w=residency.side(m);
       gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,m,0,0,layer,w,w,1,gl.RED,gl.UNSIGNED_BYTE,mips[m-1]);
     }
     const fault=readFault("tile mip upload");
     if(fault)return residency.uploadResult(1,fault===-3,mayHaveOverwritten);
     if(candidate){
       const priorTexture=gpu;
       gpu=candidate;candidate=null;
       residency.uploadCommitted(transfer);
       gl.deleteTexture(priorTexture);
     }
     return 1;
   }catch{
     const fault=readFault("WebGL exception");
     return residency.uploadResult(1,fault===-3,mayHaveOverwritten);
   }finally{
     if(candidate)gl.deleteTexture(candidate);
   }
 }
 const tileMount=new URL("./earth-detail.e1cecea5205f9381/",import.meta.url);
 function load(layer,id,key) {
   const image=new Image();
   const finish=(status)=>{
     const receipt=gl.isContextLost()?-3:status;
     if(residency.finish(layer,id,receipt,performance.now()))invalidate();
     pump();
   };
   image.onload=async()=>{
     const mips=[];let status=0;
     try{
       if(!residency.current(layer,id))return;
       // Resize away from the GL path; never rebuild the other eight layers' mips.
       for(let m=1;m<levels;m++){const w=residency.side(m);
         mips.push(await createImageBitmap(image,{resizeWidth:w,resizeHeight:w,resizeQuality}));}
       const transfer=residency.upload(layer,id);
       if(!transfer)return;
       status=upload(layer,transfer,image,mips);
     }catch{status=gl.isContextLost()?-3:-1;}finally{for(const bmp of mips)bmp.close();finish(status);}
   };
   image.onerror=()=>finish(-1);
   image.src=new URL(key,tileMount).href;
 }
 function pump(){
   const now=performance.now();
   for(let request=residency.next(now);request;request=residency.next(now))load(...request);
 }
 function update(height){
   const {row,scanned}=query(performance.now(),height);
   pixelAngle=row[0];
   if(!scanned)return;
   residency.update(row.subarray(1,1+slots));
   pump();
 }
 return {update,bind(){bind();gl.uniform1i(mapLoc,unit);gl.uniform1f(pixelLoc,pixelAngle);if(residency.uniform(0)){gl.uniform1iv(pagesLoc,residency.pages);residency.uniform(1);}}};
}

// Native JSON facts and binary buffer transfer ports.

export async function bindRelayParts(engine, bytes) {
 function named(s,fn,mmu){name=typeof s==="string"?s:"";try{return fn(mmu?-name.length:name.length);}finally{name=null;}}
 let earthPages;
 const poses=[],waypointRow=new Float64Array(4);
 let earthRequest;
 const rock={id:0,center:new Float64Array(3),axes:new Float32Array(9),radius:0};
 const sparks={visible:true,strength:0,points:new Float32Array(60)};
 const ephemera={rock:null,sparks:null};
 const fieldPool=[],fieldRows=[];
 const apple={center:new Float64Array(3),axes:new Float32Array(9),spin:new Float32Array(2)};
 const cargo={position:new Float64Array(3),axis:new Float64Array(3)};
 let packedInput,packedOutput,materialFacts,vertexLayout,whitePixel,skinPorts,assetGraph,stockUpload,activePrimitive;
 let ink,appleParts,appleImages,assetData,assetMeshes,appleNode,appleIndices;
 let name,arms,joints,weights,triangles,covered,kept,keptLength,paletteBases,bodyHash,hierarchy,equipment;
 let hierarchyMemory, hierarchyMatrices=new Map();
 const matrixLane=p=>{
  if(hierarchyMemory!==policy.memory.buffer){hierarchyMemory=policy.memory.buffer;hierarchyMatrices.clear();}
  let row=hierarchyMatrices.get(p);
  if(!row){row=new Float64Array(hierarchyMemory,p,16);hierarchyMatrices.set(p,row);}
  return row;
 };
 const index=value=>policy.glb_index(Number.isFinite(value)?value:-1);
 const indexWire=(value,lane)=>{
  const present=value!==undefined;
  const finite=Number.isFinite(value);
  return lane===0?(present?(finite?1:(value===null?3:2)):0):(finite?value:0);
 };
 const materialPBR=(json,index)=>json.materials?.[index]?.pbrMetallicRoughness;
 const materialProbe=(json,part,op,index,lane)=>{
  if(op===0)return indexWire(part.material,lane);
  if(op===1)return Number(materialPBR(json,index)?.baseColorTexture!=null);
  if(op===2)return indexWire(materialPBR(json,index)?.baseColorTexture?.index,lane);
  if(op===3)return indexWire(json.textures?.[index]?.source,lane);
  if(op===4)return Number(json.images?.[index]!==undefined);
  return Number(json.materials?.[index]!==undefined);
 };
 const graphText=new TextDecoder();
 const {instance}=await WebAssembly.instantiate(bytes,{wasi_snapshot_preview1:nativeWasi("Relay parts"),relay_parts_scene:engine,earth_residency_scene:{
  request(mask,inFlight){return engine.globe_request(mask,inFlight);},
  backoff(now){return engine.globe_retry(now);},
 },earth_residency_view:{
  launch(layer,id,address,length){earthRequest=[layer,id,graphText.decode(new Uint8Array(policy.memory.buffer,address,length))];},
  page(layer,id){earthPages[layer]=id;},
 },relay_guide_view:{
  waypoint(route,x,y,edge){waypointRow[0]=route;waypointRow[1]=x;waypointRow[2]=y;waypointRow[3]=edge;}
 },relay_parts_view:{
  clear(){poses.length=0;},
  pose(slot,phase,id,x,y,z,reach,radius,...axes){poses.push({slot,phase,id,center:[x,y,z],radius,axes:new Float32Array(axes),reachable:!!reach});},
  ink(id,x,y,distance,level,kind,reserved0,reserved1,offered){ink.push([id,x,y,distance,level,kind,reserved0,reserved1,!!offered]);},
 },ephemera_view:{
  rock(id,x,y,z,ax,ay,az,bx,by,bz,cx,cy,cz,radius){
   rock.id=id;rock.radius=radius;
   rock.center[0]=x;rock.center[1]=y;rock.center[2]=z;
   rock.axes[0]=ax;rock.axes[1]=ay;rock.axes[2]=az;rock.axes[3]=bx;rock.axes[4]=by;rock.axes[5]=bz;
   rock.axes[6]=cx;rock.axes[7]=cy;rock.axes[8]=cz;
  },
  spark(strength){sparks.strength=strength;},
  knot(index,value){sparks.points[index]=value;},
  field(slot,id,px,py,pz,ax,ay,az,bx,by,bz,cx,cy,cz,radius,reachable){
   const row=fieldPool[slot]??={center:new Float64Array(3),axes:new Float32Array(9)};
   row.id=id;row.radius=radius;row.reachable=reachable;
   row.center[0]=px;row.center[1]=py;row.center[2]=pz;
   row.axes[0]=ax;row.axes[1]=ay;row.axes[2]=az;row.axes[3]=bx;row.axes[4]=by;row.axes[5]=bz;
   row.axes[6]=cx;row.axes[7]=cy;row.axes[8]=cz;
   fieldRows.push(row);
  },
 },debris_asset_buffer:{
  word(at){return assetData.getInt32(at,true);},
  coordinate(at){return assetData.getFloat32(at,true);},
  index(at){return assetData.getUint16(at,true);},
  mesh(id,vertexStart,vertexLength,indexStart,indexLength){
   const bytes=assetData.buffer;
   assetMeshes.set(id,{verts:new Float32Array(bytes,vertexStart,vertexLength),indices:new Uint16Array(bytes,indexStart,indexLength)});
  },
 },apollo_upload_graph:{
  count(op){return (op===0?assetGraph.images:assetGraph.nodes)?.length??0;},
  fact(op,index,slot,lane){
   const json=assetGraph;
   if(op===0)return indexWire(json.nodes?.[index]?.mesh,lane);
   if(op===1)return indexWire(json.nodes?.[index]?.skin,lane);
   if(op===2)return indexWire(json.meshes?.[index]?.primitives?.length,lane);
   if(op===3)return indexWire(json.meshes?.[index]?.primitives?.[slot]?.material,lane);
   if(op===4)return indexWire(json.meshes?.[index]?.primitives?.[slot]?.indices,lane);
   if(op===6)return indexWire(json.accessors?.[index]?.componentType,lane);
   if(op===7)return indexWire(json.scene,lane);
   if(op===8)return indexWire(json.scenes?.[index]?.nodes?.length,lane);
   if(op===9)return indexWire(json.meshes?.[index]?.primitives?.[slot]?.mode,lane);
   if(op===10)return indexWire(json.scenes?.[index]?.nodes?.[slot],lane);
   throw Error("Unknown native glTF graph fact.");
  },
  node_name(index){name=assetGraph.nodes[index].name??"";return name.length;},
  apple_node_fact(index,field){
   const node=assetGraph.nodes[index];
   if(field===0)return rawShape(node.children,true);
   if(field===1)return Number(node.matrix!==undefined);
   appleNode=[node.rotation,node.scale,node.translation];
   return rawShape(appleNode[field-2],false);
  },
  accessor(mesh,primitive,address,length,lane){
   const key=graphText.decode(new Uint8Array(policy.memory.buffer,address,length));
   return indexWire(assetGraph.meshes[mesh].primitives[primitive].attributes?.[key],lane);
  },
  color_status(material,lane){
   const factor=materialPBR(assetGraph,material)?.baseColorFactor;
   return lane<0?Number(factor!=null):Number(Array.isArray(factor)&&Number.isFinite(factor[lane]));
  },
  color_fact(material,lane){
   const value=materialPBR(assetGraph,material)?.baseColorFactor?.[lane];
   // Only a valid color lane is requested; reject a broken receipt rather than sending nonfinite data.
   if(!Number.isFinite(value))throw Error("Invalid native glTF color fact.");
   return value;
  },
  image(index){stockUpload.images.push(index);},
  part(flags,image,accessor,format,sleeveJoints,sleeveWeights,...color){
   activePrimitive={flags,image,accessor,format,sleeveJoints,sleeveWeights,color,attributes:[]};
   stockUpload.primitives.push(activePrimitive);
  },
  vertex(slot,accessor,width,format,integer){activePrimitive.attributes.push({slot,accessor,width,format,integer});},
  apple_part(position,normals,uv,accessor,format,texture,painted,...shade){
   stockUpload.primitives.push({position,normals,uv,accessor,format,texture,painted,shade});
  },
 },glb_material_browser:{
  fact(op,index,lane){return materialFacts(op,index,lane);},
  attribute(slot,p,n,width,integer){
   vertexLayout.push({slot,key:new TextDecoder().decode(new Uint8Array(policy.memory.buffer,p,n)),width,integer});
  },
  white_pixel(p,n){whitePixel=new Uint8Array(policy.memory.buffer,p,n).slice();},
 },apple_packed_browser:{
  input(pointer,start,length){new Uint8Array(policy.memory.buffer,pointer,length).set(new Uint8Array(packedInput,start,length));},
  output(pointer,length,tag){
   const Type={5121:Uint8Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[tag];
   packedOutput=new Type(policy.memory.buffer,pointer,length).slice();
  }
 },apple_image_input:{source:at=>appleImages[at].texture},apple_asset_buffer:{
  node_finite(which,index){return Number(Number.isFinite(appleNode[which]?.[index]));},
  node_value(which,index){
   const n=appleNode[which][index];
   if(!Number.isFinite(n))throw Error("Invalid native glTF transform lane.");
   return n;
  },
  triangle_index(index){return appleIndices[index];},
  position_words(part){return appleParts[part].pos.length;},
  read(part,index,axis){return appleParts[part].pos[index*3+axis];},
  write(part,index,x,y,z){
   const pos=appleParts[part].pos,at=index*3;
   pos[at]=x;pos[at+1]=y;pos[at+2]=z;
  },
 },apollo_equipment_view:{
  gear_source(p){matrixLane(p).set(equipment.gear);},
  pivot_source(id,p){matrixLane(p).set(equipment.controls[id].pivot);},
  effect(slot,p){equipment.palette.set(matrixLane(p),slot*16);},
  mount_effect(id,p){equipment.controls[id].mount=Array.from(matrixLane(p));},
 },apollo_hierarchy_input:{
  root(i){return index(hierarchy.roots[i]);},
  required_at(i){return index(hierarchy.required[i]);},
  child_count(n){const children=hierarchy.nodes[n]?.children;return children===undefined?0:Array.isArray(children)?children.length:-1;},
  child(n,i){return index(hierarchy.nodes[n].children[i]);},
  row_of(n){return hierarchy.rows[n];},
  node_at(i){return hierarchy.order[i];},
  parent(n){return hierarchy.parents[n];},
  retry_child(n){return hierarchy.cursors[n];},
  end_row(n){return hierarchy.ends[n];},
  entered(n,parent,row){hierarchy.rows[n]=row;hierarchy.order[row]=n;hierarchy.parents[n]=parent;},
  advanced(n,i){hierarchy.cursors[n]=i;},
  completed(n,row){hierarchy.ends[n]=row;},
  root_matrix(p){matrixLane(p).set(hierarchy.base);},
  world_matrix(n,p){matrixLane(p).set(hierarchy.world[n]);},
  local_matrix(n,p){matrixLane(p).set(hierarchy.locals[n]);},
  publish(n,p){
   const from=matrixLane(p),target=hierarchy.world[n];
   for(let i=0;i<16;i++)target[i]=from[i];
  },
 },apollo_palette_view:{
  banks(...values){paletteBases=values;},
  source_joint(index,worldAddress,inverseAddress,lanes){
   const mem=policy.memory.buffer;
   new Float64Array(mem,worldAddress,lanes).set(skinPorts.joints[skinPorts.order[index]]);
   new Float64Array(mem,inverseAddress,lanes).set(skinPorts.bind[index]);
  },
  skin_packet(address,lanes){skinPorts.output.set(new Float32Array(policy.memory.buffer,address,lanes));},
 },apollo_asset_buffer:{
  word(i){return assetData.getInt32(i>>>0,true);},
  latin(i){return name.charCodeAt(i);},
  hash_byte(i){return bodyHash[i];},
  joint(i){return arms[joints[i]]??0;},
  weight(i){return weights[i];},
  vertex(i,yes){covered[i]=yes;},
  triangle_index(i){return triangles[i];},
  covered(i){return covered[i]??0;},
  keep(a,b,c){kept[keptLength++]=a;kept[keptLength++]=b;kept[keptLength++]=c;},
 },apple_frame_view:{
  opening(x,y,z,c,s){
   apple.center[0]=x;apple.center[1]=y;apple.center[2]=z;
   apple.rigid=0;apple.reachable=0;apple.spin[0]=c;apple.spin[1]=s;
  },
  rigid(x,y,z,ax,ay,az,bx,by,bz,cx,cy,cz,ready){
   apple.center[0]=x;apple.center[1]=y;apple.center[2]=z;
   apple.rigid=1;apple.reachable=ready;
   apple.axes[0]=ax;apple.axes[1]=ay;apple.axes[2]=az;apple.axes[3]=bx;apple.axes[4]=by;apple.axes[5]=bz;
   apple.axes[6]=cx;apple.axes[7]=cy;apple.axes[8]=cz;
  },
 },cargo_presentation_view:{
  view(near,phase,fill,located,x,y,z,nx,ny,nz,spin,door,glow,ready,scan){
   cargo.position[0]=x;cargo.position[1]=y;cargo.position[2]=z;
   cargo.axis[0]=nx;cargo.axis[1]=ny;cargo.axis[2]=nz;
   cargo.near=near;cargo.phase=phase;cargo.fill=fill;cargo.located=located;cargo.spin=spin;cargo.door=door;cargo.glow=glow;cargo.ready=ready;cargo.scan=scan;
  }
 }});
 const policy=instance.exports;
 policy._start();
 earthPages=new Int32Array(policy.earth_tile_raster(1,1));
 policy.earth_tile_pages();
 const earth={raster:policy.earth_tile_raster,side:policy.earth_tile_mip_side,pages:earthPages,update(ids){for(const [i,id] of ids.entries())policy.earth_tile_wanted(i,id);},
  current:policy.earth_tile_current,upload:policy.earth_tile_upload,uploadResult:policy.earth_tile_upload_result,uploadCommitted:policy.earth_tile_upload_committed,finish:policy.earth_tile_finish,version:policy.earth_tile_version,uniform:policy.earth_tile_uniform,
  next(now){earthRequest=null;policy.earth_tile_next(now);return earthRequest;}};
 const rawShape=(value,allowEmpty)=>policy.glb_shape_fact(value!==undefined,Array.isArray(value),Array.isArray(value)?value.length:0,allowEmpty);
 function plannedUpload(json,exportName){
  assetGraph=json;stockUpload={images:[],primitives:[]};
  materialFacts=(op,index,lane)=>materialProbe(json,null,op,index,lane);
  try{
   if(!policy[exportName]()||!stockUpload.primitives.length)throw Error("Invalid or empty WOSY glTF upload plan.");
   return stockUpload;
  }finally{assetGraph=null;stockUpload=null;activePrimitive=null;materialFacts=null;name=null;appleNode=null;}
 }
 return {poses,cargo,ephemera,apple,earth,
 sceneVisibility:policy.scene_visibility,sceneContactMask:policy.scene_contact_mask,
 plaqueDismissal:policy.scene_plaque_dismissal,
 waypoint(...fields){policy.relay_waypoint(...fields);return waypointRow;},
 decodeDebris(bytes){
  assetData=new DataView(bytes);assetMeshes=new Map();
  try{
   const status=policy.debris_decode(bytes.byteLength);
   if(status!==1)throw Error("Invalid relay debris asset ("+status+").");
   return assetMeshes;
  }finally{assetData=null;assetMeshes=null;}
 },inspectApple(bytes){
  assetData=new DataView(bytes);
  try{
   const length=policy.apple_glb_header(bytes.byteLength);
   if(length<0)throw Error("Invalid apple GLB.");
   return {length,offset:policy.apple_glb_section(bytes.byteLength,length,0),base:policy.apple_glb_section(bytes.byteLength,length,1),bin:policy.apple_glb_section(bytes.byteLength,length,2)};
  }finally{assetData=null;}
 },applePolicy:policy.apple_asset_policy,appleAssetView:policy.apple_glb_view,appleAssetAccessor:policy.apple_glb_accessor,
 appleStart:policy.apple_embedded_start,appleAccessorLane:policy.apple_accessor_lane,applePrimitive:policy.apple_glb_primitive,appleAccessShape:policy.apple_glb_shape,
 appleNode(count,n){
  appleNode=[n?.rotation,n?.scale,n?.translation];
  const shape=(v,allowEmpty)=>policy.glb_shape_fact(v!==undefined,Array.isArray(v),v?.length,allowEmpty);
  try{return !!policy.apple_glb_node(count,policy.glb_mesh_fact(Number.isFinite(n?.mesh)?n.mesh:-1),shape(n?.children,true),n?.matrix!==undefined,...appleNode.map(v=>shape(v,false)));}
  finally{appleNode=null;}
 },
 appleAttributes(pos,normal,uv,indices){
  appleIndices=indices;
  try{return !!policy.apple_glb_attributes(pos.length,normal.length,uv.length,indices.length,
   pos instanceof Float32Array&&normal instanceof Float32Array&&uv instanceof Float32Array,
   indices instanceof Uint8Array||indices instanceof Uint16Array||indices instanceof Uint32Array);}
  finally{appleIndices=null;}
 },
 appleImageRequest(parts,index){
  appleImages=parts;
  try{return policy.apple_image_request(index,parts.length);}
  finally{appleImages=null;}
 },
 stockUploadPlan:json=>plannedUpload(json,"apollo_upload_plan"),
 appleUploadPlan:json=>plannedUpload(json,"apple_upload_plan"),
 materialImage(json,part,kind){
  materialFacts=(op,index,lane)=>materialProbe(json,part,op,index,lane);
  try{
   const image=policy.glb_material_image(kind,part.material!==undefined);
   if(image===-2)throw Error("Invalid glTF material texture linkage.");
   return image;
  }finally{materialFacts=null;}
 },
 appleLayout(){
  const count=policy.apple_vertex_layout(-1,0);
  return Array.from({length:count},(_,slot)=>({slot:policy.apple_vertex_layout(slot,0),width:policy.apple_vertex_layout(slot,1),type:policy.apple_vertex_layout(slot,2)}));
 },
 appleMaterial(image){
  return {texture:policy.apple_material_binding(image,0),painted:policy.apple_material_binding(image,1)};
 },
 apolloVertexLayout(){
  vertexLayout=[];
  try{policy.apollo_vertex_layout(0);return vertexLayout;}
  finally{vertexLayout=null;}
 },
 whitePixel(){
  whitePixel=null;policy.apple_white_pixel();
  if(!whitePixel)throw Error("Missing WOSY untextured texel.");
  return whitePixel;
 },
 indexFormat:policy.glb_index_format,
 materialTint:factor=>[0,1,2,3].map(lane=>policy.glb_color_channel(factor!=null,factor==null?0:glbRequiredNumber(factor[lane]))),
 glbScene:policy.glb_scene,apolloLocalSource:policy.apollo_local_source,
 glbArity:entry=>named(entry,policy.glb_arity),
 appleDecodedAccessor(bytes,...fields){
  packedInput=bytes;packedOutput=null;
  try{
   if(!policy.apple_decode_accessor(...fields)||!packedOutput)throw Error("Invalid apple accessor range.");
   return packedOutput;
  }finally{packedInput=null;packedOutput=null;}
 },
 appleBlankUV(lanes){
  packedOutput=null;
  try{
   if(!policy.apple_blank_uv(lanes)||!packedOutput)throw Error("Invalid apple UV extent.");
   return packedOutput;
  }finally{packedOutput=null;}
 },
 appleCheckedAccessor:policy.apple_checked_accessor,appleUvSpan:policy.apple_uv_span,
 apolloCheckedAccessor:policy.apollo_checked_accessor,apolloImageStart:policy.apollo_image_start,
 apolloMatrixCount:policy.apollo_matrix_count,apolloMatrixLane:policy.apollo_matrix_lane,
 apolloMesh:entry=>named(entry,policy.apollo_mesh_flags),
 apolloGloveJoint:(entry,mmu)=>named(entry,policy.apollo_glove_joint,mmu),
 apolloStock(digest){
  bodyHash=digest?new Uint8Array(digest):null;
  try{return !!policy.apollo_stock_hash(bodyHash?.length??0);}
  finally{bodyHash=null;}
 },
 apolloEquipment(palette,frame,gear,controls){
  equipment={palette,gear,controls};
  try{return {plume:policy.apollo_equipment(frame[23],frame[24],frame[25]),controls};}
  finally{equipment=null;}
 },
 apolloHierarchy(nodes,roots,locals,required){
  const world=Array.from({length:nodes.length},()=>Array(16).fill(0));
  const fresh=()=>new Int32Array(nodes.length);
  const table={nodes,roots,locals,required,world,rows:fresh().fill(-1),order:fresh(),
   parents:fresh(),cursors:fresh(),ends:fresh(),base:null};
  const call=(fn,...args)=>{
   hierarchy=table;
   try{return fn(...args);}
   finally{hierarchy=null;}
  };
  const count=call(policy.apollo_hierarchy_prepare,nodes.length,roots.length,required.length);
  if(count<0)throw Error("Invalid Apollo hierarchy.");
  return {world,
   solve(base){table.base=base;try{call(policy.apollo_hierarchy_apply,count);}finally{table.base=null;}},
   install(node,matrix){
    const target=world[node];
    for(let i=0;i<16;i++)target[i]=matrix[i];
    call(policy.apollo_hierarchy_descendants,node);
   }
  };
 },
 apolloSkin(bind){
  return (joints,order,output)=>{
   skinPorts={joints,order,bind,output};
   try{policy.apollo_palette_assembled();}
   finally{skinPorts=null;}
  };
 },
 apolloContainer(bytes){
  assetData=new DataView(bytes);
  try{
   const json=policy.apollo_glb_json_length(bytes.byteLength);
   if(json<0)throw Error("Invalid Apollo GLB.");
   return {json,offset:policy.apollo_glb_section(json,0),base:policy.apollo_glb_section(json,1),bin:policy.apollo_glb_section(json,2)};
  }finally{assetData=null;}
 },
 apolloNode:policy.apollo_mesh_node,apolloAccessorStart:policy.apollo_accessor_start,apolloRange:policy.apollo_byte_range,apolloAccess:policy.apollo_access,
 apolloSleeve(names,j,w,i){
  joints=j;weights=w;triangles=i;kept=new i.constructor(i.length);keptLength=0;
  covered=new Uint8Array(policy.apollo_sleeve_vertices(j.length));
  try{
   arms=Uint8Array.from(names,entry=>{
    name=typeof entry==="string"?entry:"";return policy.apollo_arm_joint(name.length);
   });
   if(!policy.apollo_sleeve(j.length,w.length,i.length))throw Error("Invalid Apollo skin weights.");
   return kept.subarray(0,keptLength);
  }finally{name=arms=joints=weights=triangles=covered=kept=null;}
 },
 normalizeApple(parts,radius){
  appleParts=parts;
  try{return !!policy.apple_normalize(parts.length,radius);}
  finally{appleParts=null;}
 },appleFrame(asset,age,radius,camera){
  return !!policy.apple_render_frame(asset,age,radius,...camera.eye,...camera.basis,...camera.roll,...camera.optics);
 },updateEphemera(active,playing,deck,kit){
  const flags=policy.relay_live_frame(active,playing,deck,kit);
  ephemera.rock=flags&1?rock:null;ephemera.sparks=flags&2?sparks:null;
  return !!(flags&4);
 },fieldFrame(visible,playing){
  fieldRows.length=0;policy.field_render_frame(visible,playing);return fieldRows;
 },prepareCargo(station,asset,playing,eye){
  return policy.cargo_render_packet(station,asset,playing,...eye);
 },packet(visible,camera,scan,rows){
  ink=rows;
  return policy.relay_parts_packet(visible,scan,...camera.eye,...camera.basis,...camera.roll,...camera.optics);
 }};
}

// Typed browser-facing Apollo ports.

export async function bindApolloHandPolicy(engine,bytes){
 let handInput,palette,shift,orientation,held,wireAddress,wireLanes,armResult,plume,shellTarget,tubePoints,tubeRadii,batchGroups,batchResult,catalogRows,catalogMaterials,catalogTube,catalogControls,catalogGroups;
 let digitRows,posePorts,gloveTags,gloveWords;
 const nameDecoder=new TextDecoder();
 const viewBasis=new Float64Array(4);
 const {instance}=await WebAssembly.instantiate(bytes,{apollo_hand_scene:engine,
 apollo_solve_view:{
  read:(...args)=>posePorts.read(...args),pose_fact:(...args)=>posePorts.poseFact(...args),joint_index(prefix,prefixLength,suffix,suffixLength){
   const memory=wasm.memory.buffer;
   return posePorts.jointIndex(nameDecoder.decode(new Uint8Array(memory,prefix,prefixLength))+nameDecoder.decode(new Uint8Array(memory,suffix,suffixLength)));
  },
  select_contact:kind=>posePorts.selectContact(kind),knuckle_count:side=>posePorts.knuckleCount(side),knuckle_row:(...args)=>posePorts.knuckleRow(...args),
  style:(...args)=>posePorts.style(...args),object_pose:(...args)=>engine.avatar_object_pose(...args),
  equipment:(...m)=>posePorts.equipment(m),
  write:(kind,joint,...m)=>posePorts.write(kind,joint,m),
  report_vector:(side,lane,...v)=>posePorts.reportVector(side,lane,v),
  report_scalar:(...args)=>posePorts.reportScalar(...args)
 },
 apollo_camera_math:{result(a,b,c,d){viewBasis[0]=a;viewBasis[1]=b;viewBasis[2]=c;viewBasis[3]=d;}},
 apollo_glove_view:{
  tag(i){return gloveTags[i];},
  words(side,a,b,c){gloveWords[side]=new Uint32Array([a,b,c]);},
 },
 apollo_digit_input:{sample(row,index){return digitRows[row][index];}},
 apollo_body_catalog:{
  control(side,part,lane){const {stem,handle}=catalogControls[side];return [stem,handle][part][lane];},
  material(i,a,b,c,d){catalogMaterials[i]=[a,b,c,d];},
  group_field(i,lane){return catalogGroups[i][lane];},
  group_create(i,j,m,f,d){catalogGroups[i]=[j,m,f,d,catalogMaterials[m]];},
  ellipsoid(j,m,f,d,x,y,z,a,b,c,group){catalogRows.push(["shell",j,[x,y,z],a,b,c,catalogMaterials[m],f,d,group]);},
  bevel(j,m,f,x,y,z,a,b,c,r,group){catalogRows.push(["box",j,[x,y,z],[a,b,c],catalogMaterials[m],f,r,group]);},
  tube_begin(j,m,f,s,c,group){catalogTube=["tube",j,[],[],catalogMaterials[m],f,s,Boolean(c),group];},
  tube_point(x,y,z,r){catalogTube[2].push([x,y,z]);catalogTube[3].push(r);},
  tube_end(){catalogRows.push(catalogTube);catalogTube=null;},
 },apollo_batch_view:{
  info(i,field){
   const g=batchGroups[i];
   if(field===0)return g.first;
   if(field===1)return g.detail;
   if(field===2)return g.buf.length;
   return g.joint;
  },
  lane(g,address){return batchGroups[g].buf[address];},
  material(g,lane){return batchGroups[g].color[lane];},
  vertices(vertexAddress,vertexLanes,jointAddress,jointLanes){
   const memory=wasm.memory.buffer;
   batchResult.vertices=new Float32Array(memory,vertexAddress,vertexLanes).slice();
   batchResult.joints=new Uint8Array(memory,jointAddress,jointLanes).slice();
  },
  index(i){batchResult.indices.push(i);},
  packed_elements(pointer,count){batchResult.elements=new Uint16Array(wasm.memory.buffer,pointer,count).slice();},
  range_span(...r){batchResult.ranges.push(r);},
  counts(len,nearCount,closeCount,packed){Object.assign(batchResult,{len,nearCount,closeCount,packed});},
 },apollo_shell_view:{
  vertex(x,y,z,a,b,c){shellTarget.push(x,y,z,a,b,c);},
  tube_input(i,lane){return lane===3?tubeRadii[i]:tubePoints[i][lane];},
 },apollo_plume_view:{
  mesh(p,n,count){plume={span:new Float32Array(wasm.memory.buffer,p,n).slice(),count};},
 },apollo_arm_view:{
  wire(p,n){if(n!==64)throw Error("Invalid Apollo arm packet");wireAddress=p;wireLanes=n;},
  vector(x,y,z){armResult=[x,y,z];},
  matrix(...values){armResult=values;},
 },apollo_hand_input:{
  field(g,i){return handInput[g][i];}
 },wasi_snapshot_preview1:{proc_exit(code){throw Error("Apollo hand presentation exited: "+code);}},apollo_hand_view:{
  joint(offset,...values){palette.set(values,offset);},
  shift(x,y,z){shift=[x,y,z];},
  basis(ax,ay,az,bx,by,bz){orientation=[[ax,ay,az],[bx,by,bz]];},
  motion(x,y,z,a,b,c,closure,weight,phase){held={wrist:[x,y,z],palm:[a,b,c],closure,weight,phase};},
  debris(x,y,z,weight){held={target:[x,y,z],weight};},
  grip(hx,hy,hz,x,y,z,px,py,pz,weight,closure,phase){
   held={handle:[hx,hy,hz],wrist:[x,y,z],palm:[px,py,pz],weight,closure,phase};
  }
 }});
 const wasm=instance.exports;wasm._start();wasm.arm_wire();
 const armWire=()=>new Float64Array(wasm.memory.buffer,wireAddress,wireLanes);
 function receiveCatalog(emit,sink,controls){
  const rows=catalogRows=[],groups=catalogGroups=[];catalogMaterials=[];catalogControls=controls;
  try{emit();}finally{catalogRows=null;catalogMaterials=null;catalogTube=null;catalogControls=null;catalogGroups=null;}
  for(const [i,[joint,,first,detail,color]] of groups.entries())sink.group?.(i,joint,first,detail,color);
  for(const [kind,...args] of rows)sink[kind](...args);
 }
 function call(fn,id,a,b,c,d,p=0,q=0,r=0){
  const wire=armWire();
  if(a)wire.set(a,0);if(b)wire.set(b,16);if(c)wire.set(c,32);if(d)wire.set(d,48);
  fn(id,p,q,r);
  return armResult;
 }
 const vec=(...args)=>call(wasm.arm_vector,...args),mat=(...args)=>call(wasm.arm_matrix,...args);
 const v=(id,a,b,p)=>vec(id,a,b,null,null,p);
 const measure=(id,a,b,c)=>{const wire=armWire();wire.set(a,0);wire.set(b,16);if(c)wire.set(c,32);return wasm.arm_measure(id);};
 return {
  solvePose(ports,target,stock,contact,wrist,forward,count){
   posePorts=ports;palette=target;
   try{return wasm.suit_solve(stock,contact,wrist,forward,count);}
   finally{posePorts=null;palette=null;}
  },
  cameraBasis(heading,tilt){wasm.suit_camera_basis(heading,tilt);return viewBasis;},
  legSteps(){return Array.from({length:wasm.suit_leg_step(-1,0)},(_,step)=>[0,1,2,3].map(lane=>wasm.suit_leg_step(step,lane)));},
  helmetAnchor(){return [0,1,2,3].map(wasm.suit_helmet_anchor);},
  plumeMesh(){wasm.plume_mesh();return plume.span;},
  plumeMeshReceipt(){wasm.plume_mesh();return plume;},
  shellInto(target,joint,center,rx,ry,rz){
   shellTarget=target;
   try{wasm.suit_shell(joint,...center,rx,ry,rz);}finally{shellTarget=null;}
  },
  boxInto(target,center,half,r){
   shellTarget=target;
   try{wasm.suit_box(...center,...half,r);}finally{shellTarget=null;}
  },
  tubeInto(target,points,radii,sides,caps){
   shellTarget=target;tubePoints=points;tubeRadii=radii;
   try{wasm.suit_tube(points.length,sides,caps);}finally{shellTarget=null;tubePoints=null;tubeRadii=null;}
  },
  suitVertexBindings(){
   const size=wasm.suit_vertex_binding(-1,0);
   return Array.from({length:size},(_,row)=>Array.from({length:6},(_,lane)=>wasm.suit_vertex_binding(row,lane)));
  },
  packSuit(groups){
   batchGroups=groups;
   batchResult={vertices:[],joints:[],indices:[],ranges:[]};
   try{
    if(!wasm.suit_batch(groups.length))throw Error("Suit mesh index budget exceeded");
    return batchResult;
   }finally{batchGroups=null;batchResult=null;}
  },
  bodyCatalog:sink=>receiveCatalog(wasm.suit_body_catalog,sink),
  equipmentCatalog:(sink,controls)=>receiveCatalog(wasm.suit_equipment_catalog,sink,controls),
  rigControl:wasm.suit_rig_control, rigDefault:wasm.suit_rig_default,
  suitDirection:wasm.suit_direction, reachStep:wasm.suit_reach_step,
  refitStep:wasm.suit_refit_step,
  armSteps:path=>Array.from({length:wasm.suit_arm_step(path,-1)},(_,step)=>wasm.suit_arm_step(path,step)),
  poseChoice:wasm.suit_pose_choice, poseBlend:wasm.suit_pose_blend,
  wristRoute:wasm.suit_wrist_route, armExtent:wasm.suit_arm_extent, poseBinding:wasm.suit_pose_binding,contactOption:wasm.suit_contact_option,directionPresent:wasm.suit_direction_present,
  skeletonSize:wasm.suit_skeleton_size,jointRoute:wasm.suit_joint_route,
  gloveMasks(stock,tags){
   gloveTags=tags;gloveWords=[];
   try{wasm.suit_glove_masks(stock,tags?.length??0);return gloveWords;}
   finally{gloveTags=undefined;gloveWords=undefined;}
  },
  helmetPaletteBound:wasm.suit_helmet_palette_bound,
  paletteFloats:wasm.suit_palette_floats,
  pressureGrip:(stock,flags)=>[0,1].map(lane=>wasm.suit_grip_lane(stock,flags,lane)),
  suitPass:{defaults:()=>Array.from({length:7},(_,i)=>wasm.suit_draw_defaults(i)),flags:wasm.suit_frame_flags,seatMode:wasm.suit_seat_mode,equip:wasm.suit_add_equipment,plumes:wasm.suit_plume_joints,grip:wasm.suit_active_grip,cull:wasm.suit_cull,mode:wasm.suit_pass_mode,mesh:wasm.suit_pass_mesh,range:wasm.suit_detail_range,baked:wasm.suit_baked_span,bakedBytes:wasm.suit_baked_bytes,unlitEarth:()=>Float32Array.from([0,1,2,3],wasm.suit_unlit_earth),plume:wasm.suit_show_plume},
  arm:{
   affine(...values){wasm.arm_affine(...values);return armResult;},
   carryTarget(rest,object,debris){
    const wire=armWire();
    wire.set(rest,0);
    if(object)wire.set(object.wrist,16);
    if(debris)wire.set(debris.target,32);
    wasm.avatar_carry_target(Boolean(object),Boolean(debris),object?.weight??0,debris?.weight??0);
    return armResult;
   },
   carryDirection(controller,object,rail,railActive,railWeight){
    const wire=armWire();
    wire.set(controller,0);
    if(object)wire.set(object.palm,16);
    if(railActive)wire.set(rail,32);
    wasm.avatar_carry_direction(Boolean(object),railActive,object?.weight??0,railWeight);
    return armResult;
   },
   gripStrength:wasm.avatar_grip_strength,
   legAim(joint,child,axes,first,second){
    const wire=armWire();
    wire.set(joint,0);wire.set(child,16);
    wire.set(axes.right,32);wire.set(axes.up,35);wire.set(axes.forward,38);
    wire.set(first,48);wire.set(second,51);
    wasm.avatar_leg_aim();
    return armResult;
   },
   worldBasis(grounded,eye,{right,up,forward}){
    const wire=armWire();
    wire.set(eye,0);wire.set(right,16);wire.set(up,32);wire.set(forward,48);
    wasm.avatar_world_basis(grounded?0:1);
    return armResult;
   },
   localTRS(t=[0,0,0],q=[0,0,0,1],s=[1,1,1]){
    wasm.avatar_local_trs(...t,...q,...s);
    return armResult;
   },
   reach:wasm.arm_reach,route:wasm.arm_route,contact:wasm.pose_contact,grip:wasm.pose_grip,rail:wasm.pose_rail,
   finger:wasm.finger_bend,
   digit(tag,mounted,closure,fit,rows){
    digitRows=rows;
    try{return wasm.suit_digit_input(tag,Number(mounted),closure,fit);}finally{digitRows=null;}
   },
   object(){held=null;wasm.object_grip();return held;},
   debris(){held=null;wasm.debris_reach();return held;},
   transform:(m,p)=>vec(0,m,p),
   control:(m,handle,stem)=>vec(1,m,handle,stem),
   offset:(a,b,p)=>v(2,a,b,p), mix:(a,b,p)=>v(3,a,b,p), aimMix:(a,b,p)=>v(4,a,b,p),
   offsetPair:(a,b,c,p,q)=>vec(5,a,b,c,null,p,q),
   extend:(a,b,reach,contact,stage)=>vec(6,a,b,null,null,reach,Number(contact),stage),
   delta:(a,b)=>vec(8,a,b),
   rest:(a,b,stock)=>v(9,a,b,stock),
   shoulder:(gear,side)=>vec(10,gear,null,null,null,side),
   pole:(right,up,side,stock)=>vec(11,right,up,null,null,side,stock),
   authoredWrist:p=>vec(12,p),axis:p=>vec(13,p),
   across:(rest,rotated,spread)=>vec(7,rest,rotated,spread),
   distance:(a,b)=>measure(0,a,b),chain:(a,b,c)=>measure(1,a,b,c),
   spanError:(enabled,target,a,b,c)=>wasm.arm_span_error(enabled,...target,...a,...b,...c),
   align:(m,a,b)=>mat(0,m,a,b),twist:(m,a,angle)=>mat(1,m,a,null,null,angle),
   bend:(m,a,p,q=0,r=0)=>mat(2,m,a,null,null,p,q,r),
   aim:(a,b,up,right)=>mat(3,a,b,up,right),
   mount:(m,p,weight)=>mat(4,m,p,null,null,weight),multiply:(a,b)=>mat(5,a,b),
   collar:(m,a,target,p,q)=>mat(6,m,a,target,null,p,q),
   palm:(at,hand,up,right,alignment,rail)=>mat(7,at,hand,up,right,alignment,Number(rail)),
  },
  mmu(flags,side,bends){handInput=[flags];return wasm.mmu_thumb(flags.length,side,bends);},
  hand(out,m,c,view,rail,reach,refit=false){
   palette=out;handInput=[m,c?.center,c?.wrist,c?.up,c?.direction,view];shift=null;
   wasm.rail_hand(c!==null,rail,refit,reach,c?.theta??0,c?.radius??0,c?.progress??0);
   return shift;
  },
  roll(across,forward,swing){return wasm.rail_roll(...across,...forward,swing);},
  palm(x,forward,alignment){wasm.rail_palm(...x,...forward,alignment);return orientation;},
  ambient(side,palmDepth){held=null;wasm.ambient_grip(side,palmDepth);return held;},
  proceduralDigits(){
   return Array.from({length:wasm.procedural_digit(-1,0)},(_,i)=>[wasm.procedural_digit(i,0),wasm.procedural_digit(i,1)]);
  },
  appleCollar(side,span,chain){return wasm.apple_collar(side,span,chain);},
  railValid:wasm.rail_valid
 };
}

const vec=(row,i)=>[row[i],row[i+1],row[i+2]];

export function bindAvatarRig(instance, read, handPolicy, scenePolicy){
 const checked=(method,count,...args)=>{
  const packet=read(()=>instance[method](...args));
  if(!packet||packet.length!==count)throw Error("Invalid Wosy avatar rig packet");
  return packet;
 };
 const controlRow=(lx,ly,rx,ry,reach)=>{
  const p=checked("avatar_mmu",37,lx,ly,rx,ry,reach);
  const at=(i,fit)=>({fit,stem:vec(p,i),handle:vec(p,i+3),pivot:handPolicy.arm.affine(...p.slice(i+6,i+18))});
  return [at(0,p[36]),at(18,rigControl(4,0))];
 };
 let neutral,grasps;
 const openArticulation=[];
 const {rigControl,rigDefault}=handPolicy;
 const readDefault=(v,d)=>rigDefault(v!=null,v,d);
 return {
  equipment(palette,frame,gear){
   return scenePolicy.apolloEquipment(palette,frame,gear,this.controls(frame));
  },
  objectPose(shoulder,rest,pole,forward){
   instance.avatar_object_pose(...shoulder,...rest,...pole,...forward);
   return handPolicy.arm.object();
  },
  ambientGrip(side,palmDepth){
   return handPolicy.ambient(side,palmDepth);
  },
  handPolicy,
  debrisReach(){return handPolicy.arm.debris();},
  legPosePacket(side){return Array.from({length:13},(_,field)=>instance.eva_leg_sample(side,field));},
  apolloHandRoute(reach,phase){return rigControl(0,reach)?checked("avatar_grasp_style",2,reach,0,0,2,phase,0):[0,0];},
  neutralControls(){return neutral??=controlRow(0,0,0,0,0);},
  mmuGrasps(){
   return grasps??=(()=>{
    const p=checked("avatar_mmu_grasps",44);
    return [0,22].map(i=>({translation:vec(p,i),orientation:[...p.slice(i+3,i+7)],bends:[...p.slice(i+7,i+21)],opposition:p[i+21]}));
   })();
  },
  stationGripPacket(frame,apolloFirstRail=false){
   return checked("avatar_grip",16,frame[0],frame[1],frame[2],frame[12],frame[13],frame[14],frame[8],frame[19],handPolicy.railValid(frame[15],frame[29],apolloFirstRail,frame[19],frame[16]));
  },
  stationGripContact(p){
   if(!p[0])return null;
   const wrist=vec(p,6),direction=vec(p,9);
   return {center:vec(p,1),radius:p[4],theta:p[5],wrist,direction,up:vec(p,13),progress:p[12]};
  },
  stationGrip(frame,apolloFirstRail=false){
   return this.stationGripContact(this.stationGripPacket(frame,apolloFirstRail));
  },
  trainingWrist(rest,endpoint,up,weight){
   return vec(checked("avatar_training_wrist",3,...rest,...endpoint,...up,weight),0);
  },
  approach(rest,c,weight,releasing){
   return vec(checked("avatar_approach",3,...rest,...c.center,...c.wrist,c.progress,weight,c.radius,Number(releasing)),0);
  },
  axes(frame){
   const p=checked("avatar_facing",18,readDefault(frame[21],frame[3]),readDefault(frame[22],frame[4]),frame[3],frame[4]);
   const at=i=>({forward:vec(p,i),up:vec(p,i+3),right:vec(p,i+6)});
   return {body:at(0),head:at(9)};
  },
  controls(frame){
   return controlRow(rigDefault(Boolean(frame[33]),frame[33],0),rigDefault(Boolean(frame[34]),frame[34],0),rigDefault(Boolean(frame[35]),frame[35],0),rigDefault(Boolean(frame[36]),frame[36],0),rigDefault(Boolean(frame[8]),frame[8],0));
  },
  railArticulation(reach,spanError,registered,side,phase=0,rail=0){
   const authored=()=>{
    const p=checked("avatar_grasp_style",17,reach,spanError,Number(registered),rigControl(2,side),phase,rail);
    return {collar:p[0],collarBlend:p[1],palm:p[2],flex:[...p.slice(3,8)],heldFingerFlex:[...p.slice(8)]};
   };
   return rigControl(1,reach)?(openArticulation[side]??=authored()):authored();
  },
  elbow(shoulder,wrist,upper,fore,pole){
   const p=checked("avatar_elbow",7,...shoulder,...wrist,upper,fore,...pole);
   return {elbow:vec(p,0),wrist:vec(p,3),wristError:p[6]};
  }
 };
}

// Apollo glTF facts, mesh bindings and native draw handles.
let apollo_woven_suit_glsl1,apollo_woven_suit_glsl3,apollo_woven_suit_glsl4,apollo_woven_suit_glsl5,apollo_woven_suit_glsl6,apollo_woven_suit_glsl7,apollo_woven_suit_glsl8,apollo_woven_suit_glsl9,apollo_woven_suit_glsl2;
// GLB semantic names and lane layouts for the typed WOSY pose receipt.
const sideName=["Left","Right"];
const armDiagnostic=["shoulder","elbow","wrist","palm","requested"];
const legDiagnostic=["hip","knee","ankle","ball"];

function resolvePose(suit,frame,options,stock){
 const {rig,palette}=suit;
 const arms=[{},{}],legs=[{},{}],legPackets=[],stylePackets=[];
 let contact,controls,routeStyle,plume,helmetForward;
 const names=side=>sideName[side];
 const profile=side=>suit.mmuGrip[names(side)];
 const knuckles=side=>suit.knuckles[names(side)];
 const readers=[
  (_side,n)=>frame[n],(_side,n)=>options.wrist[n],(_side,n)=>options.gripForward[n],
  null,(side,n)=>(legPackets[side]??=rig.legPosePacket(side))[n],null,
  (side,n)=>profile(side).local[n],(side,n)=>profile(side).bends[n],
  (joint,n)=>suit.globals[joint][n],
 ];
 const contactProperty=["center","wrist","up","direction","radius","theta","progress"];
 const controlProperty=["stem","handle","fit","mount"];
 const contactSource=[
  ()=>options.contact,()=>rig.stationGrip(frame),()=>rig.stationGrip(frame,true)
 ];
 const ports={
  read(kind,side,lane){return readers[kind](side,lane);},
  jointIndex(key){
   const id=suit.names.get(key);
   if(id===undefined)throw Error("Incomplete Apollo skeleton: "+key);
   return id;
  },
  selectContact(kind){contact=contactSource[kind]();return Number(Boolean(contact));},
  poseFact(group,side,field,lane){
   if(group===0){
    if(field===7)return Number(contact.direction!=null);
    const value=contact[contactProperty[field]];
    return field<4?value?.[lane]:value;
   }
   if(group===1){
    const value=controls[side][controlProperty[field]];
    return field===2?value:value[lane];
   }
   if(group===2){
    const row=profile(side);
    return field===0?Number(Boolean(row)):field===1?row.thumb[0]:field===3?row.opposition:row.thumb[1][lane];
   }
   if(group===4)return routeStyle[field];
   const row=stylePackets[side];
   const value=row[["collar","collarBlend","palm","flex","heldFingerFlex"][field]];
   return field<3?value:value[lane];
  },
  knuckleCount(side){return knuckles(side).length;},
  knuckleRow(side,row,lane){return knuckles(side)[row][lane];},
  style(side,reach,span,registered,phase,leg){
   if(side<0){routeStyle=rig.apolloHandRoute(reach,phase);return;}
   stylePackets[side]=rig.railArticulation(reach,span,Boolean(registered),side,phase,leg);
  },
  equipment(gear){
   const result=rig.equipment(palette,frame,gear);
   plume=result.plume;
   controls=result.controls;
  },
  write(kind,joint,matrix){
   const operations=[
    ()=>suit.hierarchy.solve(matrix),
    ()=>suit.hierarchy.install(joint,matrix),
    ()=>palette.set(matrix,joint),
   ];
   operations[kind]();
  },
  reportVector(side,lane,row){
   if(side===2){helmetForward=row;return;}
   if(side<2)arms[side][armDiagnostic[lane]]=row;
   else legs[side-3][legDiagnostic[lane]]=row;
  },
  reportScalar(side,_lane,value){
   if(side<2)arms[side].error=value;
   else legs[side-3].mode=value;
  }
 };
 const option=rig.handPolicy.contactOption(options.contact!==undefined,options.contact!==null);
 const flags=rig.handPolicy.solvePose(ports,palette,stock,option,options.wrist!=null,options.gripForward!=null,frame.length);
 const pressureGrip=rig.handPolicy.pressureGrip(stock,flags);
 if(!stock)return {palette,joints:{Left:arms[0],Right:arms[1]},detailedHand:Boolean(flags&1),pressureGrip,plume};
 suit.skin(suit.globals,suit.joints,palette);
 return {palette,activeGrip:pressureGrip,pressureGrip,
  joints:{LeftLeg:legs[0],RightLeg:legs[1],Left:arms[0],Right:arms[1]},helmetForward,plume};
}

export class ApolloPose {
 constructor(asset,rig,assets){
  this.rig=rig;
  if(asset.bind.length!==rig.handPolicy.skeletonSize(1))throw Error('Unexpected Apollo skeleton');
  this.asset=asset;
  const {localTRS,axis}=rig.handPolicy.arm;
  this.skin=assets.apolloSkin(asset.bind);
  this.nodes=asset.json.nodes;
  this.local=this.nodes.map(n=>{
   const source=assets.apolloLocalSource(Boolean(n.matrix));
   return source===1?n.matrix:localTRS(n.translation,n.rotation,n.scale);
  });
  this.names=new Map(this.nodes.map((n,i)=>[n.name,i]));
  this.joints=asset.json.skins[0].joints;
  this.hierarchy=assets.apolloHierarchy(this.nodes,asset.json.scenes[assets.glbScene(Boolean(asset.json.scene),asset.json.scene)].nodes,this.local,this.joints);
  this.globals=this.hierarchy.world;
  this.palette=new Float32Array(rig.handPolicy.paletteFloats());
  const mmuProfiles=rig.mmuGrasps();
  const flags=this.joints.map(node=>assets.apolloGloveJoint(this.nodes[node].name,true));
  this.mmuGrip=Object.fromEntries(['Left','Right'].map((side,i)=>{
   const g=mmuProfiles[i],skin=rig.handPolicy.mmu(flags,i,g.bends.length),inverse=asset.bind[skin];
   if(!inverse)throw Error("Apollo MMU thumb joint missing: "+side);
   const jointAxis=axis(inverse.slice(4,7));
   if(!rig.handPolicy.directionPresent(...jointAxis))throw Error("Apollo MMU thumb axis missing: "+side);
   return [side,{...g,local:localTRS(g.translation,g.orientation),thumb:[this.joints[skin],jointAxis]}];
  }));
  this.gloveMasks=rig.handPolicy.gloveMasks(1,flags);
  this.knuckles={Left:[],Right:[]};
  this.joints.forEach((node,ib)=>{
   const tag=flags[ib],route=rig.handPolicy.jointRoute,side=route(0,tag,ib);
   if(side<0)return;
   if(!route(1,tag,ib))return;
   const inv=asset.bind[ib];
   this.knuckles[side?'Right':'Left'].push([node,tag,...axis(inv.slice(0,3))]);
  });
 }
 solve(frame,options={}){return resolvePose(this,frame,options,true);}
}

function glbRequiredNumber(value){
 if(!Number.isFinite(value))throw Error("Invalid native glTF numeric fact.");
 return value;
}
// Zero is the unused payload of an explicitly absent optional field, not a default policy.
const glbOptionalNumber=value=>value==null?0:glbRequiredNumber(value);
const components={5121:Uint8Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array};
export function openApolloGLB(bytes,assets){
 const {json:jsonBytes,offset:jsonOffset,base,bin}=assets.apolloContainer(bytes);
 const json=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,jsonOffset,jsonBytes)));
 function accessor(i){
  const a=json.accessors[i],v=json.bufferViews[a.bufferView],C=components[a.componentType],size=assets.glbArity(a.type);
  if(!C||!size)throw Error("Invalid Apollo GLB accessor type.");
  const facts=[base,bin,v.byteOffset!=null,glbOptionalNumber(v.byteOffset),glbRequiredNumber(v.byteLength),
   a.byteOffset!=null,glbOptionalNumber(a.byteOffset),v.byteStride!=null,glbOptionalNumber(v.byteStride),glbRequiredNumber(a.count),size,glbRequiredNumber(a.componentType)];
  const address=assets.apolloCheckedAccessor(0,...facts);
  if(address<0)throw Error("Invalid Apollo GLB accessor.");
  return new C(bytes,address,assets.apolloCheckedAccessor(1,...facts));
 }
 const ibm=accessor(json.skins[0].inverseBindMatrices);
 const bind=Array.from({length:assets.apolloMatrixCount(ibm.length)},
  (_,i)=>ibm.subarray(assets.apolloMatrixLane(i,0),assets.apolloMatrixLane(i,1)));
 function image(i){
  const a=json.images[i],v=json.bufferViews[a.bufferView];
  const address=assets.apolloImageStart(base,bin,v.byteOffset!=null,glbOptionalNumber(v.byteOffset),glbRequiredNumber(v.byteLength));
  if(address<0)throw Error("Invalid Apollo GLB image.");
  return new Blob([new Uint8Array(bytes,address,v.byteLength)],{type:a.mimeType});
 }
 return {json,bind,image,accessor};
}

const apolloVertex=()=>apollo_woven_suit_glsl1;
const fragment=sunVisibility=>composeShader(apollo_woven_suit_glsl2,(sunVisibility?composeShader(apollo_woven_suit_glsl3,sunVisibility):""),(sunVisibility?apollo_woven_suit_glsl4:""),(sunVisibility?apollo_woven_suit_glsl5:""),(sunVisibility?apollo_woven_suit_glsl6:apollo_woven_suit_glsl7),(sunVisibility?apollo_woven_suit_glsl8:""),(sunVisibility?apollo_woven_suit_glsl9:""));
function program(gl,sunVisibility){
 const p=gl.createProgram();
 for(const [kind,src] of [[gl.VERTEX_SHADER,apolloVertex()],[gl.FRAGMENT_SHADER,fragment(sunVisibility)]]){
  const s=gl.createShader(kind);gl.shaderSource(s,src);gl.compileShader(s);
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
  gl.attachShader(p,s);gl.deleteShader(s);
 }
 gl.linkProgram(p);
 if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
 return p;
}
function requireApolloGraphics(gl,body){
 const code=gl.getError();
 if(gl.isContextLost()||code!==gl.NO_ERROR)throw Error("Apollo WebGL initialization failed ("+code+").");
 return body;
}
export async function loadApolloBody(gl,url,rig,sunVisibility,assets){
 const response=await fetch(url);
 if(!response.ok)throw Error('Apollo mesh: '+response.status);
 const raw=await response.arrayBuffer();
 // The Wosy eye registration belongs only to this exact original skin.
 const hash=await globalThis.crypto.subtle.digest("SHA-256",raw);
 if(!assets.apolloStock(hash))throw Error("Unexpected Apollo suit asset.");
 const asset=openApolloGLB(raw,assets), pose=new ApolloPose(asset,rig,assets);
 const plan=assets.stockUploadPlan(asset.json),textures=new Map([[-1,null]]);
 const TEX=8;
 for(const i of plan.images){
  const pixels=await createImageBitmap(asset.image(i),{colorSpaceConversion:'none'});
  const tex=gl.createTexture();
  gl.activeTexture(gl.TEXTURE0+TEX);gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.SRGB8_ALPHA8,gl.RGBA,gl.UNSIGNED_BYTE,pixels);pixels.close();
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.generateMipmap(gl.TEXTURE_2D);
  textures.set(i,tex);
 }
 const meshes=[];
 for(const part of plan.primitives){
  const vao=gl.createVertexArray();gl.bindVertexArray(vao);
  for(const {slot,accessor,width,format,integer} of part.attributes){
   const data=asset.accessor(accessor);
   gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
   gl.enableVertexAttribArray(slot);
   if(integer)gl.vertexAttribIPointer(slot,width,format,0,0);
   else gl.vertexAttribPointer(slot,width,format,false,0,0);
  }
  const indices=asset.accessor(part.accessor);
  const elements=gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,elements);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
  let nearElements=null,nearCount=0;
  if(part.sleeveJoints>=0){
   const names=asset.json.skins[0].joints.map(i=>asset.json.nodes[i].name);
   const sleeve=assets.apolloSleeve(names,asset.accessor(part.sleeveJoints),asset.accessor(part.sleeveWeights),indices);
   nearElements=gl.createBuffer();nearCount=sleeve.length;
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,nearElements);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,sleeve,gl.STATIC_DRAW);
  }
  if(!textures.has(part.image))throw Error("WOSY Apollo upload plan refers to a missing native texture.");
  meshes.push({flags:part.flags,vao,first:!!(part.flags&1),elements,nearElements,nearCount,len:indices.length,
   kind:part.format,tex:textures.get(part.image),color:part.color});
 }
 if(!meshes.length)throw Error("Missing Apollo suit meshes.");
 return requireApolloGraphics(gl,renderAvatar(gl,pose,meshes,false,sunVisibility,true));
}

function renderAvatar(gl,pose,meshes,hasEquipment=false,sunVisibility,stock=false){
 const p=program(gl,sunVisibility);
 const U=Object.fromEntries(['eye','basis','optics','roll','depthClip','sunDirection','firstPerson','stockEyeSeat','plume','interiorOptic','helmetInteriorPart','helmetForward','stockVisorCenter','baseColor','baked','mapped','albedo','pressureFabric','activeGrip','leftPressureGlove','rightPressureGlove'].map(n=>[n,gl.getUniformLocation(p,n)]));
 const S=sunVisibility?Object.fromEntries(['stationSun','sunMap','detailedShadow','earthLighting'].map(n=>[n,gl.getUniformLocation(p,n)])):null;
 const gloveMasks=pose.gloveMasks;
 gl.useProgram(p);
 gl.uniform3uiv(U.leftPressureGlove,gloveMasks[0]);gl.uniform3uiv(U.rightPressureGlove,gloveMasks[1]);
 const pass=pose.rig.handPolicy.suitPass,unlitEarth=pass.unlitEarth();
 const UBO=3, TEX=8, palette=gl.createBuffer();
 gl.uniformBlockBinding(p,gl.getUniformBlockIndex(p,'ApolloJoints'),UBO);
 gl.bindBuffer(gl.UNIFORM_BUFFER,palette);gl.bufferData(gl.UNIFORM_BUFFER,pose.palette.byteLength,gl.DYNAMIC_DRAW);
 if(pass.equip(hasEquipment))meshes.push(...rigidMesh(gl,pose.rig.handPolicy,createEquipment(pose.rig.neutralControls(),pose.rig.handPolicy)));
 const plume=createPlume(gl,pose.rig.handPolicy.plumeMeshReceipt());
 const defaults=pass.defaults(),sun=defaults.slice(0,3),rollBasis=defaults.slice(3,5),clip=defaults.slice(5);
 const plumes=Array.from({length:pass.plumes(-1)},(_,i)=>({...plume,joint:pass.plumes(i)}));
 gl.bindVertexArray(null);
 let last=null,visor=null;
 return {
  stockEyeSeat:stock,
  draw(frame,{camera, optics, thirdPerson=false, sunDirection=sun, roll=rollBasis,stationSun=false,earthLighting,shadowDetail=false,depthClip=clip,...opts}){
   last=pose.solve(frame,opts);visor=null;
   gl.useProgram(p);gl.uniform3fv(U.eye,camera.eye);
   const mode=pass.seatMode(thirdPerson,Boolean(opts.cameraTransfer),stock,frame[32]),flags=pass.flags(mode);
   gl.uniform2f(U.activeGrip,pass.grip(mode,last.pressureGrip[0]),pass.grip(mode,last.pressureGrip[1]));
   if(S){
    gl.uniform1i(S.sunMap,2);
    gl.uniform1i(S.stationSun,Number(stationSun));
    if(stationSun){
     gl.uniform1i(S.detailedShadow,Number(shadowDetail));
     gl.uniform4fv(S.earthLighting,earthLighting??unlitEarth);
    }
   }
   const basis=pose.rig.handPolicy.cameraBasis(camera.yaw,camera.pitch);
   gl.uniform4f(U.basis,basis[0],basis[1],basis[2],basis[3]);
   gl.uniform2fv(U.depthClip,depthClip);gl.uniform2fv(U.optics,optics);gl.uniform2fv(U.roll,roll);gl.uniform3fv(U.sunDirection,sunDirection);
   gl.uniform1i(U.albedo,TEX);gl.uniform1f(U.plume,0);gl.uniform1i(U.firstPerson,flags&1);
   gl.bindBuffer(gl.UNIFORM_BUFFER,palette);gl.bufferSubData(gl.UNIFORM_BUFFER,0,last.palette);
   gl.bindBufferBase(gl.UNIFORM_BUFFER,UBO,palette);gl.activeTexture(gl.TEXTURE0+TEX);
   const fullInterior=(flags&2)!==0;
   gl.uniform1i(U.stockEyeSeat,Number(fullInterior));
   gl.uniform1i(U.interiorOptic,0);gl.uniform1i(U.helmetInteriorPart,0);
   if(fullInterior){
    gl.uniform3fv(U.helmetForward,last.helmetForward);
    // The original, hash-registered visor and lining share rigid Chest slot 5.
    // +X is outward; coordinates are within the clear stock visor bounds.
    const hand=pose.rig.handPolicy,[, ...point]=hand.helmetAnchor();
    gl.uniform3fv(U.stockVisorCenter,hand.arm.transform(last.palette.subarray(hand.helmetPaletteBound(0),hand.helmetPaletteBound(1)),point));
   }
   let lining=0, fabric=false;
   gl.uniform1i(U.pressureFabric,0);
   for(const m of meshes){
    const command=pass.mesh(mode,Boolean(m.first),m.flags,Boolean(m.nearElements));
    if(command===1){visor=m;continue;}
    if(command===0)continue;
    const inside=command>>>4;
    if(inside!==lining){gl.uniform1i(U.helmetInteriorPart,inside);lining=inside;}
    const useFabric=(command&4)!==0;
    if(useFabric!==fabric){gl.uniform1i(U.pressureFabric,useFabric);fabric=useFabric;}
    gl.bindVertexArray(m.vao);
    if(m.tex)gl.bindTexture(gl.TEXTURE_2D,m.tex);
    gl.uniform1i(U.mapped,Boolean(m.tex));gl.uniform1i(U.baked,Boolean(m.baked));
    if(m.baked){
     gl.vertexAttrib4f(4,1,0,0,0);
     const cull=pass.cull(mode)&&!gl.isEnabled(gl.CULL_FACE);
     if(cull)gl.enable(gl.CULL_FACE);
     const range=m.ranges?.[pass.range(mode,Boolean(last.detailedHand))];
     const args=[thirdPerson,m.len,m.nearCount,m.closeCount,range?.[0]??-1,range?.[1]??0];
     gl.drawElements(gl.TRIANGLES,pass.baked(0,...args),gl.UNSIGNED_SHORT,pass.bakedBytes(...args));
     if(cull)gl.disable(gl.CULL_FACE);
    }else{
     gl.uniform4fv(U.baseColor,m.color);
     const near=(command&8)!==0;
     gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,near?m.nearElements:m.elements);
     gl.drawElements(gl.TRIANGLES,near?m.nearCount:m.len,m.kind,0);
    }
   }
   if(lining)gl.uniform1i(U.helmetInteriorPart,0);
   if(pass.plume(last.plume)){
    gl.depthMask(false);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE);
    gl.uniform1f(U.plume,last.plume);gl.uniform1i(U.baked,0);gl.vertexAttrib4f(4,1,0,0,0);
    for(const m of plumes){
     gl.bindVertexArray(m.vao);gl.vertexAttribI4ui(3,m.joint,0,0,0);
     gl.drawArrays(gl.TRIANGLES,0,m.len);
    }
    gl.disable(gl.BLEND);gl.depthMask(true);
   }
   gl.bindVertexArray(null);gl.vertexAttrib4f(3,0,0,0,1);
  },
  drawInteriorVisor(){
   if(!visor)return;
   gl.useProgram(p);gl.uniform1i(U.baked,0);gl.uniform1f(U.plume,0);
   gl.depthMask(false);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
   gl.bindVertexArray(visor.vao);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,visor.elements);
   gl.uniform1i(U.interiorOptic,1);gl.uniform4fv(U.baseColor,visor.color);
   gl.drawElements(gl.TRIANGLES,visor.len,visor.kind,0);
   gl.disable(gl.BLEND);gl.depthMask(true);gl.uniform1i(U.interiorOptic,0);gl.bindVertexArray(null);
  },
  diagnostics:()=>last?.joints,
 };
}

// Round the load-bearing silhouette; seams and fasteners are physical geometry.
function rigidMesh(gl,hand,groups){
 // Draw the near prefix or the full rigid suit as one indexed batch. The
 // original bone palette supplies transforms without CPU vertex uploads.
 const vao=gl.createVertexArray();gl.bindVertexArray(vao);
 const {vertices,indices,joints,elements,ranges,nearCount,closeCount}=hand.packSuit(groups);
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,elements,gl.STATIC_DRAW);
 const streams=[vertices,joints].map(values=>{
  const buffer=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,values,gl.STATIC_DRAW);
  return buffer;
 });
 for(const [slot,width,type,stride,offset,stream] of hand.suitVertexBindings()){
  gl.bindBuffer(gl.ARRAY_BUFFER,streams[stream]);gl.enableVertexAttribArray(slot);
  if(type===gl.FLOAT)gl.vertexAttribPointer(slot,width,type,false,stride,offset);
  else gl.vertexAttribIPointer(slot,width,type,stride,offset);
 }
 return [{vao,len:indices.length,nearCount,closeCount,first:true,baked:true,ranges}];
}
function meshCatalog(hand,emit,controls){
 const groups=[];
 emit({
  group(i,joint,first,detail,color){groups[i]={joint,color,first,detail,buf:[]};},
  box(j,c,h,k,first,r,group){hand.boxInto(groups[group].buf,c,h,r);},
  tube(j,points,radii,k,first,sides,caps,group){hand.tubeInto(groups[group].buf,points,radii,sides,caps);},
  shell(j,center,rx,ry,rz,k,first,detail,group){hand.shellInto(groups[group].buf,j,center,rx,ry,rz);}
 },controls);
 return groups;
}
function createEquipment(neutralControls,hand){
 return meshCatalog(hand,hand.equipmentCatalog,neutralControls);
}
function createPlume(gl,{span,count}){
 const vao=gl.createVertexArray(),buffer=gl.createBuffer();
 gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
 gl.bufferData(gl.ARRAY_BUFFER,span,gl.STATIC_DRAW);
 gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,20,0);
 gl.enableVertexAttribArray(2);gl.vertexAttribPointer(2,2,gl.FLOAT,false,20,12);
 return {vao,len:count};
}

// Original low-poly EVA suit. No download, imported topology, texture, or bone store.
export function loadProceduralSuit(gl,rig){
 const hand=rig.handPolicy,groups=meshCatalog(hand,hand.bodyCatalog);
 return requireApolloGraphics(gl,renderAvatar(gl,new ProceduralPose(rig),rigidMesh(gl,rig.handPolicy,[...groups,...createEquipment(rig.neutralControls(),rig.handPolicy)]),true));
}

export class ProceduralPose{
 constructor(rig){this.palette=new Float32Array(rig.handPolicy.paletteFloats());this.gloveMasks=rig.handPolicy.gloveMasks(0);this.rig=rig;}
 solve(frame,options={}){return resolvePose(this,frame,options,false);}
}

// Apple browser JSON and decoded image bindings.
let apple_physical_glsl1,apple_physical_glsl2;
// One rigid prop in station coordinates, independent of the active camera.
// Preserve the exact opening position and velocity; visibility never owns its lifetime.
export function openApple(bytes,radius,policy) {
 const {length,offset:jsonOffset,base,bin}=policy.inspectApple(bytes);
 const j=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,jsonOffset,length)));
 function raw(view){
  const offset=view?.byteOffset,length=view?.byteLength;
  const address=policy.appleStart(base,bin,offset!=null,glbOptionalNumber(offset),glbRequiredNumber(length),view?.buffer===0);
  if(address<0)throw Error('Invalid apple buffer view.');
  return new Uint8Array(bytes,address,length);
 }
 function accessor(i){
  const a=j.accessors[i],v=j.bufferViews[a?.bufferView],n=policy.glbArity(a?.type);
  const component=glbRequiredNumber(a?.componentType),count=glbRequiredNumber(a?.count);
  if(!policy.appleAccessShape(component,n,count,!!a?.sparse,!!a?.normalized))throw Error("Unexpected apple accessor.");
  const blob=raw(v),facts=[blob.byteLength,blob.byteOffset,component,count,a.byteOffset!=null,glbOptionalNumber(a.byteOffset),
   v.byteStride!=null,glbOptionalNumber(v.byteStride),n];
  return policy.appleDecodedAccessor(bytes,...facts);
 }
 const plan=policy.appleUploadPlan(j);
 const parts=plan.primitives.map(({position,normals,uv:coordinates,accessor:index,format,texture,painted,shade})=>{
  const pos=accessor(position),normal=accessor(normals);
  const uv=coordinates<0?policy.appleBlankUV(pos.length):accessor(coordinates),indices=accessor(index);
  if(!policy.appleAttributes(pos,normal,uv,indices))throw Error('Unexpected apple attribute data.');
  return {pos,normal,uv,indices,kind:format,shade,image:painted?texture:null,texture,painted};
 });
 if(!policy.normalizeApple(parts,radius))throw Error('Invalid or empty apple geometry.');
 return {parts,radius,images:plan.images,image:i=>{const a=j.images[i];return new Blob([raw(j.bufferViews[a.bufferView])],{type:a.mimeType})}};
}

export async function initApple(gl,program,view,radius,policy) {
[apple_physical_glsl1,apple_physical_glsl2]=await Promise.all([
 readShader(new URL("./apple-physical-vertex-1.7032db2942e86944.glsl",import.meta.url)),
 readShader(new URL("./apple-physical-fragment-2.3f48460e84dfa792.glsl",import.meta.url))
]);
 let renderer;
 const pending=new Map();
 try {
  const response=await fetch(new URL('./kenney-apple.80617eb699d267f4.glb',import.meta.url),{signal:AbortSignal.timeout(policy.applePolicy(0,0))});
  if(!response.ok)throw Error('Apple asset was not available.');
  const model=openApple(await response.arrayBuffer(),radius,policy);
  for(const image of model.images)pending.set(image,await createImageBitmap(model.image(image),{colorSpaceConversion:'none'}));
  renderer=uploadApple(gl,program,view,model,pending,policy.whitePixel(),policy.appleLayout());
 }finally{
  for(const bitmap of pending.values())bitmap.close();
 }
 return renderer;
}

function uploadApple(gl,program,view,model,bitmaps,whitePixel,attributes) {
 const images=new Map(), resources=[];
 const allocate=kind=>{
   const handle=gl['create'+kind]();
   if(!handle)throw Error('Apple GL '+kind+' allocation failed.');
   resources.push([kind,handle]);return handle;
 };
 try {
 const p=program(composeShader(apple_physical_glsl1,view),
 composeShader(apple_physical_glsl2,interactionSurfaceMix));
 resources.push(['Program',p.p]);
 const uniform=name=>gl.getUniformLocation(p.p,name);
 const center=uniform('center'),spin=uniform('spin'),sun=uniform('sun'),shade=uniform('shade'),map=uniform('map'),painted=uniform('painted');
 const rigid=uniform('rigid'),basis=uniform('worldBasis'),reachable=uniform('reachable');
 gl.activeTexture(gl.TEXTURE5);
 const white=allocate("Texture");if(!white)throw Error("Apple GL untextured sampler allocation failed.");gl.bindTexture(gl.TEXTURE_2D,white);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,whitePixel);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);images.set(-1,white);
 for(const [image,bitmap] of bitmaps) {
  const tex=allocate("Texture");if(!tex)throw Error("Apple GL texture allocation failed.");gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,bitmap);
  gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  images.set(image,tex);
 }
 const meshes=model.parts.map(({pos,normal,uv,indices,kind,shade,texture:materialTexture,painted})=>{
  const vao=allocate("VertexArray");if(!vao)throw Error("Apple GL mesh allocation failed.");gl.bindVertexArray(vao);
  const values=[pos,normal,uv];
  for(const {slot:i,width:n,type} of attributes) {
   const buf=allocate("Buffer");if(!buf)throw Error("Apple GL buffer allocation failed.");gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,values[i],gl.STATIC_DRAW);
   gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,type,false,0,0);
  }
  const index=allocate("Buffer");if(!index)throw Error("Apple GL index allocation failed.");gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,index);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
  const texture=images.get(materialTexture);
  if(!texture)throw Error("A required Apple material texture was not uploaded.");
  return {vao,num:indices.length,type:kind,shade,texture,painted};
 });
 gl.bindVertexArray(null);
 const error=gl.getError();
 if(error!==gl.NO_ERROR)throw Error('Apple GL upload failed ('+error+').');
 return (bind,clip,direction,pose)=>{
   if(!pose)return;
   bind(p);gl.uniform2fv(p.depthClip,clip);gl.uniform3fv(center,pose.center);
   gl.uniform1i(rigid,pose.rigid);gl.uniform1i(reachable,pose.reachable);
   if(pose.rigid)gl.uniformMatrix3fv(basis,false,pose.axes);
   else gl.uniform2fv(spin,pose.spin);
   gl.uniform3fv(sun,direction);
   gl.activeTexture(gl.TEXTURE5);gl.uniform1i(map,5);
   for(const mesh of meshes){
    gl.uniform4fv(shade,mesh.shade);gl.uniform1i(painted,Number(mesh.painted));
    gl.bindTexture(gl.TEXTURE_2D,mesh.texture);gl.bindVertexArray(mesh.vao);gl.drawElements(gl.TRIANGLES,mesh.num,mesh.type,0);
   }
 };
 }catch(error){
   gl.bindVertexArray(null);
   for(const [kind,handle] of resources.reverse())gl['delete'+kind](handle);
   throw error;
 }
}

// DOM and HTML-in-Canvas plaque bindings.
let wosy_wall_plaque_wosy_glsl1,wosy_wall_plaque_wosy_glsl2;
// Freestanding face closes back to the ledger in station meters.
const actionKinds=["link","start","controls"];
export async function bindPlaquePolicy(bytes,coarse){
 const decoder=new TextDecoder(),words=[],palette=[];
 let wasm,profile,rect,projected,projectedStyles,meshPacket,summary,draw,surface,cssValues,queryFact;
 const read=(p,n)=>decoder.decode(new Uint8Array(wasm.memory.buffer,p,n));
 wasm=(await WebAssembly.instantiate(bytes,{wasi_snapshot_preview1:nativeWasi("Station plaque"),plaque_view:{
  query_fact:index=>Number(queryFact(index)),probe_now:()=>performance.now(),
  css_length:slot=>cssValues[slot].length,css_unit:(slot,i)=>cssValues[slot].charCodeAt(i),
  node(parent,p,n,word){draw.node(parent,read(p,n),word<0?"":words[word]);},
  style(p,n){draw.style(read(p,n));}, number(value){draw.style(String(value));},
  surface(...values){surface=values;},
  paint_color(slot){draw.style(palette[slot]);},
  copy(slot,p,n){words[slot]=decoder.decode(new Uint8Array(wasm.memory.buffer,p,n));},
  color(slot,p,n){palette[slot]=decoder.decode(new Uint8Array(wasm.memory.buffer,p,n));},
  summary_word(slot){summary+=words[slot];},
  summary_separator(p,n){summary+=decoder.decode(new Uint8Array(wasm.memory.buffer,p,n));},
  profile(...values){profile=values;},
  rect(...values){rect=values;},
  draw_buffer(address,lanes,count,...probeOffsets){
   meshPacket={wire:new Float32Array(wasm.memory.buffer,address,lanes).slice(),count,probeOffsets};
  },
  projection(...values){projected=values;},
  projection_text(slot,p,n){projectedStyles[slot]+=read(p,n);},
  projection_number(slot,value,precision){projectedStyles[slot]+=value.toFixed(precision);},
 }})).instance.exports;
 wasm._start();wasm.plaque_copy(Number(coarse));wasm.plaque_palette();
 const forms=[0,1,2].map(id=>{
  wasm.plaque_profile(id);
  const [w,h,W,H,cx,cy,cz,planeX,planeZ,depthX,depthZ]=profile;
  const form={id,w,h,W,H,cx,cy,cz,planeX,planeZ,depthX,depthZ};
  form.uv=Object.create(null);
  actionKinds.forEach((kind,index)=>{wasm.plaque_rect(id,index);form[kind]=rect;wasm.plaque_uv(id,index);form.uv[kind]=rect;});
  return form;
 });
 return {words,forms,wasm,palette,surface,
 queriesReady(queries,read){
  queryFact=index=>read(queries[index]);
  try{return Boolean(wasm.plaque_query_ready());}
  finally{queryFact=null;}
 },
 style(slot,values,same,apply){
  cssValues=values;
  try{
   if(wasm.plaque_style_observe(0,slot,same)===1){
    apply();
    if(wasm.plaque_style_observe(1,slot,same)!==1)throw Error("WOSY plaque style observation storage unavailable.");
   }
  }finally{cssValues=null;}
 },art(id,page,sink){draw=sink;try{wasm.plaque_art(id,page);}finally{draw=null;}},description(page){summary="";const id=wasm.plaque_description(page);return {action:words[id],summary};},mesh(form){
  meshPacket=null;
  wasm.plaque_mesh(form.id);
  if(!meshPacket)throw Error("The Wosy plaque mesh wire is incomplete.");
  return meshPacket;
 },project(form,camera,box,kind){
  projected=null;projectedStyles=["","","","",""];
  wasm.plaque_project(form.id,actionKinds.indexOf(kind),...camera.eye,...camera.basis,...camera.roll,...camera.optics,
    box.left,box.top,box.width,box.height);
  if(!projected)return null;
  projected.push(projectedStyles[4]);
  Object.defineProperty(projected,"styles",{value:projectedStyles});
  return projected;
 }};
}
function positionPlaqueLink(link,projected,effect,write){
 if(!effect)return;
 link.hidden=effect!==2;
 if(effect!==2)return;
 const next=projected.styles;
 write(next,()=>{[link.style.left,link.style.top,link.style.width,link.style.height,link.style.clipPath]=next;});
}
export const HTML_IN_CANVAS_ERROR='The Wosy spacewalk requires HTML-in-Canvas (Chrome 157 or another browser exposing the feature).';
export function supportsWosyWall(canvas,gl){
 return typeof gl.texElementSubImage2D==='function' &&
   typeof canvas.requestPaint==='function' &&
   typeof canvas.getElementImageDefaultSize==='function';
}
const chalkAssets=Object.freeze({
  woby:new URL("./woby-original-chalk.2a646aaa9eb14e75.webp",import.meta.url),
  sans:new URL("./wosy-original-semibold.e99a4258393f7465.woff2",import.meta.url),
  annotation:new URL("./wosy-original-annotation.dc603c8b97ea803c.woff2",import.meta.url)
});
export async function prepareChalkAssets({loadFont,loadImage,timeout}){
 let timer;
 try {
  const all=Promise.all([loadFont('Plaque Wosy Sans',chalkAssets.sans,0),loadFont('Plaque Wosy Annotation',chalkAssets.annotation,1),loadImage(chalkAssets.woby)]);
  const [, , woby]=await Promise.race([all,new Promise((_,reject)=>{
   timer=setTimeout(()=>reject(Error("The Wosy chalkboard art did not finish loading.")),timeout);
  })]);
  return woby;
 } finally {clearTimeout(timer);}
}
export async function initWosyWall(canvas,gl,program,view,refresh,{policy,focused=()=>[]}={}){
 if(!supportsWosyWall(canvas,gl))throw Error(HTML_IN_CANVAS_ERROR);
[wosy_wall_plaque_wosy_glsl1,wosy_wall_plaque_wosy_glsl2]=await Promise.all([
 readShader(new URL("./wosy-wall-plaque-wosy-vertex-1.641e2b109e80099e.glsl",import.meta.url)),
 readShader(new URL("./wosy-wall-plaque-wosy-fragment-2.feb457645183cba8.glsl",import.meta.url))
]);
 // The snapshot uses canvas drawing-buffer pixels, not CSS pixels. A default
 // 300×150 buffer on a wide canvas otherwise compresses a 600×400 sign to ~107×61.
 canvas.width=policy.wasm.plaque_pixels(0,canvas.clientWidth);
 canvas.height=policy.wasm.plaque_pixels(0,canvas.clientHeight);
 canvas.setAttribute('content','drawable');
 const mascot=await prepareChalkAssets({
  timeout:policy.wasm.plaque_page_recipe(0,0,1),
  async loadFont(name,src,slot){
   const font=new FontFace(name,`url("${src.href}") format("woff2")`,{weight:String(policy.wasm.plaque_binding(2,slot))});
   await font.load();document.fonts.add(font);
  },
  async loadImage(src){
   const sprite=document.createElement("img");
   sprite.alt="";sprite.src=src.href;
   await sprite.decode();return sprite;
  }
 });
 const {forms,wasm}=policy;
 const makeArt=(form,page)=>{
  const nodes=[],styles=[];
  policy.art(form.id,page,{
   node(parent,tag,text){
    const el=tag==="img"?mascot.cloneNode():document.createElement(tag);
    if(parent>=0&&tag!=="img")el.textContent=text;
    if(parent>=0)nodes[parent].append(el);
    nodes.push(el);styles.push("");
   },
   style(fragment){styles[styles.length-1]+=fragment;}
  });
  for(let i=0;i<nodes.length;i++)nodes[i].style.cssText=styles[i];
  const art=nodes[0];art.setAttribute("drawable","");art.setAttribute("aria-hidden","true");
  canvas.append(art);return art;
 };
 const arts=Array.from({length:wasm.plaque_art_count()},(_,slot)=>{
  const form=forms[wasm.plaque_art_variant(slot,0)],page=wasm.plaque_art_variant(slot,1);
  return {slot,form,page,art:makeArt(form,page)};
 });
 const [normalZ,ambient,diffuse,edgeWidth,highlightR,highlightG,highlightB,edgeGray,roleBoundary]=policy.surface.map(v=>Number.isInteger(v)?v.toFixed(1):String(v));
 const p=program(composeShader(wosy_wall_plaque_wosy_glsl1,view),
 composeShader(wosy_wall_plaque_wosy_glsl2,normalZ,ambient,diffuse,edgeWidth,highlightR,highlightG,highlightB,edgeGray,roleBoundary));
 const artUniform=gl.getUniformLocation(p.p,"art"),sunUniform=gl.getUniformLocation(p.p,"sunDirection"),focusUniform=gl.getUniformLocation(p.p,"linkFocus"),linkUniform=gl.getUniformLocation(p.p,"linkBounds");
 const makeGpuMesh=form=>{
  const {wire,count,probeOffsets}=policy.mesh(form),vao=gl.createVertexArray(),vbo=gl.createBuffer();
  gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vbo);gl.bufferData(gl.ARRAY_BUFFER,wire,gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,24,0);
  gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.FLOAT,false,24,12);
  return {form,vao,count,probeOffsets};
 };
 const meshes=forms.map(makeGpuMesh);
 for(const item of arts){item.tex=gl.createTexture();}
 gl.bindVertexArray(null);
 await new Promise((resolve,reject)=>{
  const stop=()=>{clearTimeout(timer);canvas.removeEventListener("paint",paint);};
  function paint(){
   try{
    for(const item of arts){
     if(!wasm.plaque_upload(0,item.slot,0,0))continue;
     const {width,height}=canvas.getElementImageDefaultSize(item.art);
     if(!wasm.plaque_upload(1,item.slot,width,height))continue;
     const size=[wasm.plaque_upload_size(item.slot,0),wasm.plaque_upload_size(item.slot,1)];
     requireCleanGpu(gl);
     gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,item.tex);
     gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,...size,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
     gl.texElementSubImage2D(gl.TEXTURE_2D,0,0,0,item.art);gl.generateMipmap(gl.TEXTURE_2D);
     gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
     gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
     gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
     gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
     requireCleanGpu(gl);
     wasm.plaque_upload(2,item.slot,0,0);
    }
    if(wasm.plaque_upload(3,0,0,0)){stop();for(const item of arts)item.art.remove();resolve();}
   }catch(error){wasm.plaque_upload(4,0,0,0);stop();reject(error);}
  }
  const timer=setTimeout(()=>{wasm.plaque_upload(4,0,0,0);stop();reject(Error("The HTML-in-Canvas station sign did not paint."));},wasm.plaque_page_recipe(0,0,0));
  canvas.addEventListener("paint",paint);canvas.requestPaint();
 });
 refresh();
 let selected=arts[0];
 const actions=actionKinds.map((kind,slot)=>({kind,slot,request:null,queries:Array.from({length:3},()=>gl.createQuery())}));
 const linkIndex=new WeakMap();
 const probe=(op,a,fact=0,row=null,now=0)=>wasm.plaque_probe(op,a.slot,row?.gpu.form.id??0,fact,
   ...(row?.projected.slice(0,4)??[0,0,0,0]),...(row?.clip??[0,0]),now);
 function projectLink(a,link,projected){
  linkIndex.set(link,a);
  positionPlaqueLink(link,projected,probe(9,a,Number(!!projected)),(values,apply)=>{
   policy.style(a.slot,values,a.lastStyled===link,apply);
   a.lastStyled=link;
  });
 }
 const admit=a=>Boolean(probe(5,a));
 function poll(){
  for(const a of actions){
   if(probe(3,a)&&policy.queriesReady(a.queries,q=>gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE))){
    const samples=a.queries.map(q=>Number(Boolean(gl.getQueryParameter(q,gl.QUERY_RESULT))));
    probe(2,a,wasm.plaque_clear(...samples),null,performance.now());
   }
   if(a.request)projectLink(a,a.request.link,admit(a)?a.request.projected:null);
  }
 }
 function needs(a){return Boolean(probe(4,a,0,null,performance.now()));}
 function needsProbe(){return Boolean(wasm.plaque_probe_needed());}
 const draw=(bind,clip,sun,camera,links,active,phase)=>{
  const id=wasm.plaque_layout(canvas.clientWidth,canvas.clientHeight);
  selected=arts[wasm.plaque_art_index(id,wasm.plaque_state(0,0,0,0,0))];
  const gpu=meshes[id],enabled=wasm.plaque_state(1,Number(active),phase,0,0);
  const box=canvas.getBoundingClientRect();
  for(const a of actions){
   const link=links[a.kind],projected=(enabled&(1<<a.slot))?policy.project(gpu.form,camera,box,a.kind):null;
   a.request=projected?{link,gpu,projected,clip:Array.from(clip)}:null;
   probe(0,a,Number(!!projected),a.request);
   if(!a.request)projectLink(a,link,null);
  }
  poll();
  const focus=wasm.plaque_focused(...focused());
  bind(p);gl.uniform2fv(p.depthClip,clip);gl.uniform3fv(sunUniform,sun);gl.uniform1f(focusUniform,Number(Boolean(focus)));
  gl.uniform4fv(linkUniform,gpu.form.uv[actionKinds[wasm.plaque_focus_slot(focus)]]);
  gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,selected.tex);gl.uniform1i(artUniform,5);
  gl.bindVertexArray(gpu.vao);gl.drawArrays(gl.TRIANGLES,0,gpu.count);
 };
 function observe(bind,clip){
  if(!needsProbe())return;
  bind(p);gl.uniform2fv(p.depthClip,clip);gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,selected.tex);
  gl.colorMask(false,false,false,false);gl.depthMask(false);gl.depthFunc(gl.LEQUAL);
  try{
   for(const a of actions){
    if(!needs(a)||!policy.queriesReady(a.queries,Boolean))continue;
    const {gpu}=a.request;gl.bindVertexArray(gpu.vao);
    for(let i=0;i<a.queries.length;i++){
     gl.beginQuery(gl.ANY_SAMPLES_PASSED,a.queries[i]);
     gl.drawArrays(gl.POINTS,gpu.probeOffsets[a.slot]+i,1);
     gl.endQuery(gl.ANY_SAMPLES_PASSED);
    }
    probe(1,a);
   }
  }finally{gl.depthFunc(gl.LESS);gl.depthMask(true);gl.colorMask(true,true,true,true);}
 }
 Object.defineProperty(draw,"textureSize",{get:()=>[wasm.plaque_upload_size(selected.slot,0),wasm.plaque_upload_size(selected.slot,1)]});
 return Object.assign(draw,{poll,observe,needsProbe,
  linkVisible(link){const a=linkIndex.get(link);return !!a&&Boolean(probe(10,a));},
  holdLink(link,held){const a=linkIndex.get(link);if(a)probe(8,a,Number(held));},
  hasAdmittedFace(kind){return admit(actions[actionKinds.indexOf(kind)]);},
  captureGesture(kind){const a=actions[actionKinds.indexOf(kind)];return admit(a)?a.request:null;},
  stillAligned(kind,guard){return Boolean(probe(6,actions[actionKinds.indexOf(kind)],Number(!!guard),guard));},
  suppress(links){for(const a of actions){a.request=null;probe(7,a);projectLink(a,links[a.kind],null);}}
 });
}

// Static native program sources. Optional opening artwork loads through its separate WOSY-selected route.
export async function initializeNativePrograms(){
 await Promise.all([
  (async()=>{
effectShaders=await Promise.all([
 ["./reentry-glow-vertex-1.d93b8bde0cd98947.glsl","./reentry-glow-fragment-2.e4a6b54d64330868.glsl"],
 ["./power-module-drawing-vertex-1.2982789a811c3492.glsl","./power-module-drawing-fragment-2.e82de199519209d6.glsl"],
 ["./coolant-cartridge-recessed-vertex-1.750cc8e7f5a984c3.glsl","./coolant-cartridge-recessed-fragment-2.81fa16d3087c00ed.glsl"],
 ["./field-debris-drawing-vertex-1.b240041f041366d6.glsl","./field-debris-drawing-fragment-2.788a47bd82a2826a.glsl"],
 ["./relay-effects-continuous-vertex-1.84e1e2082d76d258.glsl","./relay-effects-continuous-fragment-2.310af8e13419de54.glsl"],
].map(pair=>Promise.all(pair.map(path=>readShader(new URL(path,import.meta.url))))));
interactionSurfaceMix=await readShader(new URL("./cargo-interaction-mix-interactionMix-1.58b4bea3cf459d3d.glsl",import.meta.url));
  })(),
  (async()=>{
[contact_ink_cargo_cycle_glsl1,contact_ink_cargo_cycle_glsl2]=await Promise.all([
 readShader(new URL("./contact-ink-cargo-cycle-vertex-1.b3b959b159574a9c.glsl",import.meta.url)),
 readShader(new URL("./contact-ink-cargo-cycle-fragment-2.03ebfd74e1ee92b6.glsl",import.meta.url))
]);
  })(),
  (async()=>{
[drift_projection_glsl1,drift_projection_glsl2]=await Promise.all([
 readShader(new URL("./drift-projection-vertex-1.07b00eac46fe2606.glsl",import.meta.url)),
 readShader(new URL("./drift-projection-fragment-2.e63fc9b10004c11e.glsl",import.meta.url))
]);
  })(),
  (async()=>{
[equipment_pick_glsl1,equipment_pick_glsl2]=await Promise.all([
 readShader(new URL("./equipment-pick-targetSurface-1.2b6413d324cf9801.glsl",import.meta.url)),
 readShader(new URL("./equipment-pick-pickFragment-2.5bb6159dc10a877c.glsl",import.meta.url))
]);
targetSurface=equipment_pick_glsl1;pickFragment=composeShader(equipment_pick_glsl2,targetSurface);
  })(),
  (async()=>{
[hologram_controls_held_glsl1,hologram_controls_held_glsl2]=await Promise.all([
 readShader(new URL("./hologram-controls-held-vertex-1.b0c11e5469a2544e.glsl",import.meta.url)),
 readShader(new URL("./hologram-controls-held-fragment-2.e1e7793288d86fc7.glsl",import.meta.url))
]);
  })(),
  (async()=>{
[visor_boot_lidar_wosy_glsl1,visor_boot_lidar_wosy_glsl2]=await Promise.all([
 readShader(new URL("./visor-boot-lidar-wosy-vertex-1.0813be2a52447f0d.glsl",import.meta.url)),
 readShader(new URL("./visor-boot-lidar-wosy-fragment-2.4f7400f3d4bcf562.glsl",import.meta.url))
]);
  })(),
  (async()=>{
[visor_holograph_thin_glsl1,visor_holograph_thin_glsl2]=await Promise.all([
 readShader(new URL("./visor-holograph-thin-vertex-1.fc021ccb27845094.glsl",import.meta.url)),
 readShader(new URL("./visor-holograph-thin-fragment-2.35b40a51fdab0d52.glsl",import.meta.url))
]);
  })(),
  (async()=>{
[apollo_woven_suit_glsl1,apollo_woven_suit_glsl3,apollo_woven_suit_glsl4,apollo_woven_suit_glsl5,apollo_woven_suit_glsl6,apollo_woven_suit_glsl7,apollo_woven_suit_glsl8,apollo_woven_suit_glsl9,apollo_woven_suit_glsl2]=await Promise.all([
 readShader(new URL("./apollo-woven-suit-vertex-1.30fa28cf776289a4.glsl",import.meta.url)),
 readShader(new URL("./apollo-woven-suit-fragment-variant-3.92d708c25d2b3eca.glsl",import.meta.url)),
 readShader(new URL("./apollo-woven-suit-fragment-variant-4.9eaa50da3fdf21eb.glsl",import.meta.url)),
 readShader(new URL("./apollo-woven-suit-fragment-variant-5.456b87d14da00c9c.glsl",import.meta.url)),
 readShader(new URL("./apollo-woven-suit-fragment-variant-6.2531b71efb115a9d.glsl",import.meta.url)),
 readShader(new URL("./apollo-woven-suit-fragment-variant-7.e9a6782e2f7a7f1c.glsl",import.meta.url)),
 readShader(new URL("./apollo-woven-suit-fragment-variant-8.0bd44e4c22869ee5.glsl",import.meta.url)),
 readShader(new URL("./apollo-woven-suit-fragment-variant-9.20365b9542207ea3.glsl",import.meta.url)),
 readShader(new URL("./apollo-woven-suit-fragment-2.607ff8ad555954bf.glsl",import.meta.url))
]);
  })(),
 ]);
}

// The statically branded shell is visible before any module or asset fetch.
// The embedded WOSY selector is the only owner of URL interpretation and opening policy.
export async function bootOrbitalPage(document,page,loadHost){
 const root=document.documentElement;
 const writeFailure=(effect,message)=>{
  if(effect&1)document.getElementById("error").textContent=message;
  if(effect&2){
   document.getElementById("wosy-opening-status").textContent=message;
   root.dataset.wosyOpening="error";
  }
 };
 let opening,route,resource,assets;
 try{
  const bytes=page.dataset.wosyShell;
  if(!bytes)throw Error("Missing WOSY opening artifact.");
  const q=new URLSearchParams(location.search);
  const fields=["entry","suit"].map(key=>q.get(key)??"");
  const {instance}=await WebAssembly.instantiate(Uint8Array.from(atob(bytes),c=>c.charCodeAt(0)),{
   opening_query:{length:field=>fields[field].length,unit_at:(field,index)=>fields[field].charCodeAt(index)||0}
  });
  opening=instance.exports;
  route=opening.opening_native_request();
  resource=opening.opening_resource(route);
  assets=opening.opening_asset_mask(route);
  if((route!==0&&route!==1)||resource<0||assets<0)throw Error("Invalid WOSY opening receipt.");
 }catch{
  delete root.dataset.wosyOpening;
  writeFailure(1,"The WOSY opening selector did not load. Reload the packaged game.");
  return;
 }
 for(const [name,value] of [["orbitalOpeningFault",opening.opening_failure],["orbitalOpeningAssetMask",assets],["orbitalOpeningReceipt",route],["orbitalOpeningResource",resource]]){
  Object.defineProperty(globalThis,name,{value});
 }
 if(route===0){document.title="Orbital / Kestrel Station";delete root.dataset.wosyOpening;}
 else{root.dataset.wosyBrand="";root.dataset.wosyOpening="loading";}
 try{await loadHost();}
 catch{if(root.dataset.wosyOpening!=="error"&&!document.getElementById("error").textContent)writeFailure(opening.opening_failure(3,route,0,0,0),"WOSY could not load the station view. Reload to try again.");}
}
const openingNode=typeof document==="object"?document.getElementById("orbital-opening-entry"):null;
if(openingNode)void bootOrbitalPage(document,openingNode,()=>import(new URL(openingNode.dataset.orbitalHost,document.baseURI).href));
