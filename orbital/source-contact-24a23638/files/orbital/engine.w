%%start
station = namespace orbital "station.w";
legs = namespace orbital "eva_legs.w";
rocks = namespace orbital "debris.w";
spacebody = namespace orbital "spatial.w";
compute = namespace orbital "constellation.w";
eva_contact = namespace orbital "eva-contact.w";
hud = namespace orbital "hud.w";
packing = namespace orbital "indexed-pack.w";
material_scene = namespace orbital "station-material.w";
projection = namespace orbital "presentation.w";
globe = namespace orbital "globe-tiles.w";
entry_view = namespace orbital "entry-presentation.w";
control = namespace orbital "controls.w";
render_policy = namespace orbital "render-budget.w";
sky_art = namespace orbital "sky-art.w";
avatar_kinematics = namespace orbital "avatar-kinematics.w";
unit(f64,f64,f64,f64,f64,f64,f64,f64,i32) avatar_grip=fn(ex,ey,ez,ax,ay,az,weight,stage,valid){avatar_kinematics.publish_grip(ex,ey,ez,ax,ay,az,weight,stage,valid);};
unit(f64,f64,f64,f64,f64,f64,f64,f64,f64,f64,f64,f64,i32) avatar_approach=fn(rx,ry,rz,cx,cy,cz,wx,wy,wz,progress,weight,radius,releasing){avatar_kinematics.publish_approach(rx,ry,rz,cx,cy,cz,wx,wy,wz,progress,weight,radius,releasing);};
unit(f64,f64,f64,f64) avatar_facing=fn(by,bp,hy,hp){avatar_kinematics.publish_facing(by,bp,hy,hp);};
unit(f64,f64,f64,f64,f64) avatar_mmu=fn(lx,ly,rx,ry,mmu_reach){avatar_kinematics.publish_mmu(lx,ly,rx,ry,mmu_reach);};
unit() avatar_mmu_grasps=fn{avatar_kinematics.publish_mmu_grasps();};
unit(f64,f64,f64,f64,f64,f64,f64,f64,f64,f64,f64) avatar_elbow=fn(sx,sy,sz,wx,wy,wz,upper,fore,px,py,pz){avatar_kinematics.publish_elbow(sx,sy,sz,wx,wy,wz,upper,fore,px,py,pz);};

unit(f64,f64,f64,f64,f64,f64,f64,f64,f64,f64) avatar_training_wrist=fn(rx,ry,rz,ax,ay,az,ux,uy,uz,training_weight){
    avatar_kinematics.publish_training_wrist(rx,ry,rz,ax,ay,az,ux,uy,uz,training_weight);
};
unit(f64,f64,i32,i32,i32,i32) avatar_grasp_style=fn(grip_weight,span_error,registered_fit,left_side,phase,rail){
    avatar_kinematics.publish_grasp_style(grip_weight,span_error,registered_fit,left_side,phase,rail);
};

host = extern wasm "orbital" {
    unsafe unit(*?u8,i32) hands;
    unsafe unit(*?u8,i32) frame;
    unsafe unit(*?u8,i32) visual;
    unsafe unit(*?u8,i32) hud_view;
};
f32[8] vertex = [0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0];
f32[8][16] page0 = [vertex, vertex, vertex, vertex, vertex, vertex, vertex, vertex, vertex, vertex, vertex, vertex, vertex, vertex, vertex, vertex];
f32[8][16][16] page1 = [page0, page0, page0, page0, page0, page0, page0, page0, page0, page0, page0, page0, page0, page0, page0, page0];
f32[8][16][16][16] page2 = [page1, page1, page1, page1, page1, page1, page1, page1, page1, page1, page1, page1, page1, page1, page1, page1];
f32[8][16][16][16][5] mesh = [page2,page2,page2,page2,page2];
f32[38] state = [0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0];
f32[38] prior_state=state;
bool present_history=false;
f64[64] presentation=[0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0];
bool third_person=false;
f64 chase_blend=0.0;
bool presentation_paused=false;
i32(i32) camera_mode=fn(command){
    if(command==1 && deck==1){third_person=!third_person;};
    if(third_person){1}else{0}
};
i32 count = 0;
i32[5] motion_first=[0,0,0,0,0];
i32[5] motion_size=[0,0,0,0,0];
i32 room_partial=0;
i32[5] motion_base=[0,0,0,0,0];
i32[5] motion_unique=[0,0,0,0,0];
i32(i32) scenery_motion=fn(field){
    if(field==10){room_partial}else{if(field>=11&&field<=15){motion_base[core.int_extend<u64>(field-11)]}else{
        u64 i=core.int_extend<u64>(field/2);
        if(field%2==0){motion_first[i]*8}else{motion_size[i]*8}
    }}
};
unit(i32,i32) index_range=fn(begin,finish){
    if(begin<finish&&packing.ok()){
        u64 p=core.int_extend<u64>(begin/4096);u64 a=core.int_extend<u64>((begin/256)%16);
        u64 j=core.int_extend<u64>((begin/16)%16);u64 k=core.int_extend<u64>(begin%16);
        index_vertex(begin,p,a,j,k);
        index_range(begin+1,finish);
    };
};
unit(i32,u64,u64,u64,u64) index_vertex=fn(i,p,a,j,k){
    packing.put(i,mesh[p][a][j][k][0],mesh[p][a][j][k][1],mesh[p][a][j][k][2],mesh[p][a][j][k][3],
        mesh[p][a][j][k][4],mesh[p][a][j][k][5],mesh[p][a][j][k][6],mesh[p][a][j][k][7]);
};
unit(i32,i32) static_partition=fn(id,from){
    if(id==5){index_range(from,count);}else{
        u64 i=core.int_extend<u64>(id);
        if(motion_size[i]>0){index_range(from,motion_first[i]);static_partition(id+1,motion_first[i]+motion_size[i]);}
        else{static_partition(id+1,from);};
    };
};
unit(i32) moving_partition=fn(id){
    u64 i=core.int_extend<u64>(id);
    i32 src=motion_first[i];i32 target=motion_base[i];i32 reserve=motion_size[i];
    packing.partition(target,target+reserve);
    index_range(src,src+reserve);
    motion_unique[i]=packing.end()-target;
};
i32(i32,i32) pack_moving=fn(id,base){
    if(id==5){base}else{
        u64 i=core.int_extend<u64>(id);
        if(motion_size[i]>0){
            motion_base[i]=base;moving_partition(id);
            packing.pad(packing.end(),base+motion_size[i]);
            pack_moving(id+1,base+motion_size[i])
        }else{motion_base[i]=0;motion_unique[i]=0;pack_moving(id+1,base)}
    }
};
bool(i32,i32) ordered_room_spans=fn(id,last){
    if(id==5){true}else{
        u64 i=core.int_extend<u64>(id);
        i32 begin=motion_first[i];i32 size=motion_size[i];
        if(size==0){begin==0&&ordered_room_spans(id+1,last)}else{
            size>0&&begin>=last&&begin%3==0&&size%3==0&&begin+size<=count&&ordered_room_spans(id+1,begin+size)
        }
    }
};
unit(i32) indexed_full=fn(kind){
    packing.start();
    if(count<0||count%3!=0||count/3>=6680||(kind==1&&!ordered_room_spans(0,0))){packing.reject();};
    packing.partition(0,20480);
    if(kind==0||kind==7){index_range(0,count);packing.transmit(kind,0,packing.end(),0,count);}
    else{
        static_partition(0,0);
        i32 total=pack_moving(0,packing.end());
        packing.transmit(1,0,total,0,count);
    };
};
unit(i32,i32) pack_prepared=fn(mask,id){
    if(id<5&&mask>0){
        if(mask%2!=0){moving_partition(id);};
        pack_prepared(mask/2,id+1);
    };
};
f32 r = 0.0;
f32 g = 0.0;
f32 b = 0.0;
f32 lit = 0.0;
unit(f32,f32,f32,f32) paint = fn(red,green,blue,glow) { r=red; g=green; b=blue; lit=glow; };
bool robot_turn=false;
f32 robot_px=0.0; f32 robot_py=0.0;
f32 robot_c=1.0; f32 robot_s=0.0;
f32(f32,f32) robot_x=fn(x,y){robot_px+robot_c*(x-robot_px)-robot_s*(y-robot_py)};
f32(f32,f32) robot_y=fn(x,y){robot_py+robot_s*(x-robot_px)+robot_c*(y-robot_py)};
unit(f32,f32,f32,f32) pt = fn(x,y,z,shade) {
    f32 mx=x;f32 my=y;
    if(robot_turn){
        mx=robot_x(x,y);
        my=robot_y(x,y);
    };
    if (count<20480) {
        u64 hi=core.int_extend<u64>(count/4096); u64 a=core.int_extend<u64>((count/256)%16); u64 j=core.int_extend<u64>((count/16)%16); u64 k=core.int_extend<u64>(count%16);
        mesh[hi][a][j][k][0]=mx;mesh[hi][a][j][k][1]=my;mesh[hi][a][j][k][2]=z;mesh[hi][a][j][k][3]=r;mesh[hi][a][j][k][4]=g;mesh[hi][a][j][k][5]=b;mesh[hi][a][j][k][6]=shade;mesh[hi][a][j][k][7]=lit;
        count=count+1;
    };
};
unit(f32,f32,f32,f32,f32,f32,f32,f32,f32,f32,f32,f32,f32) quad = fn(a,b1,c,d,e,f,h,i,j,k,l,m,s) {
    pt(a,b1,c,s);pt(d,e,f,s);pt(h,i,j,s);
    pt(a,b1,c,s);pt(h,i,j,s);pt(k,l,m,s);
};
unit(f32,f32,f32,f32,f32,f32) box = fn(x,y,z,w,h,l) {
    f32 a=x+w;f32 b1=y+h;f32 c=z+l;
    quad(x,y,z,a,y,z,a,b1,z,x,b1,z,0.78);
    quad(x,y,c,x,b1,c,a,b1,c,a,y,c,0.87);
    quad(x,y,z,x,b1,z,x,b1,c,x,y,c,0.61);
    quad(a,y,z,a,y,c,a,b1,c,a,b1,z,0.69);
    quad(x,b1,z,a,b1,z,a,b1,c,x,b1,c,1.0);
    quad(x,y,z,x,y,c,a,y,c,a,y,z,0.57);
};
unit(i32) rib = fn(n) {
    if (n<6) {
        f32 z=core.sint_to_float<f32>(n)*1.78-9.4;
        paint(0.28,0.38,0.42,0.0);
        box(-2.28,-1.76,z,0.21,3.52,0.22);
        box(2.07,-1.76,z,0.21,3.52,0.22);
        box(-2.06,1.51,z,4.12,0.2,0.22);
        box(-2.06,-1.71,z,4.12,0.2,0.22);
        paint(0.48,0.91,0.93,0.9);
        box(-1.09,1.5,z+0.03,2.18,0.035,0.10);
        paint(0.93,0.38,0.11,0.3);
        box(-2.03,-0.85,z+0.06,0.04,0.44,0.1);
        box(1.99,-0.85,z+0.06,0.04,0.44,0.1);
        rib(n+1);
    };
};
unit(i32) rack = fn(n) {
    if(n<6){
        f32 j=core.sint_to_float<f32>(n);
        f32 z=-8.3+j*0.69;
        paint(0.17,0.24,0.27,0.0);
        box(-2.06,-1.17,z,0.30,2.13,0.60);
        paint(0.34,0.45,0.48,0.0);
        box(-1.76,0.02,z+0.04,0.038,0.71,0.51);
        paint(0.30,0.89,0.82,0.68);
        box(-1.71,0.49,z+0.11,0.014,0.10,0.28);
        paint(0.96,0.62,0.31,0.60);
        box(-1.71,0.31,z+0.12,0.015,0.035,0.13);
        rack(n+1);
    };
};
unit() draw = fn {
    motion_first=[0,0,0,0,0];motion_size=[0,0,0,0,0];count=0;
    paint(0.26,0.34,0.38,0.0);
    box(-2.26,-1.78,-10.1,4.52,0.1,12.4);
    box(-2.26,1.72,-10.1,4.52,0.12,12.4);
    box(-2.28,-1.78,-10.1,0.11,3.50,12.4);
    paint(0.19,0.27,0.35,0.0);
    box(2.16,-1.78,-10.1,0.12,0.83,12.4);
    box(2.16,1.12,-10.1,0.12,0.62,12.4);
    box(-2.28,-1.75,-10.25,4.56,3.55,0.18);
    paint(0.095,0.14,0.18,0.0);
    box(-0.89,-1.24,-10.04,1.78,2.58,0.15);
    paint(0.36,0.51,0.58,0.0);
    box(-0.68,-0.97,-9.88,1.36,2.08,0.05);
    paint(0.07,0.12,0.15,0.0);
    box(-0.26,0.31,-9.82,0.52,0.51,0.02);
    paint(0.98,0.60,0.22,0.72);
    box(-0.055,-0.16,-9.8,0.11,0.47,0.018);
    paint(0.15,0.22,0.23,0.0);
    box(-0.44,-1.655,-10.07,0.88,0.025,12.17);
    paint(0.30,0.59,0.66,0.37);
    box(-0.53,-1.623,-9.9,0.031,0.012,11.9);
    box(0.48,-1.623,-9.9,0.031,0.012,11.9);
    rib(0);rack(0);
    paint(0.30,0.46,0.52,0.0);
    box(-1.60,1.46,-9.75,0.073,0.08,10.45);
    box(-1.45,1.46,-9.75,0.047,0.08,10.45);
    paint(0.76,0.47,0.24,0.08);
    box(-1.53,1.42,-9.7,0.05,0.027,10.31);
    paint(0.23,0.34,0.38,0.0);
    box(-0.75,-1.17,-9.76,0.10,2.52,0.06);
    box(0.65,-1.17,-9.76,0.10,2.52,0.06);
    paint(0.16,0.25,0.26,0.0);
    box(-0.32,-1.609,-3.88,0.64,0.028,1.18);
    paint(0.62,0.61,0.44,0.20);
    box(-0.24,-1.58,-3.73,0.11,0.008,0.72);
    box(0.13,-1.58,-3.73,0.11,0.008,0.72);
    paint(0.29,0.40,0.44,0.0);
    box(1.15,-0.96,-3.85,0.89,0.13,1.44);
    box(1.68,-0.84,-3.60,0.32,0.63,0.64);
    paint(0.035,0.29,0.29,0.45);
    box(1.64,-0.69,-3.53,0.045,0.37,0.49);
    paint(0.52,0.98,0.92,0.88);
    box(1.60,-0.47,-3.48,0.042,0.025,0.29);
    box(1.60,-0.55,-3.39,0.042,0.025,0.27);
    box(1.60,-0.62,-3.48,0.042,0.025,0.20);
    paint(0.91,0.37,0.10,0.0);
    box(0.69,-0.32,-3.0,0.125,0.115,1.30);
    box(0.69,-0.32,-3.0,0.47,0.115,0.11);
    box(0.69,-0.32,-1.81,0.47,0.115,0.11);
    paint(1.0,0.70,0.25,0.34);
    box(0.68,-0.21,-2.99,0.11,0.025,1.28);
    indexed_full(1);
};

f32(f32) wave = fn(a) {
    f32 u=if(a>3.14159265){a-6.28318531}else{if(a< -3.14159265){a+6.28318531}else{a}};
    f32 q=if(u>1.57079633){3.14159265-u}else{if(u< -1.57079633){-3.14159265-u}else{u}};
    q*(1.0-q*q*(0.16666667-q*q*(0.00833333-q*q*0.000198413)))
};
f32(f32) cw = fn(a){wave(a+1.57079633)};
unit(f32,f32,f32,f32,f32,f32,f32,f32,i32,i32,i32) sweep = fn(px,py,pz,ax,ay,az,r0,r1,ring_axis,n,t){
    if(n<t){
        f32 s=6.28318531*core.sint_to_float<f32>(n)/core.sint_to_float<f32>(t);
        f32 v=6.28318531*core.sint_to_float<f32>(n+1)/core.sint_to_float<f32>(t);
        if(s>4.6){s=s-6.28318531;};if(v>4.6){v=v-6.28318531;};
        f32 sy=wave(s);f32 cy=cw(s);f32 vy0=wave(v);f32 cv=cw(v);
        f32 shade=0.79+0.17*wave(s+0.36);
        if(ring_axis==0) {
            if(r1==0.0){pt(px,py+sy*r0,pz+cy*r0,shade);pt(px,py+vy0*r0,pz+cv*r0,shade);pt(ax,ay,az,shade);}else{quad(px,py+sy*r0,pz+cy*r0,px,py+vy0*r0,pz+cv*r0,ax,ay+vy0*r1,az+cv*r1,ax,ay+sy*r1,az+cy*r1,shade);};
        } else {if(ring_axis==1){
            if(r1==0.0){pt(px+cy*r0,py+sy*r0,pz,shade);pt(px+cv*r0,py+vy0*r0,pz,shade);pt(ax,ay,az,shade);}else{quad(px+cy*r0,py+sy*r0,pz,px+cv*r0,py+vy0*r0,pz,ax+cv*r1,ay+vy0*r1,az,ax+cy*r1,ay+sy*r1,az,shade);};
        }else{
            if(r1==0.0){pt(px+cy*r0,py,pz+sy*r0,shade);pt(px+cv*r0,py,pz+vy0*r0,shade);pt(ax,ay,az,shade);}else{quad(px+cy*r0,py,pz+sy*r0,px+cv*r0,py,pz+vy0*r0,ax+cv*r1,ay,az+vy0*r1,ax+cy*r1,ay,az+sy*r1,shade);};
        };
        };
        sweep(px,py,pz,ax,ay,az,r0,r1,ring_axis,n+1,t);
    };
};
f32(f32) abs_cell = fn(a){if(a<0.0){-a}else{a}};
f32(f32) neg_sign = fn(a){if(a<0.0){-1.0}else{1.0}};
f32(f32,f32,f32) packed_normal = fn(x,y,z){
    f32 sum=abs_cell(x)+abs_cell(y)+abs_cell(z);
    f32 u=x/sum;f32 v=y/sum;
    if(z<0.0){
        f32 old=u;u=(1.0-abs_cell(v))*neg_sign(u);v=(1.0-abs_cell(old))*neg_sign(v);
    };
    i32 xi=core.float_to_sint_trunc<i32>(u*127.0+127.5);
    i32 yi=core.float_to_sint_trunc<i32>(v*127.0+127.5);
    -core.sint_to_float<f32>(1+xi*255+yi)
};
unit(f32,f32,f32,f32,f32,f32,f32,i32) shell_point = fn(cx,cy,cz,radius,sn,cs,axial,ring_axis){
    if(ring_axis==0){pt(cx,cy+sn*radius,cz+cs*radius,packed_normal(axial,sn,cs));}
    else{pt(cx+cs*radius,cy+sn*radius,cz,packed_normal(cs,sn,axial));};
};
unit(f32,f32,f32,f32,f32,f32,f32,f32,i32,i32,i32) round_shell = fn(px,py,pz,ax,ay,az,r0,r1,ring_axis,n,t){
    if(n<t){
        f32 a=6.28318531*core.sint_to_float<f32>(n)/core.sint_to_float<f32>(t);
        f32 ang_b=6.28318531*core.sint_to_float<f32>(n+1)/core.sint_to_float<f32>(t);
        if(a>4.6){a=a-6.28318531;};if(ang_b>4.6){ang_b=ang_b-6.28318531;};
        f32 sa=wave(a);f32 ca=cw(a);f32 sb=wave(ang_b);f32 cb=cw(ang_b);
        f32 run=if(ring_axis==0){ax-px}else{az-pz};
        f32 tilt=(r0-r1)/run;
        shell_point(px,py,pz,r0,sa,ca,tilt,ring_axis);shell_point(px,py,pz,r0,sb,cb,tilt,ring_axis);
        shell_point(ax,ay,az,r1,sb,cb,tilt,ring_axis);shell_point(px,py,pz,r0,sa,ca,tilt,ring_axis);
        shell_point(ax,ay,az,r1,sb,cb,tilt,ring_axis);shell_point(ax,ay,az,r1,sa,ca,tilt,ring_axis);
        round_shell(px,py,pz,ax,ay,az,r0,r1,ring_axis,n+1,t);
    };
};
unit(f32,f32,f32,f32,f32,f32,i32) lower_rail_tube = fn(px,py,pz,ax,ay,az,k){
    if(k<9){
        f32 a=6.28318531*core.sint_to_float<f32>(k)/9.0;
        f32 ring_b=6.28318531*core.sint_to_float<f32>(k+1)/9.0;
        if(a>4.6){a=a-6.28318531;};if(ring_b>4.6){ring_b=ring_b-6.28318531;};
        f32 sa=wave(a);f32 ca=cw(a);f32 sb=wave(ring_b);f32 cb=cw(ring_b);
        f32 u= -((ay-py)*sa+(az-pz)*ca)/(ax-px);
        f32 v= -((ay-py)*sb+(az-pz)*cb)/(ax-px);
        shell_point(px,py,pz,0.046,sa,ca,u,0);shell_point(px,py,pz,0.046,sb,cb,v,0);
        shell_point(ax,ay,az,0.046,sb,cb,v,0);shell_point(px,py,pz,0.046,sa,ca,u,0);
        shell_point(ax,ay,az,0.046,sb,cb,v,0);shell_point(ax,ay,az,0.046,sa,ca,u,0);
        lower_rail_tube(px,py,pz,ax,ay,az,k+1);
    };
};
unit(f32,f32,f32,f32,i32,i32) flat_pin_end = fn(x,y,z,radius,n,k){
    if(k<n-1){
        f32 a=6.28318531*core.sint_to_float<f32>(k)/core.sint_to_float<f32>(n);
        f32 ring_b=6.28318531*core.sint_to_float<f32>(k+1)/core.sint_to_float<f32>(n);
        if(a>4.6){a=a-6.28318531;};if(ring_b>4.6){ring_b=ring_b-6.28318531;};
        pt(x+cw(0.0)*radius,y,z,0.85);
        pt(x+cw(a)*radius,y+wave(a)*radius,z,0.85);
        pt(x+cw(ring_b)*radius,y+wave(ring_b)*radius,z,0.85);
        flat_pin_end(x,y,z,radius,n,k+1);
    };
};
unit(f32,f32,f32,bool) quilt_panel = fn(y,z,billow,formed){
    f32 skin=-1.500; f32 loft=skin+billow;
    f32 h=y+0.81; f32 far=z+2.42;
    f32 lip0=z+0.09;f32 lip1=far-0.11;
    f32 low=y+0.074; f32 high=h-0.083;
    f32 line=y+0.31;
    f32 lo_a=loft-0.014; f32 lo_b=loft+0.005;
    f32 hi_a=loft+0.006; f32 hi_b=loft-0.016;
    f32 ridge=loft-0.024; f32 ridge_b=loft-0.011;
    f32 red=r;f32 green=g;f32 blue=b;f32 finish=lit;
    if(formed){paint(red*0.66,green*0.72,blue*0.77,finish);};
    quad(skin,y,z,skin,y,far,lo_b,low,lip1,lo_a,low,lip0,0.86);
    if(!formed){
    quad(skin,y,z,lo_a,low,lip0,hi_a,high,lip0,skin,h,z,0.78);
    quad(skin,y,far,skin,h,far,hi_b,high,lip1,lo_b,low,lip1,0.81);
    };
    quad(skin,h,z,hi_a,high,lip0,hi_b,high,lip1,skin,h,far,0.86);
    if(formed){
      f32 foot=line-0.090;f32 cap=line+0.020;
      f32 ridge0=loft-0.043;f32 ridge1=loft-0.031;
      f32 crown0=loft+0.019;f32 crown1=loft+0.021;
      paint(red*0.66,green*0.72,blue*0.77,finish);
      quad(skin,y,z,lo_a,low,lip0,ridge0,foot,lip0,skin,foot,z,0.78);
      quad(skin,foot,z,ridge0,foot,lip0,crown0,line,lip0,skin,line,z,0.78);
      quad(skin,line,z,crown0,line,lip0,crown0,cap,lip0,skin,cap,z,0.78);
      quad(skin,cap,z,crown0,cap,lip0,hi_a,high,lip0,skin,h,z,0.78);
      quad(skin,y,far,skin,foot+0.10,far,ridge1,foot+0.10,lip1,lo_b,low,lip1,0.81);
      quad(skin,foot+0.10,far,skin,line+0.10,far,crown1,line+0.10,lip1,ridge1,foot+0.10,lip1,0.81);
      quad(skin,line+0.10,far,skin,cap+0.10,far,crown1,cap+0.10,lip1,crown1,line+0.10,lip1,0.81);
      quad(skin,cap+0.10,far,skin,h,far,hi_b,high,lip1,crown1,cap+0.10,lip1,0.81);
      paint(red*0.79,green*0.86,blue*0.93,finish);
      quad(lo_a,low,lip0,lo_b,low,lip1,ridge1,foot+0.10,lip1,ridge0,foot,lip0,0.82);
      paint(red*0.48,green*0.51,blue*0.53,finish);
      quad(ridge0,foot,lip0,ridge1,foot+0.10,lip1,crown1,line+0.10,lip1,crown0,line,lip0,0.74);
      paint(red*0.97,green*0.93,blue*0.85,finish);
      quad(crown0,line,lip0,crown1,line+0.10,lip1,crown1,cap+0.10,lip1,crown0,cap,lip0,0.95);
      paint(red*0.91,green*0.89,blue*0.84,finish);
      quad(crown0,cap,lip0,crown1,cap+0.10,lip1,hi_b,high,lip1,hi_a,high,lip0,0.93);
    }else{
      quad(lo_a,low,lip0,lo_b,low,lip1,ridge_b,line+0.10,lip1,ridge,line,lip0,0.86);
      quad(ridge,line,lip0,ridge_b,line+0.10,lip1,hi_b,high,lip1,hi_a,high,lip0,0.93);
    };
    paint(red,green,blue,finish);
};
unit(i32) blanket = fn(n) {
    if(n<10) {
        f32 yy=core.sint_to_float<f32>(n%3)*0.86-1.62;
        f32 zz=-11.6+core.sint_to_float<f32>(n/3)*2.48;
        f32 tint=0.77+0.027*core.sint_to_float<f32>(n%4);
        paint(tint,tint*0.97,tint*0.90,if(n==7){material_scene.blanket_lower()}else{if(n==8){material_scene.blanket_upper()}else{0.18}});
        quilt_panel(yy,zz,0.031+core.sint_to_float<f32>(n%3)*0.014,n==7||n==8);
        paint(0.37,0.38,0.39,0.15);
        quad(-1.475,yy,zz,-1.475,yy+0.81,zz,-1.475,yy+0.81,zz+0.027,-1.475,yy,zz+0.027,0.69);
        quad(-1.475,yy+0.76,zz+0.04,-1.475,yy+0.794,zz+0.04,-1.475,yy+0.794,zz+2.38,-1.475,yy+0.76,zz+2.38,0.69);
        paint(0.44,0.39,0.30,0.11);
        quad(-1.442,yy+0.27,zz+0.32,-1.442,yy+0.362,zz+0.32,-1.442,yy+0.362,zz+0.93,-1.442,yy+0.27,zz+0.93,0.69);
        blanket(n+1);
    };
};
unit(f32,f32,f32,f32,f32,i32) solar = fn(px,py,pz,w,h,n){
    if(n<4) {
        f32 x0=px+core.sint_to_float<f32>(n)*w*0.22;
        paint(0.49,0.39,0.21,0.08);box(x0-0.04,py-0.035,pz-0.055,w*0.207,h+0.07,0.08);
        paint(0.035,0.105,0.26,0.46);quad(x0,py,pz+0.04,x0+w*0.188,py,pz+0.04,x0+w*0.188,py+h,pz+0.04,x0,py+h,pz+0.04,0.88);
        solar(px,py,pz,w,h,n+1);
    };
};
unit(i32) truss = fn(n){
    if(n<2){
        f32 base=-7.7+core.sint_to_float<f32>(n)*1.24;
        paint(0.60,0.57,0.50,0.09);
        box(base,1.69,-9.8,0.10,1.0,0.12);
        quad(base,1.77,-9.72,base+0.07,1.71,-9.72,base+1.25,2.64,-9.72,base+1.18,2.70,-9.72,0.71);
        paint(0.91,0.51,0.13,0.30);
        box(base+0.11,2.68,-9.54,1.20,0.042,0.042);
        truss(n+1);
    };
};
unit(i32) station_fasteners = fn(k) {
    if(k<3){
        f32 index=core.sint_to_float<f32>(k);
        f32 zz=-10.82+index*1.19;
        paint(0.25,0.28,0.26,0.105);
        sweep(-1.492,-1.14,zz,-1.462,-1.14,zz,0.044,0.039,0,0,6);
        sweep(-1.492,0.74,zz,-1.462,0.74,zz,0.044,0.039,0,0,6);
        paint(0.45,0.42,0.32,0.095);
        quad(-1.435,0.70,zz+0.13,-1.435,0.86,zz+0.13,-1.435,0.86,zz+0.24,-1.435,0.70,zz+0.24,0.69);
        station_fasteners(k+1);
    };
};
i32 station_leg=0;
i32 route_leg=0;
bool cargo_locked=false;
i32 alignment_stage=0;
f32 seat_clock=0.0;
i32 seat_pose=0;
f32 transfer_clock=0.0;
i32 transfer_pose=0;
i32 lock_kind=0;
i32 lock_pose=0;
f32 lock_clock=0.0;
f32() lock_blend = fn {
    f32 t=core.sint_to_float<f32>(lock_pose)/4.0;
    t*t*(3.0-2.0*t)
};
f32() cargo_lock_y = fn {if(cargo_locked){-0.45}else{if(lock_kind==1){-0.57+0.12*lock_blend()}else{-0.57}}};
f32 hatch_dock_depth=-2.16;
f32 hatch_dock_heading=-0.76;
f32 hatch_dock_elevation=-0.15;
f32() hatch_lock_y = fn {if(alignment_stage==7){-0.03}else{if(lock_kind==2){-0.14+0.11*lock_blend()}else{-0.14}}};
f32(i32) transfer_ease = fn(index){
    f32 t=limit(core.sint_to_float<f32>(index)/3.0,0.0,1.0);
    t*t*(3.0-2.0*t)
};
f32[7] elbow_dx=[0.0,0.005204942,0.014663307,0.017319421,0.005443067,-0.016463812,-0.028937600];
f32[7] elbow_dy=[0.0,-0.003655004,-0.009332873,-0.009841309,-0.004177934,0.002321792,0.004856000];
f32[7] elbow_dz=[0.0,-0.000982262,-0.002095023,-0.001543880,-0.001316310,-0.004557410,-0.007602000];
f32() seat_blend = fn {
    f32 t=core.sint_to_float<f32>(seat_pose)/6.0;
    t*t*(3.0-2.0*t)
};

