// Localizes the authoritative Wosy intercept state. Do not infer grab range
// from the model center or drive reach/momentum from screen-space distance.
export function capturedInterceptLabel(phase){
 if(phase===7)return 'Release to let go';
 if(phase===5||phase===6)return 'Keep holding';
 return 'Lift to release grip';
}
export function interceptionCue(read,coarse,pointerCaptured=false){
 const phase=read(0),reach=read(1),relative=read(2),closing=read(3);
 if(!phase)return null;
 const row=(objective,help,short,prompt='')=>({objective,help,short,prompt,target:null});
 const directive=coarse?'Hold “Hold to grab”.':'Hold G to grab.';
 const release=pointerCaptured?'':coarse?'Use Let go to release.':'Release G to let go.';
 const gap=reach<.5?Math.ceil(reach*100-1e-8)+' cm':reach.toFixed(1)+' m';
 const metrics=gap+' to glove · '+relative.toFixed(2)+' m/s relative';
 if(phase===1)return row('Inbound debris','Release the berth first. Follow the warning to the incoming debris.','Release berth before intercepting.',coarse?'Tap “Release berth”.':'Shift+E to release.');
 if(phase===2)return row('Close the gap',closing<-.06?'Follow the debris trail, then match its drift.':'Follow the warning and align your path with the debris.','Align your path with the incoming debris.',metrics);
 if(phase===3)return row('Clear the path','Move around the structure so your glove has a clear path.','Move clear of the obstruction.',metrics);
 if(phase===4)return row('Match its drift','Use short burns to bring your motion in line with the object.','Match the object’s drift.',metrics);
 if(phase===5)return row('Within reach','Your glove can reach the debris at this drift.','Glove within reach.',directive);
 if(phase===6)return row('Glove extending','Keep holding while your glove extends.','Keep your grip held.');
 if(phase===7)return row('Deflect the debris','Thrust sideways away from the relay as you hold the debris.','Thrust sideways.',release);
 if(phase===8)return row('Glove slipped','Recover from the impact, then match its drift again.','Steady the suit after impact.');
 if(phase===9)return row('Oxygen depleted','The suit cannot grip.','The suit cannot grip.');
 return null;
}
