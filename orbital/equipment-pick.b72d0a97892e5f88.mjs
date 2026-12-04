// Bind pick and highlight to the same authored station surfaces; bounds and
// actionability are supplied by the current Wosy mission state.
export const targetSurface=`
uniform vec3 equipmentLow;
uniform vec3 equipmentHigh;
uniform int equipmentId;
uniform int equipmentRailCue;
uniform float equipmentSurfaceEpsilon;
uniform vec3 equipmentSurfaceTags;
bool equipmentSurface(){
 if(equipmentId==0 || any(lessThan(world,equipmentLow)) || any(greaterThan(world,equipmentHigh)))return false;
 return any(lessThan(abs(vec3(material.y)-equipmentSurfaceTags),vec3(equipmentSurfaceEpsilon)));
}`;
export const pickFragment=`#version 300 es
precision highp float;
in vec3 world;
in vec2 material;
out vec4 pix;
${targetSurface}
void main(){pix=vec4(equipmentSurface()?1.:0.,0.,0.,1.);}`;
export function bindEquipment(gl,locations,row,visible,scenePolicy){
 const id=scenePolicy.equipmentId(visible,row?.[8]??0);
 gl.uniform1i(locations.equipmentId,id);
 gl.uniform1i(locations.equipmentRailCue,scenePolicy.equipmentSurface(id,4));
 if(id){
  const tag=scenePolicy.equipmentSurface;
  gl.uniform1f(locations.equipmentSurfaceEpsilon,tag(id,0));
  gl.uniform3f(locations.equipmentSurfaceTags,tag(id,1),tag(id,2),tag(id,3));
  gl.uniform3fv(locations.equipmentLow,row.subarray(9,12));
  gl.uniform3fv(locations.equipmentHigh,row.subarray(12,15));
 }
 return id;
}
export function equipmentPicker(gl,program,drawWorld,pick,scenePolicy){
 const fbo=gl.createFramebuffer(),color=gl.createRenderbuffer(),depth=gl.createRenderbuffer(),sample=new Uint8Array(4);
 gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
 gl.bindRenderbuffer(gl.RENDERBUFFER,color);
 gl.renderbufferStorage(gl.RENDERBUFFER,gl.RGBA8,1,1);
 gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,color);
 gl.bindRenderbuffer(gl.RENDERBUFFER,depth);
 gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,1,1);
 gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);
 if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error("Equipment selection buffer is unavailable");
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);
 return (x,y,camera,row)=>{
  const {w,h,eye,basis,optics,roll,depthClip,eva,drawOccluder}=camera;
  gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
  try{
   gl.viewport(-pick.equipment_pixel(x,w),-pick.equipment_pixel(y,h),w,h);
   gl.depthMask(true);gl.enable(gl.DEPTH_TEST);
   gl.clearBufferfv(gl.COLOR,0,[0,0,0,0]);gl.clearBufferfv(gl.DEPTH,0,[1]);
   gl.useProgram(program.p);
   gl.uniform3fv(program.eye,eye);gl.uniform4fv(program.basis,basis);
   gl.uniform2fv(program.optics,optics);gl.uniform2fv(program.roll,roll);gl.uniform2fv(program.depthClip,depthClip);
   gl.colorMask(false,false,false,false);
   bindEquipment(gl,program,row,false,scenePolicy);drawOccluder(program);
   gl.colorMask(true,true,true,true);gl.useProgram(program.p);
   const id=bindEquipment(gl,program,row,true,scenePolicy);
   drawWorld(program,eva);
   gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,sample);
   return pick.equipment_hit(sample[0],id);
  }finally{
   gl.colorMask(true,true,true,true);
   gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,w,h);
  }
 };
}
