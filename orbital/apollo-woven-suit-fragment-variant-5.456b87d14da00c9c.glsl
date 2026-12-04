if(stationSun&&earthLighting.w>0.){
     float aperture=smoothstep(-earthLighting.w,.60,dot(helmetForward,normalize(earthLighting.xyz)));
     indirect+=earthFill(linerNormal)*aperture*.48;
   }