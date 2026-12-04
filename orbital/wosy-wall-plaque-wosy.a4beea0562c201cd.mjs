// Freestanding face closes back to the ledger in station meters.
const actionKinds=["link","start","controls"];
export async function bindPlaquePolicy(bytes,coarse){
 const decoder=new TextDecoder(),words=[],palette=[];
 let wasm,profile,rect,projected,wire,drawLayout,write,summary;
 wasm=(await WebAssembly.instantiate(bytes,{plaque_view:{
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
   const positions=[];
   for(let i=0;i<corners.length;i+=2)positions.push(corners[i].toFixed(3)+"% "+corners[i+1].toFixed(3)+"%");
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
 return {words,forms,wasm,palette,description(page){summary="";const id=wasm.plaque_description(page);return {action:words[id],summary};},mesh(form){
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
export function positionPlaqueLink(link,projected){
 if(link.dataset.pointerGrip==="1")return;
 if(!projected){link.hidden=true;return;}
 const [x,y,w,h,clip]=projected,px=n=>n.toFixed(2)+"px";
 const next=[px(x),px(y),px(w),px(h),clip];
 if(link.dataset.projection!==next.join("|")){
   [link.style.left,link.style.top,link.style.width,link.style.height,link.style.clipPath]=next;
   link.dataset.projection=next.join("|");
 }
 link.hidden=false;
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
  const all=Promise.all([loadFont('Plaque Wosy Sans',chalkAssets.sans),loadFont('Plaque Wosy Annotation',chalkAssets.annotation),loadImage(chalkAssets.woby)]);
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
 canvas.width=Math.max(1,canvas.clientWidth);
 canvas.height=Math.max(1,canvas.clientHeight);
 canvas.setAttribute('content','drawable');
 const mascot=await prepareChalkAssets({
  timeout:policy.wasm.plaque_page_recipe(0,0,1),
  async loadFont(name,src){
   const font=new FontFace(name,`url("${src.href}") format("woff2")`,{weight:name.endsWith("Sans")?"600":"400"});
   await font.load();document.fonts.add(font);
  },
  async loadImage(src){
   const sprite=document.createElement("img");
   sprite.alt="";sprite.src=src.href;
   await sprite.decode();return sprite;
  }
 });
 const {forms,words,wasm,palette}=policy;
 const [board,white,yellow,frame,dim]=palette;
 const makeArt=(form,page)=>{
  const measure=key=>wasm.plaque_measure(form.id,key),art=document.createElement("div");
  art.setAttribute("drawable","");art.setAttribute("aria-hidden","true");
  art.style.cssText=`width:${form.w}px;height:${form.h}px;box-sizing:border-box;position:relative;background:${board};color:${white};border:0;font:600 36px/1.12 "Plaque Wosy Sans",sans-serif;pointer-events:none;background-image:radial-gradient(ellipse at 27% 45%,#24242455,transparent 67%),radial-gradient(ellipse at 76% 14%,#24242482,transparent 74%);box-shadow:inset 0 0 0 12px #454545,inset 0 0 0 15px #7775,inset 0 0 64px #0008;`;
  const add=(tag,content,style,into=art)=>{
   const node=document.createElement(tag);node.textContent=content;node.style.cssText=style;into.append(node);return node;
  };
  const pin=(x,y,w,css="")=>`position:absolute;left:${x}px;top:${y}px;width:${w}px;margin:0;${css}`;
  const sprite=mascot.cloneNode();
  sprite.style.cssText=pin(measure(0),measure(1),measure(2),"height:"+measure(3)+"px;object-fit:contain");
  art.append(sprite);
  const [lx,ly,lw,lh]=form.link;
  add("h1",words[7],pin(lx,ly,lw,`height:${lh}px;display:flex;align-items:center;font-size:${measure(4)}px;letter-spacing:-.07em;line-height:1;color:${yellow};text-decoration:underline;text-decoration-thickness:2px;text-underline-offset:9px`));
  const side=measure(5);
  const content=add("div","",pin(side,wasm.plaque_page_recipe(page,4,0),form.w-side*2,
    `display:flex;flex-direction:column;gap:${measure(6)}px;letter-spacing:-.017em`));
  if(!wasm.plaque_page_recipe(page,3,0)){
   add("p",words[wasm.plaque_page_recipe(page,1,0)],`margin:0;font-size:${measure(7)}px;line-height:1.11;text-wrap:balance;color:${white}`,content);
   add("p",words[wasm.plaque_page_recipe(page,1,1)],`margin:0;font-size:${measure(8)}px;line-height:1.12;text-wrap:balance;color:${dim}`,content);
   add("p",words[wasm.plaque_page_recipe(page,1,2)],`margin:0;max-width:${measure(9)}px;font-size:${measure(10)}px;line-height:1.05;text-wrap:balance;color:${yellow};letter-spacing:-.028em`,content);
  }else{
   add("h2",words[wasm.plaque_page_recipe(page,1,0)],`font-size:${measure(11)}px;margin:0 0 7px;color:${white};letter-spacing:-.04em`,content);
   for(let lane=0,slot;(slot=wasm.plaque_page_recipe(page,5,lane))<words.length;lane++){
    const [key,verb]=[words[slot],words[slot+1]];
    const row=add("div","",`display:grid;grid-template-columns:${measure(12)+"%"} minmax(0,1fr);gap:12px;min-height:${measure(13)}px;align-items:baseline;font-size:${measure(14)}px`,content);
    add("span",key,`color:${yellow}`,row);add("span",verb,`color:${white}`,row);
   }
   add("p",words[wasm.plaque_page_recipe(page,1,1)],`margin:6px 0 0;font-size:${measure(15)}px;color:${dim}`,content);
  }
  const divider=form.start[1];
  add("div","",pin(side,divider,form.w-side*2,`height:2px;background:repeating-linear-gradient(90deg,${frame} 0 24px,#343434 24px 29px)`));
  for(const [lane,[kind,label]] of [["start",words[wasm.plaque_page_recipe(page,7,0)]],["controls",words[wasm.plaque_page_recipe(page,2,0)]]].entries()){
   const [x,y,w,h]=form[kind];
   add("span",label,pin(x,y,w,`height:${h}px;display:grid;place-items:center;font-size:${measure(16)}px;letter-spacing:-.046em;color:${palette[wasm.plaque_page_recipe(page,8,lane)]};text-decoration:underline;text-decoration-thickness:2px;text-underline-offset:9px`));
  }
  canvas.append(art);return art;
 };
 const pageCount=wasm.plaque_page_recipe(0,6,0);
 const arts=forms.slice(0,pageCount).flatMap(form=>Array.from({length:pageCount},(_,page)=>({form,page,art:makeArt(form,page)})));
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
   float sun=max(0.,dot(normalize(vec3(1.,0.,.11)),sunDirection));
   vec3 front=texture(art,info.xy).rgb*(.90+.10*sun);
   vec2 edge=min(info.xy-linkBounds.xy,linkBounds.zw-info.xy);
   float bound=min(edge.x,edge.y);
   if(linkFocus>.5&&bound>=0.&&bound<.009)front=vec3(.98,.96,.86);
   pixel=vec4(mix(vec3(.19),front,step(.5,info.z)),1.);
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
     if(item.size)continue;
     const {width,height}=canvas.getElementImageDefaultSize(item.art);
     if(!wasm.plaque_art_admitted(width,height))continue;
     item.size=[Math.ceil(width),Math.ceil(height)];
     gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,item.tex);
     gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,...item.size,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
     gl.texElementSubImage2D(gl.TEXTURE_2D,0,0,0,item.art);gl.generateMipmap(gl.TEXTURE_2D);
     gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
     gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
     gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
     gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    }
    if(arts.every(item=>item.size)){stop();for(const item of arts)item.art.remove();resolve();}
   }catch(error){stop();reject(error);}
  }
  const timer=setTimeout(()=>{stop();reject(Error("The HTML-in-Canvas station sign did not paint."));},wasm.plaque_page_recipe(0,0,0));
  canvas.addEventListener("paint",paint);canvas.requestPaint();
 });
 refresh();
 let selected=arts[0];
 const actions=Object.fromEntries(actionKinds.map(kind=>[kind,{kind,request:null,visibility:null,pending:null,queries:Array.from({length:3},()=>gl.createQuery())}]));
 const compatible=(a,b,gesture=0)=>a&&b&&wasm.plaque_compatible(Number(a.gpu===b.gpu&&a.clip===b.clip),gesture,
   a.projected[0]-b.projected[0],a.projected[1]-b.projected[1],a.projected[2]-b.projected[2],a.projected[3]-b.projected[3]);
 const admit=a=>wasm.plaque_face_admitted(Boolean(a.visibility?.clear),Boolean(compatible(a.visibility,a.request)));
 function poll(){
  for(const a of Object.values(actions)){
   if(a.pending&&a.queries.every(q=>gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE))){
    const samples=a.queries.map(q=>Boolean(gl.getQueryParameter(q,gl.QUERY_RESULT)));
    a.visibility={...a.pending,clear:wasm.plaque_clear(...samples.map(Number)),sampledAt:performance.now()};a.pending=null;
   }
   if(a.request)positionPlaqueLink(a.request.link,admit(a)?a.request.projected:null);
  }
 }
 function needs(a){
  return Boolean(a.request&&!a.pending&&wasm.plaque_reprobe(Number(Boolean(compatible(a.visibility,a.request))),Number(Boolean(a.visibility?.clear)),performance.now()-(a.visibility?.sampledAt??0)));
 }
 function needsProbe(){return Object.values(actions).some(needs);}
 const draw=(bind,clip,sun,camera,links,active,phase)=>{
  const id=wasm.plaque_layout(canvas.clientWidth,canvas.clientHeight);
  selected=arts[wasm.plaque_art_index(id,wasm.plaque_state(0,0,0,0,0))];
  const gpu=meshes[id],enabled=wasm.plaque_state(1,Number(active),phase,0,0);
  const box=canvas.getBoundingClientRect();
  for(const [kind,a] of Object.entries(actions)){
   const link=links[kind],projected=(enabled&(1<<actionKinds.indexOf(kind)))?policy.project(gpu.form,camera,box,kind):null;
   a.request=projected?{link,gpu,projected,clip:Array.from(clip).join(",")}:null;
   if(!a.request)positionPlaqueLink(link,null);
  }
  poll();
  const focus=wasm.plaque_focus(...focused());
  bind(p);gl.uniform2fv(p.depthClip,clip);gl.uniform3fv(sunUniform,sun);gl.uniform1f(focusUniform,Number(Boolean(focus)));
  gl.uniform4fv(linkUniform,gpu.form.uv[actionKinds[focus-1]??"link"]);
  gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,selected.tex);gl.uniform1i(artUniform,5);
  gl.bindVertexArray(gpu.vao);gl.drawArrays(gl.TRIANGLES,0,gpu.count);
 };
 function observe(bind,clip){
  if(!needsProbe())return;
  bind(p);gl.uniform2fv(p.depthClip,clip);gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,selected.tex);
  gl.colorMask(false,false,false,false);gl.depthMask(false);gl.depthFunc(gl.LEQUAL);
  try{
   for(const a of Object.values(actions)){
    if(!needs(a)||a.queries.some(q=>!q))continue;
    const {gpu}=a.request;gl.bindVertexArray(gpu.vao);
    for(let i=0;i<a.queries.length;i++){
     gl.beginQuery(gl.ANY_SAMPLES_PASSED,a.queries[i]);
     gl.drawArrays(gl.POINTS,gpu.probeOffsets[actionKinds.indexOf(a.kind)]+i,1);
     gl.endQuery(gl.ANY_SAMPLES_PASSED);
    }
    a.pending=a.request;
   }
  }finally{gl.depthFunc(gl.LESS);gl.depthMask(true);gl.colorMask(true,true,true,true);}
 }
 Object.defineProperty(draw,"textureSize",{get:()=>selected.size});
 return Object.assign(draw,{poll,observe,needsProbe,
  hasAdmittedFace(kind){const a=actions[kind];return Boolean(admit(a));},
  captureGesture(kind){const a=actions[kind];return admit(a)?a.request:null;},
  stillAligned(kind,guard){return Boolean(compatible(guard,actions[kind].request,1));},
  suppress(links){for(const [kind,a] of Object.entries(actions)){a.request=null;a.visibility=null;positionPlaqueLink(links[kind],null);}}
 });
}
