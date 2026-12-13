#version 300 es
 precision highp float;
 in vec3 n;
 in vec3 rest;
 in vec3 albedo;
 in vec3 point;
 uniform vec3 eye;
 uniform mat3 bodyAxes;
 uniform bool reachable;
 uniform vec3 sun;
 out vec4 color;
 void main(){vec3 u=normalize(n);vec3 lit=albedo*(.28+.57*max(0.,dot(u,sun))+.15*max(0.,-u.y));
 // Rolled stock and exposed fasteners rotate with the physical frame.
 vec3 c=rest*vec3(11.,15.,17.);
 float visible=1.-smoothstep(.12,.48,length(fwidth(c)));
 vec3 slots=abs(fract(c)-.5);
 float groove=smoothstep(.41,.49,min(slots.x+slots.y,min(slots.y+slots.z,slots.z+slots.x)));
 // A second rolled layer glimpsed through the front stamping.
 vec3 v=normalize(eye-point);
 float face=abs(dot(v,u));
 vec3 along=transpose(bodyAxes)*(v-dot(v,u)*u);
 vec3 under=c-.21*along*smoothstep(.2,.6,face)/max(.35,face);
 vec3 localNormal=abs(transpose(bodyAxes)*u);
 vec3 plane=localNormal*localNormal;
 vec3 ribs=abs(fract(under.yxx+.15*under.zzy)-.5);
 vec3 ridges=1.-smoothstep(vec3(.06),vec3(.19),ribs);
 float backing=(1.-.48*groove)*(.27*dot(ridges,plane)-.13);
 float hairline=sin(dot(c,vec3(1.,12.,.6)));
 float shine=pow(max(0.,dot(reflect(-sun,u),normalize(eye-point))),19.);
 lit*=1.+visible*(.05*hairline-.14*groove+backing);
 lit+=vec3(.21,.20,.19)*shine;
 float rim=1.-abs(dot(u,normalize(eye-point)));
 vec3 blue=mix(lit,vec3(.29,.82,1.),.68+.20*rim);
 color=vec4(reachable?blue:lit,1.);}