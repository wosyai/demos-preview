#version 300 es
 precision highp float;
 in vec3 normal;
 in vec3 surfacePoint;
 uniform vec3 eye;
 uniform bool reachable;
 in vec2 st;in vec3 rest;
 uniform vec3 sun;
 uniform vec4 shade;
 uniform sampler2D map;
 uniform bool painted;
 out vec4 color;
 uniform float meshRadius;
// Follow the ray behind the visible surface in its own material coordinates.
// The 2x2 tangent inverse uses the actual rotated/skinned triangle, not screen UV.
// Flat or grazing samples fade before the projected area degenerates.
vec3 recess(vec3 dx,vec3 dy,vec3 rx,vec3 ry,vec3 v,float depth){
 vec3 face=cross(dx,dy);
 face*=inversesqrt(max(dot(face,face),1.e-30));
 float facing=abs(dot(v,face));
 vec3 planeRay=cross(face,v);
 vec3 tangent=rx*dot(planeRay,dy)-ry*dot(planeRay,dx);
 float weight=smoothstep(.23,.50,facing)/max(.35,facing);
 return tangent*(depth*weight/max(dot(cross(dx,dy),face),1.e-16));
}
 void main(){
   vec3 albedo=shade.rgb*(painted?texture(map,st).rgb:vec3(1.));
   vec3 n=normalize(normal), lit=albedo*(.55+.45*max(0.,dot(n,sun)));
   float rim=1.-abs(dot(n,normalize(eye-surfacePoint)));
   vec3 blue=vec3(.28,.79,1.0)*(.86+.09*rim*rim+.05*clamp(dot(lit,vec3(.2126,.7152,.0722)),0.,1.))
;
   // Sparse lenticels, subtle streaks and wax specular in fruit coordinates.
   // The leaf, stem and interaction cue retain the original palette.
   vec3 cell=rest*29.;
   float fade=1.-smoothstep(.22,.81,length(fwidth(cell)));
   vec3 sx=dFdx(surfacePoint),sy=dFdy(surfacePoint),rx=dFdx(rest),ry=dFdy(rest);
   if(!reachable&&painted&&st.x>.88){
     // Pores in the pigment layer under the wax. Streaks and original
     // color-map registration remain on the front skin, including the stem.
     vec3 v=normalize(eye-surfacePoint);
     vec3 pigment=rest-recess(sx,sy,rx,ry,v,.014*meshRadius*fade);
     // Project on the constant dominant rest axis of this low-poly face.
     // A volumetric point grid can miss an entire planar slice.
     vec3 plane=abs(cross(rx,ry));
     vec2 sampleCell=(plane.z>=max(plane.x,plane.y)?pigment.xy:
                     plane.x>=plane.y?pigment.zy:pigment.xz)*21.;
     cell=vec3(sampleCell,0.);
     vec3 seed=fract(floor(cell)*vec3(.1031,.1030,.0973));
     seed+=dot(seed,seed.yzx+33.33);
     vec3 pore=fract((seed.xxy+seed.yzz)*seed.zyx);
     float freckle=1.-smoothstep(.084,.162,length(fract(sampleCell)-(.2+.6*pore.xy)));
     float vein=sin(dot(rest,vec3(28.,3.,35.))+sin(43.*rest.x));
     float wax=pow(max(0.,dot(reflect(-sun,n),normalize(eye-surfacePoint))),23.);
     lit*=1.+fade*.033*vein;
     lit+=vec3(.26,.19,.11)*freckle*fade+vec3(.13,.11,.085)*wax*max(0.,dot(n,sun));
   }
   color=vec4(reachable?blue:lit,1.);
 }