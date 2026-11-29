// Opaque frame and recessed sight glass. All fill and service-door pose data
// comes from Wosy; this module only renders sampled spatial pieces.
export function initCargoAssembly(gl,program,view){
 const a=[];
 function face(n,...q){for(const i of [0,1,2,0,2,3])a.push(...q[i],...n);}
 face([0,0,1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]);
 face([0,0,-1],[1,-1,-1],[-1,-1,-1],[-1,1,-1],[1,1,-1]);
 face([1,0,0],[1,-1,1],[1,-1,-1],[1,1,-1],[1,1,1]);
 face([-1,0,0],[-1,-1,-1],[-1,-1,1],[-1,1,1],[-1,1,-1]);
 face([0,1,0],[-1,1,1],[1,1,1],[1,1,-1],[-1,1,-1]);
 face([0,-1,0],[-1,-1,-1],[1,-1,-1],[1,-1,1],[-1,-1,1]);
 const vao=gl.createVertexArray(),buf=gl.createBuffer();gl.bindVertexArray(vao);
 gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(a),gl.STATIC_DRAW);
 for(let i=0;i<2;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.FLOAT,false,24,i*12);}
 gl.bindVertexArray(null);
 const p=program(`#version 300 es
 layout(location=0)in vec3 pos;layout(location=1)in vec3 normal;
 uniform vec3 origin,halfSize;uniform vec2 spin;uniform vec2 depthClip;out vec3 n;out vec3 local;
 ${view}
 vec3 yaw(vec3 q){return vec3(spin.x*q.x+spin.y*q.z,q.y,-spin.y*q.x+spin.x*q.z);}
 void main(){vec3 q=toEye(origin+yaw(pos*halfSize));n=yaw(normal);local=pos;gl_Position=vec4(q.x*optics.x,q.y*optics.y,-depthClip.x*q.z-depthClip.y,-q.z);}
 `,`#version 300 es
 precision highp float;in vec3 n,local;uniform vec4 base;uniform vec3 sun;out vec4 color;
 void main(){float light=.32+.68*max(0.,dot(normalize(n),sun));vec3 tone=base.rgb*(mix(light,1.,base.a));color=vec4(tone,1.);}
 `);
 const q=k=>gl.getUniformLocation(p.p,k),origin=q("origin"),size=q("halfSize"),spin=q("spin"),base=q("base"),sun=q("sun");
 const frame=[.32,.43,.47,.02], edge=[.54,.63,.65,0], rail=[.66,.39,.10,.01], dark=[.035,.10,.12,.15], glass=[.11,.33,.37,.25], liquid=[.08,.74,.66,.76];
 return (bind,clip,light,seat,door,part,fill,heading,lever,nearSeat,shell)=>{
  bind(p);gl.uniform2fv(p.depthClip,clip);gl.uniform3fv(sun,light);gl.bindVertexArray(vao);
  const box=(x,y,z,hx,hy,hz,c,yaw=0)=>{
   gl.uniform3f(origin,x,y,z);gl.uniform3f(size,hx,hy,hz);gl.uniform2f(spin,Math.cos(yaw),Math.sin(yaw));gl.uniform4fv(base,c);
   gl.drawArrays(gl.TRIANGLES,0,36);
  };
  // Cargo pocket with a real free aperture + sliding split leaves, matching
  // the three door poses. The framed aperture leaves the canister visible.
  const blue=[.20,.69,1.,.92];
  const [x,y,z]=seat;
  if(nearSeat){box(x-.263,y+.14,z-.11,.038,.048,.13,edge);
  box(x-.265,y+.20,z-.08,.022,.083,.028,glass);}
  if(lever){
   const [lx,ly,lz,hx,hy]=lever;
   for(const side of [-1,1]){
    box(lx+side*hx,ly,lz,.008,hy,.009,blue);
    box(lx,ly+side*hy,lz,hx,.008,.009,blue);
   }
  }

  if(nearSeat){
  for(let i=0;i<shell.length;i++)box(...shell[i],i===0?dark:i>=5?rail:frame);
  for(const dir of [-1,1]){
   box(x+dir*.143,y-.097,z+.07,.031,.023,.177,edge);
   const leafX=x+dir*(.119+.19*door);
   box(leafX,y+.112,z+.212,.103,.017,.015,rail);
   box(leafX,y-.112,z+.212,.103,.017,.015,rail);
  }
  }
  // On the canister itself (not a detached HUD meter): an illuminated sight
  // glass and meniscus. Rotates/translates with the actual canister.
  if(part){
   const [px,py,pz]=part, c=Math.cos(heading),s=Math.sin(heading);
   const offset=(z0)=>[px+s*z0,pz+c*z0];
   let [gx,gz]=offset(.196);
   box(gx,py,gz,.044,.053,.004,dark,heading);
   [gx,gz]=offset(.202);box(gx,py,gz,.035,.043,.003,glass,heading);
   if(fill>0){
    const height=.038*fill;
    [gx,gz]=offset(.207);box(gx,py-.038+height,gz,.031,height,.003,liquid,heading);
    [gx,gz]=offset(.211);box(gx,py-.038+height*2,gz,.031,.002,.002,[.57,.96,.86,.87],heading);
   }
  }
  gl.bindVertexArray(null);
 };
}
