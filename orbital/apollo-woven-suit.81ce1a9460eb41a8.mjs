const origin=m=>m.slice(12,15);

export class ApolloPose {
 constructor(asset,rig,assets){
  this.rig=rig;
  if(asset.bind.length!==rig.handPolicy.skeletonSize(1))throw Error('Unexpected Apollo skeleton');
  this.asset=asset;
  const {localTRS,axis}=rig.handPolicy.arm;
  this.skin=assets.apolloSkin(asset.bind);
  this.nodes=asset.json.nodes;
  this.local=this.nodes.map(n=>n.matrix||localTRS(n.translation,n.rotation,n.scale));
  this.names=new Map(this.nodes.map((n,i)=>[n.name,i]));
  this.joints=asset.json.skins[0].joints;
  this.hierarchy=assets.apolloHierarchy(this.nodes,asset.json.scenes[asset.json.scene||0].nodes,this.local,this.joints);
  this.globals=this.hierarchy.world;
  this.palette=new Float32Array(rig.handPolicy.skeletonSize(0)*16);
  const mmuProfiles=rig.mmuGrasps();
  const flags=this.joints.map(node=>assets.apolloGloveJoint(this.nodes[node].name,true));
  this.mmuGrip=Object.fromEntries(['Left','Right'].map((side,i)=>{
   const g=mmuProfiles[i],skin=rig.handPolicy.mmu(flags,i,g.bends.length),inverse=asset.bind[skin];
   if(!inverse)throw Error("Apollo MMU thumb joint missing: "+side);
   const jointAxis=axis(inverse.slice(4,7));
   if(!jointAxis.some(Boolean))throw Error("Apollo MMU thumb axis missing: "+side);
   return [side,{...g,local:localTRS(g.translation,g.orientation),thumb:[this.joints[skin],jointAxis]}];
  }));
  this.gloveMasks=[new Uint32Array(3),new Uint32Array(3)];
  this.knuckles={Left:[],Right:[]};
  this.joints.forEach((node,ib)=>{
   const tag=flags[ib],side=(tag&3)-1;
   if(side<0)return;
   this.gloveMasks[side][ib>>>5]|=1<<(ib&31);
   const jointType=(tag>>>2&7)-1,bend=tag>>>5&15,held=tag>>>9&15;
   if(jointType<0)return;
   const inv=asset.bind[ib];
   this.knuckles[side?'Right':'Left'].push([node,jointType,axis(inv.slice(0,3)),bend?bend-1:undefined,held?held-1:undefined]);
  });
 }
 solve(frame,options={}){
  const joints=this.globals, index=name=>this.names.get(name);
  const eye=Array.from(frame.slice(0,3));
  const {body,head}=this.rig.axes(frame);
  const {arm,poseChoice,poseBlend,poseBinding}=this.rig.handPolicy;
  const grip=arm.gripStrength(frame[8]);
  const pick=arm.contact(1,options.contact===undefined?0:options.contact===null?1:2,grip,frame[15]);
  const contact=pick?this.rig.stationGrip(frame,pick===2):options.contact;
  const base=arm.worldBasis(true,eye,body);
  const install=(i,m)=>this.hierarchy.install(i,m);
  const baseOps={
   1:()=>this.hierarchy.solve(base),
   2:()=>{
    const neck=index('Neck'),neckPoint=origin(joints[neck]);
    const look=arm.align(joints[neck],body.forward,head.forward);
    install(neck,[...look.slice(0,12),...neckPoint,1]);
   }
  };
  for(const op of this.rig.handPolicy.poseSteps(0))baseOps[op]();
  const debug={};
  for(const [lane,side] of [[0,"Left"],[1,"Right"]]){
   const row=this.rig.legPosePacket(lane);
   const upper=index(side+"UpperLeg"),lower=index(side+"LowerLeg"),ankle=index(side+"FootAnkle"),ball=index(side+"FootBall");
   if([upper,lower,ankle,ball].some(i=>i===undefined))throw Error("Incomplete Apollo lower-body skeleton");
   const aimLeg=(joint,child,a,b)=>arm.legAim(joints[joint],origin(joints[child]),body,row.slice(a,a+3),row.slice(b,b+3));
   const segment=[upper,lower,ankle,ball];
   for(const [joint,child,source,destination] of this.rig.handPolicy.legSteps())
    install(segment[joint],aimLeg(segment[joint],segment[child],source,destination));
   debug[side+"Leg"]={hip:origin(joints[upper]),knee:origin(joints[lower]),ankle:origin(joints[ankle]),ball:origin(joints[ball]),mode:row[0]};
  }
  const gear=arm.worldBasis(false,eye,body);
  const {plume,controls}=this.rig.equipment(this.palette,frame,gear);
  const activeGrip=[0,0];
  for(let lane=0;lane<2;lane++){
   const i=this.rig.handPolicy.rigControl(3,lane),side=i===0?'Left':'Right',s=poseBinding(1,i,0);
   const upper=index(side+'ArmUpper'),lower=index(side+'ArmLower'),wrist=index(side+'HandWrist'),palm=index(side+'HandPalm');
   let a=origin(joints[upper]),b=origin(joints[lower]),c=origin(joints[wrist]);
   let control,fit,hand,controllerForward,originalRest,authored,mountedPose,rest,reach,route,published,rail,railTarget,debris=null,lift,slide,clearTarget,pole,ambient=null,use,objectMotion=null,mmu=null,target,spanError,art,appleCollar=0,M;
   const reachOperations={
    1:()=>{control=controls[i],fit=control.fit;
   hand=arm.transform(gear,control.handle);
   controllerForward=arm.control(gear,control.handle,control.stem);
   originalRest=arm.rest(hand,controllerForward,1);},
    2:()=>{authored=this.mmuGrip[side];return Number(Boolean(authored));},
    11:()=>{mountedPose=arm.multiply(control.mount,authored.local);rest=origin(mountedPose);},
    12:()=>{mountedPose=null;rest=originalRest;},
    3:()=>{reach=arm.reach(i,grip),route=arm.route(1,i,Number(Boolean(contact)),reach,frame[15]);
   published=poseBinding(0,0,options.wrist!=null)?options.wrist:arm.authoredWrist(frame.slice(12,15));
   rail=arm.rail(!!contact,i,reach,frame[9]);return route;},
    4:()=>this.rig.handPolicy.wristRoute(1,route&3,0,reach),
    13:()=>{railTarget=rest;},
    14:()=>{railTarget=this.rig.approach(rest,contact,reach,!!(rail&4));},
    15:()=>{railTarget=this.rig.trainingWrist(rest,published,body.up,reach);},
    16:()=>{railTarget=arm.mix(rest,published,reach);},
    17:()=>{debris=this.rig.debrisReach();},
    5:()=>{
   [lift,slide]=this.rig.apolloHandRoute(reach,frame[9]);
   clearTarget=arm.offsetPair(railTarget,body.up,body.right,lift,-slide);
   pole=arm.pole(body.right,body.up,s,1);},
    18:()=>{ambient=this.rig.ambientGrip(i,arm.distance(origin(joints[palm]),c));},
    6:()=>{
   use=arm.grip(route,!!ambient,!!debris,!!mountedPose,fit);
   activeGrip[i]=use>>2&1;},
    7:()=>poseChoice(0,Boolean(ambient),use&1),
    19:()=>{objectMotion=ambient;},
    20:()=>{objectMotion=this.rig.objectPose(a,rest,pole,body.forward);},
    21:()=>poseChoice(1,use&2,Boolean(objectMotion)),
    22:()=>{mmu=mountedPose;},
    8:()=>{target=arm.carryTarget(clearTarget,objectMotion,debris);
   spanError=arm.spanError(Boolean(reach),target,a,b,c);
   art=this.rig.railArticulation(reach,spanError,Boolean(contact),i,frame[9],frame[16]);
   return Number(Boolean(ambient));},
    23:()=>{appleCollar=this.rig.handPolicy.appleCollar(i,arm.distance(target,a),arm.chain(a,b,c));},
    24:()=>poseChoice(3,art.collar>0,appleCollar>0),
    9:()=>{
    const collar=index(side+'Shoulder');
    install(collar,arm.collar(joints[collar],a,target,poseBlend(1,art.collar,appleCollar,0),poseBlend(0,art.collar,appleCollar,art.collarBlend)));
    a=origin(joints[upper]);b=origin(joints[lower]);c=origin(joints[wrist]);
   },
    10:()=>{M=this.rig.elbow(a,target,arm.distance(b,a),arm.distance(c,b),pole);},
   };
   this.rig.handPolicy.stockReach(reachOperations);
   const segments={
    1:()=>install(upper,arm.align(joints[upper],arm.delta(b,a),arm.delta(M.elbow,a))),
    2:()=>{
     const afterLower=origin(joints[lower]),afterWrist=origin(joints[wrist]);
     install(lower,arm.align(joints[lower],arm.delta(afterWrist,afterLower),arm.delta(M.wrist,M.elbow)));
    }
   };
   for(const op of this.rig.handPolicy.armSteps(1))segments[op]();
   const swing=art.palm;
   const directions=[contact?.direction,options.gripForward,head.forward];
   const forward=arm.carryDirection(controllerForward,objectMotion,directions[poseBinding(4,directions[0]!=null,directions[1]!=null)],Boolean(reach),swing);

   let m;
   const handOps={
    1:()=>{m=arm.align(joints[wrist],arm.delta(origin(joints[palm]),origin(joints[wrist])),forward);},
    2:()=>{
     const left=index('LeftHandIndexMetacarpal'),little=index('LeftHandLittleMetacarpal');
     const wristRest=joints[wrist],spread=arm.delta(origin(joints[little]),origin(joints[left]));
     const across=arm.across(wristRest,m,spread);
     const roll=this.rig.handPolicy.roll(across,forward,swing);
     if(!poseChoice(2,roll!==0,0))m=arm.twist(m,forward,roll);
    },
    3:()=>{m=arm.mount(m,mmu,fit);},
    4:()=>install(wrist,m),
    5:()=>{
     const [thumb,axis]=authored.thumb;
     install(thumb,arm.bend(joints[thumb],axis,poseBlend(2,authored.opposition,fit,0)));
    },
    6:()=>{
     for(const [joint,jointType,axis,bendIndex,heldLane] of this.knuckles[side]){
      const bend=arm.finger(art.flex[jointType],heldLane===undefined?0:art.heldFingerFlex[heldLane],
       objectMotion?.closure??0,mmu&&bendIndex!==undefined?authored.bends[bendIndex]:0,fit);
      install(joint,arm.bend(joints[joint],axis,bend));
     }
    }
   };
   for(const op of this.rig.handPolicy.poseSteps(1,rail&1,Boolean(mmu)))handOps[op]();
   debug[side]={shoulder:a, elbow:origin(joints[lower]), wrist:origin(joints[wrist]), palm:origin(joints[palm]), requested:target, error:M.wristError};
  }
  this.skin(joints,this.joints,this.palette);
  return {palette:this.palette, activeGrip, joints:debug, helmetForward:head.forward, plume};
 }
}

