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

export const HTML_IN_CANVAS_ERROR='The Wosy spacewalk requires HTML-in-Canvas (Chrome 157 or another browser exposing the feature).';
export function supportsWosyWall(canvas,gl){
 return typeof gl.texElementSubImage2D==='function' &&
   typeof canvas.requestPaint==='function' &&
   typeof canvas.getElementImageDefaultSize==='function';
}
export async function initWosyWall(canvas,gl,program,view,refresh){
 if(!supportsWosyWall(canvas,gl))throw Error(HTML_IN_CANVAS_ERROR);
 // The snapshot uses canvas drawing-buffer pixels, not CSS pixels. A default
 // 300×150 buffer on a wide canvas otherwise compresses a 600×400 sign to ~107×61.
 canvas.width=Math.max(1,canvas.clientWidth);
 canvas.height=Math.max(1,canvas.clientHeight);
 canvas.setAttribute('content','drawable');
 const art=document.createElement('div');
 art.setAttribute('drawable','');art.setAttribute('aria-hidden','true');
 art.style.cssText='width:600px;height:400px;box-sizing:border-box;padding:27px;background:#16251d;color:#eee4bf;border:9px solid #a79f77;font:700 36px system-ui,sans-serif;line-height:1.15;pointer-events:none';
 const heading=document.createElement('div');
 heading.style.cssText='font-size:130px;border-bottom:3px solid #817d62;margin-bottom:14px';
 heading.textContent='Wosy';
 const direction=document.createElement('div');
 direction.textContent='A programming language for agents.';
 direction.style.cssText='font-size:47px';
 art.append(heading,direction);canvas.append(art);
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
 out vec4 pixel;
 void main(){
   float sun=max(0.,dot(normalize(vec3(1.,0.,.11)),sunDirection));
   vec3 front=texture(art,info.xy).rgb*(.75+.25*sun);
   pixel=vec4(mix(vec3(.15,.19,.17),front,step(.5,info.z)),1.);
 }`);
 const vao=gl.createVertexArray(),vbo=gl.createBuffer(),tex=gl.createTexture();
 const artUniform=gl.getUniformLocation(p.p,'art'),sunUniform=gl.getUniformLocation(p.p,'sunDirection');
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
       if(width<550||height<350)return;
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
   bind(p);gl.uniform2fv(p.depthClip,clip);gl.uniform3fv(sunUniform,sun);
   gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,tex);gl.uniform1i(artUniform,5);
   gl.bindVertexArray(vao);gl.drawArrays(gl.TRIANGLES,0,wallVertices.length/6);
 };
 return Object.assign(draw,{textureSize});
}
