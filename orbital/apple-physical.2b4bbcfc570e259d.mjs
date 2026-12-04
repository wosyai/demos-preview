// One rigid prop in station coordinates, independent of the active camera.
// Preserve the exact opening position and velocity; visibility never owns its lifetime.
export function openApple(bytes,radius,policy) {
 const {length,offset:jsonOffset,base,bin}=policy.inspectApple(bytes);
 const j=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,jsonOffset,length)));
 const C={5121:Uint8Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array};
 function raw(view){
  const offset=view?.byteOffset,length=view?.byteLength;
  const address=policy.appleStart(base,bin,offset!=null,typeof offset==='number'?offset:NaN,typeof length==='number'?length:NaN,view?.buffer===0);
  if(address<0)throw Error('Invalid apple buffer view.');
  return new Uint8Array(bytes,address,length);
 }
 function accessor(i){
  const a=j.accessors[i],v=j.bufferViews[a?.bufferView],Type=C[a?.componentType],n=policy.glbArity(a?.type);
  const component=typeof a?.componentType==='number'?a.componentType:NaN,count=typeof a?.count==='number'?a.count:NaN;
  if(!policy.appleAccessShape(component,n,count,!!a?.sparse,!!a?.normalized))throw Error("Unexpected apple accessor.");
  const blob=raw(v),facts=[blob.byteLength,blob.byteOffset,component,count,a.byteOffset!=null,typeof a.byteOffset==='number'?a.byteOffset:NaN,
   v.byteStride!=null,typeof v.byteStride==='number'?v.byteStride:NaN,n];
  const start=policy.appleCheckedAccessor(0,...facts);
  if(start<0)throw Error("Invalid apple accessor range.");
  const stride=policy.appleCheckedAccessor(1,...facts);
  const result=new Type(policy.appleCheckedAccessor(2,...facts));
  for(let k=0,rows=policy.appleCheckedAccessor(3,...facts);k<rows;k++)
   result.set(new Type(bytes,policy.appleAccessorLane(start,0,stride,k,n,0),n),policy.appleAccessorLane(start,0,stride,k,n,1));
  return result;
 }
 const roots=j.scenes?.[policy.glbScene(j.scene!=null,j.scene)]?.nodes??[],node=j.nodes?.[roots[0]];
 if(!policy.appleNode(roots.length,node))throw Error('Expected the original static apple mesh.');
 const parts=j.meshes[node.mesh].primitives.map(p=>{
  if(!policy.applePrimitive(p.mode===undefined?policy.applePolicy(3,0):typeof p.mode==='number'?p.mode:NaN,typeof p.indices==='number'?p.indices:NaN))throw Error('Expected indexed triangles.');
  const pos=accessor(p.attributes.POSITION),normal=accessor(p.attributes.NORMAL);
  const uv=policy.applePolicy(2,p.attributes.TEXCOORD_0!==undefined)?accessor(p.attributes.TEXCOORD_0):new Float32Array(policy.appleUvSpan(0,pos.length)).fill(policy.appleUvSpan(1,pos.length)),indices=accessor(p.indices);
  if(!policy.appleAttributes(pos,normal,uv,indices))
    throw Error('Unexpected apple attribute data.');
  const material=j.materials?.[p.material]?.pbrMetallicRoughness??{},texture=material.baseColorTexture?.index;
  return {pos,normal,uv,indices,shade:policy.materialTint(material.baseColorFactor),image:texture===undefined?null:j.textures[texture].source};
 });
 if(!policy.normalizeApple(parts,radius))throw Error('Invalid or empty apple geometry.');
 return {parts,radius,image:i=>{const a=j.images[i];return new Blob([raw(j.bufferViews[a.bufferView])],{type:a.mimeType})}};
}

export async function initApple(gl,program,view,radius,policy) {
 let renderer;
 const pending=new Map();
 try {
  const response=await fetch(new URL('./kenney-apple.80617eb699d267f4.glb',import.meta.url),{signal:AbortSignal.timeout(policy.applePolicy(0,0))});
  if(!response.ok)throw Error('Apple asset was not available.');
  const model=openApple(await response.arrayBuffer(),radius,policy);
  for(let part=0;part<model.parts.length;part++){
   const image=policy.appleImageRequest(model.parts,part);
   if(image>=0)pending.set(image,await createImageBitmap(model.image(image),{colorSpaceConversion:'none'}));
  }
  renderer=uploadApple(gl,program,view,model,pending);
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
 const white=allocate("Texture");if(!white)throw Error("Apple GL untextured sampler allocation failed.");gl.bindTexture(gl.TEXTURE_2D,white);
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
  const painted=image!==null,texture=painted?images.get(image):white;
  if(!texture)throw Error("A required Apple material texture was not uploaded.");
  return {vao,num:indices.length,type:indices instanceof Uint8Array?gl.UNSIGNED_BYTE:indices instanceof Uint16Array?gl.UNSIGNED_SHORT:gl.UNSIGNED_INT,shade,texture,painted};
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
    gl.uniform4fv(shade,mesh.shade);gl.uniform1i(painted,Number(mesh.painted));
    gl.bindTexture(gl.TEXTURE_2D,mesh.texture);gl.bindVertexArray(mesh.vao);gl.drawElements(gl.TRIANGLES,mesh.num,mesh.type,0);
   }
 };
 }catch(error){
   gl.bindVertexArray(null);
   for(const [kind,handle] of resources.reverse())gl['delete'+kind](handle);
   throw error;
 }
}
