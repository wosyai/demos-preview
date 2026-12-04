#version 300 es
precision highp float;
in vec3 surface;
in vec3 world;
in vec2 material;
flat in int metalFinish;
flat in int cargoCollar;
in vec3 fittedNormal;
in vec2 armUV;
out vec4 pix;
{{orbital:0}}
{{orbital:1}}
{{orbital:2}}
vec3 interactionLight(vec3 lit,vec3 n){
 float rim=1.-abs(dot(n,normalize(eye-world)));
 return mix(lit,vec3(.17,.93,.86),.30+.60*rim*rim);
}
vec3 equipmentLight(vec3 lit,vec3 n,vec3 worldDx,vec3 worldDy){
 if(!equipmentSurface())return lit;
 vec3 highlighted=interactionLight(lit,n);
 if(equipmentRailCue==0)return highlighted;
 // Keep the cue between the glove and plaque, on the camera-facing tube's upper projection.
 float across=abs(world.x-mix(equipmentLow.x,equipmentHigh.x,.582));
 vec3 p=toEye(world);
 vec3 axis=toEye(vec3(world.x,mix(equipmentLow.yz,equipmentHigh.yz,.5)));
 if(axis.z>=-.05||p.z>=-.05)return highlighted;
 // Compare to the projected axis at the same depth, rather than painting around the cylinder by world height.
 float lift=p.y-axis.y*(p.z/axis.z);
 float radius=.5*min(equipmentHigh.y-equipmentLow.y,equipmentHigh.z-equipmentLow.z);
 float tip=.70*radius-.36*across;
 float aaX=clamp(abs(worldDx.x)+abs(worldDy.x),.002,.012);
 float aaY=clamp(length(worldDx.yz)+length(worldDy.yz)+.36*aaX,.002,.012);
 float ends=1.-smoothstep(.068,.068+aaX,across);
 float stroke=1.-smoothstep(.007,.007+aaY,abs(lift-tip));
 // Leave the keyboard strip clear; the visible metal is still selectable when the cue is cropped.
 float aboveControls=smoothstep(-.86,-.83,p.y*optics.y/-p.z);
 return mix(highlighted,vec3(.85,1.,.94),.94*ends*stroke*aboveControls);
}
void main(){
 vec3 worldDx=dFdx(world),worldDy=dFdy(world);
 vec3 normal=normalize(cross(worldDx,worldDy));
 if(eva==1){
   if(material.y>=1.098){
     int address=int(round((material.y-1.10)*100.))+1;
     vec3 idle=vec3(.15,.23,.24);
     vec3 litLens=address<=2?vec3(1.,.57,.14):address==5?vec3(1.0,.63,.28):address==4?vec3(.40,.81,1.):vec3(.43,.89,.90);
     if(address==4){
      pix=vec4(idle,1.);return;
     }
     // The plate is a navigation waypoint, not a competing button when its rail is selectable.
     bool railActionCue=equipmentRailCue!=0&&equipmentRailCue==address;
     pix=vec4(address==routeLens&&!railActionCue?mix(litLens,vec3(.84,1.,.90),routeReach?.48:.0):idle,1.);return;
   }
   if(dot(fittedNormal,fittedNormal)>.2)normal=normalize(fittedNormal);
   if(dot(normal,eye-world)<0.)normal=-normal;
   vec3 lit=equipmentLight(sunColor(normal,worldDx,worldDy),normal,worldDx,worldDy);
   // 4202 is the existing metal front actuation plate, not its route
   // lens, cyan indicator strip, or the surrounding recessed housing.
   // Match only its physical face inside the original Wosy hit range.
   bool fillPlate=cargoReady==4202&&abs(material.y-.64)<.0002&&
       all(greaterThanEqual(world,vec3(1.045,-.385,-4.888)))&&
       all(lessThanEqual(world,vec3(1.455,-.215,-4.879)));
   if(fillPlate||(cargoCollar==1&&cargoReady==4201))lit=interactionLight(lit,normal);
   pix=vec4(lit,1.);return;
 }
 float overhead=smoothstep(-1.2,1.52,world.y);
 float local=smoothstep(.0,1.,.65+.35*cos((world.z+9.4)*3.53));
 float amber=exp(-.76*dot(world-vec3(.85,-.23,-2.2),world-vec3(.85,-.23,-2.2)));
 float west=smoothstep(-.3,2.0,world.x);
 vec3 light=vec3(.35,.46,.51)+vec3(.28,.34,.36)*(overhead*.48+local*.42)+vec3(.34,.30,.19)*amber+vec3(.06,.19,.24)*west;
 float angle=abs(dot(normal,normalize(vec3(.34,.83,-.24))));
 float haze=smoothstep(4.,14.,distance(world,eye));
 vec3 col=surface*(light+.18*angle)*material.x+surface*material.y*.64;
 col=mix(col,vec3(.056,.115,.137),haze*.37);
 pix=vec4(equipmentLight(pow(clamp(col,0.,1.),vec3(.79)),normal,worldDx,worldDy),1.);
}