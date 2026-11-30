// One rigid prop in station coordinates, independent of the active camera.
// Preserve the exact opening position and velocity; visibility never owns its lifetime.
// Conservative sphere/frustum intersection. A rendered prop may still be
// hidden by station geometry in WebGL's depth buffer. Neither cull changes pose.
export function appleInView(pose,camera,radius) {
 if(!pose||!camera)return false;
 const {eye,basis:[c,s,cp,sp],roll:[rc,rs],optics:[ox,oy]}=camera;
 if(!(ox>0&&oy>0))return false;
 const [px,py,pz]=pose.center.map((value,i)=>value-eye[i]);
 const qx=c*px+s*pz,qz=-s*px+c*pz;
 const ay=cp*py+sp*qz,d=sp*py-cp*qz;
 const x=rc*qx+rs*ay,y=-rs*qx+rc*ay;
 return d+radius>0&&Math.abs(x)*ox<=d+radius*Math.hypot(1,ox)
    &&Math.abs(y)*oy<=d+radius*Math.hypot(1,oy);
}

export function openApple(bytes,radius) {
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
 for(const {pos} of parts)for(let i=0;i<pos.length;i++)pos[i]=(pos[i]-pivot[i%3])*radius/r;
 return {parts,radius,image:i=>{const a=j.images[i];return new Blob([raw(j.bufferViews[a.bufferView])],{type:a.mimeType})}};
}

// Presentation-only substitute for the same Wosy sphere. No second object,
// own clock, interaction proxy, or asset-dependent physics.
export function fallbackApple(radius) {
 if(!Number.isFinite(radius)||radius<=0)throw Error('Invalid Wosy apple radius.');
 function part(sides,profile,shade){
  const pos=[],normal=[],uv=[],indices=[];
  for(let lat=0;lat<profile.length;lat++){
   const [y,r]=profile[lat];
   const prev=profile[Math.max(lat-1,0)],next=profile[Math.min(lat+1,profile.length-1)];
   const ny=prev[1]-next[1],nr=next[0]-prev[0],len=Math.hypot(ny,nr)||1;
   for(let i=0;i<sides;i++){
    const a=i*2*Math.PI/sides,x=Math.cos(a),z=Math.sin(a);
    pos.push(x*r*radius,y*radius,z*r*radius);
    normal.push(x*nr/len,ny/len,z*nr/len);uv.push(i/sides,lat/(profile.length-1));
    if(lat){
     const j=lat*sides+i,k=lat*sides+(i+1)%sides;
     indices.push(j-sides,j,k,j-sides,k,k-sides);
    }
   }
  }
  return {pos:new Float32Array(pos),normal:new Float32Array(normal),uv:new Float32Array(uv),
          indices:new Uint16Array(indices),shade,image:null};
 }
 const body=part(12,[[-.79,.01],[-.73,.37],[-.56,.66],[-.25,.84],[.13,.91],[.43,.85],
                     [.66,.61],[.72,.37],[.59,.14],[.59,.008]],[.87,.095,.075,1]);
 const stem=part(6,[[.56,.067],[.93,.049],[.945,.004]],[.35,.21,.10,1]);
 return {parts:[body,stem],radius};
}

export async function initApple(gl,program,view,radius) {
 let renderer;
 const pending=new Map();
 try {
  const response=await fetch(new URL('./art/kenney-apple.glb',import.meta.url),{signal:AbortSignal.timeout(2200)});
  if(!response.ok)throw Error('Apple asset was not available.');
  const model=openApple(await response.arrayBuffer(),radius);
  for(const {image} of model.parts)if(image!==null&&!pending.has(image))
   pending.set(image,await createImageBitmap(model.image(image),{colorSpaceConversion:'none'}));
  renderer=uploadApple(gl,program,view,model,pending);
  renderer.appearance='asset';
 }catch(error){
  if(gl.isContextLost())throw error;
  console.warn('Apple art unavailable; rendering the same Wosy object with reserve art.',error.message);
  renderer=uploadApple(gl,program,view,fallbackApple(radius),new Map());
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
   const axes=pose.axes, hasAxes=axes?.length===9&&axes.every(Number.isFinite);
   gl.uniform1i(rigid,Number(hasAxes));gl.uniform1i(reachable,Number(Boolean(pose.reachable)));
   if(hasAxes)gl.uniformMatrix3fv(basis,false,axes);
   else gl.uniform2fv(spin,[Math.cos(pose.angle),Math.sin(pose.angle)]);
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
