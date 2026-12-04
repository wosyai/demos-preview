// Browser boundary: immutable asset/memory transfer and receipt binding only.
export async function bindSpacecraftArt(engine,wasm,bytes){
 let e,mesh,ranges=[],hullVertices,hullElements;
 const stores=[];
 const {instance}=await WebAssembly.instantiate(wasm,{ship_scene:engine,ship_io:{
  hull_index:i=>hullElements[i],
  hull_word:i=>hullVertices[i],
  storage(tag,p,n){stores[tag]=[p,n];},
  mesh(p,n,q,m){mesh={vertices:new Float32Array(e.memory.buffer,p,n),elements:new Uint16Array(e.memory.buffer,q,m)};},
  range(site,start,count,lx,ly,lz,hx,hy,hz){ranges[site-1]={start,count,bounds:[[lx,ly,lz],[hx,hy,hz]]};}
 }});
 e=instance.exports;e._start();e.expose();
 let offset=0;
 for(const [p,n] of stores.slice(0,4)){
  if(offset+n>bytes.byteLength)throw Error("Truncated spacecraft mesh asset");
  new Uint8Array(e.memory.buffer,p,n).set(new Uint8Array(bytes,offset,n));offset+=n;
 }
 if(offset!==bytes.byteLength)throw Error("Unexpected spacecraft mesh bytes");
 return {
  assemble(vertices,elements){
   for(const [i,view] of [vertices,elements].entries()){
    const [p,n]=stores[i+4];
    if(view.byteLength>n)throw Error("Spacecraft input exceeds transfer buffer");
    new Uint8Array(e.memory.buffer,p,view.byteLength).set(new Uint8Array(view.buffer,view.byteOffset,view.byteLength));
   }
   mesh=null;ranges=[];
   if(e.assemble(vertices.length,elements.length)!==1||!mesh)throw Error("Invalid Wosy spacecraft assembly receipt");
   return {...mesh,ranges};
  },
  captureHull(vertices,elements){
   hullVertices=vertices;hullElements=elements;
   try{if(!e.capture_hull(vertices.length,elements.length))throw Error("Invalid Wosy hull extent");}
   finally{hullVertices=hullElements=undefined;}
  },
  hullVisible({eye,basis,optics,roll}){
   return e.hull_visible(...eye,...basis,...optics,...roll)===1;
  },
  rackRedraw(exterior,changed,{eye,basis,optics,roll}){
   return e.rack_redraw(exterior,changed,...eye,...basis,...optics,...roll)===1;
  },
  visible(ranges,{eye,basis,optics,roll}){
   return ranges.filter(({bounds:[min,max]})=>e.visible(...eye,...basis,...optics,...roll,...min,...max)===1);
  }
 };
}
