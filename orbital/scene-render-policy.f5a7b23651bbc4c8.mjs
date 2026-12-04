// Native WebGL transaction boundary; callers apply their WOSY receipt only after success.
export function requireCleanGpu(gl){
 if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR||gl.isContextLost())throw Error("WebGL upload failed.");
}

export async function bindSceneRenderPolicy(bytes,shadow_bias,label=""){
 let wire,eyeRow,wasm,packet={},gripRow;
 const {instance}=await WebAssembly.instantiate(bytes,{render_scene_browser:{
  grip_uniforms(...values){gripRow=values;},
  shadow_bias,renderer_char:i=>label.charCodeAt(i),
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
