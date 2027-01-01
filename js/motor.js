/*! © 2027 Ali Efe Uçak. Tüm hakları saklıdır. Kopyalanması ve yeniden yayınlanması izne bağlıdır. https://aliefeucak.com.tr */
/*
  3B çizim motoru: WebGL2, kütüphane yok.

  Her karede sırayla çizilir:
    1. gök     dünya, atmosfer, güneş ve samanyolu (tek tam ekran geçiş)
    2. yıldız  sonsuzdaki noktalar
    3. gölge   güneşin gözünden derinlik haritası
    4. katı    istasyonlar ve araç, güneş ışığıyla
    5. kenar   ince çizgiler; hologram parçalarında kesikli mavi
    6. ışık    parlayan noktalar (kaynak, far, veri paketi)
    7. toz     yalnızca uçarken görünen hız çizgileri

  Dünyanın yüzeyi hazır resim değildir, açılışta ekran kartında bir kez üretilir.
*/
const Motor = (() => {
  const { carp, tasi, fark, birimle, cizgiler, renk } = Geo;
  const BAS = '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2DShadow;\n';
  const TON = 'vec3 ton(vec3 c){c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(1./2.2));}\n';

  const V_TAM = BAS + 'in vec2 k;void main(){gl_Position=vec4(k,1.,1.);}';

  // Dünya dokusu: R yükseklik, G bulut, B şehir ışığı, A nem. tur 1: samanyolu
  const F_PISIR = BAS + `uniform vec3 eks,eky,ekz;uniform float boy;uniform int tur;out vec4 o;
float h(vec3 p){p=fract(p*.3183099+vec3(.1,.17,.13));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float g(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*f*(f*(f*6.-15.)+10.);
return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
const mat3 m=mat3(0.,.8,.6,-.8,.36,-.48,-.6,-.48,.64);
float f(vec3 p,int n){float s=0.,a=.5,t=0.;for(int i=0;i<n;i++){s+=a*g(p);t+=a;p=m*p*2.03;a*=.5;}return s/t;}
void main(){vec2 q=gl_FragCoord.xy/boy*2.-1.;vec3 d=normalize(ekz+eks*q.x+eky*q.y);
if(tur==1){float b=dot(d,normalize(vec3(.35,.55,.76)));float n=f(d*3.2+4.,5),k=f(d*7.+9.,4);
float s=exp(-b*b*16.)*smoothstep(.3,.75,n)*(1.-.75*smoothstep(.45,.65,k)*exp(-b*b*60.));o=vec4(s,n,k,1.);return;}
vec3 p=d*1.55+vec3(7.3,2.1,4.7);float w=f(p+.75*vec3(f(p*1.4+3.,4),f(p*1.4+8.,4),f(p*1.4+13.,4)),8);
float kara=smoothstep(.505,.52,w);
vec3 c=d*vec3(2.1,2.1,3.4)+vec3(1.7,9.2,3.3);c+=1.5*(vec3(f(c+1.,4),f(c+5.,4),f(c+9.,4))-.5);
float bu=f(c*1.5,7);bu=smoothstep(.47,.74,bu)*(.55+.45*smoothstep(.35,.6,f(c*6.,4)));
float se=smoothstep(.46,.7,f(d*7.+2.,3));float nk=pow(g(d*150.),5.)*1.6+pow(g(d*75.+3.),6.)*1.4;
float ag=pow(1.-abs(2.*f(d*17.+6.,3)-1.),14.)*.55;
o=vec4(clamp((w-.3)*2.2,0.,1.),bu,kara*clamp(se*(nk+ag),0.,1.),f(d*4.+21.,4));}`;

  // İnce ayrıntı gürültüsü: yakından bakınca doku bulanık kalmasın
  const GUR = `float h1(vec3 p){p=fract(p*.3183099+vec3(.1,.17,.13));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float g1(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
`;
  const F_GOK = BAS + TON + GUR + `uniform vec3 sag,ust,ileri,goz,gun,merkez;uniform vec4 mercek;uniform float yaricap,don,acik;uniform samplerCube yuzey,sis;out vec4 o;
void main(){vec3 y=normalize(ileri*mercek.x+sag*(gl_FragCoord.x-mercek.y)+ust*(gl_FragCoord.y-mercek.z));
vec4 s=texture(sis,y);vec3 c=vec3(.0021,.0024,.0042)+s.r*mix(vec3(.016,.022,.042),vec3(.040,.036,.044),s.g*s.g);
float gd=max(dot(y,gun),0.);vec3 gr=vec3(1.,.93,.82);
c+=gr*(smoothstep(.99985,.99993,gd)*30.+pow(gd,2600.)*2.2+pow(gd,220.)*.20)+vec3(.35,.55,1.)*pow(gd,14.)*.018;
vec3 k=goz-merkez;float b=dot(k,y),yk=sqrt(max(dot(k,k)-b*b,0.)),R=yaricap;
if(b<0.){vec3 nk=normalize(k-y*b);float e=-b/mercek.x,ort=smoothstep(R+e,R-e,yk);
float gu=smoothstep(-.22,.38,dot(nk,gun)),hz=max(yk-R,0.)/R;
vec3 mv=mix(vec3(.95,.42,.16),vec3(.16,.42,1.),smoothstep(-.12,.22,dot(nk,gun)));
vec3 hale=mv*(exp(-hz*120.)*.8+exp(-hz*30.)*.10)*gu*(1.+2.2*pow(gd,10.));
c+=hale;
if(ort>0.){float t=-b-sqrt(max(R*R-yk*yk,0.));vec3 n=normalize(k+y*t);float ca=cos(don),sa=sin(don);
mat3 M=mat3(ca,sa,0.,-sa,ca,0.,0.,0.,1.);float v0=max(dot(n,-y),0.);vec3 d=M*n;vec4 x=texture(yuzey,d);
float ayak=t/mercek.x/R/sqrt(max(v0,.05)),in1=0.,to=0.,ge=.5,fr1=150.;vec3 wp=x.rga*.05;
for(int i=0;i<4;i++){in1+=ge*(g1((d+wp)*fr1+float(i)*7.3)-.5)*(1.-smoothstep(.22,.6,fr1*ayak));to+=ge;ge*=.64;fr1*=2.17;wp=wp.yzx;}
in1/=to;float asn=.31+in1*.95;
float bu=clamp((x.g*1.35-asn)/(1.-asn),0.,1.),bg=texture(yuzey,normalize(d+M*gun*.010)).g;x.r+=in1*.045;x.a=clamp(x.a+in1*.28,0.,1.);
float nl=dot(n,gun),gn=smoothstep(-.06,.3,nl)*max(nl+.06,0.),v=max(dot(n,-y),0.);
float yuk=x.r/2.2+.3,kara=smoothstep(.503,.512,yuk),kt=abs(n.z);
vec3 su=mix(vec3(.004,.020,.062),vec3(.012,.075,.13),smoothstep(.44,.51,yuk));
vec3 yer=mix(vec3(.045,.085,.028),vec3(.23,.165,.085),smoothstep(.42,.6,x.a));yer=mix(yer,vec3(.17,.15,.13),smoothstep(.56,.66,yuk));
vec3 z=mix(su,yer*(.75+yuk*.5),kara);
float pr=pow(max(dot(reflect(-gun,n),-y),0.),70.)*(1.-kara)*(1.-bu);
z*=1.-.55*bg;z=mix(z,vec3(.80,.84,.90),bu*.93);
vec3 r=z*gn*2.3+vec3(1.,.8,.55)*pr*gn*1.5;
r*=mix(vec3(1.25,.72,.45),vec3(1.),smoothstep(.0,.3,nl));
float kn=1.-smoothstep(.25,.7,600.*ayak),is1=pow(g1(d*300.),3.)*.5+pow(g1(d*620.+4.),5.)*5.+pow(g1(d*1150.+9.),6.)*7.;
r+=mix(vec3(1.,.40,.09),vec3(1.,.66,.30),clamp(is1*x.b*.8,0.,1.))*pow(x.b,1.6)*mix(.30,is1,kn)*(1.-smoothstep(-.12,.06,nl))*(1.-bu*.85)*1.15;
r+=vec3(.010,.014,.026)*(.5+bu);
float fr=pow(1.-v,3.2);r+=mv*fr*gu*.8+vec3(.05,.13,.33)*gn*.2;
c=mix(c,r,ort);}}
o=vec4(ton(c*acik),1.);}`;

  const V_YILDIZ = BAS + `in vec4 y;in vec3 r;uniform mat4 K;uniform vec3 goz,merkez;uniform float yaricap,d;out vec3 vR;
void main(){vR=r;vec3 k=goz-merkez;float b=dot(k,y.xyz),q=dot(k,k)-b*b;gl_Position=K*vec4(goz+y.xyz*500.,1.);
if(b<0.&&q<yaricap*yaricap*1.012)gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=y.w*d;}`;
  const F_YILDIZ = BAS + `in vec3 vR;uniform float acik;out vec4 o;void main(){vec2 q=gl_PointCoord*2.-1.;float a=exp(-dot(q,q)*3.2);o=vec4(vR*a*acik,1.);}`;

  const V_KATI = BAS + `in vec3 p,n,r;uniform mat4 M,K,G;out vec3 vD,vN,vR,vG;
void main(){vec4 w=M*vec4(p,1.);vD=w.xyz;vN=(M*vec4(n,0.)).xyz;vR=r;vG=(G*w).xyz*.5+.5;gl_Position=K*w;}`;
  const F_KATI = BAS + TON + `in vec3 vD,vN,vR,vG;uniform vec3 goz,gun,isikYer,isikRenk;uniform vec4 boya;uniform float parla,golgeVar,yansi,acik;uniform sampler2DShadow golge;out vec4 o;
void main(){vec3 n=normalize(vN),v=normalize(goz-vD);vec3 a=pow(mix(vR,boya.rgb,boya.a),vec3(2.2));
float nl=dot(n,gun),s=1.;
if(golgeVar>.5&&all(greaterThan(vG,vec3(0.)))&&all(lessThan(vG,vec3(1.)))){float z=vG.z-.0006-.0014*(1.-max(nl,0.)),t=.55/2048.;
s=.25*(texture(golge,vec3(vG.xy+vec2(t,t),z))+texture(golge,vec3(vG.xy+vec2(-t,t),z))+texture(golge,vec3(vG.xy+vec2(t,-t),z))+texture(golge,vec3(vG.xy-vec2(t,t),z)));
float k=max(abs(vG.x-.5),abs(vG.y-.5));s=mix(s,1.,smoothstep(.44,.5,k));}
float l=max(nl,0.)*s;vec3 gr=vec3(1.,.95,.87)*2.7;
vec3 L=gr*l+vec3(.13,.27,.60)*yansi*(.5-.5*n.z)+vec3(.030,.036,.055)+vec3(.085,.095,.12)*max(dot(n,v),0.);
vec3 d=isikYer-vD;L+=isikRenk*max(dot(n,normalize(d)),0.)/(1.+dot(d,d)*.9);
vec3 h=normalize(gun+v);float sp=pow(max(dot(n,h),0.),48.)*step(0.,nl)*s;
vec3 c=a*L+gr*sp*(.10+.25*a)+a*parla;
c+=vec3(.10,.24,.60)*pow(1.-max(dot(n,v),0.),4.)*yansi*.35;
o=vec4(ton(c*acik),1.);}`;
  const V_GOLGE = BAS + 'in vec3 p;uniform mat4 M,G;void main(){gl_Position=G*M*vec4(p,1.);}';
  const F_BOS = BAS + 'out vec4 o;void main(){o=vec4(0.);}';

  // Ekranda sabit kalınlıkta çizgi. Yuvarlak yüzeylerin çizgisi yalnızca hologramda ve yalnızca dış hatta çizilir.
  const V_KENAR = BAS + `in vec3 a,b,n1,n2,u;uniform mat4 M,K;uniform vec3 goz;uniform vec2 ekran;uniform float kalinlik,yakin,holo;out float vL,vW,vO,vU;
void main(){vec3 A=(M*vec4(a,1.)).xyz,B=(M*vec4(b,1.)).xyz,g=goz-(A+B)*.5;
float d1=dot((M*vec4(n1,0.)).xyz,g),d2=dot((M*vec4(n2,0.)).xyz,g);vL=0.;vW=1.;vO=0.;vU=length(g);
gl_Position=vec4(2.,2.,2.,1.);if(u.z<.5&&(holo<.5||d1*d2>0.))return;
vec4 P=K*vec4(A,1.),Q=K*vec4(B,1.);float y0=yakin;if(P.w<y0&&Q.w<y0)return;
if(P.w<y0){float k=(y0-P.w)/(Q.w-P.w);P=mix(P,Q,k);A=mix(A,B,k);}else if(Q.w<y0){float k=(y0-Q.w)/(P.w-Q.w);Q=mix(Q,P,k);B=mix(B,A,k);}
vec2 p=P.xy/P.w*ekran*.5,q=Q.xy/Q.w*ekran*.5,y=q-p;float L=length(y);y=L>.001?y/L:vec2(1.,0.);
vec4 S=u.x<.5?P:Q,Z=K*vec4(mix(u.x<.5?A:B,goz,.0016),1.);vec2 s=(u.x<.5?p:q)+y*(u.x-.5)*kalinlik*.8+vec2(-y.y,y.x)*u.y*kalinlik*.5;
gl_Position=vec4(s/(ekran*.5)*S.w,Z.z/Z.w*S.w,S.w);vO=u.x;vL=u.x*L*S.w;vW=S.w;}`;
  const F_KENAR = BAS + `in float vL,vW,vO,vU;uniform vec4 kalem;uniform float kesik,cizim,uzak;out vec4 o;
void main(){if(vO>cizim)discard;if(kesik>0.&&mod(vL/vW,kesik*1.75)>kesik)discard;o=vec4(kalem.rgb,kalem.a*(1.-smoothstep(uzak*.5,uzak,vU)));}`;

  const V_ISIK = BAS + `in vec3 p;in vec2 k;in vec4 r;in float b;uniform mat4 K;uniform vec3 sag,ust;out vec2 vK;out vec4 vR;void main(){vK=k;vR=r;gl_Position=K*vec4(p+(sag*k.x+ust*k.y)*b,1.);}`;
  const F_ISIK = BAS + `in vec2 vK;in vec4 vR;uniform float acik;out vec4 o;void main(){float d=dot(vK,vK);if(d>1.)discard;float a=exp(-d*5.)*(1.-d)*.55+exp(-d*90.);o=vec4(mix(vR.rgb,vec3(1.),exp(-d*90.)*.8)*a*vR.a*acik,1.);}`;

  const V_TOZ = BAS + `in vec4 p;uniform mat4 K;uniform vec3 goz,hiz;out float vA;
void main(){vec3 q=mod(p.xyz-goz+30.,60.)-30.;float u=length(q);vA=smoothstep(30.,14.,u)*smoothstep(1.5,5.,u)*(1.-p.w);gl_Position=K*vec4(goz+q-hiz*p.w,1.);}`;
  const F_TOZ = BAS + `in float vA;uniform float guc;out vec4 o;void main(){o=vec4(vec3(.62,.74,1.)*vA*guc,1.);}`;

  const birCizgi = cizgiler([[[0, 0, 0], [1, 0, 0]]]);
  // a'dan b'ye ışıklı çizgi
  const hat = (a, b, o = {}) => ({ s: birCizgi, m: [b[0] - a[0], b[1] - a[1], b[2] - a[2], 0, 0, 1, 0, 0, 0, 0, 1, 0, a[0], a[1], a[2], 1], cizgi: true, ...o });
  const BIRIM = tasi(0, 0, 0);

  class Cizer {
    constructor(el, mobil) {
      this.el = el;
      const g = this.g = el.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
      if (!g) throw new Error('WebGL2 yok');
      this.olcek = Math.min(devicePixelRatio || 1, mobil ? 1.75 : 2);
      this.depo = new Map();
      this.pr = {
        pisir: this.program(V_TAM, F_PISIR), gok: this.program(V_TAM, F_GOK), yildiz: this.program(V_YILDIZ, F_YILDIZ), kati: this.program(V_KATI, F_KATI),
        golge: this.program(V_GOLGE, F_BOS), kenar: this.program(V_KENAR, F_KENAR), isik: this.program(V_ISIK, F_ISIK), toz: this.program(V_TOZ, F_TOZ)
      };
      this.tam = this.dizi(this.pr.gok, [['k', 2]], new Float32Array([-1, -1, 3, -1, -1, 3]), 3, this.pr.pisir);
      this.golgeBoy = mobil ? 1024 : 2048;
      this.golgeKur(); this.yildizKur(); this.tozKur();
      this.isikDepo = g.createBuffer();
      this.yuzey = this.kupPisir(mobil ? 512 : 1024, 0); this.sis = this.kupPisir(256, 1);
      g.enable(g.DEPTH_TEST); g.depthFunc(g.LEQUAL); g.polygonOffset(1, 1);
    }
    program(v, f) {
      const g = this.g, p = g.createProgram();
      for (const [t, k] of [[g.VERTEX_SHADER, v], [g.FRAGMENT_SHADER, f]]) {
        const s = g.createShader(t); g.shaderSource(s, k); g.compileShader(s);
        if (!g.getShaderParameter(s, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(s));
        g.attachShader(p, s);
      }
      // Bütün programlarda aynı isim aynı sıraya düşsün diye konumlar sabitlenir
      ['p', 'n', 'r', 'k', 'b', 'a', 'n1', 'n2', 'u', 'y'].forEach((ad, i) => g.bindAttribLocation(p, i, ad));
      g.linkProgram(p);
      if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(p));
      const o = { p, a: {}, u: {} };
      for (let i = 0; i < g.getProgramParameter(p, g.ACTIVE_ATTRIBUTES); i++) { const n = g.getActiveAttrib(p, i).name; o.a[n] = g.getAttribLocation(p, n); }
      for (let i = 0; i < g.getProgramParameter(p, g.ACTIVE_UNIFORMS); i++) { const n = g.getActiveUniform(p, i).name; o.u[n] = g.getUniformLocation(p, n); }
      return o;
    }
    dizi(pr, alan, veri, n, tampon) {
      const g = this.g, v = g.createVertexArray(), adim = alan.reduce((t, a) => t + a[1], 0) * 4;
      g.bindVertexArray(v);
      g.bindBuffer(g.ARRAY_BUFFER, tampon instanceof WebGLBuffer ? tampon : g.createBuffer());
      if (veri) g.bufferData(g.ARRAY_BUFFER, veri, g.STATIC_DRAW);
      let kay = 0;
      for (const [ad, b] of alan) { const y = pr.a[ad]; if (y !== undefined) { g.enableVertexAttribArray(y); g.vertexAttribPointer(y, b, g.FLOAT, false, adim, kay); } kay += b * 4; }
      g.bindVertexArray(null);
      return { v, n };
    }
    golgeKur() {
      const g = this.g, b = this.golgeBoy;
      this.gTex = g.createTexture(); g.bindTexture(g.TEXTURE_2D, this.gTex);
      g.texStorage2D(g.TEXTURE_2D, 1, g.DEPTH_COMPONENT24, b, b);
      for (const [k, v] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_COMPARE_MODE, g.COMPARE_REF_TO_TEXTURE], [g.TEXTURE_COMPARE_FUNC, g.LEQUAL]]) g.texParameteri(g.TEXTURE_2D, k, v);
      this.gFbo = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, this.gFbo);
      g.framebufferTexture2D(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.TEXTURE_2D, this.gTex, 0);
      g.drawBuffers([g.NONE]); g.readBuffer(g.NONE);
      g.bindFramebuffer(g.FRAMEBUFFER, null);
    }
    kupPisir(boy, tur) {
      const g = this.g, t = g.createTexture(), f = g.createFramebuffer(), pr = this.pr.pisir;
      g.bindTexture(g.TEXTURE_CUBE_MAP, t);
      g.texStorage2D(g.TEXTURE_CUBE_MAP, Math.log2(boy) + 1, g.RGBA8, boy, boy);
      g.texParameteri(g.TEXTURE_CUBE_MAP, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.texParameteri(g.TEXTURE_CUBE_MAP, g.TEXTURE_MAG_FILTER, g.LINEAR);
      g.bindFramebuffer(g.FRAMEBUFFER, f); g.viewport(0, 0, boy, boy); g.disable(g.DEPTH_TEST); g.useProgram(pr.p);
      g.uniform1f(pr.u.boy, boy); g.uniform1i(pr.u.tur, tur); g.bindVertexArray(this.tam.v);
      // Küp yüzlerinin eksenleri: x (sağ), y (yukarı), z (ileri)
      const yuz = [[[0, 0, -1], [0, -1, 0], [1, 0, 0]], [[0, 0, 1], [0, -1, 0], [-1, 0, 0]], [[1, 0, 0], [0, 0, 1], [0, 1, 0]], [[1, 0, 0], [0, 0, -1], [0, -1, 0]], [[1, 0, 0], [0, -1, 0], [0, 0, 1]], [[-1, 0, 0], [0, -1, 0], [0, 0, -1]]];
      yuz.forEach(([x, y, z], i) => {
        g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_CUBE_MAP_POSITIVE_X + i, t, 0);
        g.uniform3fv(pr.u.eks, x); g.uniform3fv(pr.u.eky, y); g.uniform3fv(pr.u.ekz, z);
        g.drawArrays(g.TRIANGLES, 0, 3);
      });
      g.bindFramebuffer(g.FRAMEBUFFER, null); g.deleteFramebuffer(f);
      g.generateMipmap(g.TEXTURE_CUBE_MAP);
      // Ufka doğru yatık bakışta doku bulanıklaşmasın
      const an = g.getExtension('EXT_texture_filter_anisotropic');
      if (an) g.texParameterf(g.TEXTURE_CUBE_MAP, an.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, g.getParameter(an.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
      return t;
    }
    yildizKur() {
      // Tohumlu rastgele: gök her açılışta aynı
      let x = 20261231; const r = () => { x = (x * 1664525 + 1013904223) >>> 0; return x / 4294967296; };
      const v = [], N = 5200, duzlem = birimle([0.35, 0.55, 0.76]);
      while (v.length < N * 7) {
        const z = 2 * r() - 1, a = 2 * Math.PI * r(), q = Math.sqrt(1 - z * z), y = [q * Math.cos(a), q * Math.sin(a), z];
        const b = y[0] * duzlem[0] + y[1] * duzlem[1] + y[2] * duzlem[2];
        if (r() > 0.42 + 0.58 * Math.exp(-b * b * 14)) continue;
        const parlak = Math.pow(r(), 7), s = r();
        const k = s < 0.2 ? [1, 0.8, 0.62] : s < 0.62 ? [1, 0.96, 0.92] : [0.74, 0.84, 1], i = 0.16 + 0.24 * r() + 0.75 * parlak;
        v.push(...y, 1.7 + 1.1 * r() + 4.2 * parlak, k[0] * i, k[1] * i, k[2] * i);
      }
      this.yildiz = this.dizi(this.pr.yildiz, [['y', 4], ['r', 3]], new Float32Array(v), N);
    }
    tozKur() {
      const v = [], N = 700; let x = 77; const r = () => { x = (x * 1664525 + 1013904223) >>> 0; return x / 4294967296 * 60; };
      for (let i = 0; i < N; i++) { const p = [r(), r(), r()]; v.push(...p, 0, ...p, 1); }
      this.toz = this.dizi(this.pr.toz, [['p', 4]], new Float32Array(v), N * 2);
    }
    // Şekli ekran kartına bir kez yükle. Yumuşak yüzeylerin normalleri köşede ortalanır.
    yukle(s) {
      if (this.depo.has(s)) return this.depo.get(s);
      const f = [], k = [], h = new Map(), ad = p => Math.round(p[0] * 2000) + ',' + Math.round(p[1] * 2000) + ',' + Math.round(p[2] * 2000);
      for (const y of s.yuz) for (const p of new Set(y.u.flat())) { const a = ad(p); if (h.has(a)) h.get(a).push(y.n); else h.set(a, [y.n]); }
      for (const y of s.yuz) for (const t of y.u) for (const p of t) {
        const n = [0, 0, 0];
        for (const q of h.get(ad(p))) if (q[0] * y.n[0] + q[1] * y.n[1] + q[2] * y.n[2] > 0.82) { n[0] += q[0]; n[1] += q[1]; n[2] += q[2]; }
        f.push(...p, ...birimle(n), ...y.r);
      }
      for (const e of s.kenar) {
        const v = (t, y) => k.push(...e.a, ...e.b, ...e.n1, ...e.n2, t, y, e.keskin ? 1 : 0);
        v(0, -1); v(0, 1); v(1, 1); v(0, -1); v(1, 1); v(1, -1);
      }
      const o = {
        yuz: f.length ? this.dizi(this.pr.kati, [['p', 3], ['n', 3], ['r', 3]], new Float32Array(f), f.length / 9) : null,
        kenar: k.length ? this.dizi(this.pr.kenar, [['a', 3], ['b', 3], ['n1', 3], ['n2', 3], ['u', 3]], new Float32Array(k), k.length / 15) : null
      };
      this.depo.set(s, o); return o;
    }
    boyutla(w, h) {
      const d = this.olcek, W = Math.round(w * d), H = Math.round(h * d);
      if (this.el.width !== W || this.el.height !== H) { this.el.width = W; this.el.height = H; }
      this.w = w; this.h = h;
    }
    /* kam: {goz, hedef, od, cx, cy, ust}  od odak uzaklığı, cx cy hedefin ekrandaki yeri (CSS pikseli)
       liste: {s, m, holo, boya, parla, cizgi, renk, kesik, kal, t}   isik: {p, b, r:[r,g,b], a} */
    ciz(kam, liste, isik, o) {
      const g = this.g, { w: W, h: H, olcek: d } = this;
      const goz = kam.goz, ileri = birimle(fark(kam.hedef, goz)), yk = 0.25, uz = 900;
      const c3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], n3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
      const sag = birimle(c3(ileri, kam.ust || [0, 0, 1])), ust = c3(sag, ileri), { od, cx, cy } = kam;
      const V = [sag[0], ust[0], -ileri[0], 0, sag[1], ust[1], -ileri[1], 0, sag[2], ust[2], -ileri[2], 0, -n3(sag, goz), -n3(ust, goz), n3(ileri, goz), 1];
      const P = [2 * od / W, 0, 0, 0, 0, 2 * od / H, 0, 0, 1 - 2 * cx / W, 2 * cy / H - 1, (uz + yk) / (yk - uz), -1, 0, 0, 2 * uz * yk / (yk - uz), 0];
      const K = carp(P, V), acik = o.acik;
      const kati = liste.filter(q => !q.cizgi && !q.holo), holo = liste.filter(q => q.holo), hatlar = liste.filter(q => q.cizgi);

      // Güneşin gözünden bakış: hedefin çevresindeki r yarıçaplı kutu
      const r = o.golge, gz = o.gun, gx = birimle(c3(Math.abs(gz[2]) > 0.95 ? [1, 0, 0] : [0, 0, 1], gz)), gy = c3(gz, gx), m = o.golgeYer;
      const G = [gx[0] / r, gy[0] / r, -gz[0] / 60, 0, gx[1] / r, gy[1] / r, -gz[1] / 60, 0, gx[2] / r, gy[2] / r, -gz[2] / 60, 0, -n3(gx, m) / r, -n3(gy, m) / r, n3(gz, m) / 60, 1];
      g.disable(g.BLEND); g.enable(g.DEPTH_TEST); g.depthMask(true); g.colorMask(true, true, true, true);
      g.bindFramebuffer(g.FRAMEBUFFER, this.gFbo); g.viewport(0, 0, this.golgeBoy, this.golgeBoy); g.clear(g.DEPTH_BUFFER_BIT);
      let pr = this.pr.golge; g.useProgram(pr.p); g.uniformMatrix4fv(pr.u.G, false, G);
      g.enable(g.POLYGON_OFFSET_FILL);
      for (const q of kati) {
        const M = q.m || BIRIM; if (Math.hypot(M[12] - m[0], M[13] - m[1], M[14] - m[2]) > r * 2.2) continue;
        const t = this.yukle(q.s).yuz; if (!t) continue;
        g.uniformMatrix4fv(pr.u.M, false, M); g.bindVertexArray(t.v); g.drawArrays(g.TRIANGLES, 0, t.n);
      }
      g.disable(g.POLYGON_OFFSET_FILL);
      g.bindFramebuffer(g.FRAMEBUFFER, null); g.viewport(0, 0, this.el.width, this.el.height);
      g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);

      // Gök
      g.disable(g.DEPTH_TEST); g.depthMask(false);
      pr = this.pr.gok; g.useProgram(pr.p);
      for (const [k, v] of [['sag', sag], ['ust', ust], ['ileri', ileri], ['goz', goz], ['gun', o.gun], ['merkez', o.merkez]]) g.uniform3fv(pr.u[k], v);
      g.uniform4f(pr.u.mercek, od * d, cx * d, (H - cy) * d, 0); g.uniform1f(pr.u.yaricap, o.yaricap); g.uniform1f(pr.u.don, o.don); g.uniform1f(pr.u.acik, acik);
      g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_CUBE_MAP, this.yuzey); g.uniform1i(pr.u.yuzey, 0);
      g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_CUBE_MAP, this.sis); g.uniform1i(pr.u.sis, 1);
      g.bindVertexArray(this.tam.v); g.drawArrays(g.TRIANGLES, 0, 3);
      // Yıldızlar
      g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE);
      pr = this.pr.yildiz; g.useProgram(pr.p); g.uniformMatrix4fv(pr.u.K, false, K); g.uniform3fv(pr.u.goz, goz); g.uniform3fv(pr.u.merkez, o.merkez); g.uniform1f(pr.u.yaricap, o.yaricap); g.uniform1f(pr.u.d, d); g.uniform1f(pr.u.acik, acik);
      g.bindVertexArray(this.yildiz.v); g.drawArrays(g.POINTS, 0, this.yildiz.n);

      // Katı parçalar
      g.disable(g.BLEND); g.enable(g.DEPTH_TEST); g.depthMask(true); g.enable(g.POLYGON_OFFSET_FILL);
      pr = this.pr.kati; g.useProgram(pr.p);
      g.uniformMatrix4fv(pr.u.K, false, K); g.uniformMatrix4fv(pr.u.G, false, G); g.uniform3fv(pr.u.goz, goz); g.uniform3fv(pr.u.gun, o.gun);
      g.uniform3fv(pr.u.isikYer, o.lamba ? o.lamba.p : [0, 0, 0]); g.uniform3fv(pr.u.isikRenk, o.lamba ? o.lamba.r : [0, 0, 0]);
      g.uniform1f(pr.u.golgeVar, 1); g.uniform1f(pr.u.yansi, o.yansi); g.uniform1f(pr.u.acik, acik);
      g.activeTexture(g.TEXTURE2); g.bindTexture(g.TEXTURE_2D, this.gTex); g.uniform1i(pr.u.golge, 2);
      const yuzCiz = q => {
        const t = this.yukle(q.s).yuz; if (!t) return;
        g.uniformMatrix4fv(pr.u.M, false, q.m || BIRIM); g.uniform4fv(pr.u.boya, q.boya || [0, 0, 0, 0]); g.uniform1f(pr.u.parla, q.parla || 0);
        g.bindVertexArray(t.v); g.drawArrays(g.TRIANGLES, 0, t.n);
      };
      kati.forEach(yuzCiz);
      // Hologram: yüzey görünmez ama arkasındaki kendi çizgilerini örter
      g.colorMask(false, false, false, false); holo.forEach(q => { if (!q.saydam) yuzCiz(q); }); g.colorMask(true, true, true, true);
      g.disable(g.POLYGON_OFFSET_FILL);

      // Kenarlar ve çizgiler
      g.depthMask(false); g.enable(g.BLEND); g.blendFunc(g.SRC_ALPHA, g.ONE_MINUS_SRC_ALPHA);
      pr = this.pr.kenar; g.useProgram(pr.p);
      g.uniformMatrix4fv(pr.u.K, false, K); g.uniform3fv(pr.u.goz, goz); g.uniform2f(pr.u.ekran, W * d, H * d); g.uniform1f(pr.u.yakin, yk);
      const kenarCiz = (q, kalem, kal, kesik, h, uzak) => {
        const t = this.yukle(q.s).kenar; if (!t) return;
        g.uniformMatrix4fv(pr.u.M, false, q.m || BIRIM); g.uniform4fv(pr.u.kalem, kalem); g.uniform1f(pr.u.kalinlik, kal * d); g.uniform1f(pr.u.kesik, kesik * d);
        g.uniform1f(pr.u.cizim, q.t === undefined ? 1 : q.t); g.uniform1f(pr.u.holo, h); g.uniform1f(pr.u.uzak, uzak);
        g.bindVertexArray(t.v); g.drawArrays(g.TRIANGLES, 0, t.n);
      };
      for (const q of kati) { const M = q.m || BIRIM; if (Math.hypot(M[12] - goz[0], M[13] - goz[1], M[14] - goz[2]) < 46) kenarCiz(q, [0.02, 0.03, 0.06, 0.5 * acik], 1.1, 0, 0, 40); }
      for (const q of holo) kenarCiz(q, [...(q.renk || [0.36, 0.62, 1]), q.holo * acik], q.kal || 1.5, q.kesik === undefined ? 5 : q.kesik, 1, 400);
      for (const q of hatlar) kenarCiz(q, [...(q.renk || [0.36, 0.62, 1]), (q.a === undefined ? 1 : q.a) * acik], q.kal || 1.5, q.kesik || 0, 1, q.uzak || 600);

      // Işıklar
      g.blendFunc(g.ONE, g.ONE);
      if (isik.length) {
        const v = new Float32Array(isik.length * 60); let i = 0;
        for (const q of isik) for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { v.set([...q.p, x, y, ...q.r, q.a === undefined ? 1 : q.a, q.b], i); i += 10; }
        pr = this.pr.isik; g.useProgram(pr.p); g.uniformMatrix4fv(pr.u.K, false, K); g.uniform3fv(pr.u.sag, sag); g.uniform3fv(pr.u.ust, ust); g.uniform1f(pr.u.acik, acik);
        if (!this.isikDizi) this.isikDizi = this.dizi(pr, [['p', 3], ['k', 2], ['r', 4], ['b', 1]], null, 0, this.isikDepo);
        g.bindVertexArray(this.isikDizi.v); g.bindBuffer(g.ARRAY_BUFFER, this.isikDepo); g.bufferData(g.ARRAY_BUFFER, v, g.DYNAMIC_DRAW);
        g.drawArrays(g.TRIANGLES, 0, isik.length * 6);
      }
      // Hız çizgileri
      const hz = Math.hypot(...o.hiz);
      if (hz > 1.5) {
        const k = Math.min(0.045, 2.6 / hz);
        pr = this.pr.toz; g.useProgram(pr.p); g.uniformMatrix4fv(pr.u.K, false, K); g.uniform3fv(pr.u.goz, goz); g.uniform3fv(pr.u.hiz, o.hiz.map(q => q * k)); g.uniform1f(pr.u.guc, Math.min(1, (hz - 1.5) / 14) * 0.8 * acik);
        g.bindVertexArray(this.toz.v); g.drawArrays(g.LINES, 0, this.toz.n);
      }
      g.depthMask(true); g.bindVertexArray(null);
      // Dünya noktasını ekran pikseline çevirir (etiketler için)
      return q => { const c = [0, 1, 3].map(s => K[s] * q[0] + K[4 + s] * q[1] + K[8 + s] * q[2] + K[12 + s]); return { x: (c[0] / c[2] + 1) / 2 * W, y: (1 - c[1] / c[2]) / 2 * H, w: c[2] }; };
    }
  }
  return { Cizer, hat, renk };
})();
