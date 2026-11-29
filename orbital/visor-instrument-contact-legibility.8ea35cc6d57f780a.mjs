const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const pfill='#ceefeb', minor='#9ac4c7', ember='#f6b77c';
const routeTex=[0,0,512,224], statusTex=[0,224,512,124], alertTex=[0,352,512,90];
const atlasW=512,atlasH=448;
export function visorLayout(width,height,coarse,safe={left:0,right:0,top:0,bottom:0}){
 if(width<260||height<250)return null;
 const portrait=width<650,low=height<480;
 const left=Math.max(safe.left+9,10),right=Math.max(safe.right+9,10);
 const top=Math.max(safe.top+54,low?53:72);
 const capacity=width-left-right;
 const sideBySide=low&&width>=440;
 const routeW=Math.min(sideBySide?capacity*.54:portrait?capacity*.92:410,capacity),routeH=height<350&&width<440?84:low?94:128;
 const statusW=Math.min(sideBySide?capacity*.40:portrait?capacity*.80:302,capacity);
 const statusH=height<350&&width<440?44:low?47:59;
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
function panel(ctx,x,y,w,h,tone,contact=false){
 const pts=[[0,5],[9,0],[w-17,0],[w,13],[w,h-8],[w-9,h],[11,h],[0,h-10]];
 ctx.save();ctx.translate(x,y);
 ctx.beginPath();pts.forEach(([a,b],i)=>i===0?ctx.moveTo(a,b):ctx.lineTo(a,b));ctx.closePath();
 const glass=ctx.createLinearGradient(0,0,w*.9,h);
 glass.addColorStop(0,contact?'rgba(3,14,21,.97)':'rgba(3,14,21,.87)');
 glass.addColorStop(.58,contact?'rgba(5,20,25,.93)':'rgba(5,20,25,.77)');
 glass.addColorStop(1,contact?'rgba(4,19,28,.88)':'rgba(4,19,28,.62)');
 ctx.fillStyle=glass;ctx.fill();ctx.lineWidth=1;ctx.strokeStyle='rgba(119,207,209,.39)';ctx.stroke();
 stroke(ctx,[[0,20],[0,6],[10,0],[Math.min(62,w*.35),0]],tone);
 stroke(ctx,[[w-33,h],[w-9,h],[w,h-8],[w,h-20]],'rgba(158,230,226,.61)');
 ctx.restore();
}
function ink(ctx,string,x,y,size,weight,color,maxWidth){
 ctx.fillStyle=color;ctx.font=weight+' '+size+'px system-ui, sans-serif';
 ctx.fillText(String(string??''),x,y,maxWidth);
}
function contents(ctx,layout,report){
 const [,,w,H]=layout.route,[,,sW,sH]=layout.status;
 const header=layout.low?14:16,title=layout.low?16:19;
 const contact=report.contact==='held'||report.contact==='recoil';
 const text=layout.low?10.7:12.5;
 ctx.clearRect(0,0,atlasW,atlasH);
 function tile(rect,width,height,fn){
  const [x,y,tw,th]=rect;
  ctx.save();ctx.translate(x,y);ctx.scale(tw/width,th/height);fn();ctx.restore();
 }
 tile(routeTex,w,H,()=>{
  panel(ctx,0,0,w,H,'rgba(246,183,124,.89)',report.contact);
  if(contact){
   ink(ctx,report.objective,13,layout.low?32:37,layout.low?20:24,800,pfill,w-28);
   ink(ctx,report.contact==='recoil'?'Match drift':'Thrust sideways',13,layout.low?60:69,layout.low?16:21,750,pfill,w-28);
   return;
  }
  ink(ctx,report.section,13,header,9.2,700,ember,w-28);
  ink(ctx,report.objective,13,header+23,title,730,pfill,w-28);
  ctx.font='470 '+text+'px system-ui, sans-serif';
  const lines=words(ctx,layout.portrait&&report.compact?report.compact:report.help||report.compact,w-28,H<90?1:layout.low?2:3);
  const row=layout.low?13:15;
  lines.forEach((l,i)=>ink(ctx,l,13,header+43+i*row,text,470,minor,w-28));
  const prompt=report.prompt||'';
  if(prompt){
   const size=layout.low?9.5:11;
   const y=H-11;
   ink(ctx,prompt,13,y,size,650,pfill,w-28);
  }
 });
 tile(statusTex,sW,sH,()=>{
  panel(ctx,0,0,sW,sH,report.burn?'rgba(130,225,249,.92)':'rgba(137,218,211,.8)',report.contact);
  ink(ctx,report.zoom?'EVA DATA  /  '+report.zoom:'EVA DATA  /  '+(report.burn?'THRUST ACTIVE':'FLIGHT'),13,17,9.2,700,minor,sW-25);
  if(contact){
   const items=String(report.readout).split(' · ');
   if(items.length===3){
    const col=(sW-26)/3;
    items.forEach((item,index)=>ink(ctx,item,13+index*col,sH-12,layout.low?13.5:17.5,800,pfill,col-4));
   }else ink(ctx,report.readout,13,sH-12,layout.low?13.5:17.5,800,pfill,sW-26);
  }else ink(ctx,report.readout,13,sH-12,layout.portrait?12:13.5,730,pfill,sW-26);
 });
 if(report.alert){
  tile(alertTex,layout.alertW,layout.alertH,()=>{
   panel(ctx,0,0,layout.alertW,layout.alertH,'rgba(248,182,107,.92)',report.contact);
   ink(ctx,report.alert,11,23,contact?17:12,contact?800:740,ember,layout.alertW-20);
  });
 }
}
// One WebGL draw for translucent visor glass plus Wosy-authoritative direction
// marks. Faces curve in eye space; no DOM or independent sim is rendered over it.
export function createVisorInstrument(gl,program,{canvasFactory=()=>document.createElement('canvas')}={}){
 const sheet=canvasFactory();sheet.width=atlasW;sheet.height=atlasH;
 const ctx=sheet.getContext('2d');if(!ctx)throw Error('Visor text canvas is unavailable');
 const pipeline=program(`#version 300 es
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
  if(ID<3){
    float k=st.x-.5;
    float lens=p.x*p.x*.016;
    p.y+=k*k*.024*(ID==1?1.:-1.);
    deep=1.+.09*k*k+lens;
  }
  gl_Position=vec4(p*deep,0.,deep);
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
    color=texture(visorInk,uv);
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
  float alpha=(1.-smoothstep(.018,.080,edge))*.95;
  color=vec4(tint,alpha);
 }`);
 const prog=pipeline.p??pipeline;
 const atlas=gl.createTexture(),vao=gl.createVertexArray();
 const loc=name=>gl.getUniformLocation(prog,name);
 const v=loc('viewport'),z=loc('zones[0]'),tc=loc('texCoords[0]'),mt=loc('motion[0]'),inkLoc=loc('visorInk');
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
 function prepare({width,height,coarse,safe,show,report}){
  const layout=show?visorLayout(width,height,coarse,safe):null;
  if(!layout){
   const before=active;active=false;return before;
  }
  const r=report;
  const text=JSON.stringify([layout.route,layout.status,r.section,r.objective,r.help,r.compact,r.prompt,r.readout,r.zoom,r.burn,r.alert,r.contact,layout.alertW]);
  const pos=JSON.stringify([r.target,r.marker,r.warning]);
  const dirty=!active||text!==textureMemo||pos!==positionMemo;
  if(text!==textureMemo){
   contents(ctx,layout,r);
   textureMemo=text;uploaded=false;
  }
  if(dirty){message=r;positionMemo=pos;drawLayout=layout;}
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
  gl.useProgram(prog);gl.uniform1i(inkLoc,6);gl.uniform2f(v,d.width,d.height);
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
