// Static accessory, mounted against the near-spawn exterior service ledger.
// Coordinates are station meters; +X points into the EVA corridor.
export const mount=Object.freeze({origin:Object.freeze([-1.60,.16,-.24]),yaw:0});
const left=[.27,0],right=[.48,-1.68],low=0,high=1.08;
const catchWall=x=>[-.009,x[1]];
const pt=(x,y)=>{
 const c=Math.cos(mount.yaw),s=Math.sin(mount.yaw),[mx,my,mz]=mount.origin;
 return [mx+c*x[0]-s*x[1],my+y,mz+s*x[0]+c*x[1]];
};
const values=[];
const quad=(a,b,c,d,type=0)=>{
 for(const [p,u,v] of [[a,0,0],[b,1,0],[c,1,1],[a,0,0],[c,1,1],[d,0,1]])values.push(...p,u,v,type);
};
// Tilt toward the approaching astronaut. The wedge closes back to the wall.
quad(pt(left,high),pt(right,high),pt(right,low),pt(left,low),1);
const l=catchWall(left),r=catchWall(right);
quad(pt(l,high),pt(r,high),pt(right,high),pt(left,high));
quad(pt(l,low),pt(left,low),pt(right,low),pt(r,low));
quad(pt(right,high),pt(r,high),pt(r,low),pt(right,low));
quad(pt(l,high),pt(left,high),pt(left,low),pt(l,low));
export const wallVertices=new Float32Array(values);

