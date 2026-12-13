(function(){"use strict";const G="accretion-disc-03",O="particle-saturn";function $(r,a,t,o){const l=typeof r=="number"&&Number.isFinite(r)?r:Number(r);return Number.isFinite(l)?Math.max(a,Math.min(t,l)):o}function ee(r,a){const t=String(r||"").trim();return/^#[0-9a-fA-F]{6}$/.test(t)?t.toLowerCase():a}function e(r,a,t,o,l,i){return{key:r,label:a,type:"range",min:t,max:o,step:l,fallback:i}}function n(r,a,t){return{key:r,label:a,type:"color",fallback:t}}function f(r,a,t){return{key:r,label:a,type:"toggle",fallback:t}}function P(r,a,t,o){return{key:r,label:a,type:"select",options:t,fallback:o}}const re={[G]:{baseId:G,title:"Disque d'accrétion",fields:[n("background","Fond","#000000"),n("baseColor","Couleur de base","#1900ff"),n("accentColor","Couleur d'accent","#a0c0ff"),e("density","Densité",1,70,1,61),e("dotSize","Taille des points",10,160,1,127),e("speed","Vitesse",0,150,1,100),e("distance","Distance",80,400,1,220)],groups:[{id:"field",label:"Champ",fields:[e("scatter","Dispersion",0,100,1,0),e("blur","Flou",0,100,1,0)]},{id:"disc",label:"Disque",fields:[e("tilt","Inclinaison",-30,70,1,14),e("core","Noyau",0,40,1,7),e("arms","Bras",1,8,1,4)]},{id:"jets",label:"Jets",fields:[e("jetAmount","Quantité",0,100,1,0),e("jetLength","Longueur",0,400,1,200),e("jetSpread","Ouverture",0,80,1,34)]}]},[O]:{baseId:O,title:"Saturne",fields:[n("background","Fond","#07060a"),n("coreColor","Couleur du noyau","#997f00"),n("ringColor","Couleur de l'anneau","#ffd400"),e("density","Densité",1,20,1,20),e("particleSize","Taille des points",1,20,1,14),e("glow","Lueur",1,20,1,20),e("tilt","Inclinaison",-40,40,1,6),e("roll","Roulis",-40,40,1,7),e("spinSpeed","Rotation",0,20,1,7),e("sizePercent","Taille à l'écran",40,180,1,134)],groups:[{id:"ring",label:"Anneau",fields:[e("innerRadius","Rayon interne",105,180,1,138),e("outerRadius","Rayon externe",140,300,1,262),e("gaps","Lacunes",0,4,1,2),e("orbitSpeed","Vitesse d'orbite",0,20,1,9)]}]},"chain-vortex":{baseId:"chain-vortex",title:"Vortex de chaînes",fields:[n("background","Fond","#070000"),n("baseColor","Couleur de base","#747474"),e("speed","Vitesse",-100,100,1,100),e("density","Densité",1,24,1,7),e("twist","Torsion",-24,24,1,-5)],groups:[]},"chrome-cells":{baseId:"chrome-cells",title:"Cellules chromées",fields:[n("background","Fond","#040405"),n("baseColor","Couleur de base","#989898"),n("accentColor","Couleur d'accent","#ffffff"),e("speed","Vitesse",0,200,1,100),e("hover","Survol",0,200,1,200),f("cursor","Curseur",!0)],groups:[{id:"web",label:"Toile",fields:[e("scale","Échelle",10,200,1,46),e("thickness","Épaisseur",0,200,1,30),e("detail","Détail",0,200,1,200),e("warp","Déformation",0,400,1,250)]},{id:"metal",label:"Métal",fields:[e("polish","Poli",0,200,1,100),e("contrast","Contraste",20,200,1,101),e("light","Angle de lumière",0,360,1,136)]}]},"cosmic-bg":{baseId:"cosmic-bg",title:"Cosmos",fields:[f("core","Noyau",!0),n("coreColor","Couleur du noyau","#6823c3"),n("midColor","Gaz médian","#007bff"),n("accentColor","Accent","#9900ff"),n("outerColor","Gaz extérieur","#f9f9f9"),e("detail","Détail",1,20,1,20),e("brightness","Luminosité",0,100,1,32),e("speed","Vitesse",0,30,1,30),e("rotation","Rotation",0,20,1,15)],groups:[]},"grass-field":{baseId:"grass-field",title:"Champ d'herbe",fields:[n("background","Fond","#000000"),n("horizon","Horizon","#000000"),n("bladeBase","Base des brins","#000000"),n("bladeTip","Pointe des brins","#3fff00"),e("density","Densité",10,100,1,100),e("speed","Vitesse",0,100,1,100),e("hover","Survol",0,200,1,200),e("reach","Portée",10,300,1,157),e("distance","Distance caméra",40,240,1,160),f("repel","Repousser",!0)],groups:[{id:"field",label:"Champ",fields:[e("bladeHeight","Hauteur",30,250,1,181),e("terrain","Terrain",0,250,1,100),e("haze","Brume",0,200,1,100)]},{id:"wind",label:"Vent",fields:[e("windStrength","Force",0,300,1,100),e("gust","Rafale",0,200,1,90),e("direction","Direction",0,360,1,15)]}]},tornado:{baseId:"tornado",title:"Tornade",fields:[n("background","Fond","#000000"),e("topRadius","Sommet",40,1e3,1,900),e("waistRadius","Taille",10,400,1,103),e("waistPosition","Position de la taille",0,100,1,41),e("bottomRadius","Base",40,1500,1,585),e("twist","Torsion",0,30,1,5),e("zoom","Zoom",1,100,1,20),e("speed","Vitesse",0,100,1,10),P("direction","Direction",[{value:"up",label:"Haut"},{value:"down",label:"Bas"}],"up"),f("dots","Points",!0),f("comets","Comètes",!0),f("repel","Repousser",!0)],groups:[{id:"lines",label:"Lignes",fields:[e("lineCount","Nombre",20,480,1,240),n("lineColor","Couleur","#ff9e7a"),e("lineGlow","Halo",0,20,1,8)]},{id:"dots",label:"Points",fields:[e("dotCount","Nombre",0,12e3,100,8e3),e("dotSize","Taille",1,40,1,20),n("dotColor","Couleur","#ffffff")]},{id:"comets",label:"Comètes",fields:[e("cometCount","Nombre",0,40,1,12),e("cometSpeed","Vitesse",0,20,1,4),n("cometColor","Couleur","#ff6500")]}]},"lattice-flight":{baseId:"lattice-flight",title:"Vol de lattice",fields:[n("background","Fond","#000000"),n("baseColor","Couleur de base","#00ffff"),e("density","Densité",50,500,1,307),e("speed","Vitesse",0,100,1,27),e("thickness","Épaisseur",1,40,1,4),e("fog","Brouillard",1,200,1,100),e("distance","Distance",1,20,1,3),e("yaw","Caméra yaw",-90,90,1,-43),e("pitch","Caméra pitch",-10,90,1,65),f("cursor","Curseur",!0)],groups:[]},"light-cables":{baseId:"light-cables",title:"Câbles lumineux",fields:[n("background","Fond","#000000"),n("baseColor","Couleur de base","#000000"),n("accentColor","Couleur d'accent","#ffb000"),n("highlight","Surbrillance","#ffd900"),e("speed","Vitesse",0,100,1,34),e("hover","Survol",0,200,1,114),e("grab","Saisie",10,300,1,100),P("direction","Direction",[{value:"ttb",label:"Haut → bas"},{value:"btt",label:"Bas → haut"},{value:"ltr",label:"Gauche → droite"},{value:"rtl",label:"Droite → gauche"}],"ttb"),e("positionX","Position X",-100,100,1,-13),e("positionY","Position Y",-100,100,1,-21),f("cursor","Curseur",!0)],groups:[{id:"bundle",label:"Faisceau",fields:[e("count","Nombre",4,48,1,48),e("bend","Courbure",0,150,1,0),e("spread","Écart",10,300,1,89),e("thickness","Épaisseur",20,400,1,100),e("widthStart","Largeur début",0,300,1,100),e("widthEnd","Largeur fin",0,300,1,100)]},{id:"flow",label:"Flux",fields:[e("flow","Débit",0,300,1,300),e("pulses","Impulsions",1,12,1,1)]}]},"liquid-vortex":{baseId:"liquid-vortex",title:"Vortex liquide",fields:[n("smoke","Fumée","#fff700"),n("deep","Ombre","#fff700"),n("ember","Braise","#fff700"),e("swirl","Tourbillon",1,10,1,10),e("turbulence","Turbulence",0,20,1,20),e("detail","Détail",1,20,1,20),e("density","Densité",1,10,1,4),e("contrast","Contraste",1,20,1,20),e("emberAmount","Braises",0,20,1,0),e("speed","Vitesse",0,20,1,5),e("hoverBoost","Boost survol",0,20,1,20),e("sizePercent","Taille",20,200,1,100),f("cursor","Curseur",!0)],groups:[]},"mood-field":{baseId:"mood-field",title:"Champ d'humeur",fields:[n("background","Fond","#05060a"),n("intenseColor","Intense","#ff00b3"),n("calmColor","Calme","#2f6bff"),P("mood","Humeur",[{value:"intense",label:"Intense"},{value:"calm",label:"Calme"}],"intense"),e("speed","Vitesse",0,100,1,50),e("density","Densité",1,200,1,100),e("damping","Amortissement",1,100,1,50),f("cursor","Curseur",!0)],groups:[{id:"flow",label:"Flux",fields:[e("warp","Déformation",0,200,1,100),e("turbulence","Turbulence",0,200,1,100),e("contrast","Contraste",0,200,1,100)]},{id:"cursorGroup",label:"Curseur",fields:[e("reach","Portée",10,500,1,260),e("hover","Survol",0,200,1,100),e("swirl","Tourbillon",-90,90,1,80)]}]},"rain-puddle":{baseId:"rain-puddle",title:"Flaques de pluie",fields:[n("background","Fond","#000000"),n("baseColor","Couleur de base","#03661a"),n("accentColor","Couleur d'accent","#ffffff"),e("rain","Pluie",0,100,1,100),e("speed","Vitesse",0,200,1,100),e("tilt","Inclinaison",2,60,1,25),f("cursor","Curseur",!0)],groups:[{id:"puddles",label:"Flaques",fields:[e("coverage","Couverture",0,100,1,62),e("puddleScale","Échelle",10,300,1,170),e("reflection","Réflexion",0,200,1,150)]},{id:"drops",label:"Gouttes",fields:[e("ripples","Ondulations",0,200,1,100),e("streaks","Traînées",0,200,1,70)]},{id:"cursorGroup",label:"Curseur",fields:[e("reach","Portée",10,200,1,54),e("cursorRipple","Onde",0,200,1,100),e("glow","Lueur",0,200,1,60)]}]},snowfall:{baseId:"snowfall",title:"Chute de neige",fields:[n("background","Fond","#000000"),n("color","Couleur","#ffffff"),e("count","Nombre",0,1200,1,632),e("wind","Vent",-10,10,1,-1),e("windVariation","Variation du vent",0,5,.1,0),P("direction","Direction",[{value:"down",label:"Bas"},{value:"up",label:"Haut"}],"down"),f("cursor","Curseur",!0)],groups:[{id:"flakes",label:"Flocons",fields:[e("sizeMin","Taille min",.2,8,.1,.5),e("sizeMax","Taille max",.2,8,.1,1.5),e("speedMin","Vitesse min",.1,8,.1,.8),e("speedMax","Vitesse max",.1,8,.1,2.7),e("opacityMin","Opacité min",0,100,1,30),e("opacityMax","Opacité max",0,100,1,90)]}]},"toon-fireball":{baseId:"toon-fireball",title:"Boule de feu toon",fields:[n("background","Fond","#000000"),n("baseColor","Couleur de base","#ed7363"),n("accentColor","Couleur d'accent","#ffffff"),e("density","Densité",1,40,1,18),e("size","Taille",20,300,1,182),e("speed","Vitesse",0,100,1,21),e("angle","Angle",-90,90,1,-45),e("tilt","Inclinaison",0,90,1,45)],groups:[{id:"fire",label:"Feu",fields:[n("fireCore","Cœur","#ff0000"),n("fireTrail","Traînée","#ff0e0e"),n("fireSteam","Vapeur","#fb7171")]},{id:"bloom",label:"Éclat",fields:[e("bloomStrength","Force",0,400,1,172),e("bloomRadius","Rayon",0,100,1,39)]}]},"wire-terrain":{baseId:"wire-terrain",title:"Terrain filaire",fields:[n("background","Fond","#000000"),n("lineColor","Lignes","#b12b00"),n("accentColor","Couleur d'accent","#ff3c00"),e("density","Densité",10,120,1,120),e("speed","Vitesse",0,200,1,100),e("relief","Relief",0,200,1,100),e("sunSize","Soleil",0,200,1,100),e("cameraHeight","Hauteur caméra",10,200,1,94),e("hover","Survol",0,300,1,200),f("cursor","Curseur",!0)],groups:[]},"wire-terrain-02":{baseId:"wire-terrain-02",title:"Terrain filaire 2",fields:[n("background","Fond","#0b0420"),n("lineColor","Lignes","#ff2bd6"),n("accentColor","Couleur d'accent","#ffb23f"),e("density","Densité",10,120,1,80),e("speed","Vitesse",0,200,1,50),e("relief","Relief",0,200,1,100),e("sunSize","Soleil",0,200,1,100),e("cameraHeight","Hauteur caméra",10,200,1,100),e("hover","Survol",0,300,1,100),e("stars","Étoiles",0,100,1,50),f("cursor","Curseur",!0)],groups:[]},"particle-drift":{baseId:"particle-drift",title:"Dérive de particules",fields:[n("background","Fond","#030509"),n("baseColor","Couleur de base","#ffffff"),n("accentColor","Survol","#fdfd00"),e("density","Densité",10,400,1,400),e("dotSize","Points",1,24,1,6),e("speed","Vitesse",0,100,1,50),e("direction","Direction",0,360,1,0),e("hover","Intensité survol",0,200,1,200),e("linkDistance","Liens",0,400,1,230),e("linkThickness","Épaisseur liens",.5,8,.5,1),f("cursor","Curseur",!0)],groups:[]},"formula-stream":{baseId:"formula-stream",title:"Flux de formules",fields:[n("background","Fond","#0a0a0c"),n("textColor","Texte","#e8e4dc"),e("textOpacity","Opacité texte",0,100,1,55),n("accentColor","Couleur d'accent","#ff4900"),e("fontSize","Taille police",10,80,1,26),e("density","Densité",1,40,1,18),e("speed","Vitesse",0,150,1,69),e("curve","Courbe",0,100,1,50),e("gap","Écart",10,200,1,81),e("hover","Survol",0,200,1,139),e("reach","Portée",40,400,1,240),f("cursor","Curseur",!0)],groups:[{id:"font",label:"Police",fields:[P("fontFamily","Famille",[{value:"Georgia",label:"Georgia"},{value:"Times New Roman",label:"Times New Roman"},{value:"serif",label:"Serif"}],"Georgia"),P("fontStyle","Style",[{value:"italic",label:"Italique"},{value:"normal",label:"Normal"}],"italic"),e("fontWeight","Graisse",100,900,100,400)]}]}};function j(r){return[...r.fields,...r.groups.flatMap(a=>a.fields)]}function X(r){return re[r]||null}function te(r){const a=X(r);if(!a)return null;const t={};return j(a).forEach(o=>{t[o.key]=o.fallback}),t}function K(r,a){const t=X(r),o=te(r);if(!t||!o)return null;const l=a&&typeof a=="object"?a:{},i={};return j(t).forEach(s=>{if(s.type==="color")i[s.key]=ee(l[s.key],s.fallback);else if(s.type==="toggle")l[s.key]===!0||l[s.key]===!1?i[s.key]=l[s.key]:i[s.key]=s.fallback;else if(s.type==="select"){const c=(s.options||[]).map(h=>h.value);i[s.key]=c.includes(l[s.key])?l[s.key]:s.fallback}else i[s.key]=$(l[s.key],s.min,s.max,s.fallback)}),i}const ne=`\r
attribute vec2 a_pos;\r
void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }\r
`,oe=`\r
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
`;function ae(r,a){let t=Math.max(1,Math.round(r||1)),o=Math.max(1,Math.round(a||1));const l=1280*720;if(t*o>l){const i=Math.sqrt(l/(t*o));t=Math.max(1,Math.round(t*i)),o=Math.max(1,Math.round(o*i))}return{w:t,h:o,dpr:t/Math.max(1,r||1)}}function M(r,a=[0,0,0]){const t=String(r||"").replace("#","");if(t.length<6)return a.slice();const o=[0,2,4].map(l=>parseInt(t.slice(l,l+2),16)/255);return o.some(l=>!Number.isFinite(l))?a.slice():o}function ie(r,a,t){const o=(c,h)=>{const m=r.createShader(c);if(r.shaderSource(m,h),r.compileShader(m),!r.getShaderParameter(m,r.COMPILE_STATUS)){const y=r.getShaderInfoLog(m);throw r.deleteShader(m),new Error(y||"shader")}return m},l=r.createProgram(),i=o(r.VERTEX_SHADER,a),s=o(r.FRAGMENT_SHADER,t);if(r.attachShader(l,i),r.attachShader(l,s),r.linkProgram(l),r.deleteShader(i),r.deleteShader(s),!r.getProgramParameter(l,r.LINK_STATUS))throw new Error(r.getProgramInfoLog(l)||"link");return l}function le(r,a,t){const o=r.createBuffer();r.bindBuffer(r.ARRAY_BUFFER,o),r.bufferData(r.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),r.STATIC_DRAW);const l=r.getAttribLocation(a,t);return l>=0&&(r.enableVertexAttribArray(l),r.vertexAttribPointer(l,2,r.FLOAT,!1,0,0)),o}const se=14,_=8,W=.09,ce=2.4,ue=1,Y=.45;function Z(r){return{sky:M(r.background,[0,0,0]),base:M(r.baseColor,[.012,.4,.102]),accent:M(r.accentColor,[1,1,1]),speed:r.speed,pitch:Math.max(2,r.tilt)*Math.PI/180,rain:r.rain/100,cover:r.coverage/100,pScale:r.puddleScale/100*1.1,reflect:r.reflection/100,ripple:r.ripples/100,streak:r.streaks/100,reach:r.reach/100*1.2,pulseAmp:r.cursorRipple/100,glow:r.glow/100*.55,cursor:r.cursor!==!1}}function fe(r,a,t){const o=r*Y,l=a*Y,i=-1,s=1/Math.hypot(o,l,i),c=o*s,h=l*s,m=i*s,y=Math.cos(t),F=Math.sin(t),T=h*y+m*F,w=-h*F+m*y;if(T>=-.001)return null;const C=Math.min(ue/-T,400);return[c*C,w*C]}function de(r,a={}){const t=r.getContext("webgl",{antialias:!1,alpha:!1,depth:!1,preserveDrawingBuffer:!0});if(!t)throw new Error("webgl");const o=ie(t,ne,oe);t.useProgram(o);const l=le(t,o,"a_pos"),i={res:t.getUniformLocation(o,"uRes"),time:t.getUniformLocation(o,"uTime"),pitch:t.getUniformLocation(o,"uPitch"),sky:t.getUniformLocation(o,"uSky"),base:t.getUniformLocation(o,"uBase"),accent:t.getUniformLocation(o,"uAccent"),rain:t.getUniformLocation(o,"uRain"),cover:t.getUniformLocation(o,"uCover"),pScale:t.getUniformLocation(o,"uPScale"),reflect:t.getUniformLocation(o,"uReflect"),ripple:t.getUniformLocation(o,"uRipple"),streak:t.getUniformLocation(o,"uStreak"),cursor:t.getUniformLocation(o,"uCursor"),reach:t.getUniformLocation(o,"uReach"),glow:t.getUniformLocation(o,"uGlow"),pulseAmp:t.getUniformLocation(o,"uPulseAmp"),engaged:t.getUniformLocation(o,"uEngaged"),pulses:t.getUniformLocation(o,"uPulses[0]"),now:t.getUniformLocation(o,"uNow")};let s=K("rain-puddle",a.params),c=Z(s),h=1,m=1,y=1,F=1;const T=(d,b)=>{const p=ae(d,b);(r.width!==p.w||r.height!==p.h)&&(r.width=p.w,r.height=p.h),h=p.w,m=p.h,y=Math.max(1,d||1),F=Math.max(1,b||1),t.viewport(0,0,p.w,p.h)};T(a.width,a.height);let w=0,C=0,x=0,S=0,k=!1;const v=new Float32Array(_*4);let N=0,U=0,V=0,I=!1,R=0,L=0,z=0,q=!1,H=!1,J=0,Q=!1;const B=d=>{var D;if(q||(L=self.requestAnimationFrame(B),H))return;const b=z===0?0:Math.min(.05,Math.max(0,(d-z)/1e3));z=d,R+=b*(c.speed/50);const p=1-Math.exp(-se*b);if(x+=(w-x)*p,S+=(C-S)*p,c.cursor&&k){const g=x-U,A=S-V;if(!I||g*g+A*A>W*W){const E=N*4;v[E]=x,v[E+1]=S,v[E+2]=R,v[E+3]=1,N=(N+1)%_,U=x,V=S,I=!0}}for(let g=0;g<_;g++)v[g*4+3]>.5&&R-v[g*4+2]>ce&&(v[g*4+3]=0);t.useProgram(o),t.uniform2f(i.res,h,m),t.uniform1f(i.time,R),t.uniform1f(i.pitch,c.pitch),t.uniform3fv(i.sky,c.sky),t.uniform3fv(i.base,c.base),t.uniform3fv(i.accent,c.accent),t.uniform1f(i.rain,c.rain),t.uniform1f(i.cover,c.cover),t.uniform1f(i.pScale,c.pScale),t.uniform1f(i.reflect,c.reflect),t.uniform1f(i.ripple,c.ripple),t.uniform1f(i.streak,c.streak),t.uniform2f(i.cursor,x,S),t.uniform1f(i.reach,c.reach),t.uniform1f(i.glow,c.glow),t.uniform1f(i.pulseAmp,c.pulseAmp),t.uniform1f(i.engaged,c.cursor&&k?1:0),t.uniform4fv(i.pulses,v),t.uniform1f(i.now,R),t.drawArrays(t.TRIANGLES,0,3),Q||(Q=!0,(D=a.onReady)==null||D.call(a))};return L=self.requestAnimationFrame(B),{resize(d,b){T(d,b)},update(d){q||(s=K("rain-puddle",d),c=Z(s))},setPointer({x:d=.5,y:b=.5,active:p=!1}={}){if(!p||!c.cursor){k=!1;return}const D=(2*d-1)*y/F,g=1-2*b,A=fe(D,g,c.pitch);A&&(w=A[0],C=A[1],k||(x=w,S=C,U=w,V=C,I=!1),k=!0)},setPlayback({paused:d=!1,restart:b=0}={}){H=!!d,b!==J&&(J=b,R=0,z=0,v.fill(0),I=!1,k=!1),self.cancelAnimationFrame(L),H||(L=self.requestAnimationFrame(B))},stop(){q=!0,self.cancelAnimationFrame(L),t.deleteBuffer(l),t.deleteProgram(o)}}}let u=null;function pe(r){var a,t,o;r.type==="resize"?u==null||u.resize(r.width,r.height,r.dpr):r.type==="configure"?(a=u==null?void 0:u.update)==null||a.call(u,r.params):r.type==="playback"?(t=u==null?void 0:u.setPlayback)==null||t.call(u,r):r.type==="pointer"&&((o=u==null?void 0:u.setPointer)==null||o.call(u,r))}self.onmessage=r=>{var t;const a=r.data||{};if(a.type!=="init"){pe(a);return}if(a.canvas)try{u=de(a.canvas,a),a.paused&&((t=u==null?void 0:u.setPlayback)==null||t.call(u,{paused:!0,restart:a.restart||0}))}catch{self.postMessage({type:"failed"})}}})();