f32(i32) rail_depth = fn(leg) {station.rail_depth(leg)};
f32() align_pin_y = fn {if(alignment_stage>=4){-0.36}else{if(alignment_stage==3){-0.43+0.07*transfer_ease(transfer_pose)}else{-0.54+0.11*seat_blend()}}};
f32() arm_x = fn {if(alignment_stage>=5){-0.94}else{if(alignment_stage>=1){1.09}else{-0.18}}};
f32() arm_y = fn {if(alignment_stage>=5){hatch_lock_y()}else{if(alignment_stage>=1){align_pin_y()}else{cargo_lock_y()}}};
f32() arm_z = fn {if(alignment_stage>=5){-2.48}else{if(alignment_stage>=1){-4.81}else{rail_depth(station_leg)}}};
unit(f32,f32,f32,f32) socket_bolt = fn(x,y,z,radius){
    paint(0.28,0.31,0.33,0.62);
    sweep(x,y,z,x,y,z+0.008,radius,radius*0.86,1,0,6);
    paint(0.63,0.61,0.54,0.62);
    sweep(x,y,z+0.008,x,y,z+0.008,radius*0.86,0.0,1,0,6);
};
unit(f32,f32,f32) rail_foot = fn(x,z,length){
    f32 base=-0.64-length;
    paint(0.22,0.28,0.30,0.62);
    station.CatwalkBox foot_plate=station.rail_base_plate(x,z,length);
    box(foot_plate.x,foot_plate.y,foot_plate.z,foot_plate.u,foot_plate.v,foot_plate.w);
    paint(0.55,0.59,0.60,0.65);
    quad(x-0.054,base,z+0.076,x+0.054,base,z+0.076,x+0.032,-0.636,z+0.081,x-0.032,-0.636,z+0.081,0.87);
    quad(x-0.104,base,z+0.047,x-0.054,base,z+0.076,x-0.032,-0.636,z+0.081,x-0.059,-0.636,z+0.060,0.87);
    quad(x+0.054,base,z+0.076,x+0.104,base,z+0.047,x+0.059,-0.636,z+0.060,x+0.032,-0.636,z+0.081,0.87);
    quad(x+0.104,base,z+0.047,x+0.104,base,z-0.056,x+0.059,-0.636,z-0.058,x+0.059,-0.636,z+0.060,0.78);
    quad(x-0.104,base,z-0.056,x-0.104,base,z+0.047,x-0.059,-0.636,z+0.060,x-0.059,-0.636,z-0.058,0.77);
    paint(0.28,0.34,0.37,0.62);
    round_shell(x-0.067,-0.57,z,x-0.045,-0.57,z,0.130,0.137,0,0,10);
    round_shell(x+0.044,-0.57,z,x+0.067,-0.57,z,0.137,0.130,0,0,10);
    socket_bolt(x,base+0.064,z+0.079,0.025);
};
unit(f32,f32,f32,f32) route_lens = fn(x,y,z,address){
    paint(0.15,0.22,0.24,0.62);
    box(x-0.019,y-0.031,z-0.072,0.202,0.073,0.073);
    paint(0.32,0.70,0.79,address);
    quad(x,y,z+0.003,x+0.131,y,z+0.003,x+0.162,y+0.031,z+0.003,x,y+0.031,z+0.003,0.92);
};
unit(i32) draw_rail_axis=fn(shaft_id){
    station.RailShaft shaft=station.rail_shaft(shaft_id);f32 rail_z=rail_depth(station.rail_leg(shaft_id));
    round_shell(shaft.min_x,station.rail_y,rail_z,shaft.max_x,station.rail_y,rail_z,station.rail_radius,station.rail_radius,0,0,shaft.sides)
};
unit(i32) draw_rail_bracket=fn(id){
    station.CatwalkBox rail_bracket=station.rail_foot_box(id);
    box(rail_bracket.x,rail_bracket.y,rail_bracket.z,rail_bracket.u,rail_bracket.v,rail_bracket.w)
};
unit(i32) traversal_rail = fn(leg) {
    f32 z=rail_depth(leg);
    if(leg<2){
        f32 address=1.10+core.sint_to_float<f32>(leg)*0.01;
        route_lens(0.12,-0.505,z+0.103,address);
        paint(0.82,0.50,0.19,address);
        pt(0.155,-0.467,z+0.106,0.92);
        pt(0.239,-0.467,z+0.106,0.92);
        pt(0.197,-0.426,z+0.106,0.92);
    };
    paint(0.53,0.54,0.54,material_scene.walk_rail());
    if(leg==2){
        draw_rail_axis(2);draw_rail_axis(3);
    }else{draw_rail_axis(leg);};
    if(leg==0){paint(0.95,0.51,0.125,0.30);}else{if(leg==1){paint(0.39,0.73,0.82,0.30);}else{paint(0.96,0.67,0.25,0.30);};};
    round_shell(-1.41,-0.57,z,-1.19,-0.57,z,0.12,0.12,0,0,32);
    round_shell(0.67,-0.57,z,0.84,-0.57,z,0.115,0.115,0,0,32);
    if(leg<2){
        rail_foot(-1.30,z,0.238);
        rail_foot(0.755,z,0.44);
        paint(0.37,0.44,0.46,0.62);
        lower_rail_tube(-1.54,-0.904,z-0.04,0.779,-1.097,z-0.062,0);
    }else{
        paint(0.19,0.21,0.22,0.08);
        draw_rail_bracket(4);draw_rail_bracket(5);
    };
};
unit(f32,f32,f32) shoulder_bolt = fn(x,y,z){

    paint(0.68,0.66,0.59,0.62);
    sweep(x,y,z+0.011,x,y,z+0.011,0.021,0.0,1,0,6);
};
unit(f32,f32,f32,f32) pin_z = fn(x,y,z,radius){
    paint(0.22,0.34,0.40,0.29);
    round_shell(x,y,z-0.14,x,y,z,radius*0.91,radius,1,0,20);

    paint(0.74,0.74,0.72,0.62);
    round_shell(x,y,z,x,y,z+0.050,radius,radius*0.89,1,0,20);
    flat_pin_end(x,y,z+0.050,radius*0.89,20,1);
    paint(0.15,0.20,0.23,0.40);
    round_shell(x,y,z+0.054,x,y,z+0.075,radius*0.62,radius*0.54,1,0,12);
    flat_pin_end(x,y,z+0.075,radius*0.54,12,1);
    paint(0.71,0.43,0.13,0.63);
    sweep(x,y,z+0.080,x,y,z+0.097,radius*0.30,radius*0.26,1,0,10);
    sweep(x,y,z+0.097,x,y,z+0.097,radius*0.26,0.0,1,0,10);
    shoulder_bolt(x-radius*0.71,y,z+0.051);
    shoulder_bolt(x+radius*0.71,y,z+0.051);
    shoulder_bolt(x,y+radius*0.71,z+0.051);
};
unit(i32) boom_bays = fn(k){
    if(k<4){
        f32 t=core.sint_to_float<f32>(k);
        f32 x=-0.30+t*0.91;f32 z=-8.45-t*0.46;
        f32 y=1.79+t*0.17;
        paint(0.54,0.60,0.62,0.65);
        sweep(x,y,z,x+0.91,y+0.17,z-0.46,0.071,0.071,0,0,8);
        sweep(x,y+0.52,z,x+0.91,y+0.69,z-0.46,0.071,0.071,0,0,8);
        sweep(x,y,z,x+0.91,y+0.69,z-0.46,0.047,0.047,2,0,8);
        sweep(x,y,z,x,y+0.52,z,0.041,0.041,2,0,8);
        paint(0.80,0.60,0.30,0.62);
        box(x-0.08,y+0.40,z-0.10,0.16,0.19,0.19);
        boom_bays(k+1);
    };
};
f32() load_drop = fn {-0.40*seat_blend()};
f32[8] shell_y = [0.70,1.0,1.0,0.70,-0.70,-1.0,-1.0,-0.70];
f32[8] shell_z = [1.0,0.70,-0.70,-1.0,-1.0,-0.70,0.70,1.0];
unit(f32,f32,f32,f32,f32,i32) cargo_skin = fn(x0,x1,y0,r0,r1,k){
    if(k<8){
        u64 ka=core.int_extend<u64>(k);u64 kb=core.int_extend<u64>((k+1)%8);
        f32 u0=shell_y[ka];f32 u1=shell_y[kb];f32 z0=shell_z[ka];f32 z1=shell_z[kb];
        if(r1==0.0){
          pt(x0,y0+u0*r0,-7.13+z0*r0,0.85);pt(x0,y0+u1*r0,-7.13+z1*r0,0.85);pt(x1,y0,-7.13,0.85);
        }else{
          quad(x0,y0+u0*r0,-7.13+z0*r0,x0,y0+u1*r0,-7.13+z1*r0,
               x1,y0+u1*r1,-7.13+z1*r1,x1,y0+u0*r1,-7.13+z0*r1,0.88);
        };
        cargo_skin(x0,x1,y0,r0,r1,k+1);
    };
};
f32[8] fascia_x=[0.072,0.928,1.0,1.0,0.928,0.072,0.0,0.0];
f32[8] fascia_y=[1.0,1.0,0.8875,0.1125,0.0,0.0,0.1125,0.8875];
unit(f32,f32,f32,f32,f32,i32) fascia_ring = fn(dy,scale0,scale1,z0,z1,k){
    if(k<8){
        u64 i=core.int_extend<u64>(k);u64 j=core.int_extend<u64>((k+1)%8);
        f32 px=fascia_x[i]-0.5; f32 py=(fascia_y[i]-0.5)*0.64;
        f32 qx=fascia_x[j]-0.5; f32 qy=(fascia_y[j]-0.5)*0.64;
        if(scale1==0.0){
            pt(1.22+scale0*px,0.525+dy+scale0*py,z0,0.93);
            pt(1.22+scale0*qx,0.525+dy+scale0*qy,z0,0.93);
            pt(1.22,0.525+dy,z0,0.93);
        }else{
            quad(1.22+scale0*px,0.525+dy+scale0*py,z0,1.22+scale0*qx,0.525+dy+scale0*qy,z0,
                 1.22+scale1*qx,0.525+dy+scale1*qy,z1,1.22+scale1*px,0.525+dy+scale1*py,z1,0.88);
        };
        fascia_ring(dy,scale0,scale1,z0,z1,k+1);
    };
};
unit(f32) cargo_fascia = fn(dy){
    paint(0.24,0.30,0.31,0.66);
    fascia_ring(dy,1.03,1.0,-6.671,-6.614,0);
    f32 tagged=material_scene.cargo_fascia()-dy*material_scene.fascia_step();
    paint(0.62,0.64,0.63,tagged);
    fascia_ring(dy,1.0,0.94,-6.614,-6.579,0);
    fascia_ring(dy,0.94,0.79,-6.579,-6.577,0);
    paint(0.38,0.43,0.46,0.66);
    fascia_ring(dy,0.79,0.753,-6.577,-6.595,0);
    paint(0.61,0.63,0.61,tagged);
    fascia_ring(dy,0.753,0.0,-6.595,-6.595,0);
    paint(0.44,0.50,0.51,0.71);
    box(0.796,0.349+dy,-6.590,0.047,0.342,0.036);
    box(1.596,0.349+dy,-6.590,0.047,0.342,0.036);
    shoulder_bolt(0.820,0.400+dy,-6.555);shoulder_bolt(0.820,0.637+dy,-6.555);
    shoulder_bolt(1.620,0.400+dy,-6.555);shoulder_bolt(1.620,0.637+dy,-6.555);
    paint(0.29,0.34,0.36,0.66);
    box(0.855,0.273+dy,-6.580,0.272,0.024,0.024);
    box(1.313,0.273+dy,-6.580,0.272,0.024,0.024);
};
unit(f32,f32) cargo_band = fn(x,dy){
    paint(0.15,0.20,0.23,0.64);
    cargo_skin(x-0.015,x+0.134,0.53+dy,0.516,0.516,0);
    paint(0.65,0.42,0.19,0.34);
    cargo_skin(x,x+0.025,0.53+dy,0.533,0.533,0);
    cargo_skin(x+0.089,x+0.116,0.53+dy,0.533,0.533,0);
    paint(0.30,0.36,0.38,0.64);
    box(x-0.038,0.933+dy,-6.94,0.165,0.157,0.212);
    paint(0.68,0.62,0.44,0.62);
    box(x-0.019,0.684+dy,-6.618,0.158,0.105,0.058);
    box(x-0.019,0.278+dy,-6.618,0.158,0.104,0.058);
    shoulder_bolt(x+0.056,0.736+dy,-6.558);
    shoulder_bolt(x+0.057,0.327+dy,-6.558);
};
unit(f32,f32,f32,f32) cargo_mark = fn(x,y,w,h){
    quad(x,y,-6.546,x+w,y,-6.546,x+w,y+h,-6.546,x,y+h,-6.546,0.93);
};
unit(f32,f32) cargo_keeper = fn(x,dy){
    paint(0.32,0.40,0.45,0.66);
    box(x,-0.699,-6.740,0.25,0.48,0.124);
    paint(0.75,0.56,0.28,0.34);
    box(x+0.061,-0.286+dy,-6.655,0.120,0.083,0.096);
    f32 jaw=-0.372-0.333*transfer_ease(transfer_pose);
    paint(0.69,0.72,0.68,0.71);
    box(x+0.041,jaw,-6.554,0.160,0.183,0.038);
    box(x+0.041,jaw+0.102,-6.648,0.160,0.052,0.098);
    if(transfer_pose>=3){paint(0.20,1.0,0.57,0.96);}else{paint(1.0,0.51,0.18,0.94);};
    box(x+0.067,-0.469,-6.509,0.108,0.026,0.009);
};
unit() suspended_cargo = fn {
    boom_bays(0);
    f32 dy=load_drop();
    cargo_keeper(0.49,dy);cargo_keeper(1.71,dy);
    paint(0.50,0.56,0.57,0.64);
    cargo_skin(0.20,0.47,0.53+dy,0.27,0.49,0);
    paint(0.58,0.61,0.62,0.62);
    cargo_skin(0.47,1.95,0.53+dy,0.49,0.49,0);
    paint(0.46,0.49,0.50,0.62);
    cargo_skin(1.95,2.17,0.53+dy,0.49,0.30,0);
    cargo_skin(2.17,2.17,0.53+dy,0.30,0.0,0);
    cargo_skin(0.20,0.20,0.53+dy,0.27,0.0,0);
    cargo_band(0.54,dy);cargo_band(1.73,dy);
    paint(0.65,0.39,0.17,0.34);
    cargo_skin(0.21,0.259,0.53+dy,0.290,0.335,0);
    cargo_fascia(dy);
    paint(0.26,0.31,0.34,0.67);
    box(0.879,0.339+dy,-6.602,0.632,0.343,0.048);
    paint(0.82,0.81,0.71,0.62);
    box(0.89,0.35+dy,-6.566,0.61,0.32,0.017);
    paint(0.18,0.24,0.24,0.66);
    cargo_mark(0.97,0.443+dy,0.015,0.144);
    cargo_mark(0.985,0.443+dy,0.095,0.015);
    cargo_mark(0.985,0.572+dy,0.095,0.015);
    cargo_mark(1.111,0.443+dy,0.015,0.144);
    cargo_mark(1.126,0.443+dy,0.073,0.015);
    cargo_mark(1.126,0.572+dy,0.073,0.015);
    cargo_mark(1.199,0.443+dy,0.015,0.144);
    cargo_mark(1.242,0.572+dy,0.116,0.015);
    quad(1.276,0.443+dy,-6.546,1.294,0.443+dy,-6.546,1.358,0.573+dy,-6.546,1.340,0.573+dy,-6.546,0.93);
    paint(0.88,0.56,0.26,0.76);
    box(1.41,0.42+dy,-6.545,0.043,0.15,0.019);
    shoulder_bolt(0.918,0.378+dy,-6.542);shoulder_bolt(1.475,0.620+dy,-6.542);
    paint(0.21,0.32,0.36,0.67);
    box(1.18,0.26+dy,-6.660,0.27,0.07,0.12);
    paint(0.22,0.80,0.82,0.92);
    box(1.22,0.281+dy,-6.534,0.068,0.015,0.008);
    box(1.32,0.281+dy,-6.534,0.068,0.015,0.008);
    paint(0.58,0.62,0.62,0.62);
    sweep(0.61,1.03+dy,-6.80,0.33,1.58+dy,-7.52,0.046,0.046,2,0,8);
    sweep(1.79,1.03+dy,-6.78,1.33,1.58+dy,-7.55,0.046,0.046,2,0,8);
    sweep(0.31,1.58+dy,-7.52,1.46,1.58+dy,-7.55,0.073,0.073,0,0,16);
    sweep(0.31,1.86,-7.52,0.16,1.93,-8.67,0.056,0.056,1,0,8);
    sweep(1.43,1.86,-7.55,1.35,2.11,-9.26,0.056,0.056,1,0,8);
    paint(0.30,0.40,0.47,0.62);
    sweep(0.31,1.53,-7.52,0.31,1.86,-7.52,0.088,0.088,2,0,8);
    sweep(1.43,1.53,-7.55,1.43,1.86,-7.55,0.088,0.088,2,0,8);
    paint(0.70,0.73,0.71,0.62);
    sweep(0.31,1.58+dy,-7.52,0.31,1.80,-7.52,0.049,0.049,2,0,8);
    sweep(1.43,1.58+dy,-7.55,1.43,1.80,-7.55,0.049,0.049,2,0,8);
    paint(0.39,0.48,0.49,0.64);
    sweep(-1.49,-0.53,-7.33,2.10,-0.49,-7.33,0.073,0.073,0,0,10);
    paint(0.77,0.50,0.23,0.34);
    box(0.49,-0.514,-7.45,0.255,0.11,0.56);
    box(1.71,-0.514,-7.45,0.255,0.11,0.56);
};
unit(f32,f32,f32,f32,f32,f32,f32,f32) drive_link = fn(px,py,pz,ax,ay,az,span,thick){
    f32 tangent_x=ax-px;f32 tangent_y=ay-py;
    f32 scale=span/(abs_cell(tangent_x)+abs_cell(tangent_y));
    f32 sx=-tangent_y*scale;f32 sy=tangent_x*scale;
    quad(px-sx,py-sy,pz+thick,ax-sx,ay-sy,az+thick,ax+sx,ay+sy,az+thick,px+sx,py+sy,pz+thick,0.92);
    quad(px+sx,py+sy,pz-thick,ax+sx,ay+sy,az-thick,ax-sx,ay-sy,az-thick,px-sx,py-sy,pz-thick,0.72);
    quad(px+sx,py+sy,pz+thick,ax+sx,ay+sy,az+thick,ax+sx,ay+sy,az-thick,px+sx,py+sy,pz-thick,0.88);
    quad(px-sx,py-sy,pz-thick,ax-sx,ay-sy,az-thick,ax-sx,ay-sy,az+thick,px-sx,py-sy,pz+thick,0.83);
};
unit(f32,f32,f32,f32) actuator_case = fn(x,y,z,radius){
    paint(0.23,0.30,0.33,0.64);
    round_shell(x,y,z-0.354,x,y,z-0.198,radius*0.73,radius*0.98,1,0,16);
    paint(0.65,0.68,0.64,0.71);
    round_shell(x,y,z-0.206,x,y,z-0.103,radius*1.02,radius*1.075,1,0,16);
    paint(0.31,0.36,0.39,0.62);
    round_shell(x,y,z-0.103,x,y,z-0.018,radius*1.075,radius*1.003,1,0,16);
    paint(0.69,0.48,0.23,0.34);
    box(x-radius*0.24,y+radius*0.82,z-0.176,radius*0.52,radius*0.36,0.120);
};
f32[7] park_cos=[1.000000000,0.996578872,0.958359501,0.848048096,0.676780799,0.511154195,0.438371147];
f32[7] park_sin=[0.000000000,0.082647157,0.285564470,0.529919264,0.736184590,0.859489028,0.898794046];
unit() manipulator = fn {
    f32 dy=load_drop();
    u64 pose=core.int_extend<u64>(seat_pose);
    f32 ex=elbow_dx[pose]; f32 ey=elbow_dy[pose]; f32 ez=elbow_dz[pose];
    f32 slide=0.30*transfer_ease(transfer_pose-6);
    bool parking=transfer_pose>9;
    if(parking){
        u64 index=core.int_extend<u64>(transfer_pose-9);
        robot_px=2.88+ex;robot_py=0.46+ey;
        robot_c=park_cos[index];robot_s=park_sin[index];
    };
    paint(0.21,0.28,0.31,0.65);
    drive_link(2.76,2.49,-10.07,3.23,1.20,-7.97,0.194,0.121);
    paint(0.59,0.62,0.60,0.71);
    drive_link(2.77,2.46,-9.98,3.21,1.28,-7.85,0.146,0.063);
    paint(0.75,0.51,0.24,0.34);
    drive_link(2.83,2.26,-9.60,3.14,1.45,-7.96,0.032,0.045);
    paint(0.37,0.44,0.48,0.65);
    box(2.60,2.37,-10.13,0.29,0.26,0.24);
    drive_link(3.23,1.20,-7.94,2.88+ex,0.46+ey,-7.01+ez,0.155,0.110);
    drive_link(3.23,1.20,-8.23,2.88+ex,0.46+ey,-7.27+ez,0.101,0.088);
    paint(0.69,0.70,0.66,0.71);
    drive_link(3.205,1.06,-7.75,2.924+ex,0.54+ey,-6.99+ez,0.091,0.046);
    robot_turn=parking;
    paint(0.48,0.55,0.58,0.64);
    drive_link(2.88+ex,0.46+ey,-7.00+ez,2.24+slide,0.62+dy,-6.74,0.121,0.069);
    paint(0.19,0.25,0.29,0.62);
    sweep(2.88+ex,0.46+ey,-7.29+ez,2.18+slide,0.62+dy,-6.98,0.080,0.074,0,0,10);
    paint(0.63,0.70,0.71,0.62);
    sweep(2.84+ex,0.52+ey+dy*0.08,-6.904+ez,2.43+slide,0.626+dy*0.78,-6.77,0.045,0.045,0,0,14);
    paint(0.19,0.23,0.25,0.39);
    sweep(2.66+slide*0.56,0.569+dy*0.4,-6.85,2.60+slide*0.56,0.585+dy*0.51,-6.83,0.065,0.065,0,0,12);
    robot_turn=false;
    actuator_case(3.23,1.20,-7.81,0.265);
    actuator_case(2.88+ex,0.46+ey,-6.89+ez,0.262);
    pin_z(3.23,1.20,-7.81,0.265);pin_z(2.88+ex,0.46+ey,-6.89+ez,0.262);robot_turn=parking;pin_z(2.20+slide,0.62+dy,-6.62,0.165);robot_turn=false;
    paint(0.80,0.48,0.18,0.65);
    sweep(3.29,1.16,-7.60,3.16,0.91,-7.24,0.034,0.034,2,0,10);
    sweep(3.16,0.91,-7.24,3.05+ex,0.63+ey,-6.83+ez,0.034,0.034,2,0,10);
    sweep(3.05+ex,0.63+ey,-6.83+ez,if(parking){robot_x(2.51+slide,0.58+dy*0.63)}else{2.51+slide},if(parking){robot_y(2.51+slide,0.58+dy*0.63)}else{0.58+dy*0.63},-6.52,0.032,0.032,0,0,10);
    paint(0.19,0.24,0.26,0.34);
    sweep(3.23,1.13,-7.61,3.10,0.88,-7.23,0.025,0.025,2,0,10);
    sweep(3.10,0.88,-7.23,2.99+ex,0.58+ey,-6.82+ez,0.025,0.025,2,0,10);
    sweep(2.99+ex,0.58+ey,-6.82+ez,if(parking){robot_x(2.48+slide,0.54+dy*0.63)}else{2.48+slide},if(parking){robot_y(2.48+slide,0.54+dy*0.63)}else{0.54+dy*0.63},-6.51,0.024,0.024,0,0,10);
    paint(0.62,0.64,0.63,0.62);
    sweep(3.20,1.03,-7.425,3.16,0.95,-7.31,0.055,0.055,2,0,12);
    robot_turn=parking;
    sweep(2.72+slide*0.50,0.57+dy*0.29,-6.65,2.63+slide*0.50,0.57+dy*0.41,-6.59,0.057,0.057,0,0,12);
    paint(0.41,0.46,0.48,0.68);
    box(2.13+slide,0.50+dy,-6.88,0.14,0.22,0.25);
    paint(0.19,0.24,0.27,0.62);
    box(2.08+slide,0.36+dy,-6.73,0.28,0.12,0.14);
    if(alignment_stage>=4){paint(0.94,0.62,0.23,0.92);}else{if(alignment_stage==3){paint(0.28,1.0,0.60,0.92);}else{paint(0.28,0.72,0.92,0.92);};};
    box(2.14+slide,0.407+dy,-6.581,0.13,0.033,0.010);
    paint(0.56,0.61,0.61,0.62);
    box(2.16+slide,0.22+dy,-6.892,0.064,0.72,0.092);
    f32 jaw_open=0.14*transfer_ease(transfer_pose-3);
    box(2.04+slide,0.700+dy+jaw_open,-6.889,0.16,0.128,0.140);
    box(2.04+slide,0.415+dy-jaw_open,-6.889,0.16,0.121,0.140);
    paint(0.71,0.50,0.24,0.35);
    box(1.96+slide,0.731+dy+jaw_open,-6.838,0.113,0.066,0.115);
    box(1.96+slide,0.422+dy-jaw_open,-6.838,0.113,0.065,0.115);
    robot_turn=false;
};
unit() lock_support = fn {
    paint(0.45,0.48,0.50,0.65);
    sweep(-1.57,-0.88,-5.57,0.36,-0.80,-5.40,0.076,0.076,0,0,20);
    sweep(-1.54,-0.90,-6.03,0.36,-0.80,-5.40,0.051,0.051,0,0,14);
    box(-0.63,-0.83,-5.63,0.99,0.145,0.29);
    sweep(0.23,-0.81,-5.49,0.76,-0.94,-4.93,0.059,0.059,0,0,12);
    paint(0.21,0.25,0.27,0.66);
    box(-0.59,-0.73,-5.65,0.16,0.45,0.25);
    box(0.17,-0.72,-5.65,0.16,0.44,0.25);
    paint(0.80,0.49,0.16,0.66);
    sweep(-1.54,-0.92,-5.36,-0.54,-0.92,-5.31,0.029,0.029,0,0,12);
    sweep(-0.54,-0.92,-5.31,-0.39,-0.75,-5.34,0.029,0.029,2,0,12);
};
unit(f32,f32) captive_bolt = fn(x,y){
    paint(0.17,0.19,0.20,0.60);
    sweep(x,y,-5.126,x,y,-5.105,0.036,0.032,1,0,12);
    paint(0.66,0.65,0.59,0.63);
    sweep(x,y,-5.103,x,y,-5.088,0.022,0.019,1,0,6);
    sweep(x,y,-5.088,x,y,-5.088,0.019,0.0,1,0,6);
};
unit(f32,f32,f32,f32) socket_wall=fn(x0,x1,z0,z1){
    quad(x0,-0.721,z0,x1,-0.721,z1,x1,-0.316,z1,x0,-0.316,z0,0.86);
};
unit() cargo_socket=fn {
    paint(0.20,0.26,0.29,0.66);socket_wall(-0.460,-0.387,-5.146,-5.148);
    paint(0.55,0.53,0.42,0.62);socket_wall(-0.387,-0.310,-5.148,-5.119);
    paint(0.27,0.31,0.32,0.62);socket_wall(-0.310,-0.253,-5.119,-5.147);
    paint(0.34,0.39,0.41,0.62);socket_wall(-0.253,0.011,-5.147,-5.147);
    paint(0.52,0.48,0.37,0.62);socket_wall(0.011,0.077,-5.147,-5.119);
    paint(0.28,0.33,0.33,0.62);socket_wall(0.077,0.147,-5.119,-5.148);
    paint(0.18,0.24,0.27,0.66);socket_wall(0.147,0.190,-5.148,-5.146);
    paint(0.63,0.59,0.45,0.62);
    quad(-0.239,-0.668,-5.145,0.0,-0.668,-5.145,0.0,-0.623,-5.145,-0.239,-0.623,-5.145,0.86);
    quad(-0.239,-0.417,-5.145,0.0,-0.417,-5.145,0.0,-0.372,-5.145,-0.239,-0.372,-5.145,0.93);
};
unit() cargo_fixture = fn {
    f32 z=rail_depth(2);
    f32 pin=cargo_lock_y();
    route_lens(-0.16,-0.234,-5.063,1.12);
    paint(0.26,0.29,0.30,0.66);
    box(-0.59,-0.83,-5.45,0.93,0.62,0.29);
    cargo_socket();
    paint(0.55,0.57,0.55,0.66);
    box(-0.56,-0.83,-5.162,0.87,0.097,0.053);
    box(-0.56,-0.325,-5.162,0.87,0.107,0.053);
    box(-0.56,-0.74,-5.162,0.096,0.42,0.053);
    box(0.197,-0.74,-5.162,0.111,0.42,0.053);
    paint(0.38,0.404,0.40,0.66);
    quad(-0.464,-0.733,-5.109,-0.433,-0.706,-5.149,-0.433,-0.349,-5.149,-0.464,-0.325,-5.109,0.79);
    quad(0.197,-0.733,-5.109,0.197,-0.325,-5.109,0.163,-0.349,-5.149,0.163,-0.706,-5.149,0.62);
    quad(-0.464,-0.733,-5.109,0.197,-0.733,-5.109,0.163,-0.706,-5.149,-0.433,-0.706,-5.149,0.72);
    quad(-0.464,-0.325,-5.109,-0.433,-0.349,-5.149,0.163,-0.349,-5.149,0.197,-0.325,-5.109,0.92);
    captive_bolt(-0.501,-0.783);captive_bolt(0.254,-0.783);
    captive_bolt(-0.501,-0.272);captive_bolt(0.254,-0.272);
    paint(0.62,0.40,0.13,0.63);
    box(-0.52,-0.685,-5.153,0.114,0.36,0.186);
    box(0.119,-0.685,-5.153,0.114,0.36,0.186);
    paint(0.28,0.30,0.30,0.62);
    sweep(-0.457,-0.673,-4.963,-0.457,-0.368,-4.963,0.027,0.027,2,0,12);
    sweep(0.164,-0.673,-4.963,0.164,-0.368,-4.963,0.027,0.027,2,0,12);
    paint(0.39,0.42,0.43,0.63);
    sweep(-0.465,pin,-4.973,-0.438,pin,z,0.052,0.048,1,0,12);
    sweep(0.165,pin,-4.973,0.166,pin,z,0.052,0.050,1,0,12);
    paint(0.91,0.55,0.16,0.30);
    round_shell(-0.442,pin,z,-0.304,pin,z,0.075,0.074,0,0,30);
    round_shell(0.052,pin,z,0.166,pin,z,0.074,0.075,0,0,30);
    paint(0.51,0.54,0.54,0.62);
    round_shell(-0.307,pin,z,0.055,pin,z,0.087,0.087,0,0,36);
    paint(0.10,0.13,0.14,0.09);
    box(-0.37,-0.288,-5.105,0.46,0.075,0.035);
    if(cargo_locked){paint(0.29,0.96,0.55,0.99);}else{paint(1.0,0.59,0.16,0.99);};
    box(-0.342,-0.266,-5.068,0.405,0.027,0.012);
};
f32[8] console_x=[1.045,1.470,1.53,1.53,1.475,1.045,0.99,0.99];
f32[8] console_y=[-0.16,-0.16,-0.23,-0.63,-0.70,-0.70,-0.63,-0.23];
unit(f32,f32,f32,f32,i32) console_ring = fn(s0,s1,z0,z1,k){
    if(k<8){
        u64 i=core.int_extend<u64>(k);u64 j=core.int_extend<u64>((k+1)%8);
        f32 x=console_x[i]-1.26; f32 y=console_y[i]+0.43;
        f32 u=console_x[j]-1.26; f32 v=console_y[j]+0.43;
        if(s1==0.0){
            pt(1.26+x*s0,y*s0-0.43,z0,0.85);pt(1.26+u*s0,v*s0-0.43,z0,0.85);pt(1.26,-0.43,z0,0.85);
        }else{
            quad(1.26+x*s0,y*s0-0.43,z0,1.26+u*s0,v*s0-0.43,z0,
                 1.26+u*s1,v*s1-0.43,z1,1.26+x*s1,y*s1-0.43,z1,0.83);
        };
        console_ring(s0,s1,z0,z1,k+1);
    };
};
unit(f32) console_guide = fn(x){
    paint(0.34,0.49,0.54,0.64);
    sweep(x,-0.665,-4.936,x,-0.325,-4.936,0.043,0.043,2,0,8);
    paint(0.50,0.50,0.42,0.63);
    sweep(x,-0.663,-4.936,x,-0.620,-4.936,0.055,0.043,2,0,8);
    sweep(x,-0.368,-4.936,x,-0.325,-4.936,0.043,0.054,2,0,8);
};
unit() alignment_console = fn {
    f32 pin=align_pin_y();
    route_lens(1.10,-0.282,-4.84,1.13);
    paint(0.22,0.27,0.32,0.65);
    box(0.73,-0.73,-5.19,0.77,0.19,0.19);
    console_ring(0.92,1.0,-5.15,-5.105,0);
    console_ring(1.0,1.0,-5.105,-4.986,0);
    paint(0.48,0.56,0.57,0.64);
    console_ring(1.0,0.87,-4.986,-4.946,0);
    paint(0.20,0.24,0.27,0.65);
    console_ring(0.87,0.75,-4.946,-4.992,0);
    paint(0.14,0.19,0.21,0.66);
    console_ring(0.75,0.0,-4.992,-4.992,0);
    console_guide(1.04);console_guide(1.49);
    paint(0.43,0.49,0.49,0.64);
    box(1.075,-0.320,-4.980,0.380,0.105,0.098);
    paint(0.58,0.65,0.66,0.62);
    round_shell(0.90,pin,-4.81,1.48,pin,-4.81,0.087,0.087,0,0,26);
    paint(0.29,0.71,0.72,0.61);
    round_shell(1.36,pin,-4.81,1.47,pin,-4.81,0.106,0.106,0,0,20);
    if(alignment_stage>=4){paint(0.27,0.98,0.60,0.99);}else{if(alignment_stage==3){paint(1.0,0.58,0.24,0.99);}else{paint(0.34,0.80,1.0,0.99);};};
    box(1.11,-0.274,-4.864,0.29,0.030,0.010);
};
unit(i32) airlock_bolts = fn(k){
    if(k<8){
        f32 angle=0.37+core.sint_to_float<f32>(k)*0.7853982;
        if(angle>4.6){angle=angle-6.28318531;};
        f32 yy=0.27+wave(angle)*0.733; f32 zz=-2.60+cw(angle)*0.733;
        paint(0.20,0.24,0.25,0.62);
        sweep(-1.234,yy,zz,-1.234,yy,zz,0.037,0.0,0,0,6);
        paint(0.70,0.67,0.58,0.62);
        sweep(-1.226,yy,zz,-1.226,yy,zz,0.026,0.0,0,0,6);
        airlock_bolts(k+1);
    };
};
unit(f32) airlock_locator = fn(y){
    quad(-1.261,y+0.055,-2.785,-1.261,y+0.041,-2.785,-1.261,y,-2.615,-1.261,y+0.016,-2.615,0.92);
    quad(-1.261,y,-2.615,-1.261,y+0.041,-2.449,-1.261,y+0.055,-2.449,-1.261,y+0.016,-2.615,0.92);
};
unit(f32,f32,i32,i32) airlock_gasket_point = fn(gasket_x,gasket_radius,gasket_step,gasket_sides){
    f32 gasket_theta=6.28318531*core.sint_to_float<f32>(gasket_step)/core.sint_to_float<f32>(gasket_sides);
    if(gasket_theta>4.6){gasket_theta=gasket_theta-6.28318531;};
    shell_point(gasket_x,0.27,-2.60,gasket_radius,wave(gasket_theta),cw(gasket_theta),(0.690-0.639)/(-1.265+1.235),0);
};
unit(i32,i32) airlock_gasket = fn(gasket_outer,gasket_inner){
    if(gasket_outer<48||gasket_inner<40){
        airlock_gasket_point(-1.235,0.690,gasket_outer,48);
        if(gasket_inner>=40||(gasket_outer<48&&(gasket_outer+1)*40<=(gasket_inner+1)*48)){
            airlock_gasket_point(-1.235,0.690,gasket_outer+1,48);
            airlock_gasket_point(-1.265,0.639,gasket_inner,40);
            airlock_gasket(gasket_outer+1,gasket_inner);
        }else{
            airlock_gasket_point(-1.265,0.639,gasket_inner+1,40);
            airlock_gasket_point(-1.265,0.639,gasket_inner,40);
            airlock_gasket(gasket_outer,gasket_inner+1);
        };
    };
};
unit() fixed_airlock_flange = fn {
    paint(0.28,0.37,0.40,0.65);
    round_shell(-1.56,0.27,-2.60,-1.39,0.27,-2.60,0.806,0.842,0,0,48);
    paint(0.49,0.53,0.54,0.62);
    round_shell(-1.39,0.27,-2.60,-1.282,0.27,-2.60,0.842,0.814,0,0,48);
    paint(0.66,0.66,0.61,material_scene.airlock_alloy());
    round_shell(-1.282,0.27,-2.60,-1.235,0.27,-2.60,0.814,0.778,0,0,48);
    sweep(-1.235,0.27,-2.60,-1.235,0.27,-2.60,0.778,0.690,0,0,48);
    paint(0.12,0.15,0.17,0.26);
    airlock_gasket(0,0);
};
unit() airlock_pressure_face=fn {
    fixed_airlock_flange();
    paint(0.235,0.285,0.31,0.62);
    round_shell(-1.265,0.27,-2.60,-1.260,0.27,-2.60,0.639,0.606,0,0,40);
    paint(0.69,0.65,0.53,0.62);
    round_shell(-1.260,0.27,-2.60,-1.243,0.27,-2.60,0.606,0.568,0,0,40);
    paint(0.21,0.25,0.27,0.62);
    round_shell(-1.243,0.27,-2.60,-1.278,0.27,-2.60,0.568,0.526,0,0,40);
    paint(0.57,0.61,0.60,0.754);
    sweep(-1.278,0.27,-2.60,-1.266,0.27,-2.60,0.526,0.0,0,0,40);
};
unit() airlock = fn {
    airlock_bolts(0);
    paint(0.30,0.35,0.36,0.62);
    box(-1.258,-0.486,-2.74,0.109,0.165,0.27);
    box(-1.258,0.882,-2.74,0.109,0.165,0.27);
    paint(0.62,0.51,0.29,0.62);
    box(-1.154,-0.463,-2.699,0.025,0.111,0.182);
    box(-1.154,0.907,-2.699,0.025,0.111,0.182);
    paint(0.20,0.26,0.31,0.62);
    box(-1.266,0.454,-2.865,0.087,0.237,0.52);
    paint(0.58,0.65,0.62,0.62);
    box(-1.18,0.496,-2.832,0.031,0.158,0.451);
    if(alignment_stage==7){paint(0.28,0.99,0.58,0.96);}
    else{if(alignment_stage>=4){paint(1.0,0.61,0.22,0.96);}else{paint(0.37,0.78,0.69,0.92);};};
    airlock_locator(0.145);airlock_locator(0.207);
    paint(0.43,0.49,0.52,0.71);
    box(-1.23,-0.224,-2.588,0.164,0.296,0.199);
    paint(0.14,0.21,0.25,0.64);
    box(-1.068,-0.204,-2.545,0.015,0.243,0.131);
    paint(0.64,0.67,0.66,0.71);
    box(-1.079,-0.215,-2.575,0.043,0.272,0.028);
    box(-1.079,-0.215,-2.424,0.043,0.272,0.028);
    paint(0.26,0.31,0.32,0.62);
    box(-1.077,-0.221,-2.566,0.059,0.033,0.164);
    box(-1.077,0.023,-2.566,0.059,0.034,0.164);
    paint(0.61,0.63,0.61,0.71);
    sweep(-1.017,0.026,-2.561,-1.003,0.026,-2.561,0.018,0.014,0,0,6);
    sweep(-1.017,-0.195,-2.411,-1.003,-0.195,-2.411,0.018,0.014,0,0,6);
    f32 bolt=hatch_lock_y();
    paint(0.57,0.62,0.63,0.71);
    box(-1.060,bolt-0.038,-2.547,0.048,0.076,0.132);
    paint(0.70,0.60,0.43,0.71);
    round_shell(-1.11,bolt,-2.48,-1.015,bolt,-2.48,0.082,0.082,0,0,16);
    paint(0.47,0.52,0.52,0.62);
    round_shell(-1.015,bolt,-2.48,-0.887,bolt,-2.48,0.082,0.082,0,0,20);
    paint(0.89,0.62,0.22,0.34);
    round_shell(-0.887,bolt,-2.48,-0.866,bolt,-2.48,0.082,0.090,0,0,16);
    round_shell(-0.866,bolt,-2.48,-0.821,bolt,-2.48,0.090,0.090,0,0,16);
    paint(0.57,0.61,0.61,0.71);
    round_shell(-0.821,bolt,-2.48,-0.795,bolt,-2.48,0.090,0.061,0,0,16);
    paint(0.16,0.22,0.25,0.62);
    sweep(-0.794,bolt,-2.48,-0.794,bolt,-2.48,0.061,0.0,0,0,16);
    paint(0.65,0.66,0.59,0.71);
    sweep(-0.792,bolt,-2.48,-0.782,bolt,-2.48,0.032,0.025,0,0,6);
    sweep(-0.782,bolt,-2.48,-0.782,bolt,-2.48,0.025,0.0,0,0,6);
    paint(0.17,0.23,0.25,0.62);
    box(-1.078,0.039,-2.521,0.106,0.081,0.100);
    paint(0.93,0.58,0.25,1.14);
    quad(-0.972,0.047,-2.428,-0.972,0.112,-2.428,-0.972,0.112,-2.514,-0.972,0.047,-2.514,0.92);
    paint(0.23,0.29,0.30,0.62);
    box(-1.05,-0.199,-2.387,0.077,0.081,0.038);
    if(alignment_stage==7){paint(0.27,1.0,0.57,0.97);}else{paint(1.0,0.55,0.23,0.97);};
    box(-0.971,-0.186,-2.381,0.008,0.053,0.029);
    paint(0.46,0.50,0.50,0.62);
    box(-1.265,-0.145,-2.887,0.125,0.138,0.110);
    box(-1.265,-0.145,-2.437,0.125,0.138,0.110);
    paint(0.78,0.49,0.17,0.34);
    round_shell(-1.131,-0.073,-2.82,-1.131,-0.073,-2.386,0.034,0.034,1,0,22);
};
f32(f32,f32,f32) lamp_field = fn(du,dv,dd){
    0.052/(0.109+du*du+dv*dv+dd*dd)
};
bool port_dynamic_only=false;
i32 port_finish=0;
f32 port_panel=1.0;
f32 port_shade=0.0;
unit(f32,f32,f32) port_vertex = fn(u,v,depth){
    f32 exposure=0.88;
    if(!port_dynamic_only && depth<0.10 && lit<0.8 && u*u+v*v<0.383){
        f32 bounce=lamp_field(u-0.364,v-0.288,depth+0.47)
                  +lamp_field(u+0.372,v+0.236,depth+0.47)
                  +lamp_field(u,v-0.65,depth-0.16)*0.55
                  +lamp_field(u,v+0.64,depth-0.16)*0.51;
        exposure=1.0+bounce;
    };
    f32 red=r;f32 green=g;f32 blue=b;
    if(port_finish==1){
        f32 edge=(u*u+v*v-0.38)*1.45;
        r=r*port_panel*(0.77+edge);
        g=g*port_panel*(0.84+edge);
        b=b*port_panel*(0.92+edge);
    };
    if(port_finish==2){
        f32 upper=lamp_field(u-0.365,v-0.286,depth+0.470);
        f32 lower=lamp_field(u+0.370,v+0.240,depth+0.473);
        f32 bounce=upper*1.25+lower*0.96;
        r=r*(0.69+bounce*3.65);g=g*(0.70+bounce*2.38);b=b*(0.74+bounce*1.05);
    };
    f32 c=material_scene.port_frame(3);f32 sn=material_scene.port_frame(4);
    pt(material_scene.port_frame(0)+u*c+depth*sn,material_scene.port_frame(1)+v,material_scene.port_frame(2)-u*sn+depth*c,if(port_shade<0.0){port_shade}else{exposure});
    r=red;g=green;b=blue;
};
unit(f32,f32,f32,f32,f32,f32,f32,f32,f32,f32,f32,f32) port_quad = fn(u0,v0,d0,u1,v1,d1,u2,v2,d2,u3,v3,d3){
    port_vertex(u0,v0,d0);port_vertex(u1,v1,d1);port_vertex(u2,v2,d2);
    port_vertex(u0,v0,d0);port_vertex(u2,v2,d2);port_vertex(u3,v3,d3);
};
unit(f32,f32,f32,f32,f32,f32) smooth_port_corner=fn(u,v,radius,depth,run,rise){
    f32 c=material_scene.port_frame(3);f32 sn=material_scene.port_frame(4);
    port_shade=packed_normal(run*u*c-rise*sn,run*v,-run*u*sn-rise*c);
    port_vertex(u*radius,v*radius,depth);
    port_shade=0.0;
};
unit(f32,f32,f32,f32,i32) port_skin = fn(r0,d0,r1,d1,i){
    if(i<20){
        f32 a0=0.2617994+core.sint_to_float<f32>(i)*0.3141592653589793;
        f32 a1=a0+0.3141592653589793;
        if(a0>4.6){a0=a0-6.28318531;};if(a1>4.6){a1=a1-6.28318531;};
        f32 ux=cw(a0);f32 uy=wave(a0);f32 wx=cw(a1);f32 wy=wave(a1);
        if(port_finish==1){
            port_panel=0.94;
            if(i==2||i==3||i==7||i==8||i==12||i==13||i==17||i==18){port_panel=1.12;};
        };
        if(r1==0.0){
            port_vertex(ux*r0,uy*r0,d0);port_vertex(wx*r0,wy*r0,d0);port_vertex(0.0,0.0,d1);
        }else{
            if(port_finish==1){
                f32 run=d1-d0;f32 rise=r1-r0;
                smooth_port_corner(ux,uy,r0,d0,run,rise);smooth_port_corner(wx,wy,r0,d0,run,rise);
                smooth_port_corner(wx,wy,r1,d1,run,rise);smooth_port_corner(ux,uy,r0,d0,run,rise);
                smooth_port_corner(wx,wy,r1,d1,run,rise);smooth_port_corner(ux,uy,r1,d1,run,rise);
            }else{
                port_quad(ux*r0,uy*r0,d0,wx*r0,wy*r0,d0,wx*r1,wy*r1,d1,ux*r1,uy*r1,d1);
            };
        };
        port_skin(r0,d0,r1,d1,i+1);
    };
};
unit(f32,f32,f32,f32,f32) port_plate = fn(cx,cy,w,h,d){
    port_quad(cx,cy,d,cx+w,cy,d,cx+w,cy+h,d,cx,cy+h,d);
};
unit(f32,f32,f32) port_lamp = fn(u,v,d){
    paint(0.18,0.14,0.105,0.65);port_plate(u-0.021,v-0.018,0.164,0.106,d);
    paint(0.92,0.54,0.17,0.64);port_plate(u-0.010,v-0.007,0.144,0.084,d+0.006);
    paint(1.0,0.78,0.40,0.99);port_plate(u,v,0.125,0.070,d+0.012);
};
unit(i32) port_fasteners = fn(k){
    if(k<6){
        f32 angle=0.40+core.sint_to_float<f32>(k)*1.04719755;
        if(angle>4.6){angle=angle-6.28318531;};
        f32 u=cw(angle)*0.743; f32 v=wave(angle)*0.743;
        paint(0.34,0.36,0.36,0.63);
        port_plate(u-0.026,v-0.019,0.052,0.038,0.160);
        paint(0.62,0.61,0.55,0.62);
        port_plate(u-0.015,v-0.010,0.030,0.020,0.164);
        port_fasteners(k+1);
    };
};
unit(f32,f32,f32,f32,f32,f32) port_bridge = fn(x0,x1,y0,y1,z0,z1){
    port_quad(x0,y0,z1,x1,y0,z1,x1,y1,z1,x0,y1,z1);
    port_quad(x0,y0,z0,x0,y0,z1,x0,y1,z1,x0,y1,z0);
    port_quad(x1,y0,z1,x1,y0,z0,x1,y1,z0,x1,y1,z1);
    port_quad(x0,y1,z1,x1,y1,z1,x1,y1,z0,x0,y1,z0);
};
unit() port_liner = fn {
    paint(0.30,0.31,0.28,0.62);port_skin(0.568,-0.338,0.535,-0.361,0);
    paint(0.55,0.49,0.36,0.63);port_skin(0.535,-0.361,0.514,-0.403,0);
    paint(0.19,0.20,0.19,0.62);port_skin(0.514,-0.403,0.566,-0.432,0);
    port_finish=2;
    paint(0.49,0.45,0.37,0.62);port_skin(0.473,-0.637,0.438,-0.590,0);
    paint(0.36,0.34,0.28,0.63);port_skin(0.438,-0.590,0.399,-0.590,0);
    paint(0.105,0.115,0.126,0.66);port_skin(0.399,-0.590,0.373,-0.635,0);
    paint(0.18,0.17,0.15,0.66);port_skin(0.373,-0.635,0.0,-0.635,0);
    paint(0.26,0.30,0.31,0.62);
    port_bridge(-0.278,-0.239,-0.244,0.238,-0.641,-0.558);
    port_bridge(0.239,0.278,-0.244,0.238,-0.641,-0.558);
    port_finish=0;
    paint(0.27,0.30,0.32,0.62);
    port_bridge(-0.239,-0.185,-0.461,-0.429,-0.570,0.041);
    port_bridge(0.185,0.239,-0.461,-0.429,-0.570,0.041);
    paint(0.49,0.46,0.40,0.64);
    port_quad(-0.225,-0.428,0.041,-0.197,-0.428,0.041,-0.197,-0.428,-0.57,-0.225,-0.428,-0.57);
    port_quad(0.197,-0.428,0.041,0.225,-0.428,0.041,0.225,-0.428,-0.57,0.197,-0.428,-0.57);
};
unit(u64) port_authored_lamp=fn(lane){
    port_lamp(material_scene.housing(lane,0),material_scene.housing(lane,1),material_scene.housing(lane,2));
};
unit() transfer_hatch = fn {
    paint(0.37,0.39,0.41,0.67);port_skin(0.91,-0.57,0.91,-0.045,0);
    port_finish=1;
    paint(0.57,0.60,0.61,0.62);port_skin(0.91,-0.045,0.79,0.158,0);
    paint(0.75,0.73,0.66,0.62);port_skin(0.79,0.158,0.64,0.168,0);
    port_finish=0;
    paint(0.12,0.16,0.19,0.62);port_skin(0.64,0.168,0.60,0.096,0);
    paint(0.28,0.24,0.19,0.63);port_skin(0.60,0.096,0.57,-0.65,0);
    paint(0.29,0.31,0.32,0.62);port_skin(0.57,-0.65,0.473,-0.637,0);
    paint(0.46,0.35,0.20,0.63);
    port_quad(-0.36,-0.463,0.034,0.36,-0.463,0.034,0.26,-0.454,-0.638,-0.26,-0.454,-0.638);
    paint(0.15,0.18,0.18,0.38);
    port_plate(-0.44,-0.422,-0.048,0.67,-0.48);
    port_plate(0.44,-0.422,0.048,0.67,-0.48);
    paint(0.66,0.42,0.18,0.34);
    port_plate(-0.098,0.659,0.195,0.026,0.165);
    port_plate(-0.098,-0.688,0.195,0.028,0.166);
    port_dynamic_only=true;port_liner();port_dynamic_only=false;
    port_fasteners(0);
    port_authored_lamp(0);port_authored_lamp(1);port_authored_lamp(2);port_authored_lamp(3);
    paint(0.14,0.15,0.15,0.64);port_plate(0.56,-0.285,0.12,0.29,0.171);
    paint(0.15,0.66,0.71,0.93);port_plate(0.586,-0.244,0.061,0.024,0.178);
    paint(0.30,0.28,0.25,0.65);
    port_plate(0.523,0.456,0.023,0.037,0.160);
    port_plate(0.591,0.346,0.025,0.029,0.160);
    port_plate(-0.381,0.623,0.039,0.016,0.160);
};
unit(i32,i32) catwalk_member=fn(row_id,member){
    station.CatwalkBox catwalk_shape=station.catwalk_box(row_id,member);
    box(catwalk_shape.x,catwalk_shape.y,catwalk_shape.z,catwalk_shape.u,catwalk_shape.v,catwalk_shape.w)
};
unit(i32) catwalk = fn(k) {
    if(k<3){
        f32 z=station.catwalk_z(k);
        paint(0.47,0.48,0.44,0.14);
        catwalk_member(k,0);
        catwalk_member(k,1);
        quad(-1.48,1.29,z,-1.40,1.29,z,-0.94,1.68,z-0.58,-1.02,1.68,z-0.58,0.80);
        paint(0.59,0.52,0.32,0.17);
        catwalk_member(k,2);
        paint(0.20,0.22,0.23,0.12);
        quad(-0.958,-1.24,z,-0.958,-1.08,z,-0.958,-1.08,z+0.11,-0.958,-1.24,z+0.11,0.75);
        catwalk(k+1);
    };
};
unit(f32) service_seam = fn(z){
    paint(0.29,0.33,0.35,0.62);
    box(-1.487,-0.89,z-0.055,0.049,1.65,0.159);
    paint(0.66,0.68,0.65,0.71);
    quad(-1.438,-0.85,z-0.036,-1.390,-0.85,z-0.016,-1.389,0.72,z-0.016,-1.440,0.72,z-0.036,0.87);
    quad(-1.389,-0.85,z-0.016,-1.389,-0.85,z+0.061,-1.389,0.72,z+0.061,-1.389,0.72,z-0.016,0.95);
    quad(-1.389,-0.85,z+0.061,-1.439,-0.85,z+0.083,-1.439,0.72,z+0.083,-1.389,0.72,z+0.061,0.77);
    paint(0.41,0.36,0.25,0.62);
    sweep(-1.391,0.578,z+0.023,-1.381,0.578,z+0.023,0.026,0.0,0,0,6);
    sweep(-1.391,-0.510,z+0.023,-1.381,-0.510,z+0.023,0.026,0.0,0,0,6);
};
unit(f32,f32,f32,f32,i32) pressure_bay=fn(low,high,a,far,k){
    f32 back=-1.531;f32 face=-1.484;
    f32 lo=low+0.054;f32 hi=high-0.046;
    f32 aa=a+0.052;f32 bb=far-0.054;
    paint(0.25,0.30,0.33,0.62);
    quad(back,low,a,back,low,far,face,lo,bb,face,lo,aa,0.82);
    quad(back,low,a,face,lo,aa,face,hi,aa,back,high,a,0.84);
    paint(0.54,0.57,0.55,0.62);
    quad(back,low,far,back,high,far,face,hi,bb,face,lo,bb,0.89);
    quad(back,high,a,face,hi,aa,face,hi,bb,back,high,far,0.92);
    if(k%3==0){paint(0.76,0.77,0.72,material_scene.pressure_skin());}else{
     if(k%3==1){paint(0.53,0.58,0.59,material_scene.pressure_skin());}else{paint(0.66,0.67,0.59,material_scene.pressure_skin());};
    };
    quad(face,lo,aa,face,hi,aa,face,hi,bb,face,lo,bb,0.93);
};
unit(f32,f32,i32,i32) pressure_bays=fn(low,high,k,n){
    if(k<n){
      f32 width=2.017/core.sint_to_float<f32>(n);
      f32 a=-3.958+core.sint_to_float<f32>(k)*width;
      f32 far=-3.958+core.sint_to_float<f32>(k+1)*width;
      i32 tint=if(n==4){1}else{0};
      pressure_bay(low,high,a,far,k+tint);
      pressure_bays(low,high,k+1,n);
    };
};
unit(f32,f32,i32) pressure_course = fn(low,high,n){
    paint(0.48,0.51,0.49,0.62);
    quad(-1.585,low,-4.16,-1.585,high,-4.16,-1.531,high,-3.958,-1.531,low,-3.958,0.89);
    pressure_bays(low,high,0,n);
    paint(0.44,0.50,0.51,0.62);
    quad(-1.531,low,-1.941,-1.531,high,-1.941,-1.585,high,-1.74,-1.585,low,-1.74,0.86);
};
unit() pressure_skin = fn {
    paint(0.24,0.28,0.30,0.64);
    quad(-1.546,-0.090,-3.96,-1.546,-0.061,-3.96,-1.546,-0.061,-1.94,-1.546,-0.090,-1.94,0.66);
    pressure_course(-0.76,-0.09,3);
    pressure_course(-0.061,0.96,4);
    paint(0.45,0.48,0.47,0.62);
    box(-1.554,-0.108,-4.16,0.034,0.066,0.169);
    box(-1.554,-0.108,-1.91,0.034,0.066,0.169);
    paint(0.48,0.39,0.24,0.62);
    sweep(-1.518,-0.072,-4.08,-1.515,-0.072,-4.08,0.019,0.0,0,0,6);
    sweep(-1.518,-0.072,-1.82,-1.515,-0.072,-1.82,0.019,0.0,0,0,6);
};
f32[8] avionics_y=[0.285,0.285,0.221,-0.224,-0.285,-0.285,-0.224,0.221];
f32[8] avionics_z=[-0.179,0.179,0.235,0.235,0.177,-0.177,-0.235,-0.235];
unit(f32,f32,f32,f32,i32) avionics_ring = fn(x0,x1,s0,s1,k){
    if(k<8){
        u64 i=core.int_extend<u64>(k);u64 j=core.int_extend<u64>((k+1)%8);
        f32 y=avionics_y[i]; f32 z=avionics_z[i];
        f32 v=avionics_y[j]; f32 w=avionics_z[j];
        if(s1==0.0){
            pt(x0,0.185+y*s0,-1.545+z*s0,0.88);pt(x0,0.185+v*s0,-1.545+w*s0,0.88);pt(x0,0.185,-1.545,0.88);
        }else{
            quad(x0,0.185+y*s0,-1.545+z*s0,x0,0.185+v*s0,-1.545+w*s0,
                 x1,0.185+v*s1,-1.545+w*s1,x1,0.185+y*s1,-1.545+z*s1,0.78);
        };
        avionics_ring(x0,x1,s0,s1,k+1);
    };
};
unit() avionics_module = fn {
    paint(0.35,0.40,0.41,0.66);
    avionics_ring(-1.50,-1.302,1.0,1.0,0);
    paint(0.62,0.64,0.60,0.64);
    avionics_ring(-1.302,-1.244,1.0,0.81,0);
    paint(0.18,0.25,0.27,0.66);
    avionics_ring(-1.244,-1.244,0.81,0.0,0);
    paint(0.24,0.91,0.81,0.96);
    box(-1.243,0.19,-1.63,0.012,0.055,0.18);
    paint(0.55,0.56,0.49,0.64);
    quad(-1.243,0.111,-1.677,-1.243,0.111,-1.617,-1.243,0.143,-1.617,-1.243,0.143,-1.677,0.78);
    quad(-1.243,0.111,-1.494,-1.243,0.111,-1.427,-1.243,0.143,-1.427,-1.243,0.143,-1.494,0.78);
};
unit(f32) hull_lap_joint = fn(z){
    paint(0.27,0.32,0.32,0.66);
    quad(-1.588,-1.22,z-0.046,-1.588,1.17,z-0.046,-1.548,1.23,z-0.018,-1.548,-1.28,z-0.018,0.78);
    paint(0.48,0.50,0.49,0.64);
    quad(-1.548,-1.28,z-0.018,-1.548,1.23,z-0.018,-1.548,1.23,z+0.040,-1.548,-1.28,z+0.040,0.88);
    paint(0.32,0.37,0.38,0.64);
    quad(-1.548,-1.28,z+0.040,-1.548,1.23,z+0.040,-1.589,1.17,z+0.071,-1.589,-1.22,z+0.071,0.72);
};
unit(f32,f32,f32,f32,f32,f32) ledger_face=fn(x0,y0,x1,y1,near,far){
    quad(x0,y0,near,x0,y0,far,x1,y1,far,x1,y1,near,0.88);
};
unit(f32,f32,i32) formed_service_span=fn(near,far,bay){
    paint(0.52,0.55,0.51,0.62);
    ledger_face(-1.56,1.26,-1.443,1.26,near,far);
    paint(0.77,0.74,0.61,0.62);
    ledger_face(-1.443,1.26,-1.400,1.222,near,far);
    paint(0.46,0.52,0.51,0.62);
    ledger_face(-1.400,1.222,-1.400,1.188,near,far);
    paint(0.24,0.28,0.30,0.64);
    ledger_face(-1.400,1.188,-1.447,1.170,near,far);
    if(bay==1){paint(0.40,0.43,0.43,0.62);}else{paint(0.19,0.24,0.28,0.64);};
    ledger_face(-1.447,1.170,-1.447,1.106,near,far);
    paint(0.50,0.48,0.40,0.62);
    ledger_face(-1.447,1.106,-1.400,1.077,near,far);
    paint(0.35,0.43,0.48,0.62);
    ledger_face(-1.400,1.077,-1.427,1.02,near,far);
    paint(0.20,0.26,0.29,0.62);
    ledger_face(-1.427,1.02,-1.56,1.02,near,far);
};
unit() main_service_ledger=fn {
    formed_service_span(-12.2,-8.68,0);
    formed_service_span(-8.68,-6.85,1);
    formed_service_span(-6.85,-4.96,0);
    formed_service_span(-4.96,-2.24,1);
    formed_service_span(-2.24,1.70,0);
};
unit() exterior_primary_shell = fn {
    f32 back=-3.33; f32 face=-1.59;
    f32 base=-1.83; f32 top=1.87; f32 aft=-13.0; f32 fore=1.80;
    paint(0.32,0.36,0.40,0.11);
    quad(back,base,aft,face,base,aft,face,top,aft,back,top,aft,0.78);
    quad(back,base,fore,back,top,fore,face,top,fore,face,base,fore,0.87);
    quad(back,base,aft,back,top,aft,back,top,fore,back,base,fore,0.61);
    quad(back,top,aft,face,top,aft,face,top,fore,back,top,fore,1.0);
    quad(back,base,aft,back,base,fore,face,base,fore,face,base,aft,0.57);
    paint(0.28,0.32,0.36,0.11);
    quad(face,base,aft,face,base,fore,face,0.084,fore,face,0.084,aft,0.69);
    paint(0.36,0.38,0.37,0.62);
    quad(face,0.084,aft,face,0.084,fore,-1.617,0.141,fore,-1.617,0.141,aft,0.80);
    paint(0.38,0.41,0.42,0.11);
    ledger_face(-1.617,0.141,-1.599,1.26,aft,fore);
    paint(0.27,0.34,0.38,0.62);
    ledger_face(-1.599,1.26,-1.585,1.322,aft,fore);
    paint(0.53,0.57,0.56,0.62);
    ledger_face(-1.585,1.322,-1.570,1.423,aft,fore);
    paint(0.50,0.55,0.55,0.62);
    ledger_face(-1.570,1.423,-1.583,1.757,aft,fore);
    paint(0.65,0.63,0.54,0.62);
    ledger_face(-1.583,1.757,face,top,aft,fore);
};

