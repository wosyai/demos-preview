#version 300 es
precision highp float;
in vec3 world;
in vec2 material;
out vec4 pix;
{{orbital:0}}
void main(){pix=vec4(equipmentSurface()?1.:0.,0.,0.,1.);}