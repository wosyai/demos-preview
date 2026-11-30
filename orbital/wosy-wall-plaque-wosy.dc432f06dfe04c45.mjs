// Freestanding face closes back to the ledger in station meters.
const actionKinds=["link","start","controls"];
export async function bindPlaquePolicy(bytes,coarse){
 const decoder=new TextDecoder(),words=[];
 let wasm,profile,rect,projected;
 wasm=(await WebAssembly.instantiate(bytes,{plaque_view:{
  copy(slot,p,n){words[slot]=decoder.decode(new Uint8Array(wasm.memory.buffer,p,n));},
  profile(...values){profile=values;},
  rect(...values){rect=values;},
  projection(x,y,w,h,...corners){
   const positions=[];
   for(let i=0;i<corners.length;i+=2)positions.push(corners[i].toFixed(3)+"% "+corners[i+1].toFixed(3)+"%");
   projected=[x,y,w,h,"polygon("+positions.join(",")+")"];
  }
 }})).instance.exports;
 wasm._start();wasm.plaque_copy(Number(coarse));
 const forms=[0,1,2].map(id=>{
  wasm.plaque_profile(id);
  const [w,h,W,H,cx,cy,cz,planeX,planeZ,depthX,depthZ]=profile;
  const form={id,w,h,W,H,cx,cy,cz,planeX,planeZ,depthX,depthZ};
  actionKinds.forEach((kind,index)=>{wasm.plaque_rect(id,index);form[kind]=rect;});
  return form;
 });
 return {words,forms,wasm,project(form,camera,box,kind){
  projected=null;
  wasm.plaque_project(form.id,actionKinds.indexOf(kind),...camera.eye,...camera.basis,...camera.roll,...camera.optics,
    box.left,box.top,box.width,box.height);
  return projected;
 }};
}
const pt=(form,u,v)=>[form.cx+(u-.5)*form.W*form.planeX,form.cy+(.5-v)*form.H,form.cz-(u-.5)*form.W*form.planeZ];
const back=(form,p)=>[p[0]-form.depthX,p[1],p[2]-form.depthZ];
const makeMesh=form=>{
 const a=pt(form,0,0),b=pt(form,1,0),c=pt(form,1,1),d=pt(form,0,1),m=[];
 const emit=(x,y,z,t,k=0)=>{
  for(const [p,u,v] of [[x,0,0],[y,1,0],[z,1,1],[x,0,0],[z,1,1],[t,0,1]])m.push(...p,u,v,k);
 };
 emit(a,b,c,d,1);emit(back(form,a),back(form,b),b,a);emit(back(form,d),d,c,back(form,c));emit(b,back(form,b),back(form,c),c);emit(back(form,a),a,d,back(form,d));emit(back(form,b),back(form,a),back(form,d),back(form,c));
 // Two narrow box-section mounts register the thin plate to the original wall.
 for(const u of [.22,.78]){
  const [px,py,pz]=back(form,pt(form,u,.51)),rail=-1.618,halfZ=.047,halfY=.053;
  const A=[rail,py+halfY,pz-halfZ],B=[px,py+halfY,pz-halfZ],C=[px,py+halfY,pz+halfZ],D=[rail,py+halfY,pz+halfZ];
  const low=p=>[p[0],p[1]-halfY*2,p[2]];
  emit(A,B,C,D);emit(low(D),low(C),low(B),low(A));emit(A,low(A),low(B),B);emit(C,low(C),low(D),D);
 }
 return new Float32Array(m);
};
const linkUV=(form,kind="link")=>{
 const [x,y,w,h]=form[kind];return [x/form.w,y/form.h,(x+w)/form.w,(y+h)/form.h];
};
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
// A real Apollo head/eye rig is required by the opening composition. Keep the
// existing loading screen visible until that resource and the plaque both exist.
export async function waitForPlaqueSuit(bodyPromise,timeout=12000){
 let timer;
 try {
  const body=await Promise.race([bodyPromise,new Promise((_,reject)=>{
   timer=setTimeout(()=>reject(Error("The EVA suit did not finish loading.")),timeout);
  })]);
  if(!body?.stockEyeSeat)throw Error("The EVA helmet view could not be prepared.");
  return body;
 } finally {clearTimeout(timer);}
}
export const HTML_IN_CANVAS_ERROR='The Wosy spacewalk requires HTML-in-Canvas (Chrome 157 or another browser exposing the feature).';
export function supportsWosyWall(canvas,gl){
 return typeof gl.texElementSubImage2D==='function' &&
   typeof canvas.requestPaint==='function' &&
   typeof canvas.getElementImageDefaultSize==='function';
}
export const chalkPalette=Object.freeze({board:'#101010',white:'#f2f2eb',yellow:'#f5d34a',frame:'#515151',dim:'#c9c8c0'});
const chalkAssets=Object.freeze({
  woby:new URL("./woby-original-chalk.2a646aaa9eb14e75.webp",import.meta.url),
  sans:new URL("./wosy-original-semibold.e99a4258393f7465.woff2",import.meta.url),
  annotation:new URL("./wosy-original-annotation.dc603c8b97ea803c.woff2",import.meta.url)
});
export async function prepareChalkAssets({loadFont,loadImage,timeout=8000}){
 let timer;
 try {
  const all=Promise.all([loadFont('Plaque Wosy Sans',chalkAssets.sans),loadFont('Plaque Wosy Annotation',chalkAssets.annotation),loadImage(chalkAssets.woby)]);
  const [, , woby]=await Promise.race([all,new Promise((_,reject)=>{
   timer=setTimeout(()=>reject(Error("The Wosy chalkboard art did not finish loading.")),timeout);
  })]);
  return woby;
 } finally {clearTimeout(timer);}
}
export async function initWosyWall(canvas,gl,program,view,refresh,{policy,focused=()=>false}={}){
 if(!supportsWosyWall(canvas,gl))throw Error(HTML_IN_CANVAS_ERROR);
 // The snapshot uses canvas drawing-buffer pixels, not CSS pixels. A default
 // 300×150 buffer on a wide canvas otherwise compresses a 600×400 sign to ~107×61.
 canvas.width=Math.max(1,canvas.clientWidth);
 canvas.height=Math.max(1,canvas.clientHeight);
 canvas.setAttribute('content','drawable');
 const mascot=await prepareChalkAssets({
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
 const {board,white,yellow,frame,dim}=chalkPalette;
 const {forms,words,wasm}=policy;
 const makeArt=(form,page)=>{
  const portrait=form.id!==0,art=document.createElement("div");
  art.setAttribute("drawable","");art.setAttribute("aria-hidden","true");
  art.style.cssText=`width:${form.w}px;height:${form.h}px;box-sizing:border-box;position:relative;background:${board};color:${white};border:0;font:600 36px/1.12 "Plaque Wosy Sans",sans-serif;pointer-events:none;background-image:radial-gradient(ellipse at 27% 45%,#24242455,transparent 67%),radial-gradient(ellipse at 76% 14%,#24242482,transparent 74%);box-shadow:inset 0 0 0 12px #454545,inset 0 0 0 15px #7775,inset 0 0 64px #0008;`;
  const add=(tag,content,style,into=art)=>{
   const node=document.createElement(tag);node.textContent=content;node.style.cssText=style;into.append(node);return node;
  };
  const pin=(x,y,w,css="")=>`position:absolute;left:${x}px;top:${y}px;width:${w}px;margin:0;${css}`;
  const sprite=mascot.cloneNode();
  sprite.style.cssText=portrait?pin(519,34,130,"height:111px;object-fit:contain"):pin(832,30,144,"height:115px;object-fit:contain");
  art.append(sprite);
  const [lx,ly,lw,lh]=form.link;
  add("h1",words[7],pin(lx,ly,lw,`height:${lh}px;display:flex;align-items:center;font-size:${portrait?76:82}px;letter-spacing:-.07em;line-height:1;color:${yellow};text-decoration:underline;text-decoration-thickness:2px;text-underline-offset:9px`));
  const side=portrait?61:64;
  const content=add("div","",pin(side,portrait?150:150,form.w-side*2,
    `display:flex;flex-direction:column;gap:${portrait?16:10}px;letter-spacing:-.017em`));
  if(page===0){
   add("p",words[0],`margin:0;font-size:${portrait?35:33}px;line-height:1.11;text-wrap:balance;color:${white}`,content);
   add("p",words[1],`margin:0;font-size:${portrait?34:31}px;line-height:1.12;text-wrap:balance;color:${dim}`,content);
   add("p",words[2],`margin:0;max-width:${portrait?580:820}px;font-size:${portrait?42:39}px;line-height:1.05;text-wrap:balance;color:${yellow};letter-spacing:-.028em`,content);
  }else{
   add("h2",words[3],`font-size:${portrait?49:42}px;margin:0 0 7px;color:${white};letter-spacing:-.04em`,content);
   for(let slot=11;slot<words.length;slot+=2){
    const [key,verb]=[words[slot],words[slot+1]];
    const row=add("div","",`display:grid;grid-template-columns:${portrait?"43%":"33%"} minmax(0,1fr);gap:12px;min-height:${portrait?47:33}px;align-items:baseline;font-size:${portrait?36:31}px`,content);
    add("span",key,`color:${yellow}`,row);add("span",verb,`color:${white}`,row);
   }
   add("p",words[6],`margin:6px 0 0;font-size:${portrait?32:29}px;color:${dim}`,content);
  }
  const divider=form.start[1];
  add("div","",pin(side,divider,form.w-side*2,`height:2px;background:repeating-linear-gradient(90deg,${frame} 0 24px,#343434 24px 29px)`));
  for(const [kind,label] of [["start",words[5]],["controls",words[page===0?3:4]]]){
   const [x,y,w,h]=form[kind];
   add("span",label,pin(x,y,w,`height:${h}px;display:grid;place-items:center;font-size:${portrait?44:41}px;letter-spacing:-.046em;color:${kind==="start"?yellow:white};text-decoration:underline;text-decoration-thickness:2px;text-underline-offset:9px`));
  }
  canvas.append(art);return art;
 };
 const arts=forms.slice(0,2).flatMap(form=>[0,1].map(page=>({form,page,art:makeArt(form,page)})));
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
  const mesh=makeMesh(form),vao=gl.createVertexArray(),vbo=gl.createBuffer();
  const m=(a,b,v)=>a+(b-a)*v;
  const probes=actionKinds.flatMap(kind=>{
   const [l,t,r,b]=linkUV(form,kind);
   return [.30,.50,.70].map(x=>[m(l,r,x),m(t,b,.50)]);
  });
  const wire=new Float32Array(mesh.length+probes.length*6);wire.set(mesh);
  probes.forEach(([x,y],i)=>{
   const q=pt(form,x,y);
   // Subpixel depth tolerance for rounding of the point's raster centre.
   q[0]+=.010*form.planeZ;q[2]+=.010*form.planeX;
   wire.set([...q,0,0,0],mesh.length+6*i);
  });
  gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vbo);gl.bufferData(gl.ARRAY_BUFFER,wire,gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,24,0);
  gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.FLOAT,false,24,12);
  return {form,vao,count:mesh.length/6};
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
     if(width<300||height<180)continue;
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
  const timer=setTimeout(()=>{stop();reject(Error("The HTML-in-Canvas station sign did not paint."));},4000);
  canvas.addEventListener("paint",paint);canvas.requestPaint();
 });
 refresh();
 let selected=arts[0];
 const actions=Object.fromEntries(actionKinds.map(kind=>[kind,{kind,request:null,visibility:null,pending:null,queries:Array.from({length:3},()=>gl.createQuery())}]));
 const compatible=(a,b,gesture=0)=>a&&b&&wasm.plaque_compatible(Number(a.gpu===b.gpu&&a.clip===b.clip),gesture,
   a.projected[0]-b.projected[0],a.projected[1]-b.projected[1],a.projected[2]-b.projected[2],a.projected[3]-b.projected[3]);
 function poll(){
  for(const a of Object.values(actions)){
   if(a.pending&&a.queries.every(q=>gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE))){
    const samples=a.queries.map(q=>Boolean(gl.getQueryParameter(q,gl.QUERY_RESULT)));
    a.visibility={...a.pending,clear:wasm.plaque_clear(...samples.map(Number)),sampledAt:performance.now()};a.pending=null;
   }
   if(a.request)positionPlaqueLink(a.request.link,a.visibility?.clear&&compatible(a.visibility,a.request)?a.request.projected:null);
  }
 }
 function needs(a){
  return Boolean(a.request&&!a.pending&&wasm.plaque_reprobe(Number(Boolean(compatible(a.visibility,a.request))),Number(Boolean(a.visibility?.clear)),performance.now()-(a.visibility?.sampledAt??0)));
 }
 function needsProbe(){return Object.values(actions).some(needs);}
 const draw=(bind,clip,sun,camera,links,active,phase)=>{
  const id=wasm.plaque_layout(canvas.clientWidth,canvas.clientHeight);
  selected=arts[(id===0?0:2)+wasm.plaque_state(0,0,0,0,0)];
  const gpu=meshes[id],enabled=wasm.plaque_state(1,Number(active),phase,0,0);
  const box=canvas.getBoundingClientRect();
  for(const [kind,a] of Object.entries(actions)){
   const link=links[kind],projected=(enabled&(1<<actionKinds.indexOf(kind)))?policy.project(gpu.form,camera,box,kind):null;
   a.request=projected?{link,gpu,projected,clip:Array.from(clip).join(",")}:null;
   if(!a.request)positionPlaqueLink(link,null);
  }
  poll();
  const focus=focused();
  bind(p);gl.uniform2fv(p.depthClip,clip);gl.uniform3fv(sunUniform,sun);gl.uniform1f(focusUniform,Number(Boolean(focus)));
  gl.uniform4fv(linkUniform,linkUV(gpu.form,focus||"link"));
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
     gl.drawArrays(gl.POINTS,gpu.count+3*actionKinds.indexOf(a.kind)+i,1);
     gl.endQuery(gl.ANY_SAMPLES_PASSED);
    }
    a.pending=a.request;
   }
  }finally{gl.depthFunc(gl.LESS);gl.depthMask(true);gl.colorMask(true,true,true,true);}
 }
 Object.defineProperty(draw,"textureSize",{get:()=>selected.size});
 return Object.assign(draw,{poll,observe,needsProbe,
  hasAdmittedFace(kind){const a=actions[kind];return Boolean(a.visibility?.clear&&compatible(a.visibility,a.request));},
  captureGesture(kind){const a=actions[kind];return a.visibility?.clear&&compatible(a.visibility,a.request)?a.request:null;},
  stillAligned(kind,guard){return Boolean(compatible(guard,actions[kind].request,1));},
  suppress(links){for(const [kind,a] of Object.entries(actions)){a.request=null;a.visibility=null;positionPlaqueLink(links[kind],null);}}
 });
}
