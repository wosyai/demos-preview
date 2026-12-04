
uniform vec3 equipmentLow;
uniform vec3 equipmentHigh;
uniform int equipmentId;
uniform int equipmentRailCue;
uniform float equipmentSurfaceEpsilon;
uniform vec3 equipmentSurfaceTags;
bool equipmentSurface(){
 if(equipmentId==0 || any(lessThan(world,equipmentLow)) || any(greaterThan(world,equipmentHigh)))return false;
 return any(lessThan(abs(vec3(material.y)-equipmentSurfaceTags),vec3(equipmentSurfaceEpsilon)));
}