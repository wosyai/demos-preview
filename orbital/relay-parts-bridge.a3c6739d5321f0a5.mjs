export async function bindRelayParts(engine, bytes) {
 const poses=[];
 const rock={id:0,center:new Float64Array(3),axes:new Float32Array(9),radius:0};
 const sparks={visible:true,strength:0,points:new Float32Array(60)};
 const ephemera={rock:null,sparks:null};
 const fieldPool=[],fieldRows=[];
 const apple={center:new Float64Array(3),axes:new Float32Array(9),spin:new Float32Array(2)};
 const cargo={position:new Float64Array(3),axis:new Float64Array(3)};
 let ink;
 const {instance}=await WebAssembly.instantiate(bytes,{relay_parts_scene:engine,relay_parts_view:{
  clear(){poses.length=0;},
  pose(slot,phase,id,x,y,z,radius,c,s,cx,cz,reach){poses.push({slot,phase,id,center:[x,y,z],radius,axes:new Float32Array([c,0,s,0,1,0,cx,0,cz]),reachable:!!reach});},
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
 return {poses,cargo,ephemera,apple,appleFrame(asset,age,radius,camera){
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
