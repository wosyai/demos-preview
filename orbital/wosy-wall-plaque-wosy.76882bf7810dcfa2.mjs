import {requireCleanGpu} from "./scene-render-policy.efbbd417b59ad9f0.mjs";
// Freestanding face closes back to the ledger in station meters.
const actionKinds=["link","start","controls"];
export async function bindPlaquePolicy(bytes,coarse){
 const decoder=new TextDecoder(),words=[],palette=[];
 let wasm,profile,rect,projected,wire,drawLayout,write,summary,draw,surface,cssValues,queryFact;
 const read=(p,n)=>decoder.decode(new Uint8Array(wasm.memory.buffer,p,n));
 wasm=(await WebAssembly.instantiate(bytes,{plaque_view:{
  query_fact:index=>Number(queryFact(index)),probe_now:()=>performance.now(),
  css_length:slot=>cssValues[slot].length,css_unit:(slot,i)=>cssValues[slot].charCodeAt(i),
  node(parent,p,n,word){draw.node(parent,read(p,n),word<0?"":words[word]);},
  style(p,n){draw.style(read(p,n));}, number(value){draw.style(String(value));},
  surface(...values){surface=values;},
  paint_color(slot){draw.style(palette[slot]);},
  copy(slot,p,n){words[slot]=decoder.decode(new Uint8Array(wasm.memory.buffer,p,n));},
  color(slot,p,n){palette[slot]=decoder.decode(new Uint8Array(wasm.memory.buffer,p,n));},
  summary_word(slot){summary+=words[slot];},
  summary_separator(p,n){summary+=decoder.decode(new Uint8Array(wasm.memory.buffer,p,n));},
  profile(...values){profile=values;},
  rect(...values){rect=values;},
  vertex(x,y,z,u,v,role){
   wire[write++]=x;wire[write++]=y;wire[write++]=z;wire[write++]=u;wire[write++]=v;wire[write++]=role;
  },
  draw_layout(count,total,...probeOffsets){drawLayout={count,probeOffsets};wire=new Float32Array(total*6);write=0;},
  projection(x,y,w,h,...corners){
   const positions=[],precision=wasm.plaque_binding(1,0);
   for(let i=0;i<corners.length;i+=2)positions.push(corners[i].toFixed(precision)+"% "+corners[i+1].toFixed(precision)+"%");
   projected=[x,y,w,h,"polygon("+positions.join(",")+")"];
  }
 }})).instance.exports;
 wasm._start();wasm.plaque_copy(Number(coarse));wasm.plaque_palette();
 const forms=[0,1,2].map(id=>{
  wasm.plaque_profile(id);
  const [w,h,W,H,cx,cy,cz,planeX,planeZ,depthX,depthZ]=profile;
  const form={id,w,h,W,H,cx,cy,cz,planeX,planeZ,depthX,depthZ};
  form.uv=Object.create(null);
  actionKinds.forEach((kind,index)=>{wasm.plaque_rect(id,index);form[kind]=rect;wasm.plaque_uv(id,index);form.uv[kind]=rect;});
  return form;
 });
 return {words,forms,wasm,palette,surface,
 queriesReady(queries,read){
  queryFact=index=>read(queries[index]);
  try{return Boolean(wasm.plaque_query_ready());}
  finally{queryFact=null;}
 },
 style(slot,values,same,apply){
  cssValues=values;
  try{
   if(wasm.plaque_style_observe(0,slot,same)===1){
    apply();
    if(wasm.plaque_style_observe(1,slot,same)!==1)throw Error("WOSY plaque style observation storage unavailable.");
   }
  }finally{cssValues=null;}
 },art(id,page,sink){draw=sink;try{wasm.plaque_art(id,page);}finally{draw=null;}},description(page){summary="";const id=wasm.plaque_description(page);return {action:words[id],summary};},mesh(form){
  wasm.plaque_mesh(form.id);
  if(write!==wire.length)throw Error("The Wosy plaque mesh wire is incomplete.");
  const mesh={wire,...drawLayout};wire=null;return mesh;
 },project(form,camera,box,kind){
  projected=null;
  wasm.plaque_project(form.id,actionKinds.indexOf(kind),...camera.eye,...camera.basis,...camera.roll,...camera.optics,
    box.left,box.top,box.width,box.height);
  return projected;
 }};
}
function positionPlaqueLink(link,projected,effect,write,precision){
 if(!effect)return;
 link.hidden=effect!==2;
 if(effect!==2)return;
 const [x,y,w,h,clip]=projected,px=n=>n.toFixed(precision)+"px";
 const next=[px(x),px(y),px(w),px(h),clip];
 write(next,()=>{[link.style.left,link.style.top,link.style.width,link.style.height,link.style.clipPath]=next;});
}
export const HTML_IN_CANVAS_ERROR='The Wosy spacewalk requires HTML-in-Canvas (Chrome 157 or another browser exposing the feature).';
export function supportsWosyWall(canvas,gl){
 return typeof gl.texElementSubImage2D==='function' &&
   typeof canvas.requestPaint==='function' &&
   typeof canvas.getElementImageDefaultSize==='function';
}
const chalkAssets=Object.freeze({
  woby:new URL("./woby-original-chalk.2a646aaa9eb14e75.webp",import.meta.url),
  sans:new URL("./wosy-original-semibold.e99a4258393f7465.woff2",import.meta.url),
  annotation:new URL("./wosy-original-annotation.dc603c8b97ea803c.woff2",import.meta.url)
});
export async function prepareChalkAssets({loadFont,loadImage,timeout}){
 let timer;
 try {
  const all=Promise.all([loadFont('Plaque Wosy Sans',chalkAssets.sans,0),loadFont('Plaque Wosy Annotation',chalkAssets.annotation,1),loadImage(chalkAssets.woby)]);
  const [, , woby]=await Promise.race([all,new Promise((_,reject)=>{
   timer=setTimeout(()=>reject(Error("The Wosy chalkboard art did not finish loading.")),timeout);
  })]);
  return woby;
 } finally {clearTimeout(timer);}
}
export async function initWosyWall(canvas,gl,program,view,refresh,{policy,focused=()=>[]}={}){
 if(!supportsWosyWall(canvas,gl))throw Error(HTML_IN_CANVAS_ERROR);
 // The snapshot uses canvas drawing-buffer pixels, not CSS pixels. A default
 // 300×150 buffer on a wide canvas otherwise compresses a 600×400 sign to ~107×61.
 canvas.width=policy.wasm.plaque_pixels(0,canvas.clientWidth);
 canvas.height=policy.wasm.plaque_pixels(0,canvas.clientHeight);
 canvas.setAttribute('content','drawable');
 const mascot=await prepareChalkAssets({
  timeout:policy.wasm.plaque_page_recipe(0,0,1),
  async loadFont(name,src,slot){
   const font=new FontFace(name,`url("${src.href}") format("woff2")`,{weight:String(policy.wasm.plaque_binding(2,slot))});
   await font.load();document.fonts.add(font);
  },
  async loadImage(src){
   const sprite=document.createElement("img");
   sprite.alt="";sprite.src=src.href;
   await sprite.decode();return sprite;
  }
 });
 const {forms,wasm}=policy;
 const makeArt=(form,page)=>{
  const nodes=[],styles=[];
  policy.art(form.id,page,{
   node(parent,tag,text){
    const el=tag==="img"?mascot.cloneNode():document.createElement(tag);
    if(parent>=0&&tag!=="img")el.textContent=text;
    if(parent>=0)nodes[parent].append(el);
    nodes.push(el);styles.push("");
   },
   style(fragment){styles[styles.length-1]+=fragment;}
  });
  for(let i=0;i<nodes.length;i++)nodes[i].style.cssText=styles[i];
  const art=nodes[0];art.setAttribute("drawable","");art.setAttribute("aria-hidden","true");
  canvas.append(art);return art;
 };
 const arts=Array.from({length:wasm.plaque_art_count()},(_,slot)=>{
  const form=forms[wasm.plaque_art_variant(slot,0)],page=wasm.plaque_art_variant(slot,1);
  return {slot,form,page,art:makeArt(form,page)};
 });
 const [normalZ,ambient,diffuse,edgeWidth,highlightR,highlightG,highlightB,edgeGray,roleBoundary]=policy.surface.map(v=>Number.isInteger(v)?v.toFixed(1):String(v));
 const p=program(`#version 300 es
 layout(location=0)in vec3 pos;
 layout(location=1)in vec3 tex;
 out vec3 info;
 uniform vec2 depthClip;
 ${view}
 void main(){vec3 q=toEye(pos);gl_PointSize=1.;gl_Position=vec4(q.x*optics.x,q.y*optics.y,-depthClip.x*q.z-depthClip.y,-q.z);info=tex;}`,
 `#version 300 es
 precision mediump float;
 in vec3 info;
 uniform sampler2D art;
 uniform vec3 sunDirection;
 uniform float linkFocus;
 uniform vec4 linkBounds;
 out vec4 pixel;
 void main(){
   float sun=max(0.,dot(normalize(vec3(1.,0.,${normalZ})),sunDirection));
   vec3 front=texture(art,info.xy).rgb*(${ambient}+${diffuse}*sun);
   vec2 edge=min(info.xy-linkBounds.xy,linkBounds.zw-info.xy);
   float bound=min(edge.x,edge.y);
   if(linkFocus>.5&&bound>=0.&&bound<${edgeWidth})front=vec3(${highlightR},${highlightG},${highlightB});
   pixel=vec4(mix(vec3(${edgeGray}),front,step(${roleBoundary},info.z)),1.);
 }`);
 const artUniform=gl.getUniformLocation(p.p,"art"),sunUniform=gl.getUniformLocation(p.p,"sunDirection"),focusUniform=gl.getUniformLocation(p.p,"linkFocus"),linkUniform=gl.getUniformLocation(p.p,"linkBounds");
 const makeGpuMesh=form=>{
  const {wire,count,probeOffsets}=policy.mesh(form),vao=gl.createVertexArray(),vbo=gl.createBuffer();
  gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vbo);gl.bufferData(gl.ARRAY_BUFFER,wire,gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,24,0);
  gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.FLOAT,false,24,12);
  return {form,vao,count,probeOffsets};
 };
 const meshes=forms.map(makeGpuMesh);
 for(const item of arts){item.tex=gl.createTexture();}
 gl.bindVertexArray(null);
 await new Promise((resolve,reject)=>{
  const stop=()=>{clearTimeout(timer);canvas.removeEventListener("paint",paint);};
  function paint(){
   try{
    for(const item of arts){
     if(!wasm.plaque_upload(0,item.slot,0,0))continue;
     const {width,height}=canvas.getElementImageDefaultSize(item.art);
     if(!wasm.plaque_upload(1,item.slot,width,height))continue;
     const size=[wasm.plaque_upload_size(item.slot,0),wasm.plaque_upload_size(item.slot,1)];
     requireCleanGpu(gl);
     gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,item.tex);
     gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,...size,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
     gl.texElementSubImage2D(gl.TEXTURE_2D,0,0,0,item.art);gl.generateMipmap(gl.TEXTURE_2D);
     gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
     gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
     gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
     gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
     requireCleanGpu(gl);
     wasm.plaque_upload(2,item.slot,0,0);
    }
    if(wasm.plaque_upload(3,0,0,0)){stop();for(const item of arts)item.art.remove();resolve();}
   }catch(error){wasm.plaque_upload(4,0,0,0);stop();reject(error);}
  }
  const timer=setTimeout(()=>{wasm.plaque_upload(4,0,0,0);stop();reject(Error("The HTML-in-Canvas station sign did not paint."));},wasm.plaque_page_recipe(0,0,0));
  canvas.addEventListener("paint",paint);canvas.requestPaint();
 });
 refresh();
 let selected=arts[0];
 const actions=actionKinds.map((kind,slot)=>({kind,slot,request:null,queries:Array.from({length:3},()=>gl.createQuery())}));
 const linkIndex=new WeakMap();
 const probe=(op,a,fact=0,row=null,now=0)=>wasm.plaque_probe(op,a.slot,row?.gpu.form.id??0,fact,
   ...(row?.projected.slice(0,4)??[0,0,0,0]),...(row?.clip??[0,0]),now);
 function projectLink(a,link,projected){
  linkIndex.set(link,a);
  positionPlaqueLink(link,projected,probe(9,a,Number(!!projected)),(values,apply)=>{
   policy.style(a.slot,values,a.lastStyled===link,apply);
   a.lastStyled=link;
  },wasm.plaque_binding(0,0));
 }
 const admit=a=>Boolean(probe(5,a));
 function poll(){
  for(const a of actions){
   if(probe(3,a)&&policy.queriesReady(a.queries,q=>gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE))){
    const samples=a.queries.map(q=>Number(Boolean(gl.getQueryParameter(q,gl.QUERY_RESULT))));
    probe(2,a,wasm.plaque_clear(...samples),null,performance.now());
   }
   if(a.request)projectLink(a,a.request.link,admit(a)?a.request.projected:null);
  }
 }
 function needs(a){return Boolean(probe(4,a,0,null,performance.now()));}
 function needsProbe(){return Boolean(wasm.plaque_probe_needed());}
 const draw=(bind,clip,sun,camera,links,active,phase)=>{
  const id=wasm.plaque_layout(canvas.clientWidth,canvas.clientHeight);
  selected=arts[wasm.plaque_art_index(id,wasm.plaque_state(0,0,0,0,0))];
  const gpu=meshes[id],enabled=wasm.plaque_state(1,Number(active),phase,0,0);
  const box=canvas.getBoundingClientRect();
  for(const a of actions){
   const link=links[a.kind],projected=(enabled&(1<<a.slot))?policy.project(gpu.form,camera,box,a.kind):null;
   a.request=projected?{link,gpu,projected,clip:Array.from(clip)}:null;
   probe(0,a,Number(!!projected),a.request);
   if(!a.request)projectLink(a,link,null);
  }
  poll();
  const focus=wasm.plaque_focused(...focused());
  bind(p);gl.uniform2fv(p.depthClip,clip);gl.uniform3fv(sunUniform,sun);gl.uniform1f(focusUniform,Number(Boolean(focus)));
  gl.uniform4fv(linkUniform,gpu.form.uv[actionKinds[wasm.plaque_focus_slot(focus)]]);
  gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,selected.tex);gl.uniform1i(artUniform,5);
  gl.bindVertexArray(gpu.vao);gl.drawArrays(gl.TRIANGLES,0,gpu.count);
 };
 function observe(bind,clip){
  if(!needsProbe())return;
  bind(p);gl.uniform2fv(p.depthClip,clip);gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,selected.tex);
  gl.colorMask(false,false,false,false);gl.depthMask(false);gl.depthFunc(gl.LEQUAL);
  try{
   for(const a of actions){
    if(!needs(a)||!policy.queriesReady(a.queries,Boolean))continue;
    const {gpu}=a.request;gl.bindVertexArray(gpu.vao);
    for(let i=0;i<a.queries.length;i++){
     gl.beginQuery(gl.ANY_SAMPLES_PASSED,a.queries[i]);
     gl.drawArrays(gl.POINTS,gpu.probeOffsets[a.slot]+i,1);
     gl.endQuery(gl.ANY_SAMPLES_PASSED);
    }
    probe(1,a);
   }
  }finally{gl.depthFunc(gl.LESS);gl.depthMask(true);gl.colorMask(true,true,true,true);}
 }
 Object.defineProperty(draw,"textureSize",{get:()=>[wasm.plaque_upload_size(selected.slot,0),wasm.plaque_upload_size(selected.slot,1)]});
 return Object.assign(draw,{poll,observe,needsProbe,
  linkVisible(link){const a=linkIndex.get(link);return !!a&&Boolean(probe(10,a));},
  holdLink(link,held){const a=linkIndex.get(link);if(a)probe(8,a,Number(held));},
  hasAdmittedFace(kind){return admit(actions[actionKinds.indexOf(kind)]);},
  captureGesture(kind){const a=actions[actionKinds.indexOf(kind)];return admit(a)?a.request:null;},
  stillAligned(kind,guard){return Boolean(probe(6,actions[actionKinds.indexOf(kind)],Number(!!guard),guard));},
  suppress(links){for(const a of actions){a.request=null;probe(7,a);projectLink(a,links[a.kind],null);}}
 });
}
