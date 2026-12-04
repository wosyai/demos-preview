export async function bindApolloHandPolicy(engine,bytes){
 let handInput,palette,shift,orientation,held,wire,armResult,plume,shellTarget,tubePoints,tubeRadii,batchGroups,batchResult,catalogRows,catalogMaterials,catalogTube,catalogControls,catalogGroups;
 let digitRows,posePorts,gloveTags,gloveWords;
 const nativeMatrix=(x,y,z,a,b,c,d,e,f,g,h,i)=>[x,y,z,0,a,b,c,0,d,e,f,0,g,h,i,1];
 const viewBasis=new Float64Array(4);
 const {instance}=await WebAssembly.instantiate(bytes,{apollo_hand_scene:engine,
 apollo_solve_view:{
  read:(...args)=>posePorts.read(...args),joint_index:(...args)=>posePorts.jointIndex(...args),
  select_contact:kind=>posePorts.selectContact(kind),knuckle_count:side=>posePorts.knuckleCount(side),knuckle_row:(...args)=>posePorts.knuckleRow(...args),
  style:(...args)=>posePorts.style(...args),object_pose:(...args)=>engine.avatar_object_pose(...args),
  equipment:(...m)=>posePorts.equipment(nativeMatrix(...m)),
  write:(kind,joint,...m)=>posePorts.write(kind,joint,nativeMatrix(...m)),
  report_vector:(side,lane,...v)=>posePorts.reportVector(side,lane,v),
  report_scalar:(...args)=>posePorts.reportScalar(...args)
 },
 apollo_camera_math:{cos:Math.cos,sin:Math.sin,result(a,b,c,d){viewBasis[0]=a;viewBasis[1]=b;viewBasis[2]=c;viewBasis[3]=d;}},
 apollo_glove_view:{
  tag(i){return gloveTags[i];},
  words(side,a,b,c){gloveWords[side]=new Uint32Array([a,b,c]);},
 },
 apollo_digit_input:{sample(row,index){return digitRows[row][index];}},
 apollo_body_catalog:{
  control(side,part,lane){const {stem,handle}=catalogControls[side];return [stem,handle][part][lane];},
  material(i,a,b,c,d){catalogMaterials[i]=[a,b,c,d];},
  group_field(i,lane){return catalogGroups[i][lane];},
  group_create(i,j,m,f,d){catalogGroups[i]=[j,m,f,d,catalogMaterials[m]];},
  ellipsoid(j,m,f,d,x,y,z,a,b,c,group){catalogRows.push(["shell",j,[x,y,z],a,b,c,catalogMaterials[m],f,d,group]);},
  bevel(j,m,f,x,y,z,a,b,c,r,group){catalogRows.push(["box",j,[x,y,z],[a,b,c],catalogMaterials[m],f,r,group]);},
  tube_begin(j,m,f,s,c,group){catalogTube=["tube",j,[],[],catalogMaterials[m],f,s,Boolean(c),group];},
  tube_point(x,y,z,r){catalogTube[2].push([x,y,z]);catalogTube[3].push(r);},
  tube_end(){catalogRows.push(catalogTube);catalogTube=null;},
 },apollo_batch_view:{
  info(i,field){
   const g=batchGroups[i];
   if(field===0)return g.first;
   if(field===1)return g.detail;
   return g.buf.length;
  },
  lane(g,address){return batchGroups[g].buf[address];},
  vertex(g,index,x,y,z,a,b,c){
   const {joint,color}=batchGroups[g];
   batchResult.vertices.push(x,y,z,a,b,c,...color);
   batchResult.joints[index]=joint;
  },
  index(i){batchResult.indices.push(i);},
  copy_span(...r){batchResult.copies.push(r);},
  range_span(...r){batchResult.ranges.push(r);},
  counts(len,nearCount,closeCount,packed){Object.assign(batchResult,{len,nearCount,closeCount,packed});},
 },apollo_shell_view:{
  vertex(x,y,z,a,b,c){shellTarget.push(x,y,z,a,b,c);},
  tube_input(i,lane){return lane===3?tubeRadii[i]:tubePoints[i][lane];},
 },apollo_plume_view:{
  mesh(p,n,count){plume={span:new Float32Array(wasm.memory.buffer,p,n),count};},
 },apollo_arm_view:{
  wire(p,n){if(n!==64)throw Error("Invalid Apollo arm packet");wire=new Float64Array(wasm.memory.buffer,p,n);},
  vector(x,y,z){armResult=[x,y,z];},
  matrix(x,y,z,a,b,c,d,e,f,g,h,i){armResult=[x,y,z,0,a,b,c,0,d,e,f,0,g,h,i,1];},
 },apollo_hand_input:{
  field(g,i){return handInput[g][i];}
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
 function receiveCatalog(emit,sink,controls){
  const rows=catalogRows=[],groups=catalogGroups=[];catalogMaterials=[];catalogControls=controls;
  try{emit();}finally{catalogRows=null;catalogMaterials=null;catalogTube=null;catalogControls=null;catalogGroups=null;}
  for(const [i,[joint,,first,detail,color]] of groups.entries())sink.group?.(i,joint,first,detail,color);
  for(const [kind,...args] of rows)sink[kind](...args);
 }
 function call(fn,id,a,b,c,d,p=0,q=0,r=0){
  if(a)wire.set(a,0);if(b)wire.set(b,16);if(c)wire.set(c,32);if(d)wire.set(d,48);
  fn(id,p,q,r);
  return armResult;
 }
 const vec=(...args)=>call(wasm.arm_vector,...args),mat=(...args)=>call(wasm.arm_matrix,...args);
 const v=(id,a,b,p)=>vec(id,a,b,null,null,p);
 const measure=(id,a,b,c)=>{wire.set(a,0);wire.set(b,16);if(c)wire.set(c,32);return wasm.arm_measure(id);};
 return {
  solvePose(ports,target,stock,contact,wrist,forward,count){
   posePorts=ports;palette=target;
   try{return wasm.suit_solve(stock,contact,wrist,forward,count);}
   finally{posePorts=null;palette=null;}
  },
  cameraBasis(heading,tilt){wasm.suit_camera_basis(heading,tilt);return viewBasis;},
  legSteps(){return Array.from({length:wasm.suit_leg_step(-1,0)},(_,step)=>[0,1,2,3].map(lane=>wasm.suit_leg_step(step,lane)));},
  helmetAnchor(){return [0,1,2,3].map(wasm.suit_helmet_anchor);},
  plumeMesh(){wasm.plume_mesh();return plume.span;},
  plumeMeshReceipt(){wasm.plume_mesh();return plume;},
  shellInto(target,joint,center,rx,ry,rz){
   shellTarget=target;
   try{wasm.suit_shell(joint,...center,rx,ry,rz);}finally{shellTarget=null;}
  },
  boxInto(target,center,half,r){
   shellTarget=target;
   try{wasm.suit_box(...center,...half,r);}finally{shellTarget=null;}
  },
  tubeInto(target,points,radii,sides,caps){
   shellTarget=target;tubePoints=points;tubeRadii=radii;
   try{wasm.suit_tube(points.length,sides,caps);}finally{shellTarget=null;tubePoints=null;tubeRadii=null;}
  },
  packSuit(groups){
   batchGroups=groups;
   batchResult={vertices:[],joints:[],indices:[],copies:[],ranges:[]};
   try{
    if(!wasm.suit_batch(groups.length))throw Error("Suit mesh index budget exceeded");
    return batchResult;
   }finally{batchGroups=null;batchResult=null;}
  },
  bodyCatalog:sink=>receiveCatalog(wasm.suit_body_catalog,sink),
  equipmentCatalog:(sink,controls)=>receiveCatalog(wasm.suit_equipment_catalog,sink,controls),
  rigControl:wasm.suit_rig_control, rigDefault:wasm.suit_rig_default,
  suitDirection:wasm.suit_direction, reachStep:wasm.suit_reach_step,
  refitStep:wasm.suit_refit_step,
  armSteps:path=>Array.from({length:wasm.suit_arm_step(path,-1)},(_,step)=>wasm.suit_arm_step(path,step)),
  poseChoice:wasm.suit_pose_choice, poseBlend:wasm.suit_pose_blend,
  wristRoute:wasm.suit_wrist_route, armExtent:wasm.suit_arm_extent, poseBinding:wasm.suit_pose_binding,contactOption:wasm.suit_contact_option,directionPresent:wasm.suit_direction_present,
  skeletonSize:wasm.suit_skeleton_size,jointRoute:wasm.suit_joint_route,
  gloveMasks(stock,tags){
   gloveTags=tags;gloveWords=[];
   try{wasm.suit_glove_masks(stock,tags?.length??0);return gloveWords;}
   finally{gloveTags=undefined;gloveWords=undefined;}
  },
  helmetPaletteBound:wasm.suit_helmet_palette_bound,
  paletteFloats:wasm.suit_palette_floats,
  pressureGrip:(stock,flags)=>[0,1].map(lane=>wasm.suit_grip_lane(stock,flags,lane)),
  suitPass:{defaults:()=>Array.from({length:7},(_,i)=>wasm.suit_draw_defaults(i)),flags:wasm.suit_frame_flags,seatMode:wasm.suit_seat_mode,equip:wasm.suit_add_equipment,plumes:wasm.suit_plume_joints,grip:wasm.suit_active_grip,cull:wasm.suit_cull,mode:wasm.suit_pass_mode,mesh:wasm.suit_pass_mesh,range:wasm.suit_detail_range,baked:wasm.suit_baked_span,bakedBytes:wasm.suit_baked_bytes,unlitEarth:()=>Float32Array.from([0,1,2,3],wasm.suit_unlit_earth),plume:wasm.suit_show_plume},
  arm:{
   carryTarget(rest,object,debris){
    wire.set(rest,0);
    if(object)wire.set(object.wrist,16);
    if(debris)wire.set(debris.target,32);
    wasm.avatar_carry_target(Boolean(object),Boolean(debris),object?.weight??0,debris?.weight??0);
    return armResult;
   },
   carryDirection(controller,object,rail,railActive,railWeight){
    wire.set(controller,0);
    if(object)wire.set(object.palm,16);
    if(railActive)wire.set(rail,32);
    wasm.avatar_carry_direction(Boolean(object),railActive,object?.weight??0,railWeight);
    return armResult;
   },
   gripStrength:wasm.avatar_grip_strength,
   legAim(joint,child,axes,first,second){
    wire.set(joint,0);wire.set(child,16);
    wire.set(axes.right,32);wire.set(axes.up,35);wire.set(axes.forward,38);
    wire.set(first,48);wire.set(second,51);
    wasm.avatar_leg_aim();
    return armResult;
   },
   worldBasis(grounded,eye,{right,up,forward}){
    wire.set(eye,0);wire.set(right,16);wire.set(up,32);wire.set(forward,48);
    wasm.avatar_world_basis(grounded?0:1);
    return armResult;
   },
   localTRS(t=[0,0,0],q=[0,0,0,1],s=[1,1,1]){
    wasm.avatar_local_trs(...t,...q,...s);
    return armResult;
   },
   reach:wasm.arm_reach,route:wasm.arm_route,contact:wasm.pose_contact,grip:wasm.pose_grip,rail:wasm.pose_rail,
   finger:wasm.finger_bend,
   digit(tag,mounted,closure,fit,rows){
    digitRows=rows;
    try{return wasm.suit_digit_input(tag,Number(mounted),closure,fit);}finally{digitRows=null;}
   },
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
   authoredWrist:p=>vec(12,p),axis:p=>vec(13,p),
   across:(rest,rotated,spread)=>vec(7,rest,rotated,spread),
   distance:(a,b)=>measure(0,a,b),chain:(a,b,c)=>measure(1,a,b,c),
   spanError:(enabled,target,a,b,c)=>wasm.arm_span_error(enabled,...target,...a,...b,...c),
   align:(m,a,b)=>mat(0,m,a,b),twist:(m,a,angle)=>mat(1,m,a,null,null,angle),
   bend:(m,a,p,q=0,r=0)=>mat(2,m,a,null,null,p,q,r),
   aim:(a,b,up,right)=>mat(3,a,b,up,right),
   mount:(m,p,weight)=>mat(4,m,p,null,null,weight),multiply:(a,b)=>mat(5,a,b),
   collar:(m,a,target,p,q)=>mat(6,m,a,target,null,p,q),
   palm:(at,hand,up,right,alignment,rail)=>mat(7,at,hand,up,right,alignment,Number(rail)),
  },
  mmu(flags,side,bends){handInput=[flags];return wasm.mmu_thumb(flags.length,side,bends);},
  hand(out,m,c,view,rail,reach,refit=false){
   palette=out;handInput=[m,c?.center,c?.wrist,c?.up,c?.direction,view];shift=null;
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
  railValid:wasm.rail_valid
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
  return [at(0,p[36]),at(18,rigControl(4,0))];
 };
 let neutral,grasps;
 const openArticulation=[];
 const {rigControl,rigDefault}=handPolicy;
 const readDefault=(v,d)=>rigDefault(v!=null,v,d);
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
  legPosePacket(side){return Array.from({length:13},(_,field)=>instance.eva_leg_sample(side,field));},
  apolloHandRoute(reach,phase){return rigControl(0,reach)?checked("avatar_grasp_style",2,reach,0,0,2,phase,0):[0,0];},
  neutralControls(){return neutral??=controlRow(0,0,0,0,0);},
  mmuGrasps(){
   return grasps??=(()=>{
    const p=checked("avatar_mmu_grasps",44);
    return [0,22].map(i=>({translation:vec(p,i),orientation:[...p.slice(i+3,i+7)],bends:[...p.slice(i+7,i+21)],opposition:p[i+21]}));
   })();
  },
  stationGripPacket(frame,apolloFirstRail=false){
   return checked("avatar_grip",16,frame[0],frame[1],frame[2],frame[12],frame[13],frame[14],frame[8],frame[19],handPolicy.railValid(frame[15],frame[29],apolloFirstRail,frame[19],frame[16]));
  },
  stationGripContact(p){
   if(!p[0])return null;
   const wrist=vec(p,6),direction=vec(p,9);
   return {center:vec(p,1),radius:p[4],theta:p[5],wrist,direction,up:vec(p,13),progress:p[12]};
  },
  stationGrip(frame,apolloFirstRail=false){
   return this.stationGripContact(this.stationGripPacket(frame,apolloFirstRail));
  },
  trainingWrist(rest,endpoint,up,weight){
   return vec(checked("avatar_training_wrist",3,...rest,...endpoint,...up,weight),0);
  },
  approach(rest,c,weight,releasing){
   return vec(checked("avatar_approach",3,...rest,...c.center,...c.wrist,c.progress,weight,c.radius,Number(releasing)),0);
  },
  axes(frame){
   const p=checked("avatar_facing",18,readDefault(frame[21],frame[3]),readDefault(frame[22],frame[4]),frame[3],frame[4]);
   const at=i=>({forward:vec(p,i),up:vec(p,i+3),right:vec(p,i+6)});
   return {body:at(0),head:at(9)};
  },
  controls(frame){
   return controlRow(rigDefault(Boolean(frame[33]),frame[33],0),rigDefault(Boolean(frame[34]),frame[34],0),rigDefault(Boolean(frame[35]),frame[35],0),rigDefault(Boolean(frame[36]),frame[36],0),rigDefault(Boolean(frame[8]),frame[8],0));
  },
  railArticulation(reach,spanError,registered,side,phase=0,rail=0){
   const authored=()=>{
    const p=checked("avatar_grasp_style",17,reach,spanError,Number(registered),rigControl(2,side),phase,rail);
    return {collar:p[0],collarBlend:p[1],palm:p[2],flex:[...p.slice(3,8)],heldFingerFlex:[...p.slice(8)]};
   };
   return rigControl(1,reach)?(openArticulation[side]??=authored()):authored();
  },
  elbow(shoulder,wrist,upper,fore,pole){
   const p=checked("avatar_elbow",7,...shoulder,...wrist,upper,fore,...pole);
   return {elbow:vec(p,0),wrist:vec(p,3),wristError:p[6]};
  }
 };
}