unit(i32) hull_mat=fn(m){
    if(m==0){paint(0.80,0.80,0.74,0.718);}else{if(m==1){paint(0.48,0.55,0.57,0.630);}else{
    if(m==2){paint(0.72,0.64,0.49,0.695);}else{if(m==3){paint(0.80,0.46,0.16,0.12);}else{
    if(m==4){paint(0.26,0.30,0.32,0.63);}else{if(m==5){paint(0.052,0.146,0.38,0.477);}else{
    if(m==6){paint(0.76,0.79,0.78,0.692);}else{if(m==8){paint(0.046,0.145,0.185,0.697);}else{if(m==10){paint(0.20,0.94,0.75,0.89);}else{paint(0.14,0.15,0.17,0.64);};};};};};};};};};
};
station.Part hull_piece=station.empty;
unit(f32,f32,f32,f32) hull_pt=fn(u,v,w,shade){
    i32 a=hull_piece.axis;
    pt(hull_piece.x+station.xx(a,u,w),hull_piece.y+station.yy(a,u,v,w),hull_piece.z+station.zz(a,u,v,w),shade);
};
unit(i32,i32) hull_sides=fn(i,n){
    if(i<n){
        station.RingPoint ring_a=station.hull_ring_point(i,n);station.RingPoint ring_b=station.hull_ring_point(i+1,n);
        f32 a0=ring_a.u*hull_piece.u;f32 a1=ring_a.v*hull_piece.v;
        f32 b0=ring_b.u*hull_piece.u;f32 bb=ring_b.v*hull_piece.v;
        f32 t=hull_piece.taper;f32 l=hull_piece.l;
        f32 shade=0.85;
        bool wing_under=hull_piece.finish==5&&n==4&&i==2;
        if(wing_under){paint(0.052,0.146,0.38,material_scene.wing_back());};
        hull_pt(a0,a1,0.0,shade);hull_pt(b0,bb,0.0,shade);hull_pt(b0*t,bb*t,l,shade);
        hull_pt(a0,a1,0.0,shade);hull_pt(b0*t,bb*t,l,shade);hull_pt(a0*t,a1*t,l,shade);
        if(wing_under){hull_mat(5);};
        hull_pt(0.0,0.0,0.0,shade);hull_pt(b0,bb,0.0,shade);hull_pt(a0,a1,0.0,shade);
        hull_pt(0.0,0.0,l,shade);hull_pt(a0*t,a1*t,l,shade);hull_pt(b0*t,bb*t,l,shade);
        hull_sides(i+1,n);
    };
};
unit(i32) hull_mesh=fn(i){if(i<station.total){
    hull_piece=station.at(i);hull_mat(hull_piece.finish);
    hull_sides(0,if(hull_piece.section==0){4}else{if(hull_piece.section==1){8}else{16}});hull_mesh(i+1);
};};
i32[3] site_job=[0,0,0];
i32 compute_job=0;
f32(i32) metres=fn(nt_i){core.sint_to_float<f32>(nt_i)*0.001};
compute.Hull(i32,i32) part=fn(nt_n,nt_i){
    compute.Hull nt_b=compute.hull_at(nt_n,nt_i,if(nt_n==2&&site_job[1]>0){1}else{0});
    if(nt_n==2&&nt_i==10&&!rock_relay.intact){compute.piece(0,0,0,0,0,0,0,0)}else{if(nt_n==2&&nt_i==14&&site_job[1]==2){compute.piece(nt_b.id,nt_b.style,nt_b.x,nt_b.y-95,nt_b.z,nt_b.hx,nt_b.hy,nt_b.hz)}else{if(nt_n==3&&nt_i==11&&site_job[2]==2){compute.piece(nt_b.id,nt_b.style,nt_b.x,nt_b.y-110,nt_b.z,nt_b.hx,nt_b.hy,nt_b.hz)}else{nt_b}}}
};
unit(i32,i32) compute_mesh=fn(nt_n,nt_i){
    if(nt_n<=3){if(nt_i<compute.count(nt_n)){
        compute.Hull nt_b=part(nt_n,nt_i);
        hull_mat(if(nt_b.style==8){5}else{if(nt_b.style>=4&&nt_b.style<=6){3}else{0}});
        if(nt_b.id!=0){box(metres(compute.center(nt_n)+nt_b.x-nt_b.hx),metres(nt_b.y-nt_b.hy),metres(nt_b.z-nt_b.hz),metres(2*nt_b.hx),metres(2*nt_b.hy),metres(2*nt_b.hz));};
        compute_mesh(nt_n,nt_i+1);
    }else{compute_mesh(nt_n+1,0);};};
};
bool hull_uploaded=false;
unit() hull_upload=fn{
    if(!hull_uploaded){
        station.build();count=0;hull_mesh(0);pressure_skin();airlock_pressure_face();
        indexed_full(0);count=0;compute_mesh(1,0);indexed_full(7);
        hull_uploaded=true;
    };
};

