// One rigid prop in station coordinates, independent of the active camera.
// Preserve the exact opening position and velocity; visibility never owns its lifetime.
export const appleRadius=.040;
const start=[-1.00238,-.07405,-1.16783];
const velocity=[(-.42350-start[0])/5,(-.49497-start[1])/5,(-1.14293-start[2])/5];

export function appleAt(seconds) {
 if(!Number.isFinite(seconds)||seconds<0)return null;
 return {center:start.map((value,i)=>value+velocity[i]*seconds),angle:.4+seconds*1.7};
}

// Conservative sphere/frustum intersection. A rendered prop may still be
// hidden by station geometry in WebGL's depth buffer. Neither cull changes pose.
export function appleInView(seconds,camera) {
 const pose=appleAt(seconds);
 if(!pose||!camera)return false;
 const {eye,basis:[c,s,cp,sp],roll:[rc,rs],optics:[ox,oy]}=camera;
 if(!(ox>0&&oy>0))return false;
 const [px,py,pz]=pose.center.map((value,i)=>value-eye[i]);
 const qx=c*px+s*pz,qz=-s*px+c*pz;
 const ay=cp*py+sp*qz,d=sp*py-cp*qz;
 const x=rc*qx+rs*ay,y=-rs*qx+rc*ay;
 const radius=appleRadius;
 return d+radius>0&&Math.abs(x)*ox<=d+radius*Math.hypot(1,ox)
    &&Math.abs(y)*oy<=d+radius*Math.hypot(1,oy);
}

export function openApple(bytes) {
 if(bytes.byteLength<32||bytes.byteLength>2e6)throw Error('Unexpected apple GLB size.');
 const h=new DataView(bytes),u=i=>h.getUint32(i,true),len=u(12),base=28+len;
 if(u(0)!==0x46546c67||u(4)!==2||u(8)!==bytes.byteLength||u(16)!==0x4e4f534a||base>bytes.byteLength||u(base-4)!==0x004e4942||u(base-8)!==bytes.byteLength-base)
  throw Error('Invalid apple GLB.');
 const j=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,20,len)));
 const C={5121:Uint8Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array},W={SCALAR:1,VEC2:2,VEC3:3,VEC4:4};
 function raw(view){
  if(!view||view.buffer!==0)throw Error('Expected embedded apple buffers.');
  const o=base+(view.byteOffset??0),end=o+view.byteLength;
  if(o<base||end>bytes.byteLength)throw Error('Invalid apple buffer view.');
  return new Uint8Array(bytes,o,end-o);
 }
 function accessor(i){
  const a=j.accessors[i],v=j.bufferViews[a?.bufferView],Type=C[a?.componentType],n=W[a?.type];
  if(!Type||!n||a.sparse||a.normalized||!Number.isInteger(a.count)||a.count<1||a.count>120000)throw Error('Unexpected apple accessor.');
  const blob=raw(v),width=n*Type.BYTES_PER_ELEMENT,stride=v.byteStride??width,offset=a.byteOffset??0;
  if(stride<width||offset<0||offset+(a.count-1)*stride+width>blob.byteLength)throw Error('Invalid apple accessor range.');
  const result=new Type(a.count*n);
  for(let k=0;k<a.count;k++)result.set(new Type(bytes,blob.byteOffset+offset+k*stride,n),k*n);
  return result;
 }
 const nodes=(j.scenes?.[j.scene??0]?.nodes??[]).map(i=>j.nodes[i]);
 if(nodes.length!==1||nodes[0].mesh===undefined||nodes[0].children?.length||nodes[0].matrix||nodes[0].rotation?.some((v,i)=>v!==Number(i===3))||nodes[0].scale?.some(v=>v!==1)||nodes[0].translation?.some(v=>v!==0))
  throw Error('Expected the original static apple mesh.');
 const parts=j.meshes[nodes[0].mesh].primitives.map(p=>{
  if((p.mode??4)!==4||p.indices===undefined)throw Error('Expected indexed triangles.');
  const pos=accessor(p.attributes.POSITION),normal=accessor(p.attributes.NORMAL);
  const uv=p.attributes.TEXCOORD_0===undefined?new Float32Array(pos.length/3*2):accessor(p.attributes.TEXCOORD_0),indices=accessor(p.indices);
  if(!(pos instanceof Float32Array)||!(normal instanceof Float32Array)||!(uv instanceof Float32Array)||pos.length!==normal.length||uv.length*3!==pos.length*2||indices instanceof Float32Array||indices.length%3||indices.some(i=>i>=pos.length/3))
    throw Error('Unexpected apple attribute data.');
  const material=j.materials?.[p.material]?.pbrMetallicRoughness??{},texture=material.baseColorTexture?.index;
  return {pos,normal,uv,indices,shade:material.baseColorFactor??[1,1,1,1],image:texture===undefined?null:j.textures[texture].source};
 });
 let min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
 for(const {pos} of parts)for(let i=0;i<pos.length;i++){
  const x=pos[i],k=i%3;if(!Number.isFinite(x))throw Error('Invalid apple geometry.');
  min[k]=Math.min(min[k],x);max[k]=Math.max(max[k],x);
 }
 const pivot=min.map((x,i)=>(x+max[i])/2);
 let r=0;
 for(const {pos} of parts)for(let i=0;i<pos.length;i+=3)r=Math.max(r,Math.hypot(pos[i]-pivot[0],pos[i+1]-pivot[1],pos[i+2]-pivot[2]));
 if(!r)throw Error('Empty apple mesh.');
 for(const {pos} of parts)for(let i=0;i<pos.length;i++)pos[i]=(pos[i]-pivot[i%3])*appleRadius/r;
 return {parts,radius:appleRadius,image:i=>{const a=j.images[i];return new Blob([raw(j.bufferViews[a.bufferView])],{type:a.mimeType})}};
}

