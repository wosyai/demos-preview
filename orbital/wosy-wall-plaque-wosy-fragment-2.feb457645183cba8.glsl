#version 300 es
 precision mediump float;
 in vec3 info;
 uniform sampler2D art;
 uniform vec3 sunDirection;
 uniform float linkFocus;
 uniform vec4 linkBounds;
 out vec4 pixel;
 void main(){
   float sun=max(0.,dot(normalize(vec3(1.,0.,{{orbital:0}})),sunDirection));
   vec3 front=texture(art,info.xy).rgb*({{orbital:1}}+{{orbital:2}}*sun);
   vec2 edge=min(info.xy-linkBounds.xy,linkBounds.zw-info.xy);
   float bound=min(edge.x,edge.y);
   if(linkFocus>.5&&bound>=0.&&bound<{{orbital:3}})front=vec3({{orbital:4}},{{orbital:5}},{{orbital:6}});
   pixel=vec4(mix(vec3({{orbital:7}}),front,step({{orbital:8}},info.z)),1.);
 }