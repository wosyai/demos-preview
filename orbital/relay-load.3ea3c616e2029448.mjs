// Loading is presentation state, never a pending gameplay command.
export function createRelayReadiness({load,sync}) {
 let state="idle",pending=null;
 function request(retry=false){
  if(state==="ready"||state==="loading"||(state==="failed"&&!retry))return pending;
  // Defer the loader so exact pending identity exists before external callbacks.
  state="loading";
  pending=Promise.resolve().then(()=>load(retry)).then(draw=>{
   if(typeof draw!=="function")throw Error("Relay renderer unavailable");
   state="ready";sync(state,draw);return true;
  }).catch(()=>{
   state="failed";sync(state);return false;
  });
  sync(state);return pending;
 }
 function start(eligible,launch){
  if(!eligible)return false;
  if(state==="ready"){launch();return true;}
  // A B press on a failed asset retries loading, never queues a hidden start.
  request(state==="failed");
  return false;
 }
 return {request,start,state:()=>state,ready:()=>state==="ready"};
}
