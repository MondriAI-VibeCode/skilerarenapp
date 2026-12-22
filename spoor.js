// Spoorkeuze: de skileraar zet bochtpunten en een stopplek op een 3D-helling. Gebruikt spoor-data.js voor terrein en beoordeling.
{const T=THREE,{LV,helling,opIjs,rand,beoordeel}=SPOOR,A=SkiApp,$=i=>document.getElementById(i),$$=q=>[...document.querySelectorAll(q)],v3=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),rad=d=>d*Math.PI/180,clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const st=A.S.sp||(A.S.sp={best:{},pts:{},stop:{}});st.bestPt=st.bestPt||{};
let R=null,S3,cam,TG,ter,ijsM,lijnM,modelM,pts3,stop3,merk,sk,L=null,P=[],stop=null,modus='punt',uitslag=null,rit=null,dirty=1,actief=false,kaart=false,toonModel=false,camS={az:0,el:.95,d:150,t:v3()},laatst=0,fase='start',bron='teken',lv=null,groep=[],CFG=null,kaartBg=null;
const tex=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;return t};
const bord=(t,kl='#15191e',bg='#fff')=>{const s=new T.Sprite(new T.SpriteMaterial({map:tex(256,256,(c)=>{c.beginPath();c.arc(128,128,112,0,7);c.fillStyle=bg;c.fill();c.lineWidth=16;c.strokeStyle=kl;c.stroke();c.fillStyle=kl;c.font=`700 ${t.length>2?80:130}px Lexend,Arial`;c.textAlign='center';c.textBaseline='middle';c.fillText(t,128,140)}),depthTest:false,toneMapped:false}));s.renderOrder=20;return s};
const Y=(x,z)=>L.h(x,z);
function maak(){const host=$('view'),c=document.createElement('div');c.id='spel';c.innerHTML=`<div class="bar" id="spcam" role="group" aria-label="Camera"><button data-c="alles">Alles</button><button data-c="boven">Boven</button><button data-c="midden">Midden</button><button data-c="onder">Onder</button><button data-c="dal">Kijk naar boven</button></div><div id="spinfo" hidden></div><div id="spwaar" hidden role="status"></div><div id="sppunt" hidden aria-live="polite"></div><canvas id="spkaartje" width="128" height="380" hidden aria-label="Kaartje van de piste met jouw plek"></canvas><div id="spstuur" hidden><button id="spL" aria-label="Naar links sturen"><svg width="30" height="30" viewBox="0 0 30 30"><path d="M20 4 8 15l12 11" fill="none" stroke="currentColor" stroke-width="4"/></svg></button><button id="spV">Vooruit</button><button id="spA">Achterom</button><button id="spR" aria-label="Naar rechts sturen"><svg width="30" height="30" viewBox="0 0 30 30"><path d="M10 4l12 11-12 11" fill="none" stroke="currentColor" stroke-width="4"/></svg></button></div><div id="splegenda" hidden><i style="background:#3fae5a"></i>flauw <i style="background:#f2c230"></i>bijna te steil <i style="background:#e6002d"></i>te steil</div>`;host.append(c);
 R=new T.WebGLRenderer({antialias:true});R.outputEncoding=T.sRGBEncoding;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=.95;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;c.prepend(R.domElement);R.domElement.setAttribute('aria-label','3D-helling. Tik om een bochtpunt te zetten, sleep om te draaien.');
 S3=new T.Scene();S3.background=new T.Color(0xbcd9ee);S3.fog=new T.Fog(0xd6e6f2,220,700);cam=new T.PerspectiveCamera(40,1,.5,1500);
 {const pm=new T.PMREMGenerator(R),es=new T.Scene();es.add(new T.Mesh(new T.SphereGeometry(10,16,16),new T.MeshBasicMaterial({map:tex(8,256,(g,w,h)=>{const q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,'#2d6fb8');q.addColorStop(.5,'#cfe3f2');q.addColorStop(1,'#f4f7fa');g.fillStyle=q;g.fillRect(0,0,w,h)}),side:T.BackSide})));S3.environment=pm.fromScene(es,.02).texture;pm.dispose()}
 const zon=new T.DirectionalLight(0xfff0dc,2.1);zon.castShadow=true;zon.shadow.mapSize.set(1024,1024);Object.assign(zon.shadow.camera,{left:-6,right:6,top:6,bottom:-6,near:1,far:60});zon.shadow.bias=-.0005;S3.add(zon,zon.target);S3.userData.zon=zon;S3.add(new T.HemisphereLight(0xcfe4ff,0xd8e2ec,.3));
 // bediening: tik = punt, slepen = draaien, knijpen of scrollen = zoomen
 const el=R.domElement,ptr=new Map();let mv=0,pd=0;el.style.touchAction='none';
 el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);ptr.set(e.pointerId,[e.clientX,e.clientY]);if(ptr.size===1)mv=0;if(fase==='live'&&lv)lv.x0=e.clientX};
 el.onpointermove=e=>{const o=ptr.get(e.pointerId);if(!o)return;if(fase==='live'&&lv){lv.u=clamp((e.clientX-lv.x0)/70,-1,1);return}const dx=e.clientX-o[0],dy=e.clientY-o[1];ptr.set(e.pointerId,[e.clientX,e.clientY]);mv+=Math.abs(dx)+Math.abs(dy);if(ptr.size===1){camS.az-=dx*.006;camS.el=clamp(camS.el+dy*.005,.12,1.45)}else{const[a,b]=[...ptr.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pd)camS.d=clamp(camS.d*pd/d,12,440);pd=d;mv=99}dirty=1};
 const up=e=>{if(fase==='live'&&lv)lv.u=0;if(ptr.delete(e.pointerId)&&e.type==='pointerup'&&mv<8&&!ptr.size)tik(e);pd=0};el.onpointerup=up;el.onpointercancel=up;
 el.addEventListener('wheel',e=>{e.preventDefault();camS.d=clamp(camS.d*Math.exp(e.deltaY*.001),12,440);dirty=1},{passive:false});
 $$('#spcam [data-c]').forEach(b=>b.onclick=()=>{kijk(b.dataset.c)});
 const ro=new ResizeObserver(()=>{const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;R.setPixelRatio(Math.min(2,devicePixelRatio||1));R.setSize(w,h);cam.aspect=w/h;cam.updateProjectionMatrix();dirty=1});ro.observe(host);
 const loop=n=>{requestAnimationFrame(loop);const dt=Math.min(.05,(n-laatst)/1000);laatst=n;if(!actief||!L)return;if(fase==='live'&&lv){if(!lv.pauze)stap(dt*lv.ts);tekenLive();return}if(rit)rijd(dt);if(dirty||rit){teken();dirty=0}};requestAnimationFrame(loop)}
