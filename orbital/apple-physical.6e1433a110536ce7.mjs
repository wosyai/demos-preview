// One rigid prop in station coordinates, independent of the active camera.
// Preserve the exact opening position and velocity; visibility never owns its lifetime.
export function openApple(bytes,radius,policy) {
 const len=policy.inspectApple(bytes),base=28+len;
 const j=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,20,len)));
 const C={5121:Uint8Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array},W={SCALAR:1,VEC2:2,VEC3:3,VEC4:4};
 function raw(view){
  if(!view||view.buffer!==0)throw Error('Expected embedded apple buffers.');
  const offset=view.byteOffset??0,length=view.byteLength;
  if(typeof offset!=='number'||typeof length!=='number'||!policy.appleAssetView(bytes.byteLength-base,offset,length))throw Error('Invalid apple buffer view.');
  return new Uint8Array(bytes,base+offset,length);
 }
 function accessor(i){
  const a=j.accessors[i],v=j.bufferViews[a?.bufferView],Type=C[a?.componentType],n=W[a?.type];
  if(!Type||!n||a.sparse||a.normalized||!Number.isInteger(a.count))throw Error('Unexpected apple accessor.');
  const blob=raw(v),width=n*Type.BYTES_PER_ELEMENT,stride=v.byteStride??width,offset=a.byteOffset??0;
  if(!policy.appleAssetAccessor(blob.byteLength,a.count,width,stride,offset))throw Error('Invalid apple accessor range.');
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
 if(!policy.normalizeApple(parts,radius))throw Error('Invalid or empty apple geometry.');
 return {parts,radius,image:i=>{const a=j.images[i];return new Blob([raw(j.bufferViews[a.bufferView])],{type:a.mimeType})}};
}

export async function initApple(gl,program,view,radius,policy) {
 let renderer;
 const pending=new Map();
 try {
  const response=await fetch(new URL('./art/kenney-apple.glb',import.meta.url),{signal:AbortSignal.timeout(2200)});
  if(!response.ok)throw Error('Apple asset was not available.');
  const model=openApple(await response.arrayBuffer(),radius,policy);
  for(const {image} of model.parts)if(image!==null&&!pending.has(image))
   pending.set(image,await createImageBitmap(model.image(image),{colorSpaceConversion:'none'}));
  renderer=uploadApple(gl,program,view,model,pending);
  renderer.appearance='asset';
 }catch(error){
  if(gl.isContextLost())throw error;
  console.warn('Apple art unavailable; rendering the same Wosy object with reserve art.',error.message);
  renderer=uploadApple(gl,program,view,policy.fallbackApple(radius),new Map());
  renderer.appearance='fallback';
 }finally{
  for(const bitmap of pending.values())bitmap.close();
 }
 return renderer;
}

