export async function bindRelayParts(engine, bytes) {
 const poses=[];
 const cargo={position:new Float64Array(3),axis:new Float64Array(3)};
 let ink;
 const {instance}=await WebAssembly.instantiate(bytes,{relay_parts_scene:engine,relay_parts_view:{
  clear(){poses.length=0;},
  pose(slot,phase,id,x,y,z,radius,c,s,reach){poses.push({slot,phase,id,center:[x,y,z],radius,x:[c,0,s],y:[0,1,0],reach:!!reach});},
  ink(id,x,y,distance,level,kind,reserved0,reserved1,offered){ink.push([id,x,y,distance,level,kind,reserved0,reserved1,!!offered]);},
 },cargo_presentation_view:{
  view(near,phase,fill,located,x,y,z,nx,ny,nz,spin,door,glow,ready,scan){
   cargo.position[0]=x;cargo.position[1]=y;cargo.position[2]=z;
   cargo.axis[0]=nx;cargo.axis[1]=ny;cargo.axis[2]=nz;
   cargo.near=near;cargo.phase=phase;cargo.fill=fill;cargo.located=located;cargo.spin=spin;cargo.door=door;cargo.glow=glow;cargo.ready=ready;cargo.scan=scan;
  }
 }});
 const policy=instance.exports;
 policy._start();
 return {poses,cargo,prepareCargo(station,asset,playing,eye){
  return policy.cargo_render_packet(station,asset,playing,...eye);
 },packet(visible,camera,scan,rows){
  ink=rows;
  return policy.relay_parts_packet(visible,scan,...camera.eye,...camera.basis,...camera.roll,...camera.optics);
 }};
}
