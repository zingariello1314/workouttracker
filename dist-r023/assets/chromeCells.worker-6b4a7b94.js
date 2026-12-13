(function(){"use strict";const D="accretion-disc-03",A="particle-saturn";function E(r,o,t,a){const i=typeof r=="number"&&Number.isFinite(r)?r:Number(r);return Number.isFinite(i)?Math.max(o,Math.min(t,i)):a}function G(r,o){const t=String(r||"").trim();return/^#[0-9a-fA-F]{6}$/.test(t)?t.toLowerCase():o}function e(r,o,t,a,i,l){return{key:r,label:o,type:"range",min:t,max:a,step:i,fallback:l}}function n(r,o,t){return{key:r,label:o,type:"color",fallback:t}}function f(r,o,t){return{key:r,label:o,type:"toggle",fallback:t}}function h(r,o,t,a){return{key:r,label:o,type:"select",options:t,fallback:a}}const N={[D]:{baseId:D,title:"Disque d'accrétion",fields:[n("background","Fond","#000000"),n("baseColor","Couleur de base","#1900ff"),n("accentColor","Couleur d'accent","#a0c0ff"),e("density","Densité",1,70,1,61),e("dotSize","Taille des points",10,160,1,127),e("speed","Vitesse",0,150,1,100),e("distance","Distance",80,400,1,220)],groups:[{id:"field",label:"Champ",fields:[e("scatter","Dispersion",0,100,1,0),e("blur","Flou",0,100,1,0)]},{id:"disc",label:"Disque",fields:[e("tilt","Inclinaison",-30,70,1,14),e("core","Noyau",0,40,1,7),e("arms","Bras",1,8,1,4)]},{id:"jets",label:"Jets",fields:[e("jetAmount","Quantité",0,100,1,0),e("jetLength","Longueur",0,400,1,200),e("jetSpread","Ouverture",0,80,1,34)]}]},[A]:{baseId:A,title:"Saturne",fields:[n("background","Fond","#07060a"),n("coreColor","Couleur du noyau","#997f00"),n("ringColor","Couleur de l'anneau","#ffd400"),e("density","Densité",1,20,1,20),e("particleSize","Taille des points",1,20,1,14),e("glow","Lueur",1,20,1,20),e("tilt","Inclinaison",-40,40,1,6),e("roll","Roulis",-40,40,1,7),e("spinSpeed","Rotation",0,20,1,7),e("sizePercent","Taille à l'écran",40,180,1,134)],groups:[{id:"ring",label:"Anneau",fields:[e("innerRadius","Rayon interne",105,180,1,138),e("outerRadius","Rayon externe",140,300,1,262),e("gaps","Lacunes",0,4,1,2),e("orbitSpeed","Vitesse d'orbite",0,20,1,9)]}]},"chain-vortex":{baseId:"chain-vortex",title:"Vortex de chaînes",fields:[n("background","Fond","#070000"),n("baseColor","Couleur de base","#747474"),e("speed","Vitesse",-100,100,1,100),e("density","Densité",1,24,1,7),e("twist","Torsion",-24,24,1,-5)],groups:[]},"chrome-cells":{baseId:"chrome-cells",title:"Cellules chromées",fields:[n("background","Fond","#040405"),n("baseColor","Couleur de base","#989898"),n("accentColor","Couleur d'accent","#ffffff"),e("speed","Vitesse",0,200,1,100),e("hover","Survol",0,200,1,200),f("cursor","Curseur",!0)],groups:[{id:"web",label:"Toile",fields:[e("scale","Échelle",10,200,1,46),e("thickness","Épaisseur",0,200,1,30),e("detail","Détail",0,200,1,200),e("warp","Déformation",0,400,1,250)]},{id:"metal",label:"Métal",fields:[e("polish","Poli",0,200,1,100),e("contrast","Contraste",20,200,1,101),e("light","Angle de lumière",0,360,1,136)]}]},"cosmic-bg":{baseId:"cosmic-bg",title:"Cosmos",fields:[f("core","Noyau",!0),n("coreColor","Couleur du noyau","#6823c3"),n("midColor","Gaz médian","#007bff"),n("accentColor","Accent","#9900ff"),n("outerColor","Gaz extérieur","#f9f9f9"),e("detail","Détail",1,20,1,20),e("brightness","Luminosité",0,100,1,32),e("speed","Vitesse",0,30,1,30),e("rotation","Rotation",0,20,1,15)],groups:[]},"grass-field":{baseId:"grass-field",title:"Champ d'herbe",fields:[n("background","Fond","#000000"),n("horizon","Horizon","#000000"),n("bladeBase","Base des brins","#000000"),n("bladeTip","Pointe des brins","#3fff00"),e("density","Densité",10,100,1,100),e("speed","Vitesse",0,100,1,100),e("hover","Survol",0,200,1,200),e("reach","Portée",10,300,1,157),e("distance","Distance caméra",40,240,1,160),f("repel","Repousser",!0)],groups:[{id:"field",label:"Champ",fields:[e("bladeHeight","Hauteur",30,250,1,181),e("terrain","Terrain",0,250,1,100),e("haze","Brume",0,200,1,100)]},{id:"wind",label:"Vent",fields:[e("windStrength","Force",0,300,1,100),e("gust","Rafale",0,200,1,90),e("direction","Direction",0,360,1,15)]}]},tornado:{baseId:"tornado",title:"Tornade",fields:[n("background","Fond","#000000"),e("topRadius","Sommet",40,1e3,1,900),e("waistRadius","Taille",10,400,1,103),e("waistPosition","Position de la taille",0,100,1,41),e("bottomRadius","Base",40,1500,1,585),e("twist","Torsion",0,30,1,5),e("zoom","Zoom",1,100,1,20),e("speed","Vitesse",0,100,1,10),h("direction","Direction",[{value:"up",label:"Haut"},{value:"down",label:"Bas"}],"up"),f("dots","Points",!0),f("comets","Comètes",!0),f("repel","Repousser",!0)],groups:[{id:"lines",label:"Lignes",fields:[e("lineCount","Nombre",20,480,1,240),n("lineColor","Couleur","#ff9e7a"),e("lineGlow","Halo",0,20,1,8)]},{id:"dots",label:"Points",fields:[e("dotCount","Nombre",0,12e3,100,8e3),e("dotSize","Taille",1,40,1,20),n("dotColor","Couleur","#ffffff")]},{id:"comets",label:"Comètes",fields:[e("cometCount","Nombre",0,40,1,12),e("cometSpeed","Vitesse",0,20,1,4),n("cometColor","Couleur","#ff6500")]}]},"lattice-flight":{baseId:"lattice-flight",title:"Vol de lattice",fields:[n("background","Fond","#000000"),n("baseColor","Couleur de base","#00ffff"),e("density","Densité",50,500,1,307),e("speed","Vitesse",0,100,1,27),e("thickness","Épaisseur",1,40,1,4),e("fog","Brouillard",1,200,1,100),e("distance","Distance",1,20,1,3),e("yaw","Caméra yaw",-90,90,1,-43),e("pitch","Caméra pitch",-10,90,1,65),f("cursor","Curseur",!0)],groups:[]},"light-cables":{baseId:"light-cables",title:"Câbles lumineux",fields:[n("background","Fond","#000000"),n("baseColor","Couleur de base","#000000"),n("accentColor","Couleur d'accent","#ffb000"),n("highlight","Surbrillance","#ffd900"),e("speed","Vitesse",0,100,1,34),e("hover","Survol",0,200,1,114),e("grab","Saisie",10,300,1,100),h("direction","Direction",[{value:"ttb",label:"Haut → bas"},{value:"btt",label:"Bas → haut"},{value:"ltr",label:"Gauche → droite"},{value:"rtl",label:"Droite → gauche"}],"ttb"),e("positionX","Position X",-100,100,1,-13),e("positionY","Position Y",-100,100,1,-21),f("cursor","Curseur",!0)],groups:[{id:"bundle",label:"Faisceau",fields:[e("count","Nombre",4,48,1,48),e("bend","Courbure",0,150,1,0),e("spread","Écart",10,300,1,89),e("thickness","Épaisseur",20,400,1,100),e("widthStart","Largeur début",0,300,1,100),e("widthEnd","Largeur fin",0,300,1,100)]},{id:"flow",label:"Flux",fields:[e("flow","Débit",0,300,1,300),e("pulses","Impulsions",1,12,1,1)]}]},"liquid-vortex":{baseId:"liquid-vortex",title:"Vortex liquide",fields:[n("smoke","Fumée","#fff700"),n("deep","Ombre","#fff700"),n("ember","Braise","#fff700"),e("swirl","Tourbillon",1,10,1,10),e("turbulence","Turbulence",0,20,1,20),e("detail","Détail",1,20,1,20),e("density","Densité",1,10,1,4),e("contrast","Contraste",1,20,1,20),e("emberAmount","Braises",0,20,1,0),e("speed","Vitesse",0,20,1,5),e("hoverBoost","Boost survol",0,20,1,20),e("sizePercent","Taille",20,200,1,100),f("cursor","Curseur",!0)],groups:[]},"mood-field":{baseId:"mood-field",title:"Champ d'humeur",fields:[n("background","Fond","#05060a"),n("intenseColor","Intense","#ff00b3"),n("calmColor","Calme","#2f6bff"),h("mood","Humeur",[{value:"intense",label:"Intense"},{value:"calm",label:"Calme"}],"intense"),e("speed","Vitesse",0,100,1,50),e("density","Densité",1,200,1,100),e("damping","Amortissement",1,100,1,50),f("cursor","Curseur",!0)],groups:[{id:"flow",label:"Flux",fields:[e("warp","Déformation",0,200,1,100),e("turbulence","Turbulence",0,200,1,100),e("contrast","Contraste",0,200,1,100)]},{id:"cursorGroup",label:"Curseur",fields:[e("reach","Portée",10,500,1,260),e("hover","Survol",0,200,1,100),e("swirl","Tourbillon",-90,90,1,80)]}]},"rain-puddle":{baseId:"rain-puddle",title:"Flaques de pluie",fields:[n("background","Fond","#000000"),n("baseColor","Couleur de base","#03661a"),n("accentColor","Couleur d'accent","#ffffff"),e("rain","Pluie",0,100,1,100),e("speed","Vitesse",0,200,1,100),e("tilt","Inclinaison",2,60,1,25),f("cursor","Curseur",!0)],groups:[{id:"puddles",label:"Flaques",fields:[e("coverage","Couverture",0,100,1,62),e("puddleScale","Échelle",10,300,1,170),e("reflection","Réflexion",0,200,1,150)]},{id:"drops",label:"Gouttes",fields:[e("ripples","Ondulations",0,200,1,100),e("streaks","Traînées",0,200,1,70)]},{id:"cursorGroup",label:"Curseur",fields:[e("reach","Portée",10,200,1,54),e("cursorRipple","Onde",0,200,1,100),e("glow","Lueur",0,200,1,60)]}]},snowfall:{baseId:"snowfall",title:"Chute de neige",fields:[n("background","Fond","#000000"),n("color","Couleur","#ffffff"),e("count","Nombre",0,1200,1,632),e("wind","Vent",-10,10,1,-1),e("windVariation","Variation du vent",0,5,.1,0),h("direction","Direction",[{value:"down",label:"Bas"},{value:"up",label:"Haut"}],"down"),f("cursor","Curseur",!0)],groups:[{id:"flakes",label:"Flocons",fields:[e("sizeMin","Taille min",.2,8,.1,.5),e("sizeMax","Taille max",.2,8,.1,1.5),e("speedMin","Vitesse min",.1,8,.1,.8),e("speedMax","Vitesse max",.1,8,.1,2.7),e("opacityMin","Opacité min",0,100,1,30),e("opacityMax","Opacité max",0,100,1,90)]}]},"toon-fireball":{baseId:"toon-fireball",title:"Boule de feu toon",fields:[n("background","Fond","#000000"),n("baseColor","Couleur de base","#ed7363"),n("accentColor","Couleur d'accent","#ffffff"),e("density","Densité",1,40,1,18),e("size","Taille",20,300,1,182),e("speed","Vitesse",0,100,1,21),e("angle","Angle",-90,90,1,-45),e("tilt","Inclinaison",0,90,1,45)],groups:[{id:"fire",label:"Feu",fields:[n("fireCore","Cœur","#ff0000"),n("fireTrail","Traînée","#ff0e0e"),n("fireSteam","Vapeur","#fb7171")]},{id:"bloom",label:"Éclat",fields:[e("bloomStrength","Force",0,400,1,172),e("bloomRadius","Rayon",0,100,1,39)]}]},"wire-terrain":{baseId:"wire-terrain",title:"Terrain filaire",fields:[n("background","Fond","#000000"),n("lineColor","Lignes","#b12b00"),n("accentColor","Couleur d'accent","#ff3c00"),e("density","Densité",10,120,1,120),e("speed","Vitesse",0,200,1,100),e("relief","Relief",0,200,1,100),e("sunSize","Soleil",0,200,1,100),e("cameraHeight","Hauteur caméra",10,200,1,94),e("hover","Survol",0,300,1,200),f("cursor","Curseur",!0)],groups:[]},"wire-terrain-02":{baseId:"wire-terrain-02",title:"Terrain filaire 2",fields:[n("background","Fond","#0b0420"),n("lineColor","Lignes","#ff2bd6"),n("accentColor","Couleur d'accent","#ffb23f"),e("density","Densité",10,120,1,80),e("speed","Vitesse",0,200,1,50),e("relief","Relief",0,200,1,100),e("sunSize","Soleil",0,200,1,100),e("cameraHeight","Hauteur caméra",10,200,1,100),e("hover","Survol",0,300,1,100),e("stars","Étoiles",0,100,1,50),f("cursor","Curseur",!0)],groups:[]},"particle-drift":{baseId:"particle-drift",title:"Dérive de particules",fields:[n("background","Fond","#030509"),n("baseColor","Couleur de base","#ffffff"),n("accentColor","Survol","#fdfd00"),e("density","Densité",10,400,1,400),e("dotSize","Points",1,24,1,6),e("speed","Vitesse",0,100,1,50),e("direction","Direction",0,360,1,0),e("hover","Intensité survol",0,200,1,200),e("linkDistance","Liens",0,400,1,230),e("linkThickness","Épaisseur liens",.5,8,.5,1),f("cursor","Curseur",!0)],groups:[]},"formula-stream":{baseId:"formula-stream",title:"Flux de formules",fields:[n("background","Fond","#0a0a0c"),n("textColor","Texte","#e8e4dc"),e("textOpacity","Opacité texte",0,100,1,55),n("accentColor","Couleur d'accent","#ff4900"),e("fontSize","Taille police",10,80,1,26),e("density","Densité",1,40,1,18),e("speed","Vitesse",0,150,1,69),e("curve","Courbe",0,100,1,50),e("gap","Écart",10,200,1,81),e("hover","Survol",0,200,1,139),e("reach","Portée",40,400,1,240),f("cursor","Curseur",!0)],groups:[{id:"font",label:"Police",fields:[h("fontFamily","Famille",[{value:"Georgia",label:"Georgia"},{value:"Times New Roman",label:"Times New Roman"},{value:"serif",label:"Serif"}],"Georgia"),h("fontStyle","Style",[{value:"italic",label:"Italique"},{value:"normal",label:"Normal"}],"italic"),e("fontWeight","Graisse",100,900,100,400)]}]}};function P(r){return[...r.fields,...r.groups.flatMap(o=>o.fields)]}function L(r){return N[r]||null}function H(r){const o=L(r);if(!o)return null;const t={};return P(o).forEach(a=>{t[a.key]=a.fallback}),t}function z(r,o){const t=L(r),a=H(r);if(!t||!a)return null;const i=o&&typeof o=="object"?o:{},l={};return P(t).forEach(s=>{if(s.type==="color")l[s.key]=G(i[s.key],s.fallback);else if(s.type==="toggle")i[s.key]===!0||i[s.key]===!1?l[s.key]=i[s.key]:l[s.key]=s.fallback;else if(s.type==="select"){const u=(s.options||[]).map(g=>g.value);l[s.key]=u.includes(i[s.key])?i[s.key]:s.fallback}else l[s.key]=E(i[s.key],s.min,s.max,s.fallback)}),l}const U=`\r
attribute vec2 a_pos;\r
void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }\r
`,j=`\r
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
`;function _(r,o){let t=Math.max(1,Math.round(r||1)),a=Math.max(1,Math.round(o||1));const i=1280*720;if(t*a>i){const l=Math.sqrt(i/(t*a));t=Math.max(1,Math.round(t*l)),a=Math.max(1,Math.round(a*l))}return{w:t,h:a,dpr:t/Math.max(1,r||1)}}function k(r,o=[0,0,0]){const t=String(r||"").replace("#","");if(t.length<6)return o.slice();const a=[0,2,4].map(i=>parseInt(t.slice(i,i+2),16)/255);return a.some(i=>!Number.isFinite(i))?o.slice():a}function O(r,o,t){const a=(u,g)=>{const v=r.createShader(u);if(r.shaderSource(v,g),r.compileShader(v),!r.getShaderParameter(v,r.COMPILE_STATUS)){const w=r.getShaderInfoLog(v);throw r.deleteShader(v),new Error(w||"shader")}return v},i=r.createProgram(),l=a(r.VERTEX_SHADER,o),s=a(r.FRAGMENT_SHADER,t);if(r.attachShader(i,l),r.attachShader(i,s),r.linkProgram(i),r.deleteShader(l),r.deleteShader(s),!r.getProgramParameter(i,r.LINK_STATUS))throw new Error(r.getProgramInfoLog(i)||"link");return i}function Y(r,o,t){const a=r.createBuffer();r.bindBuffer(r.ARRAY_BUFFER,a),r.bufferData(r.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),r.STATIC_DRAW);const i=r.getAttribLocation(o,t);return i>=0&&(r.enableVertexAttribArray(i),r.vertexAttribPointer(i,2,r.FLOAT,!1,0,0)),a}function M(r){return{background:k(r.background,[.016,.016,.02]),base:k(r.baseColor,[.596,.596,.596]),accent:k(r.accentColor,[1,1,1]),speed:r.speed/50,hover:r.hover/100,cursor:r.cursor!==!1,scale:r.scale/100*3.3,thick:r.thickness/100,detail:r.detail/100,warp:r.warp/100*.62,polish:r.polish/100,contrast:r.contrast/100,light:r.light*Math.PI/180}}function X(r,o={}){const t=r.getContext("webgl",{antialias:!1,alpha:!1,depth:!1});if(!t)throw new Error("webgl");const a=O(t,U,j);t.useProgram(a);const i=Y(t,a,"a_pos"),l={res:t.getUniformLocation(a,"uRes"),tilt:t.getUniformLocation(a,"uTilt"),time:t.getUniformLocation(a,"uTime"),dpr:t.getUniformLocation(a,"uDpr"),background:t.getUniformLocation(a,"uBackgroundColor"),base:t.getUniformLocation(a,"uBaseColor"),accent:t.getUniformLocation(a,"uAccentColor"),scale:t.getUniformLocation(a,"uScale"),thick:t.getUniformLocation(a,"uThick"),detail:t.getUniformLocation(a,"uDetail"),warp:t.getUniformLocation(a,"uWarp"),polish:t.getUniformLocation(a,"uPolish"),contrast:t.getUniformLocation(a,"uContrast"),light:t.getUniformLocation(a,"uLight")};let s=z("chrome-cells",o.params),u=M(s),g=1,v=1,w=1;const I=(p,b)=>{const m=_(p,b);(r.width!==m.w||r.height!==m.h)&&(r.width=m.w,r.height=m.h),g=m.w,v=m.h,w=m.dpr,t.viewport(0,0,m.w,m.h)};I(o.width,o.height);const d={tx:0,ty:0,on:0,onTarget:0,nx:.5,ny:.5};let x=0,y=0,C=0,F=!1,S=!1,q=0,V=!1;const T=p=>{var W;if(F||(x=self.requestAnimationFrame(T),S))return;const b=y===0?0:Math.min(.05,Math.max(0,(p-y)/1e3));y=p,C=(C+b*u.speed)%7200;const m=1-Math.exp(-5*b);d.on+=(d.onTarget-d.on)*m;const R=(u.cursor?u.hover:0)*d.on,B=1-Math.min(1,R),J=(d.nx-.5)*1.6*R+Math.sin(C*.19)*.3*B,Q=(d.ny-.5)*1.1*R+Math.cos(C*.14)*.18*B;d.tx+=(J-d.tx)*m,d.ty+=(Q-d.ty)*m,t.useProgram(a),t.uniform2f(l.res,g,v),t.uniform2f(l.tilt,d.tx,d.ty),t.uniform1f(l.time,C),t.uniform1f(l.dpr,w),t.uniform3fv(l.background,u.background),t.uniform3fv(l.base,u.base),t.uniform3fv(l.accent,u.accent),t.uniform1f(l.scale,u.scale),t.uniform1f(l.thick,u.thick),t.uniform1f(l.detail,u.detail),t.uniform1f(l.warp,u.warp),t.uniform1f(l.polish,u.polish),t.uniform1f(l.contrast,u.contrast),t.uniform1f(l.light,u.light),t.drawArrays(t.TRIANGLES,0,3),V||(V=!0,(W=o.onReady)==null||W.call(o))};return x=self.requestAnimationFrame(T),{resize(p,b){I(p,b)},update(p){F||(s=z("chrome-cells",p),u=M(s))},setPointer({x:p=.5,y:b=.5,active:m=!1}={}){d.nx=p,d.ny=1-b,d.onTarget=m?1:0},setPlayback({paused:p=!1,restart:b=0}={}){S=!!p,b!==q&&(q=b,C=0,y=0),self.cancelAnimationFrame(x),S||(x=self.requestAnimationFrame(T))},stop(){F=!0,self.cancelAnimationFrame(x),t.deleteBuffer(i),t.deleteProgram(a)}}}let c=null;function K(r){var o,t,a;r.type==="resize"?c==null||c.resize(r.width,r.height,r.dpr):r.type==="configure"?(o=c==null?void 0:c.update)==null||o.call(c,r.params):r.type==="playback"?(t=c==null?void 0:c.setPlayback)==null||t.call(c,r):r.type==="pointer"&&((a=c==null?void 0:c.setPointer)==null||a.call(c,r))}self.onmessage=r=>{var t;const o=r.data||{};if(o.type!=="init"){K(o);return}if(o.canvas)try{c=X(o.canvas,o),o.paused&&((t=c==null?void 0:c.setPlayback)==null||t.call(c,{paused:!0,restart:o.restart||0}))}catch{self.postMessage({type:"failed"})}}})();
