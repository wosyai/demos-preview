// Buffered instanced shell. Dimensions/material classification & shutter
// positions are the same Wosy descriptors used for suit/ray collisions.
export function initCargoAssembly(gl,program,view){
 const a=[];
 function face(n,...q){for(const i of [0,1,2,0,2,3])a.push(...q[i],...n);}
 face([0,0,1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]);
 face([0,0,-1],[1,-1,-1],[-1,-1,-1],[-1,1,-1],[1,1,-1]);
 face([1,0,0],[1,-1,1],[1,-1,-1],[1,1,-1],[1,1,1]);
 face([-1,0,0],[-1,-1,-1],[-1,-1,1],[-1,1,1],[-1,1,-1]);
 face([0,1,0],[-1,1,1],[1,1,1],[1,1,-1],[-1,1,-1]);
 face([0,-1,0],[-1,-1,-1],[1,-1,-1],[1,-1,1],[-1,-1,1]);
 const buf=gl.createBuffer();
 gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(a),gl.STATIC_DRAW);
 const batches=Array.from({length:2},()=>{
  const vao=gl.createVertexArray(),instances=gl.createBuffer();
  gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buf);
  for(let i=0;i<2;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.FLOAT,false,24,i*12);}
  gl.bindBuffer(gl.ARRAY_BUFFER,instances);
  let offset=0;for(const [i,n] of [[2,3],[3,3],[4,4],[5,1]]){
   gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,44,offset);gl.vertexAttribDivisor(i,1);offset+=n*4;
  }
  return {vao,instances,count:0};
 });
 gl.bindVertexArray(null);
 const p=program(`#version 300 es
 layout(location=0)in vec3 pos; layout(location=1)in vec3 normal;
 layout(location=2)in vec3 origin; layout(location=3)in vec3 halfSize;
 layout(location=4)in vec4 mat; layout(location=5)in float alpha;
 uniform vec2 depthClip; flat out vec3 n; flat out vec4 base; flat out float opacity;
 ${view}
 void main(){vec3 q=toEye(origin+pos*halfSize);n=normal;base=mat;opacity=alpha;
  gl_Position=vec4(q.x*optics.x,q.y*optics.y,-depthClip.x*q.z-depthClip.y,-q.z);}
 `,`#version 300 es
 precision highp float; flat in vec3 n; flat in vec4 base; flat in float opacity; uniform vec3 sun; out vec4 color;
 void main(){
  float light=.32+.68*max(0.,dot(normalize(n),sun));vec3 tone=base.rgb*mix(light,1.,base.a);
  color=vec4(tone,opacity);
 }
 `);
 const sun=gl.getUniformLocation(p.p,"sun");
 const housing=[.29,.39,.44,.02],edge=[.48,.59,.62,0],hatch=[.63,.37,.12,.02],guard=[.32,.58,.63,.2];
 let previous;
 return (bind,clip,light,shell)=>{
  if(shell!==previous){
   const data=[[],[]];
   for(const [i,b] of shell.entries()){
    const transparent=b[6]===1,id=transparent?1:0,tone=transparent?guard:b[6]===2?hatch:i<7?edge:housing;
    data[id].push(...b.slice(0,6),...tone,transparent?.16:1);
   }
   for(const [i,batch] of batches.entries()){
    gl.bindBuffer(gl.ARRAY_BUFFER,batch.instances);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data[i]),gl.DYNAMIC_DRAW);
    batch.count=data[i].length/11;
   }
   previous=shell;
  }
  bind(p);gl.uniform2fv(p.depthClip,clip);gl.uniform3fv(sun,light);
  const draw=b=>{if(b.count){gl.bindVertexArray(b.vao);gl.drawArraysInstanced(gl.TRIANGLES,0,36,b.count);}};
  draw(batches[0]);
  const blended=gl.isEnabled(gl.BLEND),cull=gl.isEnabled(gl.CULL_FACE),depthWrite=gl.getParameter(gl.DEPTH_WRITEMASK);
  const setup=[gl.BLEND_SRC_RGB,gl.BLEND_DST_RGB,gl.BLEND_SRC_ALPHA,gl.BLEND_DST_ALPHA].map(k=>gl.getParameter(k));
  gl.depthMask(false);gl.enable(gl.CULL_FACE);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
  draw(batches[1]);
  gl.blendFuncSeparate(...setup);gl.depthMask(depthWrite);
  if(!blended)gl.disable(gl.BLEND);if(!cull)gl.disable(gl.CULL_FACE);
  gl.bindVertexArray(null);
 };
}
