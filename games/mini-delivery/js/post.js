/* 後製：景深、光暈、光束、速度模糊、ACES、調色 */
function makePost(R){const q=new T.Mesh(new T.PlaneGeometry(2,2)),sc=new T.Scene(),cam=new T.Camera();sc.add(q);q.frustumCulled=false;
  const M=(f,u)=>new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:u,vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 u;\n'+f}),V=x=>({value:x});
  const cp=M('uniform sampler2D t;uniform vec2 p;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++)c+=min(texture2D(t,u+(vec2(i%2,i/2)*2.-1.)*p).rgb,vec3(12.));gl_FragColor=vec4(c*.25,1.);}',{t:V(),p:V(new T.Vector2())});
  const br=M('uniform sampler2D t;void main(){vec3 c=texture2D(t,u).rgb;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(1.,2.6,l),1.);}',{t:V()});
  const bl=M('uniform sampler2D t;uniform vec2 p;void main(){vec3 c=texture2D(t,u).rgb*.227;c+=(texture2D(t,u+p*1.385).rgb+texture2D(t,u-p*1.385).rgb)*.316;c+=(texture2D(t,u+p*3.231).rgb+texture2D(t,u-p*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}',{t:V(),p:V(new T.Vector2())});
  const fu={t:V(),d:V(),a:V(),b:V(),nf:V(new T.Vector2()),foc:V(new T.Vector3()),sun:V(new T.Vector3()),mb:V(0),ex:V(1),asp:V(1),tm:V(0),hi:V(1),fl:V(0)};
  const fin=M(`uniform sampler2D t,d,a,b;uniform vec2 nf;uniform vec3 foc,sun;uniform float mb,ex,asp,tm,fl;
    vec3 aces(vec3 x){x*=.72;return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
    float rnd(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
    vec3 px(vec2 q){vec3 c=texture2D(t,q).rgb;
      #ifdef HI
      float z=texture2D(d,q).x,l=nf.x*nf.y/(nf.y-z*(nf.y-nf.x));float k=l>foc.x?smoothstep(foc.x*1.35+1.,foc.x+foc.y,l)*.92:smoothstep(foc.x*.62,foc.x*.22,l);c=mix(c,texture2D(a,q).rgb,k*foc.z);
      #endif
      return min(c,vec3(12.));}
    void main(){vec2 e=u-.5;vec3 c;
      #ifdef HI
      vec2 w=u-vec2(.5,.52);float m=smoothstep(.27,.75,length(w*vec2(1.,.92)))*mb;if(m>.02){c=vec3(0.);float r=rnd(u+tm)*.9;for(int i=0;i<7;i++)c+=px(u-w*m*.13*(float(i)+r)/7.);c/=7.;}else c=px(u);
      #else
      c=px(u);
      #endif
      vec3 g=texture2D(b,u).rgb;c+=g*.42;
      if(sun.z>0.){vec2 s=(sun.xy-u)/9.;vec2 q=u;vec3 r=vec3(0.);float f=1.;q+=s*rnd(u*1.3+tm);for(int i=0;i<8;i++){r+=texture2D(b,q).rgb*f;f*=.86;q+=s;}c+=r*.035*sun.z;}
      c=aces(c*ex);float l=dot(c,vec3(.3,.6,.1));c=mix(c*vec3(.90,.98,1.16),c*vec3(1.035,1.0,.945),smoothstep(.05,.62,l));c=mix(vec3(l),c,1.08);c=pow(c,vec3(1.04));
      c*=1.-dot(e*vec2(1.,.9),e*vec2(1.,.9))*.85;c=mix(c,vec3(.17,.075,.047),fl);
      c=mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c));c+=(rnd(u*1.7+tm)-.5)*.022;gl_FragColor=vec4(c,1.);}`,fu);
  let rt,A,A2,B,B2;const mk=(w,h)=>new T.WebGLRenderTarget(Math.max(1,w|0),Math.max(1,h|0),{type:T.HalfFloatType,depthBuffer:false});
  const go=(m,to)=>{q.material=m;R.setRenderTarget(to);R.render(sc,cam);};
  return{u:fu,size(w,h,hi){for(const x of[rt,A,A2,B,B2])if(x){x.depthTexture&&x.depthTexture.dispose();x.dispose();}
      rt=new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,samples:hi?4:0});if(hi){rt.depthTexture=new T.DepthTexture(w,h);rt.depthTexture.type=T.UnsignedIntType;}
      A=mk(w/4,h/4);A2=mk(w/4,h/4);B=mk(w/8,h/8);B2=mk(w/8,h/8);if(!!fin.defines.HI!==!!hi){hi?fin.defines.HI=1:delete fin.defines.HI;fin.needsUpdate=true;}fu.asp.value=w/h;},
    render(s,c,hi){R.setRenderTarget(rt);R.clear();R.render(s,c);const w=A.width,h=A.height;cp.uniforms.t.value=rt.texture;cp.uniforms.p.value.set(1/rt.width,1/rt.height);go(cp,A);
      if(hi){for(const k of[1,1.6]){bl.uniforms.t.value=A.texture;bl.uniforms.p.value.set(k/w,0);go(bl,A2);bl.uniforms.t.value=A2.texture;bl.uniforms.p.value.set(0,k/h);go(bl,A);}}
      br.uniforms.t.value=A.texture;go(br,B);for(const k of hi?[1,2.2,4]:[1.5]){bl.uniforms.t.value=B.texture;bl.uniforms.p.value.set(k/B.width,0);go(bl,B2);bl.uniforms.t.value=B2.texture;bl.uniforms.p.value.set(0,k/B.height);go(bl,B);}
      fu.t.value=rt.texture;fu.d.value=rt.depthTexture;fu.a.value=A.texture;fu.b.value=B.texture;fu.nf.value.set(c.near,c.far);go(fin,null);}};}
