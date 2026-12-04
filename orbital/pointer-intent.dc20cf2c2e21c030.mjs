export async function bindPointerIntent(bytes,camera,look,stick,useRay,view,pickPoint){
 const wasm=(await WebAssembly.instantiate(bytes,{pointer_view:{camera,look,stick,use_ray:useRay,view,pick_point:pickPoint??(()=>{})}})).instance.exports;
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
