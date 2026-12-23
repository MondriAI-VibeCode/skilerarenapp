// 3D-motor: bewegingsmodel (pose), skier (skelet + kleding), piste, camera en meetlijnen.
// Assen op de helling: X = links van een skier die naar het dal kijkt, Y = loodrecht op de sneeuw, Z = vallijn omlaag.
const Ski3D=(()=>{
const T=THREE,PI=Math.PI,v3=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),mix=(a,b,k)=>a+(b-a)*k,clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const smooth=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const bump=(t,c,w)=>{let d=Math.abs(((t-c)%1+1.5)%1-.5);return d>w?0:.5+.5*Math.cos(PI*d/w)};
let SLOPE=.25;
/* doelgroep: lichaamsmaat, kleding en rijstijl. omstandigheid: helling, sneeuw en zicht */
const WIE={volw:{k:1,jas:0xb00a14,broek:0x18212e},kind:{k:.68,kop:1.2,jas:0xc06400,broek:0x083c46,geen:1,dur:1.08},beginner:{k:1,jas:0x07346e,broek:0x2a2d33,dur:1.18,lean:.92},gevorderd:{k:1,jas:0x053f2a,broek:0x121519,dur:.88,lean:1.12}};
const OMG={piste:{},steil:{sl:.46},buckel:{A:.42},eis:{eis:1},tief:{sink:.1},sicht:{mist:1}};

/* ---------- bewegingsmodel ---------- */
const TECH={
 schuss:{psi:0,len:14,dur:2.6,lean:0,ang:.5,skid:0,H:.91,amp:0,flex:.5,stance:.25},
 schraeg:{psi:0,fix:1.0,len:14,dur:3.4,lean:0,ang:.5,skid:0,H:.91,amp:0,flex:.5,stance:.24,hang:1},
 pflug:{psi:0,len:8,dur:3.6,lean:0,ang:.5,skid:0,H:.9,amp:0,flex:.5,stance:.62,wedge:.3},
 pflugsteuern:{psi:.82,len:17,dur:5.6,lean:.2,ang:.75,skid:.12,H:.9,amp:.055,flex:.5,stance:.27,ps:1},
 lang:{psi:.98,len:24,dur:4.2,lean:.47,ang:.6,skid:.13,H:.895,amp:.07,flex:.52,stance:.26,counter:.16},
 kurz:{psi:.72,len:9.5,dur:2.0,lean:.4,ang:.85,skid:.3,H:.885,amp:.065,flex:.52,stance:.22,face:.8},
 carven:{psi:.92,len:34,dur:4.0,lean:.82,ang:.5,skid:0,H:.83,amp:.05,flex:.66,stance:.36,counter:.14},
 grundschwung:{psi:.85,len:16,dur:5.2,lean:.28,ang:.72,skid:.2,H:.9,amp:.065,flex:.5,stance:.27,stem:1},
 umsteigen:{psi:.95,len:24,dur:4.4,lean:.5,ang:.62,skid:.08,H:.88,amp:.06,flex:.55,stance:.28,counter:.14,step:1},
 hang:{psi:0,len:11,dur:3.8,lean:0,ang:.6,skid:0,H:.9,amp:0,flex:.52,stance:.26,single:1,hangturn:1,psiF:t=>tussen(.04,1.55,t),v:t=>1.4*(1-smooth(.6,.97,t))+.05},
 seitrutschen:{psi:0,len:6,dur:4.5,lean:0,ang:.5,skid:0,H:.9,amp:0,flex:.55,stance:.25,slip:1}
};
// oefenvormen: elke oefening is een techniek plus een aanpassing van de houding (modDrill)
const tussen=(a,b,t)=>mix(a,b,smooth(0,.8,t));
const DRILL={vorhalte:{},flieger:{},innenski:{},beckenzange:{},berghand:{dur:5},faeuste:{dur:5.4,lean:.36},zwergerl:{H:.73,amp:0,flex:.9,dur:2.4},
 zwergriese:{dur:3.6},tuer:{dur:3.8},
 girlande:{fix:0,psi:0,psiF:t=>.92-.42*Math.cos(2*PI*t),len:13,dur:4.2,skid:.1,single:0},
 faecher:{fix:0,psi:0,len:13,dur:4.6,single:1,v:t=>1.5*(1-smooth(.55,.97,t))+.02},
 hockey:{fix:0,psi:0,psiF:()=>0,len:9,dur:3.4,single:1,v:t=>1.6*(1-smooth(.5,.84,t))}};
const psiAt=(c,t)=>c.psiF?c.psiF(t):c.fix?c.fix:-c.psi*Math.cos(2*PI*t);
function modDrill(c,p,t){const s=p.s,a=Math.abs(s),i=s>0?0:1,q=smooth(.1,.55,a),g=p.gr=[null,null];p.pL=p.pR=0;
 switch(c.drill){
 case'vorhalte':p.bar=1;p.hx=.27;p.hy=-.1;p.hz=.42;break;
 case'flieger':p.geen=1;p.hx=.69;p.hy=.0;p.hz=.06;p.trunk=-.02*s;break;
 case'innenski':p.lift=[0,0];p.lift[i]=.17*smooth(.22,.4,p.u)*(1-smooth(.68,.84,p.u));p.out=mix(p.out,1,p.lift[i]/.17);break;
 case'beckenzange':p.geen=1;g[0]=g[1]={k:'heup',q:1};break;
 case'berghand':p.geen=1;p.flex=mix(p.flex,1.12,q);p.trunk-=.24*s;p.tw-=.4*s;p.H-=.12*q;p.fore-=.03*q;g[i]={k:'overknie',q};(i?p.hL:p.hR)[2]-=.5*q;(i?p.hL:p.hR)[0]+=.16*q;p.headP+=.1*q;break;
 case'faeuste':p.geen=1;p.H-=.15;p.flex=1.2;p.fore-=.04;p.stance=.34;p.headP=.0;g[0]=g[1]={k:'tussen',q:1};break;
 case'zwergriese':{const k=.5+.5*Math.cos(2*PI*t);p.H=mix(.69,1.0,k);p.flex=mix(1.0,.22,k);p.fore=mix(-.13,-.03,k);p.hy=mix(-.36,-.2,k);break}
 case'tuer':{const w=smooth(.12,.32,t)*(1-smooth(.6,.82,t));p.wL=-.34*w;p.stance+=.26*w;p.lead*=1-w;p.lean*=1-.25*w;p.out=mix(.68,.9,w);break}
 case'girlande':{p.lean=.13+.2*s;p.trunk=-.04;p.lead=.09;p.tw=-.16;p.s=1;p.out=.6+.15*s;p.skid=.1*Math.max(0,s);p.H=.9-.06*s;break}
 case'faecher':{const b=Math.sin(PI*clamp(t/.85,0,1));p.lean=.1+.3*b;p.trunk=.08*b-.03;p.lead=.1;p.tw=-.18;p.s=1;p.out=.6+.2*b;p.skid=.1*b;p.H=.93-.09*b;break}
 case'hockey':{const k=smooth(.44,.62,t),pre=bump(t,.44,.1);p.skid=1.4*k;p.H=.9+.07*pre-.13*smooth(.5,.7,t);p.flex=mix(.5,.72,k);p.lean=.42*k*(1-.45*smooth(.8,1,t));p.trunk=-.06*k;p.tw=-1.0*k;p.lead=.1*k;p.s=k>.05?1:0;p.out=.5+.22*k;p.pR=.0;p.pL=0;break}}
 return p}
function techOf(name,F,drill,stap=1,wie='volw',omg='piste'){const c={...TECH[name],...(DRILL[drill]||{})};c.drill=drill;const w=WIE[wie],o=OMG[omg];c.wie=wie;c.omg=omg;c.dur*=w.dur||1;c.lean*=w.lean||1;c.geen=w.geen;if(o.A){c.amp=c.amp?-.035:0;c.H-=.015}if(o.sink)c.amp*=1.25;if(drill==='faecher'){const b=[0,1.0,.6,.12][stap];c.psiF=t=>tussen(b,1.68,t)}const q=F.nichtfertig||0;if(q){c.psi*=1-.62*q;c.dur*=1-.28*q;c.lean*=1-.3*q}return c}
// alle houdingswaarden op moment t (0..1 = twee bochten: 0-.5 linksom, .5-1 rechtsom)
function poseAt(c,F,t){
 const f=k=>F[k]||0,s=c.psi?Math.sin(2*PI*t):0,a=Math.abs(s),sg=s<0?-1:1,u=(2*t)%1,half=t%1<.5?1:-1;
 const psi=psiAt(c,t);
 const p={psi,s,u,half,skid:c.skid*s*(.55+.45*u),H:c.H+c.amp*Math.cos(2*PI*Math.pow(u,1.3)),lean:c.lean*Math.sign(s)*Math.pow(a,.85),fore:-.09,flex:c.flex,stance:c.stance,wL:0,wR:0,
  kL:0,kR:0,lead:.09*s,tw:-(c.counter||0)*s*1.6,hx:.33,hy:-.31,hz:.33,hL:[0,0,0],hR:[0,0,0],out:.5+.28*a,head:0,headP:.08,pL:0,pR:0,poleBack:0};
 if(c.hang){p.lean=.22;p.trunk=-.06;p.lead=.11;p.tw=-.2;p.out=.68;p.s=1}
 else p.trunk=p.lean*(1-c.ang);
 if(c.face)p.tw=-(psi+p.skid)*c.face;
 if(c.wedge){p.wL=-c.wedge;p.wR=c.wedge;p.out=.5}
 if(c.ps){ // ploegsturen: openen voor de vallijn, bijdraaien na de vallijn
  let w=smooth(.8,1,u)+(1-smooth(.42,.74,u));w=Math.min(1,w);const b=f('blockiert');w=mix(w,1,b);
  p.wL=-.27*w;p.wR=.27*w;p.stance=mix(c.stance,.6,w);
  const L=p.lean;p.lean=mix(L,.03*s,w);p.trunk=mix(L*.25,-.2*s,w);const ki=.3*w*Math.abs(s)*(1-b);if(s>0)p.kR+=ki;else p.kL-=ki;p.skid*=1-w*.6;p.tw=-.1*s;
  p.lean*=1-b;p.trunk=mix(p.trunk,.12*s,b);p.out=mix(p.out,.42,b);p.H+=.05*b}
 // basisvormen zonder heen-en-weer bocht: eerst de houding, daarna kunnen fouten erop werken
 if(c.hangturn){const k=smooth(.05,.5,t)*(1-.5*smooth(.8,1,t));p.lean=.06+.4*k;p.trunk=.07*k-.03;p.lead=.1;p.tw=-.18;p.s=1;p.out=.6+.25*k;p.skid=.1*k;p.H=.92-.08*k}
 if(c.slip){p.skid=1.45;p.lean=.14;p.trunk=-.05;p.tw=-1.25;p.s=1;p.out=.62;p.lead=.1}
 if(c.amp&&!c.ps){const pre=bump(t,-.012,.085),post=bump(t,.488,.085);p.pL=pre;p.pR=post}
 if(c.geen)p.geen=1;
 if(c.wie==='beginner'){p.H+=.02;p.flex-=.04;p.hx+=.05;p.stance+=.03}if(c.wie==='kind'){p.H-=.015;p.stance+=.04;p.fore-=.015;p.hx+=.05}
 if(c.omg==='tief'){if(!c.wedge&&!c.ps)p.stance*=.75;p.out=mix(p.out,.52,.6)}if(c.omg==='eis')p.skid+=.05*s;
 p.abs=.35+.6*f('steif');
 let q;
 if(q=f('rucklage')){p.fore-=.25*q;p.H-=.1*q;p.flex+=.16*q;p.hy-=.1*q;p.hz-=.12*q}
 if(q=f('vorlage')){p.fore+=.15*q;p.H+=.02*q;p.flex+=.12*q;p.hz+=.03*q}
 if(q=f('bucke')){p.H=mix(p.H,.985,q);p.flex=mix(p.flex,1.2,q);p.fore-=.17*q;p.headP+=.5*q;p.hy-=.12*q;p.hz+=.02*q}
 if(q=f('steif')){p.H=mix(p.H,.99,q);p.flex=mix(p.flex,.3,q);p.fore=mix(p.fore,-.015,q);p.lean*=1-.35*q;p.trunk*=1+.3*q;p.hy+=.05*q}
 if(q=f('innenlage')){p.trunk=mix(p.trunk,p.lean*1.28+.12*s,q);p.lean*=1+.1*q;p.out=mix(p.out,.36+.14*(1-a),q);const i=s>0?p.hL:p.hR,o=s>0?p.hR:p.hL;i[1]-=.16*q*a;i[0]+=.08*q*a;o[1]+=.1*q*a;p.H+=.03*q*a}
 if(q=f('rotation')){const r=Math.sin(2*PI*t+.75);p.tw=mix(p.tw,.85*r,q);p.skid+=.2*q*s*u;p.trunk=mix(p.trunk,p.lean*.8,q);const o=r>0?p.hR:p.hL;o[2]+=.1*q*Math.abs(r);o[0]-=.1*q*Math.abs(r);o[1]+=.06*q}
 if(q=f('gegen')){p.tw=mix(p.tw,-.95*s-.15*Math.sin(2*PI*t+.6),q);p.skid+=.16*q*s}
 if(q=f('xbein')){p.kL-=.62*q*(s<0?1:.25)*(.35+.65*a);p.kR+=.62*q*(s>0?1:.25)*(.35+.65*a);if(!c.psi){p.kL=-.5*q;p.kR=.5*q}p.H-=.02*q;p.stance+=.05*q}
 if(q=f('eng')){p.stance=mix(p.stance,.135,q);p.lean*=1-.12*q}
 if(q=f('arme')){p.hz-=.42*q;p.hy-=.1*q;p.hx+=.04*q;p.poleBack+=.4*q}
 if(q=f('stock')){const d=.17,pl=bump(t,d-.012,.13),pr=bump(t,.5+d-.012,.13);p.pL=mix(p.pL,pl*.9,q);p.pR=mix(p.pR,pr*.9,q);const bl=bump(t,d+.12,.17),br=bump(t,.62+d,.17);p.hL[2]-=.42*q*bl;p.hR[2]-=.42*q*br;p.hL[1]-=.1*q*bl;p.hR[1]-=.1*q*br;p.tw+=q*.5*(bl-br)}
 if(q=f('fersenschub')){const k=half*smooth(0,.16,u)*(1-smooth(.82,1,u));p.skid=mix(p.skid,.74*k,q);p.lean*=1-.42*q;p.trunk*=1-.5*q;p.tw=mix(p.tw,-.45*k,q)}
 if(q=f('stemm')){const e=smooth(.78,.97,u)+(1-smooth(.2,.46,u)),w=Math.min(1,e),next=u>.5?-half:half;if(next>0)p.wR=.36*q*w;else p.wL=-.36*q*w;p.stance+=.2*q*w;p.trunk+=.05*q*w*next}
 if(q=f('nichtfertig')){p.H+=.02*q}
 // Grundschwung: bergski kort openen bij het inleiden, binnenski bijdraaien vóór de vallijn
 if(c.stem){const e=smooth(.8,.97,u)+(1-smooth(.18,.42,u)),w=Math.min(1,e),next=u>.5?-half:half;if(next>0)p.wR=.33*w;else p.wL=-.33*w;p.stance+=.18*w;p.lean*=1-.4*w}
 // Umsteigen: aan het eind van de bocht op de nieuwe buitenski stappen en de andere ski even optillen
 if(c.step){const k=Math.min(1,smooth(.86,.99,u)+(1-smooth(.06,.3,u))),i=s>0?0:1,j=u>.5?1-i:i;p.lift=[0,0];p.lift[j]=.2*k;p.stance+=.12*k;p.out=mix(p.out,u>.5?0:1,k)}
 if(c.drill)modDrill(c,p,t);
 return p}
function pathOf(c){const N=240,P=[];let x=0,z=0;const ds=c.len/N;for(let i=0;i<=N;i++){P.push([x,z]);const m=(i+.5)/N,psi=psiAt(c,m),d=ds*(c.v?c.v(m):1);x+=Math.sin(psi)*d;z+=Math.cos(psi)*d}
 const mx=c.fix||c.psiF?0:(Math.min(...P.map(p=>p[0]))+Math.max(...P.map(p=>p[0])))/2;P.forEach(p=>p[0]-=mx);
 return{N,P,per:P[N][1],dx:P[N][0]-P[0][0],at(t){const k=clamp(t,0,1)*N,i=Math.min(N-1,k|0),f=k-i;return[mix(P[i][0],P[i+1][0],f),mix(P[i][1],P[i+1][1],f)]}}}
function feet(p,x,z){const yb=p.psi+p.skid,c=Math.cos(yb),s=Math.sin(yb),o=[];for(const S of[1,-1]){const l=S*p.stance/2,f=S*p.lead/2*1;o.push({S,x:x+c*l+s*f,z:z-s*l+c*f,yaw:yb+(S>0?p.wL:p.wR),y:p.lift?p.lift[S>0?0:1]:0})}return o}

/* ---------- hulpjes voor geometrie ---------- */
const dec=(s,C)=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new C(u.buffer)};
const GEO={};
function geo(n){if(GEO[n])return GEO[n];const m=SKIER_MESH.m[n],q=dec(m.p,Int16Array),P=new Float32Array(q.length);for(let i=0;i<q.length;i++)P[i]=q[i]*m.s;
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setIndex(new T.BufferAttribute(dec(m.i,Uint16Array),1));
 if(m.j){g.setAttribute('skinIndex',new T.BufferAttribute(dec(m.j,Uint8Array),4));const a=dec(m.w,Uint8Array),w=new Float32Array(a.length);for(let i=0;i<a.length;i+=4){const k=a[i]+a[i+1]+a[i+2]+a[i+3];for(let j=0;j<4;j++)w[i+j]=a[i+j]/k}g.setAttribute('skinWeight',new T.BufferAttribute(w,4))}
 g.computeVertexNormals();return GEO[n]=g}
