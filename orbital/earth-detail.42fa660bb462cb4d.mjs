// Ground truth is the same VIIRS acquisition at two scales. Only the visible
// fine luminance pages live on the GPU; the base photograph owns global color.
export function earthDetail(gl,program,invalidate,query,residency) {
 const raster=fine=>[0,1,2,3].map(lane=>residency.raster(fine,lane));
 const fineRaster=raster(1),[S,slots,levels]=fineRaster,unit=8;
 const resizeQuality=["pixelated","low","medium","high"][residency.raster(1,4)];
 const [pagesLoc,mapLoc,pixelLoc]=['earthPages[0]','earthFine','earthTexelAngle'].map(k=>gl.getUniformLocation(program,k));
 let gpu=gl.createTexture(),seen=-1,pixelAngle=1;
 const bind=(texture=gpu)=>{gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D_ARRAY,texture);};
 const allocate=(texture,w,d,n,mipmapped)=>{bind(texture);gl.texStorage3D(gl.TEXTURE_2D_ARRAY,n,gl.R8,w,w,d);
   gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MIN_FILTER,mipmapped?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);
   gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MAX_LEVEL,n-1);
   gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
   for(const dir of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D_ARRAY,dir,gl.CLAMP_TO_EDGE);
 };
 function readFault(stage){
   const errors=[];
   let lost=gl.isContextLost();
   while(!lost){
     const error=gl.getError();
     if(error===gl.NO_ERROR)break;
     errors.push(error);
     lost=error===gl.CONTEXT_LOST_WEBGL||gl.isContextLost();
   }
   lost=lost||gl.isContextLost();
   if(lost||errors.length)console.error("Earth WebGL",stage,{lost,errors});
   return lost?-3:errors.length?-1:0;
 }
 if(!gpu||readFault("before placeholder allocation"))throw Error("Earth texture initialization started with a WebGL error");
 allocate(gpu,...raster(0));
 if(readFault("placeholder allocation"))throw Error("Earth texture initialization failed");
 function upload(layer,transfer,image,mips){
   // Existing WebGL errors belong to the commands before this transaction.
   const prior=readFault("before tile upload");
   if(prior)return residency.uploadResult(0,prior===-3,0);
   let candidate=null,mayHaveOverwritten=false;
   try{
     if(transfer===2){
       candidate=gl.createTexture();
       if(!candidate)return residency.uploadResult(1,readFault("texture creation")===-3,0);
       allocate(candidate,...fineRaster);
       const allocationFault=readFault("atlas allocation");
       if(allocationFault)return allocationFault;
     }
     bind(candidate??gpu);
     const bindingFault=readFault("tile texture binding");
     if(bindingFault)return bindingFault;
     mayHaveOverwritten=candidate===null;
     gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,layer,S,S,1,gl.RED,gl.UNSIGNED_BYTE,image);
     for(let m=1;m<levels;m++){
       const w=residency.side(m);
       gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,m,0,0,layer,w,w,1,gl.RED,gl.UNSIGNED_BYTE,mips[m-1]);
     }
     const fault=readFault("tile mip upload");
     if(fault)return residency.uploadResult(1,fault===-3,mayHaveOverwritten);
     if(candidate){
       const priorTexture=gpu;
       gpu=candidate;candidate=null;
       residency.uploadCommitted(transfer);
       gl.deleteTexture(priorTexture);
     }
     return 1;
   }catch{
     const fault=readFault("WebGL exception");
     return residency.uploadResult(1,fault===-3,mayHaveOverwritten);
   }finally{
     if(candidate)gl.deleteTexture(candidate);
   }
 }
 function load(layer,id,x,y) {
   const image=new Image();
   const finish=(status)=>{
     const receipt=gl.isContextLost()?-3:status;
     if(residency.finish(layer,id,receipt,performance.now()))invalidate();
     pump();
   };
   image.onload=async()=>{
     const mips=[];let status=0;
     try{
       if(!residency.current(layer,id))return;
       // Resize away from the GL path; never rebuild the other eight layers' mips.
       for(let m=1;m<levels;m++){const w=residency.side(m);
         mips.push(await createImageBitmap(image,{resizeWidth:w,resizeHeight:w,resizeQuality}));}
       const transfer=residency.upload(layer,id);
       if(!transfer)return;
       status=upload(layer,transfer,image,mips);
     }catch{status=gl.isContextLost()?-3:-1;}finally{for(const bmp of mips)bmp.close();finish(status);}
   };
   image.onerror=()=>finish(-1);
   image.src=new URL('./earth-detail.e1cecea5205f9381/'+String(y).padStart(2,'0')+'-'+String(x).padStart(2,'0')+'.avif',import.meta.url).href;
 }
 function pump(){
   const now=performance.now();
   for(let request=residency.next(now);request;request=residency.next(now))load(...request);
 }
 function update(height){
   const {row,scanned}=query(performance.now(),height);
   pixelAngle=row[0];
   if(!scanned)return;
   residency.update(row.subarray(1,1+slots));
   pump();
 }
 return {update,bind(){bind();gl.uniform1i(mapLoc,unit);gl.uniform1f(pixelLoc,pixelAngle);const version=residency.version();if(seen!==version){gl.uniform1iv(pagesLoc,residency.pages);seen=version;}}};
}
