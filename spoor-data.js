// Spoorkeuze: terrein, regels en beoordeling. Geen 3D hier, zodat dit los te testen en aan te passen is.
// Assen: x = dwars over de helling (links negatief als je naar het dal kijkt), z = meters naar beneden, h = hoogte t.o.v. het gemiddelde hellingvlak.
const SPOOR=(()=>{
const sm=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)},g2=(x,z,cx,cz,rx,rz)=>Math.exp(-(((x-cx)/rx)**2+((z-cz)/rz)**2)),gz=(z,c,w)=>Math.exp(-(((z-c)/w)**2));
const ruis=(x,z)=>.15*Math.sin(.21*x+.3)*Math.sin(.17*z)+.1*Math.sin(.37*x+.11*z+1);
const LV=[
{id:'blauw',naam:'Blauwe piste met beginners',groep:'Beginnersgroep, Pflugsteuern',tech:'pflug',B:9,limit:16,Rmin:8,vmax:6,mu:.1,kaart:true,paal:0x1d5fd6,
 doel:'Kies de minst steile weg naar het dal. Maak ruime bochten en draai niet op ijs. Kies onderweg één veilige stopplek voor de groep.',
 c:()=>0,hw:()=>22,h:(x,z)=>{const a=sm(-6,10,x);return-2.3*(a*sm(62,76,z)+(1-a)*sm(30,100,z))+.7*gz(z,118,7)-1*g2(x,z,14,142,7,9)+ruis(x,z)},
 ijs:[[8,72,7,9],[-10,42,5,4],[-5,152,6,4]],kuppe:118,eng:null,start:[-2,3],ziel:[-6,168]},
{id:'ijs',naam:'Rode piste op een ijzige ochtend',groep:'Groep die parallel skiet',tech:'lang',B:14,limit:26,Rmin:5,vmax:11,mu:.07,kaart:true,paal:0xd8141f,
 doel:'Het midden van de piste is ijzig, aan de randen ligt nog grip. Draai alleen op sneeuw en steek ijs rustig en rechtdoor over. Kies één veilige stopplek.',
 c:()=>0,hw:()=>24,h:(x,z)=>-2.6*sm(66,96,z)+.9*gz(z,108,5)-1.2*g2(x,z,-15,140,7,10)+ruis(x,z),
 ijs:[[0,40,8,12],[1,82,10,12],[-2,124,8,9],[16,60,4,3]],kuppe:108,eng:null,start:[0,3],ziel:[4,168]},
{id:'lezen',naam:'Kindergroep: lees het terrein',groep:'Kinderen, Pflugsteuern',tech:'pflug',B:8,limit:14,Rmin:7,vmax:5,mu:.1,kaart:false,paal:0x1d5fd6,
 doel:'Er is geen steiltekaart. De piste buigt mee met de helling en heeft een smalle doorgang. Zoek de flauwe kant, maak ruime bochten en stop niet op een onoverzichtelijke plek.',
 c:z=>-9*sm(70,135,z),hw:z=>18-9*(sm(88,98,z)-sm(110,120,z)),h:(x,z)=>{const r=x+9*sm(70,135,z),a=sm(-4,8,r);return-2.2*(a*sm(32,46,z)+(1-a)*sm(10,75,z))+.13*r*sm(55,90,z)+.6*gz(z,130,6)+ruis(x,z)},
 ijs:[[-5,104,3.5,5],[-6,28,5,4],[-17,152,5,4]],kuppe:130,eng:[96,114],start:[0,3],ziel:[-12,168]}];
const rad=d=>d*Math.PI/180;
// tweede helft: dezelfde soort helling nog eens, gespiegeld, zodat de afdaling twee keer zo lang wordt
const D=160;LV.forEach(L=>{const c1=L.c,hw1=L.hw,h1=L.h,hwv=hw1(-200),z1=L.ziel;
 L.c=z=>c1(z)-c1(z-D);L.hw=z=>hw1(z)+hw1(z-D)-hwv;
 const kaal=(x,z)=>h1(x,z)-ruis(x,z);const f2=L.id==='lezen'?.7:1;L.h=(x,z)=>h1(x,z)+f2*kaal(c1(z-D)-x+L.c(z),z-D);
 L.ijs=[...L.ijs,...L.ijs.filter(e=>e[1]+D<z1[1]+D-12).map(([x,z,rx,rz])=>[L.c(z+D)-x+c1(z),z+D,rx,rz])];
 L.kup=[L.kuppe,L.kuppe+D];L.eng=L.eng?[L.eng,[L.eng[0]+D,L.eng[1]+D]]:[];
 L.ziel=[L.c(z1[1]+D)-z1[0]+c1(z1[1]),z1[1]+D];L.lang=L.ziel[1]});
