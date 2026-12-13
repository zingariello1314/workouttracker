(function(){"use strict";const Q="accretion-disc-03",J="particle-saturn";function he(t,o,r,c){const i=typeof t=="number"&&Number.isFinite(t)?t:Number(t);return Number.isFinite(i)?Math.max(o,Math.min(r,i)):c}function ge(t,o){const r=String(t||"").trim();return/^#[0-9a-fA-F]{6}$/.test(r)?r.toLowerCase():o}function e(t,o,r,c,i,l){return{key:t,label:o,type:"range",min:r,max:c,step:i,fallback:l}}function n(t,o,r){return{key:t,label:o,type:"color",fallback:r}}function g(t,o,r){return{key:t,label:o,type:"toggle",fallback:r}}function S(t,o,r,c){return{key:t,label:o,type:"select",options:r,fallback:c}}const ve={[Q]:{baseId:Q,title:"Disque d'accrétion",fields:[n("background","Fond","#000000"),n("baseColor","Couleur de base","#1900ff"),n("accentColor","Couleur d'accent","#a0c0ff"),e("density","Densité",1,70,1,61),e("dotSize","Taille des points",10,160,1,127),e("speed","Vitesse",0,150,1,100),e("distance","Distance",80,400,1,220)],groups:[{id:"field",label:"Champ",fields:[e("scatter","Dispersion",0,100,1,0),e("blur","Flou",0,100,1,0)]},{id:"disc",label:"Disque",fields:[e("tilt","Inclinaison",-30,70,1,14),e("core","Noyau",0,40,1,7),e("arms","Bras",1,8,1,4)]},{id:"jets",label:"Jets",fields:[e("jetAmount","Quantité",0,100,1,0),e("jetLength","Longueur",0,400,1,200),e("jetSpread","Ouverture",0,80,1,34)]}]},[J]:{baseId:J,title:"Saturne",fields:[n("background","Fond","#07060a"),n("coreColor","Couleur du noyau","#997f00"),n("ringColor","Couleur de l'anneau","#ffd400"),e("density","Densité",1,20,1,20),e("particleSize","Taille des points",1,20,1,14),e("glow","Lueur",1,20,1,20),e("tilt","Inclinaison",-40,40,1,6),e("roll","Roulis",-40,40,1,7),e("spinSpeed","Rotation",0,20,1,7),e("sizePercent","Taille à l'écran",40,180,1,134)],groups:[{id:"ring",label:"Anneau",fields:[e("innerRadius","Rayon interne",105,180,1,138),e("outerRadius","Rayon externe",140,300,1,262),e("gaps","Lacunes",0,4,1,2),e("orbitSpeed","Vitesse d'orbite",0,20,1,9)]}]},"chain-vortex":{baseId:"chain-vortex",title:"Vortex de chaînes",fields:[n("background","Fond","#070000"),n("baseColor","Couleur de base","#747474"),e("speed","Vitesse",-100,100,1,100),e("density","Densité",1,24,1,7),e("twist","Torsion",-24,24,1,-5)],groups:[]},"chrome-cells":{baseId:"chrome-cells",title:"Cellules chromées",fields:[n("background","Fond","#040405"),n("baseColor","Couleur de base","#989898"),n("accentColor","Couleur d'accent","#ffffff"),e("speed","Vitesse",0,200,1,100),e("hover","Survol",0,200,1,200),g("cursor","Curseur",!0)],groups:[{id:"web",label:"Toile",fields:[e("scale","Échelle",10,200,1,46),e("thickness","Épaisseur",0,200,1,30),e("detail","Détail",0,200,1,200),e("warp","Déformation",0,400,1,250)]},{id:"metal",label:"Métal",fields:[e("polish","Poli",0,200,1,100),e("contrast","Contraste",20,200,1,101),e("light","Angle de lumière",0,360,1,136)]}]},"cosmic-bg":{baseId:"cosmic-bg",title:"Cosmos",fields:[g("core","Noyau",!0),n("coreColor","Couleur du noyau","#6823c3"),n("midColor","Gaz médian","#007bff"),n("accentColor","Accent","#9900ff"),n("outerColor","Gaz extérieur","#f9f9f9"),e("detail","Détail",1,20,1,20),e("brightness","Luminosité",0,100,1,32),e("speed","Vitesse",0,30,1,30),e("rotation","Rotation",0,20,1,15)],groups:[]},"grass-field":{baseId:"grass-field",title:"Champ d'herbe",fields:[n("background","Fond","#000000"),n("horizon","Horizon","#000000"),n("bladeBase","Base des brins","#000000"),n("bladeTip","Pointe des brins","#3fff00"),e("density","Densité",10,100,1,100),e("speed","Vitesse",0,100,1,100),e("hover","Survol",0,200,1,200),e("reach","Portée",10,300,1,157),e("distance","Distance caméra",40,240,1,160),g("repel","Repousser",!0)],groups:[{id:"field",label:"Champ",fields:[e("bladeHeight","Hauteur",30,250,1,181),e("terrain","Terrain",0,250,1,100),e("haze","Brume",0,200,1,100)]},{id:"wind",label:"Vent",fields:[e("windStrength","Force",0,300,1,100),e("gust","Rafale",0,200,1,90),e("direction","Direction",0,360,1,15)]}]},tornado:{baseId:"tornado",title:"Tornade",fields:[n("background","Fond","#000000"),e("topRadius","Sommet",40,1e3,1,900),e("waistRadius","Taille",10,400,1,103),e("waistPosition","Position de la taille",0,100,1,41),e("bottomRadius","Base",40,1500,1,585),e("twist","Torsion",0,30,1,5),e("zoom","Zoom",1,100,1,20),e("speed","Vitesse",0,100,1,10),S("direction","Direction",[{value:"up",label:"Haut"},{value:"down",label:"Bas"}],"up"),g("dots","Points",!0),g("comets","Comètes",!0),g("repel","Repousser",!0)],groups:[{id:"lines",label:"Lignes",fields:[e("lineCount","Nombre",20,480,1,240),n("lineColor","Couleur","#ff9e7a"),e("lineGlow","Halo",0,20,1,8)]},{id:"dots",label:"Points",fields:[e("dotCount","Nombre",0,12e3,100,8e3),e("dotSize","Taille",1,40,1,20),n("dotColor","Couleur","#ffffff")]},{id:"comets",label:"Comètes",fields:[e("cometCount","Nombre",0,40,1,12),e("cometSpeed","Vitesse",0,20,1,4),n("cometColor","Couleur","#ff6500")]}]},"lattice-flight":{baseId:"lattice-flight",title:"Vol de lattice",fields:[n("background","Fond","#000000"),n("baseColor","Couleur de base","#00ffff"),e("density","Densité",50,500,1,307),e("speed","Vitesse",0,100,1,27),e("thickness","Épaisseur",1,40,1,4),e("fog","Brouillard",1,200,1,100),e("distance","Distance",1,20,1,3),e("yaw","Caméra yaw",-90,90,1,-43),e("pitch","Caméra pitch",-10,90,1,65),g("cursor","Curseur",!0)],groups:[]},"light-cables":{baseId:"light-cables",title:"Câbles lumineux",fields:[n("background","Fond","#000000"),n("baseColor","Couleur de base","#000000"),n("accentColor","Couleur d'accent","#ffb000"),n("highlight","Surbrillance","#ffd900"),e("speed","Vitesse",0,100,1,34),e("hover","Survol",0,200,1,114),e("grab","Saisie",10,300,1,100),S("direction","Direction",[{value:"ttb",label:"Haut → bas"},{value:"btt",label:"Bas → haut"},{value:"ltr",label:"Gauche → droite"},{value:"rtl",label:"Droite → gauche"}],"ttb"),e("positionX","Position X",-100,100,1,-13),e("positionY","Position Y",-100,100,1,-21),g("cursor","Curseur",!0)],groups:[{id:"bundle",label:"Faisceau",fields:[e("count","Nombre",4,48,1,48),e("bend","Courbure",0,150,1,0),e("spread","Écart",10,300,1,89),e("thickness","Épaisseur",20,400,1,100),e("widthStart","Largeur début",0,300,1,100),e("widthEnd","Largeur fin",0,300,1,100)]},{id:"flow",label:"Flux",fields:[e("flow","Débit",0,300,1,300),e("pulses","Impulsions",1,12,1,1)]}]},"liquid-vortex":{baseId:"liquid-vortex",title:"Vortex liquide",fields:[n("smoke","Fumée","#fff700"),n("deep","Ombre","#fff700"),n("ember","Braise","#fff700"),e("swirl","Tourbillon",1,10,1,10),e("turbulence","Turbulence",0,20,1,20),e("detail","Détail",1,20,1,20),e("density","Densité",1,10,1,4),e("contrast","Contraste",1,20,1,20),e("emberAmount","Braises",0,20,1,0),e("speed","Vitesse",0,20,1,5),e("hoverBoost","Boost survol",0,20,1,20),e("sizePercent","Taille",20,200,1,100),g("cursor","Curseur",!0)],groups:[]},"mood-field":{baseId:"mood-field",title:"Champ d'humeur",fields:[n("background","Fond","#05060a"),n("intenseColor","Intense","#ff00b3"),n("calmColor","Calme","#2f6bff"),S("mood","Humeur",[{value:"intense",label:"Intense"},{value:"calm",label:"Calme"}],"intense"),e("speed","Vitesse",0,100,1,50),e("density","Densité",1,200,1,100),e("damping","Amortissement",1,100,1,50),g("cursor","Curseur",!0)],groups:[{id:"flow",label:"Flux",fields:[e("warp","Déformation",0,200,1,100),e("turbulence","Turbulence",0,200,1,100),e("contrast","Contraste",0,200,1,100)]},{id:"cursorGroup",label:"Curseur",fields:[e("reach","Portée",10,500,1,260),e("hover","Survol",0,200,1,100),e("swirl","Tourbillon",-90,90,1,80)]}]},"rain-puddle":{baseId:"rain-puddle",title:"Flaques de pluie",fields:[n("background","Fond","#000000"),n("baseColor","Couleur de base","#03661a"),n("accentColor","Couleur d'accent","#ffffff"),e("rain","Pluie",0,100,1,100),e("speed","Vitesse",0,200,1,100),e("tilt","Inclinaison",2,60,1,25),g("cursor","Curseur",!0)],groups:[{id:"puddles",label:"Flaques",fields:[e("coverage","Couverture",0,100,1,62),e("puddleScale","Échelle",10,300,1,170),e("reflection","Réflexion",0,200,1,150)]},{id:"drops",label:"Gouttes",fields:[e("ripples","Ondulations",0,200,1,100),e("streaks","Traînées",0,200,1,70)]},{id:"cursorGroup",label:"Curseur",fields:[e("reach","Portée",10,200,1,54),e("cursorRipple","Onde",0,200,1,100),e("glow","Lueur",0,200,1,60)]}]},snowfall:{baseId:"snowfall",title:"Chute de neige",fields:[n("background","Fond","#000000"),n("color","Couleur","#ffffff"),e("count","Nombre",0,1200,1,632),e("wind","Vent",-10,10,1,-1),e("windVariation","Variation du vent",0,5,.1,0),S("direction","Direction",[{value:"down",label:"Bas"},{value:"up",label:"Haut"}],"down"),g("cursor","Curseur",!0)],groups:[{id:"flakes",label:"Flocons",fields:[e("sizeMin","Taille min",.2,8,.1,.5),e("sizeMax","Taille max",.2,8,.1,1.5),e("speedMin","Vitesse min",.1,8,.1,.8),e("speedMax","Vitesse max",.1,8,.1,2.7),e("opacityMin","Opacité min",0,100,1,30),e("opacityMax","Opacité max",0,100,1,90)]}]},"toon-fireball":{baseId:"toon-fireball",title:"Boule de feu toon",fields:[n("background","Fond","#000000"),n("baseColor","Couleur de base","#ed7363"),n("accentColor","Couleur d'accent","#ffffff"),e("density","Densité",1,40,1,18),e("size","Taille",20,300,1,182),e("speed","Vitesse",0,100,1,21),e("angle","Angle",-90,90,1,-45),e("tilt","Inclinaison",0,90,1,45)],groups:[{id:"fire",label:"Feu",fields:[n("fireCore","Cœur","#ff0000"),n("fireTrail","Traînée","#ff0e0e"),n("fireSteam","Vapeur","#fb7171")]},{id:"bloom",label:"Éclat",fields:[e("bloomStrength","Force",0,400,1,172),e("bloomRadius","Rayon",0,100,1,39)]}]},"wire-terrain":{baseId:"wire-terrain",title:"Terrain filaire",fields:[n("background","Fond","#000000"),n("lineColor","Lignes","#b12b00"),n("accentColor","Couleur d'accent","#ff3c00"),e("density","Densité",10,120,1,120),e("speed","Vitesse",0,200,1,100),e("relief","Relief",0,200,1,100),e("sunSize","Soleil",0,200,1,100),e("cameraHeight","Hauteur caméra",10,200,1,94),e("hover","Survol",0,300,1,200),g("cursor","Curseur",!0)],groups:[]},"wire-terrain-02":{baseId:"wire-terrain-02",title:"Terrain filaire 2",fields:[n("background","Fond","#0b0420"),n("lineColor","Lignes","#ff2bd6"),n("accentColor","Couleur d'accent","#ffb23f"),e("density","Densité",10,120,1,80),e("speed","Vitesse",0,200,1,50),e("relief","Relief",0,200,1,100),e("sunSize","Soleil",0,200,1,100),e("cameraHeight","Hauteur caméra",10,200,1,100),e("hover","Survol",0,300,1,100),e("stars","Étoiles",0,100,1,50),g("cursor","Curseur",!0)],groups:[]},"particle-drift":{baseId:"particle-drift",title:"Dérive de particules",fields:[n("background","Fond","#030509"),n("baseColor","Couleur de base","#ffffff"),n("accentColor","Survol","#fdfd00"),e("density","Densité",10,400,1,400),e("dotSize","Points",1,24,1,6),e("speed","Vitesse",0,100,1,50),e("direction","Direction",0,360,1,0),e("hover","Intensité survol",0,200,1,200),e("linkDistance","Liens",0,400,1,230),e("linkThickness","Épaisseur liens",.5,8,.5,1),g("cursor","Curseur",!0)],groups:[]},"formula-stream":{baseId:"formula-stream",title:"Flux de formules",fields:[n("background","Fond","#0a0a0c"),n("textColor","Texte","#e8e4dc"),e("textOpacity","Opacité texte",0,100,1,55),n("accentColor","Couleur d'accent","#ff4900"),e("fontSize","Taille police",10,80,1,26),e("density","Densité",1,40,1,18),e("speed","Vitesse",0,150,1,69),e("curve","Courbe",0,100,1,50),e("gap","Écart",10,200,1,81),e("hover","Survol",0,200,1,139),e("reach","Portée",40,400,1,240),g("cursor","Curseur",!0)],groups:[{id:"font",label:"Police",fields:[S("fontFamily","Famille",[{value:"Georgia",label:"Georgia"},{value:"Times New Roman",label:"Times New Roman"},{value:"serif",label:"Serif"}],"Georgia"),S("fontStyle","Style",[{value:"italic",label:"Italique"},{value:"normal",label:"Normal"}],"italic"),e("fontWeight","Graisse",100,900,100,400)]}]}};function $(t){return[...t.fields,...t.groups.flatMap(o=>o.fields)]}function ee(t){return ve[t]||null}function ye(t){const o=ee(t);if(!o)return null;const r={};return $(o).forEach(c=>{r[c.key]=c.fallback}),r}function re(t,o){const r=ee(t),c=ye(t);if(!r||!c)return null;const i=o&&typeof o=="object"?o:{},l={};return $(r).forEach(u=>{if(u.type==="color")l[u.key]=ge(i[u.key],u.fallback);else if(u.type==="toggle")i[u.key]===!0||i[u.key]===!1?l[u.key]=i[u.key]:l[u.key]=u.fallback;else if(u.type==="select"){const T=(u.options||[]).map(w=>w.value);l[u.key]=T.includes(i[u.key])?i[u.key]:u.fallback}else l[u.key]=he(i[u.key],u.min,u.max,u.fallback)}),l}const Ce=`\r
attribute vec2 a_pos;\r
void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }\r
`,xe=`\r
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
`,te=`\r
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
`,Ae=`\r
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
`,Fe=`\r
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
`;function z(t,o=[0,0,0]){const r=String(t||"").replace("#","");if(r.length<6)return o.slice();const c=[0,2,4].map(i=>parseInt(r.slice(i,i+2),16)/255);return c.some(i=>!Number.isFinite(i))?o.slice():c}function N(t,o,r){const c=(T,w)=>{const C=t.createShader(T);if(t.shaderSource(C,w),t.compileShader(C),!t.getShaderParameter(C,t.COMPILE_STATUS)){const I=t.getShaderInfoLog(C);throw t.deleteShader(C),new Error(I||"shader")}return C},i=t.createProgram(),l=c(t.VERTEX_SHADER,o),u=c(t.FRAGMENT_SHADER,r);if(t.attachShader(i,l),t.attachShader(i,u),t.linkProgram(i),t.deleteShader(l),t.deleteShader(u),!t.getProgramParameter(i,t.LINK_STATUS))throw new Error(t.getProgramInfoLog(i)||"link");return i}const P=4e4,_=9,Te=.6180339887498949,we=.41421356237309515,Re=.7320508075688772,O=1.35,E=.135,Se=1.55;function ne(t){const o=t.direction*Math.PI/180;return{top:z(t.background,[0,0,0]),low:z(t.horizon,[0,0,0]),base:z(t.bladeBase,[0,0,0]),tip:z(t.bladeTip,[.247,1,0]),count:Math.round(t.density*(P/100)),speed:t.speed/50,bladeHeight:t.bladeHeight/100,terrain:t.terrain/100,haze:t.haze/100,strength:t.windStrength/100,gust:t.gust/100,dir:[Math.cos(o),Math.sin(o)],hover:t.hover/100,reach:t.reach/100*1.35,repel:t.repel!==!1,focal:Se*(100/Math.max(40,t.distance))}}function Pe(t,o={}){const r=t.getContext("webgl",{antialias:!1,alpha:!1,depth:!0});if(!r)throw new Error("webgl");const c=N(r,Ce,xe),i=N(r,Ae,te),l=N(r,Fe,te),u=r.createBuffer();r.bindBuffer(r.ARRAY_BUFFER,u),r.bufferData(r.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),r.STATIC_DRAW);const T=r.getAttribLocation(c,"a_pos"),w=72,C=58,I=[],oe=s=>-(.04*(46/.04)**(s/C));for(let s=0;s<C;s+=1){const p=oe(s),m=oe(s+1),b=3-p*1.05,v=3-m*1.05;for(let y=0;y<w;y+=1){const x=y/w*2-1,A=(y+1)/w*2-1;I.push(x*b,p,A*b,p,x*v,m,x*v,m,A*b,p,A*v,m)}}const ae=new Float32Array(I),U=r.createBuffer();r.bindBuffer(r.ARRAY_BUFFER,U),r.bufferData(r.ARRAY_BUFFER,ae,r.STATIC_DRAW);const ke=r.getAttribLocation(i,"a_xz"),Be=ae.length/2,De=[[0,-1],[0,1],[.55,-1],[.55,-1],[0,1],[.55,1]],ze=[[.55,-1],[.55,1],[1,0]],q=new Float32Array(P*_*2),Y=new Float32Array(P*_*2),W=new Float32Array(P*_*2);let R=0;for(let s=0;s<P;s+=1){const m=.55+32*(s*Te%1)**1.75,b=-m,v=2.2+m*.85,y=s*we%1*2*v-v,x=s*Re%1,A=s*.5436890126920763%1;for(let F=0;F<_;F+=1){const D=F<6?De[F]:ze[F-6];q[R*2]=y,q[R*2+1]=b,Y[R*2]=D[0],Y[R*2+1]=D[1],W[R*2]=x,W[R*2+1]=A,R+=1}}const X=s=>{const p=r.createBuffer();return r.bindBuffer(r.ARRAY_BUFFER,p),r.bufferData(r.ARRAY_BUFFER,s,r.STATIC_DRAW),p},ie=X(q),se=X(Y),le=X(W),Ee=r.getAttribLocation(l,"a_base"),Ie=r.getAttribLocation(l,"a_param"),Le=r.getAttribLocation(l,"a_rand"),L=(s,p)=>{r.bindBuffer(r.ARRAY_BUFFER,p),s>=0&&(r.enableVertexAttribArray(s),r.vertexAttribPointer(s,2,r.FLOAT,!1,0,0))},f=(s,p)=>r.getUniformLocation(s,p);let a=ne(re("grass-field",o.params));const h={x:.5,y:.5,tx:.5,ty:.5,on:0,onTarget:0};let M=1,G=1;const ue=(s,p)=>{let m=Math.max(1,Math.round(s||1)),b=Math.max(1,Math.round(p||1));const v=1920*1200;if(m*b>v){const y=Math.sqrt(v/(m*b));m=Math.max(1,Math.round(m*y)),b=Math.max(1,Math.round(b*y))}(t.width!==m||t.height!==b)&&(t.width=m,t.height=b),M=m,G=b,r.viewport(0,0,m,b)};ue(o.width,o.height);let k=0,V=0,B=0,j=!1,Z=!1,ce=0,fe=!1;const K=s=>{var be;if(j||(k=self.requestAnimationFrame(K),Z))return;const p=V===0?0:Math.min(.05,Math.max(0,(s-V)/1e3));V=s,B=(B+p*a.speed)%3600;const m=1-Math.exp(-6*p);h.on+=(h.onTarget-h.on)*m,h.x+=((h.onTarget>0?h.tx:.5)-h.x)*m,h.y+=((h.onTarget>0?h.ty:.5)-h.y)*m;const b=M/Math.max(G,1),v=[a.low[0]*a.haze+(1-a.haze)*a.tip[0],a.low[1]*a.haze+(1-a.haze)*a.tip[1],a.low[2]*a.haze+(1-a.haze)*a.tip[2]];r.viewport(0,0,M,G),r.clearColor(a.low[0],a.low[1],a.low[2],1),r.clear(r.COLOR_BUFFER_BIT|r.DEPTH_BUFFER_BIT),r.disable(r.BLEND),r.disable(r.DEPTH_TEST),r.depthMask(!1),r.useProgram(c),r.bindBuffer(r.ARRAY_BUFFER,u),T>=0&&(r.enableVertexAttribArray(T),r.vertexAttribPointer(T,2,r.FLOAT,!1,0,0)),r.uniform2f(f(c,"uRes"),M,G),r.uniform1f(f(c,"uTime"),B),r.uniform3fv(f(c,"uTop"),a.top),r.uniform3fv(f(c,"uLow"),a.low),r.drawArrays(r.TRIANGLES,0,3);const y=(h.x*2-1)*b/a.focal,x=((1-h.y)*2-1)/a.focal,A=Math.cos(E),F=Math.sin(E),D=x*A-F;let de=0,pe=-999,me=0;if(D<-.001){const H=-O/D;H>0&&H<42&&(de=H*y,pe=H*(-x*F-A),me=a.repel?Math.min(1,h.on)*a.hover*.6:0)}r.enable(r.DEPTH_TEST),r.depthFunc(r.LEQUAL),r.depthMask(!0),r.useProgram(i),L(ke,U),r.uniform1f(f(i,"uAspect"),b),r.uniform1f(f(i,"uF"),a.focal),r.uniform3f(f(i,"uEye"),0,O,0),r.uniform1f(f(i,"uPitch"),E),r.uniform1f(f(i,"uTerrain"),a.terrain),r.uniform3fv(f(i,"uBase"),a.base),r.uniform3fv(f(i,"uHaze"),v),r.drawArrays(r.TRIANGLES,0,Be),r.useProgram(l),L(Ee,ie),L(Ie,se),L(Le,le),r.uniform1f(f(l,"uTime"),B),r.uniform1f(f(l,"uAspect"),b),r.uniform1f(f(l,"uF"),a.focal),r.uniform3f(f(l,"uEye"),0,O,0),r.uniform1f(f(l,"uPitch"),E),r.uniform2f(f(l,"uPush"),de,pe),r.uniform1f(f(l,"uPushAmt"),me),r.uniform1f(f(l,"uReach"),a.reach),r.uniform1f(f(l,"uHeight"),a.bladeHeight),r.uniform1f(f(l,"uWind"),a.strength),r.uniform1f(f(l,"uGust"),a.gust),r.uniform2f(f(l,"uWindDir"),a.dir[0],a.dir[1]),r.uniform1f(f(l,"uTerrain"),a.terrain),r.uniform3fv(f(l,"uBase"),a.base),r.uniform3fv(f(l,"uTip"),a.tip),r.uniform3fv(f(l,"uHaze"),v),r.drawArrays(r.TRIANGLES,0,a.count*_),fe||(fe=!0,(be=o.onReady)==null||be.call(o))};return k=self.requestAnimationFrame(K),{resize(s,p){ue(s,p)},update(s){j||(a=ne(re("grass-field",s)))},setPointer({x:s=.5,y:p=.5,active:m=!1}={}){h.tx=s,h.ty=p,h.onTarget=m?1:0},setPlayback({paused:s=!1,restart:p=0}={}){Z=!!s,p!==ce&&(ce=p,B=0,V=0),self.cancelAnimationFrame(k),Z||(k=self.requestAnimationFrame(K))},stop(){j=!0,self.cancelAnimationFrame(k),r.deleteBuffer(u),r.deleteBuffer(U),r.deleteBuffer(ie),r.deleteBuffer(se),r.deleteBuffer(le),r.deleteProgram(c),r.deleteProgram(i),r.deleteProgram(l)}}}let d=null;function _e(t){var o,r,c;t.type==="resize"?d==null||d.resize(t.width,t.height,t.dpr):t.type==="configure"?(o=d==null?void 0:d.update)==null||o.call(d,t.params):t.type==="playback"?(r=d==null?void 0:d.setPlayback)==null||r.call(d,t):t.type==="pointer"&&((c=d==null?void 0:d.setPointer)==null||c.call(d,t))}self.onmessage=t=>{var r;const o=t.data||{};if(o.type!=="init"){_e(o);return}if(o.canvas)try{d=Pe(o.canvas,o),o.paused&&((r=d==null?void 0:d.setPlayback)==null||r.call(d,{paused:!0,restart:o.restart||0}))}catch{self.postMessage({type:"failed"})}}})();
