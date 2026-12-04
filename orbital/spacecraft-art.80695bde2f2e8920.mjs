// Browser boundary: immutable asset/memory transfer and receipt binding only.
export async function bindSpacecraftArt(engine,wasm,bytes){
 let e,mesh,ranges=[],verticesView,elementsView;
 let assemblyViews,rangeSource,visibleRows;
 const {instance}=await WebAssembly.instantiate(wasm,{ship_scene:engine,ship_io:{
  range_bound:(i,lane)=>rangeSource[i].bounds[lane<3?0:1][lane%3],
  select_range:i=>visibleRows.push(rangeSource[i]),
  static_index:i=>elementsView[i],
  static_word:i=>verticesView[i],
  asset_section(offset,p,n){new Uint8Array(e.memory.buffer,p,n).set(new Uint8Array(bytes,offset,n));},
  assembly_section(tag,p,n){const source=assemblyViews[tag];new Uint8Array(e.memory.buffer,p,n).set(new Uint8Array(source.buffer,source.byteOffset,n));},
  mesh(p,n,q,m){mesh={vertices:new Float32Array(e.memory.buffer,p,n),elements:new Uint16Array(e.memory.buffer,q,m)};},
  range(site,start,count,lx,ly,lz,hx,hy,hz){ranges[site-1]={start,count,bounds:[[lx,ly,lz],[hx,hy,hz]]};}
 },wasi_snapshot_preview1:{proc_exit(code){throw Error("Spacecraft exited: "+code);}}});
 e=instance.exports;e._start();
 if(e.load_static_asset(bytes.byteLength)!==1)throw Error("Unexpected spacecraft mesh bytes");
 function capture(vertices,elements,receipt,label,...layout){
  verticesView=vertices;elementsView=elements;
  try{if(!receipt(...layout,vertices.length,elements.length))throw Error(`Invalid Wosy ${label} extent`);}
  finally{verticesView=elementsView=undefined;}
 }
 return {
  assemble(vertices,elements){
   assemblyViews=[vertices,elements];
   try{if(e.load_assembly(vertices.byteLength,elements.byteLength)!==1)throw Error("Spacecraft input exceeds transfer buffer");}
   finally{assemblyViews=undefined;}
   mesh=null;ranges=[];
   if(e.assemble(vertices.length,elements.length)!==1||!mesh)throw Error("Invalid Wosy spacecraft assembly receipt");
   return {...mesh,ranges};
  },
  captureHull:(vertices,elements)=>capture(vertices,elements,e.capture_hull,"hull"),
  captureRoom:(vertices,elements)=>capture(vertices,elements,e.capture_room,"room"),
  captureRoomSlice:(id,base,start,vertices,elements)=>capture(vertices,elements,e.capture_room_slice,"room slice",id,base,start),
  invalidateRoom:()=>e.invalidate_room(),
  roomVisible(station,{eye,basis,optics,roll}){
   return e.room_visible(station,...eye,...basis,...optics,...roll)===1;
  },
  hullVisible({eye,basis,optics,roll}){
   return e.hull_visible(...eye,...basis,...optics,...roll)===1;
  },
  rackRedraw(exterior,changed,{eye,basis,optics,roll}){
   return e.rack_redraw(exterior,changed,...eye,...basis,...optics,...roll)===1;
  },
  visible(ranges,{eye,basis,optics,roll}){
   rangeSource=ranges;visibleRows=[];
   try{e.collect_visible_ranges(ranges.length,...eye,...basis,...optics,...roll);return visibleRows;}
   finally{rangeSource=visibleRows=null;}
  }
 };
}
