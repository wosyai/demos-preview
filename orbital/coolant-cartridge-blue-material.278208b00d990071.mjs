// Mesh only: actual dimensions, possession, placement and hit tests are Wosy.
export function initCartridgeArt(gl,program,view){
 const metal=[.57,.68,.72],rim=[.17,.29,.34],grip=[.86,.53,.12],cap=[.73,.76,.78],seal=[.12,.39,.45];
 const output=[];
 const put=(p,n,c)=>output.push(...p,...n,...c);
 const face=(a,b,c,d,n,t)=>{for(const p of [a,b,c,a,c,d])put(p,n,t);};
 // Resolved, high-segment turned profile, with anodized gaskets and alloy fins.
 const profile=[[-.98,.38,cap],[-.9,.68,metal],[-.74,.72,metal],[-.64,.78,seal],[-.48,.79,metal],
  [-.36,.98,rim],[-.27,.84,metal],[-.02,.85,metal],[.08,1.00,rim],[.16,.86,metal],[.40,.84,metal],
  [.55,1,metal],[.64,.86,metal],[.70,.82,seal],[.79,.67,metal],[.93,.6,rim],[.98,.42,cap]];
 const around=48;
 const ring=(a,z,r,cx=0,cy=0)=>[cx+Math.cos(a)*r,cy+Math.sin(a)*r,z];
 for(let i=0;i<profile.length-1;i++){
  const [z,r,c]=profile[i],[nz,nr]=profile[i+1];
  const rz=-(nr-r)/(nz-z),norm=Math.hypot(1,rz);
  const n=a=>[Math.cos(a)/norm,Math.sin(a)/norm,rz/norm];
  for(let j=0;j<around;j++){
   const a=j*2*Math.PI/around,b=(j+1)*2*Math.PI/around;
   for(const [v,k] of [[ring(a,z,r),a],[ring(b,z,r),b],[ring(b,nz,nr),b],[ring(a,z,r),a],[ring(b,nz,nr),b],[ring(a,nz,nr),a]])put(v,n(k),c);
  }
 }
 for(const [z,r] of [profile[0],profile.at(-1)]){
  const d=z<0?-1:1;
  for(let i=0;i<around;i++){
   const a=i*2*Math.PI/around,b=(i+1)*2*Math.PI/around;
   for(const v of [[0,0,z],ring(d>0?a:b,z,r),ring(d>0?b:a,z,r)])put(v,[0,0,d],cap);
  }
 }
 // Two colored connector housing details and keyed grab point.
 function block(x,y,z,dx,dy,dz,c){
  const a=[x-dx,y-dy,z-dz],b=[x+dx,y-dy,z-dz],d=[x-dx,y+dy,z-dz],e=[x-dx,y-dy,z+dz],
   f=[x+dx,y-dy,z+dz],g=[x+dx,y+dy,z+dz],h=[x-dx,y+dy,z+dz],i=[x+dx,y+dy,z-dz];
  face(e,f,g,h,[0,0,1],c);face(b,a,d,i,[0,0,-1],c);face(a,e,h,d,[-1,0,0],c);face(f,b,i,g,[1,0,0],c);
  face(d,h,g,i,[0,1,0],c);face(e,a,b,f,[0,-1,0],c);
 }
 block(-.27,.02,.91,.11,.14,.07,grip);block(.27,.02,.91,.11,.14,.07,seal);
 block(0,.68,.18,.15,.23,.21,grip);
 const verts=new Float32Array(output),vao=gl.createVertexArray(),vbo=gl.createBuffer();
 gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vbo);gl.bufferData(gl.ARRAY_BUFFER,verts,gl.STATIC_DRAW);
 for(let n=0;n<3;n++){gl.vertexAttribPointer(n,3,gl.FLOAT,false,36,12*n);gl.enableVertexAttribArray(n);}
 gl.bindVertexArray(null);
 const p=program(`#version 300 es
 layout(location=0)in vec3 pos;layout(location=1)in vec3 normal;layout(location=2)in vec3 metalColor;
 uniform vec3 center;uniform vec3 dimensions;uniform vec2 turn;uniform vec2 depthClip;
 out vec3 norm;out vec3 albedo;out vec3 point;
 ${view}
 vec3 yaw(vec3 q){return vec3(turn.x*q.x+turn.y*q.z,q.y,-turn.y*q.x+turn.x*q.z);}
 void main(){point=center+yaw(pos*dimensions);norm=normalize(yaw(normal/dimensions));albedo=metalColor;
 vec3 q=toEye(point);gl_Position=vec4(q.x*optics.x,q.y*optics.y,-depthClip.x*q.z-depthClip.y,-q.z);}
 `,`#version 300 es
 precision highp float;
 in vec3 norm;in vec3 albedo;in vec3 point;uniform vec3 eye;uniform vec3 sun;uniform float reachable;
 out vec4 color;
 void main(){
 vec3 n=normalize(norm),v=normalize(eye-point),l=normalize(sun),h=normalize(l+v);
 float diffuse=max(0.,dot(n,l)),specular=pow(max(0.,dot(n,h)),28.),fresnel=pow(1.-max(0.,dot(n,v)),3.);
 vec3 alloy=albedo*(.29+.57*diffuse)+vec3(.67,.79,.86)*(.56*specular+.13*fresnel);
 // Apply blue to the depth-tested material, not a cap decal or x-ray overlay.
 vec3 blue=vec3(.025,.25,.67)*(.66+.34*diffuse)+vec3(.13,.54,.65)*fresnel;
 color=vec4(mix(alloy,mix(alloy,blue,.52+.43*fresnel),reachable),1.);
 }`);
 const u=name=>gl.getUniformLocation(p.p,name);
 const center=u("center"),size=u("dimensions"),yaw=u("turn"),sun=u("sun"),useLight=u("reachable");
 return (bind,clip,light,position,half,heading,reachable)=>{
  bind(p);gl.uniform2fv(p.depthClip,clip);gl.uniform3fv(center,position);gl.uniform3fv(size,half);
  gl.uniform2f(yaw,Math.cos(heading),Math.sin(heading));gl.uniform3fv(sun,light);gl.uniform1f(useLight,reachable?1:0);
  gl.bindVertexArray(vao);gl.drawArrays(gl.TRIANGLES,0,verts.length/9);
 };
}