function rbox(w,h,d,r=.006){const s=new T.Shape(),a=w/2-r,b=h/2-r;s.moveTo(-a,-b);s.lineTo(a,-b);s.lineTo(a,b);s.lineTo(-a,b);const g=new T.ExtrudeGeometry(s,{depth:d-2*r,bevelSize:r,bevelThickness:r,bevelSegments:2});g.translate(0,0,-d/2+r);return g}
function canvasTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=8;return t}
function skiGeo(){const M=56,f=.9,r=.74,row=[];for(let i=0;i<=M;i++){const z=mix(-r,f,i/M);let w=z>0?mix(.034,.061,Math.pow(Math.min(1,z/.74),1.8)):mix(.034,.052,Math.pow(-z/.66>1?1:-z/.66,1.8));
  if(z>.74)w*=Math.sqrt(Math.max(.02,1-Math.pow((z-.74)/.165,2.4)));if(z<-.69)w*=1-.25*(-z-.69)/.05;const y=z>.66?1.35*Math.pow(z-.66,2)+.0:(z<-.66?.9*Math.pow(z+.66,2):0);const th=mix(.016,.006,Math.pow(Math.abs(z)/.9,1.5));row.push([z,w,y,y+th])}
 const mk=(fn,uv)=>{const P=[],U=[],I=[];row.forEach((q,i)=>{const[a,b]=fn(q);P.push(...a,...b);U.push(0,i/M,1,i/M);if(i<M){const k=i*2;I.push(k,k+2,k+1,k+1,k+2,k+3)}});const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();return g};
 return{top:mk(([z,w,a,b])=>[[-w+.003,b,z],[w-.003,b,z]]),bot:mk(([z,w,a])=>[[w,a,z],[-w,a,z]]),l:mk(([z,w,a,b])=>[[w-.003,b,z],[w,a,z]]),r:mk(([z,w,a,b])=>[[-w,a,z],[-w+.003,b,z]])}}