/* de helling bouwen */
function bouw(){if(TG){S3.remove(TG);TG.traverse(o=>{o.geometry&&o.geometry.dispose()})}TG=new T.Group();TG.rotation.x=rad(L.B);S3.add(TG);
 const X0=-48,X1=48,Z0=-14,Z1=Math.ceil(L.lang)+16,nx=X1-X0,nz=Z1-Z0,g=new T.PlaneGeometry(nx,nz,nx,nz);g.rotateX(-Math.PI/2);const q=g.attributes.position,C=new Float32Array(q.count*3),K=new Float32Array(q.count*3);
 for(let i=0;i<q.count;i++){const x=q.getX(i),z=q.getZ(i)+(Z0+Z1)/2;q.setZ(i,z);const r=rand(L,x,z),off=Math.max(0,Math.min(1,-r/2));q.setY(i,Y(x,z)+off*.25);
  const d=helling(L,x,z).deg,sh=1-Math.max(0,d-7)*.013,w=[.965,.975,.99],b=[.86,.9,.95],c=w.map((v,j)=>(v+(b[j]-v)*off)*sh);C.set(c,i*3);
  const k=d>L.limit?[.92,.25,.25]:d>L.limit-4?[.97,.8,.3]:[.45,.78,.5];K.set(r<0?c:c.map((v,j)=>v*.45+k[j]*.55),i*3)}
 g.setAttribute('color',new T.BufferAttribute(C,3));g.userData={C,K};g.computeVertexNormals();
 ter=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.88,envMapIntensity:.5}));ter.receiveShadow=true;TG.add(ter);
 // ijs: dezelfde driehoeken, glanzend en iets blauwer
 const I=[],idx=g.index.array,pos=q.array;for(let t=0;t<idx.length;t+=3){const a=idx[t],cx=(pos[a*3]+pos[idx[t+1]*3]+pos[idx[t+2]*3])/3,cz=(pos[a*3+2]+pos[idx[t+1]*3+2]+pos[idx[t+2]*3+2])/3;if(opIjs(L,cx,cz))I.push(idx[t],idx[t+1],idx[t+2])}
 const qi=q.array.slice();for(let i=1;i<qi.length;i+=3)qi[i]+=.05;const gi=new T.BufferGeometry();gi.setAttribute('position',new T.BufferAttribute(qi,3));gi.setIndex(I);gi.computeVertexNormals();ijsM=new T.Mesh(gi,new T.MeshStandardMaterial({color:0x7fa9cf,roughness:.06,metalness:.15,envMapIntensity:1.6}));ijsM.receiveShadow=true;TG.add(ijsM);
 // pistepalen en bomen
 const pg=new T.CylinderGeometry(.04,.04,1.8,6);pg.translate(0,.9,0);const pal=[];for(let z=0;z<=L.lang+4;z+=9)for(const s of[-1,1])pal.push([L.c(z)+s*L.hw(z),z]);const pm=new T.InstancedMesh(pg,new T.MeshLambertMaterial({color:L.paal}),pal.length),m=new T.Matrix4(),qq=new T.Quaternion().setFromAxisAngle(v3(1,0,0),-rad(L.B));
 pal.forEach(([x,z],i)=>{m.compose(v3(x,Y(x,z),z),qq,v3(1,1,1));pm.setMatrixAt(i,m)});TG.add(pm);
 let sd=11;const rnd=()=>(sd=Math.imul(sd^sd>>>15,2246822519)+0x9e3779b9|0,(sd>>>0)/4294967296),boom=[];for(let i=0;i<3000&&boom.length<760;i++){const x=X0+2+rnd()*(nx-4),z=Z0+2+rnd()*(nz-4);if(rand(L,x,z)<-2.5)boom.push([x,z,.8+rnd()*.7])}
 const kg=new T.ConeGeometry(1.5,4.6,8);kg.translate(0,3.6,0);const bg=new T.InstancedMesh(kg,new T.MeshLambertMaterial({color:0x2a4a3c}),boom.length);boom.forEach(([x,z,s],i)=>{m.compose(v3(x,Y(x,z),z),qq,v3(s,s,s));bg.setMatrixAt(i,m)});TG.add(bg);
 const sg=new T.ConeGeometry(1.05,2.2,8);sg.translate(0,5.1,0);const sn=new T.InstancedMesh(sg,new T.MeshLambertMaterial({color:0xe9f1f7}),boom.length);boom.forEach(([x,z,s],i)=>{m.compose(v3(x,Y(x,z),z),qq,v3(s,s,s));sn.setMatrixAt(i,m)});TG.add(sn);
 // start en dal
 const bn=(t,[x,z],kl)=>{const b=new T.Mesh(new T.PlaneGeometry(6,1.3),new T.MeshBasicMaterial({map:tex(512,110,(c,w,h)=>{c.fillStyle=kl;c.fillRect(0,0,w,h);c.fillStyle='#fff';c.font='700 72px Lexend,Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(t,w/2,h/2+4)}),side:T.DoubleSide}));b.position.set(x,Y(x,z)+3,z);b.quaternion.copy(qq);b.rotateY(Math.PI);TG.add(b);if(t==='Start')TG.userData.start=b;for(const s of[-3,3]){const p=new T.Mesh(new T.CylinderGeometry(.08,.08,3.6,6),new T.MeshLambertMaterial({color:0x333a42}));p.position.set(x+s,Y(x+s,z)+1.8,z);p.quaternion.copy(qq);TG.add(p)}};
 bn('Start',L.start,'#0a4da6');bn('Dal',L.ziel,'#15191e');
 pts3=new T.Group();TG.add(pts3);merk=new T.Group();TG.add(merk);
 sk=new Ski3D.Skier(false);sk.kleed(L.id==='lezen'?'kind':'volw');sk.g.visible=false;TG.add(sk.g);
 lijnM=null;modelM=null;kleur();kijk('alles')}
const kleur=()=>{const g=ter.geometry;g.attributes.color.array.set(kaart?g.userData.K:g.userData.C);g.attributes.color.needsUpdate=true;$('splegenda').hidden=!kaart;dirty=1};
/* lint over de sneeuw */
function lint(Q,kleuren,b,yo=.07){const P2=[],Cc=[],I=[];for(let i=0;i<Q.length;i++){const a=Q[Math.max(0,i-1)],c=Q[Math.min(Q.length-1,i+1)],dx=c[0]-a[0],dz=c[1]-a[1],l=Math.hypot(dx,dz)||1,nx=-dz/l*b/2,nz=dx/l*b/2,[x,z]=Q[i],k=kleuren(i);for(const s of[1,-1]){const X=x+nx*s,Z=z+nz*s;P2.push(X,Y(X,Z)+yo,Z);Cc.push(...k)}if(i){const o=i*2;I.push(o-2,o-1,o,o,o-1,o+1)}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P2,3));g.setAttribute('color',new T.Float32BufferAttribute(Cc,3));g.setIndex(I);const m=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4,side:T.DoubleSide}));m.renderOrder=5;return m}
const KL=[[.06,.55,.3],[.9,0,.18],[.9,.48,0],[.48,.17,1],[.76,.09,.42],[.08,.1,.12]],hex=a=>'#'+a.map(v=>Math.round(v*255).toString(16).padStart(2,'0')).join('');
function tekenRoute(){if(lijnM){TG.remove(lijnM);lijnM.geometry.dispose()}lijnM=null;if(bron==='live'&&!uitslag){}else{const Q=uitslag?uitslag.P:SPOOR.lijn([L.start,...P,L.ziel]);lijnM=lint(Q,i=>uitslag?KL[uitslag.seg[i]]:[.04,.3,.65],.7);TG.add(lijnM)}
 pts3.clear();if(bron!=='live')P.forEach(([x,z],i)=>{const d=new T.Mesh(new T.CylinderGeometry(.75,.75,.12,20),new T.MeshBasicMaterial({color:0xffd200}));d.position.set(x,Y(x,z)+.1,z);pts3.add(d);const r=new T.Mesh(new T.TorusGeometry(.75,.1,6,20),new T.MeshBasicMaterial({color:0x15191e}));r.rotation.x=Math.PI/2;r.position.copy(d.position);pts3.add(r)});
 if(stop){const[x,z]=stop,y=Y(x,z),p=new T.Mesh(new T.CylinderGeometry(.06,.06,2.4,6),new T.MeshLambertMaterial({color:0x333a42}));p.position.set(x,y+1.2,z);const f=new T.Mesh(new T.BufferGeometry().setFromPoints([v3(0,0,0),v3(1.4,-.45,0),v3(0,-.9,0)]),new T.MeshBasicMaterial({color:0xe6002d,side:T.DoubleSide}));f.position.set(x,y+2.4,z);const s=bord('Stop','#e6002d');s.scale.set(2.2,2.2,1);s.position.set(x,y+3.9,z);pts3.add(p,f,s)}
 if(modelM){TG.remove(modelM);modelM=null}if(toonModel){modelM=lint(SPOOR.lijn([L.start,...L.model.p,L.ziel]),()=>[1,1,1],.5,.05);const f=bord('V','#0a4da6');const[x,z]=L.model.s;f.scale.set(2.4,2.4,1);f.position.set(x,Y(x,z)+3,z);modelM.add(f);TG.add(modelM)}dirty=1}
/* tikken op de helling */
const ray=new T.Raycaster();
function tik(e){if(fase!=='plan'||rit)return;const r=R.domElement.getBoundingClientRect();ray.setFromCamera({x:(e.clientX-r.left)/r.width*2-1,y:-(e.clientY-r.top)/r.height*2+1},cam);const h=ray.intersectObject(ter)[0];if(!h)return;const p=TG.worldToLocal(h.point.clone()),x=p.x,z=p.z;
 if(modus==='stop'){stop=[x,z];modus='punt';knoppen()}else{const i=P.findIndex(([a,b])=>Math.hypot(a-x,b-z)<2.2);if(i>=0)P.splice(i,1);else if(z<=L.start[1]+3||z>=L.ziel[1]-3)return melding('Zet bochtpunten tussen de start en het dal.');else{P.push([x,z]);P.sort((a,b)=>a[1]-b[1])}}
 bewaar();tekenRoute();melding('')}
const melding=t=>{const m=$('spmeld');if(m)m.textContent=t};
const bewaar=()=>{if(bron==='live')return;st.pts[L.id]=P.map(a=>a.map(v=>+v.toFixed(1)));st.stop[L.id]=stop&&stop.map(v=>+v.toFixed(1));A.save()};
/* camera */
function kijk(k){const M=L.lang/2,z={alles:M,boven:30,midden:M,onder:L.lang-28,dal:M}[k],d={alles:Math.max(280,280/Math.min(1,cam.aspect*1.4)),boven:55,midden:55,onder:55,dal:200}[k];camS.az=k==='dal'?Math.PI:0;camS.el=k==='dal'?.35:k==='alles'?.9:.75;camS.d=d;camS.t.set(L.c(z),Y(L.c(z),z),z);camS.vrij=true;dirty=1}
function teken(){let t=TG.localToWorld(camS.t.clone());if(rit){const j=sk.J;t=TG.localToWorld(v3(j.com.x,j.com.y,j.com.z));}const az=camS.az+(rit?rit.yaw:0),off=v3(Math.sin(az)*Math.cos(camS.el),Math.sin(camS.el),-Math.cos(az)*Math.cos(camS.el)).multiplyScalar(camS.d);cam.position.copy(t).add(off);cam.lookAt(t);
 const zon=S3.userData.zon;zon.target.position.copy(t);zon.position.copy(t).add(v3(-26,14,4));R.render(S3,cam)}
/* afdalen */
function rijden(){if(!uitslag)return;merk.visible=pts3.visible=false;const b=uitslag;rit={i:0,f:0,yaw:0,cfg:Ski3D.techOf(L.tech==='pflug'?'lang':'lang',{})};sk.g.visible=true;camS.d=L.tech==='pflug'?7:9;camS.el=.32;camS.az=0;$('spinfo').hidden=false;$('sprijd').textContent='Stop';}
function rijd(dt){const b=uitslag,S=b.S,n=S.length;let i=rit.i;rit.f+=dt*Math.max(1.4,S[i].v)/.5*(rit.snel||1);while(rit.f>=1&&i<n-1){rit.f-=1;i++}rit.i=i;if(i>=n-1){stopRit();return}
 const a=S[i],c=S[Math.min(n-1,i+1)],f=rit.f,x=a.x+(c.x-a.x)*f,z=a.z+(c.z-a.z)*f,yaw=Math.atan2(a.d[0],a.d[1]),k=a.R<1e8?a.k/a.R:0,v=a.v,ln=clamp(Math.atan(v*v*k/9.81),-.7,.7);
 rit.yaw+=((yaw-rit.yaw+Math.PI*3)%(Math.PI*2)-Math.PI)*Math.min(1,dt*3);
 const p=Ski3D.poseAt(rit.cfg,{},.25);Object.assign(p,{psi:yaw,skid:0,lean:-ln,trunk:-ln*.45,s:-Math.sign(ln)||1,tw:clamp(-(yaw-Math.atan2(a.f[0],a.f[1]))*.35,-.5,.5),abs:1,out:.75,lead:.06*-(Math.sign(ln)||0),pL:0,pR:0});
 if(L.tech==='pflug'){p.wL=-.2;p.wR=.2;p.stance=.52;p.H=.9}if(L.id==='lezen')p.geen=1;
 sk.set(p,x,z,{k:1,sink:0,A:1,h:L.h});$('spinfo').innerHTML=`<b>${Math.round(v*3.6)} km/u</b><br>${Math.round(a.deg)}°${a.ijs?'<br>op ijs':''}`}
function stopRit(){rit=null;merk.visible=pts3.visible=true;sk.g.visible=false;$('spinfo').hidden=true;if($('sprijd'))$('sprijd').textContent='Afdalen bekijken';kijk('alles')}
/* paneel */
function start(){liveUit();bron='teken';const el=$('spoor');el.innerHTML=`<h2>Spoorkeuze: kies het juiste spoor</h2><p>Een helling is nooit helemaal vlak en recht. Als Skilehrer kies je de route die past bij je groep. Zet bochtpunten op de 3D-helling en kies een stopplek. De app laat zien hoe de groep die route rijdt.</p>
 <dl class="f"><dt>Flauw voor beginners</dt><dd>Kies de minst steile kant. Een steilte die je vermijdt, hoef je niet te remmen.</dd><dt>Snelheid regel je met je spoor</dt><dd>In de vallijn gaat het het snelst. Stuur de bochten verder uit om snelheid te verliezen, zonder te remmen.</dd><dt>Ruime bochten</dt><dd>Beginners en kinderen hebben tijd en ruimte nodig om te draaien.</dd><dt>De vallijn draait mee</dt><dd>Op een scheve helling loopt de vallijn niet recht naar beneden. Kijk hoe het terrein afloopt.</dd><dt>Niet draaien op ijs</dt><dd>Draai ervoor of erna op sneeuw, en steek ijs rustig en rechtdoor over. Aan de rand ligt vaak betere sneeuw.</dd><dt>Stop op een veilige plek</dt><dd>Aan de pisterand en waar je goed te zien bent. Dus niet onder een Geländekuppe en niet in een smalle doorgang.</dd></dl>
 <h3>Kies een situatie</h3><div class="opt">${LV.map((l,i)=>`<button data-l="${i}"><b>${i+1}. ${l.naam}</b><br>${l.groep}.${st.best[l.id]!=null?` Beste score: ${st.best[l.id]}.`:''}</button>`).join('')}</div><p class="klein">Dit spel telt niet mee in de vragen of het examen.</p>`;
 $$('#spoor [data-l]').forEach(b=>b.onclick=()=>{kies(+b.dataset.l);$('panel').scrollTop=0});fase='start';if(rit)stopRit();L=LV[st.laatst||0];P=[];stop=null;uitslag=null;toonModel=false;kaart=false;bouw();tekenRoute()}
function kies(i){fase='plan';L=LV[i];st.laatst=i;P=(st.pts[L.id]||[]).map(a=>a.slice());stop=st.stop[L.id]||null;uitslag=null;toonModel=false;kaart=false;bouw();tekenRoute();plan()}
function knoppen(){$$('#spoor [data-m]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m===modus))}
function plan(){fase='plan';bron='teken';uitslag=null;liveUit();if(merk)merk.clear();tekenRoute();const el=$('spoor');
 el.innerHTML=`<p class="tag">${L.naam}</p><h2>Teken het spoor</h2><p>${L.doel}</p><div class="fb" style="background:var(--soft)"><p><b>Liever zelf skiën?</b> In de live-stand ski je voorop en bepaal je de route terwijl je rijdt. Je groep volgt je spoor.</p><button class="go" id="splive">Live skiën</button></div><p><b>${L.groep}.</b> Voor deze groep: hooguit ${L.limit}°, bochten van minstens ${L.Rmin} m en niet sneller dan ${Math.round(L.vmax*3.6)} km/u.</p>
 <ul><li>Tik op de helling om een bochtpunt te zetten. De app maakt er een vloeiend spoor van, van boven naar beneden.</li><li>Tik op een geel punt om het weg te halen.</li><li>Sleep om te draaien. Knijp of scroll om te zoomen.</li><li>Glanzende, blauwige plekken zijn ijs.</li></ul>
 <div class="rij" role="group" aria-label="Wat zet je?"><button data-m="punt">Bochtpunt zetten</button><button data-m="stop">Stopplek kiezen</button></div>
 <div class="rij"><button id="spond">Laatste punt weg</button><button id="spwis">Alles wissen</button>${L.kaart?'<button id="spkaart" aria-pressed="false">Steilte tonen</button>':''}</div>
 <p id="spmeld" role="status" class="klein"></p><button class="go" id="spchk">Controleer mijn spoor</button><p class="rij"><button id="sptrug">Andere situatie</button></p>`;
 $('splive').onclick=()=>{live();$('panel').scrollTop=0};knoppen();$$('#spoor [data-m]').forEach(b=>b.onclick=()=>{modus=b.dataset.m;knoppen();melding(modus==='stop'?'Tik nu op de plek waar de groep stopt.':'')});
 $('spond').onclick=()=>{P.pop();bewaar();tekenRoute()};$('spwis').onclick=()=>{P=[];stop=null;bewaar();tekenRoute()};
 if($('spkaart'))$('spkaart').onclick=e=>{kaart=!kaart;e.target.setAttribute('aria-pressed',kaart);kleur()};
 $('sptrug').onclick=()=>start();$('spchk').onclick=()=>{if(P.length<2)return melding('Zet eerst een paar bochtpunten, zodat je een echt spoor met bochten krijgt.');beoordeling();$('panel').scrollTop=0}}
function beoordeling(){fase='uit';uitslag=beoordeel(bron==='live'&&lv?{...L,ziel:lv.eind}:L,P,stop);const b=uitslag;st.best[L.id]=Math.max(st.best[L.id]||0,b.score);A.save();tekenRoute();merk.clear();
 const fout=b.uit.filter(u=>u.t!=='goed');fout.forEach((u,i)=>{const s=bord(String(i+1),'#e6002d');s.scale.set(2.6,2.6,1);s.position.set(u.x,Y(u.x,u.z)+3.4,u.z);merk.add(s)});dirty=1;
 const leg=[[0,'goed'],[1,'te steil'],[2,'te krappe bocht'],[3,'draaien op ijs'],[4,'te snel'],[5,'buiten de piste']].filter(([k])=>k===0||b.seg.includes(k));
 $('spoor').innerHTML=`<p class="tag">${L.naam}</p><h2>${b.score>=85?'Goed spoor':b.score>=65?'Bijna goed':'Kies een ander spoor'}</h2><p class="big">${b.score}<span style="font-size:24px"> / 100</span></p>
 <p>Je route is ${Math.round(b.info.lengte)} m lang, met ${b.info.bochten} ${b.info.bochten===1?'bocht':'bochten'}. Hoogste snelheid ongeveer ${Math.round(b.info.vmax*3.6)} km/u.</p>
 <p class="rij">${leg.map(([k,t])=>`<span><i style="display:inline-block;width:14px;height:14px;border-radius:3px;vertical-align:-2px;background:${hex(KL[k])}"></i> ${t}</span>`).join(' ')}</p>
 ${fout.length?`<h3>Verbeterpunten</h3>${fout.map((u,i)=>`<div class="fb fout"><p><b>${i+1}.</b> ${u.tekst} <span class="klein">(min ${u.af})</span></p><button data-u="${i}">Bekijk plek ${i+1}</button></div>`).join('')}`:''}
 ${b.goed.length||b.uit.some(u=>u.t==='goed')?`<h3>Dit ging goed</h3><ul>${[...b.goed,...b.uit.filter(u=>u.t==='goed').map(u=>u.tekst)].map(t=>`<li>${t}</li>`).join('')}</ul>`:''}
 <div class="rij"><button class="go" id="sprijd">Afdalen bekijken</button><button id="spmod" aria-pressed="false">Voorbeeldroute tonen</button></div><div class="rij"><button id="spaan">${bron==='live'?'Opnieuw live skiën':'Spoor aanpassen'}</button>${bron==='live'?'<button id="sptek">Spoor tekenen</button>':''}<button id="sptrug">Andere situatie</button></div>`;
 $$('#spoor [data-u]').forEach(x=>x.onclick=()=>{const u=fout[+x.dataset.u];camS.t.set(u.x,Y(u.x,u.z),u.z);camS.d=40;camS.el=.8;camS.az=0;dirty=1;if(innerWidth<860)$('view').scrollIntoView({block:'nearest'})});
 $('sprijd').onclick=()=>{rit?stopRit():rijden()};$('spmod').onclick=e=>{toonModel=!toonModel;e.target.setAttribute('aria-pressed',toonModel);e.target.textContent=toonModel?'Voorbeeldroute verbergen':'Voorbeeldroute tonen';tekenRoute();if(toonModel)kijk('alles')};
 $('spaan').onclick=()=>{if(rit)stopRit();toonModel=false;bron==='live'?live():plan()};if($('sptek'))$('sptek').onclick=()=>{if(rit)stopRit();toonModel=false;bron='teken';P=(st.pts[L.id]||[]).map(a=>a.slice());stop=st.stop[L.id]||null;plan()};$('sptrug').onclick=()=>start()}
/* live: de skileraar skiet voorop en stuurt zelf */
const KLEUR=[0x0a4da6,0xc06400,0x0a6b35,0x5a1a86];
function zet(s,x,z,yaw,lean,fy,leraar){const p=Ski3D.poseAt(CFG||(CFG=Ski3D.techOf('lang',{})),{},.25);Object.assign(p,{psi:yaw,skid:0,lean,trunk:lean*.45,s:Math.sign(lean)||1,tw:clamp(-((yaw-fy+Math.PI*3)%(Math.PI*2)-Math.PI)*.35,-.5,.5),abs:1,out:.75,lead:.06*(Math.sign(lean)||0),pL:0,pR:0});
 if(!leraar&&L.tech==='pflug'){p.wL=-.2;p.wR=.2;p.stance=.52;p.H=.9;p.lean*=.6}if(!leraar&&L.id==='lezen')p.geen=1;s.set(p,x,z,{k:1,sink:0,A:1,h:L.h})}
function liveUit(){if(!R)return;groep.forEach(g=>{if(g.uit)g.uit.visible=false});if($('sppunt'))$('sppunt').hidden=true;if(TG&&TG.userData.start)TG.userData.start.visible=true;$('spel').classList.remove('live');['spstuur','spkaartje','spwaar','spinfo'].forEach(i=>$(i).hidden=true);groep.forEach(g=>g.g.visible=false);if(sk&&!rit)sk.g.visible=false;if(fase==='live')fase='plan'}
function live(){if(rit)stopRit();fase='live';bron='live';uitslag=null;toonModel=false;P=[];stop=null;merk.clear();tekenRoute();
 const fy=helling(L,...L.start).f;lv={x:L.start[0],z:L.start[1],yaw:Math.atan2(fy[0],fy[1]),v:1,u:0,knop:0,spoor:[[L.start[0],L.start[1],1,0]],afstand:0,ts:1,pauze:false,remmen:false,gestopt:false,vooruit:false,yr:0,waar:'',wt:0,us:0,pt:0,vak:0,ok:true,val:0,achter:0,buiten:false,stopPt:0,gr:[0,1,2].map(i=>({s:-GAP*(i+1),v:0,val:0,zone:-1,uit:null}))};
 while(groep.length<3){const s=new Ski3D.Skier(false);TG.add(s.g);groep.push(s)}groep.forEach((s,i)=>{if(!s.uit){s.uit=bord('!','#fff','#e6002d');s.uit.scale.set(1.3,1.3,1)}if(s.uit.parent!==TG)TG.add(s.uit);s.uit.visible=false;lv.gr[i].uit=s.uit;s.g.rotation.z=0;if(s.g.parent!==TG)TG.add(s.g);s.kleed(L.id==='lezen'?'kind':'volw');s.jm.color.setHex(KLEUR[i+1]);s.g.visible=true});sk.kleed('volw');sk.jm.color.setHex(0xb00a14);sk.g.visible=true;
 $('spel').classList.add('live');if(TG.userData.start)TG.userData.start.visible=false;['spstuur','spkaartje','spinfo'].forEach(i=>$(i).hidden=false);kaartBg=null;
 $('spoor').innerHTML=`<p class="tag">${L.naam}</p><h2>Ski voorop</h2><p>${L.groep} volgt jouw spoor. Kijk vooruit en kies waar je de bocht maakt. Voor deze groep: hooguit ${L.limit}°, bochten van minstens ${L.Rmin} m, niet sneller dan ${Math.round(L.vmax*3.6)} km/u.</p>
 <ul><li><b>Sturen:</b> houd de pijlen ingedrukt, sleep over het beeld of gebruik de pijltjestoetsen.</li><li><b>Vooruit:</b> houd de knop ingedrukt (of pijl omhoog) om verder vooruit te kijken. <b>Achterom</b> (of pijl omlaag): kijk of de groep je kan volgen.</li><li>Het kaartje rechts toont de piste, het ijs en waar je bent.</li><li>Laat de groep onderweg één keer stoppen op een veilige plek (+50 punten).</li><li>Elke 10 meter waarin alles goed gaat: +10 punten. Ga je te snel, dan raakt de groep achter. Te steil, te krap of draaien op ijs: een cursist valt.</li><li>Buiten de pistepalen stopt de afdaling.</li></ul>
 <div class="rij"><button class="go" id="spstop">Groep laten stoppen</button><button id="sppauze" aria-pressed="false">Pauze</button><button id="sptempo" aria-pressed="false">Rustig tempo</button></div><div class="rij"><button id="spopn">Opnieuw beginnen</button><button id="spteken">Terug naar tekenen</button></div>`;
 $('spstop').onclick=()=>{if(lv.gestopt){lv.gestopt=lv.remmen=false;lv.v=1.2;$('spstop').textContent='Groep laten stoppen'}else{lv.remmen=true;$('spstop').textContent='De groep remt af…'}};
 $('sppauze').onclick=e=>{lv.pauze=!lv.pauze;e.target.setAttribute('aria-pressed',lv.pauze);e.target.textContent=lv.pauze?'Verder':'Pauze'};$('sptempo').onclick=e=>{lv.ts=lv.ts===1?.5:1;e.target.setAttribute('aria-pressed',lv.ts<1)};
 $('spopn').onclick=()=>live();$('spteken').onclick=()=>{liveUit();bron='teken';P=(st.pts[L.id]||[]).map(a=>a.slice());stop=st.stop[L.id]||null;plan()};
 const hold=(id,v)=>{const b=$(id);b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);lv.knop=v};b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>{if(lv.knop===v)lv.knop=0}};hold('spL',-1);hold('spR',1);
 [['spV','vooruit'],['spA','achterom']].forEach(([id,k])=>{const V=$(id);V.onpointerdown=e=>{e.preventDefault();V.setPointerCapture(e.pointerId);lv[k]=true};V.onpointerup=V.onpointercancel=V.onlostpointercapture=()=>lv[k]=false});
 if(innerWidth<860)$('view').scrollIntoView({block:'nearest'})}
addEventListener('keydown',e=>{if(fase!=='live'||!lv||/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName))return;const k=e.key;if(k==='ArrowLeft'||k==='a')lv.knop=-1;else if(k==='ArrowRight'||k==='d')lv.knop=1;else if(k==='ArrowUp'||k==='w')lv.vooruit=true;else if(k==='ArrowDown'||k==='s')lv.achterom=true;else return;e.preventDefault()});
addEventListener('keyup',e=>{if(!lv)return;const k=e.key;if((k==='ArrowLeft'||k==='a')&&lv.knop<0||(k==='ArrowRight'||k==='d')&&lv.knop>0)lv.knop=0;if(k==='ArrowUp'||k==='w')lv.vooruit=false;if(k==='ArrowDown'||k==='s')lv.achterom=false});
// zelfde natuurkunde als de beoordeling: zwaartekracht langs het spoor, wrijving en remmen, lucht, afremmen in de bocht
const GAP=6.5;
// is dit een goede stopplek? (dezelfde regels als bij tekenen)
function stopOordeel(x,z){const h=helling(L,x,z),r=rand(L,x,z);if(z<25||z>L.lang-18)return'te dicht bij start of dal';if(r>5)return'te ver van de pisterand';if(opIjs(L,x,z))return'op ijs';if(L.kup.some(k=>z>k-2&&z<k+18))return'net onder een Geländekuppe';if(L.eng.some(e=>z>e[0]&&z<e[1]))return'in de smalle doorgang';if(h.deg>L.limit)return'te steil om stil te staan';return''}
function punt(t,goed){const e=$('sppunt');e.textContent=t;e.className=goed?'goed':'mis';e.hidden=false;clearTimeout(e._t);e._t=setTimeout(()=>e.hidden=true,1400)}
function stap(dt){const g=9.81,h=helling(L,lv.x,lv.z),fy=Math.atan2(h.f[0],h.f[1]),Rt=Math.max(3.5,L.Rmin*.7);
 // het stuur loopt geleidelijk op: kort drukken is een ruime bocht, lang vasthouden wordt krapper
 const doel=clamp(lv.knop||lv.u,-1,1);lv.us+=clamp(doel-lv.us,-dt*(doel===0?3:1.1),dt*(doel===0?3:1.1));const u=lv.us;
 if(!lv.gestopt){const yr=-u*Math.max(lv.v,2)/Rt;lv.yaw+=yr*dt;lv.yr+=(yr-lv.yr)*Math.min(1,dt*6);
  const phi=Math.cos(lv.yaw-fy),R0=Math.abs(u)>.02?Rt/Math.abs(u):1e9;let a=g*Math.sin(rad(h.deg))*phi-L.mu*g*Math.cos(rad(h.deg))-.003*lv.v**2-.3*lv.v**2/Math.max(3,R0);
  if(lv.remmen)a=Math.min(a,-2.2);lv.v+=a*dt;if(lv.remmen&&lv.v<.25){lv.v=0;lv.gestopt=true;stop=[lv.x,lv.z];tekenRoute();$('spstop').textContent='Verder skiën';
   if(!lv.stopPt){const f=stopOordeel(lv.x,lv.z);if(f){punt('Stopplek: '+f,false)}else{lv.stopPt=1;lv.pt+=50;punt('+50 goede stopplek',true)}}}else lv.v=Math.max(lv.remmen?0:1.2,lv.v);
  const d=lv.v*dt;lv.x+=Math.sin(lv.yaw)*d;lv.z+=Math.cos(lv.yaw)*d;lv.afstand+=d;
  const r=rand(L,lv.x,lv.z);if(r<-.3){lv.buiten=true;return einde()}
  const l=lv.spoor[lv.spoor.length-1];if(Math.hypot(lv.x-l[0],lv.z-l[1])>=.5)lv.spoor.push([lv.x,lv.z,lv.v,lv.afstand]);
  // waarschuwingen tijdens het rijden
  const R2=Math.abs(lv.yr)>.02?lv.v/Math.abs(lv.yr):1e9,w=r<1.5?'Pas op: pisterand':h.deg>L.limit?`Te steil voor de groep (${Math.round(h.deg)}°)`:lv.v>L.vmax?'Te snel: de groep kan je niet bijhouden':opIjs(L,lv.x,lv.z)&&Math.abs(u)>.25?'Je draait op ijs':R2<L.Rmin&&lv.v>1.5?'Bocht te krap voor de groep':'';if(w){lv.waar=w;lv.wt=1.2;if(r>=1.5)lv.ok=false}
  if(lv.z>=L.ziel[1]-1)return einde()}
 lv.wt-=dt;
 // de groep: elke cursist rijdt in jouw spoor, maar nooit sneller dan de groep kan
 const S=lv.spoor,zoek=q=>{let a=0,b=S.length-1;while(b-a>1){const m=(a+b)>>1;if(S[m][3]<q)a=m;else b=m}return a},
  op=q=>{const k=zoek(q),A=S[k],B=S[Math.min(S.length-1,k+1)],f=B[3]>A[3]?clamp((q-A[3])/(B[3]-A[3]),0,1):0;return{k,x:A[0]+(B[0]-A[0])*f,z:A[1]+(B[1]-A[1])*f,y:Math.atan2(B[0]-A[0],B[1]-A[1])}},
  straal=k=>{const a=S[Math.max(0,k-6)],b=S[k],c=S[Math.min(S.length-1,k+6)],ab=Math.hypot(b[0]-a[0],b[1]-a[1]),bc=Math.hypot(c[0]-b[0],c[1]-b[1]),ac=Math.hypot(c[0]-a[0],c[1]-a[1]),cr=(b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0]);return cr?ab*bc*ac/(2*Math.abs(cr)):1e9};
 let voor={s:lv.afstand,v:lv.v};
 lv.gr.forEach((c,i)=>{const sk2=groep[i],ruim=lv.gestopt?3:GAP,doel=voor.s-ruim;
  if(c.val>0){c.val-=dt;c.v=0}else{const vw=clamp(.7*(doel-c.s)+voor.v,0,L.vmax*(doel-c.s>2?1.15:1));c.v+=clamp(vw-c.v,-3*dt,1.5*dt);if(c.s+c.v*dt>doel)c.v=Math.max(0,(doel-c.s)/dt);c.s+=c.v*dt}
  if(c.s<=0){zet(sk2,L.start[0]-2.2*(i+1),L.start[1]-1.2*(i+1),0,0,0,false);sk2.g.rotation.z=0;c.uit.visible=false;voor=c;return}
  const p=op(c.s),R3=straal(p.k),hh=helling(L,p.x,p.z),q=Math.floor(p.z/12);
  // vallen: te steil, te krappe bocht of draaien op ijs, op de plek waar de cursist nu rijdt
  if(c.val<=0&&c.v>1&&c.zone!==q){const waarom=hh.deg>L.limit+2?'te steil':R3<L.Rmin*.7?'bocht te krap':opIjs(L,p.x,p.z)&&R3<12?'draaien op ijs':'';if(waarom){c.zone=q;c.val=2;lv.val++;lv.ok=false;lv.waar=`Een cursist valt: ${waarom}`;lv.wt=2.2}}
  const C=S[Math.min(S.length-1,p.k+4)],B=S[Math.min(S.length-1,p.k+1)],dy=((Math.atan2(C[0]-B[0],C[1]-B[1])-p.y+Math.PI*3)%(Math.PI*2)-Math.PI)/Math.max(.5,C[3]-B[3]);
  zet(sk2,p.x,p.z,p.y,c.val>0?0:clamp(Math.atan(c.v*c.v*dy/9.81),-.6,.6),Math.atan2(hh.f[0],hh.f[1]),false);
  c.x=p.x;c.z=p.z;sk2.g.rotation.z=c.val>0?1.25:0;c.uit.visible=c.val>0;c.uit.position.set(p.x,Y(p.x,p.z)+2.6,p.z);voor=c});
 // afstand tussen jou en de laatste cursist
 lv.achter=lv.afstand-lv.gr[2].s;const ver=lv.achter>(lv.gestopt?14:3*GAP+14);if(ver&&!lv.gestopt){lv.ok=false;if(lv.wt<=0){lv.waar='De groep kan je niet volgen. Rijd rustiger of wacht.';lv.wt=1.2}}
 // punten: elke 10 meter naar beneden waarin alles goed ging
 const vak=Math.floor(lv.z/10);if(vak>lv.vak){if(lv.vak>=1){if(lv.ok){lv.pt+=10;punt('+10',true)}else punt('0 punten',false)}lv.vak=vak;lv.ok=true}
 zet(sk,lv.x,lv.z,lv.yaw,clamp(Math.atan(lv.v*lv.yr/9.81),-.7,.7),fy,true)}
