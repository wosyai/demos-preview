// Snapshot is committed by Wosy. Do not infer loudness or contact from camera position.
export function relaySignals(query) {
 return {
  grab:query(0),grabSpeed:query(1),arc:query(2),open:query(3)===1,powered:query(4)===1,
  attached:query(5)===1,clock:query(6),force:query(7),point:[query(8),query(9),query(10)],
 };
}
export function consumeRelayAudio(audio, previous, frame) {
 if(!frame)return previous;
 if(frame.grab<previous.grab||frame.arc<previous.arc){audio.reset();previous={grab:0,arc:0};}
 const events=[];
 if(frame.grab>previous.grab)events.push({serial:frame.grab,kind:"impact",path:"glove",strength:Math.min(1,frame.grabSpeed*3)});
 if(frame.arc>previous.arc)events.push({serial:frame.arc,kind:"arc",endpoint:220,energized:frame.powered,disconnected:frame.open,
  strength:Math.min(1,frame.force/45),path:frame.attached?"attached":"vacuum"});
 for(const event of events.sort((a,b)=>a.serial-b.serial))audio.emit(event);
 return {grab:frame.grab,arc:frame.arc};
}
export function initRelaySparks(gl, program, view) {
 const p=program(`#version 300 es
 uniform vec3 anchor;
 uniform float elapsed;
 uniform float strength;
 uniform float seed;
 uniform vec2 depthClip;
 out float bright;
 ${view}
 float rand(float a){return fract(sin(a*59.103+seed)*873.17);}
 void main(){
  // Two triangles per tiny ribbon, on the same depth plane as the scene.
  int k=gl_VertexID%6;float i=float(gl_VertexID/6);
  float part=(k==1||k==3||k==4)?1.:0.,side=(k==2||k==4||k==5)?1.:-1.;
  vec3 p;
  if(i>=7.){ // 33 mm of exposed cable from the fascia to the feed tip.
   p=anchor+vec3(part*.033,side*.003,0.);bright=.46;
  }else{
   float age=mod(elapsed+.026*i,.48+.061*i);
   vec3 d=normalize(vec3(-(.57+rand(i+.4)),rand(i+7.2)-.44,rand(i+11.7)-.54));
   float radius=max(.42,strength)*(age*.66+.049*part);
   vec3 across=normalize(cross(d,vec3(0.,0.,1.)));
   p=anchor+d*radius+vec3(0.,-age*age*.30,0.)+across*side*(.0038+.003*strength);
   bright=(1.-smoothstep(.12,.23,age))*(.63+.37*part);
  }
  vec3 q=toEye(p);
  gl_Position=vec4(q.x*optics.x,q.y*optics.y,-depthClip.x*q.z-depthClip.y,-q.z);
 }`,`#version 300 es
 precision mediump float;in float bright;out vec4 color;
 void main(){if(bright<.12)discard;color=vec4(.45+bright*.55,.43+bright*.49,.33+bright*.66,1.);}
 `);
 const vao=gl.createVertexArray();
 const u=k=>gl.getUniformLocation(p.p,k);
 const anchor=u("anchor"),elapsed=u("elapsed"),strength=u("strength"),seed=u("seed");
 return (bind,clip,frame)=>{
  if(!frame?.open||!frame.powered||frame.clock>3.0)return;
  bind(p);gl.uniform2fv(p.depthClip,clip);gl.uniform3fv(anchor,frame.point);
  gl.uniform1f(elapsed,frame.clock);gl.uniform1f(strength,Math.max(.45,Math.min(1,frame.force/40)));gl.uniform1f(seed,frame.arc%64);
  gl.bindVertexArray(vao);gl.drawArrays(gl.TRIANGLES,0,48);
 };
}
