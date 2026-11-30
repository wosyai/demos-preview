// Browser-side screen layout and exact hit rectangles. The Wosy engine owns
// the current panel and accepts its actions.
export function interfaceLayout(width,height,safe,count){
 const left=safe.left||0,right=safe.right||0,top=safe.top||0,bottom=safe.bottom||0;
 const margin=width<480?14:22;
 const w=Math.max(1,Math.min(445,width-left-right-margin*2));
 const menu=[width-right-margin-(width<480?99:125),top+12,width<480?99:125,37];
 const compact=height-top-bottom<440;
 const gap=compact?4:7;
 const bodyY=94;
 const maxRow=(height-top-bottom-bodyY-(count-1)*gap-24)/count;
 const row=Math.max(1,Math.min(compact?42:47,maxRow));
 const h=bodyY+count*(row+gap)+14-gap;
 const x=left+(width-left-right-w)/2;
 const y=top+Math.max(4,(height-top-bottom-h)/2);
 return {menu,panel:[x,y,w,h],rows:Array.from({length:count},(_,i)=>[x+17,y+bodyY+i*(row+gap),Math.max(1,w-34),row])};
}
