float shadowAt(vec3 p,vec3 n,float direct){
 if(detailedShadow==0){
   vec3 u=lightClip(p+n*.012)*.5+.5;
   if(any(greaterThan(u,vec3(1.)))||any(lessThan(u,vec3(0.))))return 1.;
   float shade=texture(sunMap,vec3(u.xy,u.z-.00112));
   if(shade>.002&&shade<.998){
     // The sun-map footprint stays fixed as adaptive render quality changes.
     // Refine only the hardware-filtered edge in shadow-map texel units.
     vec2 off=vec2(.71,.61)/vec2(textureSize(sunMap,0));
     shade=.40*shade+.30*texture(sunMap,vec3(u.xy+off,u.z-.00112))
                     +.30*texture(sunMap,vec3(u.xy-off,u.z-.00112));
   }
   return shade;
 }
 float incline=1.-direct;
 vec3 u=lightClip(p+n*(.004+.005*incline))*.5+.5;
 if(any(greaterThan(u,vec3(1.)))||any(lessThan(u,vec3(0.))))return 1.;
 float depth=u.z-(.00021+.00030*incline);
 return texture(sunMap,vec3(u.xy,depth));
}
