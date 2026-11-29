// Select only controls valid for the current service step. The Wosy engine
// still makes the final authorization decision on the exact contact point.
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export function nearbyNetworkControl(engine,pilot){
 if(engine.kit_status?.()!==2||!engine.network_route||!engine.network_shape||!pilot)return null;
 const mounted=engine.network_route(2);
 if(engine.network_route(1)===4||mounted<0||mounted>3)return null;
 if(!mounted&&(engine.network_status(0)<=0||Math.hypot(pilot[5],pilot[6],pilot[7])>.3))return null;
 const job=mounted===2?engine.network_route(5):mounted===3?engine.network_route(6):engine.network_status(3);
 const refilled=engine.network_route(4)===1;
 const steps=mounted?(refilled?(job===0||job===1?[[mounted,job+1]]:[]):[[mounted,0]]):[[1,0],[2,0],[3,0]];
 let best=null;
 for(const [site,offset] of steps){
  const row=engine.network_shape(site,-1,0)-3+offset;
  const [id,x,y,z,hx,hy,hz]=Array.from({length:7},(_,i)=>engine.network_shape(site,row,i));
  if(id!==site*100+1+offset||!Number.isFinite(x+y+z+hx+hy+hz)||Math.min(hx,hy,hz)<=.0001||pilot[2]<z)continue;
  const pad=.00005;
  const p=[clamp(pilot[0],x-hx+pad,x+hx-pad),clamp(pilot[1],y-hy+pad,y+hy-pad),Math.min(pilot[2],z+hz-pad)];
  const distance=Math.hypot(pilot[0]-p[0],pilot[1]-p[1],pilot[2]-p[2]);
  if(distance>1.2||distance>=(best?.distance??Infinity))continue;
  if(engine.camera_clip&&engine.camera_clip(pilot[0],pilot[1],pilot[2],p[0],p[1],Math.min(pilot[2],z+hz+pad))<.97)continue;
  best={id,point:p,distance};
 }
 return best;
}
