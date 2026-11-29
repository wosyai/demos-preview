// Pointer events and projection are browser concerns. Wosy owns the lens.
export function wheelPixels(delta,mode,height){
 return Number.isFinite(delta)?delta*(mode===1?16:mode===2?Math.max(1,height):1):0;
}
export const magnifiedOptics=(optics,scale)=>scale===1?optics:[optics[0]*scale,optics[1]*scale];
export function createFreeTouches(onView) {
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
   pinch=d>=12?{d,changed:false}:null;
  }else{mode='locked';pinch=null;}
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
   if(d>=12){
    if(!pinch)pinch={d,changed:false};
    else if(!pinch.changed&&Math.abs(d-pinch.d)>=Math.max(12,pinch.d*.18)){
     pinch.changed=true;
     onView(Number(d>pinch.d));
    }
   }
  }
  return {gesture:true};
 }
 function end(id,x,y,allowTap){
  const p=contacts.get(id);if(!p)return false;
  const tap=allowTap&&mode==='single'&&!p.moved&&!p.suppress&&Math.hypot(x-p.sx,y-p.sy)<=7;
  contacts.delete(id);
  if(!contacts.size)mode='idle';
  else if(mode!=='single')mode='locked';
  pinch=null;
  return tap;
 }
 return {begin,move,end,has:id=>contacts.has(id),size:()=>contacts.size,
  suppressTap(){for(const p of contacts.values())p.suppress=true;},
  clear(){contacts.clear();mode='idle';pinch=null;}};
}

export function createTrackpadView(onView){
 let previous=-Infinity,total=0,sent=false;
 return (pixels,now)=>{
  if(!Number.isFinite(pixels)||!Number.isFinite(now)||!pixels)return;
  if(now-previous>160||now<previous){total=0;sent=false;}
  previous=now;
  if(sent)return;
  total+=Math.max(-30,Math.min(30,pixels));
  if(Math.abs(total)>=14){sent=true;onView(Number(total<0));}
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