/* ---------- skier ---------- */
const X=v3(),Y=v3(),Z=v3(),M4=new T.Matrix4(),E=new T.Euler(0,0,0,'YXZ');
function basis(q,y,z){Y.copy(y).normalize();X.crossVectors(Y,z).normalize();Z.crossVectors(X,Y);M4.makeBasis(X,Y,Z);return q.setFromRotationMatrix(M4)}
const qa=(ax,a)=>new T.Quaternion().setFromAxisAngle(ax,a),UX=v3(1,0,0),UY=v3(0,1,0),UZ=v3(0,0,1);
const rot=(yaw,roll,rel,pitch)=>qa(UY,yaw).multiply(qa(UZ,-roll)).multiply(qa(UY,rel)).multiply(qa(UX,pitch));
function ik(a,b,l1,l2,pole){const d=b.clone().sub(a);let L=d.length();const mx=(l1+l2)*.9995;d.normalize();if(L>mx){L=mx}const c=clamp((l1*l1+L*L-l2*l2)/(2*l1*L),-1,1),s=Math.sqrt(1-c*c),n=pole.clone().addScaledVector(d,-pole.dot(d)).normalize();return a.clone().addScaledVector(d,l1*c).addScaledVector(n,l1*s)}
// Mondriaan-logo op de jas: één gedeelde textuur, wit vlak met het logo uit de kop van de pagina
let LOGO=null;function logoTex(){if(LOGO)return LOGO;const c=document.createElement('canvas');c.width=640;c.height=264;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,640,264);LOGO=new T.CanvasTexture(c);LOGO.anisotropy=4;
 const im=new Image();im.onload=()=>{x.drawImage(im,20,16,600,232);LOGO.needsUpdate=true};const el=document.getElementById('logo');if(el)im.src=el.src;return LOGO}
