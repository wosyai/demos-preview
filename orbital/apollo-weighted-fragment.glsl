#version 300 es
precision highp float;
in vec3 shadeNormal;
in vec2 uv;
in vec4 surfaceTint;
flat in float helmetShell;
uniform sampler2D albedo;
uniform vec3 sunDirection;
uniform float firstPerson;
out vec4 color;
void main(){
 if(firstPerson>0.5&&helmetShell>0.5)discard;
 vec4 surface=texture(albedo,uv)*surfaceTint;
 float key=max(0.0,dot(normalize(shadeNormal),sunDirection));
 color=vec4(surface.rgb*(0.27+0.73*key),surface.a);
}
