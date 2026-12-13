#version 300 es
 precision mediump float;
 uniform sampler2D sheet;
 in vec2 st;
 out vec4 color;
 void main(){color=texture(sheet,st);}
 