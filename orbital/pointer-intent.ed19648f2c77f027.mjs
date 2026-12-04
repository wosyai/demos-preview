export async function bindPointerIntent(bytes,camera,look,stick,useRay,view,pickPoint){
 const wasm=(await WebAssembly.instantiate(bytes,{pointer_view:{camera,look,stick,use_ray:useRay,view,pick_point:pickPoint??(()=>{})}})).instance.exports;
 wasm._start();
 return wasm;
}

// Native contact membership is transported independently of the WOSY gesture.
export function createPointerContacts(policy) {
 const fingers=new Set(),touches=new Set();
 return {
  touchDown(id){touches.add(id);policy().pointer_event(1,0,touches.size,0,0,0,0);},
  touchUp(id){touches.delete(id);},
  hasTouch(id){return fingers.has(id);},
  touchCount(){return touches.size;},
  beginFree(e,active){
   const w=policy();
   if(!w?.free_admit(active,fingers.has(e.pointerId),w.mouse_input(0)))return false;
   fingers.add(e.pointerId);
   return w.free_begin(e.pointerId,fingers.size,touches.size,e.clientX,e.clientY)===1;
  },
  moveFree(e){
   if(!fingers.has(e.pointerId))return 0;
   return policy().free_move(e.pointerId,fingers.size,e.clientX,e.clientY);
  },
  endFree(e,up){
   if(!fingers.delete(e.pointerId))return false;
   return policy().free_end(e.pointerId,up,fingers.size,e.clientX,e.clientY)===1;
  },
  canMouse(active){return Boolean(policy()?.mouse_input(1,0,fingers.size,active));},
  beginMouse(e){return policy().mouse_input(2,e.pointerId,touches.size,0,0,e.clientX,e.clientY);},
  moveMouse(e,phase){policy().mouse_input(3,e.pointerId,0,0,phase,e.clientX,e.clientY);},
  endMouse(e,up){return policy().mouse_input(up?4:5,e.pointerId,0,0,0,e.clientX,e.clientY)===1;},
  clear(){
   policy()?.pointer_event(0,0,0,0,0,0,0);
   fingers.clear();touches.clear();
  }
 };
}
