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