// steilte en richting van de vallijn op een punt, uit het hoogteprofiel en de basishelling
function helling(L,x,z){const e=3,hx=(L.h(x+e,z)-L.h(x-e,z))/(2*e),hz=(L.h(x,z+e)-L.h(x,z-e))/(2*e),B=rad(L.B),n=[-hx,1,-hz],m=Math.hypot(...n),N=n.map(a=>a/m),u=[0,Math.cos(B),-Math.sin(B)],c=N[0]*u[0]+N[1]*u[1]+N[2]*u[2];
 const g=[-u[0],-u[1],-u[2]],d=g[0]*N[0]+g[1]*N[1]+g[2]*N[2],t=[g[0]-d*N[0],g[2]-d*N[2]],tl=Math.hypot(...t)||1;return{deg:Math.acos(Math.min(1,c))*180/Math.PI,f:[t[0]/tl,t[1]/tl]}}
const opIjs=(L,x,z)=>L.ijs.some(([cx,cz,rx,rz])=>((x-cx)/rx)**2+((z-cz)/rz)**2<1);
const rand=(L,x,z)=>L.hw(z)-Math.abs(x-L.c(z));// afstand tot de pisterand, negatief = buiten de piste
// vloeiende lijn door alle punten (centripetale Catmull-Rom), elke halve meter een punt
function lijn(P){const o=[];for(let i=0;i<P.length-1;i++){const p0=P[i-1]||P[i],p1=P[i],p2=P[i+1],p3=P[i+2]||P[i+1],t=(a,b)=>Math.max(1e-3,Math.sqrt(Math.hypot(b[0]-a[0],b[1]-a[1]))),t1=t(p0,p1),t2=t1+t(p1,p2),t3=t2+t(p2,p3),n=Math.max(2,Math.ceil(Math.hypot(p2[0]-p1[0],p2[1]-p1[1])/.5));
 for(let k=0;k<n;k++){const T=t1+(t2-t1)*k/n,L=(a,b,ta,tb)=>a.map((v,j)=>ta===tb?v:((tb-T)*v+(T-ta)*b[j])/(tb-ta)),A1=L(p0,p1,0,t1),A2=L(p1,p2,t1,t2),A3=L(p2,p3,t2,t3),B1=L(A1,A2,0,t2),B2=L(A2,A3,t1,t3);o.push(L(B1,B2,t1,t2))}}o.push(P[P.length-1]);return o}
