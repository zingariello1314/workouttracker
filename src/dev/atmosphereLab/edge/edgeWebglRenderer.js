/**
 * Edge WebGL2 renderer — IAE-01/02/03
 * SDF + FBM/curl + bloom analytique (economy) ou multipasse FBO (balanced/quality).
 * Liquid : simulation dye ping-pong (advection/dissipation/splat).
 * Références MIT non vendored : WebGL-Fluid-Simulation, psrdnoise, three.js Unreal Bloom.
 */
import { createPremiumPasses } from './edgePremiumPipeline.js';

const VERT = `#version 300 es
in vec2 a_pos;
out vec2 v_uv;
void main(){
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}`;

const FRAG = `#version 300 es
precision highp float;
in vec2 v_uv;
out vec4 outColor;

uniform vec2 u_res;
uniform float u_time;
uniform float u_intensity;
uniform float u_width;
uniform float u_depth;
uniform float u_diffusion;
uniform float u_speed;
uniform float u_style; // 0 ambient, 1 pulse, 2 liquid, 3 aurora, 4 nebula, 5 ember, 6 filaments, 7 prismatic
uniform float u_body;
uniform float u_punch;
uniform float u_bass;
uniform float u_mid;
uniform float u_treble;
uniform float u_silent;
uniform vec3 u_color;
uniform float u_zone; // 0 full, 1 top-bottom, 2 sides, 3 corners, 4 custom (use u_zoneMask)
uniform vec4 u_zoneW; // top, right, bottom, left weights 0..1
uniform float u_presence; // motion presence 0..1

float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
float noise(vec2 p){
  vec2 i = floor(p); vec2 f = fract(p);
  float a = hash(i);
  float b = hash(i + vec2(1.0,0.0));
  float c = hash(i + vec2(0.0,1.0));
  float d = hash(i + vec2(1.0,1.0));
  vec2 u = f*f*(3.0-2.0*f);
  return mix(a,b,u.x) + (c-a)*u.y*(1.0-u.x) + (d-b)*u.x*u.y;
}
float fbm(vec2 p){
  float v = 0.0; float a = 0.5;
  for(int i=0;i<5;i++){ v += a * noise(p); p *= 2.05; a *= 0.5; }
  return v;
}
/* Curl noise 2D (advection légère — inspiration fluides GPU) */
vec2 curlNoise(vec2 p){
  float e = 0.12;
  float n1 = fbm(p + vec2(0.0, e));
  float n2 = fbm(p - vec2(0.0, e));
  float n3 = fbm(p + vec2(e, 0.0));
  float n4 = fbm(p - vec2(e, 0.0));
  return vec2(n1 - n2, n4 - n3);
}
float edgeDist(vec2 uv, vec2 res, float thickness){
  vec2 p = (uv - 0.5) * res;
  vec2 b = res * 0.5 - thickness;
  vec2 q = abs(p) - b;
  float outside = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
  return -outside;
}
float perimeterU(vec2 uv, vec2 res){
  vec2 p = uv * res;
  float w = res.x; float h = res.y;
  float per = 2.0 * (w + h);
  float d = 0.0;
  /* Bande continue avec coins arrondis via mix — évite raccords */
  float corner = 18.0;
  float top = 1.0 - smoothstep(corner, 0.0, p.y);
  float right = 1.0 - smoothstep(corner, 0.0, w - p.x);
  float bottom = 1.0 - smoothstep(corner, 0.0, h - p.y);
  float left = 1.0 - smoothstep(corner, 0.0, p.x);
  if(p.y < corner && p.x < corner){
    float a = atan(p.y, p.x) / (3.14159265 * 0.5);
    d = mix(0.0, corner, clamp(a, 0.0, 1.0));
  } else if(p.y <= corner){ d = p.x; }
  else if(p.x >= w - corner){ d = w + p.y; }
  else if(p.y >= h - corner){ d = w + h + (w - p.x); }
  else { d = w + h + w + (h - p.y); }
  return fract(d / max(per, 1.0) + top * 0.0 + right * 0.0 + bottom * 0.0 + left * 0.0);
}
vec3 tonemap(vec3 x){
  const float a=2.51, b=0.03, c=2.43, d=0.59, e=0.14;
  return clamp((x*(a*x+b))/(x*(c*x+d)+e), 0.0, 1.0);
}
/* Bloom analytique multicouche — noyau net, couronne, halo, ambiance profonde */
void softBloom(float dist, float thick, float diff, out float core, out float corona, out float halo, out float amb){
  float t0 = thick * 0.12;
  float t1 = thick * 0.32;
  float t2 = thick * (0.75 + diff * 0.55);
  float t3 = thick * (1.65 + diff * 1.6);
  float x = max(dist, 0.0);
  core = exp(-pow(x / max(t0, 1.0), 2.2));
  corona = exp(-pow(x / max(t1, 1.0), 1.85));
  halo = exp(-pow(x / max(t2, 1.0), 1.55));
  amb = exp(-pow(x / max(t3, 1.0), 1.25));
}

float zoneWeight(vec2 uv){
  float top = smoothstep(0.35, 0.0, uv.y);
  float bot = smoothstep(0.35, 0.0, 1.0 - uv.y);
  float left = smoothstep(0.35, 0.0, uv.x);
  float right = smoothstep(0.35, 0.0, 1.0 - uv.x);
  if(u_zone < 0.5) return 1.0;
  if(u_zone < 1.5) return max(top, bot);
  if(u_zone < 2.5) return max(left, right);
  if(u_zone < 3.5){
    float c = max(max(top*left, top*right), max(bot*left, bot*right));
    return smoothstep(0.15, 0.55, c);
  }
  return clamp(top*u_zoneW.x + right*u_zoneW.y + bot*u_zoneW.z + left*u_zoneW.w, 0.0, 1.0);
}

void main(){
  /* Silence : ambient conserve une lueur minimale ; autres familles s’éteignent */
  float silenceFade = (u_silent > 0.5) ? (u_style < 0.5 ? 0.18 : 0.0) : 1.0;
  silenceFade *= mix(0.2, 1.0, clamp(u_presence, 0.0, 1.0));
  if(silenceFade <= 0.001){ outColor = vec4(0.0); return; }

  float zw = zoneWeight(v_uv);
  if(zw < 0.02){ outColor = vec4(0.0); return; }

  vec2 res = u_res;
  float thick = max(10.0, u_width * (0.55 + 0.5 * u_body + 0.4 * u_bass + 0.12 * u_depth));
  float d0 = edgeDist(v_uv, res, thick * (0.5 + u_depth * 0.6));
  float u = perimeterU(v_uv, res);
  float t = u_time * u_speed;

  /* Domain warp non répétitif + curl pour transport */
  vec2 curl = curlNoise(vec2(u * 6.0 + t * 0.11, t * 0.07));
  vec2 warp = vec2(
    fbm(vec2(u * 7.3 + t * 0.13 + curl.x, t * 0.09)),
    fbm(vec2(u * 4.7 - t * 0.11 + curl.y, t * 0.07 + 2.7))
  );
  float midWarp = (0.25 + 0.55 * u_mid) * thick;
  float warped = d0 + (warp.x - 0.5) * midWarp + curl.x * thick * 0.12 * u_bass;

  float core, corona, halo, ambient;
  softBloom(warped, thick, u_diffusion, core, corona, halo, ambient);

  float ribbon = 0.0;
  float filament = 0.0;
  float pulse = 0.0;
  vec3 col = u_color;
  float dirSpec = 0.0; /* reflet directionnel */

  if(u_style < 0.5){
    /* Ambient Cinematic — profondeur lente, peu de scintillement */
    float veil = fbm(vec2(u * 2.2 + t * 0.04, warped * 0.012 + t * 0.02));
    ribbon = veil * ambient * (0.55 + 0.45 * u_body);
    ambient *= 0.85 + 0.4 * veil;
    halo *= 0.9 + 0.25 * u_depth;
    core *= 0.55 + 0.2 * u_body;
    dirSpec = pow(max(0.0, 1.0 - abs(warped) / (thick * 0.5)), 4.0) * 0.15;
  } else if(u_style < 1.5){
    /* Travelling Pulse — plusieurs têtes + trainée */
    float head = fract(u - t * (0.1 + 0.08 * u_punch));
    float head2 = fract(u - t * 0.07 + 0.37);
    pulse = smoothstep(0.88, 1.0, head) * (0.55 + 0.45 * u_punch);
    pulse += smoothstep(0.94, 1.0, head2) * 0.45 * (0.4 + 0.6 * u_treble);
    float trail = smoothstep(0.55, 0.95, head) * (0.2 + 0.3 * u_body);
    core += pulse * 1.65;
    corona += pulse * 0.95 + trail * 0.5;
    halo += trail * 0.35;
  } else if(u_style < 2.5){
    /* Liquid Energy — advection curl + inertie bass */
    vec2 adv = vec2(u, warped * 0.03) + curl * (0.35 + 0.55 * u_bass) + vec2(t * 0.22, t * 0.08);
    float dens = fbm(adv * 3.2);
    dens = fbm(adv * 2.1 + dens * 1.4);
    ribbon = pow(dens, 1.35) * (0.45 + 0.55 * u_bass);
    float swirl = fbm(adv.yx * 2.5 + t * 0.15);
    core *= 0.55 + swirl * 0.7;
    corona += ribbon * 0.85;
    halo *= 0.65 + u_bass * 0.55 + swirl * 0.2;
    ambient += ribbon * 0.35 * u_depth;
  } else if(u_style < 3.5){
    /* Aurora Volumetric — rubans superposés + nuances */
    float nA = fbm(vec2(u * 3.5 + t * 0.18, t * 0.08));
    float nB = fbm(vec2(u * 5.5 - t * 0.14, t * 0.11 + 4.0));
    float band1 = sin(u * 14.0 + t * 0.55 + nA * 5.0);
    float band2 = sin(u * 22.0 - t * 0.4 + nB * 4.0 + 1.7);
    float band3 = sin(u * 9.0 + t * 0.25 + nA * 2.0);
    ribbon = pow(abs(band1), 1.55) * 0.55 + pow(abs(band2), 2.1) * 0.35 + pow(abs(band3), 1.2) * 0.25;
    ribbon *= 0.35 + 0.65 * u_body;
    corona += ribbon * (0.7 + 0.4 * u_depth);
    ambient += ribbon * 0.4 * u_depth;
    halo += ribbon * 0.25;
    col = mix(u_color, vec3(u_color.b * 0.85 + 0.1, u_color.g, u_color.r * 0.9), nA * 0.35 * (0.4 + u_treble));
    dirSpec = ribbon * 0.2 * u_treble;
  } else if(u_style < 4.5){
    /* Nebula — masses + diffusion atmosphérique */
    float m1 = fbm(vec2(u * 1.6 + t * 0.03, warped * 0.01 + t * 0.02));
    float m2 = fbm(vec2(u * 3.1 - t * 0.05, warped * 0.02 + 3.3));
    ribbon = pow(m1, 1.2) * 0.7 + pow(m2, 1.8) * 0.45;
    ambient += ribbon * (0.85 + 0.4 * u_depth);
    halo += ribbon * 0.55;
    core *= 0.35 + 0.25 * m2;
    col = mix(u_color, u_color * vec3(0.85, 0.9, 1.15), m2 * 0.4);
  } else if(u_style < 5.5){
    /* Ember — particules vitesse / durée de vie */
    float life = fract(t * (0.55 + u_punch * 0.8) + hash(vec2(floor(u * 48.0), 2.1)));
    float spark = noise(vec2(u * 52.0 + t * 2.4, floor(t * 4.0 + life * 3.0)));
    float birth = smoothstep(0.78, 0.92, spark) * smoothstep(1.0, 0.35, life);
    filament = birth * (0.45 + 0.55 * u_punch);
    float drift = life * thick * (0.15 + 0.25 * u_treble);
    float emberCore = exp(-pow(max(warped - drift, 0.0) / (thick * 0.14), 2.0));
    core += filament * emberCore * 1.4;
    corona += filament * 0.5;
    col = mix(u_color, vec3(1.0, 0.55, 0.25), filament * 0.45);
  } else if(u_style < 6.5){
    /* Electric Filaments — noyaux fins + ramifications */
    float trunk = abs(sin(u * 48.0 + t * 1.2 + fbm(vec2(u * 8.0, t * 0.3)) * 2.5));
    float branch = abs(sin(u * 96.0 - t * 2.1 + warped * 0.2));
    float branch2 = abs(sin(u * 140.0 + t * 3.0 + fbm(vec2(u * 20.0, t)) * 3.0));
    filament = pow(1.0 - trunk, 10.0) * (0.55 + 0.45 * u_treble);
    filament += pow(1.0 - branch, 14.0) * 0.55 * (0.3 + 0.7 * u_treble);
    filament += pow(1.0 - branch2, 18.0) * 0.35 * u_punch;
    core += filament * 1.55;
    corona += filament * 0.45;
    dirSpec = filament * 0.5;
  } else {
    /* Prismatic Silk — soie + irisation */
    float silk = fbm(vec2(u * 5.5 - t * 0.18, warped * 0.028 + t * 0.06));
    float fold = fbm(vec2(u * 11.0 + t * 0.22, silk * 3.0));
    ribbon = silk * 0.65 + fold * 0.45;
    corona += ribbon * 0.9;
    ambient += ribbon * 0.3;
    float ir = 0.5 + 0.5 * sin(u * 16.0 + t * 0.8 + silk * 7.0);
    col = mix(u_color, vec3(u_color.g, u_color.b, u_color.r), ir * 0.6);
    col = mix(col, vec3(0.75, 0.9, 1.0), fold * 0.25 * u_treble);
    dirSpec = pow(ribbon, 2.0) * 0.35;
  }

  float punchBoost = 1.0 + u_punch * 0.9;
  float aCore = core * u_intensity * punchBoost * silenceFade;
  float aCorona = corona * u_intensity * 0.68 * (0.65 + u_body * 0.35) * silenceFade;
  float aHalo = halo * u_intensity * 0.42 * (0.45 + u_diffusion * 0.55) * silenceFade;
  float aAmb = ambient * u_intensity * 0.24 * (0.35 + u_depth * 0.65) * silenceFade;

  vec3 c = col * (aCore * 1.4 + aCorona * 0.88);
  c += col * 0.7 * aHalo;
  c += col * 0.38 * aAmb;
  c += col * filament * u_intensity * 1.2 * silenceFade;
  c += col * ribbon * u_intensity * 0.6 * silenceFade;
  c += vec3(1.0) * dirSpec * u_intensity * 0.45 * silenceFade;

  float mask = smoothstep(thick * (2.2 + u_diffusion), 0.0, max(warped, 0.0));
  if(warped < -thick * 0.12) mask *= 0.0;
  mask *= zw;
  c *= mask;

  /* Gradient ≈ normale de surface pour specular directionnel */
  float nx = dFdx(warped);
  float ny = dFdy(warped);
  float nlen = max(length(vec2(nx, ny)), 1e-4);
  float ndot = clamp(dot(normalize(vec2(nx, ny)), normalize(vec2(0.35, -0.85))), 0.0, 1.0);
  c += col * pow(ndot, 12.0) * (0.18 + u_treble * 0.25) * mask * silenceFade / nlen;

  c = tonemap(c * (0.82 + u_treble * 0.22 + u_mid * 0.08));
  float alpha = clamp(max(max(aCore, aCorona), max(aHalo, aAmb + filament + ribbon * 0.5)) * mask, 0.0, 1.0);
  /* R034 : c already includes intensity. Re-multiplying c*alpha crushed 8-bit RGB
     into a black veil (alpha>0, RGB=0). Keep chromatic straight color, then premultiply. */
  float peak = max(max(c.r, c.g), c.b);
  vec3 straight = peak > 1e-4 ? clamp(c / peak, 0.0, 1.0) : col;
  straight = mix(col, straight, smoothstep(0.015, 0.10, peak));
  outColor = vec4(straight * alpha, alpha);
}`;

