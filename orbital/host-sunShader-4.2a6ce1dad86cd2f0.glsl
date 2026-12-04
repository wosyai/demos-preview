
const vec3 sunDir=vec3({{sky:0:3:7}});
vec3 lightClip(vec3 p){
 vec3 q=p-vec3({{sky:9:3:7}});
 return vec3(dot(q,vec3({{sky:3:3:7}}))/{{sky:12:1:7}},
             dot(q,vec3({{sky:6:3:7}}))/{{sky:12:1:7}},
            -dot(q,sunDir)/{{sky:13:1:7}});
}

