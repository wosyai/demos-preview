const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const pfill='#d9fff7', minor='#b2f1ec', ember='#ffd0a1';
const routeTex=[0,0,512,224], statusTex=[0,224,512,124], alertTex=[0,352,512,90];
const atlasW=512,atlasH=448;
export function visorLayout(width,height,coarse,safe={left:0,right:0,top:0,bottom:0}){
 if(width<260||height<250)return null;
 const portrait=width<650,low=height<480;
 const left=Math.max(safe.left+9,10),right=Math.max(safe.right+9,10);
 const top=Math.max(safe.top+54,low?53:72);
 const capacity=width-left-right;
 const sideBySide=low&&width>=440;
 const routeW=Math.min(sideBySide?capacity*.54:portrait?capacity*.88:387,capacity),routeH=height<350&&width<440?84:low?94:112;
 const statusW=Math.min(sideBySide?capacity*.40:portrait?capacity*.66:241,capacity);
 const statusH=height<350&&width<440?44:low?48:58;
 return {
  route:[left,top,routeW,routeH],
  status:[width-right-statusW,sideBySide?top+8:coarse||portrait?Math.max(top+routeH+7,height-Math.max(125,safe.bottom+108)-statusH):top+8,statusW,statusH],
  alertW:Math.min(255,capacity*.82),alertH:37,
  width,height,portrait,low,
 };
}
function words(ctx,text,maxWidth,limit){
 const lines=[];let line='';
 const safe=String(text??'').replace(/\s+/gu,' ').trim();
 for(const token of safe.split(' ')){
  const merged=line?line+' '+token:token;
  if(ctx.measureText(merged).width<=maxWidth){line=merged;continue;}
  if(line){lines.push(line);line='';}
  if(lines.length===limit)break;
  if(ctx.measureText(token).width<=maxWidth){line=token;continue;}
  let fit=token;
  while(fit.length>1&&ctx.measureText(fit+'…').width>maxWidth)fit=fit.slice(0,-1);
  line=fit+'…';
 }
 if(lines.length<limit&&line)lines.push(line);
 if(lines.length===limit&&lines.join(' ').length<safe.length&&!lines.at(-1).endsWith('…')){
  let f=lines.at(-1);
  while(f.length&&ctx.measureText(f+'…').width>maxWidth)f=f.slice(0,-1);
  lines[limit-1]=f+'…';
 }
 return lines;
}
function stroke(ctx,pts,color){
 ctx.beginPath();pts.forEach(([x,y],i)=>i===0?ctx.moveTo(x,y):ctx.lineTo(x,y));
 ctx.strokeStyle=color;ctx.stroke();
}
function ink(ctx,string,x,y,size,weight,color,maxWidth,nt={}){
 const copy=String(string??'');
 if(!copy)return;
 ctx.save();
 ctx.font=weight+' '+size+'px '+(nt.mono?'ui-monospace, Consolas, monospace':'system-ui, sans-serif');
 ctx.lineJoin='round';
 ctx.lineWidth=nt.dim?2.65:3.15;
 ctx.strokeStyle=nt.dim?'rgba(1,14,22,.94)':'rgba(1,16,25,.91)';
 ctx.shadowColor='rgba(0,11,18,.75)';
 ctx.shadowBlur=2;
 ctx.strokeText(copy,x,y,maxWidth);
 ctx.shadowColor=color;
 ctx.shadowBlur=nt.dim?1.35:2.55;
 ctx.fillStyle=color;
 ctx.fillText(copy,x,y,maxWidth);
 ctx.restore();
}
function hairline(ctx,pts,tone,weight=.78){
 ctx.save();ctx.lineWidth=weight;ctx.shadowColor=tone;ctx.shadowBlur=2.6;
 stroke(ctx,pts,tone);
 ctx.restore();
}
function dotAt(ctx,x,y,r,tone){
 ctx.save();ctx.fillStyle=tone;ctx.shadowColor=tone;ctx.shadowBlur=4;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();ctx.restore();
}
function segmented(ctx,x,y,width,ratio,tone){
 if(ratio===null)return;
 const n=8,gap=2,cell=(width-(n-1)*gap)/n;
 if(!(cell>0))return;
 ctx.save();ctx.shadowColor=tone;
 for(let i=0;i<n;i++){
  const pos=x+i*(cell+gap),part=clamp(ratio*n-i,0,1);
  ctx.fillStyle='rgba(121,221,229,.19)';ctx.fillRect(pos,y,cell,1.9);
  if(part>0){ctx.shadowBlur=3;ctx.fillStyle=tone;ctx.fillRect(pos,y,cell*part,1.9);ctx.shadowBlur=0;}
 }
 ctx.restore();
}
const scalar=(s,pattern)=>{const r=s.match(pattern);return r?Number(r[1]):null;};
function visorNumbers(value){
 const text=String(value??''),parts=text.split(' · '),first=parts[0]||'';
 const state=/^[0-9.]+\s*m\/s$/u.test(first)?'FLIGHT':first;
 const speed=scalar(text,/(?:^| · )([0-9.]+)\s*m\/s(?= · |$)/u);
 const fuel=text.match(/Δv\s*([0-9.]+)\s*(?:\/\s*([0-9.]+))?/u);
 const air=text.match(/O[₂2]\s*([0-9.]+)\s*(min|%|s|m)?/u);
 const altitude=text.match(/ · ([0-9.]+)\s*km(?: · |$)/u)?.[1]??null;
 return {state,speed,altitude,fuel:fuel?fuel[1]:null,
  fuelRatio:fuel?.[2]&&Number(fuel[2])>0?clamp(Number(fuel[1])/Number(fuel[2]),0,1):null,
  oxygen:air?air[1]+(air[2]??''):null,oxygenRatio:air?.[2]==='%'?clamp(Number(air[1])/100,0,1):null,
  other:speed===null&&!fuel&&!air?parts.slice(1).join(' · '):''};
}
function contents(ctx,layout,report){
 const [,,w,H]=layout.route,[,,sW,sH]=layout.status;
 const contact=report.contact==='held'||report.contact==='recoil';
 const tone=report.contact==='recoil'?ember:pfill;
 ctx.clearRect(0,0,atlasW,atlasH);
 function tile(rect,width,height,fn){
  const [x,y,tw,th]=rect;
  ctx.save();ctx.translate(x,y);ctx.scale(tw/width,th/height);fn();ctx.restore();
 }
 tile(routeTex,w,H,()=>{
  const x=14,header=layout.low?13:14,y=layout.low?34:40;
  stroke(ctx,[[2,27],[2,9],[8,3],[39,3]],'rgba(39,114,132,.53)');
  hairline(ctx,[[2,29],[2,9],[8,3],[51,3]],'rgba(129,242,241,.80)');
  dotAt(ctx,7,header-2,1.2,contact?tone:'#72e1df');
  if(report.section)ink(ctx,report.section,x,header,layout.low?10.6:10.7,690,minor,w-24,{mono:true,dim:true});
  ink(ctx,report.objective,x,y,layout.low?18.5:layout.portrait?19.8:21.7,750,tone,w-23);
  let line1=report.contact==='recoil'?'Match drift':report.contact==='held'?'Thrust sideways':layout.portrait&&report.compact?report.compact:report.help||report.compact;
  const body=layout.low?12.5:13.8;
  ctx.font='630 '+body+'px system-ui, sans-serif';
  const lines=words(ctx,line1,w-25,layout.low?1:2);
  lines.forEach((text,i)=>ink(ctx,text,x,y+19+i*15,body,630,minor,w-24,{dim:true}));
  if(!contact&&report.prompt)ink(ctx,report.prompt,x,Math.min(H-8,y+21+lines.length*15),layout.low?11.5:12.25,710,pfill,w-25);
 });
 tile(statusTex,sW,sH,()=>{
  const {state,speed,altitude,fuel,fuelRatio,oxygen,oxygenRatio,other}=visorNumbers(report.readout);
  const x=5,y=layout.low?14:17;
  const edge=report.burn?'rgba(163,241,255,.85)':'rgba(117,228,226,.75)';
  hairline(ctx,[[sW-43,sH-2],[sW-8,sH-2],[sW-2,sH-9],[sW-2,sH-25]],edge);
  const status=report.zoom?report.zoom:report.burn?'THRUST':state;
  dotAt(ctx,x+2,y-3,1.6,report.burn?'#cbfaff':'#7ce2da');
  ink(ctx,status,x+9,y,layout.low?10.5:11.5,700,minor,sW-20,{mono:true,dim:true});
  const cols=(speed!==null?1:0)+(fuel!==null?1:0)+(oxygen!==null?1:0)+(altitude!==null?1:0);
  const col=(sW-16)/Math.max(1,cols);
  let index=0;
  for(const metric of [
    speed!==null?[speed.toFixed(1),'m/s',null]:null,
    fuel!==null?[fuel,'Δv',fuelRatio]:null,
    oxygen!==null?[oxygen,'O₂',oxygenRatio]:null,
    altitude!==null?[altitude,'km',null]:null,
  ]){
   if(!metric)continue;
   const xx=x+index*col,indexWidth=col-8;
   ink(ctx,metric[1],xx,y+13,layout.low?9.8:11,670,minor,indexWidth,{mono:true,dim:true});
   ink(ctx,metric[0],xx,y+(layout.low?26:29),layout.low?13.4:16.8,745,pfill,indexWidth,{mono:true});
   segmented(ctx,xx,y+(layout.low?29:34),Math.min(indexWidth,58),metric[2],edge);
   index++;
  }
  if(other)ink(ctx,other,x,y+22,12,650,pfill,sW-16);
 });
 if(report.alert)tile(alertTex,layout.alertW,layout.alertH,()=>{
  const width=layout.alertW,x=10;
  hairline(ctx,[[2,25],[2,14],[7,8]],'rgba(255,180,106,.88)');
  ink(ctx,report.alert,x,23,contact?16.25:13.4,contact?800:710,ember,width-17);
 });
}