function einde(){lv.eind=[lv.x,lv.z];P=lv.spoor.filter((_,i)=>i%4===0&&i).map(a=>[a[0],a[1]]);P.pop();if(P.length<1)P=[[lv.x,(L.start[1]+lv.z)/2]];liveUit();groep.forEach(g=>g.g.visible=false);beoordeling();$('panel').scrollTop=0;
 const max=10*(Math.floor((L.ziel[1]-1)/10)-1)+50,best=st.bestPt[L.id]=Math.max(st.bestPt[L.id]||0,lv.pt);A.save();
 const e=$('spoor').querySelector('.big');if(e)e.insertAdjacentHTML('afterend',`${lv.buiten?'<div class="fb fout"><p><b>Afdaling gestopt.</b> Je ging buiten de pistepalen. Met een groep blijf je altijd op de piste.</p></div>':''}
 <div class="fb" style="background:var(--soft)"><p><b>Punten onderweg: ${lv.pt}</b> van ${max} ${best>lv.pt?`(jouw beste: ${best})`:lv.pt?'(jouw beste tot nu toe)':''}</p><p>${lv.val?`${lv.val} keer viel er een cursist.`:'Niemand van de groep is gevallen.'} ${lv.buiten?'':lv.achter>30?`De groep kwam ${Math.round(lv.achter)} m achter je binnen: te snel voor deze groep.`:'De groep kon je goed volgen.'}</p></div>`)}