function beoordeel(L,pts,stop){const P=lijn([L.start,...pts,L.ziel]),n=P.length,S=P.map(([x,z])=>({x,z,...helling(L,x,z),ijs:opIjs(L,x,z),r:rand(L,x,z),R:1e9,k:0})),uit=[],seg=new Array(n).fill(0);
 const K=8;for(let i=K;i<n-K;i++){const a=P[i-K],b=P[i],c=P[i+K],ab=Math.hypot(b[0]-a[0],b[1]-a[1]),bc=Math.hypot(c[0]-b[0],c[1]-b[1]),ac=Math.hypot(c[0]-a[0],c[1]-a[1]),cr=(b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0]);S[i].R=cr?ab*bc*ac/(2*Math.abs(cr)):1e9;S[i].k=Math.sign(-cr)}
 for(let i=0;i<n;i++){const j=Math.min(n-1,i+1),h=Math.max(0,i-1),d=[P[j][0]-P[h][0],P[j][1]-P[h][1]],l=Math.hypot(...d)||1;S[i].d=[d[0]/l,d[1]/l];const q=S[i].d[0]*S[i].f[0]+S[i].d[1]*S[i].f[1];S[i].hoek=Math.acos(Math.max(-1,Math.min(1,q)))*180/Math.PI;S[i].kant=Math.sign(S[i].d[0]*S[i].f[1]-S[i].d[1]*S[i].f[0])}
 // aaneengesloten stukken waar een voorwaarde geldt
 const stukken=f=>{const o=[];let s=-1;for(let i=0;i<=n;i++){const v=i<n&&f(S[i],i);if(v&&s<0)s=i;if(!v&&s>=0){o.push([s,i-1]);s=-1}}return o},m=a=>(a[1]-a[0])*.5,
 meld=(t,i,af,tekst,kl)=>{uit.push({t,x:S[i].x,z:S[i].z,af,tekst});if(kl)for(let j=Math.max(0,i);j<n&&j<=i;j++);};
 let tot=0;const cap=(v,c)=>Math.min(v,c);
 // 1. buiten de piste
 const bp=stukken(s=>s.r<0);if(bp.length){bp.forEach(a=>{for(let i=a[0];i<=a[1];i++)seg[i]=5});meld('buiten',bp[0][0],25,'Je route gaat buiten de pistepalen. Daar is de sneeuw niet geprepareerd en kunnen gevaren liggen.');tot+=25}
 // 2. te steil voor deze groep
 let af=0;stukken(s=>s.deg>L.limit).forEach(a=>{let w=a[0];for(let i=a[0];i<=a[1];i++){seg[i]=Math.max(seg[i],1);if(S[i].deg>S[w].deg)w=i}const v=Math.round(m(a)*.8+(S[w].deg-L.limit)*1.5);if(v>=1){af+=v;meld('steil',w,0,`Hier is het ${Math.round(S[w].deg)}°. Voor deze groep is ${L.limit}° het maximum. Kies een flauwere kant.`)}});
 if(af){uit.filter(u=>u.t==='steil').forEach((u,i,a)=>u.af=Math.round(cap(af,30)/a.length));tot+=cap(af,30)}
 // 3. krappe bochten
 af=0;stukken(s=>s.R<L.Rmin).forEach(a=>{let w=a[0];for(let i=a[0];i<=a[1];i++){seg[i]=Math.max(seg[i],2);if(S[i].R<S[w].R)w=i}af+=7;meld('krap',w,7,`Deze bocht is te krap: ongeveer ${Math.max(1,Math.round(S[w].R))} m. Met deze groep maak je bochten van minstens ${L.Rmin} m.`)});tot+=cap(af,28);
 // 4. draaien op ijs (een bocht = straal kleiner dan 22 m)
 af=0;let ijsRecht=0;stukken(s=>s.ijs).forEach(a=>{let w=-1;for(let i=a[0];i<=a[1];i++)if(S[i].R<22&&(w<0||S[i].R<S[w].R))w=i;if(w>=0){for(let i=a[0];i<=a[1];i++)if(S[i].R<22)seg[i]=Math.max(seg[i],3);af+=10;meld('ijs',w,10,'Je draait hier op ijs. De kanten hebben weinig grip, dus de ski glijdt weg. Draai ervoor of erna op sneeuw.')}else ijsRecht++});tot+=cap(af,30);
 // 5. snelheid: zwaartekracht langs de route min wrijving, remmen in de ploeg, luchtweerstand en het afremmen in bochten
 {let v=1;const g=9.81;for(let i=0;i<n;i++){S[i].v=v;if(i===n-1)break;const t=Math.sin(rad(S[i].deg))*Math.cos(rad(S[i].hoek)),a=g*t-L.mu*g*Math.cos(rad(S[i].deg))-.003*v*v-.3*v*v/Math.max(3,S[i].R);v=Math.sqrt(Math.max(.25,v*v+2*.5*a))}}
 af=0;stukken(s=>s.v>L.vmax).forEach(a=>{let w=a[0];for(let i=a[0];i<=a[1];i++){seg[i]=Math.max(seg[i],4);if(S[i].v>S[w].v)w=i}const vv=Math.round(6+m(a)*.3+(S[w].v-L.vmax)*3);af+=vv;meld('snel',w,vv,`Hier wordt het te snel: ongeveer ${Math.round(S[w].v*3.6)} km/u. Met deze groep blijf je onder ${Math.round(L.vmax*3.6)} km/u. Stuur de bocht verder uit, weg van de vallijn.`)});{const c=cap(af,35),u2=uit.filter(u=>u.t==='snel');u2.forEach(u=>u.af=Math.round(c/u2.length));tot+=c}
 // 6. de stopplek
 if(!stop){tot+=15;uit.push({t:'stop',x:L.start[0],z:L.start[1],af:15,tekst:'Je hebt geen stopplek gekozen. Een groep stopt onderweg om te wachten en uitleg te krijgen.'})}
 else{const[x,z]=stop,h=helling(L,x,z),r=rand(L,x,z),fs=[];
  if(z<25||z>L.lang-18)fs.push([8,'Kies een stopplek onderweg, niet vlak bij de start of het eind. Dan kun je de groep halverwege opvangen.']);
  if(r<0)fs.push([10,'De stopplek ligt buiten de piste.']);else if(r>5)fs.push([10,`De stopplek ligt ${Math.round(r)} m van de rand. Stop met de groep aan de pisterand.`]);
  if(opIjs(L,x,z))fs.push([10,'De stopplek ligt op ijs. Daar glijdt de groep weg.']);
  if(L.kup.some(k=>z>k-2&&z<k+18))fs.push([15,'De stopplek ligt net onder een Geländekuppe. Wie van boven komt, ziet de groep pas op het laatste moment.']);
  if(L.eng.some(e=>z>e[0]&&z<e[1]))fs.push([10,'De stopplek ligt in de smalle doorgang. Daar moet de piste vrij blijven.']);
  if(h.deg>L.limit)fs.push([6,`Het is te steil om daar met deze groep stil te staan (${Math.round(h.deg)}°).`]);
  fs.forEach(([v,t])=>{tot+=v;uit.push({t:'stop',x,z,af:v,tekst:t})});if(!fs.length)uit.push({t:'goed',x,z,af:0,tekst:'Goede stopplek: aan de rand, overzichtelijk en op sneeuw.'})}
 // positief
 const maxd=Math.max(...S.map(s=>s.deg)),minR=Math.min(...S.slice(K,n-K).map(s=>s.R));let bochten=0,z0=0;for(let i=1;i<n;i++){const v=S[i].hoek>12?S[i].kant:0;if(v&&v!==z0){if(z0)bochten++;z0=v}}
 const goed=[];if(maxd<=L.limit)goed.push(`Je blijft overal onder de ${L.limit}°. De steilste plek op je route is ${Math.round(maxd)}°.`);if(minR>=L.Rmin)goed.push('Je bochten zijn ruim genoeg voor deze groep.');if(!uit.some(u=>u.t==='ijs'))goed.push(ijsRecht?'Je steekt het ijs over zonder erop te draaien.':'Je route komt niet op ijs.');
 const score=Math.max(0,100-tot);return{score,sterren:score>=85?3:score>=65?2:1,uit,goed,P,S,seg,info:{maxd,minR,lengte:(n-1)*.5,bochten,vmax:Math.max(...S.map(s=>s.v))}}}
