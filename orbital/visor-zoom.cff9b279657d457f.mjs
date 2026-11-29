export const MIN_ZOOM=1,MAX_ZOOM=2.4;
const cap=(v,l,h)=>Math.max(l,Math.min(h,v));
export const boundZoom=v=>Number.isFinite(v)?cap(v,MIN_ZOOM,MAX_ZOOM):MIN_ZOOM;
export function wheelPixels(delta,mode,height){
 if(!Number.isFinite(delta))return 0;
 return cap(delta*(mode===1?16:mode===2?Math.max(1,height):1),-240,240);
}
export function wheelZoom(value,delta,mode,height){
 return boundZoom(value*Math.exp(-wheelPixels(delta,mode,height)*.0018));
}
// Point markers and 3D content use the same normalized projection. A waypoint
// already clipped by Wosy cannot move back inside with magnification >=1.
export function waypointZoom(x,y,edge,scale){
 if(scale===1||edge)return [x,y,edge];
 x*=scale;y*=scale;
 const magnitude=Math.max(Math.abs(x),Math.abs(y));
 if(magnitude<=1)return [x,y,0];
 const direction=Math.abs(x)>=Math.abs(y)?(x>=0?1:2):(y>=0?3:4);
 return [.86*x/magnitude,.86*y/magnitude,direction];
}
export const magnifiedOptics=(optics,scale)=>scale===1?optics:[optics[0]*scale,optics[1]*scale];

export function createFreeTouches(getZoom,onZoom) {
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
   pinch=d>=12?{d,zoom:getZoom()}:null;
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
    if(!pinch)pinch={d,zoom:getZoom()};
    else onZoom(boundZoom(pinch.zoom*d/pinch.d));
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
