const query=new URLSearchParams(location.search);
if(query.get("entry")==="wosy"&&query.get("suit")!=="procedural") await import("./host-wosy-experience.a716cd53652acc16.mjs");
else await import("./host-network-visor.77a732a884553a71.mjs");
