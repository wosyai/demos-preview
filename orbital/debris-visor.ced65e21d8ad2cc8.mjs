export function visorCue(status,camera){
 const missing=status(7);
 if(!status(0))return missing?{mode:'repair',label:'Relay dish missing',x:0,y:0}:null;
 const [x,y,z]=[status(8),status(10),status(9)].map((v,i)=>v-camera.eye[i]);
 const [a,b,c,d]=camera.basis,[r,s]=camera.roll,[ox,oy]=camera.optics;
 const qx=a*x+b*z,qz=-b*x+a*z,ey=c*y+d*qz,ez=-d*y+c*qz;
 const sx=r*qx+s*ey,sy=-s*qx+r*ey;
 const near=Math.max(0.025,(camera.depthClip?.[1]??.05)/(1+(camera.depthClip?.[0]??1)));
 const front=-ez>=near;
 const px=sx*ox/Math.max(near,-ez),py=sy*oy/Math.max(near,-ez);
 const on=front&&Math.max(Math.abs(px),Math.abs(py))<=.86;
 const edge=Math.max(1,Math.abs(px)/.86,Math.abs(py)/.65);
 const angle=Math.atan2(-py,px)*180/Math.PI;
 return {mode:on?'visible':front?'edge':'behind',label:`Relay impact · ${status(1).toFixed(1)} s`,
  x:front?px/edge:0,y:front?py/edge:-.65,angle:front?angle:90};
}
export function bindDebrisKeys(target,controls){
 const send=id=>{
  const poke=controls.engine()?.debris_control;
  if(!poke)return;
  poke(id);
  controls.onChange?.();
 };
 target.addEventListener('keydown',e=>{
  if(!controls.active()||e.repeat||e.altKey||e.metaKey||e.ctrlKey||e.target?.closest?.("button,input,dialog,textarea,[contenteditable]"))return;
  const code={KeyG:1,KeyB:4,KeyR:5}[e.code];
  if(code){e.preventDefault();if(code===4&&controls.startInterception){controls.startInterception();}else send(code);}
 });
 target.addEventListener('keyup',e=>{if(e.code==='KeyG')send(2);});
 target.addEventListener('blur',()=>send(2));
}