// voorbeeldroutes (gevonden met de beoordeling hierboven, 100 of 99 punten)
const MODEL={"blauw":{"p":[[-3.5,22.8],[-3.4,25.4],[-2.7,28],[-1.5,30.3],[0.2,32.3],[6.9,38.7],[8.7,41.1],[9.7,43.8],[9.9,46.7],[9.2,49.6],[7.7,52.1],[5.6,54.1],[-4.3,60.8],[-6.4,62.7],[-7.9,65.2],[-8.6,67.9],[-8.5,70.8],[-7.6,73.5],[-6,75.8],[-3.8,77.6],[8.7,85.1],[10.9,86.8],[12.7,89],[13.9,91.6],[18.2,104.4],[18.8,107.2],[18.7,110],[17.9,112.8],[14.7,120.4],[13.4,122.8],[11.5,124.9],[9.2,126.5],[-9.2,136],[-11.4,137.5],[-13.3,139.5],[-14.6,141.8],[-15.4,144.4],[-15.6,147.1],[-15.3,149.7],[-8.5,163],[-7.6,165.3],[-7.2,167.8],[-7.4,170.4],[-8,172.8],[-9.2,175.1],[-15.2,184],[-16.5,186.7],[-17.2,189.6],[-17,192.6],[-16.2,195.5],[-14.7,198],[-12.6,200.2],[10.6,218.2],[12.6,220.1],[14,222.5],[14.8,225.1],[14.9,227.8],[14.4,230.5],[13.2,232.9],[11.5,235],[9.3,236.7],[6.8,237.7],[-5.7,241.3],[-8.4,242.4],[-10.8,244.1],[-12.6,246.4],[-13.9,249.1],[-14.5,251.9],[-14.3,254.9],[-13.5,257.7],[-7.4,271.3],[-6.8,273.2],[-6.4,275.1],[-5.8,282.2],[-5.3,284.7],[-4.2,287],[-2.6,289],[-0.5,290.6],[1.9,291.6],[9.5,293.9],[11.9,294.9],[14,296.5],[15.6,298.6],[16.6,301],[17,303.5],[16.8,306.1],[15.9,308.6]],"s":[-19.5,164]},"ijs":{"p":[[-18.6,21.5],[-20.2,23.9],[-20.8,26.6],[-20.4,29.4],[-18.9,31.8],[-16.7,33.6],[9,46.4],[11.3,48.2],[12.7,50.7],[13.1,53.5],[12.4,56.3],[10.7,58.6],[8.3,60.2],[-15.9,69.4],[-18.2,70.8],[-19.9,72.9],[-20.7,75.4],[-20.6,78.1],[-19.5,80.6],[-17.6,82.5],[-15.2,83.6],[14.5,91.9],[16.9,93],[18.7,94.9],[19.8,97.3],[20,99.9],[19.3,102.4],[17.7,104.5],[15.5,106],[-15.2,119.2],[-17.7,120.8],[-19.2,123.3],[-19.8,126.2],[-19.2,129],[-17.5,131.5],[-15,133],[16.1,145.4],[18.4,146.7],[20,148.8],[20.6,184],[20.3,186],[19.6,187.9],[18.3,189.5],[-4.4,211.9],[-6,214.2],[-6.6,216.9],[-6.2,219.7],[-4.7,222.2],[10.3,239.2],[11.7,241.6],[12.2,244.4],[11.6,247.1],[10,249.4],[7.7,251],[-13.1,260.2],[-15.4,261.8],[-17,264.2],[-17.5,267],[-17,269.9],[-7.3,294.2],[-6.8,296.7],[-7.1,299.3],[-8.3,301.6],[-10.3,303.3],[-12.8,304.9],[-14.8,306.8],[-15.8,309.4],[-15.7,312.3],[-14.5,314.8]],"s":[-21.5,164]},"lezen":{"p":[[-12.8,22.5],[-14,25.2],[-14.5,28.2],[-14.1,31.1],[-12.9,33.9],[-10.9,36.2],[-8.4,37.8],[7.4,45.2],[9.7,46.6],[11.5,48.5],[12.7,50.8],[13.4,53.4],[13.4,56],[12.8,58.6],[11.5,60.9],[9.7,62.8],[-2.4,72.9],[-4.1,74.7],[-5.3,76.8],[-6,79.1],[-6.1,81.5],[-5.7,83.9],[-0.3,102.5],[0.1,105],[-0.2,107.6],[-1.3,110],[-2.9,111.9],[-5.1,113.4],[-6.6,114.2],[-8.8,115.6],[-10.5,117.6],[-11.6,120],[-12,122.6],[-11.8,125.2],[-4.3,173.8],[-3.7,176.1],[-2.5,178.3],[0.8,182.8],[2,185.3],[2.3,188.1],[1.7,190.8],[0.2,193.1],[-0.9,194.4],[-2.5,196.8],[-3.2,199.5],[-2.9,202.4],[-1.8,205],[1.8,210.3],[2.9,213],[3,216],[2.1,218.8],[0.2,221.1],[-2.4,222.6],[-4.7,223.3],[-7.2,224.7],[-8.9,227],[-9.7,229.7],[-9.5,232.6],[-8.1,235.1],[-1.1,244.1],[0.4,246.4],[1.1,249.1],[1.1,251.9],[0.4,254.6],[-5.6,269.1],[-5.7,269.3],[-5.8,269.6],[-11.4,281.3],[-12.1,283.4],[-12.4,285.7],[-12.2,288],[-11.4,290.2],[-4.5,305.1],[-4.2,305.7],[-4,306.4]],"s":[-24.5,164]}};
LV.forEach(L=>L.model=MODEL[L.id]);
return{LV,helling,opIjs,rand,lijn,beoordeel,sm}})();
if(typeof module!=='undefined')module.exports=SPOOR;
