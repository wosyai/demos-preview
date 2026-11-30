export function wheelPixels(delta,mode,height){
 return Number.isFinite(delta)?delta*(mode===1?16:mode===2?Math.max(1,height):1):0;
}
export const magnifiedOptics=(optics,scale)=>scale===1?optics:[optics[0]*scale,optics[1]*scale];