function compile(gl, type, src) {
  const sh = gl.createShader(type);
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    const err = gl.getShaderInfoLog(sh);
    gl.deleteShader(sh);
    throw new Error(err || 'shader compile');
  }
  return sh;
}

function parseCssColor(color) {
  const c = String(color || '');
  const hex = c.match(/#([0-9a-f]{6})/i);
  if (hex) {
    const n = parseInt(hex[1], 16);
    return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  }
  const rgb = c.match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/i);
  if (rgb) return [rgb[1] / 255, rgb[2] / 255, rgb[3] / 255];
  // oklch approx → warm gold default
  return [0.92, 0.78, 0.45];
}

const STYLE_ID = {
  ambient: 0,
  'ambient-cinematic': 0,
  pulse: 1,
  liquid: 2,
  'liquid-wave': 2,
  'liquid-energy': 2,
  aurora: 3,
  'aurora-volumetric': 3,
  nebula: 4,
  ember: 5,
  filaments: 6,
  'electric-filaments': 6,
  prismatic: 7,
  'prismatic-silk': 7
};

/**
 * @returns {{ ok: boolean, resize: Function, render: Function, destroy: Function, backend: string } | null}
 */
function releaseGl(gl) {
  try {
    gl?.getExtension?.('WEBGL_lose_context')?.loseContext?.();
  } catch {
    /* ignore */
  }
}

