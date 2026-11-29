%%start
struct copy V {f64 x;f64 y;f64 z;}
V(f64,f64,f64) v=fn(x,y,z){{.x=x;.y=y;.z=z;}};
V(V,V) add=fn(a,b){v(a.x+b.x,a.y+b.y,a.z+b.z)};
V(V,f64) scale=fn(a,s){v(a.x*s,a.y*s,a.z*s)};
V(V,V) sub=fn(a,b){add(a,scale(b,-1.0))};
f64(V,V) dot=fn(a,b){a.x*b.x+a.y*b.y+a.z*b.z};
V(V,V) cross=fn(a,b){v(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x)};
f64(f64,f64,i32) refine=fn(q,s,n){if(n>0){refine(q,(s+q/s)*0.5,n-1)}else{s}};
f64(f64) root=fn(q){if(q<=0.0){0.0}else{if(q<0.25){root(q*4.0)*0.5}else{if(q>4.0){root(q*0.25)*2.0}else{refine(q,1.0,8)}}}};
V(V) unit_v=fn(a){f64 d=root(dot(a,a));if(d>0.0){scale(a,1.0/d)}else{v(0.0,0.0,0.0)}};
struct copy B {V p;V u;V w;V x;V y;f64 im;f64 ii;}
B(B,f64) advance=fn(a,t){
    V x=unit_v(add(a.x,scale(cross(a.w,a.x),t)));
    V y0=add(a.y,scale(cross(a.w,a.y),t));
    V y=unit_v(sub(y0,scale(x,dot(x,y0))));
    {.p=add(a.p,scale(a.u,t));.u=a.u;.w=a.w;.x=x;.y=y;.im=a.im;.ii=a.ii;}
};
V(B,V) offset=fn(a,local){add(add(scale(a.x,local.x),scale(a.y,local.y)),scale(cross(a.x,a.y),local.z))};
V(B,V) point_speed=fn(a,r){add(a.u,cross(a.w,r))};
B(B,V,V) apply=fn(a,j,r){
    {.p=a.p;.u=add(a.u,scale(j,a.im));.w=add(a.w,scale(cross(r,j),a.ii));.x=a.x;.y=a.y;.im=a.im;.ii=a.ii;}
};
struct copy Collision {B a;B b;V point;f64 severity;f64 time;}
Collision(B,B,V,V,V,f64) solve=fn(a,b,n,ra,rb,t){
    V va=point_speed(a,ra);V vb=point_speed(b,rb);
    V an=cross(ra,n);V bn=cross(rb,n);
    f64 den=a.im+b.im+a.ii*dot(an,an)+b.ii*dot(bn,bn);
    f64 closing=dot(sub(va,vb),n);
    f64 j=if(closing>0.0&&den>0.0){1.2*closing/den}else{0.0};
    {.a=apply(a,scale(n,-j),ra);.b=apply(b,scale(n,j),rb);.point=add(a.p,ra);.severity=j;.time=t;}
};
f64(V,V,f64) sphere_toi=fn(p,u,r){
    f64 aa=dot(u,u);f64 bb=dot(p,u);f64 cc=dot(p,p)-r*r;
    f64 disc=bb*bb-aa*cc;
    if(bb>=0.0||aa==0.0||disc<0.0){1.0}else{if(cc<=0.0){0.0}else{cc/(-bb+root(disc))}}
};
Collision(B,B,f64,f64) tick=fn(a,b,r1,r2){
    f64 t=sphere_toi(sub(a.p,b.p),sub(a.u,b.u),r1+r2);
    if(t<=0.01){
        B aa=advance(a,t);B bb=advance(b,t);V n=unit_v(sub(bb.p,aa.p));
        Collision c=solve(aa,bb,n,scale(n,r1),scale(n,-r2),t);
        {.a=advance(c.a,0.01-t);.b=advance(c.b,0.01-t);.point=c.point;.severity=c.severity;.time=c.time;}
    }else{{.a=advance(a,0.01);.b=advance(b,0.01);.point=v(0.0,0.0,0.0);.severity=0.0;.time=1.0;}}
};
B(B,V) mount_sample=fn(a,local){
    V r=offset(a,local);
    {.p=add(a.p,r);.u=point_speed(a,r);.w=a.w;.x=a.x;.y=a.y;.im=a.im;.ii=a.ii;}
};
bool(B,B,bool,bool) install_ok=fn(part,mount,command,usable){
    V d=sub(part.p,mount.p);V u=sub(part.u,mount.u);V w=sub(part.w,mount.w);
    command&&usable&&dot(d,d)<=0.0225&&dot(u,u)<=0.09&&dot(w,w)<=0.04&&dot(part.x,mount.x)>=0.995&&dot(part.y,mount.y)>=0.995
};
struct copy Mount {bool seated;bool usable;bool fractured;B part;}
Mount(Mount,B,V,f64,f64,bool) release=fn(m,carrier,local,impulse,threshold,unlatch){
    bool fracture=m.seated&&impulse>threshold;
    bool loose=m.seated&&(fracture||unlatch);
    {.seated=m.seated&&!loose;.usable=m.usable&&!fracture;.fractured=fracture;
     .part=if(loose){mount_sample(carrier,local)}else{m.part};}
};
Mount(Mount,B,bool) try_install=fn(m,target,command){
    bool snap=!m.seated&&install_ok(m.part,target,command,m.usable);
    {.seated=m.seated||snap;.usable=m.usable;.fractured=false;.part=if(snap){target}else{m.part};}
};
%%end
