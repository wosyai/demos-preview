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
 void main(){
   vec3 albedo=shade.rgb*(painted?textureLod(map,st*vec2(.5,1.),0.).rgb:vec3(1.));
   // The original fruit maps just 13 UV samples into color swatches.
   // Keep those for stem and leaf and triplanar-wrap only the red skin.
   vec3 n=normalize(normal);
   float peel=painted?smoothstep(.71,.88,st.x):0.;
   vec3 p=.5+.46*rest;
   vec3 weight=rest*rest;weight*=weight;weight/=max(.00001,dot(weight,vec3(1.)));
   vec3 skin=texture(map,vec2(.5+.5*p.z,p.y)).rgb*weight.x+
             texture(map,vec2(.5+.5*p.x,p.z)).rgb*weight.y+
             texture(map,vec2(.5+.5*p.x,p.y)).rgb*weight.z;
   albedo=mix(albedo,skin*shade.rgb,peel*.94);
   vec3 lit=albedo*(.55+.45*max(0.,dot(n,sun)));
   vec3 view=normalize(eye-surfacePoint);
   float rim=1.-abs(dot(n,view));
   // Only the red peel receives the wax lobe, never the stem or highlight.

   float shine=pow(max(0.,dot(reflect(-sun,n),view)),23.);
   lit+=vec3(.13,.11,.085)*peel*shine*max(0.,dot(n,sun));
   vec3 blue=vec3(.28,.79,1.0)*(.86+.09*rim*rim+.05*clamp(dot(lit,vec3(.2126,.7152,.0722)),0.,1.))
;
   color=vec4(reachable?blue:lit,1.);
 }