// Ground truth is the same VIIRS acquisition at two scales. Only the visible
// fine luminance pages live on the GPU; the base photograph owns global color.
export function earthDetail(gl,program,invalidate,query,residency) {
 const raster=fine=>[0,1,2].map(lane=>residency.raster(fine,lane));
 const [S,slots,levels]=raster(1),unit=8;
 const [pagesLoc,mapLoc,pixelLoc]=['earthPages[0]','earthFine','earthTexelAngle'].map(k=>gl.getUniformLocation(program,k));
 let gpu=gl.createTexture(),large=false,seen=-1,pixelAngle=1;
 const bind=()=>{gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D_ARRAY,gpu);};
 const allocate=(w,d,n)=>{bind();gl.texStorage3D(gl.TEXTURE_2D_ARRAY,n,gl.R8,w,w,d);
   gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MIN_FILTER,n===1?gl.LINEAR:gl.LINEAR_MIPMAP_LINEAR);
   gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MAX_LEVEL,n-1);
   gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
   for(const dir of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D_ARRAY,dir,gl.CLAMP_TO_EDGE);
 };
 allocate(...raster(0));
 function load(layer,id,x,y) {
   const image=new Image();
   const finish=(status)=>{if(residency.finish(layer,id,status,performance.now()))invalidate();pump();};
   image.onload=async()=>{
     const mips=[];let status=0;
     try{
       if(!residency.current(layer,id))return;
       // Resize away from the GL path; never rebuild the other eight layers' mips.
       for(let m=1;m<levels;m++){const w=residency.side(m);
         mips.push(await createImageBitmap(image,{resizeWidth:w,resizeHeight:w,resizeQuality:"medium"}));}
       if(!residency.current(layer,id))return;
       if(!large){gl.deleteTexture(gpu);gpu=gl.createTexture();allocate(S,slots,levels);large=true;}
       bind();gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,layer,S,S,1,gl.RED,gl.UNSIGNED_BYTE,image);
       for(let m=1;m<levels;m++){const w=residency.side(m);gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,m,0,0,layer,w,w,1,gl.RED,gl.UNSIGNED_BYTE,mips[m-1]);}
       status=1;
     }catch{status=-1;}finally{for(const bmp of mips)bmp.close();finish(status);}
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
