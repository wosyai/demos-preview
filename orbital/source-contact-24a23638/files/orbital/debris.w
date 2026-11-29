%%start
s=namespace orbital "spatial.w";
struct copy Alert {bool active;f64 seconds;s.V direction;}
Alert(s.B,s.B,f64,f64,bool) warn=fn(object,relay,radius,horizon,online){
    s.V rel=s.sub(object.p,relay.p);s.V vel=s.sub(object.u,relay.u);
    f64 aa=s.dot(vel,vel);f64 bb=s.dot(rel,vel);f64 cc=s.dot(rel,rel)-radius*radius;
    f64 disc=bb*bb-aa*cc;
    f64 t=if(aa>0.0&&bb<0.0&&cc>0.0&&disc>=0.0){cc/(-bb+s.root(disc))}else{-1.0};
    bool hit=online&&t>=0.0&&t<=horizon;
    {.active=hit;.seconds=if(hit){t}else{0.0};.direction=if(hit){s.unit_v(rel)}else{s.v(0.0,0.0,0.0)};}
};
struct copy Hold {s.B suit;s.B object;f64 remaining;f64 fuel;}
Hold(s.B,s.B,s.V,bool,f64) grab=fn(suit,object,hand,out,fuel){
    s.V gap=s.sub(object.p,hand);
    s.V hand_v=s.point_speed(suit,s.sub(hand,suit.p));
    s.V rel=s.sub(object.u,hand_v);
    f64 denom=suit.im+object.im;
    bool ok=out&&suit.im>0.0&&object.im>0.0&&s.dot(s.sub(hand,suit.p),s.sub(hand,suit.p))<=0.81&&denom>0.0&&s.dot(gap,gap)<=0.0625&&s.dot(rel,rel)<=0.16;
    s.V j=if(ok){s.scale(rel,1.0/denom)}else{s.v(0.0,0.0,0.0)};
    {.suit=s.apply(suit,j,s.v(0.0,0.0,0.0));.object=s.apply(object,s.scale(j,-1.0),s.v(0.0,0.0,0.0));
     .remaining=if(ok){3.0}else{0.0};.fuel=fuel;}
};
struct copy Brace {s.B suit;s.B object;f64 remaining;f64 impulse;i32 action;}
f64(f64,f64) thrust_share=fn(suit_im,object_im){
    if(object_im>0.0&&suit_im>0.0){object_im/(suit_im+object_im)}else{1.0}
};
Brace(s.B,s.B,s.V,bool,f64) brace=fn(suit,object,hand,out,fuel){
    s.V gap=s.sub(object.p,hand);
    s.V rel=s.sub(object.u,s.point_speed(suit,s.sub(hand,suit.p)));
    f64 space=s.dot(gap,gap);
    f64 denom=suit.im+object.im;
    bool near=out&&suit.im>0.0&&object.im>0.0&&s.dot(s.sub(hand,suit.p),s.sub(hand,suit.p))<=0.81&&space<=0.0625;
    f64 speed=s.root(s.dot(rel,rel));
    f64 load=if(near){speed/denom}else{0.0};
    f64 support=if(fuel<0.0){0.0}else{if(fuel>2.0){2.0}else{fuel}};
    f64 limit=17.0+3.0*support;
    bool closing=s.dot(gap,rel)<=0.002;
    bool holds=near&&(closing||speed<=0.14)&&load<=limit;
    bool slips=near&&!holds&&closing&&load>limit;
    f64 impulse=if(holds){load}else{if(slips){limit*0.72}else{0.0}};
    s.V j=if(speed>0.0){s.scale(rel,impulse/speed)}else{s.v(0.0,0.0,0.0)};
    {.suit=s.apply(suit,j,s.v(0.0,0.0,0.0));.object=s.apply(object,s.scale(j,-1.0),s.v(0.0,0.0,0.0));
     .remaining=if(holds){3.0}else{0.0};.impulse=impulse;.action=if(holds){1}else{if(slips){2}else{0}};}
};
f64(f64,f64) limit_axis=fn(q,r){if(q< -r){-r}else{if(q>r){r}else{q}}};
s.V(i32) debris_half=fn(model){
 if(model==1){s.v(0.406944,0.870670,0.276280)}else{if(model==2){s.v(0.753517,0.521094,0.400841)}else{
 if(model==3){s.v(0.918651,0.089704,0.384752)}else{if(model==4){s.v(0.413978,0.810706,0.413978)}else{
 if(model==5){s.v(0.758610,0.679360,0.624259)}else{if(model==6){s.v(0.784773,0.448442,0.588579)}else{s.v(0.758825,0.876216,0.481919)}}}}}}
};
s.V(s.B,i32,f64,s.V) contact_surface=fn(object,model,radius,hand){
 s.V rel=s.sub(hand,object.p);
 s.V q=s.v(s.dot(rel,object.x),s.dot(rel,object.y),s.dot(rel,s.cross(object.x,object.y)));
 s.V half=s.scale(debris_half(model),radius);
 f64 a=limit_axis(q.x,half.x);f64 b=limit_axis(q.y,half.y);f64 c=limit_axis(q.z,half.z);
 f64 dx=half.x-q.x*(if(q.x<0.0){-1.0}else{1.0});
 f64 dy=half.y-q.y*(if(q.y<0.0){-1.0}else{1.0});
 f64 dz=half.z-q.z*(if(q.z<0.0){-1.0}else{1.0});
 if(dx>0.0&&dy>0.0&&dz>0.0){
  if(dx<=dy&&dx<=dz){a=if(q.x<0.0){-half.x}else{half.x};}
  else{if(dy<=dz){b=if(q.y<0.0){-half.y}else{half.y};}else{c=if(q.z<0.0){-half.z}else{half.z};}};
 };
 s.add(object.p,s.offset(object,s.v(a,b,c)))
};
Hold(Hold,s.V,bool) step=fn(h,request,held){
    f64 magnitude=s.root(s.dot(request,request));
    f64 bounded=if(magnitude<0.015){magnitude}else{0.015};
    f64 spend=if(bounded<h.fuel){bounded}else{h.fuel};
    f64 time=if(held&&h.remaining>0.01){h.remaining-0.01}else{0.0};
    f64 ratio=if(time>0.0){h.suit.im/(h.suit.im+h.object.im)}else{1.0};
    s.V dv=if(magnitude>0.0){s.scale(request,spend/magnitude*ratio)}else{s.v(0.0,0.0,0.0)};
    s.B suit=s.apply(h.suit,s.scale(dv,1.0/h.suit.im),s.v(0.0,0.0,0.0));
    s.B object=if(time>0.0){s.apply(h.object,s.scale(dv,1.0/h.object.im),s.v(0.0,0.0,0.0))}else{h.object};
    {.suit=s.advance(suit,0.01);.object=s.advance(object,0.01);.remaining=time;.fuel=h.fuel-spend;}
};
struct copy Relay {bool intact;i32 event;s.V position;}
Relay(Relay,s.Collision,f64) damage=fn(relay,contact,threshold){
    bool breaks=relay.intact&&contact.severity>threshold;
    {.intact=relay.intact&&!breaks;.event=if(breaks){220}else{0};
     .position=if(breaks){contact.point}else{relay.position};}
};
Relay(Relay,s.B,s.B,i32,bool) restore=fn(relay,part,socket,id,command){
    bool installed=!relay.intact&&id==220&&s.install_ok(part,socket,command,true);
    {.intact=relay.intact||installed;.event=0;.position=relay.position;}
};
%%end
