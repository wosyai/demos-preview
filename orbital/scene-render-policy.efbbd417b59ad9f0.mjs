// Native WebGL transaction boundary; callers apply their WOSY receipt only after success.
export function nativeWasi(component){
 return {proc_exit(code){throw Error(component+" exited: "+code);}};
}
export function requireCleanGpu(gl){
 if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR||gl.isContextLost())throw Error("WebGL upload failed.");
}

export async function bindSceneRenderPolicy(bytes,shadow_bias,label=""){
 let wire,eyeRow,wasm,packet={},gripRow,earthCss;
 const {instance}=await WebAssembly.instantiate(bytes,{render_scene_browser:{
  grip_uniforms(...values){gripRow=values;},
  shadow_bias,renderer_char:i=>label.charCodeAt(i),earth_css_char:i=>earthCss.charCodeAt(i),
  suit_wire(p,n,e,m){
   if(n!==38||m!==3)throw Error("Bad suit packet");
   wire=new Float64Array(wasm.memory.buffer,p,n);
   eyeRow=new Float64Array(wasm.memory.buffer,e,m);
  }
 }});
 wasm=instance.exports;
 wasm._start();wasm.scene_suit_wire();
 const api=Object.fromEntries(Object.keys(wasm).filter(k=>k.startsWith("scene_")).map(k=>[
  k.slice(6).replace(/_(.)/g,(_,c)=>c.toUpperCase()),wasm[k]
 ]));
 return {...api,bias:api.shadowBias,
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
    wire.set(pose);eyeRow.set(eye);wasm.scene_suit_rebase();
    pose=wire;eye=eyeRow;
   }
   packet.flags=flags;packet.pose=pose;packet.eye=eye;return packet;
  }
 };
}


// The session provides complete UTF-8 report and HUD streams. This adapter
// only borrows native frame facts and copies byte spans out of WASM memory.
export function createFlightTraceTransport(getSession,getFrame){
 let target,openingFacts,openingRow,publishOpeningRecord;
 const imports={wasi_snapshot_preview1:nativeWasi("Flight Session"),flight_trace_view:{
  bytes(address,length){
   if(!target)throw Error("A WOSY timing output was not requested.");
   target.push(new Uint8Array(getSession().memory.buffer,address,length).slice());
  },
  frame_lane:lane=>getFrame()?.[lane]??NaN,
  opening_value:(bank,lane)=>Number(openingFacts[bank]?.[lane]),
  opening_length:bank=>openingFacts[bank]?.length??-1,
  opening_field(key,keyLength,kind,data,count){
   const memory=getSession().memory.buffer,decoder=new TextDecoder();
   const name=decoder.decode(new Uint8Array(memory,key,keyLength));
   const numeric=()=>new Float64Array(memory,data,count);
   const wire=[()=>undefined,()=>null,()=>Boolean(numeric()[0]),()=>numeric()[0],
    ()=>Array.from(numeric()),()=>decoder.decode(new Uint8Array(memory,data,count))];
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
