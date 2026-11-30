export function bindNetworkTouch(button,dispatch,onChange){
 let pointer=null;
 const end=()=>{
  if(pointer===null)return;
  pointer=null;dispatch(1);onChange();
 };
 button.addEventListener("pointerdown",e=>{
  if(pointer!==null||dispatch(0)!==1)return;
  e.preventDefault();e.stopPropagation();pointer=e.pointerId;
  button.setPointerCapture(pointer);onChange();
 });
 for(const type of ["pointerup","pointercancel","lostpointercapture"]){
  button.addEventListener(type,e=>{if(e.pointerId===pointer){e.stopPropagation();end();}});
 }
 button.addEventListener("click",e=>{e.stopPropagation();if(dispatch(2))onChange();});
 return {holding:()=>pointer!==null,end};
}