const components={5121:Uint8Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array};
const arity={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16};
export function openApolloGLB(bytes,assets){
 const {json:jsonBytes,bin}=assets.apolloContainer(bytes);
 const json=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,20,jsonBytes)));
 const base=28+jsonBytes;
 function accessor(i){
  const a=json.accessors[i],v=json.bufferViews[a.bufferView],C=components[a.componentType],size=arity[a.type];
  const start=v.byteOffset??0,offset=a.byteOffset??0;
  if(!C||!size||!assets.apolloAccess(bin,start,v.byteLength,offset,a.count,size*C.BYTES_PER_ELEMENT,v.byteStride??0))
    throw Error('Invalid Apollo GLB accessor.');
  return new C(bytes,base+start+offset,a.count*size);
 }
 const ibm=accessor(json.skins[0].inverseBindMatrices);
 const bind=Array.from({length:ibm.length/16},(_,i)=>ibm.subarray(i*16,i*16+16));
 function image(i){
  const a=json.images[i],v=json.bufferViews[a.bufferView],offset=v.byteOffset??0;
  if(!assets.apolloRange(bin,offset,v.byteLength))throw Error("Invalid Apollo GLB image.");
  return new Blob([new Uint8Array(bytes,base+offset,v.byteLength)],{type:a.mimeType});
 }
 return {json,bind,image,accessor};
}

