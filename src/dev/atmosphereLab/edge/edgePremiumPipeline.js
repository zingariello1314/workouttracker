/**
 * IAE-03 — pipeline Edge premium (WebGL2)
 * Source FBO → bloom multipasse basse rés. → composite.
 * Liquid : dye ping-pong (advection / dissipation / splat musical).
 * Economy : chemin analytique (pas de FBO) via le caller.
 */

function compile(gl, type, src) {
  const sh = gl.createShader(type);
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    const err = gl.getShaderInfoLog(sh);
    gl.deleteShader(sh);
    throw new Error(err || 'shader');
  }
  return sh;
}

function link(gl, vsSrc, fsSrc) {
  const vs = compile(gl, gl.VERTEX_SHADER, vsSrc);
  const fs = compile(gl, gl.FRAGMENT_SHADER, fsSrc);
  const p = gl.createProgram();
  gl.attachShader(p, vs);
  gl.attachShader(p, fs);
  gl.linkProgram(p);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(p) || 'link');
  }
  return p;
}

function makeTarget(gl, w, h, forceRgba8 = false) {
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const fbo = gl.createFramebuffer();
  const attach = (internal, type) => {
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, internal, w, h, 0, gl.RGBA, type, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return ok;
  };
  let format = 'rgba16f';
  if (forceRgba8 || !attach(gl.RGBA16F, gl.HALF_FLOAT)) {
    attach(gl.RGBA, gl.UNSIGNED_BYTE);
    format = 'rgba8';
  }
  return { tex, fbo, w, h, format };
}

function resizeTarget(gl, target, w, h, forceRgba8 = false) {
  if (target.w === w && target.h === h) return target;
  const attach = (internal, type) => {
    gl.bindTexture(gl.TEXTURE_2D, target.tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, internal, w, h, 0, gl.RGBA, type, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, target.fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, target.tex, 0);
    const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return ok;
  };
  if (forceRgba8 || target.format === 'rgba8' || !attach(gl.RGBA16F, gl.HALF_FLOAT)) {
    attach(gl.RGBA, gl.UNSIGNED_BYTE);
    target.format = 'rgba8';
  } else {
    target.format = 'rgba16f';
  }
  target.w = w;
  target.h = h;
  return target;
}

const VERT = `#version 300 es
in vec2 a_pos; out vec2 v_uv;
void main(){ v_uv = a_pos*0.5+0.5; gl_Position = vec4(a_pos,0.0,1.0); }`;

const BLUR_FRAG = `#version 300 es
precision highp float;
in vec2 v_uv; out vec4 outColor;
uniform sampler2D u_tex; uniform vec2 u_dir; uniform vec2 u_texel;
void main(){
  /* Blur pré-multiplié : RGB+A filtrés ensemble (convention cohérente). */
  vec4 c = texture(u_tex, v_uv) * 0.227027;
  vec2 o1 = u_dir * u_texel * 1.384615;
  vec2 o2 = u_dir * u_texel * 3.230769;
  c += texture(u_tex, v_uv + o1) * 0.316216;
  c += texture(u_tex, v_uv - o1) * 0.316216;
  c += texture(u_tex, v_uv + o2) * 0.070270;
  c += texture(u_tex, v_uv - o2) * 0.070270;
  outColor = c;
}`;

const COMPOSITE_FRAG = `#version 300 es
precision highp float;
in vec2 v_uv; out vec4 outColor;
uniform sampler2D u_src; uniform sampler2D u_bloom;
uniform float u_bloomAmt; uniform float u_exposure;
vec3 tonemap(vec3 x){
  const float a=2.51,b=0.03,c=2.43,d=0.59,e=0.14;
  return clamp((x*(a*x+b))/(x*(c*x+d)+e),0.0,1.0);
}
void main(){
  vec4 src = texture(u_src, v_uv);
  vec4 bl = texture(u_bloom, v_uv);
  float srcLum = max(max(src.r, src.g), src.b);
  float blLum = max(max(bl.r, bl.g), bl.b);
  vec3 hdr = src.rgb + bl.rgb * u_bloomAmt;
  float bloomCover = (blLum >= 0.012) ? blLum * u_bloomAmt * 0.28 * (0.25 + src.a) : 0.0;
  float a = clamp(src.a + bloomCover, 0.0, 0.92);
  if (src.a < 0.004 && srcLum < 0.012 && blLum < 0.018) {
    outColor = vec4(0.0);
    return;
  }
  vec3 lin = a > 1e-4 ? hdr / max(a, 1e-4) : vec3(0.0);
  lin = tonemap(lin * u_exposure);
  outColor = vec4(lin * a, a);
}`;

