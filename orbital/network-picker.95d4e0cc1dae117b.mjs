export function screenRay(x,y,{basis:[a,b,c,d],optics:[ox,oy],roll:[r,s]}) {
 const px=x/ox,py=y/oy;
 const xx=r*px-s*py,yy=s*px+r*py;
 const qy=c*yy+d,qz=d*yy-c;
 return [a*xx-b*qz,qy,b*xx+a*qz];
}
function slab(origin,ray,box){
 let near=0,far=Infinity;
 for(let i=0;i<3;i++){
  const a=box[i+1]-box[i+4]-origin[i],b=box[i+1]+box[i+4]-origin[i];
  if(Math.abs(ray[i])<1e-9){if(a>0||b<0)return Infinity;continue;}
  const p=a/ray[i],q=b/ray[i];
  near=Math.max(near,Math.min(p,q));far=Math.min(far,Math.max(p,q));
  if(near>far)return Infinity;
 }
 return near;
}
export function networkPick(engine,x,y,camera){
 const ray=screenRay(x,y,camera), origin=camera.eye;
 let t=Infinity,id=0;
 for(let n=1;n<=3;n++)for(let i=0;i<engine.network_shape(n,-1,0);i++){
  const box=Array.from({length:7},(_,c)=>engine.network_shape(n,i,c));
  const hit=slab(origin,ray,box);
  if(hit<t){t=hit;id=box[0];}
 }
 if(id%100<1||id%100>3||!Number.isFinite(t))return null;
 return {id,point:origin.map((v,i)=>v+ray[i]*(t+0.00001))};
}
