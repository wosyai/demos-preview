export async function bindPointerIntent(bytes,camera,look,stick,useRay,view,pickPoint){
 const wasm=(await WebAssembly.instantiate(bytes,{pointer_view:{camera,look,stick,use_ray:useRay,view,pick_point:pickPoint??(()=>{})}})).instance.exports;
 wasm._start();
 return wasm;
}

// Free-touch collection remains at the browser boundary; WOSY owns mouse/joystick contacts.
export function createPointerContacts(policy) {
 const fingers=new Map(),touches=new Set();
 const raw=(e)=>({id:e.pointerId,x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY});
 const peer=p=>{
  const it=fingers.values(),a=it.next().value;
  return a===p?it.next().value:a;
 };
 return {
  touchDown(id){touches.add(id);policy().pointer_event(1,0,touches.size,0,0,0,0);},
  touchUp(id){touches.delete(id);},
  hasTouch(id){return fingers.has(id);},
  touchCount(){return touches.size;},
  beginFree(e,active){
   const w=policy();
   if(!w?.free_admit(active,fingers.has(e.pointerId),w.mouse_input(0)))return false;
   const p=raw(e);fingers.set(e.pointerId,p);
   const q=peer(p);
   return w.free_begin(fingers.size,touches.size,p.x,p.y,q?.x,q?.y)===1;
  },
  moveFree(e){
   const p=fingers.get(e.pointerId);if(!p)return 0;
   const q=peer(p),x=e.clientX,y=e.clientY;
   const receipt=policy().free_move(fingers.size,x,y,p.x,p.y,p.sx,p.sy,q?.x,q?.y);
   if(receipt){p.x=x;p.y=y;}
   return receipt;
  },
  endFree(e,up){
   const p=fingers.get(e.pointerId);if(!p)return false;
   fingers.delete(e.pointerId);
   return policy().free_end(up,fingers.size,e.clientX,e.clientY,p.sx,p.sy)===1;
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
