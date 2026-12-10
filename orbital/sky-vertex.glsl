#version 300 es
void main() {
    vec2 vertex=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
    gl_Position=vec4(vertex*2.-1.,0.,1.);
}
