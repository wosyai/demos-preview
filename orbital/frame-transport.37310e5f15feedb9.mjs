export function borrowRow(Type, memory) {
 let row, previousBuffer, previousOffset, previousCount;
 return (offset,count)=>{
  const buffer=memory().buffer;
  if(buffer!==previousBuffer||offset!==previousOffset||count!==previousCount){
   row=new Type(buffer,offset,count);previousBuffer=buffer;previousOffset=offset;previousCount=count;
  }
  return row;
 };
}
export function presentationPair(drawFallback) {
 function make() {
  const eye=new Float32Array(3),basis=new Float32Array(4),optics=new Float32Array(2),roll=new Float32Array(2);
  const pose=new Float64Array(38),suitPose=new Float64Array(38),depthClip=new Float64Array(2),equipment=new Float32Array(15);
  const earth=new Float64Array(4),camera={eye:new Float64Array(3),yaw:0,pitch:0};
  const rect={left:0,top:0,width:0,height:0};
  const options={camera,optics,roll};
  const s={eye,basis,optics,roll,pose,suitPose,depthClip,equipment,rect,options,earth,body:null,eva:false,
   drawOccluder:program=>s.body?s.body.draw(s.suitPose,s.options):drawFallback(program,s.eva,s.pose)};
  return s;
 }
 const slots=[make(),make()];let front=0;
 return { write(){return slots[front^1];},commit(){front^=1;return slots[front];} };
}
export function pickCoordinates(s,bounds,x,y,out) {
 const r=s.rect;
 if(!r.width||!r.height||r.left!==bounds.left||r.top!==bounds.top||r.width!==bounds.width||r.height!==bounds.height||
    x<r.left||x>=r.left+r.width||y<r.top||y>=r.top+r.height)return false;
 out[0]=2*(x-r.left)/r.width-1;out[1]=1-2*(y-r.top)/r.height;return true;
}
