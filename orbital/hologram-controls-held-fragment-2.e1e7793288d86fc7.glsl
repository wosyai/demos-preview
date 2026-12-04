#version 300 es
 precision highp float;
 in vec2 uv;
 uniform sampler2D ink;
 uniform float dusk;
 uniform vec2 layoutSize;
 uniform vec3 knobs[2];
 out vec4 color;
 void main(){
   vec4 t=texture(ink,uv);
   // Compose straight-alpha glyphs once; don't multiply their coverage again.
   float alpha=dusk+t.a*(1.-dusk);
   vec3 pigment=(t.rgb*t.a+vec3(.008,.023,.031)*dusk*(1.-t.a))/max(alpha,.0001);
   for(int i=0;i<2;i++){
    if(knobs[i].z<=0.)continue;
    float d=length(uv*layoutSize-knobs[i].xy)-knobs[i].z;
    float ink=(1.-smoothstep(.0,1.25,abs(d)))*.78;
    float fill=(1.-smoothstep(-1.,0.,d))*.18;
    pigment=mix(pigment,vec3(.52,.95,.87),ink+fill);
    alpha=max(alpha,ink+fill);
   }
   color=vec4(pigment,alpha);
 }