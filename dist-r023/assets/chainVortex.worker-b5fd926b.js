(function(){"use strict";const F="accretion-disc-03",A="particle-saturn";function q(r,n,o,a){const i=typeof r=="number"&&Number.isFinite(r)?r:Number(r);return Number.isFinite(i)?Math.max(n,Math.min(o,i)):a}function B(r,n){const o=String(r||"").trim();return/^#[0-9a-fA-F]{6}$/.test(o)?o.toLowerCase():n}function e(r,n,o,a,i,c){return{key:r,label:n,type:"range",min:o,max:a,step:i,fallback:c}}function t(r,n,o){return{key:r,label:n,type:"color",fallback:o}}function u(r,n,o){return{key:r,label:n,type:"toggle",fallback:o}}function b(r,n,o,a){return{key:r,label:n,type:"select",options:o,fallback:a}}const _={[F]:{baseId:F,title:"Disque d'accrétion",fields:[t("background","Fond","#000000"),t("baseColor","Couleur de base","#1900ff"),t("accentColor","Couleur d'accent","#a0c0ff"),e("density","Densité",1,70,1,61),e("dotSize","Taille des points",10,160,1,127),e("speed","Vitesse",0,150,1,100),e("distance","Distance",80,400,1,220)],groups:[{id:"field",label:"Champ",fields:[e("scatter","Dispersion",0,100,1,0),e("blur","Flou",0,100,1,0)]},{id:"disc",label:"Disque",fields:[e("tilt","Inclinaison",-30,70,1,14),e("core","Noyau",0,40,1,7),e("arms","Bras",1,8,1,4)]},{id:"jets",label:"Jets",fields:[e("jetAmount","Quantité",0,100,1,0),e("jetLength","Longueur",0,400,1,200),e("jetSpread","Ouverture",0,80,1,34)]}]},[A]:{baseId:A,title:"Saturne",fields:[t("background","Fond","#07060a"),t("coreColor","Couleur du noyau","#997f00"),t("ringColor","Couleur de l'anneau","#ffd400"),e("density","Densité",1,20,1,20),e("particleSize","Taille des points",1,20,1,14),e("glow","Lueur",1,20,1,20),e("tilt","Inclinaison",-40,40,1,6),e("roll","Roulis",-40,40,1,7),e("spinSpeed","Rotation",0,20,1,7),e("sizePercent","Taille à l'écran",40,180,1,134)],groups:[{id:"ring",label:"Anneau",fields:[e("innerRadius","Rayon interne",105,180,1,138),e("outerRadius","Rayon externe",140,300,1,262),e("gaps","Lacunes",0,4,1,2),e("orbitSpeed","Vitesse d'orbite",0,20,1,9)]}]},"chain-vortex":{baseId:"chain-vortex",title:"Vortex de chaînes",fields:[t("background","Fond","#070000"),t("baseColor","Couleur de base","#747474"),e("speed","Vitesse",-100,100,1,100),e("density","Densité",1,24,1,7),e("twist","Torsion",-24,24,1,-5)],groups:[]},"chrome-cells":{baseId:"chrome-cells",title:"Cellules chromées",fields:[t("background","Fond","#040405"),t("baseColor","Couleur de base","#989898"),t("accentColor","Couleur d'accent","#ffffff"),e("speed","Vitesse",0,200,1,100),e("hover","Survol",0,200,1,200),u("cursor","Curseur",!0)],groups:[{id:"web",label:"Toile",fields:[e("scale","Échelle",10,200,1,46),e("thickness","Épaisseur",0,200,1,30),e("detail","Détail",0,200,1,200),e("warp","Déformation",0,400,1,250)]},{id:"metal",label:"Métal",fields:[e("polish","Poli",0,200,1,100),e("contrast","Contraste",20,200,1,101),e("light","Angle de lumière",0,360,1,136)]}]},"cosmic-bg":{baseId:"cosmic-bg",title:"Cosmos",fields:[u("core","Noyau",!0),t("coreColor","Couleur du noyau","#6823c3"),t("midColor","Gaz médian","#007bff"),t("accentColor","Accent","#9900ff"),t("outerColor","Gaz extérieur","#f9f9f9"),e("detail","Détail",1,20,1,20),e("brightness","Luminosité",0,100,1,32),e("speed","Vitesse",0,30,1,30),e("rotation","Rotation",0,20,1,15)],groups:[]},"grass-field":{baseId:"grass-field",title:"Champ d'herbe",fields:[t("background","Fond","#000000"),t("horizon","Horizon","#000000"),t("bladeBase","Base des brins","#000000"),t("bladeTip","Pointe des brins","#3fff00"),e("density","Densité",10,100,1,100),e("speed","Vitesse",0,100,1,100),e("hover","Survol",0,200,1,200),e("reach","Portée",10,300,1,157),e("distance","Distance caméra",40,240,1,160),u("repel","Repousser",!0)],groups:[{id:"field",label:"Champ",fields:[e("bladeHeight","Hauteur",30,250,1,181),e("terrain","Terrain",0,250,1,100),e("haze","Brume",0,200,1,100)]},{id:"wind",label:"Vent",fields:[e("windStrength","Force",0,300,1,100),e("gust","Rafale",0,200,1,90),e("direction","Direction",0,360,1,15)]}]},tornado:{baseId:"tornado",title:"Tornade",fields:[t("background","Fond","#000000"),e("topRadius","Sommet",40,1e3,1,900),e("waistRadius","Taille",10,400,1,103),e("waistPosition","Position de la taille",0,100,1,41),e("bottomRadius","Base",40,1500,1,585),e("twist","Torsion",0,30,1,5),e("zoom","Zoom",1,100,1,20),e("speed","Vitesse",0,100,1,10),b("direction","Direction",[{value:"up",label:"Haut"},{value:"down",label:"Bas"}],"up"),u("dots","Points",!0),u("comets","Comètes",!0),u("repel","Repousser",!0)],groups:[{id:"lines",label:"Lignes",fields:[e("lineCount","Nombre",20,480,1,240),t("lineColor","Couleur","#ff9e7a"),e("lineGlow","Halo",0,20,1,8)]},{id:"dots",label:"Points",fields:[e("dotCount","Nombre",0,12e3,100,8e3),e("dotSize","Taille",1,40,1,20),t("dotColor","Couleur","#ffffff")]},{id:"comets",label:"Comètes",fields:[e("cometCount","Nombre",0,40,1,12),e("cometSpeed","Vitesse",0,20,1,4),t("cometColor","Couleur","#ff6500")]}]},"lattice-flight":{baseId:"lattice-flight",title:"Vol de lattice",fields:[t("background","Fond","#000000"),t("baseColor","Couleur de base","#00ffff"),e("density","Densité",50,500,1,307),e("speed","Vitesse",0,100,1,27),e("thickness","Épaisseur",1,40,1,4),e("fog","Brouillard",1,200,1,100),e("distance","Distance",1,20,1,3),e("yaw","Caméra yaw",-90,90,1,-43),e("pitch","Caméra pitch",-10,90,1,65),u("cursor","Curseur",!0)],groups:[]},"light-cables":{baseId:"light-cables",title:"Câbles lumineux",fields:[t("background","Fond","#000000"),t("baseColor","Couleur de base","#000000"),t("accentColor","Couleur d'accent","#ffb000"),t("highlight","Surbrillance","#ffd900"),e("speed","Vitesse",0,100,1,34),e("hover","Survol",0,200,1,114),e("grab","Saisie",10,300,1,100),b("direction","Direction",[{value:"ttb",label:"Haut → bas"},{value:"btt",label:"Bas → haut"},{value:"ltr",label:"Gauche → droite"},{value:"rtl",label:"Droite → gauche"}],"ttb"),e("positionX","Position X",-100,100,1,-13),e("positionY","Position Y",-100,100,1,-21),u("cursor","Curseur",!0)],groups:[{id:"bundle",label:"Faisceau",fields:[e("count","Nombre",4,48,1,48),e("bend","Courbure",0,150,1,0),e("spread","Écart",10,300,1,89),e("thickness","Épaisseur",20,400,1,100),e("widthStart","Largeur début",0,300,1,100),e("widthEnd","Largeur fin",0,300,1,100)]},{id:"flow",label:"Flux",fields:[e("flow","Débit",0,300,1,300),e("pulses","Impulsions",1,12,1,1)]}]},"liquid-vortex":{baseId:"liquid-vortex",title:"Vortex liquide",fields:[t("smoke","Fumée","#fff700"),t("deep","Ombre","#fff700"),t("ember","Braise","#fff700"),e("swirl","Tourbillon",1,10,1,10),e("turbulence","Turbulence",0,20,1,20),e("detail","Détail",1,20,1,20),e("density","Densité",1,10,1,4),e("contrast","Contraste",1,20,1,20),e("emberAmount","Braises",0,20,1,0),e("speed","Vitesse",0,20,1,5),e("hoverBoost","Boost survol",0,20,1,20),e("sizePercent","Taille",20,200,1,100),u("cursor","Curseur",!0)],groups:[]},"mood-field":{baseId:"mood-field",title:"Champ d'humeur",fields:[t("background","Fond","#05060a"),t("intenseColor","Intense","#ff00b3"),t("calmColor","Calme","#2f6bff"),b("mood","Humeur",[{value:"intense",label:"Intense"},{value:"calm",label:"Calme"}],"intense"),e("speed","Vitesse",0,100,1,50),e("density","Densité",1,200,1,100),e("damping","Amortissement",1,100,1,50),u("cursor","Curseur",!0)],groups:[{id:"flow",label:"Flux",fields:[e("warp","Déformation",0,200,1,100),e("turbulence","Turbulence",0,200,1,100),e("contrast","Contraste",0,200,1,100)]},{id:"cursorGroup",label:"Curseur",fields:[e("reach","Portée",10,500,1,260),e("hover","Survol",0,200,1,100),e("swirl","Tourbillon",-90,90,1,80)]}]},"rain-puddle":{baseId:"rain-puddle",title:"Flaques de pluie",fields:[t("background","Fond","#000000"),t("baseColor","Couleur de base","#03661a"),t("accentColor","Couleur d'accent","#ffffff"),e("rain","Pluie",0,100,1,100),e("speed","Vitesse",0,200,1,100),e("tilt","Inclinaison",2,60,1,25),u("cursor","Curseur",!0)],groups:[{id:"puddles",label:"Flaques",fields:[e("coverage","Couverture",0,100,1,62),e("puddleScale","Échelle",10,300,1,170),e("reflection","Réflexion",0,200,1,150)]},{id:"drops",label:"Gouttes",fields:[e("ripples","Ondulations",0,200,1,100),e("streaks","Traînées",0,200,1,70)]},{id:"cursorGroup",label:"Curseur",fields:[e("reach","Portée",10,200,1,54),e("cursorRipple","Onde",0,200,1,100),e("glow","Lueur",0,200,1,60)]}]},snowfall:{baseId:"snowfall",title:"Chute de neige",fields:[t("background","Fond","#000000"),t("color","Couleur","#ffffff"),e("count","Nombre",0,1200,1,632),e("wind","Vent",-10,10,1,-1),e("windVariation","Variation du vent",0,5,.1,0),b("direction","Direction",[{value:"down",label:"Bas"},{value:"up",label:"Haut"}],"down"),u("cursor","Curseur",!0)],groups:[{id:"flakes",label:"Flocons",fields:[e("sizeMin","Taille min",.2,8,.1,.5),e("sizeMax","Taille max",.2,8,.1,1.5),e("speedMin","Vitesse min",.1,8,.1,.8),e("speedMax","Vitesse max",.1,8,.1,2.7),e("opacityMin","Opacité min",0,100,1,30),e("opacityMax","Opacité max",0,100,1,90)]}]},"toon-fireball":{baseId:"toon-fireball",title:"Boule de feu toon",fields:[t("background","Fond","#000000"),t("baseColor","Couleur de base","#ed7363"),t("accentColor","Couleur d'accent","#ffffff"),e("density","Densité",1,40,1,18),e("size","Taille",20,300,1,182),e("speed","Vitesse",0,100,1,21),e("angle","Angle",-90,90,1,-45),e("tilt","Inclinaison",0,90,1,45)],groups:[{id:"fire",label:"Feu",fields:[t("fireCore","Cœur","#ff0000"),t("fireTrail","Traînée","#ff0e0e"),t("fireSteam","Vapeur","#fb7171")]},{id:"bloom",label:"Éclat",fields:[e("bloomStrength","Force",0,400,1,172),e("bloomRadius","Rayon",0,100,1,39)]}]},"wire-terrain":{baseId:"wire-terrain",title:"Terrain filaire",fields:[t("background","Fond","#000000"),t("lineColor","Lignes","#b12b00"),t("accentColor","Couleur d'accent","#ff3c00"),e("density","Densité",10,120,1,120),e("speed","Vitesse",0,200,1,100),e("relief","Relief",0,200,1,100),e("sunSize","Soleil",0,200,1,100),e("cameraHeight","Hauteur caméra",10,200,1,94),e("hover","Survol",0,300,1,200),u("cursor","Curseur",!0)],groups:[]},"wire-terrain-02":{baseId:"wire-terrain-02",title:"Terrain filaire 2",fields:[t("background","Fond","#0b0420"),t("lineColor","Lignes","#ff2bd6"),t("accentColor","Couleur d'accent","#ffb23f"),e("density","Densité",10,120,1,80),e("speed","Vitesse",0,200,1,50),e("relief","Relief",0,200,1,100),e("sunSize","Soleil",0,200,1,100),e("cameraHeight","Hauteur caméra",10,200,1,100),e("hover","Survol",0,300,1,100),e("stars","Étoiles",0,100,1,50),u("cursor","Curseur",!0)],groups:[]},"particle-drift":{baseId:"particle-drift",title:"Dérive de particules",fields:[t("background","Fond","#030509"),t("baseColor","Couleur de base","#ffffff"),t("accentColor","Survol","#fdfd00"),e("density","Densité",10,400,1,400),e("dotSize","Points",1,24,1,6),e("speed","Vitesse",0,100,1,50),e("direction","Direction",0,360,1,0),e("hover","Intensité survol",0,200,1,200),e("linkDistance","Liens",0,400,1,230),e("linkThickness","Épaisseur liens",.5,8,.5,1),u("cursor","Curseur",!0)],groups:[]},"formula-stream":{baseId:"formula-stream",title:"Flux de formules",fields:[t("background","Fond","#0a0a0c"),t("textColor","Texte","#e8e4dc"),e("textOpacity","Opacité texte",0,100,1,55),t("accentColor","Couleur d'accent","#ff4900"),e("fontSize","Taille police",10,80,1,26),e("density","Densité",1,40,1,18),e("speed","Vitesse",0,150,1,69),e("curve","Courbe",0,100,1,50),e("gap","Écart",10,200,1,81),e("hover","Survol",0,200,1,139),e("reach","Portée",40,400,1,240),u("cursor","Curseur",!0)],groups:[{id:"font",label:"Police",fields:[b("fontFamily","Famille",[{value:"Georgia",label:"Georgia"},{value:"Times New Roman",label:"Times New Roman"},{value:"serif",label:"Serif"}],"Georgia"),b("fontStyle","Style",[{value:"italic",label:"Italique"},{value:"normal",label:"Normal"}],"italic"),e("fontWeight","Graisse",100,900,100,400)]}]}};function P(r){return[...r.fields,...r.groups.flatMap(n=>n.fields)]}function z(r){return _[r]||null}function O(r){const n=z(r);if(!n)return null;const o={};return P(n).forEach(a=>{o[a.key]=a.fallback}),o}function I(r,n){const o=z(r),a=O(r);if(!o||!a)return null;const i=n&&typeof n=="object"?n:{},c={};return P(o).forEach(l=>{if(l.type==="color")c[l.key]=B(i[l.key],l.fallback);else if(l.type==="toggle")i[l.key]===!0||i[l.key]===!1?c[l.key]=i[l.key]:c[l.key]=l.fallback;else if(l.type==="select"){const C=(l.options||[]).map(g=>g.value);c[l.key]=C.includes(i[l.key])?i[l.key]:l.fallback}else c[l.key]=q(i[l.key],l.min,l.max,l.fallback)}),c}const H=`\r
attribute vec2 aPos;\r
void main() {\r
    gl_Position = vec4(aPos, 0.0, 1.0);\r
}\r
`,G=`\r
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
`;function U(r,n){let o=Math.max(1,Math.round(r||1)),a=Math.max(1,Math.round(n||1));const i=1280*720;if(o*a>i){const c=Math.sqrt(i/(o*a));o=Math.max(1,Math.round(o*c)),a=Math.max(1,Math.round(a*c))}return{w:o,h:a,dpr:o/Math.max(1,r||1)}}function X(r,n=[0,0,0]){const o=String(r||"").replace("#","");if(o.length<6)return n.slice();const a=[0,2,4].map(i=>parseInt(o.slice(i,i+2),16)/255);return a.some(i=>!Number.isFinite(i))?n.slice():a}function K(r,n,o){const a=(C,g)=>{const f=r.createShader(C);if(r.shaderSource(f,g),r.compileShader(f),!r.getShaderParameter(f,r.COMPILE_STATUS)){const v=r.getShaderInfoLog(f);throw r.deleteShader(f),new Error(v||"shader")}return f},i=r.createProgram(),c=a(r.VERTEX_SHADER,n),l=a(r.FRAGMENT_SHADER,o);if(r.attachShader(i,c),r.attachShader(i,l),r.linkProgram(i),r.deleteShader(c),r.deleteShader(l),!r.getProgramParameter(i,r.LINK_STATUS))throw new Error(r.getProgramInfoLog(i)||"link");return i}function Z(r,n,o){const a=r.createBuffer();r.bindBuffer(r.ARRAY_BUFFER,a),r.bufferData(r.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),r.STATIC_DRAW);const i=r.getAttribLocation(n,o);return i>=0&&(r.enableVertexAttribArray(i),r.vertexAttribPointer(i,2,r.FLOAT,!1,0,0)),a}const L=6.283185307179586,S=2.64,j=3,Y=.9;function W(r,n){return[r*j/L,-n*S/L]}function J(r,n={}){const o=r.getContext("webgl",{antialias:!1,alpha:!0,premultipliedAlpha:!0,depth:!1});if(!o)throw new Error("webgl");const a=K(o,H,G);o.useProgram(a);const i=Z(o,a,"aPos"),c=o.getUniformLocation(a,"uRes"),l=o.getUniformLocation(a,"uMap"),C=o.getUniformLocation(a,"uSlide"),g=o.getUniformLocation(a,"uColor");let f=I("chain-vortex",n.params),v=1,M=1;const D=(d,m)=>{const p=U(d,m);(r.width!==p.w||r.height!==p.h)&&(r.width=p.w,r.height=p.h),v=p.w,M=p.h,o.viewport(0,0,p.w,p.h)};D(n.width,n.height);let y=0,x=0,h=0,w=!1,T=!1,V=0,E=!1;const k=d=>{var N;if(w||(y=self.requestAnimationFrame(k),T))return;const m=x===0?0:Math.min(.05,Math.max(0,(d-x)/1e3));x=d,h+=m*(f.speed/50)*Y,h%=S,h<0&&(h+=S);const[p,$]=W(Math.round(f.density),Math.round(f.twist)),R=X(f.baseColor,[.455,.455,.455]);o.useProgram(a),o.uniform2f(c,v,M),o.uniform2f(l,p,$),o.uniform1f(C,h),o.uniform3f(g,R[0],R[1],R[2]),o.drawArrays(o.TRIANGLES,0,3),E||(E=!0,(N=n.onReady)==null||N.call(n))};return y=self.requestAnimationFrame(k),{resize(d,m){D(d,m)},update(d){w||(f=I("chain-vortex",d))},setPlayback({paused:d=!1,restart:m=0}={}){T=!!d,m!==V&&(V=m,h=0,x=0),self.cancelAnimationFrame(y),T||(y=self.requestAnimationFrame(k))},stop(){w=!0,self.cancelAnimationFrame(y),o.deleteBuffer(i),o.deleteProgram(a)}}}let s=null;function Q(r){var n,o;r.type==="resize"?s==null||s.resize(r.width,r.height,r.dpr):r.type==="configure"?(n=s==null?void 0:s.update)==null||n.call(s,r.params):r.type==="playback"&&((o=s==null?void 0:s.setPlayback)==null||o.call(s,r))}self.onmessage=r=>{var o;const n=r.data||{};if(n.type!=="init"){Q(n);return}if(n.canvas)try{s=J(n.canvas,n),n.paused&&((o=s==null?void 0:s.setPlayback)==null||o.call(s,{paused:!0,restart:n.restart||0}))}catch{self.postMessage({type:"failed"})}}})();
