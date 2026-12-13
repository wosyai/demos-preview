#version 300 es
precision highp float;
in vec3 flowUV;
uniform float heat,clock;
out vec4 pix;
void main(){
 float along=flowUV.x,angle=flowUV.y*6.2831853;
 float shard=sin(angle*9.+sin(angle*3.+along*1.8)*1.4+along*2.1-clock*5.);
 float band=pow(.5+.5*shard,6.)*.75;
 float filament=sin(angle*19.+along*7.5-clock*13.+sin(angle*6.+clock)*.9)*.5+.5;
 float pulse=.75+.25*sin(along*15.+clock*9.+angle*3.);
 float nose=smoothstep(-.41,1.39,along);
 vec3 light=mix(vec3(.94,.15,.025),vec3(1.,.70,.24),(band*.70+.23)*nose);
 light=mix(light,vec3(1.,.91,.56),pow(filament,8.)*nose*heat*.52);
 float alpha=heat*flowUV.z*(.23+band+.34*pow(filament,4.))*pulse;
 pix=vec4(light,alpha);
}