export async function initApple(gl,program,view) {
 const response=await fetch(new URL('./art/kenney-apple.glb',import.meta.url),{signal:AbortSignal.timeout(2200)});
 if(!response.ok)throw Error('Apple asset was not available.');
 const model=openApple(await response.arrayBuffer());
 const images=new Map();
 for(const {image} of model.parts)if(image!==null&&!images.has(image))
  images.set(image,await createImageBitmap(model.image(image),{colorSpaceConversion:'none'}));
 const p=program(`#version 300 es
 layout(location=0)in vec3 pos;
 layout(location=1)in vec3 n;
 layout(location=2)in vec2 uv;
 uniform vec3 center;
 uniform vec2 spin;
 uniform vec2 depthClip;
 out vec3 normal;
 out vec2 st;
 ${view}
 vec3 turn(vec3 q){vec3 axis=normalize(vec3(.46,.83,-.31));return q*spin.x+cross(axis,q)*spin.y+axis*dot(axis,q)*(1.-spin.x);}
 void main(){vec3 q=toEye(center+turn(pos));gl_Position=vec4(q.x*optics.x,q.y*optics.y,-depthClip.x*q.z-depthClip.y,-q.z);normal=turn(n);st=uv;}`,
 `#version 300 es
 precision mediump float;
 in vec3 normal;
 in vec2 st;
 uniform vec3 sun;
 uniform vec4 shade;
 uniform sampler2D map;
 uniform bool painted;
 out vec4 color;
 void main(){
   vec3 albedo=shade.rgb*(painted?texture(map,st).rgb:vec3(1.));
   color=vec4(albedo*(.55+.45*max(0.,dot(normalize(normal),sun))),1.);
 }`);
 const uniform=name=>gl.getUniformLocation(p.p,name);
 const center=uniform('center'),spin=uniform('spin'),sun=uniform('sun'),shade=uniform('shade'),map=uniform('map'),painted=uniform('painted');
 gl.activeTexture(gl.TEXTURE5);
 const white=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,white);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([255,255,255,255]));
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 for(const [image,bitmap] of images) {
  const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,bitmap);bitmap.close();
  gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  images.set(image,tex);
 }
 const meshes=model.parts.map(({pos,normal,uv,indices,shade,image})=>{
  const vao=gl.createVertexArray();gl.bindVertexArray(vao);
  for(const [i,values,n] of [[0,pos,3],[1,normal,3],[2,uv,2]]) {
   gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,values,gl.STATIC_DRAW);
   gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,0,0);
  }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
  return {vao,num:indices.length,type:indices instanceof Uint8Array?gl.UNSIGNED_BYTE:indices instanceof Uint16Array?gl.UNSIGNED_SHORT:gl.UNSIGNED_INT,shade,texture:images.get(image)};
 });
 gl.bindVertexArray(null);
 return (bind,clip,direction,seconds)=>{
   const pose=appleAt(seconds);if(!pose)return;
   bind(p);gl.uniform2fv(p.depthClip,clip);gl.uniform3fv(center,pose.center);
   gl.uniform2fv(spin,[Math.cos(pose.angle),Math.sin(pose.angle)]);gl.uniform3fv(sun,direction);
   gl.activeTexture(gl.TEXTURE5);gl.uniform1i(map,5);
   for(const mesh of meshes){
    gl.uniform4fv(shade,mesh.shade);gl.uniform1i(painted,Number(Boolean(mesh.texture)));
    gl.bindTexture(gl.TEXTURE_2D,mesh.texture??white);gl.bindVertexArray(mesh.vao);gl.drawElements(gl.TRIANGLES,mesh.num,mesh.type,0);
   }
 };
}