function kaartje(){const c=$('spkaartje'),g=c.getContext('2d'),W=c.width,H=c.height,mx=x=>(x+30)/60*W,mz=z=>(z+4)/(L.lang+12)*H;
 if(!kaartBg){kaartBg=document.createElement('canvas');kaartBg.width=W;kaartBg.height=H;const b=kaartBg.getContext('2d');b.fillStyle='#d9e4dc';b.fillRect(0,0,W,H);for(let z=-4;z<L.lang+8;z+=2)for(let x=-30;x<30;x+=2){const r=rand(L,x,z);if(r<0)continue;const d=helling(L,x,z).deg;b.fillStyle=opIjs(L,x,z)?'#7fa9cf':kaart||L.kaart&&false?'#fff':d>L.limit?(L.kaart?'#f3c2c2':'#ffffff'):'#ffffff';b.fillRect(mx(x),mz(z),W/30+.5,2*H/(L.lang+12)+.5)}}
 g.drawImage(kaartBg,0,0);g.strokeStyle='#e6002d';g.lineWidth=3;g.beginPath();lv.spoor.forEach(([x,z],i)=>i?g.lineTo(mx(x),mz(z)):g.moveTo(mx(x),mz(z)));g.stroke();
 if(stop){g.fillStyle='#e6002d';g.fillRect(mx(stop[0])-4,mz(stop[1])-4,8,8)}lv.gr.forEach((c,i)=>{if(c.x==null)return;g.beginPath();g.arc(mx(c.x),mz(c.z),4,0,7);g.fillStyle=c.val>0?'#e6002d':hex([[.75,.4,0],[.04,.42,.2],[.35,.1,.53]][i]);g.fill()});g.beginPath();g.arc(mx(lv.x),mz(lv.z),6,0,7);g.fillStyle='#0a4da6';g.fill();g.lineWidth=2;g.strokeStyle='#fff';g.stroke()}
