// Meet houdingshoeken uit punten op een videobeeld en noemt de meest waarschijnlijke hoofdfout.
// Punten in pixels. opzij: {sh,hip,knie,enk,hand,punt,eind}. voor: {shL,shR,hipL,...}.
const Houding=(()=>{
const min=(a,b)=>[a[0]-b[0],a[1]-b[1]],mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2],len=a=>Math.hypot(a[0],a[1])||1e-6,dot=(a,b)=>a[0]*b[0]+a[1]*b[1],gr=r=>r*180/Math.PI;
const hoek=(a,b,c)=>{const u=min(a,b),v=min(c,b);return gr(Math.acos(Math.max(-1,Math.min(1,dot(u,v)/len(u)/len(v)))))};
function meet(p,zicht){
 if(zicht==='zij'){let u=min(p.punt,p.eind);const l=len(u);u=[u[0]/l,u[1]/l];let n=[u[1],-u[0]];if(n[1]>0)n=[-n[0],-n[1]];
  const B=len(min(p.hip,p.knie))+len(min(p.knie,p.enk)),r=min(p.sh,p.hip);
  return{heup:dot(min(p.hip,p.enk),u)/B,knie:hoek(p.hip,p.knie,p.enk),romp:gr(Math.atan2(dot(r,u),dot(r,n))),hand:dot(min(p.hand,p.sh),u)/B}}
 const S=mid(p.shL,p.shR),H=mid(p.hipL,p.hipR),A=mid(p.enkL,p.enkR),sb=len(min(p.shL,p.shR)),a=min(H,A),r=min(S,H),la=gr(Math.atan2(a[0],-a[1])),ra=gr(Math.atan2(r[0],-r[1])),t=la<0?-1:1,w=len(min(p.enkL,p.enkR)),k=len(min(p.knieL,p.knieR));
 return{been:Math.abs(la),romp:ra*t,voet:w/sb,knieen:k/w,kniebreed:k/sb}}
// grenzen afgeleid uit de 3D-modellen van deze app; score > 0 = buiten de normale marge, > 1 = duidelijk
const R1=(x,d)=>(Math.round(x*10**d)/10**d).toString().replace('.',','),pct=x=>Math.round(Math.abs(x)*100)+'%';
const REGEL={zij:[
 ['rucklage',m=>m.knie<126?(-.23-m.heup)/.12:-1,m=>`De heup zit ${pct(m.heup)} van de beenlengte achter de enkel. Normaal is ongeveer 5 tot 20%.`],
 ['vorlage',m=>m.knie<117?(m.heup+.04)/.07:-1,m=>m.heup<0?'De heup staat bijna boven de enkel, terwijl de knieën diep gebogen zijn. Het gewicht ligt dan ver naar voren.':`De heup zit ${pct(m.heup)} van de beenlengte vóór de enkel. Normaal zit hij er iets achter.`],
 ['bucke',m=>Math.min((m.knie-120)/12,(m.romp-33)/10),m=>`De knie is bijna gestrekt (${R1(m.knie,0)}°) en de romp buigt ver voorover (${R1(m.romp,0)}°).`],
 ['steif',m=>m.romp<33?(m.knie-119)/10:-1,m=>`De kniehoek is ${R1(m.knie,0)}°. In de stuurfase is ongeveer 90 tot 115° normaal.`],
 ['arme',m=>(.26-m.hand)/.14,m=>m.hand<0?'De handen zijn achter de schouder.':'De handen zijn te dicht bij het lichaam, niet duidelijk vóór de schouder.']],
voor:[
 ['innenlage',m=>m.been>9?(m.romp-m.been+2)/7:-1,m=>`De romp kantelt ${R1(m.romp,0)}° en de benen ${R1(m.been,0)}°. De romp hoort minder te kantelen dan de benen.`],
 ['xbein',m=>(.74-m.knieen)/.12,m=>`De knieën staan veel dichter bij elkaar dan de voeten (${pct(m.knieen)} van de voetafstand).`],
 ['eng',m=>(.54-m.voet)/.08,m=>`De voeten staan op ${pct(m.voet)} van de schouderbreedte. Ongeveer 55 tot 75% is normaal.`]]};
function oordeel(p,zicht){const m=meet(p,zicht);return{m,l:REGEL[zicht].map(([id,f,t])=>({id,s:f(m),t:t(m)})).filter(x=>x.s>0).sort((a,b)=>b.s-a.s)}}
return{meet,oordeel}})();
if(typeof module!=='undefined')module.exports=Houding;
