// Handle resource promises only; Wosy owns retries and all permission to launch.
export function createRelayReadiness({policy,load,sync}) {
 let pending=null;
 function invoke(command,facts,launch){
  const decide=policy(),receipt=decide?.(command,Number(facts))??0;
  if(receipt&4){launch();return true;}
  if(receipt&1){
   pending=Promise.resolve().then(()=>load(Boolean(receipt&2))).then(draw=>{
    if(typeof draw!=="function")throw Error("Relay renderer unavailable");
    sync(decide(3,0),draw);return true;
   }).catch(()=>{sync(decide(4,0));return false;});
   sync(decide(0,0));
  }
  return command===2?false:pending;
 }
 return {
  request:(retry=false)=>invoke(1,retry),
  start:(eligible,launch)=>invoke(2,eligible,launch),
  retry:visible=>invoke(5,visible),
  prepare:()=>invoke(6,0),
  ready:()=>policy()?.(0,0)===2
 };
}