unit(i32) emit_actuator=fn(id){
    if(id==0){airlock();};
    if(id==1){suspended_cargo();};
    if(id==2){manipulator();};
    if(id==3){cargo_fixture();};
    if(id==4){alignment_console();};
};
unit(i32) measure_actuator=fn(id){
    u64 i=core.int_extend<u64>(id);
    i32 start=count;
    emit_actuator(id);
    motion_first[i]=start;motion_size[i]=count-start;
};
i32 HATCH_GEOMETRY=1;
i32 CARGO_GEOMETRY=2;
i32 ROBOT_GEOMETRY=4;
i32 LOCK_GEOMETRY=8;
i32 CONSOLE_GEOMETRY=16;
unit() eva_room = fn {
    hull_upload();count=0;
    exterior_primary_shell();
    hull_lap_joint(-1.28);hull_lap_joint(-0.47);hull_lap_joint(-4.74);hull_lap_joint(-5.86);
    blanket(3);station_fasteners(0);measure_actuator(0);catwalk(0);
    paint(0.40,0.44,0.43,0.13);
    box(-1.05,1.68,-5.48,0.078,0.096,3.48);
    box(-1.04,-1.22,-5.51,0.091,0.13,3.52);
    paint(0.61,0.30,0.11,0.15);
    sweep(-1.38,1.55,-1.81,-1.38,1.55,-4.58,0.026,0.026,1,0,12);
    sweep(-1.38,1.55,-4.58,-1.43,1.27,-5.16,0.026,0.025,1,0,12);
    sweep(-1.43,1.27,-5.16,-1.47,0.95,-5.77,0.025,0.025,1,0,12);
    paint(0.51,0.53,0.52,0.11);
    box(-1.48,-1.74,-12.2,0.24,0.18,13.9);
    main_service_ledger();
    paint(0.89,0.50,0.17,0.17);
    sweep(-1.46,-1.40,-11.9,-1.46,-1.40,1.9,0.047,0.047,1,0,12);
    sweep(-1.46,0.92,1.9,-1.46,0.92,-4.30,0.041,0.041,1,0,6);
    sweep(-1.46,0.92,-4.30,-1.41,0.89,-4.63,0.041,0.041,1,0,6);
    sweep(-1.41,0.89,-4.63,-1.29,0.71,-4.78,0.041,0.041,1,0,6);
    sweep(-1.29,0.71,-4.78,-1.24,0.65,-5.04,0.041,0.041,1,0,6);
    sweep(-1.24,0.65,-5.04,-1.27,0.61,-5.89,0.041,0.041,1,0,6);
    paint(0.24,0.32,0.36,0.62);
    sweep(-1.50,0.81,-3.24,-1.45,0.80,-4.43,0.031,0.031,1,0,6);
    sweep(-1.45,0.80,-4.43,-1.32,0.55,-4.94,0.031,0.031,1,0,6);
    sweep(-1.32,0.55,-4.94,-1.33,0.50,-5.91,0.031,0.031,1,0,6);
    paint(0.60,0.61,0.55,0.62);
    sweep(-1.465,0.922,-4.07,-1.465,0.922,-4.18,0.060,0.060,1,0,6);
    sweep(-1.252,0.646,-5.22,-1.255,0.642,-5.32,0.063,0.063,1,0,6);
    avionics_module();
    transfer_hatch();service_seam(-4.17);service_seam(-5.27);
    paint(0.53,0.52,0.49,0.105);
    sweep(-1.68,-0.85,-5.5,-0.30,-0.85,-5.5,0.09,0.09,0,0,12);
    paint(0.72,0.54,0.27,0.17);
    sweep(-1.59,-0.88,-5.38,-0.28,-0.88,-5.38,0.03,0.03,0,0,10);
    sweep(-1.59,-0.82,-5.38,-0.27,-0.82,-5.38,0.025,0.025,0,0,10);
    measure_actuator(1);measure_actuator(2);
    lock_support();
    traversal_rail(0);traversal_rail(1);traversal_rail(2);measure_actuator(3);measure_actuator(4);
    indexed_full(1);
};
bool(i32,i32) prepare_actuators=fn(mask,id){
    bool exact=true;
    if(id<5 && mask>0){
        if(mask%2!=0){
            u64 i=core.int_extend<u64>(id);
            count=motion_first[i];emit_actuator(id);
            exact=count-motion_first[i]==motion_size[i];
        };
        if(exact){exact=prepare_actuators(mask/2,id+1);};
    };
    exact
};
unit(i32,i32) upload_actuators=fn(mask,id){
    if(id<5 && mask>0){
        if(mask%2!=0){
            room_partial=id+1;
            u64 i=core.int_extend<u64>(id);
            packing.transmit(id+2,motion_base[i],motion_unique[i],motion_first[i],motion_size[i]);
        };
        upload_actuators(mask/2,id+1);
    };
};
unit(i32) publish_actuators=fn(mask){
    i32 previous=count;
    if(prepare_actuators(mask,0)){
        packing.start();pack_prepared(mask,0);
        upload_actuators(mask,0);room_partial=0;
    }
    else{eva_room();};
    count=previous;
};

