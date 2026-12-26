/* Álbum 3D do Gotas: livro que vira as páginas (GSAP + three.js).
   Só é baixado quando o visitante chega perto do álbum, em telas grandes (ver o fim do index.html). */
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js';
import gsap from 'https://cdn.jsdelivr.net/npm/gsap@3.12.5/+esm';
export async function album(stage){
const S=1024;
/* capa e contracapa desenhadas na hora; fotos recortadas em quadrado */
const pintaCapa=(t1,t2,t3)=>{const c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d');
  const gr=g.createLinearGradient(0,0,S,S);gr.addColorStop(0,'#23285f');gr.addColorStop(1,'#151a45');g.fillStyle=gr;g.fillRect(0,0,S,S);
  [['#6ccbd3',0],['#f39a2b',1],['#f78da7',2],['#3944ea',3],['#3fbf7f',4],['#fcb900',5]].forEach(([cor,i])=>{const a=-Math.PI/2+i*Math.PI/3;g.fillStyle=cor;g.beginPath();g.arc(S/2+Math.cos(a)*120,330+Math.sin(a)*120,62,0,7);g.fill()});
  g.fillStyle='#fff';g.beginPath();g.arc(S/2,330,52,0,7);g.fill();
  g.textAlign='center';g.fillStyle='#fff';g.font='300 92px Montserrat, Arial, sans-serif';g.fillText(t1,S/2,610);
  g.font='700 92px Montserrat, Arial, sans-serif';g.fillStyle='#f39a2b';g.fillText(t2,S/2,715);
  g.font='600 30px Montserrat, Arial, sans-serif';g.fillStyle='rgba(255,255,255,.75)';g.fillText(t3,S/2,830);return c};
const foto=u=>new Promise(r=>{const i=new Image();i.crossOrigin='anonymous';i.onload=()=>{const c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d'),m=Math.min(i.naturalWidth,i.naturalHeight);
  g.drawImage(i,(i.naturalWidth-m)/2,(i.naturalHeight-m)/2,m,m,0,0,S,S);r(c)};i.onerror=()=>r(null);i.src='img/webp/'+u+(u==='apadrinhe'?'-1400':'-960')+'.webp'});
const nomes=['joinha','capoeira-1','pintura','horta-1','yoga','artes','capoeira-2','esportes','horta-2','padrinho','madrinha','apadrinhe'];
const pags=[pintaCapa('Álbum do','Gotas','GOTAS DE FLOR COM AMOR · DESDE 1993'),...(await Promise.all(nomes.map(foto))).filter(Boolean),pintaCapa('Faça parte','desta história','APADRINHE · DOE · SEJA VOLUNTÁRIO')];
if(pags.length%2)pags.splice(pags.length-1,0,pags[1]);
gsap.set(stage,{position:'relative',overflow:'hidden'});
const SEG=26,MAXB=.6,GAP=.004,PH=1.4,TX=.3,TY=.5,PW=PH;
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(34,1,.1,100),renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.outputColorSpace=THREE.SRGBColorSpace;stage.appendChild(renderer.domElement);
gsap.set(renderer.domElement,{display:'block',width:'100%',height:'100%'});
scene.add(new THREE.AmbientLight(0xffffff,1.4));
const k=new THREE.DirectionalLight(0xffffff,2.4);k.position.set(2.5,3,4);scene.add(k);
const f=new THREE.DirectionalLight(0xffffff,.9);f.position.set(-3,1,2.5);scene.add(f);
const rm=new THREE.DirectionalLight(0xffffff,.6);rm.position.set(0,2,-3);scene.add(rm);
const root=new THREE.Group(),tilt=new THREE.Group(),shift=new THREE.Group();root.add(tilt);tilt.add(shift);scene.add(root);
const aniso=renderer.capabilities.getMaxAnisotropy();
const tex=c=>{if(!c)return null;const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=aniso;return t};
const geo=m=>{const g=new THREE.PlaneGeometry(PW,PH,SEG,1);g.translate(PW/2,0,0);if(m){const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setX(i,1-uv.getX(i))}return g};
const mat=(map,side,bu)=>{const m=new THREE.MeshStandardMaterial({map,side,color:map?0xffffff:0xf3efe6,roughness:.82,metalness:0});
m.onBeforeCompile=s=>{s.uniforms.uBend=bu;s.uniforms.uWidth={value:PW};
s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float uBend;uniform float uWidth;\nvec3 bendPoint(vec3 p){float t=clamp(p.x/uWidth,0.0,1.0);float a=uBend*t*t;float c=cos(a),s=sin(a);return vec3(p.x*c-p.z*s,p.y,p.x*s+p.z*c);}')
.replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\n{float t=clamp(position.x/uWidth,0.0,1.0);float a=uBend*t*t;float c=cos(a),s=sin(a);objectNormal=normalize(vec3(objectNormal.x*c-objectNormal.z*s,objectNormal.y,objectNormal.x*s+objectNormal.z*c));}')
.replace('#include <begin_vertex>','vec3 transformed=bendPoint(position);')};return m};
const sheets=[];
for(let i=0;i<pags.length;i+=2){const pivot=new THREE.Group(),bend={value:0};
const fr=new THREE.Mesh(geo(false),mat(tex(pags[i]),THREE.FrontSide,bend)),bk=new THREE.Mesh(geo(true),mat(tex(pags[i+1]),THREE.BackSide,bend));
fr.position.z=.0012;bk.position.z=-.0012;pivot.add(fr,bk);shift.add(pivot);sheets.push({pivot,bend,state:{p:0}})}
const total=sheets.length,view={fov:34,padding:1.14},frame={width:PW};
const fit=()=>{const vf=THREE.MathUtils.degToRad(view.fov),hf=2*Math.atan(Math.tan(vf/2)*camera.aspect);const bh=(PH*view.padding)/2/Math.tan(vf/2),bw=(frame.width*view.padding)/2/Math.tan(hf/2);camera.fov=view.fov;camera.position.set(0,.12,Math.max(bh,bw));camera.lookAt(0,0,0);camera.updateProjectionMatrix()};
const update=()=>{let fl=0;sheets.forEach((s,i)=>{const p=s.state.p;fl+=p;s.pivot.rotation.y=-Math.PI*p;s.pivot.position.z=gsap.utils.interpolate((total-i)*GAP,(i+1)*GAP,p);s.bend.value=MAXB*Math.sin(Math.PI*p)});shift.position.x=(PW/2)*((fl/total)*2-1)};
let visivel=false;renderer.setAnimationLoop(()=>{if(!visivel)return;update();fit();renderer.render(scene,camera)});
let cur=0;
const flipTo=t=>{t=Math.round(gsap.utils.clamp(0,total,t));if(t===cur)return;const fw=t>cur,range=fw?sheets.slice(cur,t):sheets.slice(t,cur).reverse();range.forEach((s,i)=>gsap.to(s.state,{p:fw?1:0,duration:.9,delay:i*.14,ease:'power2.inOut',overwrite:true}));cur=t;sync();gsap.to(frame,{width:cur===0||cur===total?PW:PW*2,duration:.9,ease:'power2.inOut',overwrite:true})};
const next=()=>flipTo(cur+1),prev=()=>flipTo(cur-1);
const arrow=d=>{const b=document.createElement('button');b.type='button';b.setAttribute('data-book',d);b.setAttribute('aria-label',d==='next'?'Próxima página':'Página anterior');b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" width="44%" height="44%" style="display:block"><path d="'+(d==='next'?'M9 5l7 7-7 7':'M15 5l-7 7 7 7')+'"/></svg>';stage.appendChild(b);
gsap.set(b,{position:'absolute',top:'50%',yPercent:-50,[d==='next'?'right':'left']:16,width:52,height:52,display:'flex',alignItems:'center',justifyContent:'center',padding:0,margin:0,borderRadius:'50%',border:'1px solid rgba(0,0,0,.07)',background:'rgba(255,255,255,.75)',backdropFilter:'blur(8px)',boxShadow:'0 6px 20px rgba(0,0,0,.2)',color:'#151a45',cursor:'pointer',zIndex:2,autoAlpha:0,scale:.9});
const st=gsap.quickTo(b,'scale',{duration:.35,ease:'power3.out'});b.addEventListener('pointerenter',()=>st(1.09));b.addEventListener('pointerleave',()=>st(1));b.addEventListener('pointerdown',()=>st(.93));b.addEventListener('pointerup',()=>st(1.09));
b.addEventListener('click',e=>{e.stopPropagation();d==='next'?next():prev()});return b};
const ar={prev:arrow('prev'),next:arrow('next')};let hint;
const sync=()=>{if(hint)hint.kill();gsap.set([ar.prev,ar.next],{x:0});[[ar.prev,cur>0],[ar.next,cur<total]].forEach(([el,on])=>gsap.to(el,{autoAlpha:on?1:0,scale:on?1:.9,pointerEvents:on?'auto':'none',duration:.35,ease:'power2.out',overwrite:'auto'}))};
stage.addEventListener('click',e=>{const r=stage.getBoundingClientRect();(e.clientX-r.left)/r.width>.5?next():prev()});
const tY=gsap.quickTo(tilt.rotation,'y',{duration:1,ease:'power3.out'}),tX=gsap.quickTo(tilt.rotation,'x',{duration:1,ease:'power3.out'});
addEventListener('pointermove',e=>{const vw=document.documentElement.clientWidth,vh=document.documentElement.clientHeight;tY((e.clientX/vw-.5)*TY);tX((e.clientY/vh-.5)*TX)});
const resize=()=>{const m=innerWidth<768;view.fov=m?40:34;view.padding=m?1.3:1.14;[ar.prev,ar.next].forEach(a=>gsap.set(a,{width:m?42:52,height:m?42:52}));const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;fit()};
new ResizeObserver(resize).observe(stage);resize();
let entrou=false;const enter=()=>{entrou=true;gsap.timeline({defaults:{duration:1.2,ease:'power3.out'}}).from(root.rotation,{y:-.9,x:.35}).from(root.scale,{x:.82,y:.82,z:.82},0).from(renderer.domElement,{autoAlpha:0,duration:.6},0).add(sync,.55).add(()=>{hint=gsap.to(ar.next,{x:9,duration:.55,ease:'power2.inOut',repeat:3,yoyo:true})},1)};
new IntersectionObserver(e=>{visivel=e[0].isIntersecting;if(visivel&&!entrou)enter()},{threshold:.2}).observe(stage);
}
