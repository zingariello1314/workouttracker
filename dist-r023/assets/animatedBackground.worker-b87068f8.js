(function(){"use strict";const p=`
  attribute vec2 a_pos;
  varying vec2 vUv;
  void main() {
    vUv = a_pos * 0.5 + 0.5;
    gl_Position = vec4(a_pos, 0.0, 1.0);
  }
`,g=`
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
`;let e=null,a=null,i=null,l=null,s=0,f=!1;function c(t,r){const o=e.createShader(t);return e.shaderSource(o,r),e.compileShader(o),o}function h(t){if(!e||!a)return;const r=(t-s)*5e-4;e.viewport(0,0,e.canvas.width,e.canvas.height),e.useProgram(a),e.uniform1f(i,r),e.uniform3f(l,e.canvas.width,e.canvas.height,1),e.drawArrays(e.TRIANGLE_STRIP,0,4),f||(f=!0,self.postMessage({type:"ready"}))}function u(t){h(t),self.requestAnimationFrame(u)}function v(t,r){if(!e)return;const o=Math.max(1,Math.floor(t||1)),n=Math.max(1,Math.floor(r||1));e.canvas.width!==o&&(e.canvas.width=o),e.canvas.height!==n&&(e.canvas.height=n)}self.onmessage=t=>{const r=t.data||{};if(r.type==="resize"){v(r.width,r.height);return}if(r.type!=="init"||!r.canvas)return;if(e=r.canvas.getContext("webgl",{antialias:!1,alpha:!1,depth:!1,stencil:!1,preserveDrawingBuffer:!1,powerPreference:"high-performance"}),!e){self.postMessage({type:"ready"});return}v(r.width,r.height),a=e.createProgram(),e.attachShader(a,c(e.VERTEX_SHADER,p)),e.attachShader(a,c(e.FRAGMENT_SHADER,g)),e.linkProgram(a),e.useProgram(a);const o=e.createBuffer();e.bindBuffer(e.ARRAY_BUFFER,o),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),e.STATIC_DRAW);const n=e.getAttribLocation(a,"a_pos");e.enableVertexAttribArray(n),e.vertexAttribPointer(n,2,e.FLOAT,!1,0,0),i=e.getUniformLocation(a,"u_time"),l=e.getUniformLocation(a,"u_resolution"),s=self.performance.now(),self.requestAnimationFrame(u)}})();
