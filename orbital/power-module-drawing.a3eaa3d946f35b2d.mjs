// Draw the exact detached module envelope supplied by Wosy, not a second static hull.
export function createPowerModuleArt(gl,program,view) {
 const data=[];
 const face=(a,b,c,d,n)=>{for(const v of [a,b,c,a,c,d])data.push(...v,...n);};
 const p=(x,y,z)=>[x,y,z];
 for(const s of [-1,1]){
  face(p(s,-1,-1),p(s,1,-1),p(s,1,1),p(s,-1,1),p(s,0,0));
  face(p(-1,s,-1),p(-1,s,1),p(1,s,1),p(1,s,-1),p(0,s,0));
  face(p(-1,-1,s),p(1,-1,s),p(1,1,s),p(-1,1,s),p(0,0,s));
 }
 const vao=gl.createVertexArray(),vbo=gl.createBuffer();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vbo);
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);
 for(const i of [0,1]){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.FLOAT,false,24,i*12);}
 gl.bindVertexArray(null);
 const box=program(`#version 300 es
 layout(location=0)in vec3 pos;layout(location=1)in vec3 normal;
 uniform vec3 center,halfExtent;uniform vec2 depthClip;
 out vec3 n,q,local;
 ${view}
 void main(){n=normal;local=pos;q=center+pos*halfExtent;vec3 a=toEye(q);
 gl_Position=vec4(a.x*optics.x,a.y*optics.y,-depthClip.x*a.z-depthClip.y,-a.z);}`,`#version 300 es
 precision highp float;
 uniform vec3 eye,sun;uniform bool reachable;
 in vec3 n,q,local;out vec4 color;
 void main(){
 vec3 z=normalize(n),v=normalize(eye-q),l=normalize(sun),h=normalize(l+v);
 float lambert=max(0.,dot(z,l));float highlight=pow(max(0.,dot(z,h)),22.);
 float rib=smoothstep(.77,.90,max(max(abs(local.x)*(1.-abs(z.x)),abs(local.y)*(1.-abs(z.y))),abs(local.z)*(1.-abs(z.z))));
 vec3 metal=mix(vec3(.30,.33,.36),vec3(.54,.60,.63),rib);
 vec3 lit=metal*(.35+.62*lambert)+vec3(.30)*highlight;
 float rim=pow(1.-abs(dot(z,v)),2.2);
 color=vec4(reachable?mix(lit,vec3(.04,.50,.84),.54)+vec3(.11,.38,.42)*(.28+.62*rim):lit,1.);
 }`);
 const u=n=>gl.getUniformLocation(box.p,n);
 const center=u("center"),extent=u("halfExtent"),light=u("sun"),eligible=u("reachable");
 return (bind,clip,sun,p0,half,blue)=>{
  if(half.some(x=>!(x>0)))return;
  bind(box);gl.uniform2fv(box.depthClip,clip);gl.uniform3fv(center,p0);gl.uniform3fv(extent,half);
  gl.uniform3fv(light,sun);gl.uniform1i(eligible,Number(blue));
  const cull=gl.isEnabled(gl.CULL_FACE);if(cull)gl.disable(gl.CULL_FACE);
  gl.bindVertexArray(vao);gl.drawArrays(gl.TRIANGLES,0,36);
  if(cull)gl.enable(gl.CULL_FACE);
 };
}
