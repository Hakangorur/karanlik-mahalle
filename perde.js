// Perde: sahne önce geniş ışık aralığında bir ara resme çizilir; ışık taşması, renk dengesi ve kumlanma en sonda eklenir.
// Yansıma: ıslak yol için sahne yolun altından küçük bir resme bir kez daha çizilir.
const Perde = (() => {
  const T = THREE, { U } = Gorsel, Y0 = .12;
  const VS = 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }';
  const gec = (fs, un) => new T.ShaderMaterial({ uniforms: un, vertexShader: VS, fragmentShader: 'varying vec2 u; ' + fs, depthTest: false, depthWrite: false });
  function kur(ciz) {
    const yarim = ciz.extensions.has('EXT_color_buffer_float') || ciz.extensions.has('EXT_color_buffer_half_float'), tip = yarim ? T.HalfFloatType : T.UnsignedByteType;
    const hedef = (o = {}) => new T.WebGLRenderTarget(4, 4, { type: tip, depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter, ...o });
    const ana = hedef({ depthBuffer: true, samples: 4, depthTexture: new T.DepthTexture(4, 4, T.UnsignedIntType) }), kose = new T.WebGLRenderTarget(4, 4, { depthBuffer: false }), yan = hedef({ depthBuffer: true, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }), kat = [0, 1, 2, 3].map(() => hedef());
    const dort = new T.Mesh(new T.PlaneGeometry(2, 2)), sh = new T.Scene().add(dort), kk = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); dort.frustumCulled = false;
    const un = { a: { value: null }, p: { value: new T.Vector2() }, e: { value: 0 } };
    const ele = gec(`uniform sampler2D a; uniform vec2 p; vec3 s(vec2 o){ vec3 c=min(texture2D(a,u+o*p).rgb,vec3(12.)); float l=max(c.r,max(c.g,c.b)); return c*smoothstep(.45,1.4,l)/(1.+l*.25); } void main(){ gl_FragColor=vec4((s(vec2(-1,-1))+s(vec2(1,-1))+s(vec2(-1,1))+s(vec2(1,1)))*.25,1.); }`, un);
    const in_ = gec(`uniform sampler2D a; uniform vec2 p; void main(){ vec3 c=texture2D(a,u).rgb*4.; c+=texture2D(a,u+p*vec2(-1,-1)).rgb+texture2D(a,u+p*vec2(1,-1)).rgb+texture2D(a,u+p*vec2(-1,1)).rgb+texture2D(a,u+p*vec2(1,1)).rgb; gl_FragColor=vec4(c/8.,1.); }`, un);
    const cik = gec(`uniform sampler2D a; uniform vec2 p; void main(){ vec3 c=vec3(0); c+=texture2D(a,u+p*vec2(-2,0)).rgb+texture2D(a,u+p*vec2(2,0)).rgb+texture2D(a,u+p*vec2(0,-2)).rgb+texture2D(a,u+p*vec2(0,2)).rgb; c+=2.*(texture2D(a,u+p*vec2(-1,1)).rgb+texture2D(a,u+p*vec2(1,1)).rgb+texture2D(a,u+p*vec2(1,-1)).rgb+texture2D(a,u+p*vec2(-1,-1)).rgb); gl_FragColor=vec4(c/12.*.85,1.); }`, un); cik.blending = T.AdditiveBlending; cik.transparent = true;
    // Köşe karanlığı: her noktanın çevresindeki derinliğe bakar, birbirine yaklaşan yüzeyleri koyultur
    const ks = gec(`uniform highp sampler2D d; uniform vec2 p; uniform vec4 k; vec3 yer(vec2 u){ u=(floor(u/p+.02)+.5)*p; float z=texture2D(d,u).r*2.-1.; float v=2.*k.x*k.y/(k.y+k.x-z*(k.y-k.x)); return vec3((u*2.-1.)*k.zw*v,v); }
      void main(){ vec3 c=yer(u); if(c.z>45.){ gl_FragColor=vec4(1.); return; } vec3 x1=yer(u+vec2(p.x,0.))-c,x2=c-yer(u-vec2(p.x,0.)),y1=yer(u+vec2(0.,p.y))-c,y2=c-yer(u-vec2(0.,p.y)); vec3 n=normalize(cross(abs(x1.z)<abs(x2.z)?x1:x2,abs(y1.z)<abs(y2.z)?y1:y2)); if(n.z>0.) n=-n;
      float a=6.283*fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))), t=0., R=.55; vec2 o=R/(c.z*k.zw)*.5; for(int i=0;i<9;i++){ float f=(float(i)+.6)/9.; vec2 e=vec2(cos(a+float(i)*2.4),sin(a+float(i)*2.4))*f; vec3 v=yer(u+e*o)-c; float m=dot(v,v); t+=max(0.,dot(v,n)-.006*c.z-.012)/(m+.02)*smoothstep(R*R*1.6,.0,m)*sqrt(m); }
      gl_FragColor=vec4(vec3(clamp(1.-t*.30,0.,1.)),1.); }`, { d: { value: ana.depthTexture }, p: { value: new T.Vector2() }, k: { value: new T.Vector4() } });
    // Işık huzmesi: göz ile yüzey arasında adım adım ilerler; her adımda gölge haritasına bakar, önüne çıkan zombi huzmeyi keser
    const hz = hedef(), hm = gec(`uniform highp sampler2D d,uSh,uGu; uniform mat4 uShM,uGuM,ter; uniform vec3 uE,uEd,uGy,uGr,goz; uniform vec4 k; uniform float uZ,uG,uShV,uGuV; float kr(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); } float gu(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(kr(i),kr(i+vec3(1,0,0)),f.x),mix(kr(i+vec3(0,1,0)),kr(i+vec3(1,1,0)),f.x),f.y),mix(mix(kr(i+vec3(0,0,1)),kr(i+vec3(1,0,1)),f.x),mix(kr(i+vec3(0,1,1)),kr(i+1.),f.x),f.y),f.z); }
      void main(){ float z=texture2D(d,u).r*2.-1., v=2.*k.x*k.y/(k.y+k.x-z*(k.y-k.x)); vec3 y=(ter*vec4((u*2.-1.)*k.zw,-1.,0.)).xyz; float uy=length(y), son_=v*uy; y/=uy; float a=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))); vec3 r=vec3(0);
        if(uShV>.5){ float b0=max(dot(uE-goz,y)-.2,0.), S=min(son_,b0+24.)-b0; if(S>0.){ S/=12.; for(int i=0;i<12;i++){ vec3 w=goz+y*(b0+S*(float(i)+a)), q=w-uE; float m=length(q); float c=smoothstep(.90,.985,dot(q/m,uEd)); if(c<=0.) continue; vec4 s=uShM*vec4(w,1.); vec3 e=s.xyz/s.w*.5+.5; c*=step(e.z-.0004,texture2D(uSh,e.xy).r); r+=vec3(1.,.90,.72)*c/(1.+m*m*.045)*(.35+1.1*gu(w*vec3(.9,1.3,.9)+uZ*vec3(.25,-.06,.15)))*S; } } r*=.030; }
        if(uGuV>.5&&uG>.4){ float S=min(son_,42.)/12.; vec3 g=vec3(0); for(int i=0;i<12;i++){ vec3 w=goz+y*S*(float(i)+a); vec3 e=(uGuM*vec4(w,1.)).xyz*.5+.5; float c=1.; if(max(abs(e.x-.5),abs(e.y-.5))<.5&&e.z<1.) c=step(e.z-.0008,texture2D(uGu,e.xy).r); g+=uGr*c*(.5+.8*gu(w*.35+uZ*.08))*exp(-max(w.y,0.)*.10)*S; } r+=g*(.0011+.0075*pow(max(dot(y,uGy),0.),5.))*smoothstep(.4,.9,uG); }
        gl_FragColor=vec4(min(r,vec3(3.)),1.); }`, { d: { value: ana.depthTexture }, uSh: U.uSh, uGu: U.uGu, uShM: U.uShM, uGuM: U.uGuM, ter: { value: new T.Matrix4() }, uE: U.uE, uEd: U.uEd, uGy: U.uGy, uGr: U.uGr, goz: { value: new T.Vector3() }, k: { value: new T.Vector4() }, uZ: U.uZ, uG: U.uG, uShV: U.uShV, uGuV: U.uGuV });
    const son = gec(`uniform sampler2D hzm; uniform float hv,hb; uniform sampler2D s,b,ks_; uniform vec2 px; uniform float uZ,uG,kr_,kv; float kr(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
      void main(){ vec3 r=texture2D(s,u).rgb;
        // Hız: yalnız koşarken, yalnız kenarlarda, çok az; ekranın ortası hep net kalır
        vec2 hy=u-vec2(.5,.52); float hk=hb*smoothstep(.24,.62,length(hy*vec2(1.,.80)));
        vec3 o=(min(texture2D(s,u+vec2(px.x,0.)).rgb,8.)+min(texture2D(s,u-vec2(px.x,0.)).rgb,8.)+min(texture2D(s,u+vec2(0.,px.y)).rgb,8.)+min(texture2D(s,u-vec2(0.,px.y)).rgb,8.))*.25; r=max(r+clamp((r-o)*.32,-.10*o,.10*o),0.); if(hk>.01){ float j=kr(gl_FragCoord.xy); vec3 t=vec3(0); for(int i=0;i<6;i++) t+=min(texture2D(s,u-hy*hk*.050*((float(i)+j)/6.-.3)).rgb,8.); r=mix(r,t/6.,min(1.,hk*3.)); }
        if(kv>.5){ float a=0.; for(int i=0;i<4;i++) a+=texture2D(ks_,u+px*(vec2(float(i-(i/2)*2),float(i/2))*4.-2.)).r; a*=.25; r*=mix(1.,a,.85); } if(hv>.5){ vec3 q=vec3(0); for(int i=0;i<4;i++) q+=texture2D(hzm,u+px*(vec2(float(i-(i/2)*2),float(i/2))*4.-2.)).rgb; r+=q*.25; } r+=texture2D(b,u).rgb*mix(.60,.32,uG);
        vec2 m=(u-vec2(.5,.46))*vec2(1.05,.92); r*=1.-smoothstep(.12,.62,dot(m,m)*1.6)*mix(.72,.55,uG)*kr_;
        r*=mix(1.7,1.12,uG); r=(r*(2.51*r+.03))/(r*(2.43*r+.59)+.14); r=pow(clamp(r,0.,1.),vec3(.4545));
        float l=dot(r,vec3(.3,.59,.11)); float sic=smoothstep(.02,.20,r.r-max(r.g,r.b)*.92); r=mix(vec3(l),r,mix(mix(.90,.86,uG),mix(1.16,1.10,uG),sic)); vec3 gl=mix(vec3(-.016,.004,.020),vec3(-.014,.002,.014),uG), pa=mix(vec3(.030,.008,-.022),vec3(.026,.010,-.018),uG); r+=gl*(1.-smoothstep(.0,.45,l))*smoothstep(.0,.10,l)+pa*smoothstep(.35,.85,l); r=mix(r,r*r*(3.-2.*r),mix(.42,.55,uG));
        float t=floor(uZ*24.), k=kr(gl_FragCoord.xy+t*vec2(17.3,9.1))+kr(gl_FragCoord.yx*1.7+t*vec2(5.7,23.9))-1.; r+=k*mix(.022,.009,smoothstep(.05,.55,l)); gl_FragColor=vec4(r,1.); }`, { s: { value: ana.texture }, b: { value: kat[0].texture }, uZ: U.uZ, uG: U.uG, kr_: { value: 1 }, ks_: { value: kose.texture }, px: { value: new T.Vector2() }, kv: { value: 1 }, hzm: { value: hz.texture }, hv: { value: 0 }, hb: { value: 0 } });
    const bas = (m, h, a, w, y) => { dort.material = m; un.a.value = a; un.p.value.set(1 / w, 1 / y); ciz.setRenderTarget(h); ciz.render(sh, kk); };
    const ayna = new T.PerspectiveCamera(), a3 = new T.Vector3(), b3 = new T.Vector3(), kay = new T.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);
    return {
      malzeme: [ele, in_, cik, ks, hm, son],
      boyla(w, h) { ana.setSize(w, h); kose.setSize(w >> 1, h >> 1); hz.setSize(w >> 1, h >> 1); ks.uniforms.p.value.set(1 / w, 1 / h); son.uniforms.px.value.set(1 / w, 1 / h); let x = w, y = h; kat.forEach((k) => { x = Math.max(2, x >> 1); y = Math.max(2, y >> 1); k.setSize(x, y); }); const q = Math.min(1, 460 / h); yan.setSize(Math.round(w * q), Math.round(h * q)); },
      kose(v) { son.uniforms.kv.value = v ? 1 : 0; },
      huzme(v, h) { U.uHac.value = son.uniforms.hv.value = v ? 1 : 0; son.uniforms.hb.value = h; },
      ornek(n) { if (ana.samples !== n) { ana.samples = n; ana.dispose(); } },
      yansit(sahne, kam, gizle) { // yolun altındaki göz: yer ve bakış, yol düzlemine göre ters çevrilir
        a3.setFromMatrixPosition(kam.matrixWorld); ayna.position.set(a3.x, 2 * Y0 - a3.y, a3.z); b3.set(0, 0, -1).transformDirection(kam.matrixWorld); { const v = new T.Vector3(0, 1, 0).transformDirection(kam.matrixWorld); ayna.up.set(v.x, -v.y, v.z); }
        ayna.lookAt(a3.x + b3.x, 2 * Y0 - a3.y - b3.y, a3.z + b3.z); ayna.projectionMatrix.copy(kam.projectionMatrix); ayna.projectionMatrixInverse.copy(kam.projectionMatrixInverse); ayna.updateMatrixWorld();
        U.uYm.value.copy(kay).multiply(ayna.projectionMatrix).multiply(ayna.matrixWorldInverse); const v = gizle.map((g) => g && g.visible); gizle.forEach((g) => { if (g) g.visible = false; });
        U.uYan.value = null; ciz.setRenderTarget(yan); ciz.clear(); ciz.render(sahne, ayna); ciz.setRenderTarget(null); U.uYan.value = yan.texture; gizle.forEach((g, i) => { if (g) g.visible = v[i]; }); },
      ciz(sahne, kam, sokak) { ciz.setRenderTarget(ana); ciz.clear(); ciz.render(sahne, kam); const oto = ciz.autoClear; if (son.uniforms.kv.value > .5) { const t = Math.tan(kam.fov * Math.PI / 360); ks.uniforms.k.value.set(kam.near, kam.far, t * kam.aspect, t); dort.material = ks; ciz.setRenderTarget(kose); ciz.render(sh, kk); }
        if (son.uniforms.hv.value > .5) { const t = Math.tan(kam.fov * Math.PI / 360), q = hm.uniforms; q.k.value.set(kam.near, kam.far, t * kam.aspect, t); q.ter.value.copy(kam.matrixWorld); q.goz.value.setFromMatrixPosition(kam.matrixWorld); dort.material = hm; ciz.setRenderTarget(hz); ciz.render(sh, kk); }
        bas(ele, kat[0], ana.texture, ana.width, ana.height); for (let i = 1; i < 4; i++) bas(in_, kat[i], kat[i - 1].texture, kat[i - 1].width, kat[i - 1].height); ciz.autoClear = false; for (let i = 2; i >= 0; i--) bas(cik, kat[i], kat[i + 1].texture, kat[i + 1].width * 1, kat[i + 1].height); ciz.autoClear = oto;
        son.uniforms.kr_.value = .55 + .45 * sokak; dort.material = son; ciz.setRenderTarget(null); ciz.render(sh, kk); } };
  }
  return { kur };
})();
