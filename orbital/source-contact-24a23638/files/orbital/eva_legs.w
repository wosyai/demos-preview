%%start
struct copy V {f64 x;f64 y;f64 z;}
V(f64,f64,f64) v=fn(x,y,z){{.x=x;.y=y;.z=z;}};
V(V,V) plus=fn(a,b){v(a.x+b.x,a.y+b.y,a.z+b.z)};
V(V,f64) times=fn(a,k){v(a.x*k,a.y*k,a.z*k)};
struct copy Leg {V hip;V knee;V toe;V heel;}
i32(f64,f64,bool,bool) posture=fn(thrust,turn,caught,impact){
    if(impact||caught){3}else{if(turn>0.12||turn< -0.12){2}else{if(thrust>0.05){1}else{0}}}
};
Leg(i32,i32,f64) leg=fn(mode,side,turn){
    f64 s=if(side==0){-1.0}else{1.0};
    f64 bias=if(mode==2){if(turn*s>0.0){0.11}else{-0.04}}else{0.0};
    V h=v(s*0.14,-0.67,-0.03);
    V k=if(mode==3){v(s*0.18,-0.99,0.28)}
        else{if(mode==1){v(s*0.15,-1.04,-0.16)}
        else{v(s*(0.16+bias),-1.08,0.04+bias)}};
    V t=if(mode==3){v(s*0.19,-1.31,0.15)}
        else{if(mode==1){v(s*0.15,-1.47,-0.37)}
        else{v(s*(0.17+bias),-1.47,-0.02+bias)}};
    {.hip=h;.knee=k;.toe=plus(t,v(0.0,0.0,0.17));.heel=plus(t,v(0.0,-0.03,-0.07));}
};
V(V,V,V,V,V) world=fn(p,at,right,up,forward){
    plus(at,plus(times(right,p.x),plus(times(up,p.y),times(forward,p.z))))
};
struct copy Sweep {V low;V high;}
f64(f64,f64) lo=fn(a,b){if(a<b){a}else{b}};
f64(f64,f64) hi=fn(a,b){if(a>b){a}else{b}};
Sweep(V,V,V,V) bounds=fn(a,b,c,d){
    {.low=v(lo(lo(a.x,b.x),lo(c.x,d.x))-0.12,lo(lo(a.y,b.y),lo(c.y,d.y))-0.12,lo(lo(a.z,b.z),lo(c.z,d.z))-0.12);
     .high=v(hi(hi(a.x,b.x),hi(c.x,d.x))+0.12,hi(hi(a.y,b.y),hi(c.y,d.y))+0.12,hi(hi(a.z,b.z),hi(c.z,d.z))+0.12);}
};
f64(i32) boot_limit=fn(i){
    f64[6] limits=[-0.40,-1.68,-0.36,0.44,-1.13,0.33];
    limits[core.int_extend<u64>(i)]
};
%%end
