const n=`\r
attribute vec2 aPos;\r
void main() {\r
    gl_Position = vec4(aPos, 0.0, 1.0);\r
}\r
`,r=`\r
precision highp float;\r
\r
uniform vec2 uRes;\r
uniform vec2 uMap;
uniform float uSlide;
uniform vec3 uColor;\r
\r
const float TAU = 6.283185307179586;

const float H = 0.42;
const float R = 0.45;
const float T = 0.21;
const float RC = 0.1;
const float S = 1.32;
const float LP = 2.64;
const float LANE = 3.0;
const float EXT = 0.66;
const float LINK = 2.16;

const float TOP = 0.67;\r
const float BACK_Z = -1.09;\r
const float FLOOR_Z = -1.47;

const float TILT = 0.35;\r
\r
float sdLink(vec3 p) {\r
    vec2 w = vec2(length(vec2(max(abs(p.x) - H, 0.0), p.y)) - R, p.z);\r
    vec2 d = abs(w) - vec2(T - RC);\r
    return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - RC;\r
}

float sdChain(vec3 q, float lane) {\r
    q.y = mod(q.y + 0.5 * lane, lane) - 0.5 * lane;\r
    float a1 = mod(q.x + S, LP) - S;\r
    float a2 = mod(q.x, LP) - S;\r
    return min(sdLink(vec3(a1, q.y, q.z)), sdLink(vec3(a2, q.z, q.y)));\r
}

vec2 map(vec3 p) {\r
    float b1 = max(p.z - EXT, -EXT - p.z);\r
    float d1 = b1 > 0.08 ? b1 : sdChain(vec3(p.x + uSlide, p.y, p.z), LANE);\r
\r
    float z2 = p.z - BACK_Z;\r
    float b2 = max(z2 - 0.5 * EXT, -0.5 * EXT - z2);\r
    float d2 = b2;\r
    if (b2 < 0.08 && b2 < d1) {
        d2 = 0.5 * sdChain(vec3(2.0 * p.x + uSlide, 2.0 * p.y + 0.75, 2.0 * z2), 0.5 * LANE);\r
    }\r
    return d1 < d2 ? vec2(d1, 1.0) : vec2(d2, 2.0);\r
}\r
\r
vec3 calcNormal(vec3 p, float h) {\r
    vec2 e = vec2(1.0, -1.0) * h;\r
    return normalize(\r
        e.xyy * map(p + e.xyy).x +\r
        e.yyx * map(p + e.yyx).x +\r
        e.yxy * map(p + e.yxy).x +\r
        e.xxx * map(p + e.xxx).x\r
    );\r
}\r
\r
void main() {\r
    float minRes = min(uRes.x, uRes.y);\r
    vec2 px = gl_FragCoord.xy - 0.5 * uRes;\r
    float rpx = max(length(px), 0.5);\r
    float theta = atan(px.y, px.x);\r
    float u = log(rpx / minRes);\r
\r
    float k = length(uMap);\r
    vec2 ac = vec2(u * uMap.x - theta * uMap.y, u * uMap.y + theta * uMap.x);

    float foot = k / rpx;

    vec2 inward = -uMap / k;\r
    vec3 rd = normalize(vec3(inward * TILT, -1.0));\r
    vec3 ro = vec3(ac, TOP);\r
\r
    float eps = max(0.25 * foot, 0.0008);\r
    float t = 0.0;\r
    vec2 hit = vec2(1e9, 0.0);\r
    bool found = false;\r
    for (int i = 0; i < 72; i++) {\r
        vec3 p = ro + rd * t;\r
        if (p.z < FLOOR_Z) break;\r
        hit = map(p);\r
        if (hit.x < eps) {\r
            found = true;\r
            break;\r
        }\r
        t += hit.x * 0.95;\r
    }\r
\r
    if (!found) {\r
        gl_FragColor = vec4(0.0);\r
        return;\r
    }\r
\r
    vec3 p = ro + rd * t;\r
    float layerScale = hit.y > 1.5 ? 2.0 : 1.0;\r
    vec3 nq = calcNormal(p, max(0.012 / layerScale, 0.5 * foot));

    float nu = (nq.x * uMap.x + nq.y * uMap.y) / k;\r
    float nt = (-nq.x * uMap.y + nq.y * uMap.x) / k;\r
    float cs = cos(theta);\r
    float sn = sin(theta);\r
    vec3 n = normalize(vec3(nu * cs - nt * sn, nu * sn + nt * cs, nq.z));\r
\r
    vec3 L = normalize(vec3(-0.55, 0.6, 0.72));\r
    float diff = max(dot(n, L), 0.0);\r
    vec3 hv = normalize(L + vec3(0.0, 0.0, 1.0));\r
    float spec = pow(max(dot(n, hv), 0.0), 28.0);

    float occ = 0.0;\r
    float wgt = 1.0;\r
    for (int i = 1; i <= 4; i++) {\r
        float hh = 0.07 * float(i) / layerScale;\r
        occ += (hh - map(p + nq * hh).x) * wgt;\r
        wgt *= 0.6;\r
    }\r
    float ao = clamp(1.0 - occ * 3.0 * layerScale, 0.0, 1.0);

    float zl = hit.y > 1.5 ? (p.z - BACK_Z) / (0.5 * EXT) : p.z / EXT;\r
    float height = clamp(0.5 + 0.5 * zl, 0.0, 1.0);\r
    float depth = (hit.y > 1.5 ? 0.72 : 1.0) * mix(0.4, 1.0, height);\r
\r
    vec3 col = uColor * (0.14 + 1.2 * diff) * ao * depth;\r
    col += spec * 0.35 * mix(uColor, vec3(1.0), 0.45) * ao * depth;

    float linkPx = LINK / (foot * layerScale);\r
    float detail = smoothstep(2.0, 7.0, linkPx);\r
    float rn = clamp((rpx / (0.5 * minRes) - 0.02) / 0.38, 0.0, 1.0);\r
    float throat = rn * (2.0 - rn);\r
    float a = detail * throat;\r
\r
    gl_FragColor = vec4(clamp(col, 0.0, 1.0) * a, a);\r
}\r
`,o=`\r
attribute vec2 a_pos;\r
void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }\r
`,a=`\r
#ifdef GL_FRAGMENT_PRECISION_HIGH\r
precision highp float;\r
#else\r
precision mediump float;\r
#endif\r
\r
uniform vec2  uRes;\r
uniform vec2  uTilt;\r
uniform float uTime;\r
uniform float uDpr;\r
uniform vec3  uBackgroundColor;\r
uniform vec3  uBaseColor;\r
uniform vec3  uAccentColor;\r
uniform float uScale;\r
uniform float uThick;\r
uniform float uDetail;\r
uniform float uWarp;\r
uniform float uPolish;\r
uniform float uContrast;\r
uniform float uLight;

vec2 hash22(vec2 p) {\r
    vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));\r
    p3 += dot(p3, p3.yzx + 33.33);\r
    return fract((p3.xx + p3.yz) * p3.zy);\r
}\r
\r
float hash21(vec2 p) {\r
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);\r
    p3 += dot(p3, p3.yzx + 33.33);\r
    return fract((p3.x + p3.y) * p3.z);\r
}\r
\r
float vnoise(vec2 p) {\r
    vec2 i = floor(p);\r
    vec2 f = p - i;\r
    f = f * f * (3.0 - 2.0 * f);\r
    return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),\r
               mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x), f.y);\r
}\r
\r
float fbm(vec2 p) {\r
    float v = 0.0;\r
    float a = 0.5;\r
    for (int i = 0; i < 3; i++) {\r
        v += a * vnoise(p);\r
        p = p * 2.03 + vec2(19.3, 7.7);\r
        a *= 0.5;\r
    }\r
    return v / 0.875;\r
}

vec2 site(vec2 c, float jit, mat2 rt) {\r
    return vec2(0.5) + jit * (rt * (hash22(c) * 2.0 - 1.0));\r
}

const float SEAM = 0.055;

vec4 vedge(vec2 p, float jit, mat2 rt, float wide, out float cellR) {\r
    vec2 n = floor(p);\r
    vec2 f = p - n;\r
\r
    vec2 mg = vec2(0.0);\r
    vec2 mr = vec2(0.0);\r
    float md = 8.0;\r
    float ms = 8.0;\r
    for (int j = -1; j <= 1; j++) {\r
        for (int i = -1; i <= 1; i++) {\r
            vec2 g = vec2(float(i), float(j));\r
            vec2 r = g + site(n + g, jit, rt) - f;\r
            float d2 = dot(r, r);\r
            if (d2 < md) { md = d2; ms = d2; mr = r; mg = g; }\r
        }\r
    }\r
\r
    md = 8.0;\r
    vec2 gr = vec2(0.0, 1.0);\r
    for (int j = -2; j <= 2; j++) {\r
        for (int i = -2; i <= 2; i++) {
            if (wide < 0.5 && (i < -1 || i > 1 || j < -1 || j > 1)) continue;\r
            vec2 g = mg + vec2(float(i), float(j));\r
            vec2 r = g + site(n + g, jit, rt) - f;\r
            vec2 df = r - mr;\r
            float l2 = dot(df, df);\r
            if (l2 > 1e-6) {
                vec2 dir = df * inversesqrt(l2);\r
                float d = dot(0.5 * (mr + r), dir);\r

                float hb = clamp(0.5 + 0.5 * (md - d) / SEAM, 0.0, 1.0);\r
                md = mix(md, d, hb) - SEAM * hb * (1.0 - hb);\r
                gr = mix(gr, -dir, hb);\r
            }\r
        }\r
    }\r

    cellR = sqrt(ms) + md;\r
    return vec4(md, gr, hash21(n + mg + 0.5));\r
}

float smaxw(float a, float b, float k, out float wa) {\r
    wa = clamp(0.5 + 0.5 * (a - b) / k, 0.0, 1.0);\r
    return mix(b, a, wa) + k * wa * (1.0 - wa);\r
}\r
\r
float smin2f(float a, float b, float k) {\r
    float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);\r
    return mix(b, a, h) - k * h * (1.0 - h);\r
}

float capW(float w, float cellR) {
    float lim = 0.34 * cellR;\r
    return smin2f(w, lim, 0.35 * lim + 1e-5);\r
}\r
\r
float smin2(float a, float b, float k) {\r
    float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);\r
    return mix(b, a, h) - k * h * (1.0 - h);\r
}

vec3 env(vec3 r) {\r
    vec3 rn = normalize(r + vec3(1e-5));\r
    float c = clamp(rn.z, -1.0, 1.0);\r
    float s = mix(9.0, 68.0, uPolish);

    float v = 0.030;\r
    v += 0.46 * smoothstep(0.30, 0.98, c);
    v += 1.00 * exp(-s * 1.00 * (c - 0.74) * (c - 0.74));
    v += 0.30 * exp(-s * 1.60 * (c - 0.38) * (c - 0.38));
    v += 0.62 * exp(-s * 0.70 * (c - 0.06) * (c - 0.06));
    v -= 0.40 * exp(-s * 2.20 * (c - 1.00) * (c - 1.00));
    v += 0.09 * smoothstep(-1.0, 0.5, c);

    float az = atan(rn.y, rn.x);\r
    v *= 0.68 + 0.32 * cos(3.0 * az - uLight);\r
\r
    vec3 L = normalize(vec3(cos(uLight) * 0.62, sin(uLight) * 0.62, 0.55));\r
    float k = max(dot(rn, L), 0.0);\r
    v += 0.34 * k * k * k;
    v += 1.40 * pow(k, mix(12.0, 90.0, uPolish));
\r
    v = pow(max(v, 1e-5), uContrast);\r
    return mix(uBaseColor, uAccentColor, clamp(v * 0.72, 0.0, 1.0)) * v;\r
}\r
\r
vec3 rotY(vec3 v, float a) { float s = sin(a), c = cos(a); return vec3(v.x * c + v.z * s, v.y, -v.x * s + v.z * c); }\r
vec3 rotX(vec3 v, float a) { float s = sin(a), c = cos(a); return vec3(v.x, v.y * c - v.z * s, v.y * s + v.z * c); }

const float F1 = 1.0;\r
const float F2 = 2.45;\r
const float F3 = 5.90;\r
\r
void main() {\r
    vec2 uv = gl_FragCoord.xy / uRes;\r
    float aspect = uRes.x / uRes.y;\r
    vec2 q = (uv - 0.5) * vec2(aspect, 1.0) * uScale;\r
    float t = uTime;

    float px = uScale / uRes.y;\r
\r
    vec2 wv = vec2(fbm(q * 0.55 + vec2(0.0, t * 0.045)),\r
                   fbm(q * 0.55 + vec2(5.2, 1.3) - vec2(t * 0.038, 0.0))) - 0.5;\r
    vec2 qw = q + wv * uWarp;

    vec2 wv2 = vec2(fbm(q * 1.45 + vec2(3.1, 9.9) + vec2(0.0, t * 0.070)),\r
                    fbm(q * 1.45 + vec2(21.4, 2.2) - vec2(t * 0.061, 0.0))) - 0.5;\r
    vec2 qf = qw + wv2 * uWarp * 0.55;

    float wa0 = fbm(q * 0.30 + vec2(11.7, 3.1));\r
    float wb0 = fbm(q * 0.95 + vec2(41.2, 27.5));\r
    float wmod = 0.35 + 1.35 * pow(clamp(0.38 * wa0 + 0.62 * wb0, 0.0, 1.0), 1.20);\r
\r
    float a1 = t * 0.150, a2 = -t * 0.205, a3 = t * 0.265;\r
    mat2 r1 = mat2(cos(a1), sin(a1), -sin(a1), cos(a1));\r
    mat2 r2 = mat2(cos(a2), sin(a2), -sin(a2), cos(a2));\r
    mat2 r3 = mat2(cos(a3), sin(a3), -sin(a3), cos(a3));

    float cr1, cr2, cr3;\r
    vec4 e1 = vedge(qw * F1, 0.35, r1, 1.0, cr1);

    float d1 = e1.x / F1;\r
    float W1 = capW(0.105 * uThick * wmod, cr1 / F1);

    float det = clamp(uDetail, 0.0, 2.0);\r
    float on = clamp(det, 0.0, 1.0);\r
    float cid = fract(e1.w * 43.7 + 0.13);\r
    float thrM = 0.66 - 0.30 * det;\r
    float thrF = 0.82 - 0.36 * det;\r
    float gate2 = on * smoothstep(thrM, thrM + 0.16, cid);\r
    float gate3 = on * smoothstep(thrF, thrF + 0.18, e1.w);\r
\r
    vec4 e2 = vec4(8.0, 0.0, 1.0, 0.0);\r
    float d2 = 8.0;\r
    float W2 = 0.0;\r
    if (gate2 > 0.004) {\r
        e2 = vedge(qf * F2 + vec2(31.7, 12.4), 0.32, r2, 1.0, cr2);\r
        d2 = e2.x / F2;\r
        W2 = capW(0.042 * uThick * gate2 * (0.50 + 0.55 * wmod), cr2 / F2);\r
    }\r
\r
    vec4 e3 = vec4(8.0, 0.0, 1.0, 0.0);\r
    float d3 = 8.0;\r
    float W3 = 0.0;\r
    if (gate3 > 0.004) {\r
        e3 = vedge(qf * F3 + vec2(7.3, 41.9), 0.24, r3, 0.0, cr3);\r
        d3 = e3.x / F3;\r
        W3 = capW(0.0125 * uThick * gate3 * (0.50 + 0.55 * wmod), cr3 / F3);\r
    }

    float h1 = sqrt(max(W1 * W1 - d1 * d1, 0.0));\r
    float h2 = sqrt(max(W2 * W2 - d2 * d2, 0.0));\r
    float h3 = sqrt(max(W3 * W3 - d3 * d3, 0.0));\r

    vec2 g1 = -step(1e-7, h1) * min(d1 / max(h1, 1e-5), 9.0) * e1.yz;\r
    vec2 g2 = -step(1e-7, h2) * min(d2 / max(h2, 1e-5), 9.0) * e2.yz;\r
    vec2 g3 = -step(1e-7, h3) * min(d3 / max(h3, 1e-5), 9.0) * e3.yz;

    float k12 = 1.50 * max(min(W1, W2), 1e-4);\r
    float k13 = 1.80 * max(W3, 1e-4);\r
    float wa;\r
    float H = smaxw(h1, h2, k12, wa);\r
    vec2 G = mix(g2, g1, wa);\r
    H = smaxw(H, h3, k13, wa);\r
    G = mix(g3, G, wa);

    float sd = smin2(smin2(d1 - W1, d2 - W2, k12), d3 - W3, k13);\r
    float cov = smoothstep(0.75 * px, -0.75 * px, sd);

    vec2 rip = vec2(vnoise(q * 13.0), vnoise(q * 13.0 + vec2(7.7, 3.3))) - 0.5;\r
    vec3 n = normalize(vec3(-G * cov + rip * 0.12 * cov, 1.0));\r
    vec3 V = vec3(0.0, 0.0, 1.0);\r
    vec3 R = rotX(rotY(reflect(-V, n), uTilt.x), uTilt.y);\r
\r
    vec3 col = mix(uBackgroundColor, env(R), cov);

    vec2 gp = floor(gl_FragCoord.xy / max(uDpr, 1.0));\r
    col += (hash21(gp) - 0.5) * (1.6 / 255.0);\r
\r
    gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);\r
}\r
`,e=`\r
attribute vec4 a_pos;\r
void main() {\r
    gl_Position = a_pos;\r
}\r
`,t=`\r
precision highp float;\r
uniform float u_time;\r
uniform vec2 u_res;\r
uniform vec3 u_core;\r
uniform bool u_showCore;\r
uniform vec3 u_mid;\r
uniform vec3 u_accent;\r
uniform vec3 u_outer;\r
uniform float u_complexity;\r
uniform float u_bright;\r
uniform float u_rotSpeed;\r
\r
mat2 rot(float a) { float s = sin(a), c = cos(a); return mat2(c, -s, s, c); }\r
\r
float hash(vec2 p) {\r
    p = fract(p * vec2(123.34, 456.21));\r
    p += dot(p, p + 45.32);\r
    return fract(p.x * p.y);\r
}\r
\r
float noise(vec2 p) {\r
    vec2 i = floor(p); vec2 f = fract(p);\r
    f = f * f * (3.0 - 2.0 * f);\r
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),\r
               mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);\r
}\r
\r
float fbm(vec2 p) {\r
    float v = 0.0, a = 0.5;\r
    for (int i = 0; i < 7; i++) {\r
        v += a * noise(p); p *= rot(0.5); p *= 2.1; a *= 0.5;\r
    }\r
    return v;\r
}\r
\r
void main() {\r
    vec2 p = (gl_FragCoord.xy - 0.5 * u_res.xy) / min(u_res.y, u_res.x);\r
    float t = u_time * 0.1;\r
\r
    p *= rot(u_time * u_rotSpeed * 0.05);\r
\r
    float dist = length(p);\r
\r
    float angleNoise = fbm(p * 3.0 + t * 0.5) * 0.3;\r
    float distortedDist = dist + angleNoise * smoothstep(0.5, 0.0, dist);\r
\r
    vec2 nebP = p * u_complexity;\r
\r
    vec2 q = vec2(fbm(nebP + vec2(cos(t), sin(t))), fbm(nebP + 1.2));\r
    vec2 r = vec2(fbm(nebP + 4.0 * q + t), fbm(nebP + 4.0 * q + 2.8));\r
    float f = fbm(nebP + 4.0 * r);\r
\r
    float coreMask = smoothstep(0.8, 0.0, distortedDist) * (0.5 + 0.5 * smoothstep(0.1, 0.9, f));\r
    float coreGlow = exp(-3.0 * distortedDist);\r
\r
    vec3 colCore = u_showCore ? u_core * (coreMask * 2.0 + coreGlow * 1.5) : vec3(0.0);\r
\r
    float ring = smoothstep(0.05, 0.35, dist) * smoothstep(0.9, 0.3, dist);\r
    float filament = pow(f, 1.2);\r
\r
    vec3 colMix = mix(u_mid, u_accent, smoothstep(0.2, 0.6, f));\r
    colMix = mix(colMix, u_outer, smoothstep(0.4, 0.9, f));\r
    vec3 colOuter = colMix * ring * filament * 2.0;\r
\r
    float dust = smoothstep(0.3, 0.9, fbm(nebP * 1.5 + r));\r
    dust = mix(1.0, dust, smoothstep(0.0, 0.3, dist));\r
\r
    vec3 finalCol = (colCore + colOuter) * dust * u_bright;\r
    finalCol += u_showCore ? u_mid * coreMask * ring * 0.8 : vec3(0.0);

    float lum = max(finalCol.r, max(finalCol.g, finalCol.b));\r
    gl_FragColor = vec4(finalCol, clamp(lum, 0.0, 1.0));\r
}\r
`,c=`\r
attribute vec2 a_pos;\r
void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }\r
`,l=`\r
#ifdef GL_FRAGMENT_PRECISION_HIGH\r
precision highp float;\r
#else\r
precision mediump float;\r
#endif\r
\r
uniform vec2  uRes;\r
uniform float uTime;\r
uniform vec3  uTop;\r
uniform vec3  uLow;\r
\r
float sat(float x) { return clamp(x, 0.0, 1.0); }\r
\r
float h21(vec2 p) {\r
    p = fract(p * vec2(123.34, 456.21));\r
    p += dot(p, p + 34.56);\r
    return fract(p.x * p.y);\r
}\r
\r
float vnoise(vec2 p) {\r
    vec2 i = floor(p), f = fract(p);\r
    f = f * f * (3.0 - 2.0 * f);\r
    return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x),\r
               mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y);\r
}\r
\r
float fbm4(vec2 p) {\r
    float s = 0.0, a = 0.5;\r
    for (int i = 0; i < 4; i++) { s += a * vnoise(p); p = p * 2.1 + vec2(3.1, 1.7); a *= 0.5; }\r
    return s;\r
}\r
\r
void main() {\r
    vec2 uv = gl_FragCoord.xy / uRes;\r
    vec3 c = mix(uLow, uTop, pow(sat(uv.y), 0.85));\r
    float cl = fbm4(vec2(uv.x * 2.4 + uTime * 0.012, uv.y * 3.4));\r
    c = mix(c, vec3(1.0), sat((cl - 0.52) * 1.5) * 0.55 * smoothstep(0.28, 1.0, uv.y));\r
    gl_FragColor = vec4(c, 1.0);\r
}\r
`,f=`\r
#ifdef GL_FRAGMENT_PRECISION_HIGH\r
precision highp float;\r
#else\r
precision mediump float;\r
#endif\r
\r
uniform vec3 uHaze;\r
varying vec3 vCol;\r
varying float vFog;\r
\r
void main() {\r
    gl_FragColor = vec4(mix(vCol, uHaze, vFog * 0.82), 1.0);\r
}\r
`,i=`\r
precision highp float;\r
attribute vec2 a_xz;\r
\r
uniform float uAspect;\r
uniform float uF;\r
uniform vec3  uEye;\r
uniform float uPitch;\r
uniform vec3  uBase;\r
\r
varying vec3 vCol;\r
varying float vFog;\r
\r
float h21(vec2 p) {\r
    p = fract(p * vec2(123.34, 456.21));\r
    p += dot(p, p + 34.56);\r
    return fract(p.x * p.y);\r
}\r
\r
uniform float uTerrain;\r
float hill(vec2 b) {\r
    return uTerrain * (\r
          0.42 * sin(b.x * 0.155 + 0.6) * cos(b.y * 0.105)\r
        + 0.30 * sin(b.y * 0.185 + 1.1)\r
        - 0.10 * cos(b.x * 0.34 - b.y * 0.2)\r
    );\r
}\r
\r
void main() {\r
    vec2 b = a_xz;\r
    vec3 P = vec3(b.x, hill(b) - 0.012, b.y);\r
    vec3 rel = P - uEye;\r
    float cp = cos(uPitch), sp = sin(uPitch);\r
    float wx = rel.x;\r
    float wy = rel.y * cp - rel.z * sp;\r
    float depth = max(-rel.y * sp - rel.z * cp, 0.05);\r
    gl_Position = vec4(uF * wx / uAspect, uF * wy, 1.00334 * depth - 0.2003, depth);\r
\r
    float e = 0.55;\r
    vec3 n = normalize(vec3(\r
        hill(b - vec2(e, 0.0)) - hill(b + vec2(e, 0.0)),\r
        2.0 * e,\r
        hill(b - vec2(0.0, e)) - hill(b + vec2(0.0, e))\r
    ));\r
    float lam = 0.42 + 0.58 * clamp(dot(n, normalize(vec3(-0.35, 0.80, 0.48))), 0.0, 1.0);\r
    vCol = uBase * (0.55 + 0.85 * lam) * (0.80 + 0.35 * h21(b * 1.7));\r
    vFog = clamp((depth - 8.0) / 26.0, 0.0, 1.0);\r
}\r
`,u=`\r
precision highp float;\r
attribute vec2 a_base;\r
attribute vec2 a_param;\r
attribute vec2 a_rand;\r
\r
uniform float uTime;\r
uniform float uAspect;\r
uniform float uF;\r
uniform vec3  uEye;\r
uniform float uPitch;\r
uniform vec2  uPush;\r
uniform float uPushAmt;\r
uniform float uReach;\r
uniform float uHeight;\r
uniform float uWind;\r
uniform float uGust;\r
uniform vec2  uWindDir;\r
uniform vec3  uBase;\r
uniform vec3  uTip;\r
\r
varying vec3 vCol;\r
varying float vFog;\r
\r
float h21(vec2 p) {\r
    p = fract(p * vec2(123.34, 456.21));\r
    p += dot(p, p + 34.56);\r
    return fract(p.x * p.y);\r
}\r
\r
uniform float uTerrain;\r
float hill(vec2 b) {\r
    return uTerrain * (\r
          0.42 * sin(b.x * 0.155 + 0.6) * cos(b.y * 0.105)\r
        + 0.30 * sin(b.y * 0.185 + 1.1)\r
        - 0.10 * cos(b.x * 0.34 - b.y * 0.2)\r
    );\r
}\r
\r
void main() {\r
    vec2 base = a_base;\r
    float v = a_param.x;\r
    float side = a_param.y;\r
\r
    float y0 = hill(base);\r
    float h = (0.16 + 0.20 * a_rand.x) * uHeight;\r
    float ang = a_rand.y * 6.2831853;\r
    vec2 lean = normalize(uWindDir + 0.55 * vec2(cos(ang), sin(ang)));\r
\r
    float wind = sin(uTime * 1.25 + base.x * 0.55 + base.y * 0.30 + a_rand.x * 6.28) * 0.5 + 0.5;\r
    float gust = 1.0 - uGust * 0.5 + uGust * 0.5 * sin(uTime * 0.42 - base.y * 0.16);\r
    float bend = (0.10 + 0.16 * wind) * gust * uWind;\r
\r
    vec2 dp = base - uPush;\r
    float dl = length(dp) + 1e-4;\r
    float push = uPushAmt * exp(-dl * dl / max(uReach, 0.05));\r
\r
    vec2 off = lean * bend * v * v + (dp / dl) * push * v * v * 0.75;\r
    float drop = 1.0 - 0.30 * dot(off, off) / max(h * h, 1e-4);\r
    vec3 P = vec3(base.x + off.x, y0 + h * v * clamp(drop, 0.45, 1.0), base.y + off.y);\r
\r
    vec2 perp = normalize(mix(vec2(1.0, 0.0), vec2(-lean.y, lean.x), 0.40));\r
    float wdt = (0.0080 + 0.0040 * a_rand.y) * (1.0 - 0.88 * v);\r
    P.xz += perp * side * wdt;\r
\r
    vec3 rel = P - uEye;\r
    float cp = cos(uPitch), sp = sin(uPitch);\r
    float wx = rel.x;\r
    float wy = rel.y * cp - rel.z * sp;\r
    float depth = max(-rel.y * sp - rel.z * cp, 0.05);\r
    gl_Position = vec4(uF * wx / uAspect, uF * wy, 1.00334 * depth - 0.2003, depth);\r
\r
    vec3 nrm = normalize(vec3(lean.x * 0.55, 1.0, lean.y * 0.55));\r
    float lam = 0.34 + 0.66 * clamp(dot(nrm, normalize(vec3(-0.35, 0.80, 0.48))), 0.0, 1.0);\r
    vec3 c = mix(uBase, uTip, pow(v, 0.85));\r
    c *= 0.55 + 0.45 * lam;\r
    c *= 0.70 + 0.42 * h21(base * 3.1);\r
    c *= mix(0.42, 1.0, pow(v, 0.7));\r
    vCol = c;\r
    vFog = clamp((depth - 8.0) / 26.0, 0.0, 1.0);\r
}\r
`,s=`\r
precision highp float;\r
attribute vec2 aPos;\r
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }\r
`,v=`\r
precision highp float;\r
\r
#define MAX_STEPS 80\r
#define ESCAPE_STEPS 16\r
\r
uniform vec2  uBuf;
uniform vec2  uRes;
uniform vec2  uAngles;
uniform float uFlow;
uniform float uScale;
uniform float uThick;
uniform float uDist;
uniform float uFog;
uniform vec3  uBase;\r
\r
mat2 rot2D(float a) {\r
    return mat2(cos(a), -sin(a), sin(a), cos(a));\r
}

float sdBoxFrame(vec3 p, vec3 b, float e) {\r
       p = abs(p)-b;\r
  vec3 q = abs(p+e)-e;\r
  return min(min(\r
      length(max(vec3(p.x,q.y,q.z),0.0))+min(max(p.x,max(q.y,q.z)),0.0),\r
      length(max(vec3(q.x,p.y,q.z),0.0))+min(max(q.x,max(p.y,q.z)),0.0)),\r
      length(max(vec3(q.x,q.y,p.z),0.0))+min(max(q.x,max(q.y,p.z)),0.0));\r
}

float map(vec3 p) {\r
    vec3 c = p * uScale;\r
    c.z += uFlow;\r
    vec3 q = fract(c) - 0.5;\r
    return sdBoxFrame(q, vec3(0.500), uThick) / uScale;\r
}\r
\r
void main() {
    vec2 coord = vec2(gl_FragCoord.x / uBuf.x, 1.0 - gl_FragCoord.y / uBuf.y);\r
    vec2 uv = (coord * 2.0 - 1.0) * vec2(uRes.x / uRes.y, 1.0);\r
\r
    vec3 ro = vec3(0.0, 0.0, -uDist);\r
    vec3 rd = normalize(vec3(uv, 1.0));\r
\r
    ro.yz *= rot2D(-uAngles.y);\r
    rd.yz *= rot2D(-uAngles.y);\r
    ro.xz *= rot2D(-uAngles.x);\r
    rd.xz *= rot2D(-uAngles.x);

    float t = 0.0;\r
    for (int i = 0; i < ESCAPE_STEPS; i++) {\r
        float d = map(ro + rd * t);\r
        if (d > 0.0) break;\r
        t += -d + 0.0020;\r
    }\r
\r
    for (int i = 0; i < MAX_STEPS; i++) {\r
        vec3 p = ro + rd * t;\r
        float d = map(p);\r
        t += d;\r
        if (d < 0.0010 || t > 100.0) break;\r
    }\r
\r
    float a = clamp(t * uFog, 0.0, 1.0);\r
    gl_FragColor = vec4(uBase * a, a);
}\r
`,m=`\r
attribute vec2 a_pos;\r
void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }\r
`,p=`\r
#ifdef GL_FRAGMENT_PRECISION_HIGH\r
precision highp float;\r
#else\r
precision mediump float;\r
#endif\r
\r
uniform vec2  uRes;\r
uniform float uTime;\r
uniform vec2  uMouse;\r
uniform float uHover;\r
uniform vec3  uBg;\r
uniform vec3  uBase;\r
uniform vec3  uAccent;\r
uniform vec3  uHigh;\r
uniform float uCount;\r
uniform float uBend;\r
uniform float uSpread;\r
uniform float uWStart;\r
uniform float uWEnd;\r
uniform float uAxis;\r
uniform float uDir;\r
uniform float uPosX;\r
uniform float uPosY;\r
uniform float uThick;\r
uniform float uFlow;\r
uniform float uPulses;\r
uniform float uGrab;\r
uniform float uGrain;\r
\r
float sat(float x) { return clamp(x, 0.0, 1.0); }\r
\r
float h21(vec2 p) {\r
    p = fract(p * vec2(123.34, 456.21));\r
    p += dot(p, p + 34.56);\r
    return fract(p.x * p.y);\r
}\r
\r
float vnoise(vec2 p) {\r
    vec2 i = floor(p), f = fract(p);\r
    f = f * f * (3.0 - 2.0 * f);\r
    float a = h21(i), b = h21(i + vec2(1.0, 0.0));\r
    float c = h21(i + vec2(0.0, 1.0)), d = h21(i + vec2(1.0, 1.0));\r
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);\r
}\r
\r
float fbm5(vec2 p) {\r
    float s = 0.0, a = 0.5;\r
    for (int i = 0; i < 5; i++) { s += a * vnoise(p); p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; }\r
    return s;\r
}\r
\r
float fbm3(vec2 p) {\r
    float s = 0.0, a = 0.5;\r
    for (int i = 0; i < 3; i++) { s += a * vnoise(p); p = p * 2.07 + vec2(4.1, 2.3); a *= 0.5; }\r
    return s;\r
}\r
\r
void main() {\r
    float ar = uRes.x / max(uRes.y, 1.0);\r
    vec2 uv = gl_FragCoord.xy / uRes;\r
    vec2 p = (uv - 0.5) * vec2(ar, 1.0);\r
    float t = uTime;\r
\r
    vec2 pAdj = p - vec2(uPosX * ar, uPosY) * 0.5;\r
\r
    vec3 col = uBg;\r
    vec2 sm = p - vec2(-0.05, -0.28);\r
    col += uBase * exp(-pow(length(sm * vec2(0.75, 1.9)) / 0.42, 1.7)) * 0.50\r
         * (0.6 + 0.6 * fbm3(p * 2.4 + vec2(t * 0.05, 0.0)));\r
\r
    float extent = mix(ar, 1.0, uAxis);\r
    float along = mix(pAdj.x, pAdj.y, uAxis) * uDir;\r
    float across = mix(pAdj.y, pAdj.x, uAxis);

    float s01 = sat((along + extent * 0.5) / max(extent, 0.001));\r
    vec2 ptrRaw = (uMouse - 0.5) * vec2(ar, 1.0);\r
    float ptrAlong = mix(ptrRaw.x, ptrRaw.y, uAxis) * uDir;\r
    float ptrAcross = mix(ptrRaw.y, ptrRaw.x, uAxis);\r
\r
    float kAlong = -0.18;\r
    float kAcross = 0.10;\r
    vec3 acc = vec3(0.0);\r
    float surge = 0.0;\r
\r
    for (int i = 0; i < 48; i++) {\r
        if (float(i) >= uCount) break;\r
        float fi = float(i) / max(uCount - 1.0, 1.0);\r
        float o = fi - 0.5;\r
        float rnd = h21(vec2(fi * 7.31, 2.0));\r
\r
        float kAlongi = kAlong + o * 0.10 + (rnd - 0.5) * 0.03;\r
        float bi = uBend * (0.88 + 0.24 * rnd);\r
        float spread = uSpread * mix(uWStart, uWEnd, s01) * (0.090 + 0.34 * sat((along - kAlong) * 0.85 + 0.25));\r
        float bendAlong = sqrt((along - kAlongi) * (along - kAlongi) + 0.0035);\r
        float yy = kAcross + o * spread - bi * bendAlong + 0.008 * sin(along * 3.0 + fi * 19.0);\r
\r
        float gx = exp(-pow((along - ptrAlong) / max(uGrab * 0.30, 0.02), 2.0));\r
        yy = mix(yy, ptrAcross + o * spread * 0.55, gx * 0.60 * uHover);\r
\r
        float dd = (across - yy) / (uThick * 0.0038);\r
        float core = 1.0 / (1.0 + dd * dd * 9.0);\r
        float sheath = 1.0 / (1.0 + dd * dd * 0.6);\r
\r
        float ph = s01 * uPulses - t * uFlow * 0.55 - rnd * 0.22;\r
        float f = fract(ph);\r
        float pulse = exp(-pow((f - 0.55) / 0.15, 2.0));\r
        float w = (0.22 + 1.60 * pulse) * (0.55 + 0.45 * rnd);\r
\r
        acc += (uHigh * core * 1.45 + uAccent * sheath * 0.20) * w;\r
        surge += core * gx;\r
    }\r
\r
    float feed = smoothstep(0.0, 0.09, s01) * smoothstep(1.02, 0.30, s01);\r
    col += acc * feed * 0.20;\r
    col += uHigh * surge * 0.05 * uHover;\r
    col += (h21(gl_FragCoord.xy + fract(uTime) * 71.0) - 0.5) * uGrain;\r
\r
    gl_FragColor = vec4(max(col, 0.0), 1.0);\r
}\r
`,d=`\r
    varying vec2 vUv;\r
    void main() {\r
        vUv = uv;\r
        gl_Position = vec4(position.xy, 0.0, 1.0);\r
    }\r
`,x=`\r
    precision highp float;\r
\r
    uniform vec2 uResolution;\r
    uniform vec3 uSmoke;\r
    uniform vec3 uDeep;\r
    uniform vec3 uEmber;\r
    uniform float uTime;\r
    uniform float uDetail;\r
    uniform float uTurbulence;\r
    uniform float uSwirl;\r
    uniform float uDensity;\r
    uniform float uContrast;\r
    uniform float uEmberAmount;\r
    uniform float uZoom;\r
\r
    varying vec2 vUv;\r
\r
    float hash(vec2 p) {\r
        p = fract(p * vec2(123.34, 456.21));\r
        p += dot(p, p + 45.32);\r
        return fract(p.x * p.y);\r
    }

    float noise(vec2 p) {\r
        vec2 i = floor(p);\r
        vec2 f = fract(p);\r
        vec2 u = f * f * (3.0 - 2.0 * f);\r
        float a = hash(i);\r
        float b = hash(i + vec2(1.0, 0.0));\r
        float c = hash(i + vec2(0.0, 1.0));\r
        float d = hash(i + vec2(1.0, 1.0));\r
        return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);\r
    }

    float fbm(vec2 p) {\r
        float sum = 0.0;\r
        float amp = 0.5;\r
        float norm = 0.0;\r
        for (int i = 0; i < 6; i++) {\r
            float w = clamp(uDetail - float(i), 0.0, 1.0);\r
            sum += noise(p) * amp * w;\r
            norm += amp * w;\r
            p *= 2.02;\r

            p = mat2(0.8, 0.6, -0.6, 0.8) * p;\r
            amp *= 0.5;\r
        }\r
        return sum / max(0.0001, norm);\r
    }\r
\r
    void main() {\r
        vec2 uv = (vUv - 0.5) * uZoom;\r
        uv.x *= uResolution.x / max(1.0, uResolution.y);

        float r = length(uv);\r
        float a = atan(uv.y, uv.x) + uSwirl / (r + 0.35) - uTime * 0.6;\r
        vec2 p = vec2(cos(a), sin(a)) * r;

        vec2 q = vec2(fbm(p * 1.6 + uTime * 0.15), fbm(p * 1.6 - uTime * 0.11));\r
        vec2 s = vec2(\r
            fbm(p * 2.1 + q * uTurbulence * 4.0 + uTime * 0.2),\r
            fbm(p * 2.1 - q * uTurbulence * 4.0 - uTime * 0.17)\r
        );\r
        float f = fbm(p * 2.6 + s * uTurbulence * 4.0);

        float fall = exp(-r * r * 1.1);\r
        float d = pow(clamp(f * uDensity * 3.2 * fall, 0.0, 1.0), uContrast);

        vec3 col = mix(uDeep, uSmoke, pow(d, 0.6));

        float heat = pow(max(dot(s, s), 0.0), 1.2) * exp(-r * 2.2);\r
        col += uEmber * heat * uEmberAmount * 6.0;\r
\r
        float alpha = clamp(d * 1.15, 0.0, 1.0);\r
        gl_FragColor = vec4(col * alpha, alpha);\r
    }\r
`,h=`\r
attribute vec2 aPos;\r
void main(){ gl_Position = vec4(aPos, 0.0, 1.0); }\r
`,g=`\r
precision highp float;\r
\r
uniform vec2  iResolution;\r
uniform vec2  iMouse;\r
uniform float iTime;\r
uniform float uEmotion;\r
uniform vec3  uIntense;\r
uniform vec3  uCalm;\r
uniform vec3  uBg;\r
uniform float uScale;\r
uniform float uWarp;\r
uniform float uRidge;\r
uniform float uContrast;\r
uniform float uReach;\r
uniform float uHover;\r
uniform float uSwirl;\r
uniform float uPointer;\r
\r
const mat2 R2 = mat2(0.80, 0.60, -0.60, 0.80);\r
\r
float hash21(vec2 p){\r
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);\r
}\r
\r
float vnoise(vec2 p){\r
    vec2 i = floor(p);\r
    vec2 f = fract(p);\r
    vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);\r
    float a = hash21(i);\r
    float b = hash21(i + vec2(1.0, 0.0));\r
    float c = hash21(i + vec2(0.0, 1.0));\r
    float d = hash21(i + vec2(1.0, 1.0));\r
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);\r
}\r
\r
float fbm(vec2 p){\r
    float sum  = 0.0;\r
    float amp  = 0.5;\r
    float norm = 0.0;\r
    for (int i = 0; i < 4; i++){\r
        float v = vnoise(p);\r
        v = mix(v, abs(v * 2.0 - 1.0), uRidge);\r
        sum  += amp * v;\r
        norm += amp;\r
        p = R2 * p * 2.03 + 7.13;\r
        amp *= 0.5;\r
    }\r
    return sum / max(norm, 1e-4);\r
}\r
\r
void main(){\r
    float h = max(iResolution.y, 1.0);\r
    vec2 sp = (gl_FragCoord.xy - 0.5 * iResolution) / h;\r
    vec2 mp = (iMouse - 0.5 * iResolution) / h;\r
\r
    float reach = max(uReach / h, 1e-4);\r
    vec2  d = sp - mp;\r
    float r = length(d);\r
    float infl = uPointer * uHover * exp(-(r * r) / (reach * reach));\r
\r
    float ang = infl * uSwirl;\r
    float cs = cos(ang);\r
    float sn = sin(ang);\r
    sp = mp + mat2(cs, -sn, sn, cs) * d;\r
    sp += d * (infl * 0.30) / max(r, 1e-3);\r
\r
    float tt = iTime * mix(1.55, 0.55, uEmotion);\r
    vec2 p = sp * uScale;\r
\r
    vec2 q = vec2(\r
        fbm(p + vec2(0.0, tt * 0.16)),\r
        fbm(p + vec2(5.2, 1.3) - vec2(tt * 0.12, 0.0))\r
    );\r
    float f = fbm(p + uWarp * q + vec2(tt * 0.05, -tt * 0.04));\r
\r
    float v = pow(clamp(f, 0.0, 1.0), uContrast);\r
    v = clamp(v + infl * 0.22, 0.0, 1.0);\r
\r
    vec3 mood = mix(uIntense, uCalm, uEmotion);\r
    vec3 col = mix(uBg, mood, smoothstep(0.12, 0.92, v));\r
    col += mood * pow(v, 5.0) * 0.9;\r
\r
    gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);\r
}\r
`,y=`\r
attribute vec2 a_pos;\r
void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }\r
`,b=`\r
#ifdef GL_FRAGMENT_PRECISION_HIGH\r
precision highp float;\r
#else\r
precision mediump float;\r
#endif\r
\r
uniform vec2  uRes;\r
uniform float uTime;\r
uniform float uPitch;
uniform vec3  uSky;
uniform vec3  uBase;
uniform vec3  uAccent;
uniform float uRain;
uniform float uCover;
uniform float uPScale;
uniform float uReflect;
uniform float uRipple;
uniform float uStreak;
uniform vec2  uCursor;
uniform float uReach;
uniform float uGlow;
uniform float uPulseAmp;
uniform float uEngaged;\r
uniform vec4  uPulses[8];
uniform float uNow;\r
\r
const float CAM_H = 1.0;
const float TANH  = 0.45;
const float FOG_K = 0.055;\r
const float RIP   = 7.0;
const float PULSE_SPEED = 1.1;
const float PULSE_K = 14.0;
const float PULSE_W = 0.16;
\r
float sq(float x) { return x * x; }

float hash12(vec2 p) {\r
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);\r
    p3 += dot(p3, p3.yzx + 19.19);\r
    return fract((p3.x + p3.y) * p3.z);\r
}\r
\r
vec2 hash22(vec2 p) {\r
    vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));\r
    p3 += dot(p3, p3.yzx + 19.19);\r
    return fract((p3.xx + p3.yz) * p3.zy);\r
}\r
\r
float vn(vec2 p) {\r
    vec2 i = floor(p);\r
    vec2 f = fract(p);\r
    f = f * f * (3.0 - 2.0 * f);\r
    return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), f.x),\r
               mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), f.x), f.y);\r
}\r
\r
float fbm3(vec2 p) {\r
    float v = 0.0;\r
    float a = 0.5;\r
    for (int i = 0; i < 3; i++) {\r
        v += a * vn(p);\r
        p = p * 2.07 + vec2(31.4, 17.1);\r
        a *= 0.5;\r
    }\r
    return v / 0.875;\r
}\r
\r
float fbm4(vec2 p) {\r
    float v = 0.0;\r
    float a = 0.5;\r
    for (int i = 0; i < 4; i++) {\r
        v += a * vn(p);\r
        p = p * 2.03 + vec2(11.7, 53.3);\r
        a *= 0.5;\r
    }\r
    return v / 0.9375;\r
}

vec2 rippleGrad(vec2 uv, float time) {\r
    vec2 p0 = floor(uv);\r
    vec2 circles = vec2(0.0);\r
    for (int j = -1; j <= 1; ++j) {\r
        for (int i = -1; i <= 1; ++i) {\r
            vec2 pi = p0 + vec2(float(i), float(j));\r
            vec2 p = pi + hash22(pi);\r
\r
            float t = fract(0.3 * time + hash12(pi));\r
            vec2 v = p - uv;\r
            float len = length(v);\r

            vec2 dir = v / max(len, 1e-5);\r
            float d = len - 2.0 * t;\r
\r
            float h = 1e-3;\r
            float d1 = d - h;\r
            float d2 = d + h;\r
            float c1 = sin(31.0 * d1) * smoothstep(-0.6, -0.3, d1) * smoothstep(0.0, -0.3, d1);\r
            float c2 = sin(31.0 * d2) * smoothstep(-0.6, -0.3, d2) * smoothstep(0.0, -0.3, d2);\r
            circles += 0.5 * dir * ((c2 - c1) / (2.0 * h) * (1.0 - t) * (1.0 - t));\r
        }\r
    }\r
    return circles / 9.0;\r
}

vec3 pulseInfo(vec2 P) {\r
    vec3 acc = vec3(0.0);\r
    for (int i = 0; i < 8; i++) {\r
        vec4 pl = uPulses[i];\r
        if (pl.w < 0.5) continue;\r
        float age = uNow - pl.z;\r
        if (age < 0.0) continue;\r
        vec2 v = P - pl.xy;\r
        float r = length(v);\r
        vec2 dir = v / max(r, 1e-5);\r
        float rad = age * PULSE_SPEED;\r
        float band = exp(-sq((r - rad) / PULSE_W));\r

        float amp = exp(-age * 0.9) / (1.0 + rad * 1.5);\r
        acc.xy += dir * sin(PULSE_K * (r - rad)) * band * amp;\r
        float disc = 1.0 - smoothstep(rad * 0.75, rad * 1.15, r);\r
        acc.z = max(acc.z, disc * exp(-age * 0.9));\r
    }\r
    return acc;\r
}

vec3 env(vec3 d) {\r
    float up = clamp(d.y, -1.0, 1.0);\r
    vec3 zen = uSky * 0.7;\r
    vec3 hor = mix(uSky, uAccent, 0.5);\r
    vec3 c = mix(hor, zen, smoothstep(0.0, 0.5, up));\r
    c = mix(c * 0.35, c, smoothstep(-0.2, 0.0, up));\r
\r
    float band = exp(-sq(up / 0.06));\r
    float az = atan(d.z, d.x);\r
    float lamps = 0.0;\r
    for (int i = 0; i < 4; i++) {\r
        float fi = float(i);\r
        float a0 = -2.30 + fi * 1.37;\r
        lamps += exp(-sq((az - a0) / 0.11)) * (0.55 + 0.45 * fract(fi * 0.37 + 0.2));\r
    }\r
    c += uAccent * band * lamps * 2.4;\r
    c += mix(uAccent, vec3(1.0, 0.86, 0.62), 0.65) * band * 0.30;\r
    return c;\r
}

float streaks(vec2 S, float t) {\r
    float s = 0.0;\r
    for (int i = 0; i < 3; i++) {\r
        float fi = float(i);\r
        float sc = 26.0 + fi * 20.0;\r
        vec2 q = S * sc;\r
        q.x += q.y * 0.11;\r

        q.y += t * (5.5 + fi * 3.0);\r
        vec2 id = floor(q);\r
        vec2 f = fract(q);\r
        float h = hash12(id + fi * 31.7);\r
        float present = step(0.70, h);\r
        float cx = 0.2 + 0.6 * fract(h * 17.3);\r
        float line = smoothstep(0.055, 0.0, abs(f.x - cx))\r
                   * smoothstep(0.0, 0.10, f.y)\r
                   * (1.0 - smoothstep(0.10, 0.62, f.y));\r
        s += present * line * (0.5 + 0.5 * fract(h * 7.1));\r
    }\r
    return s;\r
}\r
\r
void main() {\r
    vec2 q = (2.0 * gl_FragCoord.xy - uRes) / uRes.y;

    vec3 rc = normalize(vec3(q * TANH, -1.0));\r
    float cp = cos(uPitch);\r
    float sp = sin(uPitch);\r
    vec3 rd = vec3(rc.x, rc.y * cp + rc.z * sp, -rc.y * sp + rc.z * cp);\r
\r
    vec3 col;\r
    float sky = 1.0;\r
\r
    if (rd.y < -1e-3) {\r
        sky = 0.0;\r
        float t = min(CAM_H / -rd.y, 400.0);\r
        vec2 P = vec2(rd.x, rd.z) * t;

        float fp = t * t * (2.0 * TANH / uRes.y) / CAM_H;

        float pn = fbm4(P * uPScale + vec2(3.0, 0.0));\r
        float lo = mix(0.74, 0.20, uCover);\r
        float puddle = smoothstep(lo, lo + 0.09, pn);\r
        puddle *= 1.0 / (1.0 + sq(fp * uPScale * 2.0));

        float wetProgress = clamp(smoothstep(0.0, 0.75, uRain), 0.0, 1.0);\r
        float ripProgress = clamp(smoothstep(0.55, 1.0, uRain), 0.0, 1.0);\r
        vec3 pulse = pulseInfo(P);\r
        float wet = clamp(puddle * wetProgress\r
                        + pulse.z * 0.6 * uEngaged * min(uPulseAmp, 1.0), 0.0, 1.0);

        float ripFade = 1.0 / (1.0 + sq(fp * RIP * 5.0));\r

        vec2 g = rippleGrad(P * RIP, uTime) * (0.85 * uRipple * ripProgress * ripFade * wet);\r
        g += pulse.xy * (2.2 * uPulseAmp * uEngaged);\r
        vec3 N = normalize(vec3(-g.x, 1.0, -g.y));

        float grainFade = 1.0 / (1.0 + sq(fp * 26.0));\r
        float grain = fbm3(P * 26.0);\r
        float gravel = step(0.72, hash12(floor(P * 150.0)));\r
        vec3 albedo = uBase * (0.45 + 1.15 * mix(0.5, grain, grainFade));\r
        albedo *= 1.0 + 0.34 * (gravel - 0.5) * grainFade;\r

        albedo *= mix(1.0, 0.42, wet);

        vec3 amb = mix(uSky, uAccent, 0.25) * 3.0;\r
        col = albedo * amb * (0.55 + 0.45 * N.y);\r

        col += mix(uSky, uAccent, 0.5) * wet * 0.10;

        vec3 R = reflect(rd, N);\r
        float F = 0.03 + 0.97 * pow(1.0 - clamp(dot(N, -rd), 0.0, 1.0), 5.0);\r

        float refl = mix(0.02, 1.0, wet) * uReflect;\r
        col += env(R) * F * refl;

        if (uEngaged > 0.5 && uGlow > 0.0) {\r
            float rr = length(P - uCursor);\r
            float pool = exp(-sq(rr / max(uReach, 1e-3)));\r

            col += uAccent * pool * uGlow * (0.10 + 0.90 * wet);\r
        }

        vec3 far = env(normalize(vec3(rd.x, 0.012, rd.z)));\r
        col = mix(col, far, 1.0 - exp(-t * FOG_K));\r
    } else {\r
        col = env(rd);\r
    }

    vec2 S = gl_FragCoord.xy / uRes.y;\r
    float rainNear = clamp(smoothstep(0.0, 0.5, uRain), 0.0, 1.0);\r
    col += mix(vec3(1.0), uAccent, 0.45) * streaks(S, uTime) * 0.30 * uStreak * rainNear;

    vec2 v = (2.0 * gl_FragCoord.xy - uRes) / uRes.y;\r
    float vig = smoothstep(0.72, 1.75, length(v * vec2(0.68, 1.0)));\r
    col *= 1.0 - 0.72 * vig;\r
    float fy = gl_FragCoord.y / uRes.y;\r
    col = mix(col, col * vec3(0.84, 0.89, 1.20), (1.0 - smoothstep(0.0, 0.5, fy)) * 0.22);\r
    col = mix(col, col * vec3(1.18, 1.06, 0.86), smoothstep(0.55, 1.0, fy) * 0.30);

    col += (hash12(gl_FragCoord.xy * 0.41 + fract(uTime)) - 0.5) * 0.010;\r
\r
    gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);\r
}\r
`;export{r as C,l as G,v as L,g as M,b as R,n as a,a as b,o as c,t as d,e,c as f,f as g,i as h,u as i,s as j,p as k,m as l,d as m,x as n,h as o,y as p};
