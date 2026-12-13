import{W as Y,au as Z,aE as J,q as D,b3 as Q,a7 as $,a8 as ee,S as te,P as ae,a1 as oe,E as y}from"./three-01e9bd06.js";import{hX as q}from"./index-9d3d3c64.js";import"./spline-3d2e1144.js";const ie=.15,re=6.4,F=1,W=9e4,ne=.011,se=1.35,c={coreColor:"#997F00",ringColor:"#FFD400",density:20,particleSize:14,glow:20,tilt:6,roll:7,spinSpeed:7,ringOptions:{innerRadius:138,outerRadius:262,gaps:2,orbitSpeed:9},sizePercent:134};function H(t){const e=q("particle-saturn",t)||q("particle-saturn",null);return{background:e.background,coreColor:e.coreColor,ringColor:e.ringColor,density:e.density,particleSize:e.particleSize,glow:e.glow,tilt:e.tilt,roll:e.roll,spinSpeed:e.spinSpeed,sizePercent:e.sizePercent,ringOptions:{innerRadius:e.innerRadius,outerRadius:e.outerRadius,gaps:e.gaps,orbitSpeed:e.orbitSpeed}}}function L(t){return[t.coreMotes,t.ringMotes,t.innerRadius,t.outerRadius,t.gapCount].join(":")}function f(t,e,o,a){const n=typeof t=="number"&&Number.isFinite(t)?t:a;return Math.max(e,Math.min(o,n))}function U(t){const e=t.ringOptions??c.ringOptions,o=f(t.density,1,20,c.density),a=600+o*o*95,n=Math.min(W,Math.round(a)),l=Math.min(W,Math.round(a*se)),d=f(e.innerRadius,105,200,c.ringOptions.innerRadius)/100,h=f(e.outerRadius,110,300,c.ringOptions.outerRadius)/100;return{coreMotes:n,ringMotes:l,moteSize:.5+f(t.particleSize,1,20,c.particleSize)*.13,glow:.15+f(t.glow,1,20,c.glow)*.055,tiltRadians:f(t.tilt,-80,80,c.tilt)*Math.PI/180,rollRadians:f(t.roll,-90,90,c.roll)*Math.PI/180,spinRate:f(t.spinSpeed,0,20,c.spinSpeed)*.05,innerRadius:d*F,outerRadius:Math.max(d+.08,h)*F,gapCount:Math.round(f(e.gaps,0,4,c.ringOptions.gaps)),ringThickness:ne,orbitRate:f(e.orbitSpeed,0,20,c.ringOptions.orbitSpeed)*.11}}function le(t,e,o){for(let a=0;a<t.gapCount;a+=1){const n=t.innerRadius+o*((a+1)/(t.gapCount+1)),l=o*(.075-a*.011);if(Math.abs(e-n)<l)return!0}return!1}function ue(t,e){for(let o=0;o<10;o+=1){const a=Math.sqrt(Math.random()),n=t.innerRadius+a*e;if(!le(t,n,e))return n}return t.outerRadius}function V(t){const e=t.coreMotes+t.ringMotes,o=new Float32Array(e*3),a=new Float32Array(e),n=new Float32Array(e),l=new Float32Array(e),d=new Float32Array(e);for(let s=0;s<t.coreMotes;s+=1)a[s]=0,n[s]=(s+.5)/t.coreMotes,l[s]=Math.random(),d[s]=0;const h=t.outerRadius-t.innerRadius;for(let s=0;s<t.ringMotes;s+=1){const R=t.coreMotes+s;a[R]=1,n[R]=s/Math.max(1,t.ringMotes-1),l[R]=Math.random(),d[R]=ue(t,h)}const m=new oe;return m.setAttribute("position",new y(o,3)),m.setAttribute("aKind",new y(a,1)),m.setAttribute("aAlong",new y(n,1)),m.setAttribute("aSeed",new y(l,1)),m.setAttribute("aRadius",new y(d,1)),m}const de=`
    attribute float aKind;
    attribute float aAlong;
    attribute float aSeed;
    attribute float aRadius;
    uniform float uTime;
    uniform float uMoteSize;
    uniform float uOrbitRate;
    uniform float uRingThickness;
    uniform float uCoreRadius;
    uniform float uPixelRatio;
    varying float vKind;
    varying float vBright;
    const float TAU = 6.28318530718;
    float hash11(float n) {
        return fract(sin(n * 78.233) * 43758.5453);
    }
    void main() {
        vec3 modelPos;
        float bright = 1.0;
        if (aKind < 0.5) {
            float y = 1.0 - aAlong * 2.0;
            float ringRadius = sqrt(max(0.0, 1.0 - y * y));
            float theta = aAlong * 2399.96;
            modelPos = vec3(cos(theta) * ringRadius, y, sin(theta) * ringRadius) * uCoreRadius;
            modelPos *= 1.0 + (hash11(aSeed * 91.7) - 0.5) * 0.012;
            bright = 0.55 + hash11(aSeed * 13.1) * 0.6;
        } else {
            float orbitRadius = aRadius;
            float rate = uOrbitRate / pow(max(orbitRadius, 0.2), 1.5);
            float theta = aSeed * TAU + uTime * rate;
            float lift = (hash11(aSeed * 37.9) - 0.5) * 2.0 * uRingThickness;
            modelPos = vec3(cos(theta) * orbitRadius, lift, sin(theta) * orbitRadius);
            float lane = hash11(floor(orbitRadius * 46.0));
            bright = (0.35 + lane * 0.95) * (0.6 + hash11(aSeed * 5.3) * 0.7);
        }
        vec4 viewPos = modelViewMatrix * vec4(modelPos, 1.0);
        vec3 modelCentre = modelViewMatrix[3].xyz;
        vec3 fromCamera = viewPos.xyz;
        float rayLength = max(length(fromCamera), 1e-5);
        vec3 rayDir = fromCamera / rayLength;
        float alongRay = dot(modelCentre, rayDir);
        float offAxis = length(modelCentre - rayDir * alongRay);
        bool occluded;
        if (aKind < 0.5) {
            occluded = dot(viewPos.xyz - modelCentre, rayDir) > 0.0;
        } else {
            float inside = uCoreRadius * uCoreRadius - offAxis * offAxis;
            float nearHit = alongRay - sqrt(max(inside, 0.0));
            occluded = inside > 0.0 && rayLength > nearHit;
        }
        if (occluded) {
            gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
            gl_PointSize = 0.0;
            vKind = aKind;
            vBright = 0.0;
            return;
        }
        gl_Position = projectionMatrix * viewPos;
        gl_PointSize = uMoteSize * uPixelRatio * (9.0 / max(0.001, -viewPos.z));
        vKind = aKind;
        vBright = bright;
    }
`,ce=`
    precision highp float;
    uniform vec3 uCoreColor;
    uniform vec3 uRingColor;
    uniform float uGlow;
    varying float vKind;
    varying float vBright;
    void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        if (d > 1.0) discard;
        float fall = 1.0 - d;
        float shape = pow(fall, 5.0) + pow(fall, 1.6) * 0.3;
        vec3 col = vKind < 0.5 ? uCoreColor : uRingColor;
        float a = shape * vBright * (0.35 + uGlow);
        gl_FragColor = vec4(col * a, a);
    }
`;function he(t,e={}){var N;let o=H(e.params),a=U(o);const n=Math.min(e.dpr||1,1);let l;try{l=new Y({canvas:t,antialias:!1,alpha:!0,depth:!1,stencil:!1,powerPreference:"high-performance"})}catch{return(N=e.onReady)==null||N.call(e),{resize(){},stop(){}}}l.setPixelRatio(n),l.outputColorSpace=Z,l.setClearColor(0,0);const d=new J({vertexShader:de,fragmentShader:ce,uniforms:{uTime:{value:0},uMoteSize:{value:a.moteSize},uOrbitRate:{value:a.orbitRate},uRingThickness:{value:a.ringThickness},uCoreRadius:{value:F},uPixelRatio:{value:n},uCoreColor:{value:new D(o.coreColor)},uRingColor:{value:new D(o.ringColor)},uGlow:{value:a.glow}},transparent:!0,blending:Q,depthWrite:!1,depthTest:!1});let h=V(a);const m=new $(h,d);m.frustumCulled=!1;const s=new ee;s.rotation.order="ZXY",s.add(m);const R=new te;R.add(s);const p=new ae(30,1,.1,2e3);let b=1,w=1;const O=()=>{const i=Math.max(1,b),r=Math.max(1,w),u=i/r,g=1/ie,M=f(o.sizePercent,20,200,90),v=re*(100/M),j=u<1?v/u:v;p.aspect=u,p.position.set(0,0,g),p.lookAt(0,0,0),p.fov=2*Math.atan(j/2/g)*(180/Math.PI),p.near=Math.max(.1,g-20),p.far=g+20,p.updateProjectionMatrix()};let k=0,K=0,E=0;const _=(i,r,u)=>{const g=Math.min(u||n,1),M=Math.max(1,Math.floor(i||1)),v=Math.max(1,Math.floor(r||1));M===k&&v===K&&g===E||(k=M,K=v,E=g,b=M,w=v,l.setPixelRatio(g),d.uniforms.uPixelRatio.value=g,l.setSize(b,w,!1),O())};_(e.width,e.height,n);let C=0,P=self.performance.now(),S=0,x=0,A=!1,z=!1,G=!1,B=0,I=L(a);const X=()=>{const i=d.uniforms;i.uMoteSize.value=a.moteSize,i.uOrbitRate.value=a.orbitRate,i.uRingThickness.value=a.ringThickness,i.uGlow.value=a.glow,i.uCoreColor.value.set(o.coreColor),i.uRingColor.value.set(o.ringColor);const r=L(a);if(r!==I){const u=V(a);h.dispose(),h=u,m.geometry=u,I=r}O()},T=i=>{var u;if(A||(C=self.requestAnimationFrame(T),z))return;let r=(i-P)/1e3;P=i,(!Number.isFinite(r)||r<0)&&(r=0),r>.05&&(r=.05),S+=r,x+=a.spinRate*r,s.rotation.set(a.tiltRadians,x,a.rollRadians),d.uniforms.uTime.value=S,l.render(R,p),G||(G=!0,(u=e.onReady)==null||u.call(e))};return C=self.requestAnimationFrame(T),{resize(i,r,u){_(i,r,u)},update(i){A||(o=H(i),a=U(o),X())},setPlayback({paused:i=!1,restart:r=0}={}){z=!!i,r!==B&&(B=r,S=0,x=0),self.cancelAnimationFrame(C),!z&&(P=self.performance.now(),C=self.requestAnimationFrame(T))},stop(){A=!0,self.cancelAnimationFrame(C),h.dispose(),d.dispose(),l.dispose()}}}export{he as startParticleSaturn};
