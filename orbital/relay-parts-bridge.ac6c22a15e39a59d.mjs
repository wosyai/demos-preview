export async function bindRelayParts(engine, bytes) {
 const poses=[];
 let ink;
 const {instance}=await WebAssembly.instantiate(bytes,{relay_parts_scene:engine,relay_parts_view:{
  clear(){poses.length=0;},
  pose(slot,phase,id,x,y,z,radius,c,s,reach){poses.push({slot,phase,id,center:[x,y,z],radius,x:[c,0,s],y:[0,1,0],reach:!!reach});},
  ink(id,x,y,distance,level,kind,reserved0,reserved1,offered){ink.push([id,x,y,distance,level,kind,reserved0,reserved1,!!offered]);},
 }});
 const policy=instance.exports;
 policy._start();
 return {poses,packet(visible,camera,scan,rows){
  ink=rows;
  return policy.relay_parts_packet(visible,scan,...camera.eye,...camera.basis,...camera.roll,...camera.optics);
 }};
}