const vertex=`#version 300 es
layout(location=0) in vec3 pos;
layout(location=1) in vec3 normal;
layout(location=2) in vec2 uv;
layout(location=3) in uvec4 joints;
layout(location=4) in vec4 weights;
layout(location=5) in vec4 bakedColor;
uniform bool baked;
uniform vec2 activeGrip;
uniform highp uvec3 leftPressureGlove;
uniform highp uvec3 rightPressureGlove;
out float gripBacking;
float glove(uvec3 mask,uint joint){
 return float((mask[joint >> 5u] >> (joint & 31u)) & 1u);
}
float engaged(uint joint){
 return activeGrip.x*glove(leftPressureGlove,joint)+activeGrip.y*glove(rightPressureGlove,joint);
}
uniform vec4 baseColor;
flat out vec4 surfaceColor;
layout(std140) uniform ApolloJoints { mat4 bones[89]; };
uniform vec3 eye;
uniform vec4 basis;
uniform vec2 optics;
uniform vec2 roll;
uniform vec2 depthClip;
out vec2 tex;
out vec3 n;
out vec3 world;
out vec3 surfacePoint;
out vec3 textileNormal;
void main(){
 mat4 skin=baked?bones[joints.x]:(weights.x*bones[joints.x]+weights.y*bones[joints.y]+weights.z*bones[joints.z]+weights.w*bones[joints.w]);
 gripBacking=0.;
 if(!baked && (activeGrip.x+activeGrip.y)>0.)
   gripBacking=weights.x*engaged(joints.x)+weights.y*engaged(joints.y)+weights.z*engaged(joints.z)+weights.w*engaged(joints.w);
 world=(skin*vec4(pos,1.)).xyz;
 vec3 p=world-eye;
 vec3 q=vec3(basis.x*p.x+basis.y*p.z,p.y,-basis.y*p.x+basis.x*p.z);
 vec3 a=vec3(q.x,basis.z*q.y+basis.w*q.z,-basis.w*q.y+basis.z*q.z);
 gl_Position=vec4((roll.x*a.x+roll.y*a.y)*optics.x,(-roll.y*a.x+roll.x*a.y)*optics.y,-depthClip.x*a.z-depthClip.y,-a.z);
 tex=uv;n=mat3(skin)*normal;surfacePoint=pos;textileNormal=normal;surfaceColor=baked?bakedColor:baseColor;
}`;
const fragment=sunVisibility=>`#version 300 es
precision highp float;
uniform vec3 sunDirection;
uniform vec3 eye;
uniform bool firstPerson;
uniform bool stockEyeSeat;
uniform int interiorOptic;
uniform int helmetInteriorPart;
uniform vec3 helmetForward;
uniform vec3 stockVisorCenter;
uniform float plume;
flat in vec4 surfaceColor;
uniform bool mapped;
uniform sampler2D albedo;
in vec2 tex;
in vec3 n;
in vec3 world;
in vec3 surfacePoint;
in vec3 textileNormal;
uniform bool pressureFabric;
in float gripBacking;
out vec4 pix;
${sunVisibility?`uniform bool stationSun;
uniform highp sampler2DShadow sunMap;
uniform int detailedShadow;
uniform float renderFraction;
${sunVisibility}`:""}
void main(){
 if(plume>0.){
    float a=pow(max(1.-tex.x,0.),2.2)*plume;
    pix=vec4(mix(vec3(.85,.96,1.),vec3(.19,.57,.88),tex.x),a);
    return;
 }
 // All derivative lanes are evaluated before the near-eye discard or
 // fragment-dependent material tests. Rest-space metres stay on the suit
 // through skinning; no projected/world coordinates are used for patterns.
 vec3 restFootprint=fwidth(surfacePoint);
 if(firstPerson && !stockEyeSeat && distance(world,eye)<.20)discard;
 if(interiorOptic>0){
   float incidence=abs(dot(normalize(eye-world),normalize(n)));
   float alpha=.065*smoothstep(.58,.97,1.-incidence);
   pix=vec4(mix(vec3(.22,.30,.34),surfaceColor.rgb,.23),alpha);
   return;
 }
 vec3 color=surfaceColor.rgb;
 if(mapped)color*=texture(albedo,tex).rgb;
 vec3 N=normalize(n);
 if(helmetInteriorPart>0){
   // Light enters through the front aperture, not the opaque pressure shell.
   vec3 linerNormal=faceforward(N,world-eye,N);
   float entry=smoothstep(.48,.78,dot(helmetForward,sunDirection));
   float incidence=max(0.,dot(linerNormal,sunDirection));
   float sun=entry*incidence;
   ${sunVisibility?"if(stationSun&&sun>0.)sun*=shadowAt(world,linerNormal,incidence);":""}
   // The recessed shell absorbs more bounce than the visor's exposed frame.
   // Orient the lobe toward the aperture, not the camera or the screen edge.
   // Diffuse bounce arrives from the finite stock aperture, not a collimated
   // ray parallel to the helmet axis. Pose both ends in the same space.
   // Only the exposed visor frame sees the finite opening. Keep the original
   // broader ambient response on the recessed pressure shell and neck ring.
   vec3 bounceDirection=helmetForward;
   if(helmetInteriorPart==3)bounceDirection=normalize(stockVisorCenter-world);
   float opening=.24+.76*max(0.,dot(linerNormal,bounceDirection));
   vec3 bounce=helmetInteriorPart==1?vec3(.025,.032,.044):
               helmetInteriorPart==2?vec3(.052,.064,.080):vec3(.082,.100,.124);
   vec3 indirect=bounce*(.61+.89*opening);
   ${sunVisibility?`if(stationSun&&earthLighting.w>0.){
     float aperture=smoothstep(-earthLighting.w,.60,dot(helmetForward,normalize(earthLighting.xyz)));
     indirect+=earthFill(linerNormal)*aperture*.48;
   }`:""}
   vec3 liner=color*(indirect+sun*vec3(.40,.36,.30));
   pix=vec4(pow(max(liner,0.),vec3(.45455)),1.);
   return;
 }
 float clothNap=0.;
 if(pressureFabric){
   vec3 w=abs(textileNormal); w*=w; w*=w;
   w/=max(dot(w,vec3(1.)),.001);
   vec3 q=abs(fract(surfacePoint*vec3(16.,12.,16.)+.5)-.5)*2.;
   // Soft raised panels with recessed stitching at their rounded edges.
   // Project onto the three rest axes and blend by the rest normal.
   vec3 edge=max(q.yzx,q.zxy)+.22*min(q.yzx,q.zxy);
   vec3 quilt=1.-smoothstep(vec3(.68),vec3(1.08),edge);
   vec3 phase=sin(surfacePoint*vec3(132.,162.,141.));
   vec3 projected=max(restFootprint.yzx,restFootprint.zxy);
   vec3 quiltVisibility=1.-smoothstep(vec3(.014),vec3(.041),projected);
   vec3 yarnVisibility=1.-smoothstep(vec3(.006),vec3(.018),projected);
   clothNap=.16*dot((quilt-.62)*quiltVisibility,w)
           +.052*dot(phase.yzx*phase.zxy*yarnVisibility,w);
   color*=1.+clothNap;
 }
 float direct=max(dot(N,sunDirection),0.);
 ${sunVisibility?"float sunVisibility=stationSun&&direct>0.?shadowAt(world,N,direct):1.;":"const float sunVisibility=1.;"}
 vec3 diffuseFill=vec3(.035,.079,.118)*max(0.,dot(N,vec3(.46,-.80,-.35)));
 ${sunVisibility?"if(stationSun&&earthLighting.w>0.)diffuseFill=earthFill(N);":""}
 vec3 lit=color*(vec3(.15,.18,.23)+diffuseFill+direct*sunVisibility*vec3(1.08,1.04,.94));
 if(!mapped&&surfaceColor.a<.99){
   vec3 V=normalize(eye-world);
   if(surfaceColor.a<.3){
     // Faint weave locked to the stitched piece, not to the world or screen.
     vec3 u=surfacePoint*760.;
     vec3 a=abs(N);
     float pattern=sin(u.y)*sin(mix(u.z,u.x,step(.52,a.z)));
     float coverage=1.-smoothstep(.8,3.4,length(restFootprint)*760.);
     lit*=1.+.055*pattern*coverage;
   }
   float metal=smoothstep(.50,.93,surfaceColor.a);
   ${sunVisibility?"if(stationSun&&earthLighting.w>0.)lit+=earthMetal(N,V,metal*.30);":""}
   float facing=max(dot(V,N),0.);
   float h=max(dot(N,normalize(sunDirection+V)),0.);
   float h2=h*h,h4=h2*h2,h8=h4*h4,h16=h8*h8,h32=h16*h16;
   float spec=mix(h8*h4*h,h32*h16*h4*h,metal);
   lit+=mix(vec3(.66,.74,.82),mix(vec3(.60,.71,.78),color,.46),metal)*(max(.0,1.-facing)*.035+spec*mix(.10,.48,metal)*sqrt(direct)*sunVisibility);
 }
 // Warm woven backings on the real pressure gloves distinguish fingers
 // from the cool metal they're curled around. Keep the ordinary texture
 // shading and depth; do not draw a screen-space marker or lift the rod.
 if(gripBacking>0.){
   float padding=smoothstep(.23,.81,gripBacking);
   float exposure=clamp(.28+.58*direct*sunVisibility+.18*max(dot(N,vec3(.46,-.80,-.35)),0.),0.,1.);
   float grain=dot(color,vec3(.2126,.7152,.0722));
   vec3 aramid=mix(vec3(.84,.56,.28),vec3(.95,.82,.58),smoothstep(.06,.42,grain));
   vec3 textile=aramid*exposure*(.78+.22*smoothstep(.035,.34,grain));
   lit=mix(lit,textile+lit*.24,padding*.86);
 }
 pix=vec4(pow(max(lit,0.),vec3(.45455)),1.);
}`;
function program(gl,sunVisibility){
 const p=gl.createProgram();
 for(const [kind,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment(sunVisibility)]]){
  const s=gl.createShader(kind);gl.shaderSource(s,src);gl.compileShader(s);
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
  gl.attachShader(p,s);gl.deleteShader(s);
 }
 gl.linkProgram(p);
 if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
 return p;
}
function requireApolloGraphics(gl,body){
 const code=gl.getError();
 if(gl.isContextLost()||code!==gl.NO_ERROR)throw Error("Apollo WebGL initialization failed ("+code+").");
 return body;
}
export async function loadApolloBody(gl,url,rig,sunVisibility,assets){
 const response=await fetch(url);
 if(!response.ok)throw Error('Apollo mesh: '+response.status);
 const raw=await response.arrayBuffer();
 // The Wosy eye registration belongs only to this exact original skin.
 const hash=await globalThis.crypto.subtle.digest("SHA-256",raw);
 if(!assets.apolloStock(hash))throw Error("Unexpected Apollo suit asset.");
 const asset=openApolloGLB(raw,assets), pose=new ApolloPose(asset,rig,assets);
 const textures=[];
 const TEX=8;
 for(let i=0;i<asset.json.images.length;i++){
  const pixels=await createImageBitmap(asset.image(i),{colorSpaceConversion:'none'});
  const tex=gl.createTexture();
  gl.activeTexture(gl.TEXTURE0+TEX);gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.SRGB8_ALPHA8,gl.RGBA,gl.UNSIGNED_BYTE,pixels);pixels.close();
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.generateMipmap(gl.TEXTURE_2D);
  textures.push(tex);
 }
 const meshes=[];
 for(const node of asset.json.nodes){
  if(node.mesh===undefined||node.skin!==0)continue;
  const flags=assets.apolloMesh(node.name);
  for(const part of asset.json.meshes[node.mesh].primitives){
   const vao=gl.createVertexArray();gl.bindVertexArray(vao);
   for(const [i,key,dim] of [[0,'POSITION',3],[1,'NORMAL',3],[2,'TEXCOORD_0',2],[3,'JOINTS_0',4],[4,'WEIGHTS_0',4]]){
    const data=asset.accessor(part.attributes[key]);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
    gl.enableVertexAttribArray(i);
    if(i===3)gl.vertexAttribIPointer(i,dim,data instanceof Uint8Array?gl.UNSIGNED_BYTE:gl.UNSIGNED_SHORT,0,0);
    else gl.vertexAttribPointer(i,dim,gl.FLOAT,false,0,0);
   }
   const indices=asset.accessor(part.indices);
   const elements=gl.createBuffer();
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,elements);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
   let nearElements=null,nearCount=0;
   if(flags&2){
    const names=asset.json.skins[0].joints.map(i=>asset.json.nodes[i].name);
    const sleeve=assets.apolloSleeve(names,asset.accessor(part.attributes.JOINTS_0),
      asset.accessor(part.attributes.WEIGHTS_0),indices);
    nearElements=gl.createBuffer();nearCount=sleeve.length;
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,nearElements);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,sleeve,gl.STATIC_DRAW);
   }
   const mat=asset.json.materials[part.material].pbrMetallicRoughness;
   const tex=mat.baseColorTexture?textures[asset.json.textures[mat.baseColorTexture.index].source]:null;
   const mesh={flags,vao,first:(flags&1)!==0,elements,nearElements,nearCount,len:indices.length,kind:indices instanceof Uint16Array?gl.UNSIGNED_SHORT:gl.UNSIGNED_INT,tex,color:mat.baseColorFactor??[1,1,1,1]};
   meshes.push(mesh);
  }
 }
 if(!meshes.length)throw Error("Missing Apollo suit meshes.");
 return requireApolloGraphics(gl,renderAvatar(gl,pose,meshes,false,sunVisibility,true));
}