class Skier{
 kleed(w){const c=WIE[w];this.kop=c.kop||1;this.head.scale.setScalar(this.kop);if(!this.ghost){this.jm.color.setHex(c.jas);this.bm.color.setHex(c.broek)}}
 constructor(ghost){
  const g=this.g=new T.Group();this.ghost=ghost;
  const mat=(c,o={})=>{const m=new T.MeshStandardMaterial({color:ghost?0x1f7fd1:c,roughness:.7,metalness:0,envMapIntensity:.45,...o});if(ghost){m.transparent=true;m.opacity=.42;m.depthWrite=true;m.map=null}return m};
  const add=(G,m,par=g)=>{const k=new T.Mesh(G,m);k.castShadow=!ghost;k.receiveShadow=!ghost;par.add(k);return k};
  const paint=(m,code)=>{if(ghost)return m;m.onBeforeCompile=s=>{s.vertexShader='varying vec3 vB;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvB=position;');
    s.fragmentShader='varying vec3 vB;\nfloat ln(float d,float w){return 1.-smoothstep(w*.6,w,abs(d));}\n'+s.fragmentShader.replace('#include <color_fragment>','vec3 c=diffuseColor.rgb;float ax=abs(vB.x);'+code+';diffuseColor.rgb=c;')};m.customProgramCacheKey=()=>code;return m};
  // skelet
  this.b={};const bones=[];
  for(const[n,[a,b]]of Object.entries(SKIER_MESH.bones)){const k=new T.Bone();this.b[n]=k;bones.push(k);g.add(k);k.position.set(...a);basis(k.quaternion,v3(...b).sub(v3(...a)),UZ)}
  this.rest=SKIER_MESH.bones;g.updateMatrixWorld(true);this.sk=new T.Skeleton(bones);
  const skin=(n,m)=>{const k=new T.SkinnedMesh(geo(n),m);k.castShadow=!ghost;k.receiveShadow=!ghost;k.frustumCulled=false;g.add(k);k.updateMatrixWorld(true);k.bind(this.sk);return k};
  const dark='vec3(.022,.028,.04)';
  skin('jacket',paint(this.jm=mat(0xb00a14,{roughness:.62}),`
   float al=ax>.185?(ax-.185)*.722+(1.43-vB.y)*.692:0.;float arm=smoothstep(.02,.035,al);
   float yo=smoothstep(1.375,1.379,vB.y-.05*ax)*(1.-arm*step(.11,al));c=mix(c,vec3(.8,.82,.84),yo);
   float bd=smoothstep(1.352,1.355,vB.y-.05*ax)*(1.-smoothstep(1.375,1.378,vB.y-.05*ax))*(1.-arm);c=mix(c,${dark},bd);
   c=mix(c,vec3(.8,.82,.84),smoothstep(.11,.113,al)*(1.-smoothstep(.15,.153,al)));
   c=mix(c,${dark},smoothstep(.45,.453,al));c=mix(c,${dark},1.-smoothstep(.948,.951,vB.y));
   c=mix(c,${dark},smoothstep(1.50,1.503,vB.y));
   c=mix(c,${dark},ln(vB.x,.009)*step(0.,vB.z)*step(.95,vB.y));
   c=mix(c,${dark},ln(vB.x*sign(vB.x)-.1-(vB.y-1.05)*.25,.006)*step(.99,vB.y)*step(vB.y,1.13)*step(0.,vB.z));
   c*=1.-.25*ln(vB.y-1.2,.004)*(1.-arm);
   vec2 fu=vec2((vB.x-.03)/.13,(vB.y-1.282)/.05),bu=vec2((.14-vB.x)/.28,(vB.y-1.16)/.108);
   float fi=step(0.,fu.x)*step(fu.x,1.)*step(0.,fu.y)*step(fu.y,1.)*step(.02,vB.z)*(1.-arm),bi=step(0.,bu.x)*step(bu.x,1.)*step(0.,bu.y)*step(bu.y,1.)*step(vB.z,-.02)*(1.-arm);
   c=mix(c,pow(texture2D(logo,clamp(fu,0.,1.)).rgb,vec3(2.2)),fi);c=mix(c,pow(texture2D(logo,clamp(bu,0.,1.)).rgb,vec3(2.2)),bi)`));
  if(!ghost){const j=this.jm,ob=j.onBeforeCompile;j.onBeforeCompile=q=>{q.uniforms.logo={value:logoTex()};ob(q);q.fragmentShader='uniform sampler2D logo;\n'+q.fragmentShader}}
  skin('pants',paint(this.bm=mat(0x18212e,{roughness:.75}),`
   float o=ax-.097;c=mix(c,vec3(.75,.77,.8),ln(vB.z+.005,.011)*step(.045,o)*step(vB.y,.86)*step(.27,vB.y));
   c=mix(c,vec3(.45,.02,.03),ln(vB.z-.017,.006)*step(.045,o)*step(vB.y,.86)*step(.27,vB.y));
   c*=1.-.35*ln(vB.y-.64,.004)-.35*ln(vB.y-.455,.004);c*=1.-.3*ln(vB.y-.262,.004)`));
  // hoofd
  const h=this.head=new T.Group();g.add(h);
  add(geo('face'),paint(mat(0xd9a07e,{roughness:.6}),`c=mix(c,vec3(.03,.035,.05),1.-smoothstep(-.112,-.108,vB.y));c=mix(c,vec3(.5,.16,.13),(1.-smoothstep(.008,.0125,abs(vB.y+.0625)))*(1.-smoothstep(.02,.026,ax))*step(.07,vB.z)*.75);c=mix(c,vec3(.62,.2,.14),.22*(1.-smoothstep(.01,.03,length(vec2(ax-.045,vB.y+.035))))) `),h);
  add(geo('helmet'),paint(mat(0xe9edf0,{roughness:.28}),`c=mix(c,vec3(.5,.01,.02),ln(ax-.028,.006)*step(.07,vB.y));c=mix(c,${dark},smoothstep(-.02,-.024,vB.y+.0*ax)*step(vB.z,.2))`),h);
  add(geo('frame'),mat(0x14181f,{roughness:.45}),h);add(geo('strap'),mat(0x20262e,{roughness:.9}),h);
  add(geo('lens'),mat(0xd9772a,{roughness:.08,metalness:.75,envMapIntensity:1.6}),h);
  // ski's, schoenen, stokken
  const SG=skiGeo(),top=canvasTex(64,1024,(c,w,H)=>{c.fillStyle='#0f2238';c.fillRect(0,0,w,H);c.fillStyle='#f4f6f8';c.beginPath();c.moveTo(0,90);c.lineTo(64,190);c.lineTo(64,330);c.lineTo(0,230);c.fill();c.fillStyle='#d3131d';c.beginPath();c.moveTo(0,240);c.lineTo(64,340);c.lineTo(64,400);c.lineTo(0,300);c.fill();c.fillStyle='#f4f6f8';c.fillRect(0,760,64,110);c.fillStyle='#d3131d';c.fillRect(0,880,64,36);c.fillStyle='rgba(255,255,255,.25)';c.fillRect(30,400,4,360)});
  this.ski=[1,-1].map(S=>{const k=new T.Group();g.add(k);add(SG.top,mat(0xffffff,{map:top,roughness:.22}),k);add(SG.bot,mat(0x15181c),k);for(const e of[SG.l,SG.r])add(e,mat(0x9aa3ab,{metalness:.6,roughness:.35}),k);
   const D=mat(0x23282e,{roughness:.5}),R=mat(0xb00a14,{roughness:.4});const bx=(w,hh,d,y,z,m)=>{const q=add(rbox(w,hh,d),m,k);q.position.set(0,y,z)};
   bx(.062,.016,.42,.024,.03,D);bx(.06,.038,.085,.052,.235,D);bx(.052,.016,.05,.078,.222,R);bx(.056,.055,.075,.06,-.145,D);bx(.04,.028,.07,.1,-.158,R);
   const bl=new T.Group();bl.position.y=.142;k.add(bl);add(geo('bootlow'),paint(mat(0xe4e8eb,{roughness:.32}),`c=mix(c,${dark},1.-smoothstep(-.084,-.081,vB.y));c=mix(c,vec3(.5,.01,.02),ln(vB.y+.04+.25*(vB.z-.05),.005)*step(.0,vB.z))`),bl);
   const bk=(par,y,z,a)=>{const q=add(rbox(.02,.013,.05,.004),mat(0x2b3138,{metalness:.5,roughness:.4}),par);q.position.set(S*.034,y,z);q.rotation.set(a,S*.75,0)};bk(bl,.0,.062,.5);bk(bl,-.012,.098,.4);
   const bu=new T.Group();g.add(bu);add(geo('bootup'),mat(0xb00a14,{roughness:.35}),bu);const b2=(y)=>{const q=add(rbox(.055,.014,.012,.004),mat(0xd5dade,{metalness:.3,roughness:.35}),bu);q.position.set(S*.02,y,.068);q.rotation.y=S*.3};b2(.06);b2(.115);
   return{S,k,bu}});
  this.arm=[1,-1].map(S=>{const gl=new T.Group();g.add(gl);const m=add(geo('glove'),paint(mat(0x1a1e24,{roughness:.6}),`c=mix(c,vec3(.6,.02,.03),smoothstep(-.075,-.077,vB.z));c=mix(c,vec3(.75),ln(vB.z+.062,.004))`),gl);m.scale.x=S;
   const P=new T.Group();g.add(P);const cy=(r1,r2,l,y,m)=>{const q=add(new T.CylinderGeometry(r1,r2,l,14),m,P);q.position.y=y};cy(.008,.0055,1.02,-.56,mat(0xd7dce0,{metalness:.4,roughness:.3}));cy(.0086,.0082,.3,-.25,mat(0xb00a14,{roughness:.3}));cy(.015,.013,.135,0,mat(0x15181c));cy(.019,.016,.018,.075,mat(0x15181c));cy(.033,.02,.012,-1.04,mat(0x15181c));cy(.0045,.002,.05,-1.09,mat(0x8d959c,{metalness:.8}));
   return{S,gl,P}});
  this.J={}}
 set(p,x,z,env){
  const K0=env.k;this.g.scale.setScalar(K0);this.g.position.set(x*(1-K0),0,z*(1-K0));
  const yb=p.psi+p.skid,FT=feet(p,x,z),J=this.J,H=(a,b)=>(env.h(x+(a-x)*K0,z+(b-z)*K0)-env.sink)/K0;
  FT.forEach(f=>{const a=Math.sin(f.yaw)*.45,b=Math.cos(f.yaw)*.45,h1=H(f.x+a,f.z+b),h0=H(f.x-a,f.z-b);f.g=env.A?(H(f.x,f.z)+h1+h0)/3:H(f.x,f.z);f.y+=f.g;f.pit=Math.atan2(h1-h0,.9)+(env.sink?.055:0)});
  const gy=(FT[0].g+FT[1].g)/2,mid=v3((FT[0].x+FT[1].x)/2,gy*p.abs+(env.sink?gy*(1-p.abs):0),(FT[0].z+FT[1].z)/2);J.gy=gy;
  const QB=qa(UY,yb),at=(a,b,c)=>v3(a,b,c).applyQuaternion(QB);
  const tw=p.tw,P=mid.clone().add(at(Math.sin(p.lean)*p.H,Math.cos(p.lean)*p.H,p.fore));
  const rr=mix(p.lean,p.trunk,.62),qP=rot(yb,rr,tw*.3,p.flex*.45),qS=rot(yb,mix(rr,p.trunk,.6),tw*.65,p.flex*.85),qC=rot(yb,p.trunk,tw,p.flex*1.12);
  const setB=(n,pos,q)=>{this.b[n].position.copy(pos);this.b[n].quaternion.copy(q)};
  const p1=P.clone().add(v3(0,.12,0).applyQuaternion(qP)),p2=p1.clone().add(v3(0,.16,0).applyQuaternion(qS));setB('pelvis',P,qP);setB('spine',p1,qS);setB('chest',p2,qC);
  // benen: de hoek van de schacht bepaalt de kanthoek van de ski (de schoen is zijwaarts stijf)
  J.edge=[];J.knee=[];J.hip=[];J.ank=[];J.kneeA=[];
  FT.forEach((f,i)=>{const n=f.S>0?'L':'R',hip=P.clone().add(v3(f.S*.095,-.03,0).applyQuaternion(qP)),fw=v3(Math.sin(f.yaw),0,Math.cos(f.yaw)),lt=v3(Math.cos(f.yaw),0,-Math.sin(f.yaw)),k=f.S>0?p.kL:p.kR;
   let th=p.lean,an,kn;const pole=fw.clone().addScaledVector(lt,k);
   for(let r=0;r<5;r++){const h=.15,up=.036*Math.sin(Math.abs(th))+f.y;an=v3(f.x,up,f.z).addScaledVector(lt,Math.sin(th)*h).addScaledVector(fw,-Math.sin(f.pit)*h);an.y+=Math.cos(th)*h;kn=ik(hip,an,.44,.43,pole);const d=kn.clone().sub(an);th=Math.atan2(d.dot(lt),d.y)}
   const s=this.ski[i];s.k.position.set(f.x,.036*Math.sin(Math.abs(th))+f.y,f.z);s.k.quaternion.copy(qa(UY,f.yaw)).multiply(qa(UX,-f.pit)).multiply(qa(UZ,-th));
   const sh=kn.clone().sub(an);s.bu.position.copy(an);basis(s.bu.quaternion,sh,fw);
   const b1=this.b['thigh'+n],b2=this.b['shank'+n];b1.position.copy(hip);basis(b1.quaternion,kn.clone().sub(hip),pole);b2.position.copy(kn);basis(b2.quaternion,an.clone().sub(kn),pole);
   J.edge[i]=th;J.knee[i]=kn;J.hip[i]=hip;J.ank[i]=an;J.kneeA[i]=hip.clone().sub(kn).angleTo(an.clone().sub(kn));s.f=f});
  // armen en stokken
  const C=p2.clone().add(v3(0,.15,0).applyQuaternion(qC)),qH=rot(yb,p.trunk*.75,tw,0);J.sh=[];J.hand=[];J.el=[];
  this.arm.forEach((a,i)=>{const S=a.S,n=S>0?'L':'R',o=S>0?p.hL:p.hR,pl=S>0?p.pL:p.pR,sh=p2.clone().add(v3(S*.185,.15,0).applyQuaternion(qC));
   const wr=C.clone().add(v3(S*(p.hx+o[0]),p.hy+o[1]+.03*pl,p.hz+o[2]+.1*pl).applyQuaternion(qH)),G=p.gr&&p.gr[i];if(G){const K=J.knee,m=G.k==='heup'?J.hip[i].clone().add(v3(S*.13,.1,.03).applyQuaternion(qP)):G.k==='overknie'?K[1-i].clone().add(at(S*.03,.12,.04)):K[0].clone().lerp(K[1],.5).add(at(S*.05,.11,.03));wr.lerp(m,G.q)}
   const el=ik(sh,wr,.29,.26,v3(S*.55,-.55,-.5).applyQuaternion(qH));
   const fa=wr.clone().sub(el);if(fa.length()>.262)wr.copy(el).add(fa.setLength(.26));
   const ud=el.clone().sub(sh).normalize(),r0=v3(S*.722,-.692,0).normalize().applyQuaternion(qC),q1=new T.Quaternion().setFromUnitVectors(r0,ud),z1=v3(0,0,1).applyQuaternion(qC).applyQuaternion(q1),fd=wr.clone().sub(el).normalize(),z2=z1.clone().applyQuaternion(new T.Quaternion().setFromUnitVectors(ud,fd));
   let b=this.b['uarm'+n];b.position.copy(sh);basis(b.quaternion,ud,z1);b=this.b['farm'+n];b.position.copy(el);basis(b.quaternion,fd,z2);
   const gr=wr.clone().addScaledVector(fd,.075);a.P.visible=!p.geen;const pd=v3(S*.14,-.6,-.78-p.poleBack).lerp(v3(S*.12,-1,.13),smooth(0,.8,pl)).applyQuaternion(qa(UY,yb+tw*.5)).normalize(),Ln=1.1;
   const mn=-(gr.y-gy-(env.sink/K0)-.005)/Ln;if(p.bar)pd.copy(v3(-S,0,0).applyQuaternion(qH));else if(pd.y<mn||pl>.75){const hl=Math.hypot(pd.x,pd.z)||1e-3,w=Math.sqrt(Math.max(0,1-mn*mn));if(mn>-1)pd.set(pd.x/hl*w,mn,pd.z/hl*w)}
   const up=pd.clone().negate();a.P.position.copy(gr);if(p.bar)a.P.position.addScaledVector(up,.16);basis(a.P.quaternion,up,fd);a.gl.position.copy(gr);const zz=fd.clone();if(Math.abs(zz.dot(up))>.93)zz.copy(v3(0,0,1).applyQuaternion(QB));basis(a.gl.quaternion,up,zz);
   J.sh[i]=sh;J.hand[i]=gr;J.el[i]=el});
  const nk=p2.clone().add(v3(0,.215,0).applyQuaternion(qC)).add(v3(0,(this.kop-1)*.1,0)),hy=mix(yb+tw*.7,p.psi*.35,.55),qh=rot(hy,p.trunk*.45,0,p.headP);this.head.position.copy(nk).add(v3(0,.15,.015).applyQuaternion(qh));this.head.quaternion.copy(qh);
  // zwaartepunt (segmentmodel)
  const com=v3(),w=(v,m)=>com.addScaledVector(v,m),m2=(a,b,k=.45)=>a.clone().lerp(b,k);w(m2(P,p2,.75).lerp(C,.25),.43);w(this.head.position,.08);for(const i of[0,1]){w(m2(J.hip[i],J.knee[i]),.1);w(m2(J.knee[i],J.ank[i]),.095);w(m2(J.sh[i],J.hand[i],.5),.05)}
  J.com=com;J.mid=mid;J.P=P;J.C=C;J.head=this.head.position.clone();J.yb=yb;
  const ff=v3(Math.sin(yb),0,Math.cos(yb));J.foreCm=(com.clone().sub(mid).dot(ff)*100-4)*K0;J.twist=tw;J.trunk=p.trunk;J.lean=p.lean;J.out=p.out;J.p=p;
  // het bovenlichaam ligt met deze berekende vorm op de sneeuw
 }}

