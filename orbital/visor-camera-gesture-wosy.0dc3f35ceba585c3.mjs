// Browser pointer bookkeeping only; all motion thresholds and scrub receipts come from Wosy.
export function wheelPixels(delta,mode,height){
 return Number.isFinite(delta)?delta*(mode===1?16:mode===2?Math.max(1,height):1):0;
}
export const magnifiedOptics=(optics,scale)=>scale===1?optics:[optics[0]*scale,optics[1]*scale];
export function createFreeTouches(gesture){
 const contacts=new Map();
 let mode='idle';
 const squared=(x,y)=>x*x+y*y;
 function samplePinch(){
  const [a,b]=contacts.values();
  gesture(3,Math.hypot(a.x-b.x,a.y-b.y));
 }
 return {
  begin(id,x,y,suppress=false){
   if(contacts.has(id))return false;
   contacts.set(id,{x,y,sx:x,sy:y,moved:false,suppress});
   if(contacts.size===1)mode='single';
   else{
    this.suppressTap();
    if(contacts.size===2&&mode==='single'){mode='pinch';samplePinch();}
    else{gesture(5);mode='locked';}
   }
   return true;
  },
  move(id,x,y){
   const p=contacts.get(id);if(!p)return null;
   if(mode==='single'){
    p.moved||=gesture(1,squared(x-p.sx,y-p.sy))===-1;
    if(!p.moved)return null;
    const dx=x-p.x,dy=y-p.y;p.x=x;p.y=y;
    return {look:[dx,dy]};
   }
   p.x=x;p.y=y;
   if(mode==='pinch')samplePinch();
   return {gesture:true};
  },
  end(id,x,y,allowTap){
   const p=contacts.get(id);if(!p)return false;
   const tap=allowTap&&mode==='single'&&!p.moved&&!p.suppress&&gesture(2,squared(x-p.sx,y-p.sy))===-1;
   if(mode==='pinch')gesture(allowTap?4:5);
   contacts.delete(id);
   mode=contacts.size?'locked':'idle';
   return tap;
  },
  has:id=>contacts.has(id),size:()=>contacts.size,
  suppressTap(){for(const p of contacts.values())p.suppress=true;},
  clear(){gesture(0);contacts.clear();mode='idle';}
 };
}
