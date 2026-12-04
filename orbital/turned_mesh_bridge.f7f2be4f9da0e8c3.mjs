export async function bindTurnedMesh(bytes,engine){
 let model,offset=0,power=null;
 const output={
  vertex(x,y,z,nx,ny,nz,r,g,b,glass){
   model[offset++]=x;model[offset++]=y;model[offset++]=z;
   model[offset++]=nx;model[offset++]=ny;model[offset++]=nz;
   const tail=[r,g,b,glass];for(let i=6;i<stride;i++)model[offset++]=tail[i-6];
  },
  power(_tag,x,y,z,sx,sy,sz,reach){
   position[0]=x;position[1]=y;position[2]=z;extent[0]=sx;extent[1]=sy;extent[2]=sz;
   power={position,extent,reach};
  },
  turn(c,s){rotation[0]=c;rotation[1]=s;}
 };
 const position=new Float32Array(3),extent=new Float32Array(3),rotation=new Float32Array(2);let stride;
 const {instance}=await WebAssembly.instantiate(bytes,{scene:{power_part:i=>engine.power_part(i)},mesh:output});
 const api=instance.exports;api.__original_main();
 function read(id){
  const count=api.mesh_layout(id,0);stride=api.mesh_layout(id,1);model=new Float32Array(count*stride);offset=0;
  if(api.mesh_model(id)!==count||offset!==model.length)throw Error("Unexpected turned mesh schema");
  return model;
 }
 return {cartridge:read(1),power:read(2),powerVertices:api.mesh_layout(2,0),
  rotation(yaw){api.cartridge_turn(yaw);return rotation;},
  powerPose(visible){power=null;api.power_pose(Number(visible));return power;}};
}
