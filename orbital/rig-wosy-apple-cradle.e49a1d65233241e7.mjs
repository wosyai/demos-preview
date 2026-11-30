export async function bindApolloHandPolicy(engine,bytes){
 let palm,contact,eye,palette,shift,orientation,held,wire,armResult;
 const {instance}=await WebAssembly.instantiate(bytes,{apollo_hand_scene:engine,apollo_arm_view:{
  wire(p,n){if(n!==64)throw Error("Invalid Apollo arm packet");wire=new Float64Array(wasm.memory.buffer,p,n);},
  vector(x,y,z){armResult=[x,y,z];},
  matrix(x,y,z,a,b,c,d,e,f,g,h,i){armResult=[x,y,z,0,a,b,c,0,d,e,f,0,g,h,i,1];},
 },apollo_hand_input:{
  field(group,index){
   const row=group===0?palm:group===1?contact.center:group===2?contact.wrist:group===3?contact.up:group===4?contact.direction:eye;
   return row[index];
  }
 },wasi_snapshot_preview1:{proc_exit(code){throw Error("Apollo hand presentation exited: "+code);}},apollo_hand_view:{
  joint(k,ax,ay,az,bx,by,bz,cx,cy,cz,x,y,z){
   const i=k*16;palette[i]=ax;palette[i+1]=ay;palette[i+2]=az;palette[i+3]=0;
   palette[i+4]=bx;palette[i+5]=by;palette[i+6]=bz;palette[i+7]=0;
   palette[i+8]=cx;palette[i+9]=cy;palette[i+10]=cz;palette[i+11]=0;
   palette[i+12]=x;palette[i+13]=y;palette[i+14]=z;palette[i+15]=1;
  },
  shift(x,y,z){shift=[x,y,z];},
  basis(ax,ay,az,bx,by,bz){orientation=[[ax,ay,az],[bx,by,bz]];},
  motion(x,y,z,a,b,c,closure,weight,phase){held={wrist:[x,y,z],palm:[a,b,c],closure,weight,phase};},
  debris(x,y,z,weight){held={target:[x,y,z],weight};},
  grip(hx,hy,hz,x,y,z,px,py,pz,weight,closure,phase){
   held={handle:[hx,hy,hz],wrist:[x,y,z],palm:[px,py,pz],weight,closure,phase};
  }
 }});
 const wasm=instance.exports;wasm._start();wasm.arm_wire();
 function call(fn,id,a,b,c,d,p=0,q=0,r=0){
  if(a)wire.set(a,0);if(b)wire.set(b,16);if(c)wire.set(c,32);if(d)wire.set(d,48);
  fn(id,p,q,r);
  return armResult;
 }
 const vec=(...args)=>call(wasm.arm_vector,...args),mat=(...args)=>call(wasm.arm_matrix,...args);
 const v=(id,a,b,p)=>vec(id,a,b,null,null,p);
 const measure=(id,a,b,c)=>{wire.set(a,0);wire.set(b,16);if(c)wire.set(c,32);return wasm.arm_measure(id);};
 return {
  arm:{
   reach:wasm.arm_reach,
   route:wasm.arm_route,
   finger:wasm.finger_bend,
   object(){held=null;wasm.object_grip();return held;},
   debris(){held=null;wasm.debris_reach();return held;},
   transform:(m,p)=>vec(0,m,p),
   control:(m,handle,stem)=>vec(1,m,handle,stem),
   offset:(a,b,p)=>v(2,a,b,p), mix:(a,b,p)=>v(3,a,b,p), aimMix:(a,b,p)=>v(4,a,b,p),
   offsetPair:(a,b,c,p,q)=>vec(5,a,b,c,null,p,q),
   extend:(a,b,reach,contact,stage)=>vec(6,a,b,null,null,reach,Number(contact),stage),
   delta:(a,b)=>vec(8,a,b),
   rest:(a,b,stock)=>v(9,a,b,stock),
   shoulder:(gear,side)=>vec(10,gear,null,null,null,side),
   pole:(right,up,side,stock)=>vec(11,right,up,null,null,side,stock),
   authoredWrist:(point)=>vec(12,point),
   across:(rest,rotated,spread)=>vec(7,rest,rotated,spread),
   distance:(a,b)=>measure(0,a,b),chain:(a,b,c)=>measure(1,a,b,c),
   align:(m,a,b)=>mat(0,m,a,b),twist:(m,a,angle)=>mat(1,m,a,null,null,angle),
   bend:(m,a,p,q=0,r=0)=>mat(2,m,a,null,null,p,q,r),
   aim:(a,b,up,right)=>mat(3,a,b,up,right),
   mount:(m,p,weight)=>mat(4,m,p,null,null,weight),multiply:(a,b)=>mat(5,a,b),
   collar:(m,a,target,p,q)=>mat(6,m,a,target,null,p,q),
   palm:(at,hand,up,right,alignment,rail)=>mat(7,at,hand,up,right,alignment,Number(rail)),
  },
  hand(out,m,c,view,rail,reach,refit=false){
   palette=out;palm=m;contact=c;eye=view;shift=null;
   wasm.rail_hand(c!==null,rail,refit,reach,c?.theta??0,c?.radius??0,c?.progress??0);
   return shift;
  },
  roll(across,forward,swing){return wasm.rail_roll(...across,...forward,swing);},
  palm(x,forward,alignment){wasm.rail_palm(...x,...forward,alignment);return orientation;},
  ambient(side,palmDepth){held=null;wasm.ambient_grip(side,palmDepth);return held;},
  proceduralDigits(){
   return Array.from({length:wasm.procedural_digit(-1,0)},(_,i)=>[wasm.procedural_digit(i,0),wasm.procedural_digit(i,1)]);
  },
  appleCollar(side,span,chain){return wasm.apple_collar(side,span,chain);},
  railValid(eva,entry,firstRail,stage,leg){return wasm.rail_valid(eva,entry,firstRail,stage,leg);}
 };
}