function renderAvatar(gl,pose,meshes,hasEquipment=false,sunVisibility,stock=false){
 const p=program(gl,sunVisibility);
 const U=Object.fromEntries(['eye','basis','optics','roll','depthClip','sunDirection','firstPerson','stockEyeSeat','plume','interiorOptic','helmetInteriorPart','helmetForward','stockVisorCenter','baseColor','baked','mapped','albedo','pressureFabric','activeGrip','leftPressureGlove','rightPressureGlove'].map(n=>[n,gl.getUniformLocation(p,n)]));
 const S=sunVisibility?Object.fromEntries(['stationSun','sunMap','detailedShadow','renderFraction','earthLighting'].map(n=>[n,gl.getUniformLocation(p,n)])):null;
 const gloveMasks=pose.gloveMasks??[new Uint32Array(3),new Uint32Array(3)];
 gl.useProgram(p);
 gl.uniform3uiv(U.leftPressureGlove,gloveMasks[0]);gl.uniform3uiv(U.rightPressureGlove,gloveMasks[1]);
 const unlitEarth=new Float32Array(4);
 const UBO=3, TEX=8, palette=gl.createBuffer();
 gl.uniformBlockBinding(p,gl.getUniformBlockIndex(p,'ApolloJoints'),UBO);
 gl.bindBuffer(gl.UNIFORM_BUFFER,palette);gl.bufferData(gl.UNIFORM_BUFFER,pose.palette.byteLength,gl.DYNAMIC_DRAW);
 const pass=pose.rig.handPolicy.suitPass;
 if(pass.equip(hasEquipment))meshes.push(...rigidMesh(gl,pose.rig.handPolicy,createEquipment(pose.rig.neutralControls(),pose.rig.handPolicy)));
 const plume=createPlume(gl,pose.rig.handPolicy.plumeMesh());
 const defaults=pass.defaults(),sun=defaults.slice(0,3),rollBasis=defaults.slice(3,5),clip=defaults.slice(5);
 const plumes=Array.from({length:pass.plumes(-1)},(_,i)=>({...plume,joint:pass.plumes(i)}));
 gl.bindVertexArray(null);
 let last=null,visor=null;
 return {
  stockEyeSeat:stock,
  draw(frame,{camera, optics, thirdPerson=false, sunDirection=sun, roll=rollBasis,stationSun=false,earthLighting,shadowDetail=false,renderFraction=1,depthClip=clip,...opts}){
   last=pose.solve(frame,opts);visor=null;
   gl.useProgram(p);gl.uniform3fv(U.eye,camera.eye);
   const mode=pass.seatMode(thirdPerson,Boolean(opts.cameraTransfer),stock,frame[32]),flags=pass.flags(mode);
   gl.uniform2f(U.activeGrip,pass.grip(mode,last.activeGrip?.[0]??0),pass.grip(mode,last.activeGrip?.[1]??0));
   if(S){
    gl.uniform1i(S.sunMap,2);
    gl.uniform1i(S.stationSun,Number(stationSun));
    if(stationSun){
     gl.uniform1i(S.detailedShadow,Number(shadowDetail));
     gl.uniform1f(S.renderFraction,renderFraction);gl.uniform4fv(S.earthLighting,earthLighting??unlitEarth);
    }
   }
   const basis=pose.rig.handPolicy.cameraBasis(camera.yaw,camera.pitch);
   gl.uniform4f(U.basis,basis[0],basis[1],basis[2],basis[3]);
   gl.uniform2fv(U.depthClip,depthClip);gl.uniform2fv(U.optics,optics);gl.uniform2fv(U.roll,roll);gl.uniform3fv(U.sunDirection,sunDirection);
   gl.uniform1i(U.albedo,TEX);gl.uniform1f(U.plume,0);gl.uniform1i(U.firstPerson,flags&1);
   gl.bindBuffer(gl.UNIFORM_BUFFER,palette);gl.bufferSubData(gl.UNIFORM_BUFFER,0,last.palette);
   gl.bindBufferBase(gl.UNIFORM_BUFFER,UBO,palette);gl.activeTexture(gl.TEXTURE0+TEX);
   const fullInterior=(flags&2)!==0;
   gl.uniform1i(U.stockEyeSeat,Number(fullInterior));
   gl.uniform1i(U.interiorOptic,0);gl.uniform1i(U.helmetInteriorPart,0);
   if(fullInterior){
    gl.uniform3fv(U.helmetForward,last.helmetForward);
    // The original, hash-registered visor and lining share rigid Chest slot 5.
    // +X is outward; coordinates are within the clear stock visor bounds.
     const [joint,...point]=pose.rig.handPolicy.helmetAnchor();
    gl.uniform3fv(U.stockVisorCenter,pose.rig.handPolicy.arm.transform(last.palette.subarray(joint*16,(joint+1)*16),point));
   }
   let lining=0, fabric=false;
   gl.uniform1i(U.pressureFabric,0);
   for(const m of meshes){
    const command=pass.mesh(mode,Boolean(m.first),m.flags,Boolean(m.nearElements));
    if(command===1){visor=m;continue;}
    if(command===0)continue;
    const inside=command>>>4;
    if(inside!==lining){gl.uniform1i(U.helmetInteriorPart,inside);lining=inside;}
    const useFabric=(command&4)!==0;
    if(useFabric!==fabric){gl.uniform1i(U.pressureFabric,useFabric);fabric=useFabric;}
    gl.bindVertexArray(m.vao);
    if(m.tex)gl.bindTexture(gl.TEXTURE_2D,m.tex);
    gl.uniform1i(U.mapped,Boolean(m.tex));gl.uniform1i(U.baked,Boolean(m.baked));
    if(m.baked){
     gl.vertexAttrib4f(4,1,0,0,0);
     const cull=pass.cull(mode)&&!gl.isEnabled(gl.CULL_FACE);
     if(cull)gl.enable(gl.CULL_FACE);
     const range=m.ranges?.[pass.range(mode,Boolean(last.detailedHand))];
     const args=[thirdPerson,m.len,m.nearCount,m.closeCount,range?.[0]??-1,range?.[1]??0];
     gl.drawElements(gl.TRIANGLES,pass.baked(0,...args),gl.UNSIGNED_SHORT,pass.baked(1,...args)*2);
     if(cull)gl.disable(gl.CULL_FACE);
    }else{
     gl.uniform4fv(U.baseColor,m.color);
     const near=(command&8)!==0;
     gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,near?m.nearElements:m.elements);
     gl.drawElements(gl.TRIANGLES,near?m.nearCount:m.len,m.kind,0);
    }
   }
   if(lining)gl.uniform1i(U.helmetInteriorPart,0);
   if(pass.plume(last.plume)){
    gl.depthMask(false);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE);
    gl.uniform1f(U.plume,last.plume);gl.uniform1i(U.baked,0);gl.vertexAttrib4f(4,1,0,0,0);
    for(const m of plumes){
     gl.bindVertexArray(m.vao);gl.vertexAttribI4ui(3,m.joint,0,0,0);
     gl.drawArrays(gl.TRIANGLES,0,m.len);
    }
    gl.disable(gl.BLEND);gl.depthMask(true);
   }
   gl.bindVertexArray(null);gl.vertexAttrib4f(3,0,0,0,1);
  },
  drawInteriorVisor(){
   if(!visor)return;
   gl.useProgram(p);gl.uniform1i(U.baked,0);gl.uniform1f(U.plume,0);
   gl.depthMask(false);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
   gl.bindVertexArray(visor.vao);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,visor.elements);
   gl.uniform1i(U.interiorOptic,1);gl.uniform4fv(U.baseColor,visor.color);
   gl.drawElements(gl.TRIANGLES,visor.len,visor.kind,0);
   gl.disable(gl.BLEND);gl.depthMask(true);gl.uniform1i(U.interiorOptic,0);gl.bindVertexArray(null);
  },
  diagnostics:()=>last?.joints,
 };
}

