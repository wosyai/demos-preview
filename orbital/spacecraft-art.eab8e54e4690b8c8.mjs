// Art follows the exact game-owned world boxes. Nothing here mutates simulation
// or decides reach, docking, impact, damage, or native rendering quality.
const materials=(alloy,hard,earthCasing)=>({
 alloy:[.70,.74,.75,alloy],dull:[.36,.41,.43,.649],dark:[.15,.17,.19,.652],radiator:[.86,.88,.84,.719],radiatorBack:[.46,.51,.52,.707],
 insulation:[.74,.57,.32,.693],blanketEdge:[.36,.30,.22,.638],pv:[.032,.075,.18,.477],pvBack:[.36,.41,.45,.641],
 feed:[.80,.46,.16,.12],seam:[.23,.27,.28,.645],rib:[.49,.56,.57,alloy],hard:[.70,.75,.76,hard],earthCasing:[.79,.83,.84,earthCasing],avionicsFace:[.53,.58,.55,earthCasing]
});
const u=(x,y,z)=>[x,y,z];
const add=(a,b)=>a.map((x,i)=>x+b[i]);
const scale=(a,k)=>a.map(x=>x*k);
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
const dot=(a,b)=>a.reduce((v,x,i)=>v+x*b[i],0);
const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
const unit=v=>scale(v,1/(Math.hypot(...v)||1));
const EPS=.002;
const authored=(id)=>id>=110&&id<=121||id>=210&&id<=224||id>=310&&id<=322;
function shadeColor(c,k){return [...c.slice(0,3).map(v=>v*k),c[3]];}
export function buildSpacecraftArt(query,vertices,elements,profile){
 if(profile?.length!==120||!Number.isFinite(profile[115])||!Number.isFinite(profile[116])||!Number.isFinite(profile[117]))throw Error('Missing Wosy spacecraft material categories');
 const A=materials(profile[115],profile[116],profile[117]);
 const v=[],ei=[],sides=new Map(),stats=Object.create(null);
 const point=(p,c)=>{const i=v.length/8;v.push(...p,...c.slice(0,3),.82,c[3]);return i;};
 const fan=(pts,c)=>{const ids=pts.map(p=>point(p,c));for(let j=1;j+1<ids.length;j++)ei.push(ids[0],ids[j],ids[j+1]);};
 let slot;
 function meshBox(x,y,z,hx,hy,hz,material,back=material){
   for(let axis=0;axis<3;axis++)for(const sign of [-1,1]){
     const n=[0,0,0],t=[0,0,0],b=[0,0,0],r=[hx,hy,hz];n[axis]=sign;t[(axis+1)%3]=sign;b[(axis+2)%3]=1;
     const p=add([x,y,z],scale(n,r[axis])),w=scale(t,r[(axis+1)%3]),h=scale(b,r[(axis+2)%3]);
     const key=axis===2&&sign===-1?back:material;
     fan([sub(sub(p,w),h),add(sub(p,h),w),add(add(p,w),h),add(sub(p,w),h)],A[key]);
   }
 }
 const surface=(axis,sign,a,b,c,d,offset,material)=>{
   const [x,y,z,hx,hy,hz]=slot.slice(1),r=[hx,hy,hz],center=[x,y,z];
   const U=(axis+1)%3,V=(axis+2)%3;
   const xyz=(ii,jj)=>{const q=[...center];q[axis]+=sign*(r[axis]+offset);q[U]+=ii*r[U];q[V]+=jj*r[V];return q;};
   const p=[xyz(a,b),xyz(c,b),xyz(c,d),xyz(a,d)];
   if(sign<0)p.reverse();
   fan(p,typeof material==='string'?A[material]:material);
 };
 // On a Z-plane, U/V are X/Y. On top or side the same body-local registration
 // follows the face dimensions, so edge and back are never unpainted.
 const strip=(side,a,b,c,d,material,offset=EPS)=>surface(2,side,a,b,c,d,offset,material);
 const grid=(side,cols,rows,material,margin=.08)=>{
  for(let x=0;x<cols;x++)for(let y=0;y<rows;y++){
    const width=1.84/cols,height=1.76/rows,a=-.92+x*width,b=-.88+y*height;
    strip(side,a+width*margin,b+height*margin,a+width*(1-margin),b+height*(1-margin),shadeColor(A[material],1-((x*7+y*3)%5)*.025));
  }
 };
 const frame=(side,m='rib')=>{
  for(const [a,b,c,d] of [[-.99,-.98,.99,-.88],[-.99,.88,.99,.98],[-.99,-.88,-.92,.88],[.92,-.88,.99,.88]])strip(side,a,b,c,d,m);
 };
 const brace=(side,xa,ya,xb,yb,c='rib')=>{
  const normal=side??1,ux=xb-xa,uy=yb-ya,len=Math.hypot(ux,uy),t=.047;
  const dx=-uy/len*t,dy=ux/len*t;
  const [_,x,y,z,hx,hy,hz]=slot,G=(u,v)=>[x+u*hx,y+v*hy,z+(hz+EPS)*normal];
  const q=[G(xa-dx,ya-dy),G(xb-dx,yb-dy),G(xb+dx,yb+dy),G(xa+dx,ya+dy)];
  if(normal<0)q.reverse();
  fan(q,A[c]);
 };
 const tube=(a,b,r,material)=>{
  const axis=unit(sub(b,a)),u=unit(cross(axis,Math.abs(axis[1])>.8?[1,0,0]:[0,1,0])),v=cross(axis,u);
  for(let k=0;k<6;k++){
   const sample=(center,i)=>add(center,add(scale(u,r*Math.cos(i*Math.PI/3)),scale(v,r*Math.sin(i*Math.PI/3))));
   fan([sample(a,k),sample(a,k+1),sample(b,k+1),sample(b,k)],A[material]);
  }
 };
 const bevelDish=()=>{
  const [_,x,y,z,hx,hy,hz]=slot;
  const radial=(i,rad,zLocal)=>[x+Math.cos(i*Math.PI/12)*hx*rad,y+Math.sin(i*Math.PI/12)*hy*rad,z+zLocal*hz];
  // Real concave profile opening toward the original physical service face.
  for(let i=0;i<24;i++){
   const q=i+1;
   fan([[x,y,z+.53*hz],radial(i,.47,.66),radial(q,.47,.66)],shadeColor(A.dull,.95+(i%2)*.05));
   fan([radial(i,.47,.66),radial(i,.92,.84),radial(q,.92,.84),radial(q,.47,.66)],shadeColor(A.hard,1-(i%3)*.035));
   fan([radial(i,.92,.84),radial(i,.98,.89),radial(q,.98,.89),radial(q,.92,.84)],A.rib);
   for(const period of [0,1])if(i%8===period)fan([radial(i,.13,.55),radial(i,.94,.90),radial(i+.14,.94,.90),radial(i+.14,.13,.55)],A.seam);
  }
 };
 function logPart(row){
  const [id,x,y,z,hx,hy,hz]=row;
  slot=row;
  const first=ei.length;
  const cool=id>=110&&id<=121,relay=id>=210&&id<=224,power=id>=310&&id<=322;
  const pv=power&&id>=314&&id<=317,rad=id>=114&&id<=117;
  const lateralRadiator=rad&&hx<hz;
  if(lateralRadiator||id===223||id===224){
    // Select the actual registered X-normal panel, not a billboard. Cooling
    // loop manifold attaches along the same profile as the long Y span.
    const aperture=!lateralRadiator;
    meshBox(x,y,z,hx,hy,hz,aperture?'dull':'radiator');
    const pattern=(sign,loV,hiV)=>{
      surface(0,sign,-.95,loV,.95,hiV,.006,'earthCasing');
      for(const loop of [-.76,.76])surface(0,sign,-.91,loV+(.5+loop*.5)*(hiV-loV),.91,loV+(.53+loop*.5)*(hiV-loV),.012,'hard');
    };
    for(const sign of [-1,1]){
      if(aperture){
        for(const z0 of [-.94,-.29,.36])pattern(sign,z0,z0+.57);
        for(const k of [-.84,.84])surface(0,sign,k-.025,-.94,k+.025,.94,.018,'avionicsFace');
      }else{
        for(let i=0;i<6;i++){
          const t=-.91+i*.303;
          surface(0,sign,t,-.94,t+.27,.94,.005,'earthCasing');
        }
        surface(0,sign,-.93,-.07,.93,.07,.010,'dull');
        const xx=x+sign*(hx+.008),clear=.014;
        for(const k of [-.72,.72])
          tube([xx,y-hy*.84,z+k*hz],[xx,y+hy*.84,z+k*hz],clear,'hard');
      }
    }
  }else if(pv){
    meshBox(x,y,z,hx,hy,hz,'dark','pvBack');
    grid(1,8,3,'pv',.032);grid(-1,4,1,'pvBack',.07);
    strip(-1,-.96,-.065,.96,.065,'dark',.0030);
    for(const y of [-.65,.65])strip(-1,-.95,y-.022,.95,y+.022,'hard',.0032);
    for(let i=0;i<3;i++){const a=-.66+.66*i;strip(1,a-.006,-.87,a+.006,.87,'seam',.0024);}
    frame(1);frame(-1);
    for(const side of [-1,1])for(const q of [-.6,.6])strip(side,q-.024,-.9,q+.024,.9,'rib',.0026);
  }else if(rad){
    meshBox(x,y,z,hx,hy,hz,'radiator');
    for(const side of [-1,1]){
      grid(side,2,7,side===1?'radiator':'radiatorBack',.022);frame(side,'alloy');
      for(const k of [-.84,.84])strip(side,k-.022,-.95,k+.022,.95,'hard',.0024);
      strip(side,-.95,-.065,.95,.065,'dull',.0028);
    }
    const e=z+hz+.01, attach=y>0?-.94:.94;
    tube([x-hx*.84,y+hy*attach,e],[x+hx*.84,y+hy*attach,e],.018,'hard');
    for(const k of [-.67,.67]){
      tube([x+k*hx,y+hy*attach,e],[x+k*hx,y-hy*attach,e],.013,'rib');
    }
  }else if(id===220){
    // Backplate preserves the extents of the existing collision box. The
    // machined reflector is recessed, not a second invisible larger object.
    meshBox(x,y,z-.275*hz,hx,hy,hz*.725,'dull');
    frame(-1,'rib');bevelDish();
    const c=z+.78*hz;
    for(const phase of [0,2.0944,4.18879]){
      const p=[x+hx*.80*Math.cos(phase),y+hy*.80*Math.sin(phase),c];
      tube(p,[x,y,z+hz+.019],.012,'hard');
    }
    for(const side of [-1,1])for(const k of [-1,1]){
      const q=k*.65;
      strip(side,q-.028,-.97,q+.028,.97,'rib',side<0?EPS:-.24*hz);
    }
  }else if((id>=118&&id<=121)||id===310||id>=319||(relay&&id<=217)){
    // Individually solid truss members, not a visual lattice laid over an
    // invisible wall. Glass and antenna stays remain on their registered faces.
    meshBox(x,y,z,hx,hy,hz,'dull');
    if(id===212){
      // Registered west-facing mast web. Contrasting side cheeks remain
      // dark while real equipment/rake stays the same behind the apertures.
      surface(0,-1,-.92,-.58,.92,.58,.007,'avionicsFace');
      for(const along of [-.67,-.02,.71])
        surface(0,-1,along-.041,-.78,along+.041,.78,.012,'hard');
    }
    for(const m of [-1,1]){
      strip(m,-.96,-.85,.96,-.56,'hard');
      strip(m,-.96,.56,.96,.85,'alloy');
      const n=hx>hy?6:2;
      for(let j=0;j<n;j++){
        const a=-1.0+2.0*j/n,b=-1.0+2.0*(j+1)/n;
        brace(m,a+.085,-.48,b-.085,.48,'rib');
      }
    }
    for(const k of [-1,1]){
      surface(1,k,-.83,-.99,-.49,.99,EPS,'alloy');
      surface(1,k,.48,-.99,.83,.99,EPS,'rib');
    }
  }else{
    const thermal=cool&&id===110, bay=id>=111&&id<=113;
    meshBox(x,y,z,hx,hy,hz,thermal?'dull':bay?'alloy':(id===218||id===222)?'insulation':relay?'dull':'alloy');
    for(const m of [-1,1]){
      frame(m,thermal?'seam':'rib');
      if(thermal){
       grid(m,6,2,m===1?'dull':'insulation',.065);for(const k of [-.52,-.18,.17,.62])strip(m,k-.026,-.93,k+.026,.93,'dull',.003);
       const zFace=z+m*(hz+.012),yMain=y+(m===1?-.72:.63)*hy;
       tube([x-.88*hx,yMain,zFace],[x+.88*hx,yMain,zFace],.017,'hard');
       for(const k of [-.61,-.02,.60]){
        const q=x+k*hx;
        tube([q,yMain,zFace],[q,y+.85*hy,zFace],.013,'rib');
       }
      }
      else if(bay){
       grid(m,3,3,'dull',.1);
       strip(m,-.85,-.45,.86,-.39,'alloy',.003);strip(m,-.85,-.13,.86,-.073,'alloy',.003);
       strip(m,-.75,.58,-.40,.69,'feed',.003);
      }else if(id===218||id===222){
       grid(m,3,2,'insulation',.057);
       strip(m,-.93,-.18,.93,.05,'dark',.004);
       strip(m,-.93,.61,.93,.69,'hard',.004);
      }else if(id===221){
       strip(m,-.5,-.8,.5,.84,'hard');
      }else if(relay||id===310||id===312||id===313){
       for(let i=0;i<2;i++){
        const l=-.86+i*.86,r=l+.86;
        brace(m,l,-.84,r,.84);brace(m,l,.84,r,-.84,'hard');
        strip(m,l-.014,-.9,l+.014,.9,'alloy',.0025);
       }
      }else{
       grid(m,3,3,'insulation',.08);
       strip(m,-.20,.1,.39,.50,'dark',.0025);strip(m,.2,-.55,.7,-.46,'feed',.0025);
      }
    }
    // Side cover of the relay service bay (not the arm, orange controls,
    // radiator, or aperture) makes its actual central body legible. The
    // exposed cover is an angular return of the existing pressure box.
    if(id===218){
      surface(0,-1,-.89,-.88,.89,.88,.008,'avionicsFace');
      surface(0,-1,-.46,-.83,-.40,.83,.012,'hard');
      surface(0,-1,.40,-.83,.46,.83,.012,'hard');
    }
    if(id===219){
      for(const sign of [-1,1]){
        surface(0,sign,-.72,-.85,.72,.85,.006,'avionicsFace');
        for(const collar of [-.77,.77])
          surface(0,sign,-.88,collar-.051,.88,collar+.051,.012,'hard');
      }
    }
    const finish=thermal?'rib':bay?'dull':'insulation';
    for(let axis=0;axis<2;axis++)for(const sign of [-1,1]){
       surface(axis,sign,-.9,-.86,.9,-.72,EPS,finish);
       surface(axis,sign,-.9,.72,.9,.86,EPS,finish);
       if(thermal||bay||id===311||id===318) surface(axis,sign,-.032,-.72,.032,.72,EPS,'seam');
    }
  }
  sides.set(id,(ei.length-first)/3);
  stats[id]=ei.length/3;
 }
 // Retain byte-exact triangles for physical controls (not approximate their CAD
 // by generated geometry); preserve vertex material even when a lever shifts.
 const shapes=[],ranges=[];
 let triangle=0;
 for(let n=1;n<=3;n++){
  const first=ei.length,mn=[Infinity,Infinity,Infinity],mx=[-Infinity,-Infinity,-Infinity];
  for(let i=0;i<query(n,-1,0);i++){
   const row=Array.from({length:7},(_,j)=>query(n,i,j));shapes.push(row);
   if(row[0]===0)continue;
   const v0=v.length; 
   if(authored(row[0]))logPart(row);
   else for(let k=0;k<12;k++){
     const ids=Array.from(elements.slice((triangle+k)*3,(triangle+k)*3+3));
     const start=v.length/8;
     for(const j of ids)v.push(...vertices.slice(j*8,j*8+8));
     ei.push(start,start+1,start+2);
   }
   let excess=0;
   for(let j=v0;j<v.length;j+=8)for(let k=0;k<3;k++){
    excess=Math.max(excess,Math.abs(v[j+k]-row[1+k])-row[4+k]);
    mn[k]=Math.min(mn[k],v[j+k]);mx[k]=Math.max(mx[k],v[j+k]);
   }
   if(excess>.031)throw Error("Spacecraft artwork exceeded physical clearance "+[row[0],excess]);
   triangle+=12;
  }
  ranges.push({start:first,count:ei.length-first,bounds:[mn,mx]});
 }
 if(triangle*3!==elements.length||ei.length/3>3300||v.length/8>8500||!v.every(Number.isFinite))throw Error("Unexpected authored spacecraft mesh "+[triangle*3,elements.length,ei.length/3,v.length/8]);
 return {vertices:new Float32Array(v),elements:new Uint16Array(ei),sides,shapes,stats,ranges};
}

export function visibleSpacecraft(ranges,{eye,basis:[a,b,c,d],optics:[ox,oy],roll:[r,s]}){
 return ranges.filter(({bounds:[min,max]})=>{
  const all=[];
  for(const x of [min[0],max[0]])for(const y of [min[1],max[1]])for(const z of [min[2],max[2]]){
   const [dx,dy,dz]=[x-eye[0],y-eye[1],z-eye[2]];
   const qx=a*dx+b*dz,qz=-b*dx+a*dz,h=c*dy+d*qz;
   all.push([(r*qx+s*h)*ox,(-s*qx+r*h)*oy,d*dy-c*qz]);
  }
  // Project homogeneous clip planes. No distance cutoff or disappearance;
  // near/camera-crossing ranges and split silhouettes are conservative.
  return ![p=>p[2]<=0,p=>p[0]<-p[2],p=>p[0]>p[2],p=>p[1]<-p[2],p=>p[1]>p[2]].some(out=>all.every(out));
 });
}