const vec=(row,i)=>[row[i],row[i+1],row[i+2]];
const basis=(x,y,z,p)=>[...x,0,...y,0,...z,0,...p,1];

export function bindAvatarRig(instance, read, handPolicy, scenePolicy){
 const checked=(method,count,...args)=>{
  const packet=read(()=>instance[method](...args));
  if(!packet||packet.length!==count)throw Error("Invalid Wosy avatar rig packet");
  return packet;
 };
 const controlRow=(lx,ly,rx,ry,reach)=>{
  const p=checked("avatar_mmu",37,lx,ly,rx,ry,reach);
  const at=(i,fit)=>({fit,stem:vec(p,i),handle:vec(p,i+3),pivot:basis(vec(p,i+6),vec(p,i+9),vec(p,i+12),vec(p,i+15))});
  return [at(0,p[36]),at(18,1)];
 };
 let neutral,grasps;
 const openArticulation=[];
 return {
  equipment(palette,frame,gear){
   return scenePolicy.apolloEquipment(palette,frame,gear,this.controls(frame));
  },
  objectPose(shoulder,rest,pole,forward){
   instance.avatar_object_pose(...shoulder,...rest,...pole,...forward);
   return handPolicy.arm.object();
  },
  ambientGrip(side,palmDepth){
   return handPolicy.ambient(side,palmDepth);
  },
  handPolicy,
  debrisReach(){return handPolicy.arm.debris();},
  legSamples(){return instance.eva_leg_sample?[0,1].map(side=>Array.from({length:13},(_,field)=>instance.eva_leg_sample(side,field))):null;},
  apolloHandRoute(reach){return reach>0?checked("avatar_grasp_style",2,reach,0,0,2,0,0):[0,0];},
  neutralControls(){return neutral??=controlRow(0,0,0,0,0);},
  mmuGrasps(){
   return grasps??=(()=>{
    const p=checked("avatar_mmu_grasps",44);
    return [0,22].map(i=>({translation:vec(p,i),orientation:[...p.slice(i+3,i+7)],bends:[...p.slice(i+7,i+21)],opposition:p[i+21]}));
   })();
  },
  stationGrip(frame,apolloFirstRail=false){
   const p=checked("avatar_grip",16,frame[0],frame[1],frame[2],frame[12],frame[13],frame[14],frame[8],frame[19],handPolicy.railValid(frame[15],frame[29],apolloFirstRail,frame[19],frame[16]));
   if(!p[0])return null;
   const wrist=vec(p,6),direction=vec(p,9);
   return {center:vec(p,1),radius:p[4],theta:p[5],wrist,direction,up:vec(p,13),progress:p[12]};
  },
  trainingWrist(rest,endpoint,up,weight){
   return vec(checked("avatar_training_wrist",3,...rest,...endpoint,...up,weight),0);
  },
  approach(rest,c,weight,releasing){
   return vec(checked("avatar_approach",3,...rest,...c.center,...c.wrist,c.progress,weight,c.radius,Number(releasing)),0);
  },
  axes(frame){
   const p=checked("avatar_facing",18,frame[21]??frame[3],frame[22]??frame[4],frame[3],frame[4]);
   const at=i=>({forward:vec(p,i),up:vec(p,i+3),right:vec(p,i+6)});
   return {body:at(0),head:at(9)};
  },
  controls(frame){
   return controlRow(frame[33]||0,frame[34]||0,frame[35]||0,frame[36]||0,frame[8]||0);
  },
  railArticulation(reach,spanError,registered,side,phase=0,rail=0){
   const authored=()=>{
    const p=checked("avatar_grasp_style",17,reach,spanError,Number(registered),Number(side===0),phase,rail);
    return {collar:p[0],collarBlend:p[1],palm:p[2],flex:[...p.slice(3,8)],heldFingerFlex:[...p.slice(8)]};
   };
   return reach===0?(openArticulation[side]??=authored()):authored();
  },
  elbow(shoulder,wrist,upper,fore,pole){
   const p=checked("avatar_elbow",7,...shoulder,...wrist,upper,fore,...pole);
   return {elbow:vec(p,0),wrist:vec(p,3),wristError:p[6]};
  }
 };
}
