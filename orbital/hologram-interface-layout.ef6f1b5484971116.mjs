// Canvas/CSS boundary: collect typed rectangles returned by Wosy.
export function createHologramLayout(getPolicy) {
 let rows=null;
 const view={rect(slot,x,y,w,h){rows[slot]=[x,y,w,h];}};
 const insets=s=>[Number(s.left),Number(s.right),Number(s.top),Number(s.bottom)];
 return {
  view,
  waypoint(layout,target){
   rows=[];
   getPolicy().waypoint_zone(layout.width,layout.height,target.edge,target.x,target.y,...layout.route,...layout.status);
   const [rect]=rows;
   rows=null;
   return rect;
  },
  menu(width,height,safe,count){
   rows=[];
   getPolicy().menu_zones(width,height,...insets(safe),count);
   const [menu,panel,...all]=rows;
   rows=null;
   return {menu,panel,rows:all};
  },
  visor(width,height,coarse,safe,leaveWindow,statusSlot){
   rows=[];
   const ok=getPolicy()?.visor_zones(width,height,coarse,...insets(safe),leaveWindow,statusSlot);
   const [route,status,meta]=rows;
   rows=null;
   if(!ok)return null;
   const [alertW,alertH,portrait,low]=meta;
   return {route,status,alertW,alertH,width,height,portrait:!!portrait,low:!!low};
  }
 };
}
