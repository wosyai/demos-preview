export function bindDebrisKeys(target,controls){
 const send=id=>{
  const poke=controls.engine()?.debris_control;
  if(!poke)return;
  poke(id);
  controls.onChange?.();
 };
 target.addEventListener('keydown',e=>{
  if(!controls.active()||e.repeat||e.altKey||e.metaKey||e.ctrlKey||e.target?.closest?.("button,input,dialog,textarea,[contenteditable]"))return;
  const code={KeyG:1,KeyB:4,KeyR:5}[e.code];
  if(code){e.preventDefault();if(code===4&&controls.startInterception){controls.startInterception();}else send(code);}
 });
 target.addEventListener('keyup',e=>{if(e.code==='KeyG')send(2);});
 target.addEventListener('blur',()=>send(2));
}