export const repository="https://github.com/wosyai/lang";
// The UV rectangle matches the HTML plaque's one interactive plaque label.
export const linkUV=Object.freeze({left:365/600,right:582/600,top:308/400,bottom:390/400});
export function plaqueCopy(coarse){
 return coarse
  ? ["Left stick: thrust · Right stick: rise / fall","Drag: look · Tap rails to grab"]
  : ["WASD: thrust · Space / C: rise / fall","Arrows / drag: look · Click rails to grab"];
}
const sub=(a,b)=>a.map((n,i)=>n-b[i]);
const dot=(a,b)=>a.reduce((v,n,i)=>v+n*b[i],0);
const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
const worldCorner=(u,v)=>pt([left[0]+u*(right[0]-left[0]),left[1]+u*(right[1]-left[1])],high-v*(high-low));
export function plaqueLinkCorners(){
 return [[linkUV.left,linkUV.top],[linkUV.right,linkUV.top],[linkUV.right,linkUV.bottom],[linkUV.left,linkUV.bottom]].map(([u,v])=>worldCorner(u,v));
}
export function plaqueRayLink(screenX,screenY,camera,clear){
 if(!camera||!clear||!Number.isFinite(screenX)||!Number.isFinite(screenY)||Math.abs(screenX)>1||Math.abs(screenY)>1)return false;
 const {eye,basis:[c,s,cp,sp],roll:[rc,rs],optics:[ox,oy]}=camera;
 if(!(ox>0&&oy>0))return false;
 const x=screenX/ox,y=screenY/oy,rx=rc*x-rs*y,ry=rs*x+rc*y;
 const qy=cp*ry+sp,qz=sp*ry-cp;
 const dir=[c*rx-s*qz,qy,s*rx+c*qz],a=worldCorner(0,0),e=sub(worldCorner(1,0),a),f=sub(worldCorner(0,1),a);
 const p=cross(dir,f),det=dot(e,p);
 // World face is oriented toward the astronaut; do not navigate from its back.
 if(det>=-1e-7)return false;
 const t=sub(eye,a),q=cross(t,e),u=dot(t,p)/det,v=dot(dir,q)/det,d=dot(f,q)/det;
 if(!(d>.1&&u>=linkUV.left&&u<=linkUV.right&&v>=linkUV.top&&v<=linkUV.bottom))return false;
 const hit=eye.map((n,i)=>n+d*dir[i]);
 return clear(eye,hit)===true;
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
export async function initWosyWall(canvas,gl,program,view,refresh,{coarse=false,focused=()=>false}={}){
 if(!supportsWosyWall(canvas,gl))throw Error(HTML_IN_CANVAS_ERROR);
 // The snapshot uses canvas drawing-buffer pixels, not CSS pixels. A default
 // 300×150 buffer on a wide canvas otherwise compresses a 600×400 sign to ~107×61.
 canvas.width=Math.max(1,canvas.clientWidth);
 canvas.height=Math.max(1,canvas.clientHeight);
 canvas.setAttribute('content','drawable');
 const art=document.createElement('div');
 art.setAttribute('drawable','');art.setAttribute('aria-hidden','true');
 art.style.cssText='width:600px;height:400px;box-sizing:border-box;position:relative;background:#1a2a25;color:#f3e6c1;border:9px solid #a89d77;font-family:system-ui,sans-serif;line-height:1.1;pointer-events:none';
 const add=(content,style)=>{
  const node=document.createElement('div');node.textContent=content;node.style.cssText=style;art.append(node);
 };
 add('Wosy','position:absolute;left:116px;top:43px;height:69px;line-height:69px;font-size:76px;font-weight:780;letter-spacing:-4px');
 add('Programming for agents','position:absolute;left:21px;top:122px;font-weight:730;font-size:34px');
 add('Proofs and memory safety','position:absolute;left:22px;top:165px;font-weight:700;font-size:30px;color:#d6e3c9');
 add('Built with Wosy · Runs in WebAssembly','position:absolute;left:22px;top:197px;font-size:27px;font-weight:650;color:#d6e3c9');
 add(plaqueCopy(coarse)[0],'position:absolute;left:22px;right:22px;top:228px;height:26px;white-space:nowrap;font-size:24px;font-weight:680');
 add(plaqueCopy(coarse)[1],'position:absolute;left:22px;right:22px;top:257px;height:26px;white-space:nowrap;font-size:24px;font-weight:680');
 add('GitHub ↗','position:absolute;left:356px;top:299px;width:217px;height:82px;display:grid;place-items:center;box-sizing:border-box;font-size:34px;font-weight:770;color:#14251e;background:#eaddb0;border:2px solid #eaddb0');
 canvas.append(art);
 let textureSize;
 const p=program(`#version 300 es
 layout(location=0)in vec3 pos;
 layout(location=1)in vec3 tex;
 out vec3 info;
 uniform vec2 depthClip;
 ${view}
 void main(){vec3 q=toEye(pos);gl_Position=vec4(q.x*optics.x,q.y*optics.y,-depthClip.x*q.z-depthClip.y,-q.z);info=tex;}`,
 `#version 300 es
 precision mediump float;
 in vec3 info;
 uniform sampler2D art;
 uniform vec3 sunDirection;
 uniform float linkFocus;
 out vec4 pixel;
 void main(){
   float sun=max(0.,dot(normalize(vec3(1.,0.,.11)),sunDirection));
   vec3 front=texture(art,info.xy).rgb*(.75+.25*sun);
   vec2 edge=min(info.xy-vec2(365./600.,.77),vec2(.97,.975)-info.xy);
   float bound=min(edge.x,edge.y);
   if(linkFocus>.5&&bound>=0.&&bound<.009)front=vec3(.99,.75,.35);
   pixel=vec4(mix(vec3(.15,.19,.17),front,step(.5,info.z)),1.);
 }`);
 const vao=gl.createVertexArray(),vbo=gl.createBuffer(),tex=gl.createTexture();
 const artUniform=gl.getUniformLocation(p.p,'art'),sunUniform=gl.getUniformLocation(p.p,'sunDirection'),focusUniform=gl.getUniformLocation(p.p,'linkFocus');
 gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vbo);gl.bufferData(gl.ARRAY_BUFFER,wallVertices,gl.STATIC_DRAW);
 gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,24,0);
 gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.FLOAT,false,24,12);
 gl.bindVertexArray(null);
 gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,tex);
 await new Promise((resolve,reject)=>{
   const stop=()=>{
      clearTimeout(timer);canvas.removeEventListener('paint',paint);
   };
   function paint(){
     try{
       const {width,height}=canvas.getElementImageDefaultSize(art);
       if(!width||!height)return;
       if(width<300||height<180)return;
       textureSize=[Math.ceil(width),Math.ceil(height)];
       gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,tex);
       gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,Math.ceil(width),Math.ceil(height),0,gl.RGBA,gl.UNSIGNED_BYTE,null);
       gl.texElementSubImage2D(gl.TEXTURE_2D,0,0,0,art);
       gl.generateMipmap(gl.TEXTURE_2D);
       stop();resolve();
     }catch(error){stop();reject(error);}
   }
   const timer=setTimeout(()=>{stop();reject(Error('The HTML-in-Canvas station sign did not paint.'));},4000);
   canvas.addEventListener('paint',paint);canvas.requestPaint();
 });
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 refresh();
 const draw=(bind,clip,sun)=>{
   bind(p);gl.uniform2fv(p.depthClip,clip);gl.uniform3fv(sunUniform,sun);gl.uniform1f(focusUniform,Number(focused()));
   gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,tex);gl.uniform1i(artUniform,5);
   gl.bindVertexArray(vao);gl.drawArrays(gl.TRIANGLES,0,wallVertices.length/6);
 };
 return Object.assign(draw,{textureSize,linkHit:plaqueRayLink});
}
