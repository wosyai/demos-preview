// Only a sightline effect. Simulation and real telemetry are enabled by the
// host after the final rendered pulse, not driven by these segment values.
export const bootDuration=1120;
export const bootInkDuration=170;
export function bootInkProgress(elapsed){return Math.max(0,Math.min(1,elapsed/bootInkDuration));}
export function createBootTimeline({reduced=false}={}){
 let elapsed=0,last=null,skip=reduced,rendered=false;
 return {
  suspend(){last=null;},
  skip(){skip=true;},
  tick(t,{visible,ready}){
   if(!visible){last=null;return {active:false,complete:false,p:elapsed/bootDuration};}
   if(last!==null)elapsed=Math.min(bootDuration,elapsed+Math.max(0,Math.min(80,t-last)));
   last=t;
   return {active:!skip,complete:ready&&(skip||elapsed===bootDuration&&rendered),p:elapsed/bootDuration,animated:!skip};
  },
  submitted(p){if(p>=1)rendered=true;}
 };
}
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function bootGeometry(width,height,safe={},panels=[]){
 const l=Math.max(12,(safe.left||0)+11),r=width-Math.max(12,(safe.right||0)+11);
 const t=Math.max(15,(safe.top||0)+13),b=height-Math.max(17,(safe.bottom||0)+13);
 const wm=r-l,h=b-t,m=(l+r)*.5,ml=width<650;
 if(wm<210||h<210)return new Float32Array(0);
 const tri=[], segment=(x0,y0,x1,y1,at,duration,weight,tier=0)=>{
  const dx=x1-x0,dy=y1-y0,length=Math.hypot(dx,dy);
  if(!length)return;
  const nx=-dy/length*weight,ny=dx/length*weight;
  for(const [x,y,t,k] of [[x0+nx,y0+ny,0,-1],[x0-nx,y0-ny,0,1],[x1-nx,y1-ny,1,1],
    [x0+nx,y0+ny,0,-1],[x1-nx,y1-ny,1,1],[x1+nx,y1+ny,1,-1]])tri.push(x,y,t,k,at,duration,tier);
 };
 const left=l+wm*.024,right=r-wm*.024;
 // Acquiring segments start at the edges. Every point is in metric visor
 // layout; aspect/viewport change resizes the pattern, never the boot clock.
 for(const sx of [-1,1]){
  const edge=sx<0?left:right,j=sx<0?1:-1,top=t+h*(ml?.105:.13),step=h*.035;
  segment(edge+j*8,top-9,edge+j*28,top-13,0,.14,3.4,0);
  for(let k=0;k<12;k++){
   const y=top+k*step,p=Math.pow((k-5.5)/5.5,2),x=edge+j*(p*wm*.083+wm*.003);
   const y2=y+step*.63,p2=Math.pow((k+.63-5.5)/5.5,2),x2=edge+j*(p2*wm*.083+wm*.003);
   segment(x,y,x2,y2,.02+k*.026+(sx>0?.05:0),.12,4.05,0);
  }
  const y=t+h*(ml?.69:.72);
  for(let k=0;k<8;k++){
   const a=(k+.04)/8,b=(k+.70)/8;
   segment(m+sx*(wm*(.42-a*.43)),y+a*a*10,m+sx*(wm*(.42-b*.43)),y+b*b*10,
     .41+k*.029+(sx>0?.032:0),.11,3.10,1);
  }
 }
 // A few projected fragments settle into the same two corners that host the
 // real readouts, but display no fake copy, boxes or resource values.
 // Use the live visor layout rather than painting a second HUD. The
 // pulse lights sparse tracks at the emitter plane, then hands off to ink.
 const blocks=panels.map(([x,y,w,h],i)=>i===0
  ?[x+2,y+1,Math.min(w*.48,134),1,h]:[x+w-2,y+h-1,Math.min(w*.50,118),-1,-h]);
 for(let i=0;i<blocks.length;i++){
  const [x,y,w,j,h]=blocks[i];
  const q=Math.sign(h);
  segment(x,y+q*19,x,y+q*6,.60+i*.05,.13,2.2,2);
  segment(x,y+q*6,x+j*7,y,.63+i*.05,.12,2.1,2);
  // Thin staggered light returns, inspired by a lidar range trace. Each
  // is just a bounded quad and does not sample or soften the background.
  for(let k=0;k<4;k++){
   const yy=y+q*(8+k*Math.abs(h)*.108),dx=15+k*7;
   segment(x+j*dx,yy,x+j*(dx+w*(.60+.07*k)),yy,
     .685+i*.03+k*.042,.125,1.6,3);
  }
  for(let k=0;k<5;k++){
   const a=11+k*(w-12)/5;
   segment(x+j*a,y,x+j*(a+(w-12)*.113),y,.675+i*.04+k*.018,.13,2.7,2);
  }
 }
 for(let k=0;k<4;k++){
  const y=t+h*(.37+.045*k);
  const x=m+(k%2===0?-1:1)*wm*([.21,.27,.17,.24][k]);
  segment(x-5,y,x+5,y,.23+k*.080,.095,1.75,1);
  segment(x,y-5,x,y+5,.275+k*.080,.077,1.65,1);
 }
 return new Float32Array(tri);
}
export function createVisorBoot(gl,program){
 const p0=program(`#version 300 es
 layout(location=0) in vec2 px;
 layout(location=1) in vec2 local;
 layout(location=2) in vec3 staging;
 uniform vec2 viewport;
 out vec2 q;
 out vec3 cue;
 void main(){
  vec2 v=vec2(2.*px.x/viewport.x-1.,1.-2.*px.y/viewport.y);
  // Curved reflective visor plane: edge rays run over a more distant part
  // of the optics. No screen-sized translucent polygon is submitted.
  float curve=.035*v.x*v.x+.012*v.y*v.y;
  vec2 bent=v+vec2(v.x*.019*v.y*v.y,v.y*.015*v.x*v.x);
  gl_Position=vec4(bent,0.,1.+curve);
  q=local;cue=staging;
 }`,`#version 300 es
 precision highp float;
 in vec2 q;
 in vec3 cue;
 uniform float progress;
 out vec4 color;
 void main(){
  float traveled=(progress-cue.x)/cue.y;
  if(traveled<0.||q.x>traveled+.07)discard;
  float tip=1.-smoothstep(.025,.29,abs(traveled-q.x));
  float taper=1.-smoothstep(cue.z>1.5?3.8:2.0,cue.z>1.5?4.7:3.6,traveled);
  float edge=abs(q.y);
  if(cue.z>2.5){
   float tail=exp(-8.*max(0.,traveled-q.x));
   float center=1.-smoothstep(.14,.46,edge);
   float wing=1.-smoothstep(.42,1.,edge);
   vec3 scanTint=mix(vec3(.19,.49,.98),vec3(.76,1.,.99),center);
   color=vec4(scanTint,(.62*center+.25*wing)*max(tail,tip*.46));
   return;
  }
  float light=(1.-smoothstep(.13,.62,edge))*(.51+tip*.51);
  float halo=(1.-smoothstep(.43,1.,edge))*(.18+tip*.24);
  vec3 tint=mix(vec3(.42,.94,1.),vec3(.79,1.,1.),tip);
  color=vec4(tint,(light+halo)*taper);
 }`);
 const p=p0.p??p0,vao=gl.createVertexArray(),buf=gl.createBuffer();
 const vp=gl.getUniformLocation(p,'viewport'),progress=gl.getUniformLocation(p,'progress');
 gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buf);
 for(const [i,sz,offset] of [[0,2,0],[1,2,8],[2,3,16]]){
  gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,sz,gl.FLOAT,false,28,offset);
 }
 gl.bindVertexArray(null);
 let shape='',count=0;
 return (phase,{width,height,safe},panels)=>{
  const key=JSON.stringify([width,height,safe,panels]);
  if(shape!==key){
   const mesh=bootGeometry(width,height,safe,panels);
   gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,mesh,gl.STATIC_DRAW);
   count=mesh.length/7;shape=key;
  }
  if(!count)return false;
  gl.useProgram(p);gl.uniform2f(vp,width,height);gl.uniform1f(progress,clamp(phase,0,1));
  gl.disable(gl.DEPTH_TEST);gl.depthMask(false);gl.enable(gl.BLEND);
  gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  gl.bindVertexArray(vao);gl.drawArrays(gl.TRIANGLES,0,count);
  gl.disable(gl.BLEND);gl.depthMask(true);gl.enable(gl.DEPTH_TEST);
  return true;
 };
}
