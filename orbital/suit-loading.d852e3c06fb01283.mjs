export async function waitForSuit(bodyPromise,timeout){
 let timer;
 try {
  return await Promise.race([bodyPromise,new Promise((_,reject)=>{
   timer=setTimeout(()=>reject(Error("The EVA suit did not finish loading.")),timeout);
  })]);
 } finally {clearTimeout(timer);}
}
