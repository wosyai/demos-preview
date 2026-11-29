// GL only. The Wosy frame is the sole owner of position, rotation and envelope.
export function readDebrisMeshes(bytes) {
 const h=new DataView(bytes),read=i=>h.getUint32(i,true);
 if(bytes.byteLength<12||read(0)!==0x4442524f||read(4)!==0x00003142||![2,7].includes(read(8)))throw Error("Invalid relay debris asset");
 let at=12;
 const meshes=new Map();
 for(let i=0;i<read(8);i++){
  if(at+16>bytes.byteLength)throw Error("Truncated relay debris header");
  const id=read(at),count=read(at+4),elements=read(at+8);
  if(id!==i+1||!count||count>2048||!elements||elements>4096||elements%3)throw Error("Invalid relay debris mesh counts");
  const start=at+16, indicesAt=start+count*36,end=indicesAt+elements*2;
  if(end>bytes.byteLength)throw Error("Truncated relay debris mesh");
  const verts=new Float32Array(bytes,start,count*9),indices=new Uint16Array(bytes,indicesAt,elements);
  if(verts.some(v=>!Number.isFinite(v))||indices.some(v=>v>=count))throw Error("Invalid relay debris vertices or indices");
  meshes.set(id,{verts,indices});
  at=Math.ceil(end/4)*4;
 }
 if(at!==bytes.byteLength)throw Error("Trailing relay debris data");
 return meshes;
}

export function debrisRenderPose(query){
 const id=query(0);if(!id)return null;
 return {id,center:[query(1),query(2),query(3)],x:[query(4),query(5),query(6)],y:[query(7),query(8),query(9)],radius:query(10)};
}

export async function initRelayDebris(gl,program,view,asset,{reload=false}={}){
 const res=await fetch(asset,{signal:AbortSignal.timeout(12000),cache:reload?"reload":"default"});
 if(!res.ok)throw Error("Relay debris asset unavailable");
 const meshes=readDebrisMeshes(await res.arrayBuffer());
 const p=program(`#version 300 es
 layout(location=0)in vec3 pos;
 layout(location=1)in vec3 normal;
 layout(location=2)in vec3 color;
 uniform vec3 center;
 uniform mat3 bodyAxes;
 uniform float radius;
 uniform vec2 depthClip;
 out vec3 n;
 out vec3 albedo;
 out vec3 point;
 ${view}
 void main(){
  point=center+bodyAxes*pos*radius;vec3 q=toEye(point);
  gl_Position=vec4(q.x*optics.x,q.y*optics.y,-depthClip.x*q.z-depthClip.y,-q.z);
  n=bodyAxes*normal;albedo=color;
 }`,`#version 300 es
 precision highp float;
 in vec3 n;
 in vec3 albedo;
 in vec3 point;
 uniform vec3 eye;
 uniform bool reachable;
 uniform vec3 sun;
 out vec4 color;
 void main(){vec3 u=normalize(n);vec3 lit=albedo*(.28+.57*max(0.,dot(u,sun))+.15*max(0.,-u.y));
 float rim=pow(1.-abs(dot(u,normalize(eye-point))),3.);
 vec3 blue=mix(lit,vec3(.055,.48,.81),.62)+vec3(.11,.48,.58)*(.25+.72*rim);
 color=vec4(reachable?blue:lit,1.);}`);
 const uniform=k=>gl.getUniformLocation(p.p,k);
 const position=uniform('center'),axes=uniform('bodyAxes'),r=uniform('radius'),sun=uniform('sun'),reachable=uniform('reachable');
 const gpu=new Map();
 for(const [id,{verts,indices}] of meshes){
  const vao=gl.createVertexArray();gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,verts,gl.STATIC_DRAW);
  for(let n=0;n<3;n++){gl.enableVertexAttribArray(n);gl.vertexAttribPointer(n,3,gl.FLOAT,false,36,12*n);}
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
  gpu.set(id,{vao,num:indices.length});
 }
 gl.bindVertexArray(null);
 return (bind,clip,direction,pose)=>{
  const mesh=gpu.get(pose?.id);if(!mesh)return;
  const {x,y}=pose,z=[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]];
  bind(p);gl.uniform2fv(p.depthClip,clip);gl.uniform3fv(position,pose.center);gl.uniformMatrix3fv(axes,false,[...x,...y,...z]);
  gl.uniform1i(reachable,Number(Boolean(pose.reachable)));gl.uniform1f(r,pose.radius);gl.uniform3fv(sun,direction);
  gl.bindVertexArray(mesh.vao);gl.drawElements(gl.TRIANGLES,mesh.num,gl.UNSIGNED_SHORT,0);
 };
}
