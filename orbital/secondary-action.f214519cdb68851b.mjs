const secondaryName=["","Push off","Drop object","Drop part","Let go","Drop cartridge","Drop module"];
export function createSecondaryAction({engine, available, refresh=()=>{}}) {
 const query=()=>available()?engine()?.secondary_action?.(0)??0:0;
 const execute=(expected=0)=>{
  const code=query();
  if(!secondaryName[code]||(expected&&expected!==code))return 0;
  const result=engine()?.secondary_action?.(code)??0;
  if(result)refresh();
  return result;
 };
 return {query, execute, label:()=>secondaryName[query()]??""};
}
