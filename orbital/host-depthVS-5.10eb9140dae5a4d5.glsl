#version 300 es
layout(location=0) in vec3 pos;
{{orbital:0}}
{{orbital:1}}
void main(){gl_Position=vec4(lightClip(assetPoint(pos)),1.);}