export function createEdgeWebglRenderer(canvas) {
  if (!canvas) return { ok: false, backend: 'none' };
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    /* Production : pas de preserveDrawingBuffer (coût permanent).
       Les preuves lisent pendant la frame via captureDiagGrid. */
    preserveDrawingBuffer: false,
    powerPreference: 'high-performance'
  });
  if (!gl) return { ok: false, backend: 'none' };

  let program;
  try {
    const vs = compile(gl, gl.VERTEX_SHADER, VERT);
    const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
    program = gl.createProgram();
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(program) || 'link');
    }
  } catch {
    // Libère le contexte pour permettre un fallback Canvas 2D sur le même nœud.
    releaseGl(gl);
    return { ok: false, backend: 'none' };
  }

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(program, 'a_pos');
  const uniforms = {};
  for (const name of [
    'u_res',
    'u_time',
    'u_intensity',
    'u_width',
    'u_depth',
    'u_diffusion',
    'u_speed',
    'u_style',
    'u_body',
    'u_punch',
    'u_bass',
    'u_mid',
    'u_treble',
    'u_silent',
    'u_color',
    'u_zone',
    'u_zoneW',
    'u_presence'
  ]) {
    uniforms[name] = gl.getUniformLocation(program, name);
  }

  const ZONE_ID = { full: 0, 'top-bottom': 1, sides: 2, corners: 3, custom: 4 };

  const setSourceUniforms = (params) => {
    const rgb = parseCssColor(params.color);
    const styleId = STYLE_ID[params.styleKey] ?? 0;
    const zoneId = ZONE_ID[params.zoneMask] ?? 0;
    const zw = params.zoneWeights || [1, 1, 1, 1];
    gl.uniform2f(uniforms.u_res, canvas.width, canvas.height);
    gl.uniform1f(uniforms.u_time, params.time || 0);
    gl.uniform1f(uniforms.u_intensity, params.intensity ?? 0.8);
    gl.uniform1f(uniforms.u_width, (params.width || 48) * (params.dpr || 1));
    gl.uniform1f(uniforms.u_depth, params.depth ?? 0.55);
    gl.uniform1f(uniforms.u_diffusion, params.diffusion ?? 0.55);
    gl.uniform1f(uniforms.u_speed, params.speed ?? 1);
    gl.uniform1f(uniforms.u_style, styleId);
    gl.uniform1f(uniforms.u_body, params.body ?? 0);
    gl.uniform1f(uniforms.u_punch, params.punch ?? 0);
    gl.uniform1f(uniforms.u_bass, params.bass ?? 0);
    gl.uniform1f(uniforms.u_mid, params.mid ?? 0);
    gl.uniform1f(uniforms.u_treble, params.treble ?? 0);
    gl.uniform1f(uniforms.u_silent, params.silent ? 1 : 0);
    gl.uniform3f(uniforms.u_color, rgb[0], rgb[1], rgb[2]);
    gl.uniform1f(uniforms.u_zone, zoneId);
    gl.uniform4f(uniforms.u_zoneW, zw[0] ?? 1, zw[1] ?? 1, zw[2] ?? 1, zw[3] ?? 1);
    gl.uniform1f(uniforms.u_presence, params.presence ?? 1);
    return rgb;
  };

  const drawSource = (params) => {
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    setSourceUniforms(params);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };

  let premium = null;
  try {
    premium = createPremiumPasses(gl, { quadBuf: buf, drawSource });
  } catch {
    premium = null;
  }

  const captureDiagGrid = () => {
    if (canvas.dataset.diagRead !== '1') return;
    const w = canvas.width;
    const h = canvas.height;
    if (!w || !h) return;
    const pix = new Uint8Array(4);
    const pts = [];
    for (let i = 0; i <= 8; i += 1) {
      const t = i / 8;
      pts.push(['top', t * (w - 1), 28]);
      pts.push(['bot', t * (w - 1), h - 29]);
      pts.push(['left', 28, t * (h - 1)]);
      pts.push(['right', w - 29, t * (h - 1)]);
    }
    pts.push(['center', w / 2, h / 2]);
    pts.push(['band24', w / 2, 24]);
    pts.push(['band40', w / 2, 40]);
    pts.push(['near6', w / 2, 6]);
    const samples = [];
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    for (const [zone, x, y] of pts) {
      gl.readPixels(Math.floor(x), Math.floor(h - 1 - y), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pix);
      samples.push({
        zone,
        x: Math.floor(x),
        y: Math.floor(y),
        r: pix[0],
        g: pix[1],
        b: pix[2],
        a: pix[3]
      });
    }
    canvas._atmDiagGrid = {
      at: performance.now(),
      pipeline: canvas.dataset.pipeline || null,
      format: premium?.targetFormat?.() || null,
      samples
    };
  };

  let lost = false;
  const onLost = (e) => {
    e.preventDefault();
    lost = true;
    canvas.dataset.contextLost = '1';
  };
  const onRestored = () => {
    lost = false;
    canvas.dataset.contextLost = '0';
    canvas.dataset.contextRestored = '1';
    canvas.dispatchEvent(new CustomEvent('atm-edge-context-restored'));
  };
  canvas.addEventListener('webglcontextlost', onLost);
  canvas.addEventListener('webglcontextrestored', onRestored);

  return {
    ok: true,
    backend: 'webgl2',
    premium: Boolean(premium?.ok),
    resize(cssW, cssH, dpr) {
      if (lost) return;
      const w = Math.max(1, Math.floor(cssW * dpr));
      const h = Math.max(1, Math.floor(cssH * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      canvas.style.width = '100%';
      canvas.style.height = '100%';
      gl.viewport(0, 0, w, h);
      if (premium?.ok) {
        const scale = dpr >= 1.75 ? 0.4 : 0.5;
        premium.ensure(w, h, scale);
      }
    },
    resetLiquid() {
      premium?.resetLiquid?.();
    },
    render(params) {
      if (lost) return;
      const intensity = Number(params.intensity);
      if (!Number.isFinite(intensity) || intensity <= 0.001) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        canvas.dataset.pipeline = 'clear';
        captureDiagGrid();
        return;
      }

      const usePremium = premium?.ok && params.pipeline !== 'analytic';
      const sk = params.styleKey;
      const useLiquid =
        usePremium && (sk === 'liquid' || sk === 'liquid-wave' || sk === 'liquid-energy');
      const rgb = parseCssColor(params.color);
      const diffusion = Math.min(1, Math.max(0, Number(params.diffusion) || 0.55));

      if (usePremium) {
        if (useLiquid) {
          premium.runLiquid({
            ...params,
            rgb,
            dt: params.dt || 0.016,
            forceScale: Math.min(1, intensity)
          });
        }
        const ok = premium.renderPremium({
          ...params,
          rgb,
          useLiquid,
          /* Diffusion = étendue du halo ; Intensité reste séparée (émission source). */
          bloomAmt: 0.28 + diffusion * 0.42,
          bloomPasses: params.profile === 'quality' ? 3 : 2,
          exposure: 0.92 + Math.min(0.12, (params.treble || 0) * 0.06)
        });
        if (ok) {
          canvas.dataset.pipeline = useLiquid ? 'fbo-liquid' : 'fbo-bloom';
          canvas.dataset.fboFormat = premium.targetFormat?.() || '';
          captureDiagGrid();
          return;
        }
      }

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      drawSource(params);
      canvas.dataset.pipeline = 'analytic';
      captureDiagGrid();
    },
    destroy() {
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onRestored);
      try {
        premium?.destroy?.();
        gl.deleteBuffer(buf);
        gl.deleteProgram(program);
      } catch {
        /* ignore */
      }
    }
  };
}
