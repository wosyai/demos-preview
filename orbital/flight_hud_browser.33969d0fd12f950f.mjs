export async function createFlightHud(bytes) {
 let policy;const values=new Array(8).fill(""),decoder=new TextDecoder();
 const {instance}=await WebAssembly.instantiate(bytes,{flight_view:{
  text(slot,pointer,length){values[slot]+=decoder.decode(new Uint8Array(policy.memory.buffer,pointer,length));}
 }});
 policy=instance.exports;policy._start();
 return (row,leg,coarse,kit)=>{
  values.fill("");
  const f=policy.flight_packet(row[15],leg,row[16],row[17],row[18],row[19],row[20],row[21],row[22],row[6],row[5],+coarse,row[8],kit,row[4]);
  return {objective:values[0],tip:values[1],action:values[2],short:values[3],section:values[4],marker:values[5],instruction:values[6],systems:values[7],
   aim:!!(f&1),route:!!(f&2),interact:!!(f&4),console:!!(f&8),coast:!!(f&16),far:!!(f&32),burn:!!(f&64),canPush:!!(f&128)};
 };
}
