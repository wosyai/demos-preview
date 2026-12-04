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
 float rim=pow(1.-abs(dot(z,v)),2.2);
 color=vec4(reachable?mix(lit,vec3(.04,.50,.84),.54)+vec3(.11,.38,.42)*(.28+.62*rim):lit,1.);
 }