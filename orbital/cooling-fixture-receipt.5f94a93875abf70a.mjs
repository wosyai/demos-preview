export function coolingReceipt(result){
 if(!Number.isInteger(result)||result>=0)return null;
 const id=(-result)>>4,reason=(-result)&15;
 const item={101:"coupler",102:"cartridge socket",103:"latch"}[id];
 if(!item)return null;
 return [
  null,
  ["Move within 1.2 m of the "+item+".","Close to 1.2 m"],
  ["Brake to 0.3 m/s or less before docking.","Brake to ≤0.3 m/s"],
  ["Approach the front of the "+item+".","Use the front"],
  ["Dock at Cooling before using the "+item+".","Dock at Cooling first"],
  ["The suit is out of oxygen. This berth cannot capture it.","No oxygen to dock"],
  ["Bring the Kestrel cartridge to this socket.","Bring the cartridge"],
  ["Seat the cartridge before locking the latch.","Seat cartridge first"],
  [id===101?"This berth has already refilled the suit.":id===102?"The cartridge is already seated.":"The latch is already locked.",id===101?"Suit already refilled":id===102?"Cartridge already seated":"Latch already locked"],
  ["Move until the "+item+" is clear of the hull.","Find a clear approach"],
 ][reason]??null;
}