function uploadApple(gl,program,view,model,bitmaps) {
 const images=new Map(), resources=[];
 const allocate=kind=>{
   const handle=gl['create'+kind]();
   if(!handle)throw Error('Apple GL '+kind+' allocation failed.');
   resources.push([kind,handle]);return handle;
 };
 try {
 const p=program(`#version 300 es
 layout(location=0)in vec3 pos;
 layout(location=1)in vec3 n;
 layout(location=2)in vec2 uv;
 uniform vec3 center;
 uniform vec2 spin;
 uniform mat3 worldBasis;
 uniform bool rigid;
 uniform vec2 depthClip;
 out vec3 normal;
 out vec3 surfacePoint;
 out vec2 st;
 ${view}
 vec3 turn(vec3 q){if(rigid)return worldBasis*q;vec3 axis=normalize(vec3(.46,.83,-.31));return q*spin.x+cross(axis,q)*spin.y+axis*dot(axis,q)*(1.-spin.x);}
 void main(){surfacePoint=center+turn(pos);vec3 q=toEye(surfacePoint);gl_Position=vec4(q.x*optics.x,q.y*optics.y,-depthClip.x*q.z-depthClip.y,-q.z);normal=turn(n);st=uv;}`,
 `#version 300 es
 precision highp float;
 in vec3 normal;
 in vec3 surfacePoint;
 uniform vec3 eye;
 uniform bool reachable;
 in vec2 st;
 uniform vec3 sun;
 uniform vec4 shade;
 uniform sampler2D map;
 uniform bool painted;
 out vec4 color;
 void main(){
   vec3 albedo=shade.rgb*(painted?texture(map,st).rgb:vec3(1.));
   vec3 n=normalize(normal), lit=albedo*(.55+.45*max(0.,dot(n,sun)));
   float glass=pow(1.-abs(dot(n,normalize(eye-surfacePoint))),3.);
   vec3 blue=mix(lit,vec3(.05,.49,.82),.62)+vec3(.11,.48,.58)*(.25+.72*glass);
   color=vec4(reachable?blue:lit,1.);
 }`);
 resources.push(['Program',p.p]);
 const uniform=name=>gl.getUniformLocation(p.p,name);
 const center=uniform('center'),spin=uniform('spin'),sun=uniform('sun'),shade=uniform('shade'),map=uniform('map'),painted=uniform('painted');
 const rigid=uniform('rigid'),basis=uniform('worldBasis'),reachable=uniform('reachable');
 gl.activeTexture(gl.TEXTURE5);
 const white=allocate("Texture");if(!white)throw Error("Apple GL reserve texture allocation failed.");gl.bindTexture(gl.TEXTURE_2D,white);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([255,255,255,255]));
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 for(const [image,bitmap] of bitmaps) {
  const tex=allocate("Texture");if(!tex)throw Error("Apple GL texture allocation failed.");gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,bitmap);
  gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  images.set(image,tex);
 }
 const meshes=model.parts.map(({pos,normal,uv,indices,shade,image})=>{
  const vao=allocate("VertexArray");if(!vao)throw Error("Apple GL mesh allocation failed.");gl.bindVertexArray(vao);
  for(const [i,values,n] of [[0,pos,3],[1,normal,3],[2,uv,2]]) {
   const buf=allocate("Buffer");if(!buf)throw Error("Apple GL buffer allocation failed.");gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,values,gl.STATIC_DRAW);
   gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,0,0);
  }
  const index=allocate("Buffer");if(!index)throw Error("Apple GL index allocation failed.");gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,index);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
  return {vao,num:indices.length,type:indices instanceof Uint8Array?gl.UNSIGNED_BYTE:indices instanceof Uint16Array?gl.UNSIGNED_SHORT:gl.UNSIGNED_INT,shade,texture:images.get(image)};
 });
 gl.bindVertexArray(null);
 const error=gl.getError();
 if(error!==gl.NO_ERROR)throw Error('Apple GL upload failed ('+error+').');
 return (bind,clip,direction,pose)=>{
   if(!pose)return;
   bind(p);gl.uniform2fv(p.depthClip,clip);gl.uniform3fv(center,pose.center);
   gl.uniform1i(rigid,pose.rigid);gl.uniform1i(reachable,pose.reachable);
   if(pose.rigid)gl.uniformMatrix3fv(basis,false,pose.axes);
   else gl.uniform2fv(spin,pose.spin);
   gl.uniform3fv(sun,direction);
   gl.activeTexture(gl.TEXTURE5);gl.uniform1i(map,5);
   for(const mesh of meshes){
    gl.uniform4fv(shade,mesh.shade);gl.uniform1i(painted,Number(Boolean(mesh.texture)));
    gl.bindTexture(gl.TEXTURE_2D,mesh.texture??white);gl.bindVertexArray(mesh.vao);gl.drawElements(gl.TRIANGLES,mesh.num,mesh.type,0);
   }
 };
 }catch(error){
   gl.bindVertexArray(null);
   for(const [kind,handle] of resources.reverse())gl['delete'+kind](handle);
   throw error;
 }
}