// Round the load-bearing silhouette; seams and fasteners are physical geometry.
function rigidMesh(gl,hand,groups){
 // Draw the near prefix or the full rigid suit as one indexed batch. The
 // original bone palette supplies transforms without CPU vertex uploads.
 const vao=gl.createVertexArray();gl.bindVertexArray(vao);
 const {vertices,indices,joints,copies,ranges,packed,nearCount,closeCount}=hand.packSuit(groups);
 const src=Uint16Array.from(indices),data=packed<0?src:new Uint16Array(packed);
 for(const [start,count,dest] of copies)data.set(src.subarray(start,start+count),dest);
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,data,gl.STATIC_DRAW);
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);
 for(const [i,n,offset] of [[0,3,0],[1,3,12],[5,4,24]]){
  gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,40,offset);
 }
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Uint8Array(joints),gl.STATIC_DRAW);
 gl.enableVertexAttribArray(3);gl.vertexAttribIPointer(3,1,gl.UNSIGNED_BYTE,1,0);
 return [{vao,len:indices.length,nearCount,closeCount,first:true,baked:true,ranges}];
}
function metalShop(hand){
 const groups=[];
 const get=(joint,color,first,detail=0)=>{let g=groups.find(g=>g.joint===joint&&g.color===color&&g.first===first&&g.detail===detail);
  if(!g){g={joint,color,first,detail,buf:[]};groups.push(g);}return g.buf;};
 const box=(j,c,h,k,first,r)=>hand.boxInto(get(j,k,first),c,h,r);
 const tube=(j,pts,rad,mat,first,sides,caps)=>
  hand.tubeInto(get(j,mat,first),pts,Array.isArray(rad)?rad:Array(pts.length).fill(rad),sides,caps);
 const shell=(joint,center,rx,ry,rz,color,visibility,detail)=>
  hand.shellInto(get(joint,color,visibility,detail),joint,center,rx,ry,rz);
 return {groups,shell,box,tube};
}
function createEquipment(neutralControls,hand){
 const {groups,box,tube}=metalShop(hand);
 hand.equipmentCatalog({box,tube},neutralControls);
 return groups;
}
function createPlume(gl,source){
 const vao=gl.createVertexArray(),buffer=gl.createBuffer();
 gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
 gl.bufferData(gl.ARRAY_BUFFER,source,gl.STATIC_DRAW);
 gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,20,0);
 gl.enableVertexAttribArray(2);gl.vertexAttribPointer(2,2,gl.FLOAT,false,20,12);
 return {vao,len:source.length/5};
}

