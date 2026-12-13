
uniform vec4 earthLighting;
float earthPhase(vec3 planet){
 // Hemisphere contribution follows illuminated fraction. Bound the
 // stylized Earth-shine floor to retain existing night navigation.
 return mix({{material:109:1:8}},1.,smoothstep(-1.,{{material:110:1:8}},-dot(planet,sunDir)));
}
vec3 earthFill(vec3 n){
 vec3 planet=normalize(earthLighting.xyz);
 float r=earthLighting.w;
 float mu=dot(n,planet);
 float horizon=(1.-abs(mu));
 float spread={{material:111:1:8}}*r*horizon*horizon;
 float lighting=(max(0.,mu)+spread)*smoothstep(-r,r*.42,mu);
 return vec3({{material:103:1:8}},{{material:104:1:8}},{{material:105:1:8}})*earthPhase(planet)*lighting;
}
vec3 earthMetal(vec3 n,vec3 v,float metal){
 vec3 planet=normalize(earthLighting.xyz);
 float angular=dot(planet,reflect(-normalize(v),n));
 float outer=sqrt(max(0.,1.-earthLighting.w*earthLighting.w));
 float gain=smoothstep(outer-{{material:112:1:8}},min(1.,outer+{{material:112:1:8}}),angular);
 return vec3({{material:106:1:8}},{{material:107:1:8}},{{material:108:1:8}})*gain*earthPhase(planet)*metal;
}
