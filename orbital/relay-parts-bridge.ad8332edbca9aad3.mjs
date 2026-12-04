export async function bindRelayParts(engine, bytes) {
 function named(s,fn,mmu){name=typeof s==="string"?s:"";try{return fn(mmu?-name.length:name.length);}finally{name=null;}}
 let earthPages;
 const poses=[],waypointRow=new Float64Array(4);
 let earthRequest;
 const rock={id:0,center:new Float64Array(3),axes:new Float32Array(9),radius:0};
 const sparks={visible:true,strength:0,points:new Float32Array(60)};
 const ephemera={rock:null,sparks:null};
 const fieldPool=[],fieldRows=[];
 const apple={center:new Float64Array(3),axes:new Float32Array(9),spin:new Float32Array(2)};
 const cargo={position:new Float64Array(3),axis:new Float64Array(3)};
 let ink,appleParts,appleImages,assetData,assetMeshes,appleNode,appleIndices;
 let name,arms,joints,weights,triangles,covered,kept,keptLength,paletteBases,bodyHash,hierarchy,equipment;
 let hierarchyMemory, hierarchyMatrices=new Map();
 const matrixLane=p=>{
  if(hierarchyMemory!==policy.memory.buffer){hierarchyMemory=policy.memory.buffer;hierarchyMatrices.clear();}
  let row=hierarchyMatrices.get(p);
  if(!row){row=new Float64Array(hierarchyMemory,p,16);hierarchyMatrices.set(p,row);}
  return row;
 };
 const index=value=>policy.glb_index(typeof value==="number"?value:NaN);
 const {instance}=await WebAssembly.instantiate(bytes,{relay_parts_scene:engine,earth_residency_scene:{
  request(mask,inFlight){return engine.globe_request(mask,inFlight);},
  backoff(now){return engine.globe_retry(now);},
 },earth_residency_view:{
  launch(layer,id,x,y){earthRequest=[layer,id,x,y];},
  page(layer,id){earthPages[layer]=id;},
 },relay_guide_view:{
  waypoint(route,x,y,edge){waypointRow[0]=route;waypointRow[1]=x;waypointRow[2]=y;waypointRow[3]=edge;}
 },relay_parts_view:{
  clear(){poses.length=0;},
  pose(slot,phase,id,x,y,z,reach,radius,...axes){poses.push({slot,phase,id,center:[x,y,z],radius,axes:new Float32Array(axes),reachable:!!reach});},
  ink(id,x,y,distance,level,kind,reserved0,reserved1,offered){ink.push([id,x,y,distance,level,kind,reserved0,reserved1,!!offered]);},
 },ephemera_view:{
  rock(id,x,y,z,ax,ay,az,bx,by,bz,cx,cy,cz,radius){
   rock.id=id;rock.radius=radius;
   rock.center[0]=x;rock.center[1]=y;rock.center[2]=z;
   rock.axes[0]=ax;rock.axes[1]=ay;rock.axes[2]=az;rock.axes[3]=bx;rock.axes[4]=by;rock.axes[5]=bz;
   rock.axes[6]=cx;rock.axes[7]=cy;rock.axes[8]=cz;
  },
  spark(strength){sparks.strength=strength;},
  knot(index,value){sparks.points[index]=value;},
  field(slot,id,px,py,pz,ax,ay,az,bx,by,bz,cx,cy,cz,radius,reachable){
   const row=fieldPool[slot]??={center:new Float64Array(3),axes:new Float32Array(9)};
   row.id=id;row.radius=radius;row.reachable=reachable;
   row.center[0]=px;row.center[1]=py;row.center[2]=pz;
   row.axes[0]=ax;row.axes[1]=ay;row.axes[2]=az;row.axes[3]=bx;row.axes[4]=by;row.axes[5]=bz;
   row.axes[6]=cx;row.axes[7]=cy;row.axes[8]=cz;
   fieldRows.push(row);
  },
 },debris_asset_buffer:{
  word(at){return assetData.getInt32(at,true);},
  coordinate(at){return assetData.getFloat32(at,true);},
  index(at){return assetData.getUint16(at,true);},
  mesh(id,vertexStart,vertexLength,indexStart,indexLength){
   const bytes=assetData.buffer;
   assetMeshes.set(id,{verts:new Float32Array(bytes,vertexStart,vertexLength),indices:new Uint16Array(bytes,indexStart,indexLength)});
  },
 },apple_image_input:{source:at=>appleImages[at].image??-1},apple_asset_buffer:{
  node_value(which,index){const n=appleNode[which][index];return typeof n==="number"?n:NaN;},
  triangle_index(index){return appleIndices[index];},
  position_words(part){return appleParts[part].pos.length;},
  read(part,index,axis){return appleParts[part].pos[index*3+axis];},
  write(part,index,x,y,z){
   const pos=appleParts[part].pos,at=index*3;
   pos[at]=x;pos[at+1]=y;pos[at+2]=z;
  },
 },apollo_equipment_view:{
  gear_source(p){matrixLane(p).set(equipment.gear);},
  pivot_source(id,p){matrixLane(p).set(equipment.controls[id].pivot);},
  effect(slot,p){equipment.palette.set(matrixLane(p),slot*16);},
  mount_effect(id,p){equipment.controls[id].mount=Array.from(matrixLane(p));},
 },apollo_hierarchy_input:{
  root(i){return index(hierarchy.roots[i]);},
  required_at(i){return index(hierarchy.required[i]);},
  child_count(n){const children=hierarchy.nodes[n]?.children;return children===undefined?0:Array.isArray(children)?children.length:-1;},
  child(n,i){return index(hierarchy.nodes[n].children[i]);},
  row_of(n){return hierarchy.rows[n];},
  node_at(i){return hierarchy.order[i];},
  parent(n){return hierarchy.parents[n];},
  retry_child(n){return hierarchy.cursors[n];},
  end_row(n){return hierarchy.ends[n];},
  entered(n,parent,row){hierarchy.rows[n]=row;hierarchy.order[row]=n;hierarchy.parents[n]=parent;},
  advanced(n,i){hierarchy.cursors[n]=i;},
  completed(n,row){hierarchy.ends[n]=row;},
  root_matrix(p){matrixLane(p).set(hierarchy.base);},
  world_matrix(n,p){matrixLane(p).set(hierarchy.world[n]);},
  local_matrix(n,p){matrixLane(p).set(hierarchy.locals[n]);},
  publish(n,p){
   const from=matrixLane(p),target=hierarchy.world[n];
   for(let i=0;i<16;i++)target[i]=from[i];
  },
 },apollo_palette_view:{
  banks(...values){paletteBases=values;},
 },apollo_asset_buffer:{
  word(i){return assetData.getInt32(i>>>0,true);},
  latin(i){return name.charCodeAt(i);},
  hash_byte(i){return bodyHash[i];},
  joint(i){return arms[joints[i]]??0;},
  weight(i){return weights[i];},
  vertex(i,yes){covered[i]=yes;},
  triangle_index(i){return triangles[i];},
  covered(i){return covered[i]??0;},
  keep(a,b,c){kept[keptLength++]=a;kept[keptLength++]=b;kept[keptLength++]=c;},
 },apple_frame_view:{
  opening(x,y,z,c,s){
   apple.center[0]=x;apple.center[1]=y;apple.center[2]=z;
   apple.rigid=0;apple.reachable=0;apple.spin[0]=c;apple.spin[1]=s;
  },
  rigid(x,y,z,ax,ay,az,bx,by,bz,cx,cy,cz,ready){
   apple.center[0]=x;apple.center[1]=y;apple.center[2]=z;
   apple.rigid=1;apple.reachable=ready;
   apple.axes[0]=ax;apple.axes[1]=ay;apple.axes[2]=az;apple.axes[3]=bx;apple.axes[4]=by;apple.axes[5]=bz;
   apple.axes[6]=cx;apple.axes[7]=cy;apple.axes[8]=cz;
  },
 },cargo_presentation_view:{
  view(near,phase,fill,located,x,y,z,nx,ny,nz,spin,door,glow,ready,scan){
   cargo.position[0]=x;cargo.position[1]=y;cargo.position[2]=z;
   cargo.axis[0]=nx;cargo.axis[1]=ny;cargo.axis[2]=nz;
   cargo.near=near;cargo.phase=phase;cargo.fill=fill;cargo.located=located;cargo.spin=spin;cargo.door=door;cargo.glow=glow;cargo.ready=ready;cargo.scan=scan;
  }
 }});
 const policy=instance.exports;
 policy._start();
 earthPages=new Int32Array(policy.earth_tile_raster(1,1));
 policy.earth_tile_pages();
 const earth={raster:policy.earth_tile_raster,side:policy.earth_tile_mip_side,pages:earthPages,update(ids){for(const [i,id] of ids.entries())policy.earth_tile_wanted(i,id);},
  current:policy.earth_tile_current,upload:policy.earth_tile_upload,uploadResult:policy.earth_tile_upload_result,uploadCommitted:policy.earth_tile_upload_committed,finish:policy.earth_tile_finish,version:policy.earth_tile_version,uniform:policy.earth_tile_uniform,
  next(now){earthRequest=null;policy.earth_tile_next(now);return earthRequest;}};
 return {poses,cargo,ephemera,apple,earth,
 sceneVisibility:policy.scene_visibility,sceneContactMask:policy.scene_contact_mask,
 plaqueDismissal:policy.scene_plaque_dismissal,
 waypoint(...fields){policy.relay_waypoint(...fields);return waypointRow;},
 decodeDebris(bytes){
  assetData=new DataView(bytes);assetMeshes=new Map();
  try{
   const status=policy.debris_decode(bytes.byteLength);
   if(status!==1)throw Error("Invalid relay debris asset ("+status+").");
   return assetMeshes;
  }finally{assetData=null;assetMeshes=null;}
 },inspectApple(bytes){
  assetData=new DataView(bytes);
  try{
   const length=policy.apple_glb_header(bytes.byteLength);
   if(length<0)throw Error("Invalid apple GLB.");
   return {length,offset:policy.apple_glb_section(bytes.byteLength,length,0),base:policy.apple_glb_section(bytes.byteLength,length,1),bin:policy.apple_glb_section(bytes.byteLength,length,2)};
  }finally{assetData=null;}
 },applePolicy:policy.apple_asset_policy,appleAssetView:policy.apple_glb_view,appleAssetAccessor:policy.apple_glb_accessor,
 appleStart:policy.apple_embedded_start,appleAccessorLane:policy.apple_accessor_lane,applePrimitive:policy.apple_glb_primitive,appleAccessShape:policy.apple_glb_shape,
 appleNode(count,n){
  appleNode=[n?.rotation,n?.scale,n?.translation];
  const shape=(v,allowEmpty)=>policy.glb_shape_fact(v!==undefined,Array.isArray(v),v?.length,allowEmpty);
  try{return !!policy.apple_glb_node(count,policy.glb_mesh_fact(typeof n?.mesh==="number"?n.mesh:NaN),shape(n?.children,true),n?.matrix!==undefined,...appleNode.map(v=>shape(v,false)));}
  finally{appleNode=null;}
 },
 appleAttributes(pos,normal,uv,indices){
  appleIndices=indices;
  try{return !!policy.apple_glb_attributes(pos.length,normal.length,uv.length,indices.length,
   pos instanceof Float32Array&&normal instanceof Float32Array&&uv instanceof Float32Array,
   indices instanceof Uint8Array||indices instanceof Uint16Array||indices instanceof Uint32Array);}
  finally{appleIndices=null;}
 },
 appleImageRequest(parts,index){
  appleImages=parts;
  try{return policy.apple_image_request(index,parts.length);}
  finally{appleImages=null;}
 },
 materialTint:factor=>[0,1,2,3].map(lane=>policy.glb_color_channel(factor!=null,factor?.[lane])),
 glbScene:policy.glb_scene,apolloLocalSource:policy.apollo_local_source,
 glbArity:entry=>named(entry,policy.glb_arity),
 appleCheckedAccessor:policy.apple_checked_accessor,appleUvSpan:policy.apple_uv_span,
 apolloCheckedAccessor:policy.apollo_checked_accessor,apolloImageStart:policy.apollo_image_start,
 apolloMatrixCount:policy.apollo_matrix_count,apolloMatrixLane:policy.apollo_matrix_lane,
 apolloMesh:entry=>named(entry,policy.apollo_mesh_flags),
 apolloGloveJoint:(entry,mmu)=>named(entry,policy.apollo_glove_joint,mmu),
 apolloStock(digest){
  bodyHash=digest?new Uint8Array(digest):null;
  try{return !!policy.apollo_stock_hash(bodyHash?.length??0);}
  finally{bodyHash=null;}
 },
 apolloEquipment(palette,frame,gear,controls){
  equipment={palette,gear,controls};
  try{return {plume:policy.apollo_equipment(frame[23],frame[24],frame[25]),controls};}
  finally{equipment=null;}
 },
 apolloHierarchy(nodes,roots,locals,required){
  const world=Array.from({length:nodes.length},()=>Array(16).fill(0));
  const fresh=()=>new Int32Array(nodes.length);
  const table={nodes,roots,locals,required,world,rows:fresh().fill(-1),order:fresh(),
   parents:fresh(),cursors:fresh(),ends:fresh(),base:null};
  const call=(fn,...args)=>{
   hierarchy=table;
   try{return fn(...args);}
   finally{hierarchy=null;}
  };
  const count=call(policy.apollo_hierarchy_prepare,nodes.length,roots.length,required.length);
  if(count<0)throw Error("Invalid Apollo hierarchy.");
  return {world,
   solve(base){table.base=base;try{call(policy.apollo_hierarchy_apply,count);}finally{table.base=null;}},
   install(node,matrix){
    const target=world[node];
    for(let i=0;i<16;i++)target[i]=matrix[i];
    call(policy.apollo_hierarchy_descendants,node);
   }
  };
 },
 apolloSkin(bind){
  policy.apollo_palette_banks();
  const [source,relative,dest,count,stride]=paletteBases;
  const inverse=new Float64Array(count);
  bind.forEach((m,i)=>inverse.set(m,stride*i));
  let memory,src,inv,out;
  return (joints,order,output)=>{
   if(memory!==policy.memory.buffer){
    memory=policy.memory.buffer;src=new Float64Array(memory,source,count);
    inv=new Float64Array(memory,relative,count);out=new Float32Array(memory,dest,count);
   }
   inv.set(inverse);
   for(let i=0;i<order.length;i++)src.set(joints[order[i]],stride*i);
   policy.apollo_palette_skin();
   output.set(out);
  };
 },
 apolloContainer(bytes){
  assetData=new DataView(bytes);
  try{
   const json=policy.apollo_glb_json_length(bytes.byteLength);
   if(json<0)throw Error("Invalid Apollo GLB.");
   return {json,offset:policy.apollo_glb_section(json,0),base:policy.apollo_glb_section(json,1),bin:policy.apollo_glb_section(json,2)};
  }finally{assetData=null;}
 },
 apolloNode:policy.apollo_mesh_node,apolloAccessorStart:policy.apollo_accessor_start,apolloRange:policy.apollo_byte_range,apolloAccess:policy.apollo_access,
 apolloSleeve(names,j,w,i){
  joints=j;weights=w;triangles=i;kept=new i.constructor(i.length);keptLength=0;
  covered=new Uint8Array(policy.apollo_sleeve_vertices(j.length));
  try{
   arms=Uint8Array.from(names,entry=>{
    name=typeof entry==="string"?entry:"";return policy.apollo_arm_joint(name.length);
   });
   if(!policy.apollo_sleeve(j.length,w.length,i.length))throw Error("Invalid Apollo skin weights.");
   return kept.subarray(0,keptLength);
  }finally{name=arms=joints=weights=triangles=covered=kept=null;}
 },
 normalizeApple(parts,radius){
  appleParts=parts;
  try{return !!policy.apple_normalize(parts.length,radius);}
  finally{appleParts=null;}
 },appleFrame(asset,age,radius,camera){
  return !!policy.apple_render_frame(asset,age,radius,...camera.eye,...camera.basis,...camera.roll,...camera.optics);
 },updateEphemera(active,playing,deck,kit){
  const flags=policy.relay_live_frame(active,playing,deck,kit);
  ephemera.rock=flags&1?rock:null;ephemera.sparks=flags&2?sparks:null;
  return !!(flags&4);
 },fieldFrame(visible,playing){
  fieldRows.length=0;policy.field_render_frame(visible,playing);return fieldRows;
 },prepareCargo(station,asset,playing,eye){
  return policy.cargo_render_packet(station,asset,playing,...eye);
 },packet(visible,camera,scan,rows){
  ink=rows;
  return policy.relay_parts_packet(visible,scan,...camera.eye,...camera.basis,...camera.roll,...camera.optics);
 }};
}