// Original low-poly EVA suit. No download, imported topology, texture, or bone store.
export function loadProceduralSuit(gl,rig){
 const hand=rig.handPolicy, {groups,shell,box,tube}=metalShop(hand);
 hand.bodyCatalog({shell,box,tube});
 return requireApolloGraphics(gl,renderAvatar(gl,new ProceduralPose(rig),rigidMesh(gl,rig.handPolicy,[...groups,...createEquipment(rig.neutralControls(),rig.handPolicy)]),true));
}

export class ProceduralPose{
 constructor(rig){this.palette=new Float32Array(rig.handPolicy.skeletonSize(0)*16);this.rig=rig;}
 solve(frame,options={}){
  const eye=Array.from(frame.slice(0,3));
  const {body,head}=this.rig.axes(frame);
  const {arm,poseChoice,wristRoute,armExtent,poseBinding}=this.rig.handPolicy;
  const gear=arm.worldBasis(false,eye,body);
  const helmet=arm.worldBasis(false,eye,head);
  this.palette.set(gear,poseBinding(2,0,0));this.palette.set(helmet,poseBinding(2,0,1));
  const {plume,controls}=this.rig.equipment(this.palette,frame,gear);
  const grip=arm.gripStrength(frame[8]),debug={},contact=arm.contact(0,options.contact===undefined?0:1,grip,frame[15])?this.rig.stationGrip(frame):options.contact;
  let detailedHand=Boolean(contact);
  const wristFrame=poseBinding(0,0,options.wrist!=null)?options.wrist:arm.authoredWrist(frame.slice(12,15));
  const upperLength=armExtent(0),foreLength=armExtent(1),palmDepth=armExtent(2);
  const aim=(a,b)=>arm.aim(a,b,body.up,body.right);
  for(let lane=0;lane<2;lane++){
   const i=this.rig.handPolicy.rigControl(3,lane),s=poseBinding(1,i,0);
   let a=arm.shoulder(gear,s);
   const control=controls[i];
   let controlAxis,rest,reach,route,objectPole,ambient,rail,objectMotion,reachTarget,target;
   const reachOps={
    1:()=>{const handle=arm.transform(gear,control.handle);controlAxis=arm.control(gear,control.handle,control.stem);rest=arm.rest(handle,controlAxis,0);},
    2:()=>{reach=arm.reach(i,grip);route=arm.route(0,i,Number(Boolean(contact)),reach,frame[15]);},
    3:()=>{objectPole=arm.pole(body.right,body.up,s,0);ambient=route&8?this.rig.ambientGrip(i,palmDepth):null;},
    4:()=>{rail=arm.rail(!!contact,i,reach,frame[9]);},
    5:()=>{const use=arm.grip(route,!!ambient,0,0,0),op=poseChoice(0,Boolean(ambient),use&1);objectMotion=op===1?ambient:op===2?this.rig.objectPose(a,rest,objectPole,body.forward):null;},
    6:()=>{const op=wristRoute(0,route&3,Number(Boolean(objectMotion)),reach);reachTarget=op===0?rest:op===1?this.rig.approach(rest,contact,reach,!!(rail&4)):arm.mix(rest,wristFrame,reach);},
    7:()=>{target=arm.carryTarget(reachTarget,objectMotion,null);},
    8:()=>{a=arm.extend(a,target,reach,Boolean(contact),frame[19]);}
   };
   for(let slot=0,op;(op=this.rig.handPolicy.reachStep(slot));slot++)reachOps[op]();
   const pole=objectPole;
   let M,alignment,hand,palm,shift;
   const palmAt=at=>arm.palm(at,hand,body.up,body.right,alignment,!!(rail&2));
   const fitOps={
    1:()=>{M=this.rig.elbow(a,target,upperLength,foreLength,pole);},
    2:()=>{alignment=this.rig.railArticulation(reach,0,!!(rail&2),i).palm;},
    3:()=>{
     const direction=this.rig.handPolicy.suitDirection(rail&2,options.gripForward!=null,contact!=null);
     hand=arm.carryDirection(controlAxis,objectMotion,[null,contact?.direction,options.gripForward,head.forward][direction],true,alignment);
    },
    4:()=>{palm=palmAt(M.wrist);},
    5:()=>{shift=this.rig.handPolicy.hand(this.palette,palm,contact,eye,frame[20],reach);},
    6:()=>{detailedHand=true;},
    7:()=>{M=this.rig.elbow(a,arm.offset(M.wrist,shift,1),upperLength,foreLength,pole);},
    8:()=>{palm=palmAt(M.wrist);},
    9:()=>{this.rig.handPolicy.hand(this.palette,palm,contact,eye,frame[20],reach,true);}
   };
   for(let slot=0,op;(op=this.rig.handPolicy.refitStep(slot,i,Boolean(shift)));slot++)fitOps[op]();
   const poseRecord={1:()=>aim(a,M.elbow),2:()=>aim(M.elbow,M.wrist),3:()=>palm};
   for(const op of this.rig.handPolicy.armSteps(0))this.palette.set(poseRecord[op](),poseBinding(3,i,op));
   debug[i?'Right':'Left']={shoulder:a,elbow:M.elbow,wrist:M.wrist,palm:arm.offset(M.wrist,hand,palmDepth),requested:target,error:M.wristError};
  }
  return {palette:this.palette,joints:debug,detailedHand,plume};
 }
}