const DYE_ADVECT = `#version 300 es
precision highp float;
in vec2 v_uv; out vec4 outColor;
uniform sampler2D u_dye; uniform sampler2D u_vel;
uniform float u_dt; uniform float u_dissipate; uniform vec2 u_texel;
void main(){
  vec2 vel = texture(u_vel, v_uv).xy;
  vec2 uv = clamp(v_uv - vel * u_dt, 0.0, 1.0);
  vec4 d = texture(u_dye, uv);
  /* Masque périphérique : empêche l’accumulation au centre */
  float edgeDist = min(min(v_uv.x, 1.0 - v_uv.x), min(v_uv.y, 1.0 - v_uv.y));
  float rim = 1.0 - smoothstep(0.04, 0.22, edgeDist);
  /* Dissipation indépendante du framerate : u_dissipate est calibré à 60 Hz. */
  float diss = pow(max(u_dissipate, 0.0001), max(u_dt, 0.001) * 60.0);
  outColor = min(d * diss * mix(0.15, 1.0, rim), vec4(1.15));
}`;

const DYE_SPLAT = `#version 300 es
precision highp float;
in vec2 v_uv; out vec4 outColor;
uniform sampler2D u_dye; uniform vec2 u_point; uniform vec3 u_color;
uniform float u_radius; uniform float u_force;
void main(){
  vec4 base = texture(u_dye, v_uv);
  float d = distance(v_uv, u_point);
  float splat = exp(-d*d / max(u_radius*u_radius, 1e-5)) * u_force;
  float edgeDist = min(min(v_uv.x, 1.0 - v_uv.x), min(v_uv.y, 1.0 - v_uv.y));
  float rim = 1.0 - smoothstep(0.03, 0.2, edgeDist);
  splat *= rim;
  vec4 add = vec4(u_color * splat, splat * 0.55);
  outColor = min(base + add, vec4(1.1));
}`;

const VEL_CURL = `#version 300 es
precision highp float;
in vec2 v_uv; out vec4 outColor;
uniform sampler2D u_vel; uniform float u_time; uniform float u_bass; uniform float u_punch;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
float noise(vec2 p){
  vec2 i=floor(p); vec2 f=fract(p);
  float a=hash(i), b=hash(i+vec2(1,0)), c=hash(i+vec2(0,1)), d=hash(i+vec2(1,1));
  vec2 u=f*f*(3.0-2.0*f);
  return mix(a,b,u.x)+(c-a)*u.y*(1.0-u.x)+(d-b)*u.x*u.y;
}
void main(){
  vec2 p = v_uv * 4.0 + u_time * 0.15;
  float n1 = noise(p);
  float n2 = noise(p + 3.1);
  float edgeDist = min(min(v_uv.x, 1.0 - v_uv.x), min(v_uv.y, 1.0 - v_uv.y));
  float rim = 1.0 - smoothstep(0.02, 0.28, edgeDist);
  vec2 curl = vec2(n1 - n2, noise(p.yx) - n1) * (0.28 + u_bass * 0.4 + u_punch * 0.2) * rim;
  vec2 prev = texture(u_vel, v_uv).xy * 0.94;
  outColor = vec4(prev + curl * 0.06, 0.0, 0.0);
}`;

/**
 * @param {WebGL2RenderingContext} gl
 * @param {{ quadBuf: WebGLBuffer, sourceProgram: WebGLProgram, sourceLoc: number, sourceUniforms: Record<string, WebGLUniformLocation|null>, drawSource: Function }} deps
 */
