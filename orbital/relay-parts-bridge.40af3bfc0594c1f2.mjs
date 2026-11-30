export function readRelayPart(engine,slot){
 const q=lane=>engine.relay_part_descriptor(slot,lane);
 const phase=q(0);
 if(phase!==1&&phase!==2)return null; // Seated art is already in hull batch 220.
 const a=q(6);
 return {slot,phase,id:q(1),center:[q(2),q(3),q(4)],radius:q(5),x:[Math.cos(a),0,Math.sin(a)],y:[0,1,0],reach:q(7)===1};
}
export function relayPartInk(pose,camera,engine){
 if(pose.phase!==1)return null;
 const [x,y,z]=pose.center.map((v,i)=>v-camera.eye[i]),[a,b,c,d]=camera.basis,[r,s]=camera.roll,[ox,oy]=camera.optics;
 const qx=a*x+b*z,qz=-b*x+a*z,ey=c*y+d*qz,depth=d*y-c*qz;
 if(depth<.025)return null;
 const px=(r*qx+s*ey)*ox/depth,py=(-s*qx+r*ey)*oy/depth,distance=Math.hypot(x,y,z);
 if(Math.abs(px)>1||Math.abs(py)>1||engine.camera_clip(...camera.eye,...pose.center)<.97)return null;
 // Reach is authoritative. Focus of glyphs and their layout are presentation.
 return [11+pose.slot,px,py,distance,pose.reach||Math.hypot(px,py)<.30?2:1,40+pose.slot,0,0];
}
