%%start
struct copy Hull {i32 id;i32 style;i32 x;i32 y;i32 z;i32 hx;i32 hy;i32 hz;}
Hull(i32,i32,i32,i32,i32,i32,i32,i32) piece=fn(id,style,x,y,z,hx,hy,hz){
    {.id=id;.style=style;.x=x;.y=y;.z=z;.hx=hx;.hy=hy;.hz=hz;}
};
i32(i32) count=fn(node){if(node==1){11}else{if(node==2){15}else{if(node==3){12}else{0}}}};
i32(i32) center=fn(node){if(node==1){82000}else{if(node==2){202000}else{if(node==3){287000}else{0}}}};
i32(i32) coupler=fn(node){if(node>=1&&node<=3){node*100+1}else{0}};
Hull(i32) cooling=fn(i){
    Hull[11] table=[
        piece(110,1,0,0,0,3400,1500,1400),
        piece(111,2,-2000,0,1370,950,1000,190),
        piece(112,2,0,0,1370,950,1000,190),
        piece(113,2,2000,0,1370,950,1000,190),
        piece(114,3,-2050,2230,-400,900,730,95),
        piece(115,3,200,2450,-400,1000,950,95),
        piece(116,3,2450,2110,-400,850,610,95),
        piece(117,3,-1850,-2180,-350,1100,680,95),
        piece(101,4,-1300,-500,1700,170,160,90),
        piece(102,5,0,0,1660,280,260,100),
        piece(103,6,620,0,1660,90,125,100)
    ];
    table[core.int_extend<u64>(i)]
};
Hull(i32) relay=fn(i){
    Hull[15] table=[
        piece(210,2,0,2300,0,1800,210,260),
        piece(211,2,0,-2300,0,1800,210,260),
        piece(212,2,-2300,0,0,210,1800,260),
        piece(213,2,2300,0,0,210,1800,260),
        piece(214,2,1910,1910,0,420,420,260),
        piece(215,2,-1910,1910,0,420,420,260),
        piece(216,2,1910,-1910,0,420,420,260),
        piece(217,2,-1910,-1910,0,420,420,260),
        piece(218,1,0,-2550,400,900,400,680),
        piece(219,1,0,-2550,1680,200,200,680),
        piece(220,7,0,-2550,2550,720,720,200),
        piece(221,7,0,-2550,2800,130,130,230),
        piece(201,4,-810,-2530,1130,170,160,90),
        piece(202,5,510,-2510,1130,200,180,90),
        piece(203,6,850,-2580,1130,90,100,90)
    ];
    table[core.int_extend<u64>(i)]
};
Hull(i32) power=fn(i){
    Hull[12] table=[
        piece(310,1,0,0,0,4250,400,450),
        piece(311,2,0,0,200,750,970,850),
        piece(312,1,-3050,0,0,240,1600,150),
        piece(313,1,3050,0,0,240,1600,150),
        piece(314,8,-5300,1500,0,2400,340,85),
        piece(315,8,-5300,-1500,0,2400,340,85),
        piece(316,8,5300,1500,0,2400,340,85),
        piece(317,8,5300,-1500,0,2400,340,85),
        piece(318,2,1700,0,0,550,600,610),
        piece(301,4,-420,260,1150,170,160,90),
        piece(302,5,0,250,1150,230,170,90),
        piece(303,6,480,250,1150,90,100,90)
    ];
    table[core.int_extend<u64>(i)]
};
Hull(i32,i32) hull=fn(node,i){
    if(i<0||i>=count(node)){piece(0,0,0,0,0,0,0,0)}
    else{if(node==1){cooling(i)}else{if(node==2){relay(i)}else{power(i)}}}
};
i32(i32) task=fn(node){if(node>=1&&node<=3){node}else{0}};
i32(i32) fixture_start=fn(node){count(node)-3};
i32(i32) axis_clearance_x=fn(node){
    Hull port=hull(node,fixture_start(node));
    center(node)+port.x
};
i32(i32) stand_off=fn(node){
    Hull port=hull(node,fixture_start(node));
    port.z+port.hz+1500
};
Hull(i32,i32,i32) hull_at=fn(node,i,steer){
    Hull b=hull(node,i);
    if(node==2&&(i==10||i==11)&&(steer==1||steer== -1)){
        i32 x=if(i==10){410}else{590};
        piece(b.id,b.style,x*steer,b.y,b.z-100,b.hx,b.hy,b.hz)
    }else{b}
};
i32(i32,i32,i32,i32) action=fn(mounted,touched,fixture,stage){
    if(mounted<1||mounted>3||mounted!=touched){stage}else{
        i32 p=coupler(mounted);
        if(fixture==p+1&&stage==0){1}else{if(fixture==p+2&&stage==1){2}else{stage}}
    }
};
%%end
