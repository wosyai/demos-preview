// Pointer events and projection are browser concerns. Wosy owns the lens.
export function wheelPixels(delta,mode,height){
 return Number.isFinite(delta)?delta*(mode===1?16:mode===2?Math.max(1,height):1):0;
}
export const magnifiedOptics=(optics,scale)=>scale===1?optics:[optics[0]*scale,optics[1]*scale];
export function createFreeTouches(scrub) {
 const contacts=new Map();
 let mode='idle',pinch=null;
 const distance=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y);
 function begin(id,x,y,suppress=false){
  if(contacts.has(id))return false;
  contacts.set(id,{x,y,sx:x,sy:y,moved:false,suppress});
  if(contacts.size===1){mode='single';return true;}
  for(const p of contacts.values())p.suppress=true;
  if(contacts.size===2&&mode==='single'){
   mode='pinch';
   const [a,b]=contacts.values(),d=distance(a,b);
   if(d>=12){pinch={d};scrub(0,0);}
  }else{if(pinch)scrub(3,0);mode='locked';pinch=null;}
  return true;
 }
 function move(id,x,y){
  const p=contacts.get(id);if(!p)return null;
  if(mode==='single'){
   p.moved||=Math.hypot(x-p.sx,y-p.sy)>7;
   if(!p.moved)return null;
   const dx=x-p.x,dy=y-p.y;p.x=x;p.y=y;
   return {look:[dx,dy]};
  }
  p.x=x;p.y=y;
  if(mode==='pinch'){
   const [a,b]=contacts.values(),d=distance(a,b);
   if(!pinch&&d>=12){pinch={d};scrub(0,0);}
   if(pinch)scrub(1,(d-pinch.d)/Math.max(48,pinch.d*.55));
  }
  return {gesture:true};
 }
 function end(id,x,y,allowTap){
  const p=contacts.get(id);if(!p)return false;
  const tap=allowTap&&mode==='single'&&!p.moved&&!p.suppress&&Math.hypot(x-p.sx,y-p.sy)<=7;
  if(pinch)scrub(allowTap?2:3,0);
  contacts.delete(id);
  if(!contacts.size)mode='idle';
  else if(mode!=='single')mode='locked';
  pinch=null;
  return tap;
 }
 return {begin,move,end,has:id=>contacts.has(id),size:()=>contacts.size,
  suppressTap(){for(const p of contacts.values())p.suppress=true;},
  clear(){if(pinch)scrub(3,0);contacts.clear();mode='idle';pinch=null;}};
}

export function createTrackpadView(scrub,arm=setTimeout,disarm=clearTimeout){
 let timer=null,total=0;
 function stop(phase){if(timer===null)return;disarm(timer);timer=null;scrub(phase,0);}
 return {
  move(pixels){
   if(!Number.isFinite(pixels)||!pixels)return;
   if(timer===null){total=0;scrub(0,0);}else disarm(timer);
   total-=pixels;
   scrub(1,total/46);
   timer=arm(()=>stop(2),120);
  },
  clear(){stop(3);}
 };
}

export function createGripView(onView){
 let last=0;
 return {sample(held,serial){
  if(!Number.isSafeInteger(serial)||serial<=last)return;
  last=serial;
  if(held===1)onView(1);
 },reset(){last=0;}};
}