// One WebGL draw for translucent visor glass plus Wosy-authoritative direction
// marks. Faces curve in eye space; no DOM or independent sim is rendered over it.
export function createVisorInstrument(gl,program,{canvasFactory=()=>document.createElement('canvas')}={}){
 const sheet=canvasFactory();sheet.width=atlasW;sheet.height=atlasH;
 const ctx=sheet.getContext('2d');if(!ctx)throw Error('Visor text canvas is unavailable');
 const pipeline=program(`#version 300 es
 uniform bool detached;
 uniform vec2 viewport;
 uniform vec4 zones[6];
 uniform vec4 texCoords[6];
 uniform float motion[6];
 out vec2 uv;
 out vec2 q;
 flat out int item;
 flat out float phase;
 void main(){
  const vec2 corners[6]=vec2[6](vec2(0,0),vec2(1,0),vec2(1,1),vec2(0,0),vec2(1,1),vec2(0,1));
  int ID=gl_VertexID/36,seg=(gl_VertexID%36)/6;
  vec2 c=corners[gl_VertexID%6];
  vec2 st=vec2((float(seg)+c.x)/6.,c.y);
  vec4 r=zones[ID];vec2 px=r.xy+r.zw*st;
  vec2 p=vec2(2.*px.x/viewport.x-1.,1.-2.*px.y/viewport.y);
  float deep=1.;
  // Whole equipment cursor is unwarped; text zones are actual bowed surfaces
  // in visor space. Keep the small curvature readable on the 390px layout.
  if(ID<3&&!detached){
    // Curved virtual surface within the helmet. Perspective remains after the
    // divide, rather than canceling the same weight on x/y and w.
    vec2 local=st-.5;
    float bend=.057*local.x*local.x+.020*local.y*local.y;
    vec2 panelCenter=vec2(2.*(r.x+r.z*.5)/viewport.x-1.,1.-2.*(r.y+r.w*.5)/viewport.y);
    p+=panelCenter*bend;
    p.y+=local.x*local.x*.032*(ID==1?1.:-1.);
    deep=1.+bend;
  }
  gl_Position=vec4(p,0.,deep);
  uv=mix(texCoords[ID].xy,texCoords[ID].zw,st);
  q=st;item=ID;phase=motion[ID];
 }`,`#version 300 es
 precision highp float;
 uniform sampler2D visorInk;
 in vec2 uv;
 in vec2 q;
 flat in int item;
 flat in float phase;
 out vec4 color;
 void main(){
  if(item<3){
    vec4 pigment=texture(visorInk,uv);
    float line=.982+.018*sin((q.y*113.-q.x*13.)*3.1415926);
    vec3 mint=pigment.rgb*(.96+.04*(1.-abs(q.x-.5)*2.));
    color=vec4(mint,pigment.a*line);
    return;
  }
  vec2 p=q-.5;
  float a=phase;
  vec2 v=mat2(cos(a),sin(a),-sin(a),cos(a))*p;
  float edge=1.;
  vec3 tint=vec3(.64,.93,.92);
  if(item==3){
    if(phase>1.)edge=abs((abs(p.x)+abs(p.y))*.76-.20);
    else edge=min(max(abs(p.x)-.022,abs(p.y)-.27),max(abs(p.y)-.022,abs(p.x)-.27));
  }else if(item==4){
    if(abs(phase)>7.) edge=abs(abs(p.x)+abs(p.y)-.26);
    else{
     float tip=abs(v.y)+v.x*.81-.167;
     edge=max(abs(tip),abs(v.x+.04)-.16);
    }
  }else{
    edge=max(abs(v.y)-.034,abs(v.x)-.28);
    edge=min(edge,max(abs(v.x-.12)-.035,abs(v.y)-.149));
    tint=vec3(1.,.73,.42);
  }
  float core=1.-smoothstep(.012,.040,edge);
  float halo=1.-smoothstep(.030,.100,edge);
  color=vec4(mix(tint,vec3(.87,1.,.99),core*.30),max(core*.94,halo*.29));
 }`);
 const prog=pipeline.p??pipeline;
 const atlas=gl.createTexture(),vao=gl.createVertexArray();
 const loc=name=>gl.getUniformLocation(prog,name);
 const v=loc('viewport'),z=loc('zones[0]'),tc=loc('texCoords[0]'),mt=loc('motion[0]'),inkLoc=loc('visorInk'),surfaceLoc=loc('detached');
 gl.activeTexture(gl.TEXTURE6);gl.bindTexture(gl.TEXTURE_2D,atlas);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 const coords=new Float32Array(24),zones=new Float32Array(24),motion=new Float32Array(6);
 for(const [i,[x,y,w,h]] of [routeTex,statusTex,alertTex].entries()){
  // Texels uploaded from DOM Canvas use the WebGL default non-flipped orientation.
  coords.set([(x+.7)/atlasW,(y+.7)/atlasH,(x+w-.7)/atlasW,(y+h-.7)/atlasH],i*4);
 }
 let textureMemo='',positionMemo='',message=null,drawLayout=null,active=false,uploaded=false;
 function prepare({width,height,coarse,safe,show,report,detached=false}){
  const layout=show?visorLayout(width,height,coarse,safe):null;
  if(!layout){
   const before=active;active=false;return before;
  }
  const r=report;
  const text=JSON.stringify([layout.route,layout.status,r.section,r.objective,r.help,r.compact,r.prompt,r.readout,r.zoom,r.burn,r.alert,r.contact,layout.alertW]);
  const pos=JSON.stringify([r.target,r.marker,r.warning,detached]);
  const dirty=!active||text!==textureMemo||pos!==positionMemo;
  if(text!==textureMemo){
   contents(ctx,layout,r);
   textureMemo=text;uploaded=false;
  }
  if(dirty){message=r;positionMemo=pos;drawLayout={...layout,detached};}
  active=true;return dirty;
 }
 function put(i,rect){zones.set(rect,i*4);}
 const hide=[-1024,-1024,1,1];
 function render(){
  if(!active)return false;
  const d=drawLayout,r=message;
  put(0,d.route);put(1,d.status);put(2,hide);put(3,hide);put(4,hide);put(5,hide);
  const point=(q,size)=>[clamp(q.x,-.9,.9)*d.width*.5+d.width*.5-size*.5,
                        -clamp(q.y,-.86,.86)*d.height*.5+d.height*.5-size*.5,size,size];
  if(r.marker&&r.marker.on){put(3,point(r.marker,21));motion[3]=r.marker.aim?2:0;}
  if(r.target&&r.target.on){put(4,point(r.target,26));motion[4]=[8,0,Math.PI,Math.PI*.5,-Math.PI*.5][r.target.edge]??8;}
  if(r.warning){
   put(5,point(r.warning,27));motion[5]=(r.warning.angle??0)*Math.PI/180;
   const [x,y]=point(r.warning,0);
   put(2,[clamp(x-d.alertW*.5,8,d.width-d.alertW-8),clamp(y-d.alertH-19,d.route[1]+d.route[3]+4,d.height-146),d.alertW,d.alertH]);
  }
  gl.activeTexture(gl.TEXTURE6);gl.bindTexture(gl.TEXTURE_2D,atlas);
  if(!uploaded){
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,sheet);uploaded=true;
  }
  gl.useProgram(prog);gl.uniform1i(inkLoc,6);gl.uniform1i(surfaceLoc,Number(d.detached));gl.uniform2f(v,d.width,d.height);
  gl.uniform4fv(z,zones);gl.uniform4fv(tc,coords);gl.uniform1fv(mt,motion);gl.bindVertexArray(vao);
  gl.disable(gl.DEPTH_TEST);gl.depthMask(false);gl.enable(gl.BLEND);
  gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  gl.drawArrays(gl.TRIANGLES,0,216);
  gl.disable(gl.BLEND);gl.depthMask(true);gl.enable(gl.DEPTH_TEST);
  return true;
 }
 return {prepare,render};
}

// Readable on demand, not a live countdown. Behind takes precedence over projection.
export function visorWarningReadout(cue,objective){
 if(!cue||cue.mode==='repair'&&cue.label===objective)return null;
 if(cue.mode==='repair')return {...cue,readout:cue.label};
 const directions=[];
 if(cue.mode==='behind')directions.push('behind you');
 else {
  if(Math.abs(cue.x)>.16)directions.push(cue.x>0?'right':'left');
  if(Math.abs(cue.y)>.16)directions.push(cue.y>0?'above':'below');
  if(!directions.length)directions.push('ahead');
 }
 return {...cue,readout:cue.label+' · '+directions.join(' and ')};
}
