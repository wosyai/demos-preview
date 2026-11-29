export const touchLabels=Object.freeze({kit:"Take EVA kit",release:"Release berth",repair:"Restore dish",event:"Start interception",reach:"Hold to grab"});
export function touchActions(route,warning,missing,hold,rehearsal=null) {
 const [kit,stage,mounted]=route;
 if(kit===1)return [{id:"kit",label:touchLabels.kit}];
 if(kit!==2)return [];
 if(stage===4)return []; // Existing console click remains the departure.
 if(mounted){
  const actions=[{id:"release",label:touchLabels.release}];
  if(mounted===2&&!warning){
   if(missing&&route[5]===2)actions.push({id:"repair",label:touchLabels.repair});
   else if(!missing&&rehearsal===null)actions.push({id:"event",label:touchLabels.event});
  }
  return actions;
 }
 if(warning||hold)return [{id:"reach",label:touchLabels.reach}];
 if(rehearsal)return [{id:"event",label:touchLabels.event}];
 return [];
}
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
  change();
 });
 return {holding:()=>pointer!==null,end};
}
