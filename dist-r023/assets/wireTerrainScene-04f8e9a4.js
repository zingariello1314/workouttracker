import{hX as vt}from"./index-9d3d3c64.js";import{f as zt}from"./shaderHost-169652b3.js";import"./spline-3d2e1144.js";import"./three-01e9bd06.js";const Ft=60,At=64,Nt=4,Rt=1.7,Dt=4.2,Yt=58*Math.PI/180,Ot=.02,Ht=.22,kt=6.5*Math.PI/180,Gt=11*Math.PI/180,jt=.8,qt=2,ot=Math.PI/180,Zt=`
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
    vFog = 1.0 - smoothstep(14.0, 46.0, dist);
    gl_Position = vec4(v.x * uProj.x, v.y * uProj.y, uProj.z * v.z + uProj.w, v.z);
    gl_Position.xy += uNudge * v.z;
}
`,Vt=`
precision highp float;
uniform vec4 uColor;
uniform float uSolid;
varying float vFog;
varying float vDist;
void main() {
    float fillFog = 1.0 - smoothstep(41.0, 46.0, vDist);
    float a = uColor.a * mix(vFog, fillFog, uSolid);
    gl_FragColor = vec4(uColor.rgb, a);
}
`,Wt=`
attribute vec3 aP;
void main() { gl_Position = vec4(aP.xy, 0.0, 1.0); }
`,Xt=`
precision highp float;
uniform vec2 uRes;
uniform vec3 uUp;
uniform vec2 uFocal;
uniform vec3 uSun;
uniform float uBandT;
uniform vec3 uBg;
uniform vec4 uAccent;

void main() {
    vec2 p = gl_FragCoord.xy;
    vec2 ndc = p / uRes * 2.0 - 1.0;
    vec3 ray = vec3(ndc.x / uFocal.x, ndc.y / uFocal.y, 1.0);
    float worldY = dot(uUp, ray) / length(ray);
    float pxPerRad = uRes.y * 0.5 * uFocal.y;
    float above = clamp(worldY * pxPerRad + 0.5, 0.0, 1.0);

    vec3 col = uBg;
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
`;function at(e,r){const t=String(e||"").trim(),o=/^#([0-9a-fA-F]{6})([0-9a-fA-F]{2})?$/.exec(t);if(o){const n=parseInt(o[1],16),u=o[2]?parseInt(o[2],16)/255:1;return[n>>16&255,n>>8&255,n&255,u]}const a=/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)$/i.exec(t);return a?[Number(a[1]),Number(a[2]),Number(a[3]),a[4]==null?1:Number(a[4])]:r.slice()}function xt(e,r,t){const o=e.createShader(r);if(e.shaderSource(o,t),e.compileShader(o),!e.getShaderParameter(o,e.COMPILE_STATUS)){const a=e.getShaderInfoLog(o);throw e.deleteShader(o),new Error(a||"shader")}return o}function gt(e,r,t){const o=e.createProgram(),a=xt(e,e.VERTEX_SHADER,r),n=xt(e,e.FRAGMENT_SHADER,t);if(e.attachShader(o,a),e.attachShader(o,n),e.bindAttribLocation(o,0,"aP"),e.linkProgram(o),e.deleteShader(a),e.deleteShader(n),!e.getProgramParameter(o,e.LINK_STATUS))throw new Error(e.getProgramInfoLog(o)||"link");return o}function Kt(e){const r=Ft/e,t=Math.max(2,2*Math.round(At/r)),o=new Float32Array(t*e*18),a=new Float32Array(t*e*12);let n=0,u=0;for(let A=0;A<e;A++){const s=A*r;for(let R=0;R<t;R++){const d=-At+(R+.5)*r,v=d+r;o.set([d,s,0,v,s,0,v,s,r,d,s,0,v,s,r,d,s,r],n),n+=18,a.set([d,s,0,v,s,0,d,s,0,d,s,r],u),u+=12}}return{tris:o,lines:a}}function ee(e,r={}){const t=e.getContext("webgl",{antialias:!0,alpha:!1,depth:!0});if(!t)throw new Error("webgl");const o=gt(t,Zt,Vt),a=gt(t,Wt,Xt),n={camZ:t.getUniformLocation(o,"uCamZ"),cam:t.getUniformLocation(o,"uCam"),r0:t.getUniformLocation(o,"uR0"),r1:t.getUniformLocation(o,"uR1"),r2:t.getUniformLocation(o,"uR2"),proj:t.getUniformLocation(o,"uProj"),amp:t.getUniformLocation(o,"uAmp"),nudge:t.getUniformLocation(o,"uNudge"),color:t.getUniformLocation(o,"uColor"),solid:t.getUniformLocation(o,"uSolid")},u={res:t.getUniformLocation(a,"uRes"),up:t.getUniformLocation(a,"uUp"),focal:t.getUniformLocation(a,"uFocal"),sun:t.getUniformLocation(a,"uSun"),bandT:t.getUniformLocation(a,"uBandT"),bg:t.getUniformLocation(a,"uBg"),accent:t.getUniformLocation(a,"uAccent")},A=t.createBuffer();t.bindBuffer(t.ARRAY_BUFFER,A),t.bufferData(t.ARRAY_BUFFER,new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),t.STATIC_DRAW);const s=t.createBuffer(),R=t.createBuffer();let d=0,v=0,nt=-1;t.enableVertexAttribArray(0),t.depthFunc(t.LEQUAL),t.blendFunc(t.SRC_ALPHA,t.ONE_MINUS_SRC_ALPHA);let m=vt("wire-terrain",r.params),k=1,G=1,U=1;const l={nx:0,ny:0,active:!1,presence:0},c={yaw:0,roll:0,lift:0,init:!1};let w=0,x=0,L=0,C=-1,j=!1,q=!1,rt=0,it=!1;const ct=(f,i,h)=>{k=Math.max(1,f||1),G=Math.max(1,i||1);const b=zt(f,i);U=Math.min(qt,Math.max(1,h||b.dpr||1));const E=Math.max(1,Math.round(k*U)),I=Math.max(1,Math.round(G*U));(e.width!==E||e.height!==I)&&(e.width=E,e.height=I)};ct(r.width,r.height,r.dpr);const Z=f=>{var pt;if(j||(L=self.requestAnimationFrame(Z),q))return;const i=at(m.background,[0,0,0,1]),h=at(m.lineColor,[177,43,0,1]),b=at(m.accentColor,[255,60,0,1]),E=Math.max(10,Math.min(120,Math.round(m.density))),I=Math.max(0,m.speed),yt=Math.max(0,m.relief)/100,st=Math.max(0,m.sunSize)/100,bt=Math.max(.1,m.cameraHeight/100)*Rt,V=Math.max(0,m.hover)/100,Et=m.cursor!==!1;if(E!==nt){nt=E;const H=Kt(E);t.bindBuffer(t.ARRAY_BUFFER,s),t.bufferData(t.ARRAY_BUFFER,H.tris,t.STATIC_DRAW),d=H.tris.length/3,t.bindBuffer(t.ARRAY_BUFFER,R),t.bufferData(t.ARRAY_BUFFER,H.lines,t.STATIC_DRAW),v=H.lines.length/3}const z=C<0?0:Math.min(.05,Math.max(0,(f-C)/1e3));C=f;const ft=I/50;w=(w+z*ft*Nt)%Ft,x+=z*ft;const St=1-Math.exp(-z*3),Mt=Et&&l.active?1:0;l.presence+=(Mt-l.presence)*St,!l.active&&l.presence<.002&&(l.presence=0);const S=l.presence*Math.min(1,V),Pt=(Math.sin(x*.21)*3+Math.sin(x*.13+2)*1.5)*ot,Tt=Math.sin(x*.17+1)*1.8*ot,_t=Math.sin(x*.11)*.12,W=Pt*(1-S)+l.nx*Gt*V*S,ut=_t*(1-S)+-l.ny*jt*V*S,lt=Tt*(1-S)-W*.55*S;c.init||(c.yaw=W,c.roll=lt,c.lift=ut,c.init=!0);const X=1-Math.exp(-z*2.5);c.yaw+=(W-c.yaw)*X,c.roll+=(lt-c.roll)*X,c.lift+=(ut-c.lift)*X;const mt=Math.max(.35,bt*(1+c.lift)),dt=kt+(mt/Rt-1)*2.2*ot,K=Math.cos(c.yaw),$=Math.sin(c.yaw),Q=Math.cos(dt),J=Math.sin(dt),M=Math.cos(c.roll),P=Math.sin(c.roll),T=[K,0,-$],_=[J*$,Q,J*K],Lt=[Q*$,-J,Q*K],g=[M*T[0]-P*_[0],M*T[1]-P*_[1],M*T[2]-P*_[2]],F=[P*T[0]+M*_[0],P*T[1]+M*_[1],P*T[2]+M*_[2]],y=Lt,Bt=k/Math.max(1,G),N=1/Math.tan(Yt/2),tt=N/Bt,D=.05,Y=200,Ut=(Y+D)/(Y-D),wt=-2*Y*D/(Y-D),p=[0,Ot,1],et=[g[0]*p[0]+g[1]*p[1]+g[2]*p[2],F[0]*p[0]+F[1]*p[1]+F[2]*p[2],y[0]*p[0]+y[1]*p[1]+y[2]*p[2]],ht=Math.max(.001,et[2]),O=e.width,B=e.height,Ct=(et[0]/ht*tt*.5+.5)*O,It=(et[1]/ht*N*.5+.5)*B;t.viewport(0,0,O,B),t.clearColor(i[0]/255,i[1]/255,i[2]/255,1),t.depthMask(!0),t.clear(t.COLOR_BUFFER_BIT|t.DEPTH_BUFFER_BIT),t.disable(t.DEPTH_TEST),t.disable(t.BLEND),t.useProgram(a),t.bindBuffer(t.ARRAY_BUFFER,A),t.vertexAttribPointer(0,3,t.FLOAT,!1,0,0),t.uniform2f(u.res,O,B),t.uniform3f(u.up,g[1],F[1],y[1]),t.uniform2f(u.focal,tt,N),t.uniform3f(u.sun,Ct,It,Ht*st*B),t.uniform1f(u.bandT,x*.12),t.uniform3f(u.bg,i[0]/255,i[1]/255,i[2]/255),t.uniform4f(u.accent,b[0]/255,b[1]/255,b[2]/255,st>0?b[3]:0),t.drawArrays(t.TRIANGLES,0,3),t.useProgram(o),t.uniform1f(n.camZ,w),t.uniform3f(n.cam,0,mt,0),t.uniform3f(n.r0,g[0],g[1],g[2]),t.uniform3f(n.r1,F[0],F[1],F[2]),t.uniform3f(n.r2,y[0],y[1],y[2]),t.uniform4f(n.proj,tt,N,Ut,wt),t.uniform1f(n.amp,Dt*yt),t.enable(t.DEPTH_TEST),t.enable(t.BLEND),t.depthMask(!0),t.enable(t.POLYGON_OFFSET_FILL),t.polygonOffset(1,1),t.uniform2f(n.nudge,0,0),t.uniform1f(n.solid,1),t.uniform4f(n.color,i[0]/255,i[1]/255,i[2]/255,1),t.bindBuffer(t.ARRAY_BUFFER,s),t.vertexAttribPointer(0,3,t.FLOAT,!1,0,0),t.drawArrays(t.TRIANGLES,0,d),t.disable(t.POLYGON_OFFSET_FILL),t.depthMask(!1),t.uniform1f(n.solid,0),t.uniform4f(n.color,h[0]/255,h[1]/255,h[2]/255,h[3]),t.bindBuffer(t.ARRAY_BUFFER,R),t.vertexAttribPointer(0,3,t.FLOAT,!1,0,0),t.drawArrays(t.LINES,0,v),U>1.25&&(t.uniform2f(n.nudge,2/O,2/B),t.drawArrays(t.LINES,0,v)),t.depthMask(!0),it||(it=!0,(pt=r.onReady)==null||pt.call(r))};return L=self.requestAnimationFrame(Z),{resize(f,i,h){ct(f,i,h)},update(f){j||(m=vt("wire-terrain",f))},setPointer({x:f=.5,y:i=.5,active:h=!1}={}){l.nx=Math.max(-1,Math.min(1,f*2-1)),l.ny=Math.max(-1,Math.min(1,i*2-1)),l.active=!!h},setPlayback({paused:f=!1,restart:i=0}={}){q=!!f,i!==rt&&(rt=i,w=0,x=0,C=-1,c.init=!1),self.cancelAnimationFrame(L),q||(L=self.requestAnimationFrame(Z))},stop(){j=!0,self.cancelAnimationFrame(L),t.deleteBuffer(A),t.deleteBuffer(s),t.deleteBuffer(R),t.deleteProgram(o),t.deleteProgram(a)}}}export{ee as startWireTerrain};
