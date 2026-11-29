export const touchLabels=Object.freeze({kit:"Take EVA kit",release:"Release berth",repair:"Install dish",event:"Start interception",reach:"Hold to grab",spare:"Take cartridge",drop:"Drop part",pickup:"Pick up part",cooling:"Lock cartridge",cargoDrop:"Release cartridge"});
export function bindNetworkTouch(button,controls){
 let pointer=null;
 const change=()=>controls.onChange();
 const end=()=>{
  if(pointer===null)return;
  pointer=null;
  controls.engine()?.debris_control(2);
  change();
 };
 button.addEventListener("pointerdown",e=>{
  if(button.dataset.action!=="reach"||pointer!==null||!controls.active())return;
  e.preventDefault();e.stopPropagation();pointer=e.pointerId;
  button.setPointerCapture(pointer);
  controls.engine()?.debris_control(1);change();
 });
 for(const type of ["pointerup","pointercancel","lostpointercapture"]){
  button.addEventListener(type,e=>{if(e.pointerId===pointer){e.stopPropagation();end();}});
 }
 button.addEventListener("click",e=>{
  e.stopPropagation();
  if(!controls.active()||button.dataset.action==="reach")return;
  const engine=controls.engine();if(!engine)return;
  if(button.dataset.action==="kit"&&engine.kit_status()===1)engine.kit_take();
  else if(button.dataset.action==="release")engine.network_release();
  else if(button.dataset.action==="event"){if(controls.startInterception)controls.startInterception();else engine.debris_control(4);}
  else if(button.dataset.action==="repair")engine.debris_control(5);
  else if(button.dataset.action==="spare")engine.spare_take();
  else if(button.dataset.action==="drop")engine.relay_part_take(0);
  else if(button.dataset.action==="cooling")engine.cooling_latch_action(1);
  else if(button.dataset.action==="cargoDrop")engine.cargo_cycle_action(4203);
  else if(button.dataset.action==="pickup"){const slot=Number(button.dataset.part);if(slot>0)engine.relay_part_take(slot);}
  change();
 });
 return {holding:()=>pointer!==null,end};
}
