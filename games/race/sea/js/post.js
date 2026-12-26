import * as THREE from 'three';
const VS = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
const Q = (fs, un) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: un, vertexShader: VS, fragmentShader: '#define pow(a,b) pow(max(a,0.),b)\nvarying vec2 u;' + fs });
class Post {
    constructor(R) {
        this.R = R;
        this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
        this.m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
        this.m.frustumCulled = false;
        this.sc = new THREE.Scene();
        this.sc.add(this.m);
        const v = x => ({ value: x });
        this.down = Q(`uniform sampler2D t;uniform vec2 px;uniform float first;void main(){vec3 a=texture2D(t,u).rgb*4.;a+=texture2D(t,u+px*vec2(1.,1.)).rgb+texture2D(t,u+px*vec2(-1.,1.)).rgb+texture2D(t,u+px*vec2(1.,-1.)).rgb+texture2D(t,u-px).rgb;a/=8.;if(first>.5){if(any(isnan(a))||any(isinf(a)))a=vec3(0.);a=clamp(a,0.,14.);float l=max(a.r,max(a.g,a.b));a*=smoothstep(.85,2.4,l);}gl_FragColor=vec4(a,1.);}`, { t: v(null), px: v(new THREE.Vector2()), first: v(0) });
        this.up = Q(`uniform sampler2D t,b;uniform vec2 px;uniform float k;void main(){vec3 a=vec3(0.);a+=texture2D(t,u+px*vec2(-2.,0.)).rgb+texture2D(t,u+px*vec2(2.,0.)).rgb+texture2D(t,u+px*vec2(0.,2.)).rgb+texture2D(t,u+px*vec2(0.,-2.)).rgb;a+=2.*(texture2D(t,u+px).rgb+texture2D(t,u-px).rgb+texture2D(t,u+px*vec2(1.,-1.)).rgb+texture2D(t,u+px*vec2(-1.,1.)).rgb);gl_FragColor=vec4(texture2D(b,u).rgb+a/12.*k,1.);}`, { t: v(null), b: v(null), px: v(new THREE.Vector2()), k: v(1) });
        this.ray = Q(`uniform sampler2D t;uniform vec2 s;uniform float k;void main(){vec2 d=(s-u)/40.;vec2 p=u;vec3 a=vec3(0.);float w=1.;float j=fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.2)))*43758.5);p+=d*j*.8;for(int i=0;i<40;i++){{vec2 e=p-s;e.x*=1.6;a+=min(texture2D(t,clamp(p,0.,1.)).rgb,vec3(5.))*w*(1.-smoothstep(.04,.34,length(e)));}w*=.97;p+=d;}gl_FragColor=vec4(a/25.*k,1.);}`, { t: v(null), s: v(new THREE.Vector2()), k: v(0) });
        this.out = Q(`uniform sampler2D t,b,r;uniform float lowg,cool,gain,speed,fade,time,asp,flash,sat;uniform vec3 fc;uniform vec2 ctr;uniform float foam,under;uniform sampler2D tN;
// the far jungle marks its own pixels: they may be green, but never neon
vec3 jun(vec3 c){c.g=min(c.g,max(c.r,c.b)*1.32+.02);return c;}
vec3 aces(vec3 x){x*=.62*gain;return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
// keeps every pixel between orange and blue: never green, never purple
vec3 pal(vec3 c){float hi=max(c.r,c.b),lo=min(c.r,c.b),w=smoothstep(-.06,.06,c.r-c.b);float cap=lo+(hi-lo)*mix(cool,mix(.26,.78,smoothstep(.30,.95,hi)),w);c.g=clamp(c.g,min(cap,lo+(hi-lo)*mix(lowg,.31,w)),cap);float m=max(0.,lo-c.g);c.g+=m*.62;c.r-=m*.45*(1.-w);c.b-=m*.45*w;return c;}
void main(){vec2 d=u-ctr;float rr=length(d*vec2(asp,1.));vec3 c;float al=clamp(texture2D(t,u).a,0.,1.);float k=speed*smoothstep(.22,1.,rr);if(k>.004){c=vec3(0.);float j=fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.2)))*43758.5);for(int i=0;i<8;i++){float f=1.-k*.085*(float(i)+j)/8.;vec2 q=ctr+d*f;vec4 qg=texture2D(t,q);al=min(al,clamp(qg.a,0.,1.));c+=vec3(texture2D(t,ctr+d*(f+.004*k)).r,qg.g,texture2D(t,ctr+d*(f-.004*k)).b);}c/=8.;}else c=texture2D(t,u).rgb;
 if(any(isnan(c))||any(isinf(c)))c=vec3(0.);c=max(c,0.)+texture2D(b,u).rgb*.12+texture2D(r,u).rgb;
 // white water closes over the lens like the mouth of the wave, and opens again below
 if(foam>.002){vec2 q=(u-vec2(.5,.47))*vec2(asp,1.);float r0=length(q)+1e-4,an=atan(q.y,q.x)/6.28318,lr=log(r0)*.42,dir=under>.5?-1.:1.;vec4 n1=textureLod(tN,vec2(an*2.+lr*.5,lr+dir*time*.55),0.),n2=textureLod(tN,vec2(an*5.-lr*.8,lr*2.1+dir*time*1.05+.3),0.),n3=textureLod(tN,u*vec2(asp,1.)*2.6+vec2(sin(time*2.),dir*time*1.7)*.25,0.);
  float n=n1.r*.55+n2.g*.35+n3.b*.25,R=mix(1.45,-.55,foam);float m=smoothstep(R,R+.55,r0+(n-.55)*.95);
  // churned water: dark blue body, long threads of air drawn along the pull, small bubbles, light only from above
  float th=pow(clamp(n2.g*.62+n1.r*.58-.12,0.,1.),2.2),bu=n3.b*n3.b*smoothstep(.35,.7,n1.g)*.5;float up=mix(.45,1.25,smoothstep(-.1,1.,u.y+(n1.b-.5)*.6));
  vec3 wc=mix(vec3(.006,.060,.105),vec3(.020,.27,.40),n1.g)*up+vec3(.62,.86,.96)*(th*1.05+bu*.28)*up*mix(1.,.55,under);c=mix(c,wc*1.12/max(.35,gain),m);}
 c=aces(c);
 float l=dot(c,vec3(.2126,.7152,.0722));c=max(mix(vec3(l),c,1.06*sat),0.);c=mix(c,c*c*(3.-2.*c),.16);c=mix(c*vec3(.95,1.,1.05),c*vec3(1.035,1.,.94),smoothstep(.06,.6,l));
 c*=1.-.20*smoothstep(.40,1.2,length(u-.5)*1.42);c=pow(clamp(c,0.,1.),vec3(1./2.2));c=mix(jun(c),pal(c),al);
 c=mix(c,vec3(1.,.96,.88),flash);c=mix(c,fc,fade);gl_FragColor=vec4(c,1.);}`, { t: v(null), b: v(null), r: v(null), lowg: v(.26), cool: v(.68), gain: v(1), speed: v(0), fade: v(0), time: v(0), asp: v(1.7), flash: v(0), sat: v(1), foam: v(0), under: v(0), tN: v(null), fc: v(new THREE.Color(.01, .022, .06)), ctr: v(new THREE.Vector2(.5, .5)) });
        this.aa = Q(`uniform sampler2D t;uniform vec2 px;uniform float time;float L(vec3 c){return dot(c,vec3(.3,.59,.11));}
void main(){vec3 m=texture2D(t,u).rgb;float a=L(texture2D(t,u+px*vec2(-1.,-1.)).rgb),b=L(texture2D(t,u+px*vec2(1.,-1.)).rgb),c=L(texture2D(t,u+px*vec2(-1.,1.)).rgb),d=L(texture2D(t,u+px).rgb),M=L(m);float lo=min(M,min(min(a,b),min(c,d))),hi=max(M,max(max(a,b),max(c,d)));vec3 o=m;if(hi-lo>max(.035,hi*.10)){vec2 q=vec2(-((a+b)-(c+d)),(a+c)-(b+d));float r=1./(min(abs(q.x),abs(q.y))+max((a+b+c+d)*.03125,.0078));q=clamp(q*r,-8.,8.)*px;vec3 A=.5*(texture2D(t,u+q*(-1./6.)).rgb+texture2D(t,u+q*(1./6.)).rgb),B=A*.5+.25*(texture2D(t,u-q*.5).rgb+texture2D(t,u+q*.5).rgb);float l=L(B);o=(l<lo||l>hi)?A:B;}
 o+=(fract(sin(dot(gl_FragCoord.xy+fract(time)*61.,vec2(12.9898,78.233)))*43758.5453)-.5)*.014;gl_FragColor=vec4(o,1.);}`, { t: v(null), px: v(new THREE.Vector2()), time: v(0) });
        this.levels = 5;
        this.o = this.out.uniforms;
    }
    size(w, h, s) { this.rt && [this.rt, this.ld, ...this.dn, ...this.upT, this.rr].forEach(t => t.dispose()); const o = { type: THREE.HalfFloatType, depthBuffer: false }; this.rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: s }); this.dn = []; this.upT = []; let a = w, b = h; for (let i = 0; i < this.levels; i++) {
        a = Math.max(2, a >> 1);
        b = Math.max(2, b >> 1);
        this.dn.push(new THREE.WebGLRenderTarget(a, b, o));
        this.upT.push(new THREE.WebGLRenderTarget(a, b, o));
    } this.rr = new THREE.WebGLRenderTarget(Math.max(2, w >> 2), Math.max(2, h >> 2), o); this.o.asp.value = w / h; this.ld = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false }); this.aa.uniforms.px.value.set(1 / w, 1 / h); }
    pass(m, t) { this.m.material = m; this.R.setRenderTarget(t); this.R.render(this.sc, this.cam); }
    render(scene, cam, sun, rayK) {
        const R = this.R;
        R.setRenderTarget(this.rt);
        R.clear();
        R.render(scene, cam);
        const D = this.down.uniforms;
        let src = this.rt;
        this.dn.forEach((t, i) => { D.t.value = src.texture; D.px.value.set(1 / src.width, 1 / src.height); D.first.value = i ? 0 : 1; this.pass(this.down, t); src = t; });
        let c = this.dn[this.levels - 1];
        const Up = this.up.uniforms;
        for (let i = this.levels - 2; i >= 0; i--) {
            Up.t.value = c.texture;
            Up.b.value = this.dn[i].texture;
            Up.px.value.set(1 / c.width, 1 / c.height);
            Up.k.value = 1.05;
            this.pass(this.up, this.upT[i]);
            c = this.upT[i];
        }
        const r = this.ray.uniforms;
        r.t.value = this.dn[1].texture;
        r.s.value.copy(sun);
        r.k.value = rayK;
        this.pass(this.ray, this.rr);
        this.o.t.value = this.rt.texture;
        this.o.b.value = c.texture;
        this.o.r.value = this.rr.texture;
        this.pass(this.out, this.ld);
        const q = this.aa.uniforms;
        q.t.value = this.ld.texture;
        q.time.value = this.o.time.value;
        this.pass(this.aa, null);
    }
}
export { Post };