function tekenLive(){const j=sk.J,ach=lv.achterom&&!lv.vooruit,dir=v3(Math.sin(lv.yaw),0,Math.cos(lv.yaw)),hgt=lv.vooruit?11:ach?4:3.6,back=lv.vooruit?9:ach?-7:7.5,look=lv.vooruit?38:ach?-22:16;
 const pos=v3(lv.x,Y(lv.x,lv.z),lv.z),cp=pos.clone().addScaledVector(dir,-back);cp.y=Math.max(Y(cp.x,cp.z),pos.y)+hgt;const lp=pos.clone().addScaledVector(dir,look);lp.y=Y(lp.x,lp.z)+.5;
 cam.position.copy(TG.localToWorld(cp));cam.lookAt(TG.localToWorld(lp));const zon=S3.userData.zon,t=TG.localToWorld(pos.clone());zon.target.position.copy(t);zon.position.copy(t).add(v3(-26,14,4));R.render(S3,cam);
 const h=helling(L,lv.x,lv.z);const ag=lv.achter>3*GAP+14?'ver achter':lv.achter>3*GAP+5?'loopt uit':'dichtbij';$('spinfo').innerHTML=`<b>${Math.round(lv.v*3.6)} km/u</b><br>${Math.round(h.deg)}°${opIjs(L,lv.x,lv.z)?' · ijs':''}<br><span class="${ag==='dichtbij'?'ok':'nok'}">Groep: ${ag}</span><br><b>${lv.pt}</b> punten`;const w=$('spwaar');w.hidden=lv.wt<=0;if(lv.wt>0)w.textContent=lv.waar;kaartje()}
self.Spoor={t:{stap:d=>stap(d),get lv(){return lv}},proj(x,z){const p=TG.localToWorld(v3(x,Y(x,z),z)).project(cam),r=R.domElement.getBoundingClientRect();return[r.left+(p.x+1)/2*r.width,r.top+(1-p.y)/2*r.height]},toon(){if(!R)maak();actief=true;dirty=1;if(fase==='live'&&lv){live();return}if(fase==='uit'&&uitslag)beoordeling();else if(fase==='plan'&&L)plan();else start()},weg(){actief=false;if(rit)stopRit();if(lv)lv.pauze=true}};
if(A.S.tab==='spoor')A.go('spoor')}
