// GL only. The Wosy frame is the sole owner of position, rotation and envelope.
export async function initRelayDebris(gl,program,view,asset,decode,{reload=false,deadline}){
 const res=await fetch(asset,{signal:AbortSignal.timeout(deadline),cache:reload?"reload":"default"});
 if(!res.ok)throw Error("Relay debris asset unavailable");
 const meshes=decode(await res.arrayBuffer());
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
  bind(p);gl.uniform2fv(p.depthClip,clip);gl.uniform3fv(position,pose.center);gl.uniformMatrix3fv(axes,false,pose.axes);
  gl.uniform1i(reachable,Number(Boolean(pose.reachable)));gl.uniform1f(r,pose.radius);gl.uniform3fv(sun,direction);
  gl.bindVertexArray(mesh.vao);gl.drawElements(gl.TRIANGLES,mesh.num,gl.UNSIGNED_SHORT,0);
 };
}
