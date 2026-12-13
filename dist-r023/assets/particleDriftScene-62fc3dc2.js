import{hX as bt}from"./index-9d3d3c64.js";import{f as gt}from"./shaderHost-169652b3.js";import"./spline-3d2e1144.js";import"./three-01e9bd06.js";const ht=2,p=8e3,x=20,Et=`
precision highp float;
attribute vec2  a_p0;
attribute vec2  a_p1;
attribute vec2  a_corner;
attribute vec3  a_shade;
uniform vec2  uSize;
varying float v_alpha;
varying float v_mix;
varying float v_off;
varying float v_half;
void main(){
  vec2 d = a_p1 - a_p0;
  float len = max(length(d), 1e-5);
  vec2 nrm = vec2(-d.y, d.x) / len;
  float half_ = max(a_shade.z * 0.5, 0.35);
  float ext = half_ + 0.75;
  vec2 p = mix(a_p0, a_p1, a_corner.x);
  p += nrm * a_corner.y * ext;
  v_alpha = a_shade.x;
  v_mix = a_shade.y;
  v_off = a_corner.y * ext;
  v_half = half_;
  gl_Position = vec4(p.x / uSize.x * 2.0 - 1.0, 1.0 - p.y / uSize.y * 2.0, 0.0, 1.0);
}
`,St=`
precision mediump float;
uniform vec3 uBase, uAccent;
varying float v_alpha;
varying float v_mix;
varying float v_off;
varying float v_half;
void main(){
  float cov = clamp((v_half - abs(v_off)) / 0.75 + 0.5, 0.0, 1.0);
  float a = v_alpha * cov;
  vec3 col = mix(uBase, uAccent, v_mix);
  gl_FragColor = vec4(col * a, a);
}
`,Dt=`
precision highp float;
attribute vec2  a_pos;
attribute float a_lit;
uniform vec2  uSize;
uniform float uDpr, uDot;
varying float v_lit;
void main(){
  gl_PointSize = max(1.0, uDot * uDpr);
  v_lit = a_lit;
  gl_Position = vec4(a_pos.x / uSize.x * 2.0 - 1.0, 1.0 - a_pos.y / uSize.y * 2.0, 0.0, 1.0);
}
`,Pt=`
precision mediump float;
uniform vec3  uBase, uAccent;
uniform float uRestAlpha;
varying float v_lit;
void main(){
  float d = length(gl_PointCoord - 0.5) * 2.0;
  float disc = 1.0 - smoothstep(0.72, 1.0, d);
  vec3 col = mix(uBase, uAccent, v_lit);
  float a = disc * mix(uRestAlpha, 1.0, v_lit);
  if (a <= 0.004) discard;
  gl_FragColor = vec4(col * a, a);
}
`,$=[[0,-1],[1,-1],[1,1],[0,-1],[1,1],[0,1]];function _t(a,f,t){const r=a.createShader(f);if(a.shaderSource(r,t),a.compileShader(r),!a.getShaderParameter(r,a.COMPILE_STATUS)){const h=a.getShaderInfoLog(r);throw a.deleteShader(r),new Error(h||"shader")}return r}function dt(a,f,t){const r=a.createProgram();if(a.attachShader(r,_t(a,a.VERTEX_SHADER,f)),a.attachShader(r,_t(a,a.FRAGMENT_SHADER,t)),a.linkProgram(r),!a.getProgramParameter(r,a.LINK_STATUS))throw new Error(a.getProgramInfoLog(r)||"link");return r}function Rt(a,f){const t=String(a||"").trim();if(t.charAt(0)==="#"){let r=t.slice(1);if((r.length===3||r.length===4)&&(r=r[0]+r[0]+r[1]+r[1]+r[2]+r[2]),r.length>=6){const h=parseInt(r.slice(0,2),16),D=parseInt(r.slice(2,4),16),_=parseInt(r.slice(4,6),16);if(!Number.isNaN(h)&&!Number.isNaN(D)&&!Number.isNaN(_))return[h/255,D/255,_/255]}return f.slice()}return f.slice()}function Lt(a){let f=a>>>0;return function(){f+=1831565813;let t=f;return t=Math.imul(t^t>>>15,t|1),t^=t+Math.imul(t^t>>>7,t|61),((t^t>>>14)>>>0)/4294967296}}function Ut(a,f={}){const t=a.getContext("webgl",{alpha:!0,antialias:!1,depth:!1,premultipliedAlpha:!0});if(!t)throw new Error("webgl");const r=dt(t,Et,St),h=dt(t,Dt,Pt),D=new Map,_=(o,i)=>{const l=(o===r?"L:":"D:")+i;return D.has(l)||D.set(l,t.getUniformLocation(o,i)),D.get(l)},T=new Float32Array(p*6*2),I=new Float32Array(p*6*2),q=new Float32Array(p*6*2),M=new Float32Array(p*6*3);for(let o=0;o<p;o++)for(let i=0;i<6;i++){const l=(o*6+i)*2;q[l]=$[i][0],q[l+1]=$[i][1]}const tt=t.createBuffer(),et=t.createBuffer(),rt=t.createBuffer(),at=t.createBuffer();t.bindBuffer(t.ARRAY_BUFFER,tt),t.bufferData(t.ARRAY_BUFFER,T.byteLength,t.DYNAMIC_DRAW),t.bindBuffer(t.ARRAY_BUFFER,et),t.bufferData(t.ARRAY_BUFFER,I.byteLength,t.DYNAMIC_DRAW),t.bindBuffer(t.ARRAY_BUFFER,rt),t.bufferData(t.ARRAY_BUFFER,q,t.STATIC_DRAW),t.bindBuffer(t.ARRAY_BUFFER,at),t.bufferData(t.ARRAY_BUFFER,M.byteLength,t.DYNAMIC_DRAW);const B=Lt(20260824);let g=0,c=new Float32Array(0),u=new Float32Array(0),C=new Float32Array(0),w=new Float32Array(0),O=new Float32Array(0);const ot=t.createBuffer(),it=t.createBuffer(),mt=(o,i,l)=>{g=o,c=new Float32Array(o),u=new Float32Array(o),C=new Float32Array(o),w=new Float32Array(o*2),O=new Float32Array(o);for(let y=0;y<o;y++)c[y]=B()*i,u[y]=B()*l,C[y]=(B()*.4+.1)*60;t.bindBuffer(t.ARRAY_BUFFER,ot),t.bufferData(t.ARRAY_BUFFER,w.byteLength,t.DYNAMIC_DRAW),t.bindBuffer(t.ARRAY_BUFFER,it),t.bufferData(t.ARRAY_BUFFER,O.byteLength,t.DYNAMIC_DRAW)};let d=bt("particle-drift",f.params),A=Math.max(1,f.width||1),b=Math.max(1,f.height||1),V=Math.min(ht,Math.max(1,f.dpr||1));const R={x:-1e4,y:-1e4,active:!1};let N=0,z=0,X=-1,k=0,W=0,K=!1,j=!1,nt=0,ft=!1;const st=(o,i,l)=>{A=Math.max(1,o||1),b=Math.max(1,i||1);const y=gt(o,i);V=Math.min(ht,Math.max(1,l||y.dpr||1));const Y=Math.max(1,Math.round(A*V)),E=Math.max(1,Math.round(b*V));(a.width!==Y||a.height!==E)&&(a.width=Y,a.height=E)};st(f.width,f.height,f.dpr);const J=o=>{var At;if(K||(N=self.requestAnimationFrame(J),j))return;const i=z?Math.min(.05,(o-z)/1e3):0;z=o;const l=Math.round(d.density),y=d.speed/50,Y=d.hover/100,E=d.linkDistance,lt=d.linkThickness,Ft=d.cursor!==!1,yt=a.width,vt=a.height;if(t.viewport(0,0,yt,vt),l!==X&&(mt(l,A,b),X=l,k=A,W=b),A!==k||b!==W){const e=A/Math.max(k||A,1),n=b/Math.max(W||b,1);for(let s=0;s<g;s++)c[s]*=e,u[s]*=n;k=A,W=b}const Q=Ft&&Y>0&&R.active?180:0,ct=d.direction*Math.PI/180,pt=Math.sin(ct),xt=Math.cos(ct);let v=0;const ut=(e,n,s,m,F,S,G,Bt)=>{if(!(v>=p)){for(let U=0;U<6;U++){const H=(v*6+U)*2,Z=(v*6+U)*3;T[H]=e,T[H+1]=n,I[H]=s,I[H+1]=m,M[Z]=$[U][0]===0?F:S,M[Z+1]=G,M[Z+2]=Bt}v+=1}};for(let e=0;e<g;e++){c[e]+=C[e]*pt*i*y,u[e]+=C[e]*xt*i*y,c[e]<-x?(c[e]=A+x,u[e]=B()*b):c[e]>A+x&&(c[e]=-x,u[e]=B()*b),u[e]<-x?(u[e]=b+x,c[e]=B()*A):u[e]>b+x&&(u[e]=-x,c[e]=B()*A);const n=R.x-c[e],s=R.y-u[e],m=Math.sqrt(n*n+s*s),F=Q>0&&m<Q?1:0;if(F===1){const S=.5*(1-m/Q)*Y;ut(c[e],u[e],R.x,R.y,S,S,1,lt)}w[e*2]=c[e],w[e*2+1]=u[e],O[e]=F}if(E>0){const e=E*E;for(let n=0;n<g&&v<p;n++)for(let s=n+1;s<g&&v<p;s++){const m=c[n]-c[s],F=u[n]-u[s],S=m*m+F*F;if(S>=e)continue;const G=.15*(1-Math.sqrt(S)/E);ut(c[n],u[n],c[s],u[s],G,G,0,lt)}}t.clearColor(0,0,0,0),t.clear(t.COLOR_BUFFER_BIT),t.disable(t.DEPTH_TEST),t.enable(t.BLEND),t.blendFunc(t.ONE,t.ONE_MINUS_SRC_ALPHA);const P=Rt(d.baseColor,[1,1,1]),L=Rt(d.accentColor,[.992,.992,0]);if(v>0){t.useProgram(r);const e=v*6;t.bindBuffer(t.ARRAY_BUFFER,tt),t.bufferSubData(t.ARRAY_BUFFER,0,T.subarray(0,e*2));const n=t.getAttribLocation(r,"a_p0");t.enableVertexAttribArray(n),t.vertexAttribPointer(n,2,t.FLOAT,!1,0,0),t.bindBuffer(t.ARRAY_BUFFER,et),t.bufferSubData(t.ARRAY_BUFFER,0,I.subarray(0,e*2));const s=t.getAttribLocation(r,"a_p1");t.enableVertexAttribArray(s),t.vertexAttribPointer(s,2,t.FLOAT,!1,0,0),t.bindBuffer(t.ARRAY_BUFFER,rt);const m=t.getAttribLocation(r,"a_corner");t.enableVertexAttribArray(m),t.vertexAttribPointer(m,2,t.FLOAT,!1,0,0),t.bindBuffer(t.ARRAY_BUFFER,at),t.bufferSubData(t.ARRAY_BUFFER,0,M.subarray(0,e*3));const F=t.getAttribLocation(r,"a_shade");t.enableVertexAttribArray(F),t.vertexAttribPointer(F,3,t.FLOAT,!1,0,0),t.uniform2f(_(r,"uSize"),A,b),t.uniform3f(_(r,"uBase"),P[0],P[1],P[2]),t.uniform3f(_(r,"uAccent"),L[0],L[1],L[2]),t.drawArrays(t.TRIANGLES,0,e),t.disableVertexAttribArray(n),t.disableVertexAttribArray(s),t.disableVertexAttribArray(m),t.disableVertexAttribArray(F)}if(g>0){t.useProgram(h),t.bindBuffer(t.ARRAY_BUFFER,ot),t.bufferSubData(t.ARRAY_BUFFER,0,w);const e=t.getAttribLocation(h,"a_pos");t.enableVertexAttribArray(e),t.vertexAttribPointer(e,2,t.FLOAT,!1,0,0),t.bindBuffer(t.ARRAY_BUFFER,it),t.bufferSubData(t.ARRAY_BUFFER,0,O);const n=t.getAttribLocation(h,"a_lit");t.enableVertexAttribArray(n),t.vertexAttribPointer(n,1,t.FLOAT,!1,0,0),t.uniform2f(_(h,"uSize"),A,b),t.uniform1f(_(h,"uDpr"),V),t.uniform1f(_(h,"uDot"),d.dotSize),t.uniform1f(_(h,"uRestAlpha"),.4),t.uniform3f(_(h,"uBase"),P[0],P[1],P[2]),t.uniform3f(_(h,"uAccent"),L[0],L[1],L[2]),t.drawArrays(t.POINTS,0,g),t.disableVertexAttribArray(e),t.disableVertexAttribArray(n)}ft||(ft=!0,(At=f.onReady)==null||At.call(f))};return N=self.requestAnimationFrame(J),{resize(o,i,l){st(o,i,l)},update(o){K||(d=bt("particle-drift",o))},setPointer({x:o=.5,y:i=.5,active:l=!1}={}){if(!l||d.cursor===!1){R.x=-1e4,R.y=-1e4,R.active=!1;return}R.x=o*A,R.y=i*b,R.active=!0},setPlayback({paused:o=!1,restart:i=0}={}){j=!!o,i!==nt&&(nt=i,X=-1,z=0),self.cancelAnimationFrame(N),j||(N=self.requestAnimationFrame(J))},stop(){K=!0,self.cancelAnimationFrame(N)}}}export{Ut as startParticleDrift};
