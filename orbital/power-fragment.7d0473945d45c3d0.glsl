#version 300 es
 precision highp float;
 uniform vec3 eye,sun;uniform bool reachable;
 in vec3 n,q,local;out vec4 color;
 void main(){
 vec3 z=normalize(n),v=normalize(eye-q),l=normalize(sun),h=normalize(l+v);
 float lambert=max(0.,dot(z,l));float highlight=pow(max(0.,dot(z,h)),22.);
 float rib=smoothstep(.77,.90,max(max(abs(local.x)*(1.-abs(z.x)),abs(local.y)*(1.-abs(z.y))),abs(local.z)*(1.-abs(z.z))));
 vec3 metal=mix(vec3(.30,.33,.36),vec3(.54,.60,.63),rib);
 vec3 lit=metal*(.35+.62*lambert)+vec3(.30)*highlight;
 // The battery's sunk vent sits behind the top grille; the casing
 // remains an unchanged box so its contact face still matches the grasp.
 vec2 p=abs(z.z)>.5?local.xy:abs(z.x)>.5?local.zy:local.xz;
 vec2 proj=abs(z.z)>.5?v.xy:abs(z.x)>.5?v.zy:v.xz;
 float face=abs(dot(z,v));
 vec2 back=p-.118*proj*smoothstep(.2,.5,face)/max(.3,face);
 float inside=1.-smoothstep(.59,.64,max(abs(p.x),abs(p.y)));
 float slot=1.-smoothstep(.18,.26,abs(fract(p.y*6.)-.5));
 float falloff=1.-smoothstep(.018,.07,fwidth(p.y));
 // Deep fin side walls make the aperture legible while moving across a rack.
 float pitch=abs(fract(back.x*5.+.25)-.5);
 float fins=1.-smoothstep(.075,.14,pitch);
 float light=.5+.5*cos(back.y*31.416);
 float floorLight=.14+.12*light+.39*fins;
 float well=1.-smoothstep(.60,.68,max(abs(back.x),abs(back.y)));
 floorLight=mix(.12,floorLight,well);
 lit*=1.-inside*slot*falloff*(1.-floorLight);
 float rim=1.-abs(dot(z,v));
 color=vec4(reachable?mix(lit,vec3(.29,.82,1.),.68+.20*rim):lit,1.);
 }