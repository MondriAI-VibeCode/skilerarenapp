// Video-analyse: houding zoeken (MediaPipe Pose, draait op het eigen apparaat), punten controleren, hoofdfout noemen.
{const $=i=>document.getElementById(i),{F,drills,esc,vul}=SkiApp,v=$('vid'),c=$('vcan'),x=c.getContext('2d');
const CDN='https://cdn.jsdelivr.net/npm/@mediapipe/pose@0.5.1675469404/';
const NAAM={zij:{sh:'Schouder',hip:'Heup',knie:'Knie',enk:'Enkel',hand:'Hand',punt:'Skipunt',eind:'Ski-einde'},voor:{shL:'Schouder',shR:'Schouder',hipL:'Heup',hipR:'Heup',knieL:'Knie',knieR:'Knie',enkL:'Enkel',enkR:'Enkel'}};
const LIJN={zij:[['sh','hip'],['hip','knie'],['knie','enk'],['sh','hand'],['punt','eind']],voor:[['shL','shR'],['hipL','hipR'],['shL','hipL'],['shR','hipR'],['hipL','knieL'],['hipR','knieR'],['knieL','enkL'],['knieR','enkR']]};
let lijnOk={},P=null,zicht='zij',keus='auto',ok=false,L=[],d=null,url,vrij=false,bezig=false,pose=null,res=null;
const meld=t=>{$('vbezig').hidden=!t;$('vbezig').textContent=t||''},W=()=>v.videoWidth||1,H=()=>v.videoHeight||1;
function teken(){const r=c.getBoundingClientRect();if(!r.width)return;const q=Math.min(2,devicePixelRatio||1);c.width=r.width*q;c.height=r.height*q;x.scale(q,q);x.lineCap='round';const k=r.width/W(),lijn=(a,b,kl,w)=>{x.strokeStyle='#fff';x.lineWidth=w+3;x.beginPath();x.moveTo(...a);x.lineTo(...b);x.stroke();x.strokeStyle=kl;x.lineWidth=w;x.stroke()};
 if(P){for(const[a,b]of LIJN[zicht])lijn(P[a].map(z=>z*k),P[b].map(z=>z*k),a==='punt'?'#0050aa':'#e6002d',3);
  for(const n in P){const[a,b]=P[n].map(z=>z*k),s=d&&d.n===n;x.beginPath();x.arc(a,b,s?12:7,0,7);x.fillStyle=n==='punt'||n==='eind'?'#0050aa':'#ffd200';x.fill();x.lineWidth=2;x.strokeStyle='#15191e';x.stroke();if(s){x.font='600 15px Lexend,Arial';x.lineWidth=4;x.strokeStyle='#fff';x.strokeText(NAAM[zicht][n],a+16,b-12);x.fillStyle='#15191e';x.fillText(NAAM[zicht][n],a+16,b-12)}}}
 [...L,d&&d.l].filter(Boolean).forEach(l=>lijn([l[0]*r.width,l[1]*r.height],[l[2]*r.width,l[3]*r.height],'#ffd200',4))}
const plek=e=>{const r=c.getBoundingClientRect();return[(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height]};
c.onpointerdown=e=>{if(bezig)return;c.setPointerCapture(e.pointerId);const[a,b]=plek(e);v.pause();if(vrij){d={l:[a,b,a,b]};return}if(!P)return;const r=c.getBoundingClientRect();let m=64,n=null;for(const k in P){const q=Math.hypot((P[k][0]/W()-a)*r.width,(P[k][1]/H()-b)*r.height);if(q<m){m=q;n=k}}
 // relatief slepen: de vinger hoeft het punt niet te bedekken
 if(n){d={n,s:[a,b],o:[...P[n]]};teken()}};
c.onpointermove=e=>{if(!d)return;const[a,b]=plek(e);if(d.l){d.l[2]=a;d.l[3]=b}else P[d.n]=[d.o[0]+(a-d.s[0])*W(),d.o[1]+(b-d.s[1])*H()];teken()};
c.onpointerup=c.onpointercancel=()=>{if(d&&d.l&&Math.hypot(d.l[0]-d.l[2],d.l[1]-d.l[3])>.02)L.push(d.l);const p=d&&d.n;d=null;teken();if(p==='punt'||p==='eind')lijnOk[p]=1;if(p)vrijgeven();if(p&&ok)uitslag()};
const maat=()=>{const b=$('vbox'),r=W()/H();b.style.aspectRatio=W()+'/'+H();b.style.width=`min(100%,${Math.round(Math.max(320,innerHeight*.62)*r)}px)`;requestAnimationFrame(teken)};
const open=e=>{const f=e.target.files[0];if(!f)return;url&&URL.revokeObjectURL(url);v.src=url=URL.createObjectURL(f);$('vdeel').hidden=false;wis();e.target.value='';$('vdeel').scrollIntoView({block:'start'})};$('vfile').onchange=$('vcam').onchange=open;
v.onerror=()=>{if(v.getAttribute('src'))$('vuit').innerHTML='<div class="fb fout"><p>Deze video kan niet worden geopend. Probeer een mp4-bestand of film opnieuw.</p></div>'};
v.onloadedmetadata=()=>{v.playbackRate=.25;$('vslow').textContent='Snelheid ¼×';maat()};v.onloadeddata=()=>{if(!v.currentTime)v.currentTime=.05;teken()};addEventListener('resize',()=>v.videoWidth&&maat());
v.onplay=()=>{$('vplay').textContent='Pauze';if(P){P=null;ok=false;$('vuit').innerHTML='';teken()}};v.onpause=()=>$('vplay').textContent='Afspelen';v.ontimeupdate=()=>{if(v.duration)$('vscrub').value=v.currentTime/v.duration*1000};
const los=()=>{v.pause();if(P){P=null;ok=false;$('vuit').innerHTML='';teken()}};
$('vscrub').oninput=e=>{los();if(isFinite(v.duration))v.currentTime=e.target.value/1000*v.duration};$('vplay').onclick=()=>{if(!bezig)v.paused?v.play().catch(()=>{}):v.pause()};const st=k=>()=>{if(bezig)return;los();v.currentTime=Math.max(0,v.currentTime+k/30)};$('vback').onclick=st(-1);$('vfwd').onclick=st(1);
$('vslow').onclick=()=>{v.playbackRate={.25:.5,.5:1,1:.25}[v.playbackRate]||.25;$('vslow').textContent='Snelheid '+{.25:'¼×',.5:'½×',1:'1×'}[v.playbackRate]};
const wis=()=>{P=null;L=[];ok=false;$('vuit').innerHTML='';teken()};$('vwis').onclick=wis;$('vlijn').onclick=()=>{vrij=!vrij;$('vlijn').setAttribute('aria-pressed',vrij)};
document.querySelectorAll('[data-zi]').forEach(b=>b.onclick=()=>{keus=b.dataset.zi;document.querySelectorAll('[data-zi]').forEach(y=>y.setAttribute('aria-pressed',y===b));if(P&&keus!=='auto'&&keus!==zicht){P=null;ok=false;$('vuit').innerHTML='<p>Je hebt de filmrichting veranderd. Zoek de houding opnieuw.</p>';teken()}});

/* houding zoeken */
const script=u=>new Promise((g,f)=>{const s=document.createElement('script');s.src=u;s.crossOrigin='anonymous';s.onload=g;s.onerror=()=>f(Error('laden'));document.head.append(s)});
async function laad(){if(pose)return;meld('De houdingsherkenner wordt geladen. Dit duurt de eerste keer even…');const base=CDN;try{const r=await fetch(base+'pose_web.binarypb');if(!r.ok)throw 0}catch(e){throw Error('laden')}
 if(!self.Pose)await script(base+'pose.js');const p=new Pose({locateFile:f=>new URL(base+f,document.baseURI).href});p.setOptions({modelComplexity:1,smoothLandmarks:false,staticImageMode:true,minDetectionConfidence:.5});p.onResults(r=>res=r.poseLandmarks||null);
 await Promise.race([p.initialize(),new Promise((_,f)=>setTimeout(()=>f(Error('laden')),90000))]);pose=p}
const k2=document.createElement('canvas');
async function kijk(b){const s=Math.min(1,720/Math.max(b[2],b[3]))*(Math.max(b[2],b[3])<480?480/Math.max(b[2],b[3]):1);k2.width=Math.round(b[2]*s);k2.height=Math.round(b[3]*s);const g=k2.getContext('2d');g.fillStyle='#dfe5ea';g.fillRect(0,0,k2.width,k2.height);g.drawImage(v,b[0],b[1],b[2],b[3],0,0,k2.width,k2.height);res=null;await pose.send({image:k2});return res&&res.map(p=>[b[0]+p.x*b[2],b[1]+p.y*b[3],p.visibility])}
const kader=l=>{const X=l.map(p=>p[0]),Y=l.map(p=>p[1]),a=Math.min(...X),b=Math.max(...X),e=Math.min(...Y),f=Math.max(...Y),z=Math.max(b-a,f-e)*1.6,m=(a+b)/2-z/2,n=(e+f)/2-z/2,q=Math.max(0,m),w=Math.max(0,n);return[q,w,Math.min(W()-q,z),Math.min(H()-w,z)]};
let vorig=null;
async function vind(){const w=W(),h=H();let l=vorig?await kijk(vorig):null;if(!l)l=await kijk([0,0,w,h]);if(!l){const z=Math.min(w,h)*.62;for(const[a,b]of[[.5,.5],[.2,.5],[.8,.5],[.5,.2],[.5,.8]]){l=await kijk([a*(w-z),b*(h-z),z,z]);if(l)break}}if(!l){vorig=null;return null}const b=kader(l),m=await kijk(b);vorig=kader(m||l);return m||l}
const mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2],af=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const breed=l=>af(l[11],l[12])/(af(mid(l[11],l[12]),mid(l[23],l[24]))||1);
function punten(l,z){if(z==='voor')return{shL:l[11],shR:l[12],hipL:l[23],hipR:l[24],knieL:l[25],knieR:l[26],enkL:l[27],enkR:l[28]};
 const p={sh:mid(l[11],l[12]),hip:mid(l[23],l[24]),knie:mid(l[25],l[26]),enk:mid(l[27],l[28]),hand:mid(l[15],l[16])},hiel=mid(l[29],l[30]),teen=mid(l[31],l[32]),B=af(p.hip,p.knie)+af(p.knie,p.enk);let u=[teen[0]-hiel[0],teen[1]-hiel[1]];
 // richting links/rechts uit knie en hand; helling van de ski is een eerste schatting en moet gecontroleerd worden
 const r=Math.sign((p.knie[0]-p.enk[0])+(p.hand[0]-p.sh[0])*.6)||1;if(u[0]*r<=0||Math.abs(u[1])>Math.abs(u[0]))u=[r,0];const n=Math.hypot(...u);u=u.map(a=>a/n);const o=[p.enk[0],p.enk[1]+B*.16];p.punt=[o[0]+u[0]*B*.95,o[1]+u[1]*B*.95];p.eind=[o[0]-u[0]*B*.75,o[1]-u[1]*B*.75];return p}
const schoon=p=>Object.fromEntries(Object.entries(p).map(([k,a])=>[k,[Math.max(0,Math.min(W(),a[0])),Math.max(0,Math.min(H(),a[1]))]]));
const naar=t=>new Promise(g=>{let af=0;const k=()=>{if(af++)return;v.removeEventListener('seeked',k);setTimeout(g,40)};v.addEventListener('seeked',k);v.currentTime=t;setTimeout(k,2500)});
async function zoek(heel){let zelf=false;if(bezig)return;if(!v.videoWidth){return}bezig=true;v.pause();P=null;ok=false;L=[];$('vuit').innerHTML='';teken();['vscan','vdit','vzelf'].forEach(i=>$(i).disabled=true);
 try{await laad();vorig=null;const R=[],D=isFinite(v.duration)?v.duration:0;if(heel&&D>.4){const N=10;for(let i=0;i<N;i++){meld(`Beeld ${i+1} van ${N} wordt bekeken…`);const t=D*(.06+.88*i/(N-1));await naar(t);const l=await vind();if(l)R.push({t,l})}}else{meld('Dit beeld wordt bekeken…');const l=await vind();if(l)R.push({t:v.currentTime,l})}
  if(!R.length)throw Error('geen');
  if(keus==='auto'){const b=R.map(r=>breed(r.l)).sort((a,b)=>a-b);zicht=b[b.length>>1]>.5?'voor':'zij'}else zicht=keus;
  R.forEach(r=>{r.p=schoon(punten(r.l,zicht));r.m=Houding.meet(r.p,zicht);r.z=[11,12,23,24,25,26,27,28].reduce((a,i)=>a+(r.l[i][2]||0),0)/8});
  // kies een beeld dat op de meeste andere beelden lijkt en in de bocht zit
  let K=R;if(zicht==='voor'){const b=R.filter(r=>r.m.been>9);if(b.length)K=b}else if(R.length>3)K=[...R].sort((a,b)=>a.m.knie-b.m.knie).slice(0,Math.ceil(R.length*.6));
  const ks=Object.keys(K[0].m),med={},sd={};ks.forEach(k=>{const q=K.map(r=>r.m[k]).sort((a,b)=>a-b);med[k]=q[q.length>>1];sd[k]=(q[q.length-1]-q[0])||1});K.forEach(r=>r.a=ks.reduce((a,k)=>a+Math.abs(r.m[k]-med[k])/sd[k],0)-r.z);K.sort((a,b)=>a.a-b.a);
  if(heel)await naar(K[0].t);P=K[0].p;controle(R.length)}
 catch(e){console.error(e);if(e.message==='geen')$('vuit').innerHTML='<div class="fb fout"><p><b>Ik vind geen skiër in beeld.</b> Kies een moment waarop de skiër groter in beeld is, of zet de punten zelf.</p></div>';else zelf=true}
 meld('');bezig=false;['vscan','vdit','vzelf'].forEach(i=>$(i).disabled=false);teken();if(zelf){$('vzelf').onclick();$('vuit').insertAdjacentHTML('afterbegin','<div class="fb" style="background:var(--soft)"><p><b>Automatisch zoeken werkt hier niet.</b> Zet de punten nu zelf. Het resultaat is dan net zo goed. Kies eerst bij stap 1 hoe er is gefilmd.</p></div>')}}
$('vscan').onclick=()=>zoek(true);$('vdit').onclick=()=>zoek(false);
$('vzelf').onclick=()=>{if(bezig)return;v.pause();zicht=keus==='auto'?'zij':keus;const w=W(),h=H(),s=Math.min(w,h)*.8,f=(a,b)=>[w/2+a*s,h/2+b*s];P=zicht==='zij'?{sh:f(.05,-.28),hip:f(-.08,-.02),knie:f(.08,.14),enk:f(0,.33),hand:f(.22,-.08),punt:f(.4,.42),eind:f(-.3,.42)}:{shL:f(.12,-.3),shR:f(-.12,-.3),hipL:f(.08,0),hipR:f(-.08,0),knieL:f(.09,.18),knieR:f(-.09,.18),enkL:f(.09,.36),enkR:f(-.09,.36)};ok=false;controle(0);teken()};
// van opzij hangt Rücklage af van de skilijn: de uitslag komt pas als beide uiteinden zijn neergelegd
const vrijgeven=()=>{const b=$('vok');if(!b)return;const n=zicht==='zij'?2-Object.keys(lijnOk).length:0;b.disabled=n>0;b.textContent=n>0?(n===2?'Leg eerst de blauwe lijn op de ski':'Leg ook het andere eind van de lijn goed'):'De punten kloppen'};
function controle(n){lijnOk={};$('vuit').innerHTML=`<h3>3. Controleer de punten</h3><p>${n?'Dit beeld past het best bij de bocht.':'Sleep elk punt naar de goede plek op het lichaam.'} Gefilmd ${zicht==='zij'?'van opzij':'van voren of achteren'}.</p><ul><li>Sleep de gele punten naar ${zicht==='zij'?'schouder, heup, knie, enkel en hand':'schouders, heupen, knieën en enkels'}.</li>${zicht==='zij'?'<li>Leg de <b>blauwe lijn precies op de ski</b>. Sleep beide uiteinden: de skipunt en het ski-einde. Hiervan hangt het resultaat af.</li>':''}<li>Kies een beeld uit de Steuerphase. Daar zie je fouten het best.</li></ul><button class="go" id="vok">De punten kloppen</button>`;vrijgeven();$('vok').onclick=()=>{ok=true;uitslag();$('vuit').scrollIntoView({block:'nearest'})};$('vbox').scrollIntoView({block:'start'})}
function uitslag(){const alle=Houding.oordeel(P,zicht).l,l=alle.filter(y=>y.s>=.5),licht=alle.length&&!l.length?alle[0]:null,a=l[0],f=a&&F(a.id),zeker=a&&a.s>=1;
 const ook=zicht==='zij'?'Innenlage, X-Bein en stand zie je beter van voren.':'Rücklage, Vorlage, Bücke en armen zie je beter van opzij.';
 $('vuit').innerHTML=`<h3>Vermoedelijke hoofdfout</h3>${a?`<h2>${f.de}</h2><div class="fb ${zeker?'fout':''}" ${zeker?'':'style="background:var(--soft)"'}><p><b>${f.nl}. ${zeker?'Duidelijk buiten de marge.':'Klein verschil, dus twijfel.'}</b></p><p>${a.t}</p></div>${l[1]?`<p><b>Ook mogelijk:</b> ${l.slice(1,3).map(y=>`${F(y.id).de}. ${y.t}`).join(' ')} Bepaal zelf wat oorzaak is en wat gevolg.</p>`:''}<p><b>Korrektur:</b> ${f.c}.</p><p><b>Let op:</b> ${f.verschil}</p><div class="rij"><button data-ft="${f.id}">Bekijk deze fout in 3D</button><button id="vneem">Zet in mijn analyse</button></div>${drills(f)}`:`<div class="fb goed"><p><b>Geen duidelijke fout gemeten in dit beeld.</b> Bekijk ook een ander moment of een andere kant.</p>${licht?`<p>Wel een lichte neiging naar ${F(licht.id).de}. ${licht.t} Dit verschil is te klein om een fout te noemen.</p>`:''}</div>`}<p>${ook}</p><p class="klein">Dit is een hulpmiddel, geen eindoordeel. De app meet één stilstaand beeld. Rotation, stokinzet, Ausstemmen, dwarse ski's en de bochtvorm kan hij niet meten. Verschuif je een punt, dan past het resultaat zich aan.</p>`;
 if($('vneem'))$('vneem').onclick=()=>{vul([a.t+' '+f.zie[0],f.o+'.',f.g+'.',f.c+'. Oefening: '+f.oef[0]+'.']);$('vneem').textContent='Staat hieronder';$('a1').scrollIntoView({block:'center'})}}
self.__video={get P(){return P},set P(p){P=p;teken()},get zicht(){return zicht}};
const ro=new ResizeObserver(teken);ro.observe(c)}
