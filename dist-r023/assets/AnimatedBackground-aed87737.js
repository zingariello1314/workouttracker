import{r as w,j as y}from"./spline-3d2e1144.js";import{md as A}from"./index-9d3d3c64.js";import"./three-01e9bd06.js";const _=`
  attribute vec2 a_pos;
  varying vec2 vUv;
  void main() {
    vUv = a_pos * 0.5 + 0.5;
    gl_Position = vec4(a_pos, 0.0, 1.0);
  }
`,R=`
  precision highp float;

  varying vec2 vUv;
  uniform float u_time;
  uniform vec3 u_resolution;

  vec2 toPolar(vec2 p) {
      float r = length(p);
      float a = atan(p.y, p.x);
      return vec2(r, a);
  }

  vec2 fromPolar(vec2 polar) {
      return vec2(cos(polar.y), sin(polar.y)) * polar.x;
  }

  void mainImage(out vec4 fragColor, in vec2 fragCoord) {
      vec2 p = 6.0 * ((fragCoord.xy - 0.5 * u_resolution.xy) / u_resolution.y);

      vec2 polar = toPolar(p);
      float r = polar.x;
      float a = polar.y;

      vec2 i = p;
      float c = 0.0;
      float rot = r + u_time + p.x * 0.100;
      for (float n = 0.0; n < 4.0; n++) {
          float rr = r + 0.15 * sin(u_time*0.7 + float(n) + r*2.0);
          p *= mat2(
              cos(rot - sin(u_time / 10.0)), sin(rot),
              -sin(cos(rot) - u_time / 10.0), cos(rot)
          ) * -0.25;

          float t = r - u_time / (n + 30.0);
          i -= p + sin(t - i.y) + rr;

          c += 2.2 / length(vec2(
              (sin(i.x + t) / 0.15),
              (cos(i.y + t) / 0.15)
          ));
      }

      c /= 8.0;

      vec3 baseColor = vec3(0.2, 0.7, 0.5);
      vec3 finalColor = baseColor * smoothstep(0.0, 1.0, c * 0.6);

      fragColor = vec4(finalColor, 1.0);
  }

  void main() {
      vec4 fragColor;
      vec2 fragCoord = vUv * u_resolution.xy;
      mainImage(fragColor, fragCoord);
      gl_FragColor = fragColor;
  }
`;function h(){return{width:Math.max(1,Math.floor(window.innerWidth||1)),height:Math.max(1,Math.floor(window.innerHeight||1))}}function C(r,l){let e=null;try{e=r.getContext("webgl",{antialias:!1,alpha:!1,depth:!1,stencil:!1,preserveDrawingBuffer:!1,powerPreference:"high-performance"})}catch{e=null}if(!e)return l(),()=>{};const a=(s,d)=>{const p=e.createShader(s);return e.shaderSource(p,d),e.compileShader(p),p},o=e.createProgram();e.attachShader(o,a(e.VERTEX_SHADER,_)),e.attachShader(o,a(e.FRAGMENT_SHADER,R)),e.linkProgram(o),e.useProgram(o);const t=e.createBuffer();e.bindBuffer(e.ARRAY_BUFFER,t),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),e.STATIC_DRAW);const n=e.getAttribLocation(o,"a_pos");e.enableVertexAttribArray(n),e.vertexAttribPointer(n,2,e.FLOAT,!1,0,0);const c=e.getUniformLocation(o,"u_time"),m=e.getUniformLocation(o,"u_resolution"),i=performance.now();let f=0,u=!1;const g=()=>{const{width:s,height:d}=h();r.width!==s&&(r.width=s),r.height!==d&&(r.height=d)},v=s=>{g(),e.viewport(0,0,r.width,r.height),e.useProgram(o),e.uniform1f(c,(s-i)*5e-4),e.uniform3f(m,r.width,r.height,1),e.drawArrays(e.TRIANGLE_STRIP,0,4),u||(u=!0,l()),f=requestAnimationFrame(v)};return g(),f=requestAnimationFrame(v),()=>cancelAnimationFrame(f)}function T({className:r=""}){const l=w.useRef(null);return w.useEffect(()=>{const e=l.current;if(!e)return;const a=document.createElement("canvas");a.style.cssText="width:100%;height:100%;display:block",e.appendChild(a);const o=()=>A();let t=null,n=null;const c=()=>{const i=h();t&&t.postMessage({type:"resize",...i})},m=()=>{t&&(t.terminate(),t=null),n=C(a,o),window.addEventListener("resize",c)};if(typeof a.transferControlToOffscreen!="function")m();else try{t=new Worker(new URL("/assets/animatedBackground.worker-b87068f8.js",self.location),{type:"module"});const i=a.transferControlToOffscreen();t.onmessage=f=>{var u;((u=f.data)==null?void 0:u.type)==="ready"&&o()},t.postMessage({type:"init",canvas:i,...h()},[i]),window.addEventListener("resize",c)}catch{m()}return()=>{window.removeEventListener("resize",c),t&&t.terminate(),n&&n(),a.remove()}},[]),y.jsx("div",{ref:l,className:`absolute inset-0 ${r}`,style:{pointerEvents:"none",backgroundColor:"#0a2e1a"}})}export{T as default};