f32 pilot_x=0.0;f32 pilot_y=0.0;f32 pilot_z=0.37;
f32 vx=0.0;f32 vy=0.0;f32 vz=0.0;
f32 yaw=0.0;f32 pitch=0.0;f32 timer=0.0;
bool vault_active=false;bool vault_route=false;bool vault_aborted=false;
f32 vault_progress=0.0;f32 vault_coast=0.0;
f32 vault_held_seconds=0.0;f32 vault_pending=0.0;f32 vault_y0=0.0;f32 vault_z0=0.0;
f32 vault_body_pitch0=0.0;f32 vault_look_pitch=0.0;f32 vault_look_yaw=0.0;f32 vault_body_yaw0=0.0;
f32 grip=0.0; f32 reach=0.0; f32 carry=0.0;f32 carry_y=0.0;f32 carry_z=0.0;
f32 dock_yaw=0.0; f32 dock_pitch=0.0;
f32 dock_vx=0.0; f32 dock_vy=0.0; f32 dock_vz=0.0;
f32 body_yaw=0.0; f32 body_pitch=0.0;
f32 hold_yaw=0.0;f32 hold_pitch=0.0;
f32 anchored_head_offset=0.0;
f32 prior_head_offset=0.0;
f64 forward_marker_x=0.0;
f64 forward_marker_y=0.0;
f64 forward_marker_opacity=1.0;
f64(i32) forward_marker=fn(lane){if(lane==0){forward_marker_x}else{if(lane==1){forward_marker_y}else{forward_marker_opacity}}};
f64(f64) marker_ease=fn(progress){progress*progress*(3.0-2.0*progress)};
f32 anchored_head_pitch=0.0;
f32 stick_x=0.0;f32 stick_forward=0.0;f32 stick_elevation=0.0;bool level_stick=false;
f32 thrust_x=0.0;f32 thrust_y=0.0;f32 thrust_z=0.0;
bool wall_contact=false;
bool atmosphere=false;
bool thermal_end=false;
f32 heat=0.0;
f32 heat_load=0.0;
f32 flow_x=0.0;f32 flow_y=0.0;f32 flow_z=-1.0;
f32 air_speed=0.0;
bool reentry_exercise=false;
f32 delta_v=20.0;
bool kit_ready=false;
bool compute_docked=false;
i32 mounted_site=0;
i32 route_seen=0;
bool berth_refilled=false;
f32 oxygen_seconds=600.0;
f32 rotation_x=0.0;f32 rotation_y=0.0;
unit(f32,f32) set_rotator = fn(x,y){rotation_x=limit(x,-1.0,1.0);rotation_y=limit(y,-1.0,1.0);};
f32 orbit_altitude=390000.0;
f32 orbit_warp=1.0;
f64 orbital_seconds=0.0;
i32 mode=0;i32 mark=0;i32 latch=0;
bool ready=false;
i32 deck=0;
bool external_arm=false;
unit(i32) select_arm = fn(has_mesh){external_arm=has_mesh==1;mesh_deck=-1;};
f32 mesh_x=999.0; f32 mesh_y=999.0; f32 mesh_z=999.0; f32 mesh_grip=999.0; i32 mesh_deck=-1;
f32(f32,f32,f32) limit = fn(a,b1,c) { if(a<b1){b1}else{if(a>c){c}else{a}} };
f32(f32) wrap_yaw = fn(a){if(a>3.14159265){a-6.28318531}else{if(a< -3.14159265){a+6.28318531}else{a}}};
f32(f32) sine = fn(a){wave(a)};
f32(f32) cosine = fn(a){cw(a)};
unit(f32,f32) set_thrust = fn(x,forward){stick_x=limit(x,-1.0,1.0);stick_forward=limit(forward,-1.0,1.0);stick_elevation=0.0;level_stick=false;};
f32 contact_t=2.0;
i32 contact_axis=0;
f32 contact_face=0.0;
f32 trace_x=0.0;f32 trace_y=0.0;f32 trace_z=0.0;
f32 trace_vx=0.0;f32 trace_vy=0.0;f32 trace_vz=0.0;
bool(f32,f32,f32) between = fn(x,lo,hi){x>=lo && x<=hi};
unit(f32,f32,f32,f32,f32,f32,f32,f32,f32,f32,f32,f32,i32) test_face = fn(p,v,f, a0,av,alo,ahi, b0,bv,blo,bhi,d,k){
    f32 t=(f-p)/v;
    if(t>=0.0 && t<=d && t<contact_t && between(a0+av*t,alo,ahi) && between(b0+bv*t,blo,bhi)){
        contact_t=t;contact_axis=k;contact_face=f;
    };
};
unit(f32,f32,f32,f32,f32,f32,f32) collide_box = fn(x0,x1,y0,y1,z0,z1,d){
    if(trace_vx>0.0 && trace_x<=x0){test_face(trace_x,trace_vx,x0,trace_y,trace_vy,y0,y1,trace_z,trace_vz,z0,z1,d,1);};
    if(trace_vx<0.0 && trace_x>=x1){test_face(trace_x,trace_vx,x1,trace_y,trace_vy,y0,y1,trace_z,trace_vz,z0,z1,d,1);};
    if(trace_vy>0.0 && trace_y<=y0){test_face(trace_y,trace_vy,y0,trace_x,trace_vx,x0,x1,trace_z,trace_vz,z0,z1,d,2);};
    if(trace_vy<0.0 && trace_y>=y1){test_face(trace_y,trace_vy,y1,trace_x,trace_vx,x0,x1,trace_z,trace_vz,z0,z1,d,2);};
    if(trace_vz>0.0 && trace_z<=z0){test_face(trace_z,trace_vz,z0,trace_x,trace_vx,x0,x1,trace_y,trace_vy,y0,y1,d,3);};
    if(trace_vz<0.0 && trace_z>=z1){test_face(trace_z,trace_vz,z1,trace_x,trace_vx,x0,x1,trace_y,trace_vy,y0,y1,d,3);};
};

f32 hull_nx=0.0;f32 hull_ny=0.0;f32 hull_nz=0.0;
f32 hit_enter=0.0;f32 hit_exit=0.0;
f32 hit_nx=0.0;f32 hit_ny=0.0;f32 hit_nz=0.0;
f32 piece_hx=0.0;f32 piece_hy=0.0;f32 piece_hz=0.0;
unit(f32,f32,f32,f32) hull_plane=fn(u,v,w,bound){
    f32 norm=core.float_trunc<f32>(scaled_root(core.float_extend<f64>(u*u+v*v+w*w),1.0));
    i32 a=hull_piece.axis;
    f32 x=station.xx(a,u,w);f32 y=station.yy(a,u,v,w);f32 z=station.zz(a,u,v,w);
    f32 gap=bound+0.18*norm-(x*piece_hx+y*piece_hy+z*piece_hz);
    f32 speed=x*trace_vx+y*trace_vy+z*trace_vz;
    if(speed< -0.0000001){
        f32 t=gap/speed;
        if(t>hit_enter){hit_enter=t;hit_nx=x/norm;hit_ny=y/norm;hit_nz=z/norm;};
    }else{if(speed>0.0000001){
        f32 t=gap/speed;if(t<hit_exit){hit_exit=t;};
    }else{if(gap<0.0){hit_exit= -1.0;};};};
};
unit(f32,f32,f32,f32,f32,f32,f32) hull_part_hit=fn(d,ax,ay,az,bx,by,bz){
    i32 a=hull_piece.axis;f32 half=hull_piece.l*0.5;
    f32 x=hull_piece.x;f32 y=hull_piece.y;f32 z=hull_piece.z;
    f32 cx=x+station.xx(a,0.0,half);f32 cy=y+station.yy(a,0.0,0.0,half);f32 cz=z+station.zz(a,0.0,0.0,half);
    f32 t=if(hull_piece.taper>1.0){hull_piece.taper}else{1.0};
    f32 u=hull_piece.u*t;f32 v=hull_piece.v*t;
    f32 ex=abs_cell(station.xx(a,u,0.0))+abs_cell(station.xx(a,0.0,0.0))+abs_cell(station.xx(a,0.0,half))+0.24;
    f32 ey=abs_cell(station.yy(a,u,0.0,0.0))+abs_cell(station.yy(a,0.0,v,0.0))+abs_cell(station.yy(a,0.0,0.0,half))+0.24;
    f32 ez=abs_cell(station.zz(a,u,0.0,0.0))+abs_cell(station.zz(a,0.0,v,0.0))+abs_cell(station.zz(a,0.0,0.0,half))+0.24;
    if(abs_cell(ax-cx)<=ex+bx && abs_cell(ay-cy)<=ey+by && abs_cell(az-cz)<=ez+bz){
        piece_hx=trace_x-x;piece_hy=trace_y-y;piece_hz=trace_z-z;hit_enter= -0.000001;hit_exit=d;
        f32 pu=1.0/hull_piece.u;f32 pv=1.0/hull_piece.v;f32 slope=(1.0-hull_piece.taper)/hull_piece.l;
        hull_plane(0.0,0.0,-1.0,0.0);hull_plane(0.0,0.0,1.0,hull_piece.l);
        hull_plane(pu,0.0,slope,1.0);hull_plane(-pu,0.0,slope,1.0);
        hull_plane(0.0,pv,slope,1.0);hull_plane(0.0,-pv,slope,1.0);
        if(hull_piece.section!=0){
            f32 a1=0.70710678*pu;f32 b1=0.70710678*pv;
            if(hull_piece.section==2){
            f32 ca=0.92387953*pu;f32 sa=0.38268343*pv;
            f32 cb=0.38268343*pu;f32 sb=0.92387953*pv;
            hull_plane(ca,sa,slope,1.0);hull_plane(-ca,sa,slope,1.0);hull_plane(ca,-sa,slope,1.0);hull_plane(-ca,-sa,slope,1.0);
            hull_plane(cb,sb,slope,1.0);hull_plane(-cb,sb,slope,1.0);hull_plane(cb,-sb,slope,1.0);hull_plane(-cb,-sb,slope,1.0);
            };
            hull_plane(a1,b1,slope,1.0);hull_plane(-a1,b1,slope,1.0);hull_plane(a1,-b1,slope,1.0);hull_plane(-a1,-b1,slope,1.0);
        };
        if(hit_enter>=0.0 && hit_enter<=hit_exit && hit_enter<contact_t){
            contact_t=hit_enter;contact_axis=4;hull_nx=hit_nx;hull_ny=hit_ny;hull_nz=hit_nz;
        };
    };
};
unit(i32,f32,f32,f32,f32,f32,f32,f32) hull_trace=fn(i,d,x,y,z,dx,dy,dz){if(i<station.total){
    hull_piece=station.at(i);hull_part_hit(d,x,y,z,dx,dy,dz);hull_trace(i+1,d,x,y,z,dx,dy,dz);
};};

