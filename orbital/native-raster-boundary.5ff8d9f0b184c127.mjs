// The compositor supplies device density. Bound only by hard WebGL framebuffer capabilities.
export function nativeDpr(width,height,dpr,maxWidth,maxHeight){
 return Math.min(dpr>0&&Number.isFinite(dpr)?dpr:1,maxWidth/Math.max(1,width),maxHeight/Math.max(1,height));
}
