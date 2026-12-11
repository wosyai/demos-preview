#version 300 es
precision highp float;
out vec4 packedDepth;
void main(){
 float encoded=floor(clamp(gl_FragCoord.z,0.,1.)*65535.+.5);
 float highByte=floor(encoded/256.);
 packedDepth=vec4(highByte,encoded-highByte*256.,0.,255.)/255.;
}