export function createPremiumPasses(gl, deps) {
  const { quadBuf, drawSource } = deps;
  const forceRgba8 = Boolean(
    deps.forceRgba8 ||
      (typeof window !== 'undefined' &&
        (window.__ATM_EDGE_FORCE_RGBA8__ ||
          new URLSearchParams(window.location.search).get('edgeRgba8') === '1'))
  );
  let ext = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float');
  if (!ext) {
    /* Pas d’extension float : le fallback RGBA8 de makeTarget prend le relais. */
  }

  let blurProg;
  let compProg;
  let advectProg;
  let splatProg;
  let velProg;
  try {
    blurProg = link(gl, VERT, BLUR_FRAG);
    compProg = link(gl, VERT, COMPOSITE_FRAG);
    advectProg = link(gl, VERT, DYE_ADVECT);
    splatProg = link(gl, VERT, DYE_SPLAT);
    velProg = link(gl, VERT, VEL_CURL);
  } catch {
    return null;
  }

  const locBlur = gl.getAttribLocation(blurProg, 'a_pos');
  const locComp = gl.getAttribLocation(compProg, 'a_pos');
  const locAdv = gl.getAttribLocation(advectProg, 'a_pos');
  const locSplat = gl.getAttribLocation(splatProg, 'a_pos');
  const locVel = gl.getAttribLocation(velProg, 'a_pos');

  let src = null;
  let bloomA = null;
  let bloomB = null;
  let dyeA = null;
  let dyeB = null;
  let velA = null;
  let velB = null;
  let dyeFlip = false;
  let velFlip = false;
  let fullW = 1;
  let fullH = 1;

  const bindQuad = (loc) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  };

  const ensure = (w, h, bloomScale) => {
    fullW = w;
    fullH = h;
    const bw = Math.max(32, Math.floor(w * bloomScale));
    const bh = Math.max(32, Math.floor(h * bloomScale));
    const dw = Math.max(64, Math.floor(w * 0.45));
    const dh = Math.max(64, Math.floor(h * 0.45));
    if (!src) src = makeTarget(gl, w, h, forceRgba8);
    else resizeTarget(gl, src, w, h, forceRgba8);
    if (!bloomA) bloomA = makeTarget(gl, bw, bh, forceRgba8);
    else resizeTarget(gl, bloomA, bw, bh, forceRgba8);
    if (!bloomB) bloomB = makeTarget(gl, bw, bh, forceRgba8);
    else resizeTarget(gl, bloomB, bw, bh, forceRgba8);
    if (!dyeA) dyeA = makeTarget(gl, dw, dh, forceRgba8);
    else resizeTarget(gl, dyeA, dw, dh, forceRgba8);
    if (!dyeB) dyeB = makeTarget(gl, dw, dh, forceRgba8);
    else resizeTarget(gl, dyeB, dw, dh, forceRgba8);
    if (!velA) velA = makeTarget(gl, dw, dh, forceRgba8);
    else resizeTarget(gl, velA, dw, dh, forceRgba8);
    if (!velB) velB = makeTarget(gl, dw, dh, forceRgba8);
    else resizeTarget(gl, velB, dw, dh, forceRgba8);
  };

  const drawTo = (fbo, w, h, fn) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.viewport(0, 0, w, h);
    fn();
  };

  return {
    ok: true,
    forceRgba8,
    targetFormat: () => src?.format || (forceRgba8 ? 'rgba8' : 'rgba16f'),
    ensure,
    runLiquid(params) {
      if (!dyeA || !velA) return;
      const dt = Math.min(0.05, Math.max(0.001, params.dt || 0.016));
      const readVel = velFlip ? velB : velA;
      const writeVel = velFlip ? velA : velB;
      drawTo(writeVel.fbo, writeVel.w, writeVel.h, () => {
        gl.useProgram(velProg);
        bindQuad(locVel);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, readVel.tex);
        gl.uniform1i(gl.getUniformLocation(velProg, 'u_vel'), 0);
        gl.uniform1f(gl.getUniformLocation(velProg, 'u_time'), params.time || 0);
        gl.uniform1f(gl.getUniformLocation(velProg, 'u_bass'), params.bass || 0);
        gl.uniform1f(gl.getUniformLocation(velProg, 'u_punch'), params.punch || 0);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      });
      velFlip = !velFlip;

      const readDye = dyeFlip ? dyeB : dyeA;
      const writeDye = dyeFlip ? dyeA : dyeB;
      const vel = velFlip ? velB : velA;
      drawTo(writeDye.fbo, writeDye.w, writeDye.h, () => {
        gl.useProgram(advectProg);
        bindQuad(locAdv);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, readDye.tex);
        gl.uniform1i(gl.getUniformLocation(advectProg, 'u_dye'), 0);
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, vel.tex);
        gl.uniform1i(gl.getUniformLocation(advectProg, 'u_vel'), 1);
        gl.uniform1f(gl.getUniformLocation(advectProg, 'u_dt'), dt * (0.55 + (params.bass || 0) * 0.35));
        gl.uniform1f(
          gl.getUniformLocation(advectProg, 'u_dissipate'),
          (params.silent ? 0.92 : 0.955) - Math.min(0.04, (params.forceScale || 1) * 0.01)
        );
        gl.uniform2f(gl.getUniformLocation(advectProg, 'u_texel'), 1 / writeDye.w, 1 / writeDye.h);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      });
      dyeFlip = !dyeFlip;

      // Injection musicale bornée, proportionnelle au signal, sur le périmètre uniquement
      const force =
        ((params.punch || 0) * 0.35 + (params.body || 0) * 0.18 + (params.bass || 0) * 0.22) *
        (params.forceScale || 1);
      if (force > 0.025 && !params.silent) {
        const read = dyeFlip ? dyeB : dyeA;
        const write = dyeFlip ? dyeA : dyeB;
        const u = ((params.time || 0) * 0.12) % 1;
        const point =
          u < 0.25
            ? [u * 4, 0.03]
            : u < 0.5
              ? [0.97, (u - 0.25) * 4]
              : u < 0.75
                ? [1 - (u - 0.5) * 4, 0.97]
                : [0.03, 1 - (u - 0.75) * 4];
        const rgb = params.rgb || [0.9, 0.75, 0.4];
        drawTo(write.fbo, write.w, write.h, () => {
          gl.clearColor(0, 0, 0, 0);
          gl.disable(gl.BLEND);
          gl.useProgram(splatProg);
          bindQuad(locSplat);
          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D, read.tex);
          gl.uniform1i(gl.getUniformLocation(splatProg, 'u_dye'), 0);
          gl.uniform2f(gl.getUniformLocation(splatProg, 'u_point'), point[0], point[1]);
          gl.uniform3f(gl.getUniformLocation(splatProg, 'u_color'), rgb[0], rgb[1], rgb[2]);
          gl.uniform1f(gl.getUniformLocation(splatProg, 'u_radius'), 0.025 + (params.bass || 0) * 0.03);
          gl.uniform1f(
            gl.getUniformLocation(splatProg, 'u_force'),
            Math.min(0.55, force * Math.min(2, dt * 60))
          );
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        });
        dyeFlip = !dyeFlip;
      }
    },
    resetLiquid() {
      for (const t of [dyeA, dyeB, velA, velB]) {
        if (!t) continue;
        drawTo(t.fbo, t.w, t.h, () => {
          gl.clearColor(0, 0, 0, 0);
          gl.clear(gl.COLOR_BUFFER_BIT);
        });
      }
      dyeFlip = false;
      velFlip = false;
    },
    renderPremium(params) {
      if (!src) return false;
      const intensity = Number(params.intensity);
      if (!Number.isFinite(intensity) || intensity <= 0.001) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.viewport(0, 0, fullW, fullH);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        return true;
      }

      // 1) Source edge into FBO (clear transparent — jamais de noir opaque)
      drawTo(src.fbo, src.w, src.h, () => {
        gl.disable(gl.BLEND);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        drawSource(params);
      });

      const bloomScalePasses = params.bloomPasses || 2;
      // 2) Source → bloom (downsample)
      drawTo(bloomA.fbo, bloomA.w, bloomA.h, () => {
        gl.disable(gl.BLEND);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.useProgram(blurProg);
        bindQuad(locBlur);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, src.tex);
        gl.uniform1i(gl.getUniformLocation(blurProg, 'u_tex'), 0);
        gl.uniform2f(gl.getUniformLocation(blurProg, 'u_dir'), 1, 0);
        gl.uniform2f(gl.getUniformLocation(blurProg, 'u_texel'), 1 / bloomA.w, 1 / bloomA.h);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      });

      let read = bloomA;
      let write = bloomB;
      for (let i = 0; i < bloomScalePasses; i += 1) {
        drawTo(write.fbo, write.w, write.h, () => {
          gl.disable(gl.BLEND);
          gl.clearColor(0, 0, 0, 0);
          gl.clear(gl.COLOR_BUFFER_BIT);
          gl.useProgram(blurProg);
          bindQuad(locBlur);
          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D, read.tex);
          gl.uniform1i(gl.getUniformLocation(blurProg, 'u_tex'), 0);
          gl.uniform2f(gl.getUniformLocation(blurProg, 'u_dir'), i % 2 === 0 ? 0 : 1, i % 2 === 0 ? 1 : 0);
          gl.uniform2f(gl.getUniformLocation(blurProg, 'u_texel'), 1 / write.w, 1 / write.h);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        });
        const tmp = read;
        read = write;
        write = tmp;
      }

      // Liquid : contribution dye bornée (ONE,ONE) puis composite gère l’alpha
      if (params.useLiquid && dyeA) {
        const dye = dyeFlip ? dyeB : dyeA;
        drawTo(write.fbo, write.w, write.h, () => {
          gl.disable(gl.BLEND);
          gl.clearColor(0, 0, 0, 0);
          gl.clear(gl.COLOR_BUFFER_BIT);
          gl.useProgram(blurProg);
          bindQuad(locBlur);
          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D, read.tex);
          gl.uniform1i(gl.getUniformLocation(blurProg, 'u_tex'), 0);
          gl.uniform2f(gl.getUniformLocation(blurProg, 'u_dir'), 0, 0);
          gl.uniform2f(gl.getUniformLocation(blurProg, 'u_texel'), 0, 0);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
          gl.enable(gl.BLEND);
          gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
          gl.bindTexture(gl.TEXTURE_2D, dye.tex);
          gl.uniform2f(gl.getUniformLocation(blurProg, 'u_dir'), 1, 0);
          gl.uniform2f(gl.getUniformLocation(blurProg, 'u_texel'), 1 / write.w, 1 / write.h);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
          gl.disable(gl.BLEND);
          gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        });
        const tmp = read;
        read = write;
        write = tmp;
      }

      // 3) Composite → canvas (sortie pré-multipliée, alpha neutre hors émission)
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, fullW, fullH);
      gl.disable(gl.BLEND);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(compProg);
      bindQuad(locComp);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, src.tex);
      gl.uniform1i(gl.getUniformLocation(compProg, 'u_src'), 0);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, read.tex);
      gl.uniform1i(gl.getUniformLocation(compProg, 'u_bloom'), 1);
      const bloomAmt = Math.min(0.85, params.bloomAmt ?? 0.55);
      const exposure = Math.min(1.15, params.exposure ?? 1.0);
      gl.uniform1f(gl.getUniformLocation(compProg, 'u_bloomAmt'), bloomAmt);
      gl.uniform1f(gl.getUniformLocation(compProg, 'u_exposure'), exposure);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      return true;
    },
    destroy() {
      for (const t of [src, bloomA, bloomB, dyeA, dyeB, velA, velB]) {
        if (!t) continue;
        try {
          gl.deleteTexture(t.tex);
          gl.deleteFramebuffer(t.fbo);
        } catch {
          /* ignore */
        }
      }
      for (const p of [blurProg, compProg, advectProg, splatProg, velProg]) {
        try {
          gl.deleteProgram(p);
        } catch {
          /* ignore */
        }
      }
    }
  };
}
