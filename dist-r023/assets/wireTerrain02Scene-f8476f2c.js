import{hX as Rt}from"./index-9d3d3c64.js";import{f as Ot}from"./shaderHost-169652b3.js";import"./spline-3d2e1144.js";import"./three-01e9bd06.js";const St=60,xt=64,kt=4,gt=1.7,Gt=4.2,jt=58*Math.PI/180,qt=.02,Wt=.22,Zt=6.5*Math.PI/180,Vt=11*Math.PI/180,Xt=.8,Kt=2,et=Math.PI/180,yt=2,Qt=.28,$t=`
precision highp float;
attribute vec3 aP;
uniform float uCamZ;
uniform vec3 uCam;
uniform vec3 uR0;
uniform vec3 uR1;
uniform vec3 uR2;
uniform vec4 uProj;
uniform float uAmp;
uniform vec2 uNudge;
varying float vFog;
varying float vDist;
varying float vH;

float hash(vec2 c) {
    return fract(sin(dot(c, vec2(127.1, 311.7))) * 43758.5453);
}
float vnoise(vec2 p, float period) {
    vec2 i = floor(p);
    vec2 f = p - i;
    vec2 u = f * f * (3.0 - 2.0 * f);
    float z0 = mod(i.y, period);
    float z1 = mod(i.y + 1.0, period);
    float a = hash(vec2(i.x, z0));
    float b = hash(vec2(i.x + 1.0, z0));
    float c = hash(vec2(i.x, z1));
    float d = hash(vec2(i.x + 1.0, z1));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}
float height(float x, float z) {
    float n = vnoise(vec2(x, z) / 6.0, 10.0) * 0.6
            + vnoise(vec2(x, z) / 3.0, 20.0) * 0.27
            + vnoise(vec2(x, z) / 1.5, 40.0) * 0.13;
    float ax = abs(x);
    float side = smoothstep(3.0, 16.0, ax);
    return uAmp * (side * (pow(n, 1.6) * 2.1 + 0.55 * ax / 64.0) + 0.1 * (n - 0.5));
}

void main() {
    float relA = mod(aP.y - uCamZ + 10.0, 60.0) - 10.0;
    float zr = relA + aP.z;
    float h = height(aP.x, uCamZ + zr);
    vec3 q = vec3(aP.x - uCam.x, h - uCam.y, zr);
    vec3 v = vec3(dot(uR0, q), dot(uR1, q), dot(uR2, q));
    float dist = length(vec2(q.x * 0.55, zr));
    vDist = dist;
    vH = h / max(uAmp, 1e-3);
    vFog = 1.0 - smoothstep(14.0, 46.0, dist);
    gl_Position = vec4(v.x * uProj.x, v.y * uProj.y, uProj.z * v.z + uProj.w, v.z);
    gl_Position.xy += uNudge * v.z;
}
`,Jt=`
precision highp float;
uniform vec4 uColor;
uniform vec3 uPeak;
uniform float uSolid;
varying float vFog;
varying float vDist;
varying float vH;
void main() {
    float fillFog = 1.0 - smoothstep(41.0, 46.0, vDist);
    float a = uColor.a * mix(vFog, fillFog, uSolid);
    vec3 c = mix(uColor.rgb, uPeak, smoothstep(0.15, 1.4, vH) * (1.0 - uSolid));
    gl_FragColor = vec4(c, a);
}
`,to=`
attribute vec3 aP;
void main() { gl_Position = vec4(aP.xy, 0.0, 1.0); }
`,oo=`
precision highp float;
uniform vec2 uRes;
uniform vec3 uUp;
uniform vec2 uFocal;
uniform vec3 uSun;
uniform float uBandT;
uniform vec3 uBg;
uniform vec4 uAccent;
uniform vec3 uR0;
uniform vec3 uR1;
uniform vec3 uR2;
uniform float uStars;
uniform vec3 uLine;

float shash(vec2 c) {
    return fract(sin(dot(c, vec2(41.3, 289.1))) * 45758.5453);
}

void main() {
    vec2 p = gl_FragCoord.xy;
    vec2 ndc = p / uRes * 2.0 - 1.0;
    vec3 ray = vec3(ndc.x / uFocal.x, ndc.y / uFocal.y, 1.0);
    float worldY = dot(uUp, ray) / length(ray);
    float pxPerRad = uRes.y * 0.5 * uFocal.y;
    float above = clamp(worldY * pxPerRad + 0.5, 0.0, 1.0);

    vec3 col = uBg;
    col = mix(col, mix(uLine, uAccent.rgb, 0.3), exp(-abs(worldY) * 5.0) * 0.4);

    if (uStars > 0.0 && worldY > 0.0) {
        vec3 w = normalize(ray.x * uR0 + ray.y * uR1 + ray.z * uR2);
        vec2 sp = vec2(atan(w.x, w.z), asin(clamp(w.y, -1.0, 1.0))) * 120.0;
        vec2 id = floor(sp);
        float h = shash(id);
        if (h < uStars * 0.3) {
            vec2 o = vec2(shash(id + 7.1), shash(id + 3.3)) - 0.5;
            float d = length(fract(sp) - 0.5 - o * 0.6);
            float tw = 0.7 + 0.3 * sin(uBandT * 25.0 + h * 60.0);
            float star = exp(-d * d / 0.006) * tw * smoothstep(0.02, 0.2, w.y);
            col += vec3(star) * (0.4 + 0.6 * shash(id + 1.7));
        }
    }

    float R = max(uSun.z, 1.0);
    vec2 dv = p - uSun.xy;
    float d = length(dv);
    float halo = exp(-max(d - R, 0.0) / (R * 0.9)) * 0.16;
    col = mix(col, uAccent.rgb, halo * uAccent.a * (0.35 + 0.65 * above));

    float disc = clamp(R - d + 0.5, 0.0, 1.0);
    float yy = (uSun.y - p.y) / R;
    float period = max(R * 0.11, 3.0);
    float s = fract((uSun.y - p.y) / period + uBandT) * period;
    float cut = clamp((yy + 0.3) * 0.5, 0.0, 0.8) * period;
    float band = yy > -0.3 ? clamp(s - cut + 0.5, 0.0, 1.0) : 1.0;
    vec3 sunTop = mix(uAccent.rgb, vec3(1.0, 0.93, 0.78), 0.32);
    vec3 sunCol = mix(sunTop, uAccent.rgb * 0.9, clamp(yy * 0.5 + 0.5, 0.0, 1.0));
    col = mix(col, sunCol, disc * band * uAccent.a);

    gl_FragColor = vec4(col, 1.0);
}
`;function at(o,r){const t=String(o||"").trim(),e=/^#([0-9a-fA-F]{6})([0-9a-fA-F]{2})?$/.exec(t);if(e){const a=parseInt(e[1],16),n=e[2]?parseInt(e[2],16)/255:1;return[a>>16&255,a>>8&255,a&255,n]}return r.slice()}function Ft(o,r,t){const e=o.createShader(r);if(o.shaderSource(e,t),o.compileShader(e),!o.getShaderParameter(e,o.COMPILE_STATUS)){const a=o.getShaderInfoLog(e);throw o.deleteShader(e),new Error(a||"shader")}return e}function Lt(o,r,t){const e=o.createProgram(),a=Ft(o,o.VERTEX_SHADER,r),n=Ft(o,o.FRAGMENT_SHADER,t);if(o.attachShader(e,a),o.attachShader(e,n),o.bindAttribLocation(e,0,"aP"),o.linkProgram(e),o.deleteShader(a),o.deleteShader(n),!o.getProgramParameter(e,o.LINK_STATUS))throw new Error(o.getProgramInfoLog(e)||"link");return e}function eo(o){const r=St/o,t=Math.max(2,2*Math.round(xt/r)),e=new Float32Array(t*o*18),a=new Float32Array(t*o*12);let n=0,f=0;for(let y=0;y<o;y++){const u=y*r;for(let F=0;F<t;F++){const h=-xt+(F+.5)*r,R=h+r;e.set([h,u,0,R,u,0,R,u,r,h,u,0,R,u,r,h,u,r],n),n+=18,a.set([h,u,0,R,u,0,h,u,0,h,u,r],f),f+=12}}return{tris:e,lines:a}}function co(o,r={}){const t=o.getContext("webgl",{antialias:!0,alpha:!1,depth:!0});if(!t)throw new Error("webgl");const e=Lt(t,$t,Jt),a=Lt(t,to,oo),n={camZ:t.getUniformLocation(e,"uCamZ"),cam:t.getUniformLocation(e,"uCam"),r0:t.getUniformLocation(e,"uR0"),r1:t.getUniformLocation(e,"uR1"),r2:t.getUniformLocation(e,"uR2"),proj:t.getUniformLocation(e,"uProj"),amp:t.getUniformLocation(e,"uAmp"),nudge:t.getUniformLocation(e,"uNudge"),color:t.getUniformLocation(e,"uColor"),peak:t.getUniformLocation(e,"uPeak"),solid:t.getUniformLocation(e,"uSolid")},f={res:t.getUniformLocation(a,"uRes"),up:t.getUniformLocation(a,"uUp"),focal:t.getUniformLocation(a,"uFocal"),sun:t.getUniformLocation(a,"uSun"),bandT:t.getUniformLocation(a,"uBandT"),bg:t.getUniformLocation(a,"uBg"),accent:t.getUniformLocation(a,"uAccent"),r0:t.getUniformLocation(a,"uR0"),r1:t.getUniformLocation(a,"uR1"),r2:t.getUniformLocation(a,"uR2"),stars:t.getUniformLocation(a,"uStars"),line:t.getUniformLocation(a,"uLine")},y=t.createBuffer();t.bindBuffer(t.ARRAY_BUFFER,y),t.bufferData(t.ARRAY_BUFFER,new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),t.STATIC_DRAW);const u=t.createBuffer(),F=t.createBuffer();let h=0,R=0,nt=-1;t.enableVertexAttribArray(0),t.depthFunc(t.LEQUAL),t.blendFunc(t.SRC_ALPHA,t.ONE_MINUS_SRC_ALPHA);let m=Rt("wire-terrain-02",r.params),k=1,G=1,C=1;const d={nx:0,ny:0,active:!1,presence:0},c={yaw:0,roll:0,lift:0,init:!1};let I=0,L=0,U=0,z=-1,j=!1,q=!1,rt=0,it=!1;const ct=(l,i,s)=>{k=Math.max(1,l||1),G=Math.max(1,i||1);const x=Ot(l,i);C=Math.min(Kt,Math.max(1,s||x.dpr||1));const S=Math.max(1,Math.round(k*C)),H=Math.max(1,Math.round(G*C));(o.width!==S||o.height!==H)&&(o.width=S,o.height=H)};ct(r.width,r.height,r.dpr);const W=l=>{var At;if(j||(U=self.requestAnimationFrame(W),q))return;const i=at(m.background,[11,4,32,1]),s=at(m.lineColor,[255,43,214,1]),x=at(m.accentColor,[255,178,63,1]),S=Math.max(10,Math.min(120,Math.round(m.density))),H=Math.max(0,m.speed),Pt=Math.max(0,m.relief)/100,st=Math.max(0,m.sunSize)/100,bt=Math.max(.1,m.cameraHeight/100)*gt,Z=Math.max(0,m.hover)/100,Et=Math.max(0,Math.min(100,m.stars))/100,_t=m.cursor!==!1;if(S!==nt){nt=S;const w=eo(S);t.bindBuffer(t.ARRAY_BUFFER,u),t.bufferData(t.ARRAY_BUFFER,w.tris,t.STATIC_DRAW),h=w.tris.length/3,t.bindBuffer(t.ARRAY_BUFFER,F),t.bufferData(t.ARRAY_BUFFER,w.lines,t.STATIC_DRAW),R=w.lines.length/3}const N=z<0?0:Math.min(.05,Math.max(0,(l-z)/1e3));z=l;const ft=H/50;I=(I+N*ft*kt)%St,L+=N*ft;const Mt=1-Math.exp(-N*3),Tt=_t&&d.active?1:0;d.presence+=(Tt-d.presence)*Mt,!d.active&&d.presence<.002&&(d.presence=0);const P=d.presence*Math.min(1,Z),wt=(Math.sin(L*.21)*3+Math.sin(L*.13+2)*1.5)*et,Ut=Math.sin(L*.17+1)*1.8*et,Bt=Math.sin(L*.11)*.12,V=wt*(1-P)+d.nx*Vt*Z*P,ut=Bt*(1-P)+-d.ny*Xt*Z*P,lt=Ut*(1-P)-V*.55*P;c.init||(c.yaw=V,c.roll=lt,c.lift=ut,c.init=!0);const X=1-Math.exp(-N*2.5);c.yaw+=(V-c.yaw)*X,c.roll+=(lt-c.roll)*X,c.lift+=(ut-c.lift)*X;const mt=Math.max(.35,bt*(1+c.lift)),dt=Zt+(mt/gt-1)*2.2*et,K=Math.cos(c.yaw),Q=Math.sin(c.yaw),$=Math.cos(dt),J=Math.sin(dt),b=Math.cos(c.roll),E=Math.sin(c.roll),_=[K,0,-Q],M=[J*Q,$,J*K],Ct=[$*Q,-J,$*K],v=[b*_[0]-E*M[0],b*_[1]-E*M[1],b*_[2]-E*M[2]],p=[E*_[0]+b*M[0],E*_[1]+b*M[1],E*_[2]+b*M[2]],A=Ct,It=k/Math.max(1,G),D=1/Math.tan(jt/2),tt=D/It,Y=.05,O=200,zt=(O+Y)/(O-Y),Ht=-2*O*Y/(O-Y),g=[0,qt,1],ot=[v[0]*g[0]+v[1]*g[1]+v[2]*g[2],p[0]*g[0]+p[1]*g[1]+p[2]*g[2],A[0]*g[0]+A[1]*g[1]+A[2]*g[2]],ht=Math.max(.001,ot[2]),B=o.width,T=o.height,Nt=(ot[0]/ht*tt*.5+.5)*B,Dt=(ot[1]/ht*D*.5+.5)*T;t.viewport(0,0,B,T),t.clearColor(i[0]/255,i[1]/255,i[2]/255,1),t.depthMask(!0),t.clear(t.COLOR_BUFFER_BIT|t.DEPTH_BUFFER_BIT),t.disable(t.DEPTH_TEST),t.disable(t.BLEND),t.useProgram(a),t.bindBuffer(t.ARRAY_BUFFER,y),t.vertexAttribPointer(0,3,t.FLOAT,!1,0,0),t.uniform2f(f.res,B,T),t.uniform3f(f.up,v[1],p[1],A[1]),t.uniform2f(f.focal,tt,D),t.uniform3f(f.sun,Nt,Dt,Wt*st*T),t.uniform1f(f.bandT,L*.12),t.uniform3f(f.bg,i[0]/255,i[1]/255,i[2]/255),t.uniform4f(f.accent,x[0]/255,x[1]/255,x[2]/255,st>0?x[3]:0),t.uniform3f(f.r0,v[0],v[1],v[2]),t.uniform3f(f.r1,p[0],p[1],p[2]),t.uniform3f(f.r2,A[0],A[1],A[2]),t.uniform1f(f.stars,Et),t.uniform3f(f.line,s[0]/255,s[1]/255,s[2]/255),t.drawArrays(t.TRIANGLES,0,3),t.useProgram(e),t.uniform1f(n.camZ,I),t.uniform3f(n.cam,0,mt,0),t.uniform3f(n.r0,v[0],v[1],v[2]),t.uniform3f(n.r1,p[0],p[1],p[2]),t.uniform3f(n.r2,A[0],A[1],A[2]),t.uniform4f(n.proj,tt,D,zt,Ht),t.uniform1f(n.amp,Gt*Pt),t.uniform3f(n.peak,x[0]/255,x[1]/255,x[2]/255),t.enable(t.DEPTH_TEST),t.enable(t.BLEND),t.depthMask(!0),t.enable(t.POLYGON_OFFSET_FILL),t.polygonOffset(1,1),t.uniform2f(n.nudge,0,0),t.uniform1f(n.solid,1),t.uniform4f(n.color,i[0]/255,i[1]/255,i[2]/255,1),t.bindBuffer(t.ARRAY_BUFFER,u),t.vertexAttribPointer(0,3,t.FLOAT,!1,0,0),t.drawArrays(t.TRIANGLES,0,h),t.disable(t.POLYGON_OFFSET_FILL),t.depthMask(!1),t.uniform1f(n.solid,0),t.uniform4f(n.color,s[0]/255,s[1]/255,s[2]/255,s[3]),t.bindBuffer(t.ARRAY_BUFFER,F),t.vertexAttribPointer(0,3,t.FLOAT,!1,0,0),t.drawArrays(t.LINES,0,R),C>1.25&&(t.uniform2f(n.nudge,2/B,2/T),t.drawArrays(t.LINES,0,R)),t.blendFunc(t.SRC_ALPHA,t.ONE),t.uniform4f(n.color,s[0]/255,s[1]/255,s[2]/255,s[3]*Qt);const vt=yt*2/B,pt=yt*2/T;for(const[w,Yt]of[[vt,0],[-vt,0],[0,pt],[0,-pt]])t.uniform2f(n.nudge,w,Yt),t.drawArrays(t.LINES,0,R);t.uniform2f(n.nudge,0,0),t.blendFunc(t.SRC_ALPHA,t.ONE_MINUS_SRC_ALPHA),t.depthMask(!0),it||(it=!0,(At=r.onReady)==null||At.call(r))};return U=self.requestAnimationFrame(W),{resize(l,i,s){ct(l,i,s)},update(l){j||(m=Rt("wire-terrain-02",l))},setPointer({x:l=.5,y:i=.5,active:s=!1}={}){d.nx=Math.max(-1,Math.min(1,l*2-1)),d.ny=Math.max(-1,Math.min(1,i*2-1)),d.active=!!s},setPlayback({paused:l=!1,restart:i=0}={}){q=!!l,i!==rt&&(rt=i,I=0,L=0,z=-1,c.init=!1),self.cancelAnimationFrame(U),q||(U=self.requestAnimationFrame(W))},stop(){j=!0,self.cancelAnimationFrame(U),t.deleteBuffer(y),t.deleteBuffer(u),t.deleteBuffer(F),t.deleteProgram(e),t.deleteProgram(a)}}}export{co as startWireTerrain02};