/* ---------- scene ---------- */
function create(host){
 const R=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});R.outputEncoding=T.sRGBEncoding;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=.92;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;host.prepend(R.domElement);R.domElement.setAttribute('aria-label','Draaibaar 3D-beeld van een skiër');
 const S=new T.Scene(),cam=new T.PerspectiveCamera(34,1,.1,900);S.fog=new T.Fog(0xcfe2f1,45,330);
 const W=new T.Group();W.rotation.x=SLOPE;S.add(W);const BG=new T.Group();S.add(BG);
 // lucht + spiegeling
 const sky=canvasTex(16,512,(c,w,h)=>{const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#1c5fae');g.addColorStop(.3,'#4b93d4');g.addColorStop(.47,'#bcd9ee');g.addColorStop(.52,'#eef5fa');g.addColorStop(1,'#eef3f8');c.fillStyle=g;c.fillRect(0,0,w,h)});
 const dome=new T.Mesh(new T.SphereGeometry(700,24,32),new T.MeshBasicMaterial({map:sky,side:T.BackSide,fog:false,toneMapped:false}));S.add(dome);
 {const pm=new T.PMREMGenerator(R),es=new T.Scene();es.add(new T.Mesh(new T.SphereGeometry(10,24,32),new T.MeshBasicMaterial({map:sky,side:T.BackSide})));S.environment=pm.fromScene(es,.02).texture;pm.dispose()}
 const sun=new T.DirectionalLight(0xffedd0,1.55);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-3.2,right:3.2,top:3.2,bottom:-3.2,near:1,far:40});sun.shadow.bias=-.0004;sun.shadow.normalBias=.012;sun.shadow.radius=3;S.add(sun,sun.target);const hem=new T.HemisphereLight(0xcfe4ff,0xdfe8f2,.22);S.add(hem);
 // sneeuw met geprepareerde ribbels
 const rnd=(s=>()=>(s=Math.imul(s^s>>>15,2246822519)+0x9e3779b9|0,(s>>>0)/4294967296))(7);
 const snowT=(bumpy)=>{const t=canvasTex(512,512,(c,w,h)=>{const im=c.createImageData(w,h),n=64,G=[...Array(n*n)].map(rnd),val=(x,y,f)=>{x=x*f%n;y=y*f%n;const i=x|0,j=y|0,a=x-i,b=y-j,g=(p,q)=>G[(q%n)*n+p%n],u=a*a*(3-2*a),v=b*b*(3-2*b);return mix(mix(g(i,j),g(i+1,j),u),mix(g(i,j+1),g(i+1,j+1),u),v)};
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){const q=val(x/w,y/h,8)*.5+val(x/w,y/h,32)*.3+val(x/w,y/h,64)*.2,r=bumpy===2?0:.5+.5*Math.cos(x/w*PI*2*32),k=(y*w+x)*4;let v;if(bumpy)v=110+90*r*(.6+.5*q)+40*q+rnd()*14;else v=233+12*q+5*r;im.data[k]=v-(bumpy?0:5);im.data[k+1]=v-(bumpy?0:1);im.data[k+2]=bumpy?v:Math.min(255,v+5);im.data[k+3]=255}c.putImageData(im,0,0)});t.wrapS=t.wrapT=T.RepeatWrapping;if(bumpy)t.encoding=T.LinearEncoding;return t};
 const sm=snowT(0),sb=snowT(1),sz=snowT(2),snow=new T.MeshStandardMaterial({map:sm,bumpMap:sb,bumpScale:.03,roughness:.82,color:0xf3f7fc,envMapIntensity:.62,vertexColors:true});
 const ground=new T.Mesh(new T.BufferGeometry(),snow);ground.receiveShadow=true;W.add(ground);
 // bergen
 {const ridge=(d,h,c1,c2,seed,n)=>{const P=[],C=[],I=[];const a=new T.Color(c1),b=new T.Color(c2);for(let i=0;i<=n;i++){const th=i/n*2*PI,hh=h*(.45+.3*Math.abs(Math.sin(th*3+seed))+.22*Math.abs(Math.sin(th*7.3+seed*2))+.13*Math.abs(Math.sin(th*19+seed))+.06*rnd());for(let j=0;j<=5;j++){const k=j/5,r=d*(1-.16*(1-k)+(.05*(rnd()-.5))*(j&&j<5));P.push(Math.sin(th%(2*PI))*r,-70+hh*k*(j<5?.93+.14*rnd():1),Math.cos(th)*r);const m=clamp(k*1.25-.22+(rnd()-.5)*.55,0,1),q=a.clone().lerp(b,m);C.push(q.r,q.g,q.b)}if(i<n)for(let j=0;j<5;j++){const o=i*6+j;I.push(o,o+6,o+1,o+1,o+6,o+7)}}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setIndex(I);const f=g.toNonIndexed();f.computeVertexNormals();const m=new T.Mesh(f,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,fog:false,color:0x9db4cc}));BG.add(m)};
  ridge(560,245,'#8fb0cf','#d6e4f0',1.3,260);ridge(420,165,'#5f84a8','#e6eff7',4.1,220)}
 // bomen en pistepalen
 const tree=(()=>{const P=[],C=[],I=[],gr=new T.Color('#1d3b30'),sn=new T.Color('#cfdde9'),br=new T.Color('#4b372a');let b=0;const ring=(y0,r0,y1,r1,c0,c1,n=11,j=0)=>{for(let i=0;i<=n;i++){const a=i/n*2*PI,w=1+j*((i%2)?-.28:.14);P.push(Math.cos(a)*r0*w,y0-(j&&!(i%2)?.12:0),Math.sin(a)*r0*w,Math.cos(a)*r1,y1,Math.sin(a)*r1);C.push(c0.r,c0.g,c0.b,c1.r,c1.g,c1.b);if(i<n){const k=b+i*2;I.push(k,k+1,k+2,k+2,k+1,k+3)}}b+=(n+1)*2};
  ring(-.4,.16,1,.13,br,br,6);const L=7;for(let i=0;i<L;i++){const y=.75+i*.82,r=1.55*(1-i/(L+.6));const mid=r*.55;ring(y,r,y+.62,mid,gr.clone().lerp(sn,.12),sn.clone().lerp(gr,.62),12,1);ring(y+.6,mid,y+1.25,.03,gr.clone().lerp(sn,.15),gr,12,.4);ring(y+.05,r*.96,y+.35,.1,gr.clone().multiplyScalar(.5),gr.clone().multiplyScalar(.4),12,1)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setIndex(I);g.computeVertexNormals();return g})();
 const treeM=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});let trees=null,pole=null;
 const blob=canvasTex(64,64,(c)=>{const g=c.createRadialGradient(32,32,2,32,32,32);g.addColorStop(0,'rgba(60,90,130,.5)');g.addColorStop(1,'rgba(60,90,130,0)');c.fillStyle=g;c.fillRect(0,0,64,64)});let blobs=null;
 function world(per,dx){const a=-Math.max(4,Math.ceil(60/per)),n=-a+Math.ceil(110/per),z0=a*per,len=n*per,wd=90;
  for(const o of[trees,pole,blobs])if(o){W.remove(o);o.dispose()}
  const bk=OMG[st.omg].A,g=new T.PlaneGeometry(wd*2,len,bk?150:60,bk?Math.ceil(len/.22):1);g.rotateX(-PI/2);const q=g.attributes.position,uv=g.attributes.uv,tz=Math.max(1,Math.round(per/2.2));
  for(let i=0;i<q.count;i++){let x=q.getX(i);if(bk){const j=i%151-75,a=Math.abs(j);x=Math.sign(j)*(a<=60?a*.2:12+Math.pow((a-60)/15,2)*78);q.setX(i,x)}const h=Math.max(0,Math.abs(x)-13),zz=q.getZ(i)+len/2+z0;q.setZ(i,zz);q.setY(i,h*h*.006+(bk?env.h(x,zz):0));uv.setXY(i,x/2.4,(q.getZ(i))/per*tz)}{const C=new Float32Array(q.count*3).fill(1);if(bk)for(let i=0;i<q.count;i++){const x=q.getX(i);if(Math.abs(x)<12){const e=1-smooth(8.5,11.5,Math.abs(x)),d=(1-env.h(x,q.getZ(i))/Math.max(.01,bk*e))*e;C[i*3]=1-.42*d;C[i*3+1]=1-.27*d;C[i*3+2]=1-.12*d}}g.setAttribute('color',new T.BufferAttribute(C,3))}g.computeVertexNormals();ground.geometry.dispose();ground.geometry=g;
  const L=[],m=new T.Matrix4(),k=Math.max(3,Math.round(per*.75));const base=[...Array(k)].map((_,i)=>{const s=i%2?1:-1;return[s*(13.5+rnd()*24),rnd()*per,.75+rnd()*.85,rnd()*6]});
  for(let c=a;c<a+n;c++)for(const[x,z,s,r]of base){if(Math.abs(c*per+z)>100)continue;L.push([x,z+c*per,s,r])}
  trees=new T.InstancedMesh(tree,treeM,L.length);const gp=new T.PlaneGeometry(5,5);gp.rotateX(-PI/2);blobs=new T.InstancedMesh(gp,new T.MeshBasicMaterial({map:blob,transparent:true,depthWrite:false}),L.length);
  const tilt=new T.Quaternion().setFromAxisAngle(UX,-SLOPE);L.forEach(([x,z,s,r],i)=>{const y=Math.pow(Math.max(0,Math.abs(x)-13),2)*.006;m.compose(v3(x,y,z),tilt.clone().multiply(qa(UY,r)),v3(s,s*1.15,s));trees.setMatrixAt(i,m);m.compose(v3(x-.8*s,y+.05,z+.5*s),new T.Quaternion(),v3(s,s,s));blobs.setMatrixAt(i,m)});W.add(trees,blobs);
  const pg=new T.CylinderGeometry(.035,.035,2,8);pg.translate(0,.95,0);const N2=[];for(let c=a;c<a+n;c++)for(const s of[1,-1])if(per>12||c%2===0)N2.push([s*11.5,c*per+(s>0?0:per*.5)]);pole=new T.InstancedMesh(pg,new T.MeshLambertMaterial({color:0xd8141f}),N2.length);N2.forEach(([x,z],i)=>{m.compose(v3(x,0,z),tilt,v3(1,1,1));pole.setMatrixAt(i,m)});W.add(pole);Wd={a,n}}
 let DK=document.documentElement.classList.contains('donker');
 let Wd,env={k:1,sink:0,A:0,h:()=>0},wk='';
 function omgeving(per){const o=OMG[st.omg],n=Math.max(2,Math.round(per/4.1));SLOPE=o.sl||.25;W.rotation.x=SLOPE;
  env={k:WIE[st.wie].k,sink:(o.sink||0)*WIE[st.wie].k,A:o.A||0,h:o.A?(x,z)=>{const f=1-smooth(8.5,11.5,Math.abs(x));return o.A*f*(.5+.5*Math.cos(PI*x/2)*Math.cos(2*PI*n*z/per))}:()=>0};
  const key=[st.omg,per.toFixed(2)].join();if(key!==wk){wk=key;world(per,0)}
  snow.bumpMap=o.sink||o.eis||o.A?sz:sb;snow.bumpScale=o.eis?.012:o.sink?.05:.03;snow.roughness=o.eis?.2:.82;snow.color.setHex(o.eis?0xa9c9e0:0xf3f7fc);snow.envMapIntensity=o.eis?.95:.62;
  const m=!!o.mist;S.fog.color.setHex(m?0xdde3e8:0xcfe2f1);S.fog.near=m?5:45;S.fog.far=m?27:330;BG.visible=dome.visible=!m;S.background=m?S.fog.color:null;sun.intensity=m?.25:1.55;hem.intensity=m?.75:.22;
  trM.opacity=o.eis?.45:.8;trM.color.setHex(o.sink?0x6f97c2:0x7fa6cf);if(DK){trM.color.setHex(0x173a6e);trM.opacity=.95}spray.material.size=o.sink?.2:.085;me.kleed(st.wie);gh.kleed(st.wie)}
 // sporen
 const trM=new T.MeshStandardMaterial({color:0x7fa6cf,roughness:1,transparent:true,opacity:.8,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,envMapIntensity:.4}),trail=[0,1].map(()=>{const m=new T.Mesh(new T.BufferGeometry(),trM);m.receiveShadow=true;m.frustumCulled=false;W.add(m);return m}),CY=3;
 // stuifsneeuw
 const NP=260,sp=new Float32Array(NP*3).fill(-99),sv=[...Array(NP)].map(()=>[0,0,0,0]),sg=new T.BufferGeometry();sg.setAttribute('position',new T.BufferAttribute(sp,3));const spray=new T.Points(sg,new T.PointsMaterial({map:canvasTex(32,32,c=>{const g=c.createRadialGradient(16,16,1,16,16,16);g.addColorStop(0,'rgba(255,255,255,.95)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,32,32)}),size:.085,transparent:true,opacity:.8,depthWrite:false}));spray.frustumCulled=false;W.add(spray);let si=0;

 const me=new Skier(false),gh=new Skier(true);W.add(me.g,gh.g);gh.g.visible=false;
 // meetlijnen
 const OV=new T.Group();W.add(OV);const om=(c,o=1)=>new T.MeshBasicMaterial({color:c,depthTest:false,transparent:true,opacity:o,toneMapped:false,fog:false});
 const bar=(c,r=.008)=>{const m=new T.Mesh(new T.CylinderGeometry(r,r,1,8),om(c));m.renderOrder=9;OV.add(m);return m},span=(m,a,b,e=0)=>{const d=b.clone().sub(a),l=d.length();m.position.copy(a).addScaledVector(d,.5);m.quaternion.setFromUnitVectors(UY,d.normalize());m.scale.set(1,l+e,1)};
 const ax=[0xffd400,0x00c2ff,0xff4fa3,0x4be06a].map(c=>bar(c)),ball=(c,r)=>{const m=new T.Mesh(new T.SphereGeometry(r,18,14),om(c));m.renderOrder=10;OV.add(m);return m},cb=ball(0xff8a00,.045),cl=bar(0xff8a00,.006),cr=new T.Mesh(new T.RingGeometry(.05,.075,28),om(0xff8a00));cr.geometry.rotateX(-PI/2);cr.renderOrder=10;OV.add(cr);const sm2=new T.Mesh(new T.RingGeometry(.02,.1,28),om(0xffffff,.65));sm2.geometry.rotateX(-PI/2);OV.add(sm2);
 const arr=[0,1].map(()=>{const g=new T.Group(),a=new T.Mesh(new T.CylinderGeometry(.022,.022,1,12),om(0x7a2bff,.92)),b=new T.Mesh(new T.ConeGeometry(.055,.12,16),om(0x7a2bff,.92));a.position.y=.5;b.position.y=1.05;a.renderOrder=b.renderOrder=11;g.add(a,b);g.userData={a,b};OV.add(g);return g});
 const pick=ball(0xffffff,.1);pick.material.opacity=.55;pick.visible=false;

 const st={tech:'lang',F:{},t:.2,play:true,speed:.5,az:.6,el:.16,dist:6,follow:true,axes:false,com:false,load:false,compare:false,pick:null,wie:'volw',omg:'piste',stand:null,drill:null,stap:1,cyc:0,rij:null,focus:0},api={st,onframe:null};
 let cfg,path,icfg,ipath;
 api.load=o=>{Object.assign(st,o);st.F={...(o.F||st.F)};cfg=techOf(st.tech,st.F,st.drill,st.stap,st.wie,st.omg);path=pathOf(cfg);icfg=techOf(st.tech,{},null,1,st.wie,st.omg);ipath=pathOf(icfg);omgeving(path.per);sv.forEach(q=>q[3]=0);sp.fill(-99);st.cyc=0;tracks();if(st.stand){const v=path.per/cfg.dur,a=-Math.min(32,v*6)/path.per;st.cyc=Math.floor(a);st.t=a-st.cyc;st.end=Math.min(15,v*3.2)/path.per+(st.rij?(st.rij.length-1)*GAT/cfg.len:0)}if(st.q){st.cyc=0;st.t=0;st.end=1e9;st.q.t=st.q.t||0;st.q.starts=st.q.starts||[];st.q.arr=st.q.arr||[];qcam=null}if(!st.rij)me.kleed(st.wie);{const q=st.rij?15:3.2;if(sun.shadow.camera.right!==q){Object.assign(sun.shadow.camera,{left:-q,right:q,top:q,bottom:-q});sun.shadow.camera.updateProjectionMatrix()}}draw(0)};
 function tracks(){for(const k of[0,1]){const P=[],I=[];let n=0;for(let c=-CY;c<=0;c++)for(let i=0;i<=path.N;i++){const t=i/path.N,p=poseAt(cfg,st.F,Math.min(t,.9999)),f=feet(p,path.P[i][0]+c*path.dx,path.P[i][1]+c*path.per)[k],rel=Math.abs(Math.sin(f.yaw-p.psi)),w=((env.sink?.1:.032)+rel*.72)*env.k,ox=path.P[i][0]+c*path.dx,oz=path.P[i][1]+c*path.per,cx=Math.cos(p.psi),sx=-Math.sin(p.psi);{const X=ox+(f.x-ox)*env.k,Zz=oz+(f.z-oz)*env.k,e=env.A?.014:.004;P.push(X+cx*w,env.h(X+cx*w,Zz+sx*w)+e,Zz+sx*w,X-cx*w,env.h(X-cx*w,Zz-sx*w)+e,Zz-sx*w)}if(i||c>-CY)I.push(n-2,n-1,n,n,n-1,n+1);n+=2}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();const N=g.attributes.normal;for(let i=0;i<N.count;i++)N.setXYZ(i,0,1,0);trail[k].geometry.dispose();trail[k].geometry=g}}
 const tgt=v3(),hd={v:0};
 // rij: skiërs rijden achter elkaar op hetzelfde spoor; st.rij = [fouten per skiër], st.focus = wie de camera volgt (-1 = groep)
 const JAS=[0xb00a14,0x07408e,0xd08a00,0x0a6b35,0x5a1a86,0xc23a00],GAT=4.6,extra=[],nrs=[];
 const opPad=T=>{const k=Math.floor(T),f=T-k,[a,b]=path.at(f);return[f,a+k*path.dx,b+k*path.per]};
 const nummer=i=>{const s=new T.Sprite(new T.SpriteMaterial({map:canvasTex(128,128,c=>{c.beginPath();c.arc(64,64,58,0,7);c.fillStyle='#fff';c.fill();c.lineWidth=9;c.strokeStyle='#15191e';c.stroke();c.fillStyle='#15191e';c.font='700 82px Lexend,Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(i+1,64,70)}),fog:false,toneMapped:false,depthTest:false}));s.renderOrder=12;W.add(s);return s};
 function rij(t){const n=st.rij?st.rij.length:0;while(extra.length<n-1){const s=new Skier(false);s.kleed('volw');W.add(s.g);extra.push(s)}while(nrs.length<n)nrs.push(nummer(nrs.length));
  const eigen=Math.max(0,st.focus);let e=0;for(let i=0;i<n;i++){let s=me;if(i!==eigen){s=extra[e++];const[f,x,z]=opPad(t-i*GAT/cfg.len);s.set(poseAt(cfg,st.rij[i],f),x,z,env)}s.jm.color.setHex(JAS[i%6]);s.g.visible=true;nrs[i].visible=true;nrs[i].position.copy(s.J.head).multiplyScalar(env.k).add(s.g.position);nrs[i].position.y+=.36;const w=cam.position.distanceTo(W.localToWorld(nrs[i].position.clone()))*Math.tan(cam.fov*Math.PI/360)*.13;nrs[i].scale.set(w,w,1);nrs[i].position.y+=w*.4;
   // wie tussen de camera en de gevolgde skiër staat, wordt even verborgen
   if(st.focus>=0&&i!==eigen&&!st.stand){const q=cam.position.distanceTo(W.localToWorld(v3(s.J.com.x,s.J.com.y,s.J.com.z)));if(q<cam.position.distanceTo(tgt)*.85)s.g.visible=nrs[i].visible=false}}
  for(;e<extra.length;e++)extra[e].g.visible=false;for(let i=n;i<nrs.length;i++)nrs[i].visible=false}
 let qcam=null;
 // een voor een: de groep wacht boven, de leraar staat 4 bochten lager; na 'stok omhoog' komt de volgende skiër, rijdt voorlangs en sluit 4 bochten verder aan
 function drawQ(dt){const q=st.q,n=st.rij.length,K=-2,E=2,TOP=opPad(K),BOT=opPad(E),sx=st.stand.x,side=sx>0?-1:1;
  const rust=dir=>{const p=poseAt(cfg,{},0);p.psi=dir*PI/2*.92;p.skid=0;p.s=0;p.lean=0;p.trunk=0;p.tw=0;p.lead=0;p.H=cfg.H+cfg.amp*.6;return p};
  const top=i=>[TOP[1]+side*(1.6+i*1.45),TOP[2]-4.5],bot=j=>[BOT[1]+side*(1.6+j*1.45),BOT[2]+5];
  while(extra.length<n-1){const s=new Skier(false);s.kleed('volw');W.add(s.g);extra.push(s)}while(nrs.length<n)nrs.push(nummer(nrs.length));
  const act=q.starts.length-1;let e=0,doel=null,aantalAan=0;q.arr.forEach(a=>a&&aantalAan++);
  for(let i=0;i<n;i++){const s=i===Math.max(0,act)?me:extra[e++];let p,x,z;
   if(i>=q.starts.length){[x,z]=top(i);p=rust(side)}
   else{const g=(q.t-q.starts[i])*(q.v||1),G=K+g;
    if(G<E){const[f,a,b]=opPad(G);p=poseAt(cfg,st.rij[i],f);const w=clamp(g/.18,0,1);const[x0,z0]=top(i);x=x0+(a-x0)*w;z=z0+(b-z0)*w;if(w<1){p.lean*=w;p.skid*=w}if(i===act)doel=[x,z,me]}
    else{const k=clamp((G-E)/.35,0,1),j=q.ord?q.ord.indexOf(i):-1,[x1,z1]=bot(j<0?aantalAan:j);x=BOT[1]+(x1-BOT[1])*k;z=BOT[2]+(z1-BOT[2])*k;p=k<.6?poseAt(cfg,st.rij[i],E-Math.floor(E)):rust(-side);
     if(k>=1&&!q.arr[i]){q.arr[i]=1;(q.ord=q.ord||[]).push(i);api.onaankomst&&setTimeout(()=>api.onaankomst(i),0)}if(i===act&&k<1)doel=[x,z,me]}}
   s.set(p,x,z,env);s.jm.color.setHex(JAS[i%6]);s.g.visible=true;nrs[i].visible=true;nrs[i].position.copy(s.J.head).multiplyScalar(env.k).add(s.g.position);nrs[i].position.y+=.36;const w=cam.position.distanceTo(W.localToWorld(nrs[i].position.clone()))*Math.tan(cam.fov*Math.PI/360)*.11;nrs[i].scale.set(w,w,1);nrs[i].position.y+=w*.4}
  for(;e<extra.length;e++)extra[e].g.visible=false;for(let i=n;i<nrs.length;i++)nrs[i].visible=false;
  trail.forEach(m=>m.geometry.setDrawRange(0,0));gh.g.visible=false;OV.visible=false;
  // de leraar kijkt naar wie er rijdt, anders naar de groep die wacht of al beneden staat
  let c,br;if(doel){c=v3(doel[0],.9*env.k,doel[1]);br=1.6}else{const allen=q.starts.length>=n&&q.arr.filter(Boolean).length>=n,mid=q.starts.length&&!allen&&q.arr.filter(Boolean).length===q.starts.length&&!q.kijkBoven?null:null;const[a,b]=allen||q.kijkBeneden?bot((n-1)/2):top((q.starts.length+n-1)/2);c=v3(a,.8*env.k,b);br=5.2}
  W.updateMatrixWorld();W.localToWorld(c);if(!qcam)qcam=c.clone();else qcam.lerp(c,dt?1-Math.exp(-dt*9):1);tgt.copy(qcam);
  cam.position.copy(W.localToWorld(v3(sx,1.65+env.A*.5,0)));const eD=cam.position.distanceTo(tgt),fov=clamp(114.6*Math.atan(br*Math.pow(env.k,.8)/eD)/Math.min(1,cam.aspect*1.1),5,50);if(cam.fov!==fov){cam.fov=fov;cam.updateProjectionMatrix()}
  cam.lookAt(tgt);dome.position.copy(cam.position);sun.target.position.copy(tgt);sun.position.copy(tgt).add(v3(9,12,7));W.updateMatrixWorld();R.render(S,cam);api.onframe&&api.onframe(me.J,poseAt(cfg,{},.3))}
 function draw(dt){if(st.q)return drawQ(dt);OV.visible=true;
  const t=st.t,fi=Math.max(0,st.focus),[ft,x,z]=st.rij?opPad(t-fi*GAT/cfg.len):[t,...path.at(t)],p=poseAt(cfg,st.rij?st.rij[fi]:st.F,ft);me.set(p,x,z,env);OV.scale.copy(me.g.scale);OV.position.copy(me.g.position);const J=me.J;
  trail.forEach(m=>cfg.single?m.geometry.setDrawRange((CY*(path.N+1)-1)*6+6,Math.max(0,Math.floor(t*path.N-1)*6)):m.geometry.setDrawRange(0,Math.max(0,Math.floor((CY*(path.N+1)+t*path.N)-1)*6)));
  gh.g.visible=st.compare;if(st.compare){const s=Math.cos(p.psi)*1.35,q=-Math.sin(p.psi)*1.35;gh.set(poseAt(icfg,{},t),x+s,z+q,env)}
  // spray
  if(dt>0&&!cfg.fix){const o=p.s>=0?1:0,f=me.ski[o].f,rel=Math.sin(f.yaw-p.psi),k=Math.abs(rel)*3+Math.abs(p.lean)*.8,n=Math.min(8,k*dt*150*(.4+Math.random())*(env.sink?2.2:OMG[st.omg].eis?.12:1));for(let i=0;i<n;i++){const j=si++%NP,al=(Math.random()-.5)*1.3,cs=Math.cos(f.yaw),sn=Math.sin(f.yaw),sd=-Math.sign(p.s||1);sp[j*3]=x+(f.x-x+sn*al+cs*sd*.05)*env.k;sp[j*3+1]=f.g*env.k+.03;sp[j*3+2]=z+(f.z-z+cs*al-sn*sd*.05)*env.k;const v=.6+Math.random()*1.5*Math.min(1.4,k);sv[j]=[cs*sd*v+sn*1.6,.5+Math.random()*1.1*Math.min(1.3,k),-sn*sd*v+cs*1.6,.65]}}
  for(let j=0;j<NP;j++){const q=sv[j];if(q[3]>0){q[3]-=dt;q[1]-=4*dt;sp[j*3]+=q[0]*dt;sp[j*3+1]+=q[1]*dt;sp[j*3+2]+=q[2]*dt;if(q[3]<=0||sp[j*3+1]<0){q[3]=0;sp[j*3+1]=-99}}}sg.attributes.position.needsUpdate=true;
  // overlays
  const out=p.s>=0?1:0;ax.forEach(m=>m.visible=st.axes);if(st.axes){span(ax[0],J.sh[0],J.sh[1],.5);span(ax[1],J.hip[0],J.hip[1],.5);span(ax[2],J.knee[0],J.knee[1],.35);span(ax[3],J.ank[0],J.ank[1],.35)}
  cb.visible=cl.visible=cr.visible=sm2.visible=st.com;if(st.com){cb.position.copy(J.com);const yy=J.gy+env.sink/env.k,g=v3(J.com.x,yy+.01,J.com.z);span(cl,J.com,g);cr.position.copy(g);sm2.position.set(J.mid.x+Math.sin(J.yb)*.04,yy+.012,J.mid.z+Math.cos(J.yb)*.04)}
  arr.forEach((a,i)=>{a.visible=st.load;const l=(i===out?p.out:1-p.out)*1.15;const f=me.ski[i].f;a.position.set(f.x,f.g+env.sink/env.k+.02,f.z);a.quaternion.setFromUnitVectors(UY,v3(Math.cos(J.yb)*Math.sin(p.lean),Math.cos(p.lean),-Math.sin(J.yb)*Math.sin(p.lean)).normalize());a.userData.a.scale.y=l;a.userData.a.position.y=l/2;a.userData.b.position.y=l+.05});
  pick.visible=!!st.pick;if(st.pick)pick.position.copy(zonePt(st.pick));
  // camera
  let fov=34;const c=v3(x,.82*env.k+J.gy*env.k*.5,z);if(st.compare){c.x+=Math.cos(p.psi)*.67;c.z-=Math.sin(p.psi)*.67}if(st.rij&&(st.stand||st.focus<0)){const a=opPad(t-(st.rij.length-1)*GAT/cfg.len)[2],b=path.at(t)[1];if(st.stand){c.x=0;c.z=clamp(-st.cyc*path.per-7,a,b)}else{c.x=0;c.z=(a+b)/2}}W.localToWorld(c);tgt.copy(c);
  const az=st.az+(st.follow&&!(st.rij&&st.focus<0)?p.psi:0),el=clamp(st.el,-.16,1.53),asp=cam.aspect,d=st.dist*(st.compare?1.2:1)*(asp<.8?.8/asp:1)*(api.fit||1)*.72*Math.pow(env.k,.8);
  const off=v3(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el)).applyAxisAngle(UX,SLOPE*.6).multiplyScalar(d);cam.position.copy(tgt).add(off);
  if(st.stand){cam.position.copy(W.localToWorld(v3(st.stand.x,1.65+env.A*.5,-st.cyc*path.per)));const e=cam.position.distanceTo(tgt);fov=clamp(114.6*Math.atan((st.rij?3:1.45)*Math.pow(env.k,.8)/e)/Math.min(1,cam.aspect*1.1),5,46)}if(cam.fov!==fov){cam.fov=fov;cam.updateProjectionMatrix()}
  const lp=W.worldToLocal(cam.position.clone());const mh=.28+env.h(lp.x,lp.z);if(lp.y<mh){lp.y=mh;cam.position.copy(W.localToWorld(lp))}cam.lookAt(tgt);dome.position.copy(cam.position);
  sun.target.position.copy(tgt);sun.position.copy(tgt).add(v3(9,12,7));
  W.updateMatrixWorld();rij(t);R.render(S,cam);api.onframe&&api.onframe(J,p)}
 const zonePt=k=>{const J=me.J,m=(a)=>a[0].clone().lerp(a[1],.5);return k==='hoofd'?J.head.clone():k==='romp'?m(J.sh):k==='bekken'?J.P.clone():k==='knie'?m(J.knee):k==='arm'?J.hand[0].clone():m(J.ank)};
 api.zoneAt=(cx,cy)=>{const r=R.domElement.getBoundingClientRect(),J=me.J,c=[['hoofd',J.head],['romp',J.sh[0]],['romp',J.sh[1]],['romp',J.C],['bekken',J.P],['bekken',J.hip[0]],['bekken',J.hip[1]],['knie',J.knee[0]],['knie',J.knee[1]],['arm',J.hand[0]],['arm',J.hand[1]],['arm',J.el[0]],['arm',J.el[1]],['ski',J.ank[0]],['ski',J.ank[1]]];for(const i of[0,1])for(const a of[.6,-.5]){const f=me.ski[i].f;c.push(['ski',v3(f.x+Math.sin(f.yaw)*a,0,f.z+Math.cos(f.yaw)*a)])}let b=null,bd=70;for(const[k,v]of c){const q=me.g.localToWorld(v.clone()).project(cam),d=Math.hypot((q.x+1)/2*r.width-cx,(1-q.y)/2*r.height-cy);if(d<bd){bd=d;b=k}}return b};
 // bediening
 const el=R.domElement,ptr=new Map();let mv=0,pd=0;el.style.touchAction='none';
 el.addEventListener('pointerdown',e=>{el.setPointerCapture(e.pointerId);ptr.set(e.pointerId,[e.clientX,e.clientY]);if(ptr.size===1)mv=0});
 el.addEventListener('pointermove',e=>{const o=ptr.get(e.pointerId);if(!o)return;const dx=e.clientX-o[0],dy=e.clientY-o[1];ptr.set(e.pointerId,[e.clientX,e.clientY]);mv+=Math.abs(dx)+Math.abs(dy);if(ptr.size===1){st.az-=dx*.0085;st.el=clamp(st.el+dy*.007,-.16,1.53)}else{const[a,b]=[...ptr.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pd)st.dist=clamp(st.dist*pd/d,2.2,30);pd=d;mv=99}dirty=1});
 const up=e=>{if(ptr.delete(e.pointerId)&&e.type==='pointerup'&&mv<7&&!ptr.size&&api.ontap){const r=el.getBoundingClientRect();api.ontap(api.zoneAt(e.clientX-r.left,e.clientY-r.top))}pd=0};el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);
 el.addEventListener('wheel',e=>{e.preventDefault();st.dist=clamp(st.dist*Math.exp(e.deltaY*.001),2.2,30);dirty=1},{passive:false});
 let dirty=1,last=0,hid=false;const ro0=()=>{const w=host.clientWidth,h=host.clientHeight;cam.setViewOffset(w,h,-(api.sx||0)/2,24,w,h);dirty=1};
 const ro=new ResizeObserver(()=>{const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;R.setPixelRatio(Math.min(2,devicePixelRatio||1));R.setSize(w,h);cam.aspect=w/h;cam.setViewOffset(w,h,-(api.sx||0)/2,24,w,h);api.fit=h/Math.max(120,h-125);api.size=ro0;cam.updateProjectionMatrix();cfg&&draw(0)});ro.observe(host);
 api.render=()=>{dirty=1};api.donker=v=>{DK=v;R.toneMappingExposure=v?.66:.92;dome.material.color.setHex(v?0x66788f:0xffffff);if(cfg)omgeving(path.per);dirty=1};api.donker(DK);api.draw=draw;api.q=true;api.hide=v=>hid=v;api.me=me;api.nrs=nrs;
 api.start=()=>{const f=n=>{requestAnimationFrame(f);const dt=Math.min(.05,(n-last)/1000);last=n;if(hid||!cfg||!host.clientWidth)return;if(st.play&&st.q){st.q.t+=dt*st.speed/cfg.dur;draw(dt);dirty=0}else if(st.play){const d=dt*st.speed;st.t+=d/cfg.dur;if(st.t>=1){st.t-=1;st.cyc++}draw(d);if(st.stand&&st.cyc+st.t>=st.end){st.play=false;const f=api.onpass;api.onpass=null;f&&f()}dirty=0}else if(dirty){draw(0);dirty=0}};requestAnimationFrame(f)};
 return api}
return{create,TECH,DRILL,WIE,OMG,Skier,poseAt,techOf}})();
