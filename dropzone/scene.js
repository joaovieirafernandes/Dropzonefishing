/* Dropzone underwater scene. window.DZ = {c: scroll depth in px, px: pointer -0.5..0.5, vis: visibility in metres, pause, still} is set by the page. */
(function(){
if(!window.THREE||!window.DZFish)return;
const T=THREE,D=window.DZ,cl=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),cvs=document.getElementById('sea');let R;
try{R=new T.WebGLRenderer({canvas:cvs,antialias:false,powerPreference:'high-performance'})}catch{return}
R.outputEncoding=T.LinearEncoding;R.autoClear=false;
const small=Math.min(innerWidth,innerHeight)<600;let ratio=Math.min(devicePixelRatio||1,small?1.5:1.25);
const scene=new T.Scene(),cam=new T.PerspectiveCamera(53,1,.08,80),sun=new T.Vector3(.28,.93,-.42).normalize();
const U={time:{value:0},sun:{value:sun},ext:{value:new T.Vector3(.4,.2,.2)},sunS:{value:new T.Vector3()},asp:{value:1}};
const C=`uniform float time;uniform vec3 sun,ext;
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*ns(p);p=p*2.03+17.;a*=.5;}return s;}
float caus(vec2 u){vec2 p=mod(u*6.28318,6.28318)-250.,i=p;float c=1.,t=time*.45+23.;for(int n=0;n<4;n++){float q=t*(1.-3.5/float(n+1));i=p+vec2(cos(q-i.x)+sin(q+i.y),sin(q-i.y)+cos(q+i.x));c+=1./length(vec2(p.x/(sin(i.x+q)/.005),p.y/(cos(i.y+q)/.005)));}c/=4.;c=1.17-pow(c,1.4);return pow(abs(c),8.);}
vec3 water(vec3 d,float y){float k=smoothstep(-.8,1.,d.y),q=exp(y*.09);vec3 a=mix(vec3(.0025,.019,.027),vec3(.062,.262,.305),pow(k,2.));float s=max(dot(d,sun),0.);a+=vec3(.42,.6,.62)*(pow(s,6.)*.34+pow(s,40.)*.4);return a*mix(.3,1.12,q);}
vec3 fogc(vec3 c,vec3 w){vec3 v=w-cameraPosition;float L=length(v);vec3 m=cameraPosition+v*.55;float tb=.72+.62*fb(m.xz*.16+vec2(m.y*.21+time*.02,time*.013));vec3 e=exp(-L*ext*tb);return c*e+water(v/L,cameraPosition.y)*(1.-e);}
vec3 lit(vec3 alb,vec3 n,vec3 w,float wrap){vec3 dn=exp(w.y*vec3(.15,.045,.032));float d=max((dot(n,sun)+wrap)/(1.+wrap),0.);vec2 cu=(w.xz-sun.xz/sun.y*w.y);
#ifdef DISP
vec3 c=vec3(caus(cu*.17),caus(cu*.17+.0035),caus(cu*.17+.007))*.85+caus(cu*.085+.3)*.4;
#else
float c=caus(cu*.17)*.85+caus(cu*.085+.3)*.4;
#endif
c*=exp(w.y*.035)*1.25;vec3 amb=mix(vec3(.05,.115,.14),vec3(.3,.47,.52),n.y*.5+.5);return alb*(amb+vec3(1.25,1.2,1.)*d*(.36+c*2.1))*dn;}

#define tone(x) (x)
vec3 grade(vec3 c){c=max(c,0.);c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);return pow(c,vec3(1./2.2));}
`;
const mat=(v,f,o={})=>new T.ShaderMaterial({uniforms:{...U,...(o.u||{})},vertexShader:v,fragmentShader:C+f,side:o.side??T.FrontSide,transparent:!!o.tr,depthWrite:o.dw??true,depthTest:o.dt??true,blending:o.bl??T.NormalBlending,extensions:{derivatives:true},defines:o.d||{}});
/* open water */
const dome=new T.Mesh(new T.SphereGeometry(60,32,24),mat('varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}','varying vec3 d;void main(){gl_FragColor=vec4(tone(water(normalize(d),cameraPosition.y)),1.);}',{side:T.BackSide,dw:false}));dome.renderOrder=-9;dome.frustumCulled=false;scene.add(dome);
/* surface seen from below, with Snell's window */
const surf=new T.Mesh(new T.PlaneGeometry(130,130),mat('varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',`varying vec3 w;
float hh(vec2 p){return fb(p*.55+time*vec2(.22,.1))*1.1+fb(p*1.7-time*vec2(.2,.32))*.36+ns(p*5.+time*.9)*.05;}
void main(){vec3 v=normalize(w-cameraPosition);float L=length(w-cameraPosition),e=.06+L*.012;vec2 p=w.xz;float a=hh(p);vec3 n=normalize(vec3((hh(p+vec2(e,0))-a)/e*.62,1.,(hh(p+vec2(0,e))-a)/e*.62));float c=dot(v,n),win=smoothstep(.6,.76,c);vec3 rf=reflect(v,-n);vec3 refl=water(normalize(vec3(rf.x,-abs(rf.y),rf.z)),cameraPosition.y)*1.25+vec3(.02,.075,.09);vec3 sky=mix(vec3(.4,.68,.76),vec3(1.1,1.25,1.28),smoothstep(.7,1.,c));float s=max(dot(normalize(v+n*.32),sun),0.);sky+=vec3(1.6,1.5,1.15)*pow(s,60.);vec3 o=mix(refl,sky,win);o+=vec3(.5,.6,.5)*pow(max(dot(rf,sun),0.),20.)*.2;gl_FragColor=vec4(tone(fogc(o,w)),1.);}`,{side:T.DoubleSide}));surf.rotation.x=Math.PI/2;scene.add(surf);
/* seabed */
const P=[];{let s=7;for(let i=0;i<512;i++){s=(s*16807)%2147483647;P.push(s/2147483647)}}
const rn=(()=>{let s=4242;return()=>{s=(s*16807)%2147483647;return s/2147483647}})();
const vn=(x,z)=>{const i=Math.floor(x),j=Math.floor(z),f=x-i,g=z-j,u=f*f*(3-2*f),v=g*g*(3-2*g),h=(a,b)=>P[(((a*73)^(b*151))&511)];return(h(i,j)*(1-u)+h(i+1,j)*u)*(1-v)+(h(i,j+1)*(1-u)+h(i+1,j+1)*u)*v},fbm=(x,z)=>vn(x,z)*.5+vn(x*2.1+9,z*2.1)*.25+vn(x*4.3,z*4.3+5)*.125+vn(x*8.7,z*8.7)*.0625;
const ground=(x,z)=>-13.4+fbm(x*.13,z*.13)*4.6+Math.max(0,-z-15)*.13+Math.max(0,z-1)*.1;
const tg=new T.PlaneGeometry(110,70,small?130:180,small?90:130);tg.rotateX(-Math.PI/2);tg.translate(9,0,-22);{const a=tg.attributes.position;for(let i=0;i<a.count;i++)a.setY(i,ground(a.getX(i),a.getZ(i)));tg.computeVertexNormals()}
const RV='varying vec3 w,n;varying float tp;void main(){\n#ifdef USE_INSTANCING\nmat4 m=modelMatrix*instanceMatrix;\n#else\nmat4 m=modelMatrix;\n#endif\nvec4 p=m*vec4(position,1.);w=p.xyz;n=normalize(mat3(m)*normal);gl_Position=projectionMatrix*viewMatrix*p;}';
const RF=`varying vec3 w,n;void main(){vec3 N=normalize(n),b=pow(abs(N),vec3(4.));b/=b.x+b.y+b.z;
#define TR(s) (fb(w.zy*s)*b.x+fb(w.xz*s)*b.y+fb(w.xy*s)*b.z)
float a=TR(.7),c=TR(2.6),f=TR(9.);float g=a*.4+c*.35+f*.25;vec3 gr=vec3(dFdx(g),dFdy(g),0.);N=normalize(N-normalize(dFdx(w))*gr.x*7.-normalize(dFdy(w))*gr.y*7.);
vec3 rock=mix(vec3(.075,.07,.06),vec3(.3,.27,.215),g*1.25);rock=mix(rock,vec3(.12,.15,.055),smoothstep(.42,.62,c)*max(N.y,.1)*.9);rock=mix(rock,vec3(.34,.13,.14),smoothstep(.55,.68,TR(1.3))*.6);rock=mix(rock,vec3(.44,.42,.33),smoothstep(.6,.72,f)*.4);
#ifdef SAND
float sm=smoothstep(.47,.38,a+ (1.-n.y)*1.2);float rp=sin((w.x*.8+w.z*1.9+fb(w.xz*.5)*7.)*4.);rock=mix(rock,vec3(.46,.41,.3)*(.8+.1*rp+f*.35),sm);
#endif
float ao=.55+.45*smoothstep(.2,.6,c);gl_FragColor=vec4(tone(fogc(lit(rock,N,w,.15)*ao*1.5,w)),1.);}`;
scene.add(new T.Mesh(tg,mat(RV,RF,{d:{SAND:1,DISP:1}})));
/* boulders and reef walls */
const rocks=[];const M=new T.Matrix4(),Q=new T.Quaternion(),V=new T.Vector3(),W=new T.Vector3();
const big=[[-7.2,-8.6,2.7,6.8,2.6],[-10.5,-13,3.6,9.4,3.3],[7.6,-11.5,2.6,8,2.7],[13.6,-9.2,2.5,5.6,2.5],[18.4,-14,4,9.6,3.2],[2.4,-20,4.2,7,3],[24.5,-8.4,2.8,6.4,2.6],[-4.6,-4.4,1.3,2.2,1.2],[9.6,-5.2,1.4,2,1.3],[16.2,-5.4,1.1,1.7,1.2]];
for(const b of big)rocks.push({x:b[0],z:b[1],y:ground(b[0],b[1]),s:[b[2],b[3],b[4]],r:rn()*6});
for(let i=0;i<120;i++){const x=-14+rn()*46,z=-3-rn()*26,s=.25+rn()*rn()*1.6;rocks.push({x,z,y:ground(x,z)-.1*s,s:[s*(1+rn()*.6),s*(.6+rn()*.5),s],r:rn()*6})}
for(let k=0;k<3;k++){const g=new T.IcosahedronGeometry(1,small?9:13),a=g.attributes.position;for(let i=0;i<a.count;i++){V.fromBufferAttribute(a,i);const u=V.x*1.7+k*31,q=V.z*1.7+k*17,d=.74+.5*fbm(u+V.y*1.3+20,q+V.y*.9+20)+.16*Math.abs(vn(u*3+40,q*3+V.y*4+40)-.5);V.multiplyScalar(d);a.setXYZ(i,V.x,V.y,V.z)}const m=(()=>{/* smooth normals across the split faces */const g2=g;g2.deleteAttribute('uv');g2.deleteAttribute('normal');const mp=new Map(),ix=[],ps=[];for(let i=0;i<a.count;i++){const key=[a.getX(i),a.getY(i),a.getZ(i)].map(v=>v.toFixed(4)).join();let j=mp.get(key);if(j===undefined){j=ps.length/3;ps.push(a.getX(i),a.getY(i),a.getZ(i));mp.set(key,j)}ix.push(j)}const o=new T.BufferGeometry();o.setAttribute('position',new T.Float32BufferAttribute(ps,3));o.setIndex(ix);o.computeVertexNormals();return o})();
 const L=rocks.filter((_,i)=>i%3===k),I=new T.InstancedMesh(m,mat(RV,RF,{d:{DISP:1}}),L.length);L.forEach((r,i)=>I.setMatrixAt(i,M.compose(V.set(r.x,r.y,r.z),Q.setFromEuler(new T.Euler(0,r.r,0)),W.set(...r.s))));I.frustumCulled=false;scene.add(I)}
/* kelp: stipe and split blades on one bending ribbon, instanced */
{const g=new T.InstancedBufferGeometry(),NS=11,pos=[],ix=[];for(let i=0;i<=NS;i++)for(let j=0;j<=4;j++){pos.push(j/4*2-1,i/NS,0);if(i<NS&&j<4){const k=i*5+j;ix.push(k,k+1,k+5,k+1,k+6,k+5)}}g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(ix);
const A=[],B=[];const plant=(x,y,z,s)=>{const n=2+Math.floor(rn()*3);for(let i=0;i<n;i++){A.push(x+(rn()-.5)*.3*s,y-.12,z+(rn()-.5)*.3*s,s*(.75+rn()*.6));B.push(rn()*6.28,.085+rn()*.075,rn()*6.28,rn())}};
 for(const r of rocks)for(let i=0,n=r.s[1]>1.5?(small?30:46):4;i<n;i++){const a=rn()*6.28,q=Math.sqrt(rn())*.62;plant(r.x+Math.cos(a)*q*r.s[0],r.y+r.s[1]*.93*Math.sqrt(1-q*q),r.z+Math.sin(a)*q*r.s[2],r.s[1]>1.5?1.5+rn()*.9:.7+rn()*.5)}
 for(let i=0;i<(small?420:760);i++){const x=-15+rn()*48,z=-2.5-rn()*24;if(fbm(x*.13+3,z*.13)<.36)continue;plant(x,ground(x,z),z,1+rn()*1.1)}
 g.setAttribute('a',new T.InstancedBufferAttribute(new Float32Array(A),4));g.setAttribute('b',new T.InstancedBufferAttribute(new Float32Array(B),4));g.instanceCount=A.length/4;
 const k=new T.Mesh(g,mat(`attribute vec4 a,b;uniform float time;varying vec3 w,n;varying vec2 u;varying float r;void main(){float t=position.y,L=a.w;u=vec2(position.x,t);r=b.w;float sw=sin(time*.62+a.x*.35+a.z*.22),s2=sin(time*1.5+b.z);vec2 dir=vec2(cos(b.x),sin(b.x));vec2 bend=dir*(.42+.3*b.w)*t*t+vec2(sw*.42+s2*.07,cos(time*.5+a.x*.3)*.16)*t*t;float y=t-dot(bend,bend)*.42;float wd=t<.34?.055:mix(.055,1.,smoothstep(.34,.6,t))*(1.-.75*pow(max((t-.6)/.4,0.),2.));vec2 sd=vec2(-dir.y,dir.x);vec3 p=vec3(bend.x,y,bend.y)*L;p.xz+=sd*position.x*wd*b.y*L;p+=vec3(dir.x,.3,dir.y)*sin(position.x*5.+t*9.+time*1.2+b.z)*.022*L*smoothstep(.35,.6,t);p+=a.xyz;w=p;n=normalize(vec3(dir.x,.55-t*.3,dir.y));gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
 `varying vec3 w,n;varying vec2 u;varying float r;void main(){float t=u.y;if(t>.56){float f=abs(fract(u.x*2.1+.5+sin(t*6.+r*9.)*.16)-.5);if(f>.5-.2*smoothstep(.52,.8,t))discard;}vec3 v=normalize(w-cameraPosition),N=normalize(n);if(dot(N,v)>0.)N=-N;vec3 al=mix(vec3(.13,.085,.035),vec3(.33,.225,.08),r*.7+.3*t);al*=.75+.45*ns(vec2(u.x*3.,t*22.+r*50.));vec3 c=lit(al,N,w,.5)*1.35;float back=pow(max(dot(v,sun),0.),2.)*smoothstep(.35,.6,t);c+=vec3(.62,.44,.13)*back*.65*exp(w.y*.05);float sp=pow(max(dot(reflect(v,N),sun),0.),18.);c+=vec3(.4,.5,.42)*sp*.35;gl_FragColor=vec4(tone(fogc(c,w)),1.);}`,{side:T.DoubleSide}));k.frustumCulled=false;scene.add(k)}
/* fish */
const FV=`uniform float time,kind,shut;attribute vec3 ph;varying vec3 w,n,tg,ob;varying vec2 u;varying float bl;void main(){u=uv;vec3 p=position,nn=normal;ob=position;bool fin=kind>.5&&kind<1.5;
float a=position.x*4.4-ph.x-shut*ph.z*7.,k=(.006+.088*p.x*p.x)*ph.z,tip=fin?uv.y:0.;
if(fin){float fl=sin(time*7.+ph.x*1.7+position.x*14.+shut*5.);p.z+=(fl*.011+shut*.012*ph.z)*tip*tip;p.y+=shut*.006*tip;}
else if(kind<.5){float g=smoothstep(.165,.222,p.x)*(1.-smoothstep(.226,.247,p.x));p.z+=sign(p.z)*g*.0075*(.5+.5*sin(time*3.4+ph.x*.2))*smoothstep(.0,.03,abs(p.z));}
p.z+=sin(a)*k+ph.y*p.x*p.x;nn.x-=(cos(a)*k*4.4+2.*ph.y*p.x)*nn.z;bl=clamp(k*9.,0.,1.);p.x-=.42;mat4 m=modelMatrix*instanceMatrix;vec4 q=m*vec4(p,1.);w=q.xyz;n=normalize(mat3(m)*nn);tg=normalize(mat3(m)*vec3(1.,0.,0.));gl_Position=projectionMatrix*viewMatrix*q;}`;
/* skin: scales from the bump map, thin-film iridescence, a wet mucus coat, moving light */
const FF=`uniform sampler2D map,bump;uniform float met,kind,al0,hasB;varying vec3 w,n,tg,ob;varying vec2 u;varying float bl;
vec3 film(float x){return .5+.5*cos(6.28318*(x*vec3(1.,1.18,1.42)+vec3(.02,.36,.62)));}
void main(){vec4 t=texture2D(map,u);bool fin=kind>.5&&kind<1.5;if(t.a<.06)discard;vec3 al=pow(t.rgb,vec3(2.2)),v=normalize(w-cameraPosition),N=normalize(n);if(fin&&dot(N,v)>0.)N=-N;vec3 Ng=N;float bv=.5;
if(hasB>.5){vec2 e=vec2(1./1024.,1./512.);bv=texture2D(bump,u).r;float bx=texture2D(bump,u+vec2(e.x,0.)).r-bv,by=texture2D(bump,u+vec2(0.,e.y)).r-bv;vec3 up=normalize(cross(N,tg));N=normalize(N-tg*bx*2.6+up*by*2.6*sign(ob.z+.0001));}
float nv=max(dot(-v,N),0.),nvg=max(dot(-v,Ng),0.),fr=pow(1.-nvg,4.);vec3 c=lit(al,N,w,.4)*1.7;vec3 rf=reflect(v,N),rg=reflect(v,Ng);
float deep=exp(w.y*.055);vec2 cu=w.xz-sun.xz/sun.y*w.y;float ca=caus(cu*.17+N.xz*.05);
if(!fin){vec3 ir=film(nv*1.7+u.x*1.6+u.y*2.3+bv*.5+.3*ns(u*vec2(26.,12.)));ir=mix(vec3(dot(ir,vec3(.33))),ir,1.35);float flank=smoothstep(.12,.5,1.-u.y)*smoothstep(1.02,.7,1.-u.y);c+=ir*(met*.5+.03)*(.5+.8*pow(1.-nv,1.5))*(.25+al)*flank*deep*vec3(1.35,.95,1.1)*1.5;
float side=1.-abs(N.y);c+=(water(normalize(vec3(rf.x,abs(rf.y)+.35,rf.z)),cameraPosition.y)*vec3(1.5,.92,.88)+vec3(.05,.065,.07))*(al*.9+.03)*(met+.06)*(2.+1.2*side);c+=al*vec3(.5,.58,.58)*side*.3*deep;float sc=smoothstep(.3,.66,bv);c*=mix(1.,.55+.8*sc,hasB*.85);c+=water(rg,cameraPosition.y)*(.05+fr*.75);
float gl=pow(max(dot(rf,normalize(vec3(-.2,.75,.65))),0.),22.);c+=vec3(.9,1.,1.)*gl*(met*.75+.06)*(.4+ca*1.6)*deep;float s1=pow(max(dot(rf,sun),0.),18.),s2=pow(max(dot(rg,sun),0.),kind>1.5?240.:95.);vec3 L2=normalize(vec3(-.35,.8,.55));float s3=pow(max(dot(rg,L2),0.),60.);
c+=vec3(.95,1.,1.)*(s1*(met*.8+.1)*(.45+ca*1.4)+s2*1.9+s3*.45)*deep;}
else{c*=1.35;c+=al*vec3(.75,.95,.95)*pow(max(dot(v,sun),0.),1.5)*1.1*deep;c+=vec3(.8,.95,1.)*pow(max(dot(rf,sun),0.),30.)*.35*deep;}
float A=t.a;if(fin){A*=mix(1.,al0,smoothstep(.05,.75,u.y)*(.45+.55*bl));}
gl_FragColor=vec4(fogc(c,w),A);}`;
const sch=[],blank=new T.DataTexture(new Uint8Array([128,128,128,255]),1,1);blank.needsUpdate=true;
const school=(k,n,opt)=>{const parts=DZFish.build(k,opt.tex||512,opt.q||.42),ph=new T.InstancedBufferAttribute(new Float32Array(n*3),3),ms=[];ph.setUsage(T.DynamicDrawUsage);
 for(const p of parts){p.geo.setAttribute('ph',ph);p.map.encoding=T.LinearEncoding;const fin=p.kind==='fin';
  /* fins are drawn at three instants of one exposure, so they smear where they move fastest */
  for(const[sh,a]of fin?[[-.075,.42],[.075,.48],[0,.62]]:[[0,1]]){const m=new T.InstancedMesh(p.geo,mat(FV,FF,{u:{map:{value:p.map},bump:{value:p.bump||blank},hasB:{value:p.bump?1:0},met:{value:p.met||0},al0:{value:a},shut:{value:sh},kind:{value:fin?1:p.kind==='eye'?2:0}},side:fin?T.DoubleSide:T.FrontSide,tr:fin,dw:!fin}),n);m.frustumCulled=false;if(ms.length)m.instanceMatrix=ms[0].instanceMatrix;else m.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(m);ms.push(m)}}
 const L=DZFish.S[k].len*(opt.big||1),c=opt.path(t),it=[...Array(n)].map(()=>({p:[c[0]+(rn()-.5)*opt.sp[0],c[1]+(rn()-.5)*opt.sp[1],c[2]+(rn()-.5)*opt.sp[2]],v:[-.4,0,(rn()-.5)*.1],s:L*(.8+rn()*.4),h:rn()*6.28,y:null,r:0,a:.6,g:rn()*9,b:.85+rn()*.3}));
 const S={ms,it,ph,L,...opt};sch.push(S);for(let i=0;i<160;i++)swim(S,.06,t-9.6+i*.06)};
/* schooling: keep apart, match neighbours, stay together, follow a wandering lead, avoid camera and reef */
function swim(S,dt,t){const c=S.path(t),c2=S.path(t+1.2),L=S.L,cv=c2.map((x,i)=>(x-c[i])/1.2),sp0=(S.cruise||1.05)*L;
 for(const f of S.it){let sx=0,sy=0,sz=0,ax=0,ay=0,az=0,m=0,mx=0,my=0,mz=0;for(const g of S.it){if(g===f)continue;const dx=f.p[0]-g.p[0],dy=(f.p[1]-g.p[1])*1.5,dz=f.p[2]-g.p[2],d=Math.hypot(dx,dy,dz)+1e-4;if(d<L*1.25){const q=(L*1.25-d)/L/d;sx+=dx*q;sy+=dy*q;sz+=dz*q}if(d<L*5){m++;ax+=g.v[0];ay+=g.v[1];az+=g.v[2];mx+=g.p[0];my+=g.p[1];mz+=g.p[2]}}
  const F=[sx*1.9,sy*1.1,sz*1.9];if(m){F[0]+=(ax/m-f.v[0])*1.5+(mx/m-f.p[0])*.16;F[1]+=(ay/m-f.v[1])*1.5+(my/m-f.p[1])*.12;F[2]+=(az/m-f.v[2])*1.5+(mz/m-f.p[2])*.16}
  F[0]+=(c[0]-f.p[0])*.13*(S.gain||1)+(cv[0]-f.v[0])*.45;F[1]+=(c[1]-f.p[1])*.2;F[2]+=(c[2]-f.p[2])*.2+(cv[2]-f.v[2])*.3;
  F[0]+=.1*Math.sin(t*.7+f.g*3);F[1]+=.045*Math.sin(t*.53+f.g*5);F[2]+=.1*Math.sin(t*.61+f.g*7);
  const kx=f.p[0]-cam.position.x,ky=f.p[1]-cam.position.y,kz=f.p[2]-cam.position.z,kd=Math.hypot(kx,ky,kz);if(kd<1.1){const q=(1.1-kd)*3/kd;F[0]+=kx*q;F[1]+=ky*q;F[2]+=kz*q}
  for(const o of big){const dx=f.p[0]-o[0],dz=f.p[2]-o[1],R=Math.max(o[2],o[4])*.95+.3,d=Math.hypot(dx,dz);if(d<R&&f.p[1]<ground(o[0],o[1])+o[3]*1.02){const q=(R-d)*3/(d+.01);F[0]+=dx*q;F[2]+=dz*q}}
  if(f.p[1]>-.75)F[1]-=(f.p[1]+.75)*3;const fl=ground(f.p[0],f.p[2])+.7;if(f.p[1]<fl)F[1]+=(fl-f.p[1])*3;
  for(let i=0;i<3;i++)f.v[i]+=F[i]*dt;const burst=1+.28*Math.sin(t*.9*f.b+f.g*2),want=sp0*f.b*burst,sp=Math.hypot(...f.v)||.01,q=1+(want/sp-1)*Math.min(1,dt*1.6);for(let i=0;i<3;i++)f.v[i]*=q;f.v[1]*=1-dt*.9;f.v[2]*=1-dt*.85;
  for(let i=0;i<3;i++)f.p[i]+=f.v[i]*dt;const yw=Math.atan2(f.v[2],-f.v[0]);if(f.y===null)f.y=yw;let dy=((yw-f.y+9.42478)%6.28318)-3.14159;const tn=dy*Math.min(1,dt*4.5);f.y+=tn;f.r+=(cl(tn/dt,-2.2,2.2)-f.r)*Math.min(1,dt*3);
  const eff=cl(.5+(burst-1)*1.5+Math.abs(f.r)*.35,.3,1.3);f.a+=(eff-f.a)*Math.min(1,dt*3);f.h=(f.h+dt*(3.6+f.a*5.2)*(.5/Math.max(.3,L))**.4)%6283.185}}
const E=new T.Euler();function move(t,dt){for(const S of sch){if(dt>0){const k=Math.ceil(dt/.05);for(let i=0;i<k;i++)swim(S,dt/k,t)}S.it.forEach((f,i)=>{V.set(...f.p);E.set(cl(f.r*.16,-.4,.4),f.y,cl(Math.atan2(-f.v[1],Math.hypot(f.v[0],f.v[2])),-.45,.45),'YZX');M.compose(V,Q.setFromEuler(E),W.setScalar(f.s));S.ms[0].setMatrixAt(i,M);S.ph.setXYZ(i,f.h,cl(f.r*.11,-.2,.2),f.a)});S.ms[0].instanceMatrix.needsUpdate=true;S.ph.needsUpdate=true}}
const loop=(t,sp,a,b)=>b-((t*sp+1e4*(b-a))%(b-a));
let t=27;const pt=innerWidth<innerHeight;const jobs=[()=>school('bass',small?9:13,{tex:small?1024:1536,q:.75,big:pt?.85:1.1,gain:3,sp:[pt?1.4:2.2,.9,1],path:t=>[(pt?.1:.9)+Math.cos(t*.13+.5)*(pt?.6:1.3),(pt?-2.55:-2.05)+Math.sin(t*.11)*.18,(pt?-2.5:-1.8)+Math.sin(t*.13+.5)*.3]}),
()=>school('mullet',small?16:30,{sp:[5,1.3,3],path:t=>[loop(t,.42,-16,16),-1.9+Math.sin(t*.09)*.3,-8.5]}),
()=>school('sargo',small?8:14,{tex:1024,big:1.1,sp:[2.6,1.2,1.4],path:t=>[3.6+Math.cos(t*-.12)*1.9,-4+Math.sin(t*.13)*.35,-2.2+Math.sin(t*-.12)*.35]}),
()=>school('pollack',small?6:10,{sp:[4,1.6,2],path:t=>[9+Math.cos(t*.07)*3,-7,-6.2+Math.sin(t*.07)*2]}),
()=>school('wrasse',5,{big:1.1,sp:[5,.8,1.6],path:t=>[12.2+Math.cos(t*.06+2)*2.4,-9.3+Math.sin(t*.1)*.2,-3.4+Math.sin(t*.06+2)*1]})];
/* suspended particles */
const NP=small?1300:2600,pp=new Float32Array(NP*3).map(()=>rn());const pg=new T.BufferGeometry();pg.setAttribute('position',new T.BufferAttribute(pp,3));
const snow=new T.Points(pg,mat(`uniform float time,ph2;varying float o,bk,sd;void main(){vec3 b=vec3(7.,5.5,6.5),p=position*b;float s=fract(position.x*91.7+position.y*13.);p+=vec3(time*.045+sin(time*.33+s*40.)*.09,-time*(.012+.03*s),sin(time*.21+position.x*40.)*.16);p=mod(p-cameraPosition+b*.5,b)-b*.5;vec3 wp=p+cameraPosition;vec4 v=viewMatrix*vec4(wp,1.);float z=-v.z;bk=smoothstep(.95,.18,z);sd=s;float sz=.0045+.018*pow(fract(position.y*57.3),7.);
vec2 cu=wp.xz-sun.xz/sun.y*wp.y;float li=.45+.85*pow(1.-abs(sin(cu.x*1.3+time*.2)*sin(cu.y*1.1-time*.17)),2.);o=smoothstep(5.5,1.4,z)*smoothstep(.1,.26,z)*(.35+.65*s)*li*exp(wp.y*.045)*mix(1.,.2,bk);if(wp.y>-.05)o=0.;gl_PointSize=clamp((sz+bk*.03)*ph2/z,1.4,ph2*.045);gl_Position=projectionMatrix*v;}`.replace('uniform float time,ph2;','uniform float time,ph2;uniform vec3 sun;'),`varying float o,bk,sd;void main(){vec2 q=gl_PointCoord-.5;float a=sd*6.28;q=mat2(cos(a),-sin(a),sin(a),cos(a))*q;q.x*=1.+.9*fract(sd*7.);float d=length(q)*(1.+.35*(ns(q*7.+sd*30.)-.5)*(1.-bk));float f=mix(smoothstep(.5,.08,d),smoothstep(.5,.42,d)*(.7+.5*smoothstep(.2,.45,d)),bk);if(f<.01)discard;gl_FragColor=vec4(mix(vec3(.62,.78,.8),vec3(.85,.83,.72),fract(sd*3.)),f*o*.55);}`,{tr:true,dw:false,u:{ph2:{value:800}}}));snow.frustumCulled=false;snow.renderOrder=5;scene.add(snow);
/* camera back: volumetric shafts marched through the depth buffer, halation, then a 24 mm lens and sensor */
const G2=R.capabilities.isWebGL2,HF=G2&&(R.extensions.has('EXT_color_buffer_float')||R.extensions.has('EXT_color_buffer_half_float'))?T.HalfFloatType:T.UnsignedByteType,opt={type:HF,minFilter:T.LinearFilter,magFilter:T.LinearFilter};
const rtA=new T.WebGLRenderTarget(4,4,{...opt,samples:G2?(small?2:4):0,depthTexture:new T.DepthTexture(4,4,T.UnsignedIntType)}),rtV=new T.WebGLRenderTarget(4,4,{...opt,depthBuffer:false}),rtW=new T.WebGLRenderTarget(4,4,{...opt,depthBuffer:false}),rtB=new T.WebGLRenderTarget(4,4,{...opt,depthBuffer:false}),rtC=new T.WebGLRenderTarget(4,4,{...opt,depthBuffer:false});
const quad=new T.Mesh(new T.PlaneGeometry(2,2)),qs=new T.Scene(),qc=new T.OrthographicCamera(-1,1,1,-1,0,1);quad.frustumCulled=false;qs.add(quad);
const PV='varying vec2 u;void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',P2={dw:false,dt:false},tv=x=>({value:x});
const mV=mat(PV,`varying vec2 u;uniform sampler2D dep;uniform mat4 inv;uniform vec3 cp;
float shaft(vec3 p){vec2 q=p.xz-sun.xz/sun.y*p.y;float a=ns(q*.62+time*vec2(.07,.05)),b=ns(q*1.55-time*vec2(.11,.06)),c=ns(q*3.6+time*.15);float r=pow(1.-abs(a*2.-1.),3.)*(.35+b)+pow(1.-abs(b*2.-1.),6.)*.45*c;return r;}
void main(){float z=texture2D(dep,u).r;vec4 h=inv*vec4(u*2.-1.,z*2.-1.,1.);vec3 e=h.xyz/h.w-cp;float L=length(e);vec3 d=e/L;L=min(L,15.);if(d.y>0.)L=min(L,-cp.y/d.y);float n=16.,st=L/n,t=st*fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584)))),s=0.,hz=0.;for(int i=0;i<16;i++){vec3 p=cp+d*t;float at=exp(-ext.y*t*.8)*exp(p.y*.1);s+=shaft(p)*at*st*smoothstep(0.,.8,t);hz+=(fb(p.xz*.35+vec2(p.y*.5-time*.03,time*.02))-.35)*at*st;t+=st;}
float g=max(dot(d,sun),0.),ph=.16+.62*pow(g,2.5)+.7*pow(g,14.);gl_FragColor=vec4(max(vec3(.46,.76,.79)*s*ph*ext.y*2.35+vec3(.06,.17,.18)*hz*ext.y*.55,0.),1.);}`,{...P2,u:{dep:tv(rtA.depthTexture),inv:tv(new T.Matrix4()),cp:tv(cam.position)}});
const mB=mat(PV,'varying vec2 u;uniform sampler2D a,b;uniform vec2 px2;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(float(i-(i/2)*2)-.5,float(i/2)-.5)*px2*2.;c+=texture2D(a,u+o).rgb;}c=c*.25+texture2D(b,u).rgb;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(min(c*smoothstep(.55,1.3,l),vec3(4.)),1.);}',{...P2,u:{a:tv(rtA.texture),b:tv(rtV.texture),px2:tv(new T.Vector2())}});
const mG=mat(PV,'varying vec2 u;uniform sampler2D a;uniform vec2 dir;void main(){vec3 c=texture2D(a,u).rgb*.2;float w=.1673;for(int i=1;i<6;i++){c+=(texture2D(a,u+dir*float(i)*1.5).rgb+texture2D(a,u-dir*float(i)*1.5).rgb)*w;w*=.62;}gl_FragColor=vec4(c,1.);}',{...P2,u:{a:tv(null),dir:tv(new T.Vector2())}});
const mL=mat(PV,`varying vec2 u;uniform sampler2D a,b,v;uniform float asp,ex;uniform vec2 px2;
vec2 lens(vec2 p,float k){vec2 q=(p-.5)*vec2(asp,1.);float m=.25*(asp*asp+1.),r=dot(q,q)/m;q*=(1.+k*r)/(1.+k);return q/vec2(asp,1.)+.5;}
vec3 smp(vec2 p){return texture2D(a,p).rgb+texture2D(v,p).rgb;}
void main(){vec2 q=u-.5;float r=dot(q*vec2(asp,1.),q*vec2(asp,1.))/(.25*(asp*asp+1.));vec3 c;vec2 g=lens(u,.115);
c.g=smp(g).g;c.r=smp(lens(u,.1125)).r;c.b=smp(lens(u,.1178)).b;
vec2 o=px2*(.4+2.2*r*r);vec3 sf=(smp(g+o)+smp(g-o)+smp(g+vec2(o.x,-o.y))+smp(g+vec2(-o.x,o.y)))*.25;c=mix(c+(c-sf)*.35,sf,smoothstep(.45,1.05,r)*.8);c=max(c,0.);
c+=texture2D(b,g).rgb*vec3(.3,.34,.36);c*=ex*(1.-.42*pow(r,1.35));
c=grade(c*.95);c=mix(c,c*c*(3.-2.*c),.6);float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,.88);c*=vec3(.94,1.01,1.);c=c*.97+vec3(.01,.018,.021);
float gr=h2(gl_FragCoord.xy+fract(time*7.13)*311.)+h2(gl_FragCoord.xy*1.37+fract(time*3.7)*173.)-1.;c+=gr*(.03*(1.-l)+.008);gl_FragColor=vec4(c,1.);}`,{...P2,u:{a:tv(rtA.texture),b:tv(rtB.texture),v:tv(rtV.texture),asp:U.asp,ex:tv(1),px2:tv(new T.Vector2())}});
const pass=(m,t)=>{quad.material=m;R.setRenderTarget(t);R.render(qs,qc)};
const size=()=>{const w=innerWidth,h=innerHeight;R.setPixelRatio(ratio);R.setSize(w,h,false);const W=R.domElement.width,H=R.domElement.height;rtA.setSize(W,H);rtV.setSize(Math.ceil(W/2.5),Math.ceil(H/2.5));rtW.setSize(Math.ceil(W/2.5),Math.ceil(H/2.5));rtB.setSize(W>>2,H>>2);rtC.setSize(W>>2,H>>2);mB.uniforms.px2.value.set(2/W,2/H);mL.uniforms.px2.value.set(1/W,1/H);cam.aspect=w/h;cam.fov=w<h?73.7:Math.max(53.1,2*Math.atan(Math.tan(36.85*Math.PI/180)/Math.max(1,w/h))*180/Math.PI*1.04);cam.updateProjectionMatrix();U.asp.value=w/h;snow.material.uniforms.ph2.value=H/(2*Math.tan(cam.fov*Math.PI/360))};
let c=D.c,px=0,vis=D.vis,last=0,slow=0,n=0,mt=null;
function draw(){c+=(D.c-c)*(D.still?1:.09);px+=((D.px||0)-px)*(D.still?1:.05);vis+=(cl(D.vis+2.5,6.5,22)-vis)*(D.still?1:.03);
 const k=cl(c/4300),y=-1.7-8.6*Math.pow(k,.9);cam.position.set(k*14.5+px*1.1+Math.sin(t*.31)*.12+Math.sin(t*1.13)*.012,y+Math.sin(t*.62)*.1+Math.sin(t*1.7)*.01,Math.sin(t*.23)*.09+.3);cam.rotation.set(.12-.19*k+Math.sin(t*.4)*.013+Math.sin(t*1.9)*.0025,-px*.16+Math.sin(t*.21)*.018+Math.sin(t*1.47+2.)*.003,Math.sin(t*.31+1)*.022+Math.sin(t*1.1)*.003,'YXZ');
 U.time.value=t;const e=1.8/vis;U.ext.value.set(e*1.9,e*1.04,e);move(t,mt===null?0:Math.min(.1,Math.max(0,t-mt)));mt=t;cam.updateMatrixWorld();mV.uniforms.inv.value.copy(cam.projectionMatrix).multiply(cam.matrixWorldInverse).invert();mL.uniforms.ex.value=(.74+.36*k)*(D.exp||1);
 R.setRenderTarget(rtA);R.clear();R.render(scene,cam);pass(mV,rtV);mG.uniforms.a.value=rtV.texture;mG.uniforms.dir.value.set(.4/rtV.width,0);pass(mG,rtW);mG.uniforms.a.value=rtW.texture;mG.uniforms.dir.value.set(0,.4/rtV.height);pass(mG,rtV);pass(mB,rtB);mG.uniforms.a.value=rtB.texture;mG.uniforms.dir.value.set(1/rtB.width,0);pass(mG,rtC);mG.uniforms.a.value=rtC.texture;mG.uniforms.dir.value.set(0,1/rtB.height);pass(mG,rtB);pass(mL,null)}
function tick(now){requestAnimationFrame(tick);if(document.hidden||D.pause){last=now;return}const dt=now-last;last=now;if(D.still){if(Math.abs(D.c-c)<.5&&D.vis===D._v&&n>9)return;D._v=D.vis}else t+=Math.min(.05,dt/1000);n++;draw();
 if(n>40&&dt<400){slow=slow*.95+dt*.05;if(n%60===0&&slow>27&&ratio>.55){ratio=Math.max(.55,ratio*.8);size()}}}
addEventListener('resize',size);size();cvs.addEventListener('webglcontextlost',e=>{e.preventDefault();cvs.style.opacity=0});
D.test=(o={})=>{Object.assign(D,o);if(o.t)t=o.t;c=D.c;px=D.px||0;draw();while(jobs.length)jobs.shift()();for(const S of sch)for(let i=0;i<120;i++)swim(S,.06,t-7.2+i*.06);mt=t;c=D.c;px=D.px||0;vis=cl(D.vis+2.5,6.5,22);draw()};
D.frame=draw;draw();cvs.style.opacity=1;D.on=true;
if(!D.manual){const next=()=>{const j=jobs.shift();if(j){j();if(D.still)n=0;setTimeout(next,120)}};setTimeout(next,60);requestAnimationFrame(tick)}
})();
