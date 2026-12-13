import{hX as H}from"./index-9d3d3c64.js";import"./spline-3d2e1144.js";import"./three-01e9bd06.js";const b=Math.PI*2,v=100,$=34,j=1/Math.tan($*Math.PI/180/2),k=1,q=2.4,K=3.4,W=2.6,Y=.45,V=.06,G=.09,X=.0055,Q=.32,Z=1.75,J=1.7,tt=.449,et=.16,ot=.64,at=2e4,rt=3600,nt=1e5,it=`
precision highp float;
attribute vec4 aSeed;
attribute float aKind;
uniform float uTime;
uniform float uTilt;
uniform float uDist;
uniform float uAspect;
uniform float uHalfH;
uniform float uDotSize;
uniform float uBlur;
uniform float uScatter;
uniform float uCore;
uniform float uArms;
uniform float uJetAmount;
uniform float uJetLen;
uniform float uJetSpread;
varying float vAlpha;
varying float vRamp;
const float FOCAL = ${j.toFixed(6)};
const float ROUT = ${v.toFixed(1)};
const float WIND = ${K.toFixed(3)};
const float THICKNESS = ${q.toFixed(2)};
const float ORBIT = ${tt.toFixed(4)};
void kill() {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    gl_PointSize = 0.0;
    vAlpha = 0.0;
    vRamp = 0.0;
}
void main() {
    float rIn = max(uCore * 1.32, ${k.toFixed(1)});
    vec3 p;
    float bright;
    float ramp;
    if (aKind == 0.0) {
        float r = sqrt(mix(0.0, ROUT * ROUT, aSeed.x));
        float f = clamp(r / max(ROUT, 1e-3), 0.0, 1.0);
        float th = aSeed.y + ORBIT * pow(max(rIn, 0.1) / max(r, 0.1), 1.5) * uTime;
        float armAngle = uArms * (th - WIND * log(max(r, 0.1) / max(rIn, 0.1)))
                       - ${V.toFixed(3)} * uTime * min(uArms, 1.0);
        th -= ${Y.toFixed(2)} * sin(armAngle) / max(uArms, 1.0);
        float arm = pow(0.5 + 0.5 * cos(armAngle), ${W.toFixed(1)});
        float flare = 0.30 + 0.70 * pow(f, 1.2);
        float y = aSeed.z * THICKNESS * uScatter * flare;
        p = vec3(r * cos(th), y, r * sin(th));
        float radial = 1.0 - smoothstep(0.45, 1.0, f);
        radial *= 1.0 + 1.4 * exp(-pow((f - 0.32) / 0.20, 2.0));
        float farSide = 0.5 - 0.5 * (p.z / max(r, 1e-3));
        bright = radial * (0.34 + 0.75 * arm) * mix(0.62, 1.0, farSide) * 1.45;
        ramp = clamp((1.0 - f) * 0.55 + arm * 0.55, 0.0, 1.0);
    } else {
        if (aSeed.w > uJetAmount) { kill(); return; }
        float u = fract(aSeed.x + ${G.toFixed(3)} * uTime);
        float climb = pow(u, 1.35) * uJetLen;
        float cone = tan(uJetSpread) * climb * (0.30 + 0.70 * u) + uCore * 0.35;
        float rr = aSeed.z * cone;
        float az = aSeed.y + climb * ${X.toFixed(4)};
        p = vec3(rr * cos(az), aKind * climb, rr * sin(az));
        bright = mix(1.0, 0.20, smoothstep(0.0, 1.0, u)) * (0.28 + 0.72 * (1.0 - aSeed.z)) * 1.75;
        ramp = 0.30 + 0.40 * (1.0 - u);
    }
    float c = cos(uTilt);
    float s = sin(uTilt);
    vec3 camPos = vec3(0.0, uDist * s, uDist * c);
    vec3 rel = p - camPos;
    vec3 q = vec3(rel.x, c * rel.y - s * rel.z, s * rel.y + c * rel.z);
    float depth = -q.z;
    if (depth < 1.0) { kill(); return; }
    gl_Position = vec4(q.x * FOCAL / (depth * uAspect), q.y * FOCAL / depth, 0.0, 1.0);
    float ppw = FOCAL * uHalfH / depth;
    float focusD = uDist * ${Z.toFixed(2)};
    float coc = uBlur * max(0.0, focusD - depth) / focusD;
    float px = (uDotSize + coc) * ppw * ${J.toFixed(2)};
    vAlpha = bright * pow(uDotSize / max(uDotSize + coc, 1e-5), 1.6);
    float optical = px / ${J.toFixed(2)};
    if (optical < 1.0) vAlpha *= optical * optical;
    vRamp = ramp;
    gl_PointSize = clamp(px, 1.0, 96.0);
}
`,ct=`
precision highp float;
uniform vec3 uBase;
uniform vec3 uAccent;
varying float vAlpha;
varying float vRamp;
void main() {
    vec2 d = gl_PointCoord - 0.5;
    float r2 = dot(d, d) * 4.0;
    if (r2 > 1.0) discard;
    float core = max(0.0, exp(-r2 * 9.25) - 0.0000961);
    float skirt = max(0.0, exp(-r2 * 1.80) - 0.165299);
    float g = core + 0.30 * skirt;
    float e = g * vAlpha;
    vec3 col = mix(uBase, uAccent, vRamp);
    gl_FragColor = vec4(col * e, e);
}
`;function N(o,a,c){const t=o.createShader(a);return o.shaderSource(t,c),o.compileShader(t),t}function ut(o,a,c){const t=o.createProgram();return o.attachShader(t,N(o,o.VERTEX_SHADER,a)),o.attachShader(t,N(o,o.FRAGMENT_SHADER,c)),o.linkProgram(t),t}function lt(o){return()=>{o|=0,o=o+1831565813|0;let a=Math.imul(o^o>>>15,1|o);return a=a+Math.imul(a^a>>>7,61|a)^a,((a^a>>>14)>>>0)/4294967296}}function ft(o){const a=Math.max(1e-9,o()),c=o(),t=Math.sqrt(-2*Math.log(a))*Math.cos(b*c);return Math.max(-3,Math.min(3,t))}function R(o){const a=String(o||"#000000").replace("#","");return[0,2,4].map(c=>parseInt(a.slice(c,c+2),16)/255)}function st(o,a){const c=[],t=[],e=lt(2654435769),n=!!a;for(let p=0;p<o;p+=1)e()>=Q?(c.push(e(),e()*b,ft(e),e()),t.push(0)):n?(c.push(e(),e()*b,Math.sqrt(e()),e()),t.push(e()<.5?1:-1)):(e(),e(),e(),e(),e());return{seed:new Float32Array(c),kind:new Float32Array(t),count:t.length}}function At(o,a={}){var w;const c=Math.min(a.dpr||1,1),t=o.getContext("webgl",{alpha:!0,antialias:!1,depth:!1,stencil:!1,premultipliedAlpha:!0,preserveDrawingBuffer:!1,powerPreference:"high-performance"});if(!t)return(w=a.onReady)==null||w.call(a),{resize(){},stop(){}};const e=ut(t,it,ct),n={uTime:t.getUniformLocation(e,"uTime"),uTilt:t.getUniformLocation(e,"uTilt"),uDist:t.getUniformLocation(e,"uDist"),uAspect:t.getUniformLocation(e,"uAspect"),uHalfH:t.getUniformLocation(e,"uHalfH"),uDotSize:t.getUniformLocation(e,"uDotSize"),uBlur:t.getUniformLocation(e,"uBlur"),uScatter:t.getUniformLocation(e,"uScatter"),uCore:t.getUniformLocation(e,"uCore"),uArms:t.getUniformLocation(e,"uArms"),uJetAmount:t.getUniformLocation(e,"uJetAmount"),uJetLen:t.getUniformLocation(e,"uJetLen"),uJetSpread:t.getUniformLocation(e,"uJetSpread"),uBase:t.getUniformLocation(e,"uBase"),uAccent:t.getUniformLocation(e,"uAccent")},p=t.getAttribLocation(e,"aSeed"),E=t.getAttribLocation(e,"aKind"),_=t.createBuffer(),B=t.createBuffer();let r=H("accretion-disc-03",a.params),x=r.jetAmount>0,C=0;const U=()=>{const l=Math.round(at+r.density*rt),i=st(l,x);t.bindBuffer(t.ARRAY_BUFFER,_),t.bufferData(t.ARRAY_BUFFER,i.seed,t.STATIC_DRAW),t.bindBuffer(t.ARRAY_BUFFER,B),t.bufferData(t.ARRAY_BUFFER,i.kind,t.STATIC_DRAW),C=i.count};U();const D=new Float32Array(R(r.baseColor)),O=new Float32Array(R(r.accentColor)),M=()=>({dotSize:et*r.dotSize/100,speed:r.speed,distance:r.distance,scatter:r.scatter/100,blur:ot*r.blur/100,tilt:r.tilt*Math.PI/180,core:r.core/100*v,arms:r.arms,jetAmount:r.jetAmount/100,jetLen:r.jetLength/100*v,jetSpread:r.jetSpread*Math.PI/180});let u=M();t.disable(t.DEPTH_TEST),t.enable(t.BLEND);let P=1,F=1;const y=(l,i,f)=>{const m=Math.min(f||c,1),d=Math.max(1,Math.round((l||1)*m)),s=Math.max(1,Math.round((i||1)*m));(o.width!==d||o.height!==s)&&(o.width=d,o.height=s),P=d,F=s,t.viewport(0,0,d,s)};y(a.width,a.height,c);let A=0,h=0,S=0,I=!1,g=!1,T=!1,z=0;const L=l=>{var s;if(g||(A=self.requestAnimationFrame(L),T))return;const i=h===0?0:Math.min(.05,Math.max(0,(l-h)/1e3));h=l;const f=u.speed/50;S=(S+i*f)%nt;const m=P/Math.max(F,1),d=F*.5;t.clearColor(0,0,0,0),t.clear(t.COLOR_BUFFER_BIT),t.blendFunc(t.ONE,t.ONE),t.useProgram(e),t.uniform1f(n.uTime,S),t.uniform1f(n.uTilt,u.tilt),t.uniform1f(n.uDist,u.distance),t.uniform1f(n.uAspect,m),t.uniform1f(n.uHalfH,d),t.uniform1f(n.uDotSize,u.dotSize),t.uniform1f(n.uBlur,u.blur),t.uniform1f(n.uScatter,u.scatter),t.uniform1f(n.uCore,u.core),t.uniform1f(n.uArms,u.arms),t.uniform1f(n.uJetAmount,u.jetAmount),t.uniform1f(n.uJetLen,u.jetLen),t.uniform1f(n.uJetSpread,u.jetSpread),t.uniform3fv(n.uBase,D),t.uniform3fv(n.uAccent,O),t.bindBuffer(t.ARRAY_BUFFER,_),t.enableVertexAttribArray(p),t.vertexAttribPointer(p,4,t.FLOAT,!1,0,0),t.bindBuffer(t.ARRAY_BUFFER,B),t.enableVertexAttribArray(E),t.vertexAttribPointer(E,1,t.FLOAT,!1,0,0),t.drawArrays(t.POINTS,0,C),I||(I=!0,(s=a.onReady)==null||s.call(a))};return A=self.requestAnimationFrame(L),{resize(l,i,f){y(l,i,f)},update(l){if(g)return;const i=H("accretion-disc-03",l),f=i.jetAmount>0,m=i.density!==r.density||f!==x;r=i,x=f,D.set(R(r.baseColor)),O.set(R(r.accentColor)),u=M(),m&&U()},setPlayback({paused:l=!1,restart:i=0}={}){T=!!l,i!==z&&(z=i,S=0,h=0),self.cancelAnimationFrame(A),T||(A=self.requestAnimationFrame(L))},stop(){g=!0,self.cancelAnimationFrame(A)}}}export{At as startAccretionDisc};