unit(i32,i32,f32) compute_trace=fn(nt_n,nt_i,nt_d){
    if(nt_n<=3){if(nt_i<compute.count(nt_n)){
        compute.Hull nt_b=part(nt_n,nt_i);i32 nt_x=compute.center(nt_n)+nt_b.x;
        if(nt_b.id!=0){collide_box(metres(nt_x-nt_b.hx),metres(nt_x+nt_b.hx),metres(nt_b.y-nt_b.hy),metres(nt_b.y+nt_b.hy),metres(nt_b.z-nt_b.hz),metres(nt_b.z+nt_b.hz),nt_d);};
        compute_trace(nt_n,nt_i+1,nt_d);
    }else{compute_trace(nt_n+1,0,nt_d);};};
};
unit(f32) exterior_surfaces = fn(d){
    contact_t=d+1.0;contact_axis=0;
    collide_box(-3.53,-1.37,-2.03,2.07,-13.2,2.00,d);
    collide_box(-1.39,-0.87,-1.02,1.01,-3.43,-1.73,d);
    collide_box(-1.69,-0.68,-1.32,-0.98,-3.47,-1.87,d);
    collide_box(-1.73,-0.76,1.48,1.98,-5.69,-1.81,d);
    collide_box(0.55,1.76,-0.92,0.41,-5.38,-4.68,d);
    collide_box(0.00,2.40,-1.01,1.19,-7.36,-6.34,d);
    collide_box(-0.83,0.52,-1.04,-0.29,-5.83,-5.18,d);
    f32 x=trace_vx*d*0.5;f32 y=trace_vy*d*0.5;f32 z=trace_vz*d*0.5;
    hull_trace(0,d,trace_x+x,trace_y+y,trace_z+z,abs_cell(x),abs_cell(y),abs_cell(z));
    compute_trace(1,0,d);
};
f32(f32,f32,f32,f32,f32,f32) camera_clip = fn(ax,ay,az,bx,by,bz){
    trace_x=ax;trace_y=ay;trace_z=az;
    trace_vx=bx-ax;trace_vy=by-ay;trace_vz=bz-az;
    exterior_surfaces(1.0);
    f32 rail=core.float_trunc<f32>(eva_contact.camera_rail_time(core.float_extend<f64>(ax),core.float_extend<f64>(ay),core.float_extend<f64>(az),
        core.float_extend<f64>(bx),core.float_extend<f64>(by),core.float_extend<f64>(bz)));
    f32 t=if(contact_axis!=0&&contact_t<rail){contact_t}else{rail};
    if(t<=1.0){limit(t-0.04,0.0,1.0)}else{1.0}
};
eva_contact.Hit(i32,avatar_kinematics.Axes,avatar_kinematics.Vec,avatar_kinematics.Vec,f64,eva_contact.Hit)
power_sweep=fn(i,axes,pos,v,dt,best){
    if(i==compute.count(3)){best}else{
        compute.Hull part0=part(3,i);
        if(part0.id!=0){
            station.Part box0=compute_contact_box(part0);
            eva_contact.Hit test=eva_contact.sweep_box(box0,0,axes,pos,v,dt,best);
            power_sweep(i+1,axes,pos,v,dt,test)
        }else{power_sweep(i+1,axes,pos,v,dt,best)}
    }
};
station.Part(compute.Hull) compute_contact_box=fn(p0){
    station.Part box0=station.empty;
    box0.x=metres(compute.center(3)+p0.x);box0.y=metres(p0.y);box0.z=metres(p0.z-p0.hz);
    box0.u=metres(p0.hx);box0.v=metres(p0.hy);box0.l=metres(2*p0.hz);box0
};
bool(i32,avatar_kinematics.Vec,f64,f64,f64,f64) power_turn=fn(i,pos,heading,tilt,dy,dp){
    if(i==compute.count(3)){true}else{
        compute.Hull part0=part(3,i);
        station.Part box0=compute_contact_box(part0);
        (part0.id==0||eva_contact.box_turn(box0,pos,heading,tilt,dy,dp,4))
            &&power_turn(i+1,pos,heading,tilt,dy,dp)
    }
};
bool(f32,f32,f32) near_power=fn(x,y,z){x>277.0&&x<297.0&&y> -5.0&&y<5.0&&z> -4.0&&z<4.0};
bool(f32,f32) power_turn_clear=fn(dy,dp){
    !kit_ready||!near_power(pilot_x,pilot_y,pilot_z)||(dy==0.0&&dp==0.0)
      ||power_turn(0,avatar_kinematics.v(core.float_extend<f64>(pilot_x),core.float_extend<f64>(pilot_y),core.float_extend<f64>(pilot_z)),
          core.float_extend<f64>(body_yaw),core.float_extend<f64>(body_pitch),core.float_extend<f64>(dy),core.float_extend<f64>(dp))
};
unit(f32,i32) exterior_sweep = fn(d, budget){
    trace_x=pilot_x;trace_y=pilot_y;trace_z=pilot_z;
    trace_vx=vx;trace_vy=vy;trace_vz=vz;
    exterior_surfaces(d);
    i32 released_rail=if(mode==3&&alignment_stage==0&&station_leg<2&&grip>0.0
        &&abs_cell(pilot_z-rail_depth(station_leg))<0.9){station_leg}else{-1};
    eva_contact.Hit old_solid=eva_contact.station_sweep(pilot_x,pilot_y,pilot_z,vx,vy,vz,body_yaw,body_pitch,d,released_rail);
    eva_contact.Hit solid=if(kit_ready&&(near_power(pilot_x,pilot_y,pilot_z)||near_power(pilot_x+vx*d,pilot_y+vy*d,pilot_z+vz*d))){
        power_sweep(0,avatar_kinematics.facing(core.float_extend<f64>(body_yaw),core.float_extend<f64>(body_pitch)),
            avatar_kinematics.v(core.float_extend<f64>(pilot_x),core.float_extend<f64>(pilot_y),core.float_extend<f64>(pilot_z)),
            avatar_kinematics.v(core.float_extend<f64>(vx),core.float_extend<f64>(vy),core.float_extend<f64>(vz)),
            core.float_extend<f64>(d),old_solid)
    }else{old_solid};
    if(solid.active&&core.float_trunc<f32>(solid.time)<contact_t){
        contact_t=core.float_trunc<f32>(solid.time);contact_axis=5;
    };
    f32 moved=if(contact_axis==0){d}else{contact_t};
    pilot_x=pilot_x+vx*moved;pilot_y=pilot_y+vy*moved;pilot_z=pilot_z+vz*moved;
    if(contact_axis!=0){
        wall_contact=true;
        if(contact_axis==1){pilot_x=contact_face;vx=0.0;};
        if(contact_axis==2){pilot_y=contact_face;vy=0.0;};
        if(contact_axis==3){pilot_z=contact_face;vz=0.0;};
        if(contact_axis==5){
            f32 nx=core.float_trunc<f32>(solid.normal.x);
            f32 ny=core.float_trunc<f32>(solid.normal.y);
            f32 nz=core.float_trunc<f32>(solid.normal.z);
            f32 normal=vx*nx+vy*ny+vz*nz;
            if(normal<0.0){
                f32 bounce=if(normal< -0.085){-normal*0.26}else{0.0};
                vx=(vx-normal*nx)*0.98+bounce*nx;
                vy=(vy-normal*ny)*0.98+bounce*ny;
                vz=(vz-normal*nz)*0.98+bounce*nz;
                pilot_x=pilot_x+0.0005*nx;pilot_y=pilot_y+0.0005*ny;pilot_z=pilot_z+0.0005*nz;
            };
        };
        if(contact_axis==4){
            f32 normal=vx*hull_nx+vy*hull_ny+vz*hull_nz;
            vx=vx-normal*hull_nx;vy=vy-normal*hull_ny;vz=vz-normal*hull_nz;
            pilot_x=pilot_x+0.0001*hull_nx;pilot_y=pilot_y+0.0001*hull_ny;pilot_z=pilot_z+0.0001*hull_nz;
        };
        if(budget>0 && moved<d){exterior_sweep(d-moved,budget-1);};
    };
};
unit(f32) flight_move = fn(d){
    if(deck==1){exterior_sweep(d,2);}else{
        f32 nx=pilot_x+vx*d;f32 ny=pilot_y+vy*d;f32 nz=pilot_z+vz*d;
        pilot_x=limit(nx,-1.39,1.51);pilot_y=limit(ny,-1.09,1.02);pilot_z=limit(nz,-9.34,1.63);
        if(nx!=pilot_x){vx=0.0;wall_contact=true;};
        if(ny!=pilot_y){vy=0.0;wall_contact=true;};
        if(nz!=pilot_z){vz=0.0;wall_contact=true;};
    };
};
f32(i32,i32,i32) axis = fn(m,p,n) {(if((m&p)!=0){1.0}else{0.0})-(if((m&n)!=0){1.0}else{0.0})};
f64(f64,f64) inv_three = fn(q,h){if(q>4.0){inv_three(q*0.25,h*0.125)}else{
    f64 u=1.55-0.25*q;
    u=u*(1.5-0.5*q*u*u);u=u*(1.5-0.5*q*u*u);u=u*(1.5-0.5*q*u*u);
    u=u*(1.5-0.5*q*u*u);u=u*(1.5-0.5*q*u*u);u=u*(1.5-0.5*q*u*u);
    u=u*(1.5-0.5*q*u*u);u=u*(1.5-0.5*q*u*u);u=u*(1.5-0.5*q*u*u);
    h*u*u*u
}};
unit(f32) orbital_gravity = fn(d){
    f64 ox=core.float_extend<f64>(pilot_x)*0.0000001479071143321994;
    f64 oy=1.0+core.float_extend<f64>(pilot_y)*0.0000001479071143321994;
    f64 oz=core.float_extend<f64>(pilot_z)*0.0000001479071143321994;
    f64 radius_sq=ox*ox+oy*oy+oz*oz;
    f64 ratio=inv_three(radius_sq,1.0);
    f64 drift_d=core.float_extend<f64>(d);
    f64 gy=8.719988332817303*(1.0-ratio)*oy-0.002271341727981462*core.float_extend<f64>(vz);
    f64 gz=8.719988332817303*(1.0-ratio)*oz+0.002271341727981462*core.float_extend<f64>(vy);
    vx=vx+core.float_trunc<f32>(-8.719988332817303*ratio*ox*drift_d);
    vy=vy+core.float_trunc<f32>(gy*drift_d);
    vz=vz+core.float_trunc<f32>(gz*drift_d);
};
f64(f64,f64) scaled_root = fn(q,scale){if(q==0.0){0.0}else{if(q<0.25){scaled_root(q*4.0,scale*0.5)}else{if(q>4.0){scaled_root(q*0.25,scale*2.0)}else{
    f64 root=(q+1.0)*0.5;
    root=(root+q/root)*0.5;root=(root+q/root)*0.5;root=(root+q/root)*0.5;
    root=(root+q/root)*0.5;root=(root+q/root)*0.5;
    root*scale
}}}};
unit() measure_altitude = fn {
    f64 rx=core.float_extend<f64>(pilot_x);
    f64 ry=6761000.0+core.float_extend<f64>(pilot_y);
    f64 rz=core.float_extend<f64>(pilot_z);
    f64 q=(rx*rx+ry*ry+rz*rz)*0.000000000000021876514470;
    f64 radius_now=scaled_root(q,6761000.0);
    orbit_altitude=core.float_trunc<f32>(radius_now-6371000.0);
    if(orbit_altitude<=120000.0){atmosphere=true;orbit_warp=1.0;};
};
f32(i32) entry_flow=fn(field){
    if(field==0){flow_x}else{if(field==1){flow_y}else{if(field==2){flow_z}else{
        if(field==3){heat}else{if(field==4){heat_load}else{air_speed}}
    }}}
};
f32(f32) upper_air_density=fn(altitude){
    f32 h=limit(120000.0-altitude,0.0,75000.0);
    f32 expansion=1.0+h*0.000002297794;
    expansion=expansion*expansion;expansion=expansion*expansion;expansion=expansion*expansion;expansion=expansion*expansion;expansion=expansion*expansion;expansion=expansion*expansion;
    0.0000000235*expansion
};
unit(f32) descend_atmosphere=fn(d){
    f32 air_vx=vx;
    f32 air_vy=vy+0.0010627497*pilot_z;
    f32 air_vz=vz-0.0010627497*(6761000.0+pilot_y);
    f32 speed_sq=air_vx*air_vx+air_vy*air_vy+air_vz*air_vz;
    air_speed=core.float_trunc<f32>(scaled_root(core.float_extend<f64>(speed_sq),1.0));
    if(air_speed>1.0){
        flow_x=air_vx/air_speed;flow_y=air_vy/air_speed;flow_z=air_vz/air_speed;
        f32 rho=upper_air_density(orbit_altitude);
        f32 drag=0.0028*rho*air_speed;
        f32 ratio=air_speed/7000.0;
        f32 thermal=core.float_trunc<f32>(scaled_root(core.float_extend<f64>(rho)*1000000.0,1.0))*ratio*ratio*ratio;
        heat=limit((thermal-0.59)*0.48,0.0,1.0);
        heat_load=limit(heat_load+limit(thermal-0.61,0.0,16.0)*d*0.0041,0.0,1.0);
        orbital_gravity(d);
        f32 resistance=limit(drag*d,0.0,0.08);
        vx=vx-air_vx*resistance;vy=vy-air_vy*resistance;vz=vz-air_vz*resistance;
        pilot_x=pilot_x+vx*d;pilot_y=pilot_y+vy*d;pilot_z=pilot_z+vz*d;
        orbital_seconds=orbital_seconds+core.float_extend<f64>(d);measure_altitude();
        thermal_end=heat_load>=1.0;
    };
};
unit() reset = fn {
    present_history=false;
    anchored_head_offset=0.0;prior_head_offset=0.0;anchored_head_pitch=0.0;
    forward_marker_handoff=false;
    if(deck==0){third_person=false;chase_blend=0.0;};
    pilot_x=0.0; pilot_y=0.0; pilot_z=0.37;vx=0.0;vy=0.0;vz=0.0;yaw=if(deck==0){0.13}else{-0.03};pitch=if(deck==0){-0.035}else{-0.095};timer=0.0;
    if(reentry_exercise){
        pilot_y=-130000.0;vz=-161.43300;pitch=-0.40;yaw=-0.25;
    };
    delta_v=20.0;oxygen_seconds=600.0;kit_ready=false;compute_docked=false;mounted_site=0;route_seen=0;berth_refilled=false;if(compute_job>0||!rock_relay.intact){hull_uploaded=false;};rock_live=false;rock_hold=0.0;rock_armed=false;rock_clock=0.0;rock_carry=0.0;rock_events=0;rock_reach=0.0;rock_impulse=0.0;rock_just_braced=false;rock_brace_notice=0.0;rock_brace_load=0.0;
rock_round=0;rock_ambient=false;rock_cooling_passed=false;
rock_event_serial=0;rock_grab_serial=0;rock_grab_strength=0.0;rock_electric_serial=0;
rock_feed_open=false;rock_feed_powered=true;rock_feed_attached=false;rock_electric_clock=0.0;rock_electric_force=0.0;rock_relay.intact=true;rock_relay.event=0;site_job=[0,0,0];compute_job=0;orbital_seconds=0.0;set_rotator(0.0,0.0);
    thermal_end=false;heat=0.0;heat_load=0.0;flow_x=0.0;flow_y=0.0;flow_z=-1.0;air_speed=0.0;
    atmosphere=false;orbit_altitude=if(reentry_exercise){260000.0}else{390000.0};orbit_warp=1.0;body_yaw=yaw;body_pitch=pitch;hold_yaw=yaw;hold_pitch=pitch;set_thrust(0.0,0.0);stick_elevation=0.0;thrust_x=0.0;thrust_y=0.0;thrust_z=0.0;wall_contact=false;
    mode=0;mark=0;grip=0.0;reach=0.0;carry=0.0;latch=0;station_leg=0;route_leg=0;
    vault_active=false;vault_route=false;vault_aborted=false;vault_progress=0.0;vault_coast=0.0;vault_held_seconds=0.0;vault_pending=0.0;
    if(cargo_locked||lock_pose>0){cargo_locked=false;ready=false;};
    lock_kind=0;lock_pose=0;lock_clock=0.0;
    alignment_stage=0;seat_clock=0.0;seat_pose=0;transfer_clock=0.0;transfer_pose=0;
};
unit(i32) select_deck = fn(which){
    i32 choice=if(which==1){1}else{0};
    if(deck!=choice){deck=choice;ready=false;};
    reentry_exercise=false;reset();
};
unit() select_reentry = fn {
    if(deck!=1){deck=1;ready=false;};
    reentry_exercise=true;reset();
};
unit() glove = fn {
    count=0;
    f32 hx=pilot_x+0.49+(0.605-pilot_x-0.49)*grip;
    f32 hy=pilot_y-0.53+(-0.268-pilot_y+0.53)*grip;
    f32 hz=pilot_z-0.64+(-1.91-pilot_z+0.64)*grip;
    paint(0.24,0.31,0.34,0.0);
    box(hx-0.055,hy-0.27,hz+0.124,0.19,0.22,0.40);
    paint(0.37,0.47,0.49,0.0);
    box(hx-0.064,hy-0.22,hz+0.14,0.19,0.16,0.075);
    paint(0.51,0.68,0.68,0.0);
    box(hx-0.054,hy-0.20,hz+0.215,0.18,0.14,0.055);
    paint(0.68,0.75,0.72,0.0);
    box(hx-0.034,hy-0.09,hz-0.112,0.167,0.155,0.27);
    paint(0.25,0.37,0.41,0.0);
    box(hx-0.027,hy-0.054,hz+0.06,0.123,0.12,0.12);
    paint(0.43,0.89,0.84,0.65);
    box(hx-0.013,hy+0.067,hz+0.083,0.093,0.016,0.072);
    paint(0.79,0.79,0.65,0.0);
    box(hx-0.093,hy-0.05,hz-0.176,0.085,0.16,0.145);
    box(hx+0.008,hy+0.04,hz-0.215,0.038,0.12-grip*0.035,0.119);
    box(hx+0.056,hy+0.042,hz-0.239,0.038,0.135-grip*0.043,0.135);
    box(hx+0.104,hy+0.039,hz-0.223,0.037,0.123-grip*0.041,0.13);
    box(hx+0.151,hy+0.031,hz-0.195,0.031,0.101-grip*0.037,0.109);
    if(grip>0.7){
        paint(0.76,0.77,0.64,0.0);
        box(hx+0.051,hy+0.055,hz-0.205,0.18,0.048,0.029);
        box(hx+0.055,hy+0.055,hz-0.160,0.18,0.047,0.029);
        box(hx+0.054,hy+0.054,hz-0.115,0.17,0.044,0.028);
        box(hx+0.05,hy+0.053,hz-0.071,0.16,0.041,0.026);
    };
    unsafe { host.hands(core.pointer_cast<*?u8>(&?mesh[0][0][0][0][0]),count*8); };
};
unit(f32,f32,f32,f32,f32,f32,f32,f32,f32,i32) phalanx = fn(cx,cy,cz,ry,rz,q0,q1,rad,thickness,n){
    if(n<8){
        f32 t0=core.sint_to_float<f32>(n)*0.78539816;
        f32 t1=core.sint_to_float<f32>(n+1)*0.78539816;
        if(t0>4.6){t0=t0-6.28318531;};if(t1>4.6){t1=t1-6.28318531;};
        f32 a0=cw(q0);f32 b0=wave(q0);f32 a1=cw(q1);f32 b1=wave(q1);
        f32 u0=rad+cw(t0)*thickness;f32 u1=rad+cw(t1)*thickness;
        quad(cx+wave(t0)*thickness,cy+ry*a0*u0,cz+rz*b0*u0,
             cx+wave(t1)*thickness,cy+ry*a0*u1,cz+rz*b0*u1,
             cx+wave(t1)*thickness,cy+ry*a1*u1,cz+rz*b1*u1,
             cx+wave(t0)*thickness,cy+ry*a1*u0,cz+rz*b1*u0,0.84);
        phalanx(cx,cy,cz,ry,rz,q0,q1,rad,thickness,n+1);
    };
};
unit(f32,f32,f32,i32) glove_fingers = fn(px,py,pz,finger){
    if(finger<4){
        f32 digit=core.sint_to_float<f32>(finger);
        f32 xx=px+digit*0.051;
        f32 distal=-0.69+digit*0.09+0.64*(1.0-grip);
        f32 thick=0.024-digit*0.0011;
        paint(0.56,0.55,0.49,0.18);
        phalanx(xx,py,pz,1.0,1.0,1.18,0.72,0.119,thick,0);
        paint(0.19,0.21,0.20,0.14);
        phalanx(xx,py,pz,1.0,1.0,0.72,0.50,0.119,thick*0.95,0);
        paint(0.66,0.64,0.57,0.18);
        phalanx(xx,py,pz,1.0,1.0,0.50,0.16,0.114,thick,0);
        paint(0.18,0.19,0.18,0.14);
        phalanx(xx,py,pz,1.0,1.0,0.16,-0.01,0.113,thick*0.93,0);
        paint(0.46,0.45,0.40,0.19);
        phalanx(xx,py,pz,1.0,1.0,-0.01,distal,0.108,thick*0.84,0);
        glove_fingers(px,py,pz,finger+1);
    };
};
unit() eva_glove = fn {
    count=0;
    f32 px=pilot_x-0.23+(arm_x()-pilot_x+0.23)*grip;
    f32 py=pilot_y-0.40+(arm_y()-pilot_y+0.40)*grip;
    f32 pz=pilot_z-0.80+(arm_z()-pilot_z+0.80)*grip;
    f32 shoulder_x=pilot_x-0.37;
    f32 shoulder_y=pilot_y-0.63;
    f32 shoulder_z=pilot_z-0.17;
    paint(0.74,0.71,0.64,0.18);
    sweep(shoulder_x,shoulder_y,shoulder_z,px+0.06,py-0.094,pz+0.31,0.183,0.105,1,0,22);
    paint(0.89,0.37,0.10,0.32);
    sweep(px+0.051,py-0.118,pz+0.48,px+0.063,py-0.113,pz+0.43,0.116,0.113,1,0,22);
    paint(0.40,0.41,0.38,0.62);
    sweep(px+0.056,py-0.085,pz+0.31,px+0.067,py-0.086,pz+0.245,0.113,0.105,1,0,22);
    paint(0.15,0.17,0.17,0.14);
    sweep(px+0.066,py-0.084,pz+0.245,px+0.067,py-0.032,pz+0.171,0.092,0.089,1,0,20);
    paint(0.61,0.59,0.53,0.18);
    sweep(px+0.067,py-0.036,pz+0.20,px+0.078,py+0.012,pz+0.105,0.088,0.103,1,0,20);
    sweep(px+0.078,py+0.012,pz+0.105,px+0.078,py+0.059,pz+0.081,0.103,0.071,1,0,20);
    paint(0.20,0.23,0.22,0.13);
    box(px+0.020,py+0.046,pz+0.139,0.083,0.020,0.050);
    paint(0.33,0.91,0.81,0.92);
    box(px+0.031,py+0.066,pz+0.146,0.062,0.005,0.032);
    paint(0.54,0.53,0.47,0.18);
    sweep(px-0.021,py-0.01,pz+0.13,px-0.042,py-0.015,pz+0.042,0.047,0.031,1,0,14);
    glove_fingers(px,py,pz,0);
    unsafe {host.hands(core.pointer_cast<*?u8>(&?mesh[0][0][0][0][0]),count*8);};
};
bool(f32,f32,f32,f32,f32) approaching_stop_window=fn(dx,dy,dz,distance_sq,speed_sq){
    bool warn=false;
    if(distance_sq>=0.18 && distance_sq<3.24 && speed_sq>0.063){
        f32 distance=core.float_trunc<f32>(scaled_root(core.float_extend<f64>(distance_sq),1.0));
        f32 close=(dx*vx+dy*vy+dz*vz)/distance;
        if(close>0.25 && close*close>speed_sq*0.52){
           f32 window=0.4243+close*0.24+speed_sq*0.43;
           warn=distance<=window;
        };
    };
    warn
};
hud.Cargo cargo_phase=hud.Cargo::rails;
hud.Steering steer_cue=hud.Steering::none;
i32 arrival_pulse=0;
bool() far_from_station=fn{pilot_x*pilot_x+pilot_y*pilot_y+pilot_z*pilot_z>22500.0};
bool() vault_rail=fn{deck==1&&station_leg<2&&alignment_stage==0&&!reentry_exercise};
f32() vault_heading=fn{if(station_leg==0){-0.105}else{0.13}};
f32() vault_grasp_pitch=fn{if(station_leg==0){-0.30}else{-0.13}};
i32(i32,i32,f32) rail_in_reach=fn(leg,best,best_distance){
    if(leg==3){best}else{
        f32 dx=0.05-pilot_x;f32 dy=-0.025-pilot_y;f32 dz=rail_depth(leg)+0.71-pilot_z;
        f32 distance=dx*dx+dy*dy+dz*dz;
        f32 range=if(leg==station_leg&&reach==1.0){0.55}else{0.37};
        bool aim=if(distance<range&&distance<best_distance){
            f32 sy=sine(yaw);f32 cy=cosine(yaw);
            f32 ahead=dx*sy+(0.72-dz)*cy;
            f32 lateral=dx*cy-(0.72-dz)*sy;
            f32 vertical=(dy-0.21)*cosine(pitch)-ahead*sine(pitch);
            ahead>0.0&&lateral*lateral<ahead*ahead*0.49&&vertical*vertical<ahead*ahead*0.50
        }else{false};
        if(aim){rail_in_reach(leg+1,leg,distance)}else{rail_in_reach(leg+1,best,best_distance)}
    }
};
bool() vault_registered_start=fn{
    f32 start_pitch=vault_grasp_pitch();
    abs_cell(pilot_x-0.05)<0.003&&abs_cell(pilot_y+0.025)<0.003&&abs_cell(pilot_z-(rail_depth(station_leg)+0.71))<0.003
        &&abs_cell(wrap_yaw(body_yaw-vault_heading()))<(if(station_leg==0){0.036}else{0.032})
        &&body_pitch>start_pitch-(if(station_leg==0){0.019}else{0.036})
        &&body_pitch<start_pitch+(if(station_leg==0){0.034}else{0.050})
};
f32(f32) held_visor_drop=fn(neck_yaw){
    f32 aperture_t=limit((abs_cell(neck_yaw)-0.22)/0.15,0.0,1.0);
    0.45-0.03*aperture_t*aperture_t*(3.0-2.0*aperture_t)
};
bool(f32,f32,f32,f32,f32) vault_step_clear=fn(end_y,end_z,take_yaw,next_pitch,elapsed){
    trace_x=pilot_x;trace_y=pilot_y;trace_z=pilot_z;
    trace_vx=0.0;trace_vy=(end_y-pilot_y)/elapsed;trace_vz=(end_z-pilot_z)/elapsed;
    exterior_surfaces(elapsed);
    if(contact_axis!=0){false}else{
        f32 mid_pitch=(body_pitch+next_pitch)*0.5;
        f32 mid_yaw=(body_yaw+take_yaw)*0.5;
        eva_contact.Hit first=eva_contact.station_sweep(pilot_x,pilot_y,pilot_z,0.0,trace_vy,trace_vz,mid_yaw,mid_pitch,elapsed,station_leg);
        if(first.active){false}else{
            eva_contact.Hit last=eva_contact.station_sweep(pilot_x,pilot_y,pilot_z,0.0,trace_vy,trace_vz,take_yaw,next_pitch,elapsed,station_leg);
            !last.active&&eva_contact.turn_clear(pilot_x,pilot_y,pilot_z,body_yaw,body_pitch,take_yaw-body_yaw,next_pitch-body_pitch)
        }
    }
};
unit() begin_vault=fn{
    vault_pending=0.0;vault_progress=0.0;vault_active=true;vault_y0=pilot_y;vault_z0=pilot_z;
    vault_body_pitch0=body_pitch;vault_look_pitch=pitch-body_pitch;
    vault_look_yaw=wrap_yaw(yaw-body_yaw);vault_body_yaw0=body_yaw;
};
unit() bail_vault=fn{
    vault_pending=0.0;vault_active=false;vault_aborted=true;mode=3;mark=2;
};
i32() hud_code = fn{
    hud.Motion motion=hud.flight(mode);
    bool far=far_from_station();
    bool burn=thrust_x*thrust_x+thrust_y*thrust_y+thrust_z*thrust_z>0.0001;
    i32 opposite=0;
    if(steer_cue==hud.Steering::slow_rail||steer_cue==hud.Steering::counterthrust){
        f32 sy=sine(yaw);f32 cy=cosine(yaw);f32 sp=sine(pitch);f32 cp=cosine(pitch);
        f32 forward=sy*vx-cy*vz;
        opposite=hud.counter(vx*cy+vz*sy,forward*cp+vy*sp,vy*cp-forward*sp);
    };
    if(steer_cue==hud.Steering::ease_hatch||steer_cue==hud.Steering::ease_console){opposite=arrival_pulse;};
    i32 code=hud.packet(motion,cargo_phase,deck==1,cargo_locked,reach==1.0,reentry_exercise,atmosphere,far,delta_v==0.0,
               burn,orbit_warp>1.0,station_leg,mark,steer_cue,opposite);
    if(reentry_exercise && atmosphere){
        if(thermal_end){code=(code&-64)|43;}
        else{if(heat>0.08){code=(code&-64)|42;};};
    };
    if(vault_rail()){
        if(mode==2){code=(code&-64)|(if(vault_active||vault_pending>0.0){52}else{55});};
        if(mode==3&&vault_route){code=(code&-64)|53;};
        if(mode==3&&vault_aborted){code=(code&-64)|54;};
    };
    if(vault_route&&mode==0&&reach!=1.0&&!burn&&steer_cue==hud.Steering::none
        &&(rail_depth(route_leg)-pilot_z)*vz>0.0){code=(code&-64)|53;};
    code
};
bool() rail_push_ready=fn{!vault_active&&vault_pending==0.0&&mode==2&&(deck==0||(station_leg<2&&alignment_stage==0))};
bool(f32,f32,f32,f32) hatch_access=fn(ha_x,ha_y,ha_z,ha_vz){
    f32 ha_dx=arm_x()-ha_x;f32 ha_dy=arm_y()-ha_y;f32 ha_dz=arm_z()-ha_z;
    f32 ha_rear=if(ha_vz>0.0){ha_vz*0.052}else{0.0};
    f32 ha_face=rail_depth(0)-station.rail_radius;
    ha_z+ha_rear<=ha_face-0.447&&ha_dx*ha_dx+ha_dy*ha_dy+ha_dz*ha_dz<=0.90
        &&camera_clip(ha_x,ha_y,ha_z,arm_x()+0.065,arm_y(),arm_z()+0.065)>=0.90
        &&camera_clip(ha_x,ha_y,ha_z,-0.39,-0.025,hatch_dock_depth)>=0.90
};
spacebody.B(spacebody.V,spacebody.V,f64) rock_body=fn(rb_pos,rb_vel,rb_im){
    {.p=rb_pos;.u=rb_vel;.w=spacebody.v(0.0,0.0,0.0);.x=spacebody.v(1.0,0.0,0.0);.y=spacebody.v(0.0,1.0,0.0);.im=rb_im;.ii=rb_im;}
};
spacebody.B rock=rock_body(spacebody.v(0.0,0.0,0.0),spacebody.v(0.0,0.0,0.0),0.0125);
spacebody.B rock_target=rock;
rocks.Relay rock_relay={.intact=true;.event=0;.position=spacebody.v(0.0,0.0,0.0);};
f64 rock_clock=0.0;
f64 rock_carry=0.0;
f64 rock_hold=0.0;
bool rock_just_braced=false;
f64 rock_brace_notice=0.0;
f64 rock_brace_load=0.0;
spacebody.V rock_hand_point=spacebody.v(0.0,0.0,0.0);
bool rock_live=false;
bool rock_armed=false;
f64 rock_reach=0.0;
i32 rock_events=0;
i32 rock_model=1;
i32 rock_round=0;
bool rock_ambient=false;
bool relay_renderer_ready=false;
unit(i32) relay_render_ready=fn(value){relay_renderer_ready=value==1;};
bool rock_cooling_passed=false;
i32 rock_event_serial=0;
i32 rock_grab_serial=0;
f64 rock_grab_strength=0.0;
i32 rock_electric_serial=0;
bool rock_feed_open=false;
bool rock_feed_powered=true;
bool rock_feed_attached=false;
f64 rock_electric_clock=0.0;
f64 rock_electric_force=0.0;
f64 rock_radius=0.42;
f64 rock_impulse=0.0;
spacebody.V rock_contact=spacebody.v(0.0,0.0,0.0);
bool() rock_rehearsal_ready=fn{
    kit_ready&&deck==1&&mounted_site==0&&route_seen==2&&!rock_live&&rock_relay.intact&&oxygen_seconds>0.0&&
    (pilot_x-201.19)*(pilot_x-201.19)+(pilot_y+2.53)*(pilot_y+2.53)+(pilot_z-2.1)*(pilot_z-2.1)<5.76
};
unit(i32) debris_control=fn(rb_cmd){
    if(rb_cmd==1){rock_armed=true;};
    if(rb_cmd==2){rock_armed=false;rock_hold=0.0;};
    if(relay_renderer_ready&&((rb_cmd==3&&mounted_site==2&&!rock_live&&rock_relay.intact)||(rb_cmd==4&&rock_rehearsal_ready()))){
        f64 rb_x=if(rb_cmd==4){201.19}else{203.1};
        if(rb_cmd==4){rock_round=rock_round+1;};
        rock_just_braced=false;rock_brace_notice=0.0;rock_brace_load=0.0;
        rock_model=if(rb_cmd==3){2}else{if(rock_round<=2){1}else{
            i32 cycle=(rock_round-3)%5;
            if(cycle==0){4}else{if(cycle==1){7}else{if(cycle==2){5}else{if(cycle==3){2}else{6}}}}
        }};
        rock_ambient=false;
        rock_radius=if(rock_model==1){0.42}else{if(rock_model==4){0.38}else{
            if(rock_model==5){0.32}else{if(rock_model==6){0.41}else{if(rock_model==7){0.16}else{0.115}}}}};
        f64 rb_im=if(rock_model==1){0.0125}else{if(rock_model==4){0.111111111111}else{
            if(rock_model==5){0.055555555556}else{if(rock_model==6){0.010526315789}else{if(rock_model==7){0.5}else{0.25}}}}};
        spacebody.V rb_offset=spacebody.v(-0.75,-2.5,-3.0);
        spacebody.V rb_center=spacebody.v(201.19,-2.53,1.0);
        bool rb_miss=rock_model==7||rock_model==2;
        f64 rb_speed=if(rock_model==1){0.39}else{if(rock_model==6){0.76}else{if(rock_model==5){0.53}else{0.35}}};
        rock=if(rb_cmd==3){
            rock_body(spacebody.v(rb_x,-2.53,2.26),spacebody.v(0.0,0.0,-0.32),rb_im)
        }else{
            spacebody.V rb_pass=if(rb_miss){spacebody.v(-0.95,-0.35,0.0)}else{spacebody.v(0.0,0.0,0.0)};
            rock_body(spacebody.add(spacebody.add(rb_center,rb_offset),rb_pass),spacebody.scale(spacebody.unit_v(rb_offset),-rb_speed),rb_im)
        };
        rock.w.x=if(rock_model==1){0.08}else{0.84};
        rock.w.y=if(rock_model==1){0.14}else{1.08};
        rock.w.z=if(rock_model==1){-0.05}else{-0.62};
        rock_impulse=0.0;
        rock_target=rock_body(spacebody.v(201.19,-2.53,1.0),spacebody.v(0.0,0.0,0.0),0.002);
        rock_live=true;rock_clock=0.0;
    };
    if(rb_cmd==5&&mounted_site==2&&!rock_relay.intact&&rock_feed_open&&!rock_feed_powered&&site_job[1]==2){
        rock_relay.intact=true;rock_relay.event=0;
        rock_feed_open=false;rock_feed_powered=true;rock_electric_clock=0.0;
        rock_event_serial=rock_event_serial+1;rock_electric_serial=rock_event_serial;
        rock_feed_attached=true;
        count=0;compute_mesh(1,0);indexed_full(7);
    };
};
unit(f64) rock_step=fn(rb_dt){
    if(rock_brace_notice>0.0){rock_brace_notice=rock_brace_notice-rb_dt;};
    if(rock_feed_open&&rock_feed_powered){rock_electric_clock=rock_electric_clock+rb_dt;};
    if(relay_renderer_ready&&mounted_site==1&&berth_refilled&&!rock_live&&!rock_cooling_passed){
        rock_cooling_passed=true;rock_ambient=true;rock_model=3;rock_radius=0.125;
        rock=rock_body(spacebody.v(79.35,-0.54,1.95),spacebody.v(0.42,0.025,0.03),1.666666666667);
        rock.w.y=0.83;rock.w.z=0.60;rock_live=true;rock_clock=0.0;rock_impulse=0.0;
    };

    rock_reach=if(rock_live&&!rock_ambient&&rock_armed&&mounted_site==0){if(rock_reach<0.9){rock_reach+0.1}else{1.0}}else{if(rock_reach>0.1){rock_reach-0.1}else{0.0}};
    if(rock_live){
        f64 rb_before=rock_clock;
        rock_clock=rock_clock+rb_dt;
        if(rock_ambient){
            rock=spacebody.advance(rock,rb_dt);
            if(rb_before>=6.4){rock_live=false;rock_ambient=false;};
        }else{if(rb_before<(if(rock_model==1){14.0}else{if(rock_model==2&&rock_round<=2){8.0}else{14.0}})){
            if(rock_reach>0.0&&mounted_site==0){
                spacebody.V rb_pos=spacebody.v(core.float_extend<f64>(pilot_x),core.float_extend<f64>(pilot_y),core.float_extend<f64>(pilot_z));
                spacebody.B rb_suit=rock_body(rb_pos,spacebody.v(core.float_extend<f64>(vx),core.float_extend<f64>(vy),core.float_extend<f64>(vz)),0.01);
                spacebody.V hand=spacebody.add(rb_pos,spacebody.v(core.float_extend<f64>(0.56*sine(body_yaw)*cosine(body_pitch)),core.float_extend<f64>(0.56*sine(body_pitch)-0.08),core.float_extend<f64>(-0.56*cosine(body_yaw)*cosine(body_pitch))));
                spacebody.V point=rocks.contact_surface(rock,rock_model,rock_radius,hand);
                spacebody.V gap=spacebody.sub(point,hand);
                f64 gap_sq=spacebody.dot(gap,gap);
                if(gap_sq>0.0576){rock_just_braced=false;};
                rock_hand_point=if(gap_sq<0.0324){point}else{hand};
                if(rock_armed&&rock_reach>=0.5&&rock_hold<=0.0&&oxygen_seconds>0.0&&!rock_just_braced&&gap_sq<=0.0169&&camera_clip(core.float_trunc<f32>(hand.x),core.float_trunc<f32>(hand.y),core.float_trunc<f32>(hand.z),core.float_trunc<f32>(point.x),core.float_trunc<f32>(point.y),core.float_trunc<f32>(point.z))>=0.99){
                    spacebody.B contact=rock;contact.p.x=point.x;contact.p.y=point.y;contact.p.z=point.z;
                    rocks.Brace rb_brace=rocks.brace(rb_suit,contact,hand,true,core.float_extend<f64>(delta_v));
                    if(rb_brace.action!=0){
                        rock_grab_strength=spacebody.root(spacebody.dot(spacebody.sub(rock.u,rb_brace.object.u),spacebody.sub(rock.u,rb_brace.object.u)));
                        rock_event_serial=rock_event_serial+1;rock_grab_serial=rock_event_serial;
                        rock_hold=rb_brace.remaining;rock.u.x=rb_brace.object.u.x;rock.u.y=rb_brace.object.u.y;rock.u.z=rb_brace.object.u.z;rock_just_braced=true;
                        if(rb_brace.action==2){rock_brace_notice=1.20;rock_brace_load=rb_brace.impulse;};
                        vx=core.float_trunc<f32>(rb_brace.suit.u.x);vy=core.float_trunc<f32>(rb_brace.suit.u.y);vz=core.float_trunc<f32>(rb_brace.suit.u.z);
                    };
                };
            };
            if(rock_hold>0.0){
                rock_hold=rock_hold-rb_dt;
                rock.u.x=core.float_extend<f64>(vx);rock.u.y=core.float_extend<f64>(vy);rock.u.z=core.float_extend<f64>(vz);
                if(rock_hold<=0.0){rock_hold=0.0;rock_armed=false;};
            };
            spacebody.Collision rb_hit=spacebody.tick(rock,rock_target,rock_radius,0.16);
            rock=rb_hit.a;
            if(rb_hit.severity>0.0){
                rock_impulse=rb_hit.severity;rock_contact=rb_hit.point;
                rock_relay=rocks.damage(rock_relay,rb_hit,3.0);
                if(rock_relay.event!=0){rock_events=rock_events+1;
                    rock_feed_open=true;rock_feed_attached=mounted_site==2;rock_electric_clock=0.0;
                    site_job[1]=0;compute_job=0;
                    rock_electric_force=rb_hit.severity;
                    rock_event_serial=rock_event_serial+1;rock_electric_serial=rock_event_serial;
                    count=0;compute_mesh(1,0);indexed_full(7);};
                rock_live=false;rock_hold=0.0;
            };
        }else{rock_live=false;rock_hold=0.0;};};
    };
};
f64(i32) relay_effects=fn(q){

    compute.Hull feed=part(2,9);
    f64 feed_x=core.float_extend<f64>(metres(compute.center(2)+feed.x-feed.hx-33));
    f64 feed_y=core.float_extend<f64>(metres(feed.y+60));
    f64 feed_z=core.float_extend<f64>(metres(feed.z+feed.hz-70));
    f64[11] fx=[core.sint_to_float<f64>(rock_grab_serial),rock_grab_strength,core.sint_to_float<f64>(rock_electric_serial),
        if(rock_feed_open){1.0}else{0.0},if(rock_feed_powered){1.0}else{0.0},if(rock_feed_attached){1.0}else{0.0},
        rock_electric_clock,rock_electric_force,feed_x,feed_y,feed_z];
    if(q>=0&&q<11){fx[core.int_extend<u64>(q)]}else{0.0}
};
f64(i32) debris_pose=fn(q){
    f64[23] values=[if(rock_live){core.sint_to_float<f64>(rock_model)}else{0.0},
        rock.p.x,rock.p.y,rock.p.z,rock.x.x,rock.x.y,rock.x.z,rock.y.x,rock.y.y,rock.y.z,
        rock_radius,rock.u.x,rock.u.y,rock.u.z,rock.im,rock_impulse,
        rock_contact.x,rock_contact.y,rock_contact.z,rock.w.x,rock.w.y,rock.w.z,if(rock_rehearsal_ready()){1.0}else{0.0}];
    if(q>=0&&q<23){values[core.int_extend<u64>(q)]}else{0.0}
};
unit() drain_rock=fn{
    if(rock_carry>=0.01){rock_carry=rock_carry-0.01;rock_step(0.01);drain_rock();};
};
f64(i32) debris_status=fn(rb_index){
    rocks.Alert rb_a=rocks.warn(rock,rock_target,rock_radius+0.16,12.0,rock_live&&!rock_ambient&&rock_relay.intact);
    f64[17] rb_data=[if(rb_a.active){1.0}else{0.0},rb_a.seconds,rb_a.direction.x,rb_a.direction.y,rb_a.direction.z,rock_hold,core.sint_to_float<f64>(rock_events),if(rock_relay.intact){0.0}else{220.0},rock.p.x,rock.p.z,rock.p.y,rock_reach,if(rock_brace_notice>0.0){rock_brace_notice}else{0.0},rock_brace_load,rock_hand_point.x,rock_hand_point.y,rock_hand_point.z];
    if(rb_index>=0&&rb_index<17){rb_data[core.int_extend<u64>(rb_index)]}else{0.0}
};
unit(f32,i32,f32,f32) tick = fn(dt,keys,look_x,look_y) {
    prior_state=state;present_history=dt>0.0;
    prior_head_offset=anchored_head_offset;
    bool before_anchored=deck==1&&!reentry_exercise&&mode==2;
    bool vault_pose=false;
    bool vault_was_active=vault_active;
    if(!ready){if(deck==0){draw();}else{eva_room();};ready=true;};
    f32 d=limit(dt,0.0,0.032);
    f32 bind=if(mode==2){1.0}else{if(mode==3){grip}else{0.0}};
    f32 yaw_limit=0.94-0.57*bind;
    f32 pitch_limit=0.60-0.31*bind;
    if(mode!=1&&!vault_active){
        f32 dyaw=limit(wrap_yaw(yaw-body_yaw)+limit(look_x,-1.65,1.65),-yaw_limit,yaw_limit);
        f32 target=wrap_yaw(body_yaw+dyaw);
        f32 aim_pitch_input=if(before_anchored&&vault_rail()){0.0}else{look_y};
        f32 target_pitch=limit(pitch+aim_pitch_input,body_pitch-pitch_limit,body_pitch+pitch_limit);
        if(mode==2){
            target=wrap_yaw(hold_yaw+limit(wrap_yaw(target-hold_yaw),-0.42,0.42));
            target_pitch=limit(target_pitch,hold_pitch-0.32,hold_pitch+0.32);
        };
        yaw=target;pitch=limit(target_pitch,-1.48,1.48);
    };
    f32 ax=limit(axis(keys,2,1)+stick_x,-1.0,1.0);
    f32 keyed_forward=axis(keys,4,8);
    f32 forward=limit(keyed_forward+stick_forward,-1.0,1.0);
    f32 planar=if(level_stick){forward-keyed_forward}else{0.0};
    f32 sight_forward=forward-planar;
    f32 ay=limit(axis(keys,16,32)+stick_elevation,-1.0,1.0);
    f32 command_sq=ax*ax+forward*forward+ay*ay;
    f32 diag=if(command_sq>1.0){1.0/core.float_trunc<f32>(scaled_root(core.float_extend<f64>(command_sq),1.0))}else{1.0};
    thrust_x=0.0;thrust_y=0.0;thrust_z=0.0;wall_contact=false;
    orbit_warp=1.0;
    if((mode==0 || mode==3) && !atmosphere&&!compute_docked){
        f32 horizontal=if(planar!=0.0){planar+sight_forward*cosine(pitch)}else{0.0};
        thrust_x=diag*(ax*cosine(yaw)+(if(planar!=0.0){sine(yaw)*horizontal}else{forward*sine(yaw)*cosine(pitch)}));
        thrust_y=diag*(ay+sight_forward*sine(pitch));
        thrust_z=diag*(ax*sine(yaw)-(if(planar!=0.0){cosine(yaw)*horizontal}else{forward*cosine(yaw)*cosine(pitch)}));
        f32 power=if((keys&256)!=0){0.42}else{1.52};
        if(deck==1){
            if(!kit_ready && (keys&512)!=0 && ax==0.0 && forward==0.0 && ay==0.0 && far_from_station()){orbit_warp=120.0;};
            orbital_gravity(d*orbit_warp);
        };
        f32 effort_sq=thrust_x*thrust_x+thrust_y*thrust_y+thrust_z*thrust_z;
        f32 demand=core.float_trunc<f32>(scaled_root(core.float_extend<f64>(effort_sq),1.0))*power*d;
        f32 available=if(demand>delta_v && deck==1){delta_v/demand}else{1.0};
        if(deck==1){if(kit_ready&&oxygen_seconds<=0.0){available=0.0;};delta_v=limit(delta_v-demand*available,0.0,20.0);};
        if(rock_hold>0.0){available=available*core.float_trunc<f32>(rocks.thrust_share(0.01,rock.im));};
        thrust_x=thrust_x*power*available;thrust_y=thrust_y*power*available;thrust_z=thrust_z*power*available;
        vx=vx+d*thrust_x;vy=vy+d*thrust_y;vz=vz+d*thrust_z;
        flight_move(d*orbit_warp);
        if(deck==1){orbital_seconds=orbital_seconds+core.float_extend<f64>(d*orbit_warp);measure_altitude();};
    }else{if(reentry_exercise && atmosphere && !thermal_end){
        descend_atmosphere(d*24.0);
        orbit_warp=if(thermal_end){1.0}else{24.0};
    }else{
        if(deck==1 && !atmosphere){orbital_seconds=orbital_seconds+core.float_extend<f64>(d);};
    };};
    if(deck==1&&mode==0&&alignment_stage==0&&!reentry_exercise&&!atmosphere){
        f32 approach_speed=vx*vx+vy*vy+vz*vz;
        i32 next_leg=if(approach_speed<2.25){rail_in_reach(0,route_leg,0.56)}else{route_leg};
        if(next_leg!=station_leg){station_leg=next_leg;reach=0.0;};
    };
    if(kit_ready&&deck==1){rock_carry=rock_carry+core.float_extend<f64>(d);drain_rock();};
    if(kit_ready&&deck==1){oxygen_seconds=limit(oxygen_seconds-d,0.0,600.0);};
    bool for_hatch=deck==1 && alignment_stage>=5;
    bool for_alignment=deck==1 && alignment_stage>=1 && !for_hatch;
    f32 dock_x=if(for_hatch){-0.39}else{if(for_alignment){1.04}else{if(deck==0){0.12}else{0.05}}};
    f32 dock_y=if(deck==0){-0.04}else{-0.025};
    f32 dock_z=if(for_hatch){hatch_dock_depth}else{if(for_alignment){-4.08}else{if(deck==0){-1.26}else{rail_depth(station_leg)+0.71}}};
    f32 reach_limit=if(deck==1 && reach==1.0){0.55}else{0.37};
    f32 distance_sq=(pilot_x-dock_x)*(pilot_x-dock_x)+(pilot_y-dock_y)*(pilot_y-dock_y)+(pilot_z-dock_z)*(pilot_z-dock_z);
    f32 speed_sq=vx*vx+vy*vy+vz*vz;
    bool nearby=distance_sq<reach_limit;
    f32 sight_x=(if(for_hatch){-0.94}else{if(for_alignment){1.255}else{dock_x}})-pilot_x;
    f32 sight_z=pilot_z-(if(for_hatch){-2.48}else{if(for_alignment){-4.864}else{dock_z-0.72}});
    f32 sight_y=(if(for_hatch){-0.14}else{if(for_alignment){-0.260}else{dock_y-0.21}})-pilot_y;
    f32 ahead=sight_x*sine(yaw)+sight_z*cosine(yaw);
    f32 lateral=sight_x*cosine(yaw)-sight_z*sine(yaw);
    f32 vertical=sight_y*cosine(pitch)-ahead*sine(pitch);
    f32 side_error=lateral*lateral;
    f32 height_error=vertical*vertical;
    hud.Steering aim_hint=if(ahead<=0.0 || side_error>=height_error){if(lateral>=0.0){hud.Steering::right}else{hud.Steering::left}}
        else{if(vertical>=0.0){hud.Steering::up}else{hud.Steering::down}};
    hud.Steering travel_hint=hud.Steering::none;
    if(for_alignment || for_hatch){nearby=distance_sq<0.18;};
    if(for_hatch && !nearby && (ahead<=0.0 || side_error>ahead*ahead*0.41)){travel_hint=if(lateral>=0.0){hud.Steering::hatch_right}else{hud.Steering::hatch_left};};
    bool aligned=ahead>0.0 && side_error<ahead*ahead*(if(for_alignment || for_hatch){0.105}else{0.49}) && height_error<ahead*ahead*(if(for_alignment || for_hatch){0.13}else{0.50});
    bool slow=speed_sq<(if(for_alignment || for_hatch){0.063}else{2.25});
    bool physical_hatch=if(!for_hatch||mode!=0){true}else{
        hatch_access(pilot_x,pilot_y,pilot_z,vz)
    };
    reach=if(nearby&&(if(for_hatch){physical_hatch}else{aligned&&slow})){1.0}else{0.0};
    bool cancel_vault=command_sq>0.0225;
    bool bar_held=mode==2&&vault_rail();
    if(bar_held){vault_held_seconds=limit(vault_held_seconds+d,0.0,1.0);}
    else{vault_held_seconds=0.0;vault_pending=0.0;};
    if(vault_pending>0.0&&cancel_vault){vault_pending=0.0;};
    if(vault_coast>0.0){
        vault_coast=if(cancel_vault||pilot_z<rail_depth(station_leg)-1.21){0.0}else{limit(vault_coast-d,0.0,2.20)};
    };
    if(vault_active&&cancel_vault){bail_vault();};
    bool push=(keys&1024)!=0;
    if((keys&64)!=0 && latch==0 && (!push||rail_push_ready())){
        if(mode==0 && reach==1.0 && !atmosphere){vault_route=false;vault_aborted=false;vault_coast=0.0;mode=1;mark=1;timer=0.0;carry=pilot_x;carry_y=pilot_y;carry_z=pilot_z;dock_yaw=yaw;dock_pitch=pitch;dock_vx=vx;dock_vy=vy;dock_vz=vz;};
        if(mode==2){
            if(deck==1 && station_leg==2){
                if(!cargo_locked){if(lock_kind==0){lock_kind=1;lock_clock=0.001;};}
                else{if(alignment_stage==0){mode=3;mark=2;vx=0.36;vz=0.035;}
                else{if(alignment_stage==2 && seat_clock==0.0){seat_clock=0.001;}
                else{if(alignment_stage==3 && transfer_clock==0.0){transfer_clock=0.001;}
                else{if(alignment_stage==6){if(lock_kind==0){lock_kind=2;lock_clock=0.001;};}
                else{if(alignment_stage==4){mode=3;mark=2;vx=0.47;vy=0.12;vz=0.0;};};};};};};
            }else{if(vault_rail()&&!push){
                if(vault_active||vault_pending>0.0){bail_vault();}
                else{if((station_leg==1||vault_registered_start())&&!cancel_vault){begin_vault();}
                else{if(vault_held_seconds<=0.32&&!cancel_vault){vault_pending=0.45;}
                else{bail_vault();};};};
            }else{
                mode=3;mark=2;
                if(push){if(deck==0){vz=-0.19;}else{
                    f64 from_y=core.float_extend<f64>(pilot_y-station.rail_y);
                    f64 from_z=core.float_extend<f64>(pilot_z-rail_depth(station_leg));
                    f64 normal_len=projection.norm(from_y,from_z,0.0);
                    f64 normal_y=if(normal_len>0.00001){from_y/normal_len}else{0.0};
                    f64 normal_z=if(normal_len>0.00001){from_z/normal_len}else{1.0};
                    vy=core.float_trunc<f32>(normal_y*0.22-normal_z*0.48);
                    vz=core.float_trunc<f32>(normal_z*0.22+normal_y*0.48);
                };};
            };};
        };
    };
    latch=if((keys&64)!=0){1}else{0};
    if(vault_pending>0.0&&d>0.0){
        if(vault_registered_start()){begin_vault();}
        else{
            vault_pending=limit(vault_pending-d,0.0,0.45);
            if(vault_pending==0.0){bail_vault();};
        };
    };
    if(vault_active&&d>0.0){
        f32 phase=limit(vault_progress+d/0.75,0.0,1.0);
        f32 eased=phase*phase*(3.0-2.0*phase);
        f32 vault_clearance_y=0.28;f32 vault_tuck_pitch=-1.38;
        f32 scaffold_rise=limit(phase/0.39,0.0,1.0);
        f32 clear_rise=if(station_leg==1){scaffold_rise*scaffold_rise*(3.0-2.0*scaffold_rise)}else{eased};
        f32 next_y=vault_y0+(vault_clearance_y-vault_y0)*clear_rise;
        f32 scaffold_cross=limit((phase-0.80)/0.20,0.0,1.0);
        f32 safe_cross=if(station_leg==1){scaffold_cross*scaffold_cross*(3.0-2.0*scaffold_cross)}else{eased};
        f32 next_z=vault_z0+(rail_depth(station_leg)+0.53-vault_z0)*safe_cross;
        f32 take_yaw=vault_body_yaw0+(vault_heading()-vault_body_yaw0)*eased;
        f32 scaffold_tuck=limit((phase-0.37)/0.43,0.0,1.0);
        f32 clear_tuck=if(station_leg==1){scaffold_tuck*scaffold_tuck*(3.0-2.0*scaffold_tuck)}else{eased};
        f32 next_pitch=vault_body_pitch0+(vault_tuck_pitch-vault_body_pitch0)*clear_tuck;
        if(vault_step_clear(next_y,next_z,take_yaw,next_pitch,d)){
            pilot_y=next_y;pilot_z=next_z;body_yaw=take_yaw;body_pitch=next_pitch;
            if(station_leg==1){grip=1.0-0.55*eased;};
            if(vault_was_active){
                vault_look_yaw=limit(vault_look_yaw+look_x,-0.37,0.37);
                vault_look_pitch=limit(vault_look_pitch+limit(look_y,-2.20*d,2.20*d),-held_visor_drop(vault_look_yaw),0.37);
            };
            yaw=wrap_yaw(body_yaw+vault_look_yaw);
            pitch=limit(body_pitch+vault_look_pitch,-1.48,1.48);
            anchored_head_offset=anchored_head_offset-limit(anchored_head_offset,-1.8*d,1.8*d);anchored_head_pitch=pitch+anchored_head_offset;vault_pose=true;vault_progress=phase;
            if(phase==1.0){
                vault_active=false;vault_route=true;vault_coast=2.20;mode=3;mark=2;hold_yaw=body_yaw;hold_pitch=body_pitch;
                vx=0.0;vy=0.0;vz=if(rail_depth(station_leg+1)<rail_depth(station_leg)){if(station_leg==1){-0.58}else{-0.30}}else{0.30};
            };
        }else{bail_vault();};
    };
    if(lock_kind>0){
        lock_clock=lock_clock+d;
        if(lock_clock>=core.sint_to_float<f32>(lock_pose+1)*0.065){
            lock_pose=lock_pose+1;
            i32 actuator=if(lock_kind==1){LOCK_GEOMETRY}else{HATCH_GEOMETRY};
            if(lock_pose==4){
                if(lock_kind==1){cargo_locked=true;mark=2;}else{alignment_stage=7;};
                lock_kind=0;lock_pose=0;lock_clock=0.0;
            };
            mesh_grip=-1.0;publish_actuators(actuator);
        };
    };
    if(seat_clock>0.0){
        seat_clock=seat_clock+d;
        if(seat_clock>=core.sint_to_float<f32>(seat_pose+1)*0.08){
            seat_pose=seat_pose+1;
            if(seat_pose==6){seat_clock=0.0;alignment_stage=3;};
            mesh_grip=-1.0;publish_actuators(CARGO_GEOMETRY|ROBOT_GEOMETRY|CONSOLE_GEOMETRY);
        };
    };
    if(transfer_clock>0.0){
        transfer_clock=transfer_clock+d;
        if(transfer_clock>=core.sint_to_float<f32>(transfer_pose+1)*0.085){
            transfer_pose=transfer_pose+1;
            if(transfer_pose==15){transfer_clock=0.0;alignment_stage=4;};
            if(transfer_pose>6 && transfer_pose<15){publish_actuators(ROBOT_GEOMETRY);}
            else{
                mesh_grip=-1.0;
                publish_actuators(if(transfer_pose==15){HATCH_GEOMETRY|ROBOT_GEOMETRY|CONSOLE_GEOMETRY}else{CARGO_GEOMETRY|ROBOT_GEOMETRY|CONSOLE_GEOMETRY});
            };
        };
    };
    if(mode==1){
        timer=limit(timer+d*2.85,0.0,1.0);
        grip=timer*timer*(3.0-2.0*timer);
        f32 end_heading=if(for_hatch){hatch_dock_heading}else{if(for_alignment){0.30}else{if(deck==0){0.60}else{if(station_leg==2){-0.015}else{if(station_leg==1){0.13}else{-0.105}}}}};
        f32 end_pitch=if(for_hatch){hatch_dock_elevation}else{if(for_alignment){-0.34}else{if(deck==0){-0.20}else{if(station_leg==2){-0.285}else{if(station_leg==1){-0.13}else{-0.30}}}}};
        yaw=wrap_yaw(dock_yaw+wrap_yaw(end_heading-dock_yaw)*grip);pitch=dock_pitch+(end_pitch-dock_pitch)*grip;
        f32 keep=(1.0-timer);f32 tangent=timer*keep*keep/2.85;
        f32 slope=6.0*timer*keep*2.85;f32 tangent_speed=keep*(1.0-3.0*timer);
        pilot_x=carry+(dock_x-carry)*grip+dock_vx*tangent;pilot_y=carry_y+(dock_y-carry_y)*grip+dock_vy*tangent;pilot_z=carry_z+(dock_z-carry_z)*grip+dock_vz*tangent;
        vx=(dock_x-carry)*slope+dock_vx*tangent_speed;
        vy=(dock_y-carry_y)*slope+dock_vy*tangent_speed;
        vz=(dock_z-carry_z)*slope+dock_vz*tangent_speed;
        if(timer>=1.0){mode=2;hold_yaw=yaw;hold_pitch=pitch;pilot_x=dock_x;pilot_y=dock_y;pilot_z=dock_z;vx=0.0;vy=0.0;vz=0.0;if(for_hatch){alignment_stage=6;}else{if(for_alignment){alignment_stage=2;};};};
    };
    if(mode==3){
        grip=limit(grip-d*(if(deck==0){3.5}else{2.8}),0.0,1.0);
        if(grip==0.0){
            mode=0;
            if(deck==1 && station_leg<2){
                if(!vault_aborted&&station_leg>=route_leg){route_leg=station_leg+1;};
                station_leg=route_leg;mark=0;reach=0.0;
            };
            if(deck==1 && cargo_locked && alignment_stage==0){alignment_stage=1;reach=0.0;};
            if(deck==1 && alignment_stage==4){alignment_stage=5;reach=0.0;};
        };
    };
    state[0]=pilot_x; state[1]=pilot_y; state[2]=pilot_z; state[3]=yaw; state[4]=pitch; state[5]=vx; state[6]=vy; state[7]=vz; state[8]=grip; state[9]=core.sint_to_float<f32>(mode); state[10]=reach; state[11]=core.sint_to_float<f32>(mark); state[12]=if(deck==0){0.745}else{pilot_x-0.23+(arm_x()-pilot_x+0.23)*grip};
    state[13]=if(deck==0){-0.21}else{pilot_y-0.40+(arm_y()-pilot_y+0.40)*grip};
    state[14]=if(deck==0){-1.94}else{pilot_z-0.80+(arm_z()-pilot_z+0.80)*grip}; state[15]=core.sint_to_float<f32>(deck);
    state[16]=core.sint_to_float<f32>(station_leg); state[17]=if(cargo_locked){1.0}else{0.0};
    steer_cue=hud.Steering::none;arrival_pulse=0;
    if(deck==1 && mode==0 && (alignment_stage<5 || for_hatch)){
        if(distance_sq<0.73 && !aligned){steer_cue=hud.Steering::face_rail;};
        if(distance_sq<0.94 && aligned && speed_sq>2.25){steer_cue=hud.Steering::slow_rail;};
        if(for_alignment || for_hatch){
            steer_cue=travel_hint;
            if((nearby && !slow)||approaching_stop_window(dock_x-pilot_x,dock_y-pilot_y,dock_z-pilot_z,distance_sq,speed_sq)){
                steer_cue=hud.Steering::counterthrust;
            };
            if(for_alignment && slow && !aligned && (nearby || !far_from_station())){steer_cue=aim_hint;};
            if((!nearby||!physical_hatch) && slow && (for_hatch||aligned) && distance_sq<1.44){
                steer_cue=if(for_hatch){hud.Steering::ease_hatch}else{hud.Steering::ease_console};
                f32 ax0=(if(for_hatch){-0.46}else{dock_x})-pilot_x;
                f32 ay0=dock_y-pilot_y;
                f32 az0=(if(for_hatch){-2.23}else{dock_z})-pilot_z;
                f32 forward0=ax0*sine(yaw)-az0*cosine(yaw);
                arrival_pulse=hud.counter(-ax0*cosine(yaw)-az0*sine(yaw),-forward0*cosine(pitch)-ay0*sine(pitch),
                    forward0*sine(pitch)-ay0*cosine(pitch));
            };
            if(for_hatch&&nearby&&!physical_hatch){steer_cue=hud.Steering::ease_hatch;
            };
        };
    };
    if(deck==1&&mode==0&&route_leg>0&&alignment_stage==0&&!cargo_locked&&reach==0.0&&!vault_route){
        f32 last_bar=rail_depth(route_leg-1);
        station.RailShaft trailing_shaft=station.rail_shaft(route_leg-1);
        if(pilot_z>last_bar-0.64&&pilot_x>=trailing_shaft.min_x-0.65&&pilot_x<=trailing_shaft.max_x+0.65){
            steer_cue=if(pilot_y> -1.24){hud.Steering::rail_descend}else{hud.Steering::rail_pass};
        };
    };
    if(deck==1&&mode==0&&alignment_stage==5&&reach==0.0){
        f32 scaffold_depth=rail_depth(1);
        station.RailShaft scaffold=station.rail_shaft(1);
        if(pilot_z<scaffold_depth+0.66){
            steer_cue=if(pilot_x<scaffold.max_x+0.66){hud.Steering::scaffold_outboard}else{hud.Steering::scaffold_along};
        };
    };
    state[18]=hud.guidance_code(steer_cue);
    cargo_phase=hud.cargo(alignment_stage,lock_kind,seat_clock,transfer_clock,transfer_pose);
    state[19]=hud.telemetry_stage(cargo_phase,alignment_stage);
    if((deck==0||!external_arm) && (mesh_x!=pilot_x || mesh_y!=pilot_y || mesh_z!=pilot_z || mesh_grip!=grip || mesh_deck!=deck)){
        if(deck==0){glove();}else{eva_glove();};
        mesh_x=pilot_x;mesh_y=pilot_y;mesh_z=pilot_z;mesh_grip=grip;mesh_deck=deck;
    };
    state[20]=0.0;
    if(deck==1 && mode==0 && !reentry_exercise && !atmosphere){
        state[20]=if(alignment_stage==5){5.0}else{if(alignment_stage==1){4.0}else{if(alignment_stage==0){1.0+core.sint_to_float<f32>(station_leg)}else{0.0}}};
    };
    f32 hold_blend=if(mode==2){1.0}else{if(mode==3){grip}else{0.0}};
    f32 lean_yaw=wrap_yaw(hold_yaw+limit(wrap_yaw(yaw-hold_yaw)*0.20,-0.095,0.095));
    f32 lean_pitch=hold_pitch+limit((pitch-hold_pitch)*0.18,-0.061,0.061);
    f32 body_goal=wrap_yaw(yaw+wrap_yaw(lean_yaw-yaw)*hold_blend);
    f32 pitch_goal=pitch+(lean_pitch-pitch)*hold_blend;
    f32 yaw_rate=0.88-hold_blend*0.51;
    f32 pitch_rate=0.72-hold_blend*0.39;
    f32 turn_yaw=d*limit(wrap_yaw(body_goal-body_yaw)*3.0,-yaw_rate,yaw_rate);
    f32 turn_pitch=d*limit((pitch_goal-body_pitch)*3.0,-pitch_rate,pitch_rate);
    if(!vault_pose){
    if(vault_coast<=0.0&&(deck!=1||mode==1||mode==2||atmosphere||eva_contact.turn_clear(pilot_x,pilot_y,pilot_z,body_yaw,body_pitch,turn_yaw,turn_pitch)&&power_turn_clear(turn_yaw,turn_pitch))){
        body_yaw=wrap_yaw(body_yaw+turn_yaw);
        body_pitch=body_pitch+turn_pitch;
    };
    if(mode==1 || mode==2 && bind==0.0){
        f32 settle_yaw=0.94-0.84*grip;
        f32 settle_pitch=0.60-0.52*grip;
        body_yaw=wrap_yaw(yaw-limit(wrap_yaw(yaw-body_yaw),-settle_yaw,settle_yaw));
        body_pitch=pitch-limit(pitch-body_pitch,-settle_pitch,settle_pitch);
    }else{
        f32 safe_yaw=0.94-0.57*hold_blend;
        f32 safe_pitch=0.60-0.31*hold_blend;
        yaw=wrap_yaw(body_yaw+limit(wrap_yaw(yaw-body_yaw),-safe_yaw,safe_yaw));
        pitch=limit(pitch,body_pitch-safe_pitch,body_pitch+safe_pitch);
    };
    if(deck==1&&!reentry_exercise&&mode==2&&!vault_pose){
        if(!before_anchored){
            anchored_head_pitch=pitch;
        }else{
            f32 head_input=limit(look_y,-2.20*d,2.20*d);
            f32 visor_side=wrap_yaw(yaw-body_yaw);
            f32 visor_drop=held_visor_drop(visor_side);
            anchored_head_pitch=limit(anchored_head_pitch+head_input,body_pitch-visor_drop,body_pitch+0.37);
            anchored_head_pitch=limit(anchored_head_pitch,-1.48,1.48);
        };
        anchored_head_offset=anchored_head_pitch-pitch;
    }else{if(!vault_pose){anchored_head_offset=anchored_head_offset-limit(anchored_head_offset,-1.8*d,1.8*d);};
    };
    };
    state[3]=yaw;state[4]=pitch;
    state[21]=body_yaw;state[22]=body_pitch;
    state[23]=thrust_x;state[24]=thrust_y;state[25]=thrust_z;
    state[26]=if(wall_contact){1.0}else{0.0};
    state[27]=speed_sq;state[28]=orbit_altitude;
    state[29]=if(atmosphere){1.0}else{0.0};state[30]=orbit_warp;
    state[31]=delta_v;state[32]=if(reentry_exercise){1.0}else{0.0};
    state[33]=if(!atmosphere&&(mode==0 || mode==3)){ax}else{0.0};state[34]=if(!atmosphere&&(mode==0 || mode==3)){forward}else{0.0};
    state[35]=if(mode==1){0.0}else{rotation_x};state[36]=if(mode==1){0.0}else{if(stick_elevation!=0.0){stick_elevation}else{rotation_y}};
    state[37]=core.float_trunc<f32>(orbital_seconds);
    unsafe {host.frame(core.pointer_cast<*?u8>(&?state[0]),38);};
};
unit(u64,bool,bool,f64) project_frame=fn(i,blend,snap,alpha){
    if(i<38){
        f64 curr=core.float_extend<f64>(state[i]);f64 old=core.float_extend<f64>(prior_state[i]);
        f64 value=if(!blend){curr}else{if(i==3||i==21){old+projection.wrap(curr-old)*alpha}
            else{if(i<5||i==8||i==22||(!snap&&i>=12&&i<=14)){old+(curr-old)*alpha}else{curr}}};
        presentation[i]=core.float_extend<f64>(core.float_trunc<f32>(value));
        project_frame(i+1,blend,snap,alpha);
    };
};
unit() project_waypoint=fn{
    f64 route=presentation[20];
    presentation[60]=0.0;presentation[61]=0.0;presentation[62]=0.0;presentation[63]=0.0;
    if(route>0.0&&!far_from_station()){
        f32 rail_z=rail_depth(if(route==1.0){0}else{1})+0.103+0.003;
        f32 lens_x=if(route<3.0){0.20}else{if(route==3.0){-0.08}else{if(route==4.0){1.18}else{-0.972}}};
        f32 lens_y=if(route<3.0){-0.4895}else{if(route==3.0){-0.2185}else{if(route==4.0){-0.2665}else{0.0795}}};
        f32 lens_z=if(route<3.0){rail_z}else{if(route==3.0){-5.063+0.003}else{if(route==4.0){-4.84+0.003}else{-2.471}}};
        f64 dx=core.float_extend<f64>(lens_x)-presentation[38];
        f64 dy=core.float_extend<f64>(lens_y)-presentation[39];
        f64 dz=core.float_extend<f64>(lens_z)-presentation[40];
        f64 qx=presentation[54]*dx+presentation[55]*dz;
        f64 qz=-presentation[55]*dx+presentation[54]*dz;
        f64 waypoint_view_y=presentation[56]*dy+presentation[57]*qz;
        f64 depth=presentation[57]*dy-presentation[56]*qz;
        f64 px=(presentation[46]*qx+presentation[47]*waypoint_view_y)*presentation[44];
        f64 py=(-presentation[47]*qx+presentation[46]*waypoint_view_y)*presentation[45];
        f64 extent=if(projection.abs(px)>projection.abs(py)){projection.abs(px)}else{projection.abs(py)};
        presentation[60]=route;
        if(depth>=0.05&&extent<=depth){
            presentation[61]=px/depth;presentation[62]=py/depth;
        }else{
            bool horizontal=projection.abs(px)>=projection.abs(py);
            presentation[63]=if(horizontal){if(px>=0.0){1.0}else{2.0}}else{if(py>=0.0){3.0}else{4.0}};
            if(extent>0.00000001){
                presentation[61]=px/extent*0.86;presentation[62]=py/extent*0.86;
            }else{presentation[61]=0.86;};
        };
    };
};
unit(f64,f64,i32) project_visual=fn(alpha,aspect,avatar){
    bool blend=present_history&&state[15]==prior_state[15]&&state[32]==prior_state[32];
    bool snap=projection.discrete_contact(state[19])||projection.discrete_contact(prior_state[19]);
    project_frame(0,blend,snap,alpha);
    f64 x=presentation[0];f64 y=presentation[1];f64 z=presentation[2];
    f64 heading=presentation[3];f64 tilt=presentation[4];
    bool eva=state[15]==1.0;bool entry=state[32]==1.0;
    f64 extra_head=core.float_extend<f64>(anchored_head_offset);
    if(blend){
        f64 start_head=core.float_extend<f64>(prior_head_offset);
        extra_head=start_head+(extra_head-start_head)*alpha;
    };
    f64 head_tilt=tilt;
    if(eva&&!entry&&extra_head!=0.0){
        head_tilt=projection.clamp(tilt+extra_head,presentation[22]-0.86,presentation[22]+0.60);
        head_tilt=projection.clamp(head_tilt,-1.48,1.48);
        presentation[4]=head_tilt;
    };
    bool body=eva&&avatar>0;bool chase=body&&third_person;
    bool registered=body&&avatar==2&&!entry;
    f64 target=if(chase){1.0}else{0.0};
    if(!presentation_paused){
        if(!registered&&projection.abs(chase_blend-target)>0.005){
            chase_blend=chase_blend+(target-chase_blend)*0.22;
        }else{chase_blend=target;};
    };
    f64 fraction=chase_blend;
    f64 cx=x;f64 cy=y;f64 cz=z;f64 yaw_out=heading;f64 pitch_out=tilt;
    if(fraction>0.0&&body){
        f64 sy=projection.sin(heading);f64 cy0=projection.cos(heading);f64 sp=projection.sin(tilt);f64 cp=projection.cos(tilt);
        f64 fx=sy*cp;f64 fy=sp;f64 fz=-cy0*cp;
        f64 ux=-sy*sp;f64 uy=cp;f64 uz=cy0*sp;
        f64 ax=x-ux*0.23;f64 ay=y-uy*0.23;f64 az=z-uz*0.23;
        f64 bx=ax+(-fx*2.85+(ux*0.75+cy0*0.39));
        f64 by=ay+(-fy*2.85+uy*0.75);
        f64 bz=az+(-fz*2.85+(uz*0.75+sy*0.39));
        f64 clip=if(entry){1.0}else{core.float_extend<f64>(camera_clip(core.float_trunc<f32>(ax),core.float_trunc<f32>(ay),core.float_trunc<f32>(az),core.float_trunc<f32>(bx),core.float_trunc<f32>(by),core.float_trunc<f32>(bz)))};
        f64 sx=ax+(bx-ax)*clip;f64 sy0=ay+(by-ay)*clip;f64 sz=az+(bz-az)*clip;
        f64 qx=fx*5.3+(ax-sx);f64 qy=fy*5.3+(ay-sy0);f64 qz=fz*5.3+(az-sz);
        if(registered&&projection.norm(sx-x,sy0-y,sz-z)<=0.8){fraction=0.0;};
        cx=x+(sx-x)*fraction;cy=y+(sy0-y)*fraction;cz=z+(sz-z)*fraction;
        yaw_out=heading+projection.wrap(projection.atan2(qx,-qz)-heading)*fraction;
        f64 pitch_goal=projection.atan2(qy,projection.norm(qx,0.0,qz));
        pitch_out=tilt+(pitch_goal-tilt)*fraction;
    };
    if(head_tilt!=tilt){pitch_out=pitch_out+(head_tilt-tilt)*(1.0-fraction);};
    if(body&&avatar==2&&!entry&&fraction<1.0){
        avatar_kinematics.Vec delta_eye=avatar_kinematics.apollo_eye_delta(presentation[21],presentation[22],heading,head_tilt);
        f64 ex=delta_eye.x*(1.0-fraction);
        f64 ey=delta_eye.y*(1.0-fraction);
        f64 ez=delta_eye.z*(1.0-fraction);
        f64 eye_clear=if(ex==0.0&&ey==0.0&&ez==0.0){1.0}else{
            core.float_extend<f64>(camera_clip(core.float_trunc<f32>(cx),core.float_trunc<f32>(cy),core.float_trunc<f32>(cz),
              core.float_trunc<f32>(cx+ex),core.float_trunc<f32>(cy+ey),core.float_trunc<f32>(cz+ez)))
        };
        cx=cx+ex*eye_clear;cy=cy+ey*eye_clear;cz=cz+ez*eye_clear;
    };
    bool exterior_avatar=body&&(chase||fraction>0.03)&&projection.norm(cx-x,cy-y,cz-z)>0.8;
    f64 relief=if(eva&&aspect<0.72){1.40+0.45*projection.clamp((aspect-0.49)/0.23,0.0,1.0)}else{1.90};
    f64 focus=projection.clamp((if(eva){relief}else{1.8})*aspect,0.0,if(eva){1.42}else{1.45});
    if(body&&avatar==2&&!entry&&focus<0.92){
        focus=focus+(0.92-focus)*(1.0-fraction);
    };
    f64 orbit_blend=if(entry||state[29]==1.0){1.0}else{projection.clamp((projection.norm(x,y,z)-1000.0)/18000.0,0.0,1.0)};
    f64 near=1.0-orbit_blend;
    f64 n=projection.norm(x,6761000.0+y,z);
    f64 n0=projection.norm(0.64,1.11,0.48);
    f64 spin=(if(entry){1.35}else{0.0})+presentation[37]*0.00007292115;
    spin=spin-core.sint_to_float<f64>(core.float_to_sint_trunc<i64>(spin/6.283185307179586))*6.283185307179586;
    presentation[38]=cx;presentation[39]=cy;presentation[40]=cz;
    presentation[41]=yaw_out;presentation[42]=pitch_out;presentation[43]=if(exterior_avatar){1.0}else{0.0};
    presentation[44]=focus/aspect;presentation[45]=focus;
    bool legacy_roll=eva&&!exterior_avatar&&!registered;
    presentation[46]=if(legacy_roll){0.99449}else{1.0};presentation[47]=if(legacy_roll){-0.10481}else{0.0};
    presentation[48]=spin;
    presentation[49]=0.64/n0*near-x/n*orbit_blend;
    presentation[50]=-1.11/n0*near-(6761000.0+y)/n*orbit_blend;
    presentation[51]=-0.48/n0*near-z/n*orbit_blend;
    presentation[52]=sky_art.reference_disc()*near+6371000.0/(6371000.0+projection.clamp(presentation[28],0.0,1.0e30))*orbit_blend;
    presentation[53]=if(chase_blend>0.0&&chase_blend<1.0){1.0}else{0.0};
    presentation[54]=projection.cos(yaw_out);presentation[55]=projection.sin(yaw_out);
    presentation[56]=projection.cos(pitch_out);presentation[57]=projection.sin(pitch_out);
    presentation[58]=if(entry&&state[29]==1.0){core.float_extend<f64>(heat)}else{0.0};
    presentation[59]=if(presentation[58]>0.01&&heat_load<1.0){1.0}else{0.0};
    project_waypoint();
    forward_marker_x=0.0;forward_marker_y=0.0;forward_marker_opacity=1.0;
    bool project_forward=fraction==0.0&&head_tilt!=tilt;
    if(project_forward&&forward_marker_opacity>0.0){
        f64 route_c=projection.cos(tilt);
        f64 route_dx=projection.sin(heading)*route_c;
        f64 route_dy=projection.sin(tilt);
        f64 route_dz=0.0-projection.cos(heading)*route_c;
        f64 marker_qx=presentation[54]*route_dx+presentation[55]*route_dz;
        f64 marker_qz=(0.0-presentation[55])*route_dx+presentation[54]*route_dz;
        f64 marker_yy=presentation[56]*route_dy+presentation[57]*marker_qz;
        f64 marker_depth=presentation[57]*route_dy-presentation[56]*marker_qz;
        if(marker_depth>0.000001){
            forward_marker_x=(presentation[46]*marker_qx+presentation[47]*marker_yy)*presentation[44]/marker_depth;
            forward_marker_y=((0.0-presentation[47])*marker_qx+presentation[46]*marker_yy)*presentation[45]/marker_depth;
        }else{forward_marker_opacity=0.0;};
    };
    unsafe {host.visual(core.pointer_cast<*?u8>(&?presentation[0]),64);};
};
i32(f64,f64) globe_tiles=fn(now,height){
    bool scanned=globe.scan(now,height,presentation[49],presentation[50],presentation[51],presentation[52],presentation[48],
        presentation[54],presentation[55],presentation[56],presentation[57],presentation[44],presentation[45],presentation[46],presentation[47]);
    globe.publish();
    if(scanned){1}else{0}
};
unit() reentry_shell=fn{entry_view.geometry();};
f64 presentation_seconds=0.0;
unit() reentry_visual=fn{
    if(presentation[58]>0.01){
        f64 phase=if(presentation[59]==1.0){presentation_seconds}else{presentation[37]*0.17};
        entry_view.frame(presentation[0]-presentation[38],presentation[1]-presentation[39],presentation[2]-presentation[40],
            core.float_extend<f64>(flow_x),core.float_extend<f64>(flow_y),core.float_extend<f64>(flow_z),presentation[58],phase);
    };
};
f64 pending_time=0.0;
bool did_tick=false;
unit(i32,i32) input_key=fn(slot,held){control.key(slot,held);};
unit(i32) input_action=fn(command){
    if(command!=3||rail_push_ready()){control.action(command);};
};
unit() input_clear=fn{vault_pending=0.0;control.clear();};
unit(i32) input_release=fn(zone){control.release(zone);};
unit(f64,f64,i32) input_pointer=fn(dx,dy,touch){control.pointer(dx,dy,touch);};
unit(i32,f64,f64,f64) input_stick=fn(zone,width,x,y){control.stick(zone,width,x,y);};
i32() input_status=fn{control.status()|(if(did_tick){8}else{0})};
unit(i32) advance_fixed=fn(mask){
    if(pending_time>=0.016666666666666666){
        i32 pulse=control.contact_pulse();
        set_rotator(core.float_trunc<f32>(control.axis(2)),core.float_trunc<f32>(control.axis(3)));
        tick(0.016666666666666666,mask|pulse,core.float_trunc<f32>(control.axis(4)),core.float_trunc<f32>(control.axis(5)));
        control.consume_pointer();
        pending_time=pending_time-0.016666666666666666;
        advance_fixed(mask);
    };
};
f64(f64,i32) input_advance=fn(period,activity){
    did_tick=false;
    if(activity!=1){vault_pending=0.0;};
    if(activity==2&&!presentation_paused){control.clear_momentary();};
    presentation_paused=activity==2;
    if(activity==0){pending_time=0.0;presentation_seconds=0.0;};
    if(activity==1){
        f64 elapsed=if(period>0.0){period/1000.0}else{0.0};
        presentation_seconds=presentation_seconds+elapsed;
        pending_time=pending_time+(if(elapsed<0.20){elapsed}else{0.20});
        if(pending_time>=0.016666666666666666){
            did_tick=true;
            i32 mask=control.command_mask();
            set_thrust(core.float_trunc<f32>(control.axis(0)),core.float_trunc<f32>(control.axis(1)));
            level_stick=true;stick_elevation=core.float_trunc<f32>(control.axis(6));
            advance_fixed(mask);
        };
    };
    projection.clamp(pending_time*60.0,0.0,1.0)
};
unit(f64,i32,i32,i32) quality_adapt=fn(period,live,full,software){
    if(live==1&&state[15]==1.0){
        f64 vx0=core.float_extend<f64>(state[5]);f64 vy0=core.float_extend<f64>(state[6]);f64 vz0=core.float_extend<f64>(state[7]);
        bool moving=projection.abs(vx0)+projection.abs(vy0)+projection.abs(vz0)>0.025||
            state[9]==1.0||state[9]==3.0||(control.status()&4)!=0||presentation[53]==1.0;
        render_policy.adapt(period,full==1,software==1,moving);
    };
};
unit(f64,f64,f64,i32,i32) quality_plan=fn(w,h,dpr,full,software){render_policy.plan(w,h,dpr,full==1,software==1);};
i32(i32,i32,i32,i32) quality_shadow=fn(full,hardware,coarse,maximum){render_policy.shadow(full==1,hardware==1,coarse==1,maximum)};
f64[23] hud_view_row=[
    0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,
    0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0
];
f32(i32) network_status=fn(index){
    if(index==0){oxygen_seconds}else{if(index==1){delta_v}else{if(index==2){if(compute_docked){1.0}else{0.0}}else{core.sint_to_float<f32>(compute_job)}}}
};
i32(i32) fixture_site=fn(nt_id){if(nt_id>=101&&nt_id<=303){nt_id/100}else{0}};
unit(i32,f32,f32,f32) network_select=fn(nt_target,nt_hx,nt_hy,nt_hz){
    i32 nt_n=fixture_site(nt_target);
    if(nt_n>=1&&nt_n<=3&&kit_ready&&deck==1&&!atmosphere){
        i32 nt_i=compute.fixture_start(nt_n)+nt_target-compute.coupler(nt_n);
        compute.Hull nt_f=part(nt_n,nt_i);
        f32 nt_fx=metres(compute.center(nt_n)+nt_f.x);f32 nt_fy=metres(nt_f.y);f32 nt_fz=metres(nt_f.z);
        bool nt_h=nt_target==nt_f.id&&abs_cell(nt_hx-nt_fx)<=metres(nt_f.hx)&&abs_cell(nt_hy-nt_fy)<=metres(nt_f.hy)&&abs_cell(nt_hz-nt_fz)<=metres(nt_f.hz);
        f32 nt_rx=pilot_x-nt_hx;f32 nt_ry=pilot_y-nt_hy;f32 nt_rz=pilot_z-nt_hz;
        bool nt_reach=nt_rx*nt_rx+nt_ry*nt_ry+nt_rz*nt_rz<=1.44&&nt_rz>=0.0;
        if(nt_h&&nt_reach){
            if(nt_target==compute.coupler(nt_n)){
                if(mounted_site==nt_n){berth_refilled=true;delta_v=20.0;oxygen_seconds=600.0;}
                else{
                    if(mounted_site==0&&vx*vx+vy*vy+vz*vz<=0.09&&oxygen_seconds>0.0){
                        mounted_site=nt_n;if(nt_n>route_seen){route_seen=nt_n;};berth_refilled=false;compute_docked=true;vx=0.0;vy=0.0;vz=0.0;
                    };
                };
            }else{if(mounted_site==nt_n){
                i32 nt_next_job=compute.action(mounted_site,nt_n,nt_target,site_job[core.int_extend<u64>(nt_n-1)]);
                if(nt_next_job!=site_job[core.int_extend<u64>(nt_n-1)]){site_job[core.int_extend<u64>(nt_n-1)]=nt_next_job;compute_job=nt_next_job;
                    if(nt_n==2&&nt_target==202&&rock_feed_open){
                        rock_feed_powered=false;rock_electric_clock=0.0;rock_event_serial=rock_event_serial+1;rock_electric_serial=rock_event_serial;
                    };
                    count=0;compute_mesh(1,0);indexed_full(7);};
            };};
        };
    };
};
f32(i32,i32,i32) network_shape=fn(ns_node,ns_row,ns_col){
    if(ns_row<0){core.sint_to_float<f32>(compute.count(ns_node))}
    else{
        compute.Hull ns_box=part(ns_node,ns_row);
        i32[7] ns_data=[ns_box.id,compute.center(ns_node)+ns_box.x,ns_box.y,ns_box.z,ns_box.hx,ns_box.hy,ns_box.hz];
        if(ns_col==0){core.sint_to_float<f32>(ns_box.id)}else{metres(ns_data[core.int_extend<u64>(ns_col)])}
    }
};
i32() kit_status=fn{if(kit_ready){2}else{if(deck==1&&alignment_stage==4&&mode==2&&cargo_locked){1}else{0}}};
unit() kit_take=fn{if(kit_status()==1){kit_ready=true;delta_v=20.0;oxygen_seconds=600.0;};};
i32(i32) network_route=fn(nr_field){
    i32[7] nr_data=[kit_status(),alignment_stage,mounted_site,route_seen,if(berth_refilled){1}else{0},site_job[1],site_job[2]];
    if(nr_field>=0&&nr_field<7){nr_data[core.int_extend<u64>(nr_field)]}else{0}
};
unit() network_release=fn{if(kit_ready&&compute_docked){mounted_site=0;compute_docked=false;};};
f64(i32,i32) eva_leg_sample=fn(ls_side,ls_field){
    f64 ls_side_turn=core.float_extend<f64>(wrap_yaw(yaw-body_yaw));
    i32 ls_mode=legs.posture(core.float_extend<f64>(thrust_x*thrust_x+thrust_y*thrust_y+thrust_z*thrust_z),ls_side_turn,deck==1&&mode==2,wall_contact);
    legs.Leg ls_l=legs.leg(ls_mode,ls_side,ls_side_turn);
    f64[13] ls_data=[core.sint_to_float<f64>(ls_mode),ls_l.hip.x,ls_l.hip.y,ls_l.hip.z,ls_l.knee.x,ls_l.knee.y,ls_l.knee.z,ls_l.heel.x,ls_l.heel.y,ls_l.heel.z,ls_l.toe.x,ls_l.toe.y,ls_l.toe.z];
    if(ls_field>=0&&ls_field<13){ls_data[core.int_extend<u64>(ls_field)]}else{0.0}
};
f64(i32) eva_boot_limit=fn(ls_index){if(ls_index>=0&&ls_index<6){legs.boot_limit(ls_index)}else{0.0}};
unit(i32) equipment_activate=fn(target){
    if(target!=0&&target==hud.equipment(hud_code(),deck,station_leg)){control.action(0);};
};
i32() hud_view=fn{
    f64 hx=core.float_extend<f64>(state[3]);f64 hp=core.float_extend<f64>(state[4]);
    f64 vx1=core.float_extend<f64>(state[5]);f64 vy1=core.float_extend<f64>(state[6]);f64 vz1=core.float_extend<f64>(state[7]);
    f64 sy=projection.sin(hx);f64 cy=projection.cos(hx);f64 sp=projection.sin(hp);f64 cp=projection.cos(hp);
    f64 along=(vx1*sy-vz1*cy)*cp+vy1*sp;
    f64 side=vx1*cy+vz1*sy;
    f64 speed=projection.norm(vx1,vy1,vz1);
    bool entry=state[32]==1.0&&state[29]==1.0;
    i32 code=hud_code();
    hud_view_row[0]=speed;
    hud_view_row[1]=projection.atan2(side,along);
    bool drifting=speed>0.08;
    hud_view_row[2]=if(drifting&&!entry){1.0}else{0.0};
    hud_view_row[3]=if(entry){1.0}else{0.0};
    hud_view_row[4]=if((code&63)==43){1.0}else{0.0};
    hud_view_row[5]=if(station_leg==0&&(control.status()&1)==0){1.0}else{0.0};
    hud_view_row[6]=core.sint_to_float<f64>(hud.copy_intent(code));
    hud_view_row[7]=core.sint_to_float<f64>(hud.instrument_status(hud.flight(mode),wall_contact,(code&32768)!=0,drifting));
    i32 target=hud.equipment(code,deck,station_leg);
    hud_view_row[8]=core.sint_to_float<f64>(target);
    if(target!=0){
        f32 anchor_y=arm_y();f32 anchor_z=arm_z();
        hud_view_row[9]=hud.target_geometry(target,0,anchor_y,anchor_z);
        hud_view_row[10]=hud.target_geometry(target,1,anchor_y,anchor_z);
        hud_view_row[11]=hud.target_geometry(target,2,anchor_y,anchor_z);
        hud_view_row[12]=hud.target_geometry(target,3,anchor_y,anchor_z);
        hud_view_row[13]=hud.target_geometry(target,4,anchor_y,anchor_z);
        hud_view_row[14]=hud.target_geometry(target,5,anchor_y,anchor_z);
    };
    bool push_ready=rail_push_ready();
    hud_view_row[15]=core.sint_to_float<f64>(hud.presentation_field(code,0,push_ready));
    hud_view_row[16]=core.sint_to_float<f64>(hud.presentation_field(code,1,push_ready));
    hud_view_row[17]=core.sint_to_float<f64>(hud.presentation_field(code,2,push_ready));
    hud_view_row[18]=core.sint_to_float<f64>(hud.presentation_field(code,3,push_ready));
    hud_view_row[19]=core.sint_to_float<f64>(hud.presentation_field(code,4,push_ready));
    hud_view_row[20]=core.sint_to_float<f64>(hud.presentation_field(code,5,push_ready));
    hud_view_row[21]=core.sint_to_float<f64>(hud.presentation_field(code,6,push_ready));
    hud_view_row[22]=core.sint_to_float<f64>(hud.presentation_field(code,7,push_ready));
    unsafe {host.hud_view(core.pointer_cast<*?u8>(&?hud_view_row[0]),23);};
    code
};
unit() celestial_profile=fn{sky_art.publish();};
bool drew_view=false;
bool saw_spin=false;
bool drew_avatar=false;
i32 draw_epoch=-1;
i32 draw_width=0;
i32 draw_height=0;
f64 draw_spin=0.0;
f64[64] last_view=presentation;
u64[10] motion_lanes=[21,22,23,24,25,33,34,35,36,43];
bool(u64) matching_movement=fn(i){
    if(i==10){true}else{
        u64 lane=motion_lanes[i];
        last_view[lane]==presentation[lane]&&matching_movement(i+1)
    }
};
i32(i32,i32,i32,i32,i32) draw_plan=fn(epoch,width,height,avatar,sky){
    bool outside=presentation[15]==1.0;
    bool equipped=outside&&avatar==1;
    bool orbit_enabled=outside&&sky==1;
    bool sky_moved=orbit_enabled&&(!saw_spin||projection.abs(presentation[48]-draw_spin)>=0.0006);
    bool evolving=!presentation_paused&&presentation[59]==1.0;
    bool same=drew_view&&draw_epoch==epoch&&draw_width==width&&draw_height==height&&
        last_view[41]==presentation[41]&&last_view[42]==presentation[42]&&
        last_view[44]==presentation[44]&&last_view[45]==presentation[45]&&
        projection.abs(last_view[38]-presentation[38])<0.00002&&projection.abs(last_view[39]-presentation[39])<0.00002&&
        projection.abs(last_view[40]-presentation[40])<0.00002&&last_view[8]==presentation[8]&&last_view[20]==presentation[20]&&
        last_view[10]==presentation[10]&&drew_avatar==equipped&&(!equipped||matching_movement(0))&&!sky_moved&&!evolving;
    if(same){0}else{
        bool holding=drew_view&&projection.abs(last_view[41]-presentation[41])<0.001&&projection.abs(last_view[42]-presentation[42])<0.001;
        if(sky_moved){draw_spin=presentation[48];saw_spin=true;};
        draw_epoch=epoch;draw_width=width;draw_height=height;drew_avatar=equipped;drew_view=true;
        last_view=presentation;
        if(holding){2}else{1}
    }
};
bool cached_sky=false;
i32 cached_width=0;i32 cached_height=0;
i32 cached_photo=0;i32 cached_star=0;i32 cached_moon=0;i32 cached_tiles=0;
f64[64] cached_projection=presentation;
bool(u64) keep_planet=fn(i){
    if(i==53){true}else{projection.abs(presentation[i]-cached_projection[i])<0.0006&&keep_planet(i+1)}
};
i32(i32,i32,i32,i32,i32,i32,i32) sky_plan=fn(width,height,upgraded,photo,stars,moon,tile_epoch){
    bool eva=presentation[15]==1.0;
    bool orbit_needed=eva&&upgraded==1;
    bool same=cached_sky&&cached_width==width&&cached_height==height&&
        projection.abs(cached_projection[41]-presentation[41])<0.001&&
        projection.abs(cached_projection[42]-presentation[42])<0.001&&
        cached_projection[15]==presentation[15]&&cached_photo==photo&&cached_projection[47]==presentation[47]&&
        cached_projection[44]==presentation[44]&&cached_projection[45]==presentation[45]&&
        cached_tiles==tile_epoch&&(!orbit_needed||(cached_star==stars&&cached_moon==moon&&
            projection.abs(cached_projection[48]-presentation[48])<0.0006&&keep_planet(49)));
    if(same){0}else{
        cached_sky=true;cached_width=width;cached_height=height;
        cached_photo=photo;cached_star=stars;cached_moon=moon;cached_tiles=tile_epoch;
        cached_projection=presentation;
        1
    }
};
i32(i32,i32) globe_request=fn(mask,in_flight){globe.request(mask,in_flight)};
f64(f64) globe_retry=fn(now){globe.retry(now)};
unit() material_profile=fn{material_scene.publish();};
%%end
