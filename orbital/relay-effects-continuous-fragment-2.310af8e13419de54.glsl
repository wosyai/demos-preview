#version 300 es
 precision mediump float;
 flat in int spark;
 uniform int edge;
 out vec4 color;
 void main(){
  color=edge==1?vec4(.14,.055,.016,1.):(spark==1?vec4(1.,.65,.22,1.):vec4(1.,.91,.55,1.));
 }