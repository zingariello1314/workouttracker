(function(){"use strict";const R="accretion-disc-03",L="particle-saturn";function U(r,i,o,n){const s=typeof r=="number"&&Number.isFinite(r)?r:Number(r);return Number.isFinite(s)?Math.max(i,Math.min(o,s)):n}function G(r,i){const o=String(r||"").trim();return/^#[0-9a-fA-F]{6}$/.test(o)?o.toLowerCase():i}function e(r,i,o,n,s,a){return{key:r,label:i,type:"range",min:o,max:n,step:s,fallback:a}}function t(r,i,o){return{key:r,label:i,type:"color",fallback:o}}function c(r,i,o){return{key:r,label:i,type:"toggle",fallback:o}}function h(r,i,o,n){return{key:r,label:i,type:"select",options:o,fallback:n}}const H={[R]:{baseId:R,title:"Disque d'accrétion",fields:[t("background","Fond","#000000"),t("baseColor","Couleur de base","#1900ff"),t("accentColor","Couleur d'accent","#a0c0ff"),e("density","Densité",1,70,1,61),e("dotSize","Taille des points",10,160,1,127),e("speed","Vitesse",0,150,1,100),e("distance","Distance",80,400,1,220)],groups:[{id:"field",label:"Champ",fields:[e("scatter","Dispersion",0,100,1,0),e("blur","Flou",0,100,1,0)]},{id:"disc",label:"Disque",fields:[e("tilt","Inclinaison",-30,70,1,14),e("core","Noyau",0,40,1,7),e("arms","Bras",1,8,1,4)]},{id:"jets",label:"Jets",fields:[e("jetAmount","Quantité",0,100,1,0),e("jetLength","Longueur",0,400,1,200),e("jetSpread","Ouverture",0,80,1,34)]}]},[L]:{baseId:L,title:"Saturne",fields:[t("background","Fond","#07060a"),t("coreColor","Couleur du noyau","#997f00"),t("ringColor","Couleur de l'anneau","#ffd400"),e("density","Densité",1,20,1,20),e("particleSize","Taille des points",1,20,1,14),e("glow","Lueur",1,20,1,20),e("tilt","Inclinaison",-40,40,1,6),e("roll","Roulis",-40,40,1,7),e("spinSpeed","Rotation",0,20,1,7),e("sizePercent","Taille à l'écran",40,180,1,134)],groups:[{id:"ring",label:"Anneau",fields:[e("innerRadius","Rayon interne",105,180,1,138),e("outerRadius","Rayon externe",140,300,1,262),e("gaps","Lacunes",0,4,1,2),e("orbitSpeed","Vitesse d'orbite",0,20,1,9)]}]},"chain-vortex":{baseId:"chain-vortex",title:"Vortex de chaînes",fields:[t("background","Fond","#070000"),t("baseColor","Couleur de base","#747474"),e("speed","Vitesse",-100,100,1,100),e("density","Densité",1,24,1,7),e("twist","Torsion",-24,24,1,-5)],groups:[]},"chrome-cells":{baseId:"chrome-cells",title:"Cellules chromées",fields:[t("background","Fond","#040405"),t("baseColor","Couleur de base","#989898"),t("accentColor","Couleur d'accent","#ffffff"),e("speed","Vitesse",0,200,1,100),e("hover","Survol",0,200,1,200),c("cursor","Curseur",!0)],groups:[{id:"web",label:"Toile",fields:[e("scale","Échelle",10,200,1,46),e("thickness","Épaisseur",0,200,1,30),e("detail","Détail",0,200,1,200),e("warp","Déformation",0,400,1,250)]},{id:"metal",label:"Métal",fields:[e("polish","Poli",0,200,1,100),e("contrast","Contraste",20,200,1,101),e("light","Angle de lumière",0,360,1,136)]}]},"cosmic-bg":{baseId:"cosmic-bg",title:"Cosmos",fields:[c("core","Noyau",!0),t("coreColor","Couleur du noyau","#6823c3"),t("midColor","Gaz médian","#007bff"),t("accentColor","Accent","#9900ff"),t("outerColor","Gaz extérieur","#f9f9f9"),e("detail","Détail",1,20,1,20),e("brightness","Luminosité",0,100,1,32),e("speed","Vitesse",0,30,1,30),e("rotation","Rotation",0,20,1,15)],groups:[]},"grass-field":{baseId:"grass-field",title:"Champ d'herbe",fields:[t("background","Fond","#000000"),t("horizon","Horizon","#000000"),t("bladeBase","Base des brins","#000000"),t("bladeTip","Pointe des brins","#3fff00"),e("density","Densité",10,100,1,100),e("speed","Vitesse",0,100,1,100),e("hover","Survol",0,200,1,200),e("reach","Portée",10,300,1,157),e("distance","Distance caméra",40,240,1,160),c("repel","Repousser",!0)],groups:[{id:"field",label:"Champ",fields:[e("bladeHeight","Hauteur",30,250,1,181),e("terrain","Terrain",0,250,1,100),e("haze","Brume",0,200,1,100)]},{id:"wind",label:"Vent",fields:[e("windStrength","Force",0,300,1,100),e("gust","Rafale",0,200,1,90),e("direction","Direction",0,360,1,15)]}]},tornado:{baseId:"tornado",title:"Tornade",fields:[t("background","Fond","#000000"),e("topRadius","Sommet",40,1e3,1,900),e("waistRadius","Taille",10,400,1,103),e("waistPosition","Position de la taille",0,100,1,41),e("bottomRadius","Base",40,1500,1,585),e("twist","Torsion",0,30,1,5),e("zoom","Zoom",1,100,1,20),e("speed","Vitesse",0,100,1,10),h("direction","Direction",[{value:"up",label:"Haut"},{value:"down",label:"Bas"}],"up"),c("dots","Points",!0),c("comets","Comètes",!0),c("repel","Repousser",!0)],groups:[{id:"lines",label:"Lignes",fields:[e("lineCount","Nombre",20,480,1,240),t("lineColor","Couleur","#ff9e7a"),e("lineGlow","Halo",0,20,1,8)]},{id:"dots",label:"Points",fields:[e("dotCount","Nombre",0,12e3,100,8e3),e("dotSize","Taille",1,40,1,20),t("dotColor","Couleur","#ffffff")]},{id:"comets",label:"Comètes",fields:[e("cometCount","Nombre",0,40,1,12),e("cometSpeed","Vitesse",0,20,1,4),t("cometColor","Couleur","#ff6500")]}]},"lattice-flight":{baseId:"lattice-flight",title:"Vol de lattice",fields:[t("background","Fond","#000000"),t("baseColor","Couleur de base","#00ffff"),e("density","Densité",50,500,1,307),e("speed","Vitesse",0,100,1,27),e("thickness","Épaisseur",1,40,1,4),e("fog","Brouillard",1,200,1,100),e("distance","Distance",1,20,1,3),e("yaw","Caméra yaw",-90,90,1,-43),e("pitch","Caméra pitch",-10,90,1,65),c("cursor","Curseur",!0)],groups:[]},"light-cables":{baseId:"light-cables",title:"Câbles lumineux",fields:[t("background","Fond","#000000"),t("baseColor","Couleur de base","#000000"),t("accentColor","Couleur d'accent","#ffb000"),t("highlight","Surbrillance","#ffd900"),e("speed","Vitesse",0,100,1,34),e("hover","Survol",0,200,1,114),e("grab","Saisie",10,300,1,100),h("direction","Direction",[{value:"ttb",label:"Haut → bas"},{value:"btt",label:"Bas → haut"},{value:"ltr",label:"Gauche → droite"},{value:"rtl",label:"Droite → gauche"}],"ttb"),e("positionX","Position X",-100,100,1,-13),e("positionY","Position Y",-100,100,1,-21),c("cursor","Curseur",!0)],groups:[{id:"bundle",label:"Faisceau",fields:[e("count","Nombre",4,48,1,48),e("bend","Courbure",0,150,1,0),e("spread","Écart",10,300,1,89),e("thickness","Épaisseur",20,400,1,100),e("widthStart","Largeur début",0,300,1,100),e("widthEnd","Largeur fin",0,300,1,100)]},{id:"flow",label:"Flux",fields:[e("flow","Débit",0,300,1,300),e("pulses","Impulsions",1,12,1,1)]}]},"liquid-vortex":{baseId:"liquid-vortex",title:"Vortex liquide",fields:[t("smoke","Fumée","#fff700"),t("deep","Ombre","#fff700"),t("ember","Braise","#fff700"),e("swirl","Tourbillon",1,10,1,10),e("turbulence","Turbulence",0,20,1,20),e("detail","Détail",1,20,1,20),e("density","Densité",1,10,1,4),e("contrast","Contraste",1,20,1,20),e("emberAmount","Braises",0,20,1,0),e("speed","Vitesse",0,20,1,5),e("hoverBoost","Boost survol",0,20,1,20),e("sizePercent","Taille",20,200,1,100),c("cursor","Curseur",!0)],groups:[]},"mood-field":{baseId:"mood-field",title:"Champ d'humeur",fields:[t("background","Fond","#05060a"),t("intenseColor","Intense","#ff00b3"),t("calmColor","Calme","#2f6bff"),h("mood","Humeur",[{value:"intense",label:"Intense"},{value:"calm",label:"Calme"}],"intense"),e("speed","Vitesse",0,100,1,50),e("density","Densité",1,200,1,100),e("damping","Amortissement",1,100,1,50),c("cursor","Curseur",!0)],groups:[{id:"flow",label:"Flux",fields:[e("warp","Déformation",0,200,1,100),e("turbulence","Turbulence",0,200,1,100),e("contrast","Contraste",0,200,1,100)]},{id:"cursorGroup",label:"Curseur",fields:[e("reach","Portée",10,500,1,260),e("hover","Survol",0,200,1,100),e("swirl","Tourbillon",-90,90,1,80)]}]},"rain-puddle":{baseId:"rain-puddle",title:"Flaques de pluie",fields:[t("background","Fond","#000000"),t("baseColor","Couleur de base","#03661a"),t("accentColor","Couleur d'accent","#ffffff"),e("rain","Pluie",0,100,1,100),e("speed","Vitesse",0,200,1,100),e("tilt","Inclinaison",2,60,1,25),c("cursor","Curseur",!0)],groups:[{id:"puddles",label:"Flaques",fields:[e("coverage","Couverture",0,100,1,62),e("puddleScale","Échelle",10,300,1,170),e("reflection","Réflexion",0,200,1,150)]},{id:"drops",label:"Gouttes",fields:[e("ripples","Ondulations",0,200,1,100),e("streaks","Traînées",0,200,1,70)]},{id:"cursorGroup",label:"Curseur",fields:[e("reach","Portée",10,200,1,54),e("cursorRipple","Onde",0,200,1,100),e("glow","Lueur",0,200,1,60)]}]},snowfall:{baseId:"snowfall",title:"Chute de neige",fields:[t("background","Fond","#000000"),t("color","Couleur","#ffffff"),e("count","Nombre",0,1200,1,632),e("wind","Vent",-10,10,1,-1),e("windVariation","Variation du vent",0,5,.1,0),h("direction","Direction",[{value:"down",label:"Bas"},{value:"up",label:"Haut"}],"down"),c("cursor","Curseur",!0)],groups:[{id:"flakes",label:"Flocons",fields:[e("sizeMin","Taille min",.2,8,.1,.5),e("sizeMax","Taille max",.2,8,.1,1.5),e("speedMin","Vitesse min",.1,8,.1,.8),e("speedMax","Vitesse max",.1,8,.1,2.7),e("opacityMin","Opacité min",0,100,1,30),e("opacityMax","Opacité max",0,100,1,90)]}]},"toon-fireball":{baseId:"toon-fireball",title:"Boule de feu toon",fields:[t("background","Fond","#000000"),t("baseColor","Couleur de base","#ed7363"),t("accentColor","Couleur d'accent","#ffffff"),e("density","Densité",1,40,1,18),e("size","Taille",20,300,1,182),e("speed","Vitesse",0,100,1,21),e("angle","Angle",-90,90,1,-45),e("tilt","Inclinaison",0,90,1,45)],groups:[{id:"fire",label:"Feu",fields:[t("fireCore","Cœur","#ff0000"),t("fireTrail","Traînée","#ff0e0e"),t("fireSteam","Vapeur","#fb7171")]},{id:"bloom",label:"Éclat",fields:[e("bloomStrength","Force",0,400,1,172),e("bloomRadius","Rayon",0,100,1,39)]}]},"wire-terrain":{baseId:"wire-terrain",title:"Terrain filaire",fields:[t("background","Fond","#000000"),t("lineColor","Lignes","#b12b00"),t("accentColor","Couleur d'accent","#ff3c00"),e("density","Densité",10,120,1,120),e("speed","Vitesse",0,200,1,100),e("relief","Relief",0,200,1,100),e("sunSize","Soleil",0,200,1,100),e("cameraHeight","Hauteur caméra",10,200,1,94),e("hover","Survol",0,300,1,200),c("cursor","Curseur",!0)],groups:[]},"wire-terrain-02":{baseId:"wire-terrain-02",title:"Terrain filaire 2",fields:[t("background","Fond","#0b0420"),t("lineColor","Lignes","#ff2bd6"),t("accentColor","Couleur d'accent","#ffb23f"),e("density","Densité",10,120,1,80),e("speed","Vitesse",0,200,1,50),e("relief","Relief",0,200,1,100),e("sunSize","Soleil",0,200,1,100),e("cameraHeight","Hauteur caméra",10,200,1,100),e("hover","Survol",0,300,1,100),e("stars","Étoiles",0,100,1,50),c("cursor","Curseur",!0)],groups:[]},"particle-drift":{baseId:"particle-drift",title:"Dérive de particules",fields:[t("background","Fond","#030509"),t("baseColor","Couleur de base","#ffffff"),t("accentColor","Survol","#fdfd00"),e("density","Densité",10,400,1,400),e("dotSize","Points",1,24,1,6),e("speed","Vitesse",0,100,1,50),e("direction","Direction",0,360,1,0),e("hover","Intensité survol",0,200,1,200),e("linkDistance","Liens",0,400,1,230),e("linkThickness","Épaisseur liens",.5,8,.5,1),c("cursor","Curseur",!0)],groups:[]},"formula-stream":{baseId:"formula-stream",title:"Flux de formules",fields:[t("background","Fond","#0a0a0c"),t("textColor","Texte","#e8e4dc"),e("textOpacity","Opacité texte",0,100,1,55),t("accentColor","Couleur d'accent","#ff4900"),e("fontSize","Taille police",10,80,1,26),e("density","Densité",1,40,1,18),e("speed","Vitesse",0,150,1,69),e("curve","Courbe",0,100,1,50),e("gap","Écart",10,200,1,81),e("hover","Survol",0,200,1,139),e("reach","Portée",40,400,1,240),c("cursor","Curseur",!0)],groups:[{id:"font",label:"Police",fields:[h("fontFamily","Famille",[{value:"Georgia",label:"Georgia"},{value:"Times New Roman",label:"Times New Roman"},{value:"serif",label:"Serif"}],"Georgia"),h("fontStyle","Style",[{value:"italic",label:"Italique"},{value:"normal",label:"Normal"}],"italic"),e("fontWeight","Graisse",100,900,100,400)]}]}};function P(r){return[...r.fields,...r.groups.flatMap(i=>i.fields)]}function M(r){return H[r]||null}function z(r){const i=M(r);if(!i)return null;const o={};return P(i).forEach(n=>{o[n.key]=n.fallback}),o}function D(r,i){const o=M(r),n=z(r);if(!o||!n)return null;const s=i&&typeof i=="object"?i:{},a={};return P(o).forEach(l=>{if(l.type==="color")a[l.key]=G(s[l.key],l.fallback);else if(l.type==="toggle")s[l.key]===!0||s[l.key]===!1?a[l.key]=s[l.key]:a[l.key]=l.fallback;else if(l.type==="select"){const u=(l.options||[]).map(C=>C.value);a[l.key]=u.includes(s[l.key])?s[l.key]:l.fallback}else a[l.key]=U(s[l.key],l.min,l.max,l.fallback)}),a}const N=`\r
attribute vec2 a_pos;\r
void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }\r
`,_=`\r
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
`;function O(r,i){let o=Math.max(1,Math.round(r||1)),n=Math.max(1,Math.round(i||1));const s=1280*720;if(o*n>s){const a=Math.sqrt(s/(o*n));o=Math.max(1,Math.round(o*a)),n=Math.max(1,Math.round(n*a))}return{w:o,h:n,dpr:o/Math.max(1,r||1)}}function v(r,i=[0,0,0]){const o=String(r||"").replace("#","");if(o.length<6)return i.slice();const n=[0,2,4].map(s=>parseInt(o.slice(s,s+2),16)/255);return n.some(s=>!Number.isFinite(s))?i.slice():n}function q(r,i,o){const n=(u,C)=>{const g=r.createShader(u);if(r.shaderSource(g,C),r.compileShader(g),!r.getShaderParameter(g,r.COMPILE_STATUS)){const y=r.getShaderInfoLog(g);throw r.deleteShader(g),new Error(y||"shader")}return g},s=r.createProgram(),a=n(r.VERTEX_SHADER,i),l=n(r.FRAGMENT_SHADER,o);if(r.attachShader(s,a),r.attachShader(s,l),r.linkProgram(s),r.deleteShader(a),r.deleteShader(l),!r.getProgramParameter(s,r.LINK_STATUS))throw new Error(r.getProgramInfoLog(s)||"link");return s}function X(r,i,o){const n=r.createBuffer();r.bindBuffer(r.ARRAY_BUFFER,n),r.bufferData(r.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),r.STATIC_DRAW);const s=r.getAttribLocation(i,o);return s>=0&&(r.enableVertexAttribArray(s),r.vertexAttribPointer(s,2,r.FLOAT,!1,0,0)),n}const Y=48,j=.012;function I(r){const i=r.direction||"ttb";return{background:v(r.background,[0,0,0]),base:v(r.baseColor,[0,0,0]),accent:v(r.accentColor,[1,.69,0]),high:v(r.highlight,[1,.85,0]),speed:Math.max(0,r.speed)/50,hover:Math.max(0,r.hover)/100,grab:Math.max(10,r.grab)/100,count:Math.round(Math.max(4,Math.min(Y,r.count))),bend:Math.max(0,r.bend)/100,spread:Math.max(10,r.spread)/100,thickness:Math.max(20,r.thickness)/100,wStart:Math.max(0,r.widthStart)/100,wEnd:Math.max(0,r.widthEnd)/100,flow:Math.max(0,r.flow)/100,pulses:Math.max(1,r.pulses),axis:i==="ttb"||i==="btt"?1:0,dir:i==="rtl"||i==="ttb"?-1:1,posX:r.positionX/100,posY:r.positionY/100,cursor:r.cursor!==!1}}function W(r,i={}){const o=r.getContext("webgl",{antialias:!1,alpha:!1,depth:!1});if(!o)throw new Error("webgl");const n=q(o,N,_);o.useProgram(n);const s=X(o,n,"a_pos"),a={res:o.getUniformLocation(n,"uRes"),time:o.getUniformLocation(n,"uTime"),mouse:o.getUniformLocation(n,"uMouse"),hover:o.getUniformLocation(n,"uHover"),bg:o.getUniformLocation(n,"uBg"),base:o.getUniformLocation(n,"uBase"),accent:o.getUniformLocation(n,"uAccent"),high:o.getUniformLocation(n,"uHigh"),count:o.getUniformLocation(n,"uCount"),bend:o.getUniformLocation(n,"uBend"),spread:o.getUniformLocation(n,"uSpread"),wStart:o.getUniformLocation(n,"uWStart"),wEnd:o.getUniformLocation(n,"uWEnd"),axis:o.getUniformLocation(n,"uAxis"),dir:o.getUniformLocation(n,"uDir"),posX:o.getUniformLocation(n,"uPosX"),posY:o.getUniformLocation(n,"uPosY"),thick:o.getUniformLocation(n,"uThick"),flow:o.getUniformLocation(n,"uFlow"),pulses:o.getUniformLocation(n,"uPulses"),grab:o.getUniformLocation(n,"uGrab"),grain:o.getUniformLocation(n,"uGrain")};let l=D("light-cables",i.params),u=I(l),C=1,g=1;const y=(p,b)=>{const m=O(p,b);(r.width!==m.w||r.height!==m.h)&&(r.width=m.w,r.height=m.h),C=m.w,g=m.h,o.viewport(0,0,m.w,m.h)};y(i.width,i.height);const d={x:.5,y:.5,tx:.5,ty:.5,on:0,onTarget:0};let x=0,w=0,S=0,k=!1,A=!1,B=0,V=!1;const T=p=>{var E;if(k||(x=self.requestAnimationFrame(T),A))return;const b=w===0?0:Math.min(.05,Math.max(0,(p-w)/1e3));w=p,S=(S+b*u.speed)%3600;const m=1-Math.exp(-6*b),F=u.cursor?d.onTarget:0;d.on+=(F-d.on)*m,d.x+=((F>0?d.tx:.5)-d.x)*m,d.y+=((F>0?d.ty:.5)-d.y)*m,o.useProgram(n),o.uniform2f(a.res,C,g),o.uniform1f(a.time,S),o.uniform2f(a.mouse,d.x,1-d.y),o.uniform1f(a.hover,Math.min(1,d.on)*u.hover),o.uniform3fv(a.bg,u.background),o.uniform3fv(a.base,u.base),o.uniform3fv(a.accent,u.accent),o.uniform3fv(a.high,u.high),o.uniform1f(a.count,u.count),o.uniform1f(a.bend,u.bend),o.uniform1f(a.spread,u.spread),o.uniform1f(a.wStart,u.wStart),o.uniform1f(a.wEnd,u.wEnd),o.uniform1f(a.axis,u.axis),o.uniform1f(a.dir,u.dir),o.uniform1f(a.posX,u.posX),o.uniform1f(a.posY,u.posY),o.uniform1f(a.thick,u.thickness),o.uniform1f(a.flow,u.flow),o.uniform1f(a.pulses,u.pulses),o.uniform1f(a.grab,u.grab),o.uniform1f(a.grain,j),o.drawArrays(o.TRIANGLES,0,3),V||(V=!0,(E=i.onReady)==null||E.call(i))};return x=self.requestAnimationFrame(T),{resize(p,b){y(p,b)},update(p){k||(l=D("light-cables",p),u=I(l))},setPointer({x:p=.5,y:b=.5,active:m=!1}={}){d.tx=p,d.ty=b,d.onTarget=m?1:0},setPlayback({paused:p=!1,restart:b=0}={}){A=!!p,b!==B&&(B=b,S=0,w=0),self.cancelAnimationFrame(x),A||(x=self.requestAnimationFrame(T))},stop(){k=!0,self.cancelAnimationFrame(x),o.deleteBuffer(s),o.deleteProgram(n)}}}let f=null;function K(r){var i,o,n;r.type==="resize"?f==null||f.resize(r.width,r.height,r.dpr):r.type==="configure"?(i=f==null?void 0:f.update)==null||i.call(f,r.params):r.type==="playback"?(o=f==null?void 0:f.setPlayback)==null||o.call(f,r):r.type==="pointer"&&((n=f==null?void 0:f.setPointer)==null||n.call(f,r))}self.onmessage=r=>{var o;const i=r.data||{};if(i.type!=="init"){K(i);return}if(i.canvas)try{f=W(i.canvas,i),i.paused&&((o=f==null?void 0:f.setPlayback)==null||o.call(f,{paused:!0,restart:i.restart||0}))}catch{self.postMessage({type:"failed"})}}})();
