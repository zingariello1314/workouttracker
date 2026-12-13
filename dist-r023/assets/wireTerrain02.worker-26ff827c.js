(function(){"use strict";const ue="accretion-disc-03",ce="particle-saturn";function _e(o,a,e,i){const n=typeof o=="number"&&Number.isFinite(o)?o:Number(o);return Number.isFinite(n)?Math.max(a,Math.min(e,n)):i}function Be(o,a){const e=String(o||"").trim();return/^#[0-9a-fA-F]{6}$/.test(e)?e.toLowerCase():a}function t(o,a,e,i,n,l){return{key:o,label:a,type:"range",min:e,max:i,step:n,fallback:l}}function r(o,a,e){return{key:o,label:a,type:"color",fallback:e}}function m(o,a,e){return{key:o,label:a,type:"toggle",fallback:e}}function P(o,a,e,i){return{key:o,label:a,type:"select",options:e,fallback:i}}const De={[ue]:{baseId:ue,title:"Disque d'accrétion",fields:[r("background","Fond","#000000"),r("baseColor","Couleur de base","#1900ff"),r("accentColor","Couleur d'accent","#a0c0ff"),t("density","Densité",1,70,1,61),t("dotSize","Taille des points",10,160,1,127),t("speed","Vitesse",0,150,1,100),t("distance","Distance",80,400,1,220)],groups:[{id:"field",label:"Champ",fields:[t("scatter","Dispersion",0,100,1,0),t("blur","Flou",0,100,1,0)]},{id:"disc",label:"Disque",fields:[t("tilt","Inclinaison",-30,70,1,14),t("core","Noyau",0,40,1,7),t("arms","Bras",1,8,1,4)]},{id:"jets",label:"Jets",fields:[t("jetAmount","Quantité",0,100,1,0),t("jetLength","Longueur",0,400,1,200),t("jetSpread","Ouverture",0,80,1,34)]}]},[ce]:{baseId:ce,title:"Saturne",fields:[r("background","Fond","#07060a"),r("coreColor","Couleur du noyau","#997f00"),r("ringColor","Couleur de l'anneau","#ffd400"),t("density","Densité",1,20,1,20),t("particleSize","Taille des points",1,20,1,14),t("glow","Lueur",1,20,1,20),t("tilt","Inclinaison",-40,40,1,6),t("roll","Roulis",-40,40,1,7),t("spinSpeed","Rotation",0,20,1,7),t("sizePercent","Taille à l'écran",40,180,1,134)],groups:[{id:"ring",label:"Anneau",fields:[t("innerRadius","Rayon interne",105,180,1,138),t("outerRadius","Rayon externe",140,300,1,262),t("gaps","Lacunes",0,4,1,2),t("orbitSpeed","Vitesse d'orbite",0,20,1,9)]}]},"chain-vortex":{baseId:"chain-vortex",title:"Vortex de chaînes",fields:[r("background","Fond","#070000"),r("baseColor","Couleur de base","#747474"),t("speed","Vitesse",-100,100,1,100),t("density","Densité",1,24,1,7),t("twist","Torsion",-24,24,1,-5)],groups:[]},"chrome-cells":{baseId:"chrome-cells",title:"Cellules chromées",fields:[r("background","Fond","#040405"),r("baseColor","Couleur de base","#989898"),r("accentColor","Couleur d'accent","#ffffff"),t("speed","Vitesse",0,200,1,100),t("hover","Survol",0,200,1,200),m("cursor","Curseur",!0)],groups:[{id:"web",label:"Toile",fields:[t("scale","Échelle",10,200,1,46),t("thickness","Épaisseur",0,200,1,30),t("detail","Détail",0,200,1,200),t("warp","Déformation",0,400,1,250)]},{id:"metal",label:"Métal",fields:[t("polish","Poli",0,200,1,100),t("contrast","Contraste",20,200,1,101),t("light","Angle de lumière",0,360,1,136)]}]},"cosmic-bg":{baseId:"cosmic-bg",title:"Cosmos",fields:[m("core","Noyau",!0),r("coreColor","Couleur du noyau","#6823c3"),r("midColor","Gaz médian","#007bff"),r("accentColor","Accent","#9900ff"),r("outerColor","Gaz extérieur","#f9f9f9"),t("detail","Détail",1,20,1,20),t("brightness","Luminosité",0,100,1,32),t("speed","Vitesse",0,30,1,30),t("rotation","Rotation",0,20,1,15)],groups:[]},"grass-field":{baseId:"grass-field",title:"Champ d'herbe",fields:[r("background","Fond","#000000"),r("horizon","Horizon","#000000"),r("bladeBase","Base des brins","#000000"),r("bladeTip","Pointe des brins","#3fff00"),t("density","Densité",10,100,1,100),t("speed","Vitesse",0,100,1,100),t("hover","Survol",0,200,1,200),t("reach","Portée",10,300,1,157),t("distance","Distance caméra",40,240,1,160),m("repel","Repousser",!0)],groups:[{id:"field",label:"Champ",fields:[t("bladeHeight","Hauteur",30,250,1,181),t("terrain","Terrain",0,250,1,100),t("haze","Brume",0,200,1,100)]},{id:"wind",label:"Vent",fields:[t("windStrength","Force",0,300,1,100),t("gust","Rafale",0,200,1,90),t("direction","Direction",0,360,1,15)]}]},tornado:{baseId:"tornado",title:"Tornade",fields:[r("background","Fond","#000000"),t("topRadius","Sommet",40,1e3,1,900),t("waistRadius","Taille",10,400,1,103),t("waistPosition","Position de la taille",0,100,1,41),t("bottomRadius","Base",40,1500,1,585),t("twist","Torsion",0,30,1,5),t("zoom","Zoom",1,100,1,20),t("speed","Vitesse",0,100,1,10),P("direction","Direction",[{value:"up",label:"Haut"},{value:"down",label:"Bas"}],"up"),m("dots","Points",!0),m("comets","Comètes",!0),m("repel","Repousser",!0)],groups:[{id:"lines",label:"Lignes",fields:[t("lineCount","Nombre",20,480,1,240),r("lineColor","Couleur","#ff9e7a"),t("lineGlow","Halo",0,20,1,8)]},{id:"dots",label:"Points",fields:[t("dotCount","Nombre",0,12e3,100,8e3),t("dotSize","Taille",1,40,1,20),r("dotColor","Couleur","#ffffff")]},{id:"comets",label:"Comètes",fields:[t("cometCount","Nombre",0,40,1,12),t("cometSpeed","Vitesse",0,20,1,4),r("cometColor","Couleur","#ff6500")]}]},"lattice-flight":{baseId:"lattice-flight",title:"Vol de lattice",fields:[r("background","Fond","#000000"),r("baseColor","Couleur de base","#00ffff"),t("density","Densité",50,500,1,307),t("speed","Vitesse",0,100,1,27),t("thickness","Épaisseur",1,40,1,4),t("fog","Brouillard",1,200,1,100),t("distance","Distance",1,20,1,3),t("yaw","Caméra yaw",-90,90,1,-43),t("pitch","Caméra pitch",-10,90,1,65),m("cursor","Curseur",!0)],groups:[]},"light-cables":{baseId:"light-cables",title:"Câbles lumineux",fields:[r("background","Fond","#000000"),r("baseColor","Couleur de base","#000000"),r("accentColor","Couleur d'accent","#ffb000"),r("highlight","Surbrillance","#ffd900"),t("speed","Vitesse",0,100,1,34),t("hover","Survol",0,200,1,114),t("grab","Saisie",10,300,1,100),P("direction","Direction",[{value:"ttb",label:"Haut → bas"},{value:"btt",label:"Bas → haut"},{value:"ltr",label:"Gauche → droite"},{value:"rtl",label:"Droite → gauche"}],"ttb"),t("positionX","Position X",-100,100,1,-13),t("positionY","Position Y",-100,100,1,-21),m("cursor","Curseur",!0)],groups:[{id:"bundle",label:"Faisceau",fields:[t("count","Nombre",4,48,1,48),t("bend","Courbure",0,150,1,0),t("spread","Écart",10,300,1,89),t("thickness","Épaisseur",20,400,1,100),t("widthStart","Largeur début",0,300,1,100),t("widthEnd","Largeur fin",0,300,1,100)]},{id:"flow",label:"Flux",fields:[t("flow","Débit",0,300,1,300),t("pulses","Impulsions",1,12,1,1)]}]},"liquid-vortex":{baseId:"liquid-vortex",title:"Vortex liquide",fields:[r("smoke","Fumée","#fff700"),r("deep","Ombre","#fff700"),r("ember","Braise","#fff700"),t("swirl","Tourbillon",1,10,1,10),t("turbulence","Turbulence",0,20,1,20),t("detail","Détail",1,20,1,20),t("density","Densité",1,10,1,4),t("contrast","Contraste",1,20,1,20),t("emberAmount","Braises",0,20,1,0),t("speed","Vitesse",0,20,1,5),t("hoverBoost","Boost survol",0,20,1,20),t("sizePercent","Taille",20,200,1,100),m("cursor","Curseur",!0)],groups:[]},"mood-field":{baseId:"mood-field",title:"Champ d'humeur",fields:[r("background","Fond","#05060a"),r("intenseColor","Intense","#ff00b3"),r("calmColor","Calme","#2f6bff"),P("mood","Humeur",[{value:"intense",label:"Intense"},{value:"calm",label:"Calme"}],"intense"),t("speed","Vitesse",0,100,1,50),t("density","Densité",1,200,1,100),t("damping","Amortissement",1,100,1,50),m("cursor","Curseur",!0)],groups:[{id:"flow",label:"Flux",fields:[t("warp","Déformation",0,200,1,100),t("turbulence","Turbulence",0,200,1,100),t("contrast","Contraste",0,200,1,100)]},{id:"cursorGroup",label:"Curseur",fields:[t("reach","Portée",10,500,1,260),t("hover","Survol",0,200,1,100),t("swirl","Tourbillon",-90,90,1,80)]}]},"rain-puddle":{baseId:"rain-puddle",title:"Flaques de pluie",fields:[r("background","Fond","#000000"),r("baseColor","Couleur de base","#03661a"),r("accentColor","Couleur d'accent","#ffffff"),t("rain","Pluie",0,100,1,100),t("speed","Vitesse",0,200,1,100),t("tilt","Inclinaison",2,60,1,25),m("cursor","Curseur",!0)],groups:[{id:"puddles",label:"Flaques",fields:[t("coverage","Couverture",0,100,1,62),t("puddleScale","Échelle",10,300,1,170),t("reflection","Réflexion",0,200,1,150)]},{id:"drops",label:"Gouttes",fields:[t("ripples","Ondulations",0,200,1,100),t("streaks","Traînées",0,200,1,70)]},{id:"cursorGroup",label:"Curseur",fields:[t("reach","Portée",10,200,1,54),t("cursorRipple","Onde",0,200,1,100),t("glow","Lueur",0,200,1,60)]}]},snowfall:{baseId:"snowfall",title:"Chute de neige",fields:[r("background","Fond","#000000"),r("color","Couleur","#ffffff"),t("count","Nombre",0,1200,1,632),t("wind","Vent",-10,10,1,-1),t("windVariation","Variation du vent",0,5,.1,0),P("direction","Direction",[{value:"down",label:"Bas"},{value:"up",label:"Haut"}],"down"),m("cursor","Curseur",!0)],groups:[{id:"flakes",label:"Flocons",fields:[t("sizeMin","Taille min",.2,8,.1,.5),t("sizeMax","Taille max",.2,8,.1,1.5),t("speedMin","Vitesse min",.1,8,.1,.8),t("speedMax","Vitesse max",.1,8,.1,2.7),t("opacityMin","Opacité min",0,100,1,30),t("opacityMax","Opacité max",0,100,1,90)]}]},"toon-fireball":{baseId:"toon-fireball",title:"Boule de feu toon",fields:[r("background","Fond","#000000"),r("baseColor","Couleur de base","#ed7363"),r("accentColor","Couleur d'accent","#ffffff"),t("density","Densité",1,40,1,18),t("size","Taille",20,300,1,182),t("speed","Vitesse",0,100,1,21),t("angle","Angle",-90,90,1,-45),t("tilt","Inclinaison",0,90,1,45)],groups:[{id:"fire",label:"Feu",fields:[r("fireCore","Cœur","#ff0000"),r("fireTrail","Traînée","#ff0e0e"),r("fireSteam","Vapeur","#fb7171")]},{id:"bloom",label:"Éclat",fields:[t("bloomStrength","Force",0,400,1,172),t("bloomRadius","Rayon",0,100,1,39)]}]},"wire-terrain":{baseId:"wire-terrain",title:"Terrain filaire",fields:[r("background","Fond","#000000"),r("lineColor","Lignes","#b12b00"),r("accentColor","Couleur d'accent","#ff3c00"),t("density","Densité",10,120,1,120),t("speed","Vitesse",0,200,1,100),t("relief","Relief",0,200,1,100),t("sunSize","Soleil",0,200,1,100),t("cameraHeight","Hauteur caméra",10,200,1,94),t("hover","Survol",0,300,1,200),m("cursor","Curseur",!0)],groups:[]},"wire-terrain-02":{baseId:"wire-terrain-02",title:"Terrain filaire 2",fields:[r("background","Fond","#0b0420"),r("lineColor","Lignes","#ff2bd6"),r("accentColor","Couleur d'accent","#ffb23f"),t("density","Densité",10,120,1,80),t("speed","Vitesse",0,200,1,50),t("relief","Relief",0,200,1,100),t("sunSize","Soleil",0,200,1,100),t("cameraHeight","Hauteur caméra",10,200,1,100),t("hover","Survol",0,300,1,100),t("stars","Étoiles",0,100,1,50),m("cursor","Curseur",!0)],groups:[]},"particle-drift":{baseId:"particle-drift",title:"Dérive de particules",fields:[r("background","Fond","#030509"),r("baseColor","Couleur de base","#ffffff"),r("accentColor","Survol","#fdfd00"),t("density","Densité",10,400,1,400),t("dotSize","Points",1,24,1,6),t("speed","Vitesse",0,100,1,50),t("direction","Direction",0,360,1,0),t("hover","Intensité survol",0,200,1,200),t("linkDistance","Liens",0,400,1,230),t("linkThickness","Épaisseur liens",.5,8,.5,1),m("cursor","Curseur",!0)],groups:[]},"formula-stream":{baseId:"formula-stream",title:"Flux de formules",fields:[r("background","Fond","#0a0a0c"),r("textColor","Texte","#e8e4dc"),t("textOpacity","Opacité texte",0,100,1,55),r("accentColor","Couleur d'accent","#ff4900"),t("fontSize","Taille police",10,80,1,26),t("density","Densité",1,40,1,18),t("speed","Vitesse",0,150,1,69),t("curve","Courbe",0,100,1,50),t("gap","Écart",10,200,1,81),t("hover","Survol",0,200,1,139),t("reach","Portée",40,400,1,240),m("cursor","Curseur",!0)],groups:[{id:"font",label:"Police",fields:[P("fontFamily","Famille",[{value:"Georgia",label:"Georgia"},{value:"Times New Roman",label:"Times New Roman"},{value:"serif",label:"Serif"}],"Georgia"),P("fontStyle","Style",[{value:"italic",label:"Italique"},{value:"normal",label:"Normal"}],"italic"),t("fontWeight","Graisse",100,900,100,400)]}]}};function fe(o){return[...o.fields,...o.groups.flatMap(a=>a.fields)]}function de(o){return De[o]||null}function ze(o){const a=de(o);if(!a)return null;const e={};return fe(a).forEach(i=>{e[i.key]=i.fallback}),e}function me(o,a){const e=de(o),i=ze(o);if(!e||!i)return null;const n=a&&typeof a=="object"?a:{},l={};return fe(e).forEach(s=>{if(s.type==="color")l[s.key]=Be(n[s.key],s.fallback);else if(s.type==="toggle")n[s.key]===!0||n[s.key]===!1?l[s.key]=n[s.key]:l[s.key]=s.fallback;else if(s.type==="select"){const R=(s.options||[]).map(p=>p.value);l[s.key]=R.includes(n[s.key])?n[s.key]:s.fallback}else l[s.key]=_e(n[s.key],s.min,s.max,s.fallback)}),l}function Ue(o,a){let e=Math.max(1,Math.round(o||1)),i=Math.max(1,Math.round(a||1));const n=1280*720;if(e*i>n){const l=Math.sqrt(n/(e*i));e=Math.max(1,Math.round(e*l)),i=Math.max(1,Math.round(i*l))}return{w:e,h:i,dpr:e/Math.max(1,o||1)}}const pe=60,be=64,Ne=4,he=1.7,He=4.2,Ve=58*Math.PI/180,Oe=.02,Ge=.22,Ye=6.5*Math.PI/180,qe=11*Math.PI/180,je=.8,We=2,W=Math.PI/180,ge=2,Ze=.28,Xe=`
precision highp float;
attribute vec3 aP;
uniform float uCamZ;
uniform vec3 uCam;
uniform vec3 uR0;
uniform vec3 uR1;
uniform vec3 uR2;
uniform vec4 uProj;
uniform float uAmp;
uniform vec2 uNudge;
varying float vFog;
varying float vDist;
varying float vH;

float hash(vec2 c) {
    return fract(sin(dot(c, vec2(127.1, 311.7))) * 43758.5453);
}
float vnoise(vec2 p, float period) {
    vec2 i = floor(p);
    vec2 f = p - i;
    vec2 u = f * f * (3.0 - 2.0 * f);
    float z0 = mod(i.y, period);
    float z1 = mod(i.y + 1.0, period);
    float a = hash(vec2(i.x, z0));
    float b = hash(vec2(i.x + 1.0, z0));
    float c = hash(vec2(i.x, z1));
    float d = hash(vec2(i.x + 1.0, z1));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}
float height(float x, float z) {
    float n = vnoise(vec2(x, z) / 6.0, 10.0) * 0.6
            + vnoise(vec2(x, z) / 3.0, 20.0) * 0.27
            + vnoise(vec2(x, z) / 1.5, 40.0) * 0.13;
    float ax = abs(x);
    float side = smoothstep(3.0, 16.0, ax);
    return uAmp * (side * (pow(n, 1.6) * 2.1 + 0.55 * ax / 64.0) + 0.1 * (n - 0.5));
}

void main() {
    float relA = mod(aP.y - uCamZ + 10.0, 60.0) - 10.0;
    float zr = relA + aP.z;
    float h = height(aP.x, uCamZ + zr);
    vec3 q = vec3(aP.x - uCam.x, h - uCam.y, zr);
    vec3 v = vec3(dot(uR0, q), dot(uR1, q), dot(uR2, q));
    float dist = length(vec2(q.x * 0.55, zr));
    vDist = dist;
    vH = h / max(uAmp, 1e-3);
    vFog = 1.0 - smoothstep(14.0, 46.0, dist);
    gl_Position = vec4(v.x * uProj.x, v.y * uProj.y, uProj.z * v.z + uProj.w, v.z);
    gl_Position.xy += uNudge * v.z;
}
`,Ke=`
precision highp float;
uniform vec4 uColor;
uniform vec3 uPeak;
uniform float uSolid;
varying float vFog;
varying float vDist;
varying float vH;
void main() {
    float fillFog = 1.0 - smoothstep(41.0, 46.0, vDist);
    float a = uColor.a * mix(vFog, fillFog, uSolid);
    vec3 c = mix(uColor.rgb, uPeak, smoothstep(0.15, 1.4, vH) * (1.0 - uSolid));
    gl_FragColor = vec4(c, a);
}
`,Qe=`
attribute vec3 aP;
void main() { gl_Position = vec4(aP.xy, 0.0, 1.0); }
`,$e=`
precision highp float;
uniform vec2 uRes;
uniform vec3 uUp;
uniform vec2 uFocal;
uniform vec3 uSun;
uniform float uBandT;
uniform vec3 uBg;
uniform vec4 uAccent;
uniform vec3 uR0;
uniform vec3 uR1;
uniform vec3 uR2;
uniform float uStars;
uniform vec3 uLine;

float shash(vec2 c) {
    return fract(sin(dot(c, vec2(41.3, 289.1))) * 45758.5453);
}

void main() {
    vec2 p = gl_FragCoord.xy;
    vec2 ndc = p / uRes * 2.0 - 1.0;
    vec3 ray = vec3(ndc.x / uFocal.x, ndc.y / uFocal.y, 1.0);
    float worldY = dot(uUp, ray) / length(ray);
    float pxPerRad = uRes.y * 0.5 * uFocal.y;
    float above = clamp(worldY * pxPerRad + 0.5, 0.0, 1.0);

    vec3 col = uBg;
    col = mix(col, mix(uLine, uAccent.rgb, 0.3), exp(-abs(worldY) * 5.0) * 0.4);

    if (uStars > 0.0 && worldY > 0.0) {
        vec3 w = normalize(ray.x * uR0 + ray.y * uR1 + ray.z * uR2);
        vec2 sp = vec2(atan(w.x, w.z), asin(clamp(w.y, -1.0, 1.0))) * 120.0;
        vec2 id = floor(sp);
        float h = shash(id);
        if (h < uStars * 0.3) {
            vec2 o = vec2(shash(id + 7.1), shash(id + 3.3)) - 0.5;
            float d = length(fract(sp) - 0.5 - o * 0.6);
            float tw = 0.7 + 0.3 * sin(uBandT * 25.0 + h * 60.0);
            float star = exp(-d * d / 0.006) * tw * smoothstep(0.02, 0.2, w.y);
            col += vec3(star) * (0.4 + 0.6 * shash(id + 1.7));
        }
    }

    float R = max(uSun.z, 1.0);
    vec2 dv = p - uSun.xy;
    float d = length(dv);
    float halo = exp(-max(d - R, 0.0) / (R * 0.9)) * 0.16;
    col = mix(col, uAccent.rgb, halo * uAccent.a * (0.35 + 0.65 * above));

    float disc = clamp(R - d + 0.5, 0.0, 1.0);
    float yy = (uSun.y - p.y) / R;
    float period = max(R * 0.11, 3.0);
    float s = fract((uSun.y - p.y) / period + uBandT) * period;
    float cut = clamp((yy + 0.3) * 0.5, 0.0, 0.8) * period;
    float band = yy > -0.3 ? clamp(s - cut + 0.5, 0.0, 1.0) : 1.0;
    vec3 sunTop = mix(uAccent.rgb, vec3(1.0, 0.93, 0.78), 0.32);
    vec3 sunCol = mix(sunTop, uAccent.rgb * 0.9, clamp(yy * 0.5 + 0.5, 0.0, 1.0));
    col = mix(col, sunCol, disc * band * uAccent.a);

    gl_FragColor = vec4(col, 1.0);
}
`;function Z(o,a){const e=String(o||"").trim(),i=/^#([0-9a-fA-F]{6})([0-9a-fA-F]{2})?$/.exec(e);if(i){const n=parseInt(i[1],16),l=i[2]?parseInt(i[2],16)/255:1;return[n>>16&255,n>>8&255,n&255,l]}return a.slice()}function ve(o,a,e){const i=o.createShader(a);if(o.shaderSource(i,e),o.compileShader(i),!o.getShaderParameter(i,o.COMPILE_STATUS)){const n=o.getShaderInfoLog(i);throw o.deleteShader(i),new Error(n||"shader")}return i}function ye(o,a,e){const i=o.createProgram(),n=ve(o,o.VERTEX_SHADER,a),l=ve(o,o.FRAGMENT_SHADER,e);if(o.attachShader(i,n),o.attachShader(i,l),o.bindAttribLocation(i,0,"aP"),o.linkProgram(i),o.deleteShader(n),o.deleteShader(l),!o.getProgramParameter(i,o.LINK_STATUS))throw new Error(o.getProgramInfoLog(i)||"link");return i}function Je(o){const a=pe/o,e=Math.max(2,2*Math.round(be/a)),i=new Float32Array(e*o*18),n=new Float32Array(e*o*12);let l=0,s=0;for(let R=0;R<o;R++){const p=R*a;for(let T=0;T<e;T++){const v=-be+(T+.5)*a,A=v+a;i.set([v,p,0,A,p,0,A,p,a,v,p,0,A,p,a,v,p,a],l),l+=18,n.set([v,p,0,A,p,0,v,p,0,v,p,a],s),s+=12}}return{tris:i,lines:n}}function et(o,a={}){const e=o.getContext("webgl",{antialias:!0,alpha:!1,depth:!0});if(!e)throw new Error("webgl");const i=ye(e,Xe,Ke),n=ye(e,Qe,$e),l={camZ:e.getUniformLocation(i,"uCamZ"),cam:e.getUniformLocation(i,"uCam"),r0:e.getUniformLocation(i,"uR0"),r1:e.getUniformLocation(i,"uR1"),r2:e.getUniformLocation(i,"uR2"),proj:e.getUniformLocation(i,"uProj"),amp:e.getUniformLocation(i,"uAmp"),nudge:e.getUniformLocation(i,"uNudge"),color:e.getUniformLocation(i,"uColor"),peak:e.getUniformLocation(i,"uPeak"),solid:e.getUniformLocation(i,"uSolid")},s={res:e.getUniformLocation(n,"uRes"),up:e.getUniformLocation(n,"uUp"),focal:e.getUniformLocation(n,"uFocal"),sun:e.getUniformLocation(n,"uSun"),bandT:e.getUniformLocation(n,"uBandT"),bg:e.getUniformLocation(n,"uBg"),accent:e.getUniformLocation(n,"uAccent"),r0:e.getUniformLocation(n,"uR0"),r1:e.getUniformLocation(n,"uR1"),r2:e.getUniformLocation(n,"uR2"),stars:e.getUniformLocation(n,"uStars"),line:e.getUniformLocation(n,"uLine")},R=e.createBuffer();e.bindBuffer(e.ARRAY_BUFFER,R),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),e.STATIC_DRAW);const p=e.createBuffer(),T=e.createBuffer();let v=0,A=0,Ce=-1;e.enableVertexAttribArray(0),e.depthFunc(e.LEQUAL),e.blendFunc(e.SRC_ALPHA,e.ONE_MINUS_SRC_ALPHA);let h=me("wire-terrain-02",a.params),X=1,K=1,N=1;const g={nx:0,ny:0,active:!1,presence:0},f={yaw:0,roll:0,lift:0,init:!1};let H=0,w=0,z=0,V=-1,Q=!1,$=!1,xe=0,Re=!1;const Ae=(b,c,d)=>{X=Math.max(1,b||1),K=Math.max(1,c||1);const F=Ue(b,c);N=Math.min(We,Math.max(1,d||F.dpr||1));const L=Math.max(1,Math.round(X*N)),O=Math.max(1,Math.round(K*N));(o.width!==L||o.height!==O)&&(o.width=L,o.height=O)};Ae(a.width,a.height,a.dpr);const J=b=>{var Ee;if(Q||(z=self.requestAnimationFrame(J),$))return;const c=Z(h.background,[11,4,32,1]),d=Z(h.lineColor,[255,43,214,1]),F=Z(h.accentColor,[255,178,63,1]),L=Math.max(10,Math.min(120,Math.round(h.density))),O=Math.max(0,h.speed),ot=Math.max(0,h.relief)/100,Fe=Math.max(0,h.sunSize)/100,rt=Math.max(.1,h.cameraHeight/100)*he,ee=Math.max(0,h.hover)/100,at=Math.max(0,Math.min(100,h.stars))/100,it=h.cursor!==!1;if(L!==Ce){Ce=L;const D=Je(L);e.bindBuffer(e.ARRAY_BUFFER,p),e.bufferData(e.ARRAY_BUFFER,D.tris,e.STATIC_DRAW),v=D.tris.length/3,e.bindBuffer(e.ARRAY_BUFFER,T),e.bufferData(e.ARRAY_BUFFER,D.lines,e.STATIC_DRAW),A=D.lines.length/3}const G=V<0?0:Math.min(.05,Math.max(0,(b-V)/1e3));V=b;const Se=O/50;H=(H+G*Se*Ne)%pe,w+=G*Se;const nt=1-Math.exp(-G*3),st=it&&g.active?1:0;g.presence+=(st-g.presence)*nt,!g.active&&g.presence<.002&&(g.presence=0);const M=g.presence*Math.min(1,ee),lt=(Math.sin(w*.21)*3+Math.sin(w*.13+2)*1.5)*W,ut=Math.sin(w*.17+1)*1.8*W,ct=Math.sin(w*.11)*.12,te=lt*(1-M)+g.nx*qe*ee*M,Te=ct*(1-M)+-g.ny*je*ee*M,we=ut*(1-M)-te*.55*M;f.init||(f.yaw=te,f.roll=we,f.lift=Te,f.init=!0);const oe=1-Math.exp(-G*2.5);f.yaw+=(te-f.yaw)*oe,f.roll+=(we-f.roll)*oe,f.lift+=(Te-f.lift)*oe;const Pe=Math.max(.35,rt*(1+f.lift)),Le=Ye+(Pe/he-1)*2.2*W,re=Math.cos(f.yaw),ae=Math.sin(f.yaw),ie=Math.cos(Le),ne=Math.sin(Le),k=Math.cos(f.roll),I=Math.sin(f.roll),E=[re,0,-ae],_=[ne*ae,ie,ne*re],ft=[ie*ae,-ne,ie*re],y=[k*E[0]-I*_[0],k*E[1]-I*_[1],k*E[2]-I*_[2]],C=[I*E[0]+k*_[0],I*E[1]+k*_[1],I*E[2]+k*_[2]],x=ft,dt=X/Math.max(1,K),Y=1/Math.tan(Ve/2),se=Y/dt,q=.05,j=200,mt=(j+q)/(j-q),pt=-2*j*q/(j-q),S=[0,Oe,1],le=[y[0]*S[0]+y[1]*S[1]+y[2]*S[2],C[0]*S[0]+C[1]*S[1]+C[2]*S[2],x[0]*S[0]+x[1]*S[1]+x[2]*S[2]],Me=Math.max(.001,le[2]),U=o.width,B=o.height,bt=(le[0]/Me*se*.5+.5)*U,ht=(le[1]/Me*Y*.5+.5)*B;e.viewport(0,0,U,B),e.clearColor(c[0]/255,c[1]/255,c[2]/255,1),e.depthMask(!0),e.clear(e.COLOR_BUFFER_BIT|e.DEPTH_BUFFER_BIT),e.disable(e.DEPTH_TEST),e.disable(e.BLEND),e.useProgram(n),e.bindBuffer(e.ARRAY_BUFFER,R),e.vertexAttribPointer(0,3,e.FLOAT,!1,0,0),e.uniform2f(s.res,U,B),e.uniform3f(s.up,y[1],C[1],x[1]),e.uniform2f(s.focal,se,Y),e.uniform3f(s.sun,bt,ht,Ge*Fe*B),e.uniform1f(s.bandT,w*.12),e.uniform3f(s.bg,c[0]/255,c[1]/255,c[2]/255),e.uniform4f(s.accent,F[0]/255,F[1]/255,F[2]/255,Fe>0?F[3]:0),e.uniform3f(s.r0,y[0],y[1],y[2]),e.uniform3f(s.r1,C[0],C[1],C[2]),e.uniform3f(s.r2,x[0],x[1],x[2]),e.uniform1f(s.stars,at),e.uniform3f(s.line,d[0]/255,d[1]/255,d[2]/255),e.drawArrays(e.TRIANGLES,0,3),e.useProgram(i),e.uniform1f(l.camZ,H),e.uniform3f(l.cam,0,Pe,0),e.uniform3f(l.r0,y[0],y[1],y[2]),e.uniform3f(l.r1,C[0],C[1],C[2]),e.uniform3f(l.r2,x[0],x[1],x[2]),e.uniform4f(l.proj,se,Y,mt,pt),e.uniform1f(l.amp,He*ot),e.uniform3f(l.peak,F[0]/255,F[1]/255,F[2]/255),e.enable(e.DEPTH_TEST),e.enable(e.BLEND),e.depthMask(!0),e.enable(e.POLYGON_OFFSET_FILL),e.polygonOffset(1,1),e.uniform2f(l.nudge,0,0),e.uniform1f(l.solid,1),e.uniform4f(l.color,c[0]/255,c[1]/255,c[2]/255,1),e.bindBuffer(e.ARRAY_BUFFER,p),e.vertexAttribPointer(0,3,e.FLOAT,!1,0,0),e.drawArrays(e.TRIANGLES,0,v),e.disable(e.POLYGON_OFFSET_FILL),e.depthMask(!1),e.uniform1f(l.solid,0),e.uniform4f(l.color,d[0]/255,d[1]/255,d[2]/255,d[3]),e.bindBuffer(e.ARRAY_BUFFER,T),e.vertexAttribPointer(0,3,e.FLOAT,!1,0,0),e.drawArrays(e.LINES,0,A),N>1.25&&(e.uniform2f(l.nudge,2/U,2/B),e.drawArrays(e.LINES,0,A)),e.blendFunc(e.SRC_ALPHA,e.ONE),e.uniform4f(l.color,d[0]/255,d[1]/255,d[2]/255,d[3]*Ze);const ke=ge*2/U,Ie=ge*2/B;for(const[D,gt]of[[ke,0],[-ke,0],[0,Ie],[0,-Ie]])e.uniform2f(l.nudge,D,gt),e.drawArrays(e.LINES,0,A);e.uniform2f(l.nudge,0,0),e.blendFunc(e.SRC_ALPHA,e.ONE_MINUS_SRC_ALPHA),e.depthMask(!0),Re||(Re=!0,(Ee=a.onReady)==null||Ee.call(a))};return z=self.requestAnimationFrame(J),{resize(b,c,d){Ae(b,c,d)},update(b){Q||(h=me("wire-terrain-02",b))},setPointer({x:b=.5,y:c=.5,active:d=!1}={}){g.nx=Math.max(-1,Math.min(1,b*2-1)),g.ny=Math.max(-1,Math.min(1,c*2-1)),g.active=!!d},setPlayback({paused:b=!1,restart:c=0}={}){$=!!b,c!==xe&&(xe=c,H=0,w=0,V=-1,f.init=!1),self.cancelAnimationFrame(z),$||(z=self.requestAnimationFrame(J))},stop(){Q=!0,self.cancelAnimationFrame(z),e.deleteBuffer(R),e.deleteBuffer(p),e.deleteBuffer(T),e.deleteProgram(i),e.deleteProgram(n)}}}let u=null;function tt(o){var a,e,i;o.type==="resize"?u==null||u.resize(o.width,o.height,o.dpr):o.type==="configure"?(a=u==null?void 0:u.update)==null||a.call(u,o.params):o.type==="playback"?(e=u==null?void 0:u.setPlayback)==null||e.call(u,o):o.type==="pointer"&&((i=u==null?void 0:u.setPointer)==null||i.call(u,o))}self.onmessage=o=>{var e;const a=o.data||{};if(a.type!=="init"){tt(a);return}if(a.canvas)try{u=et(a.canvas,a),a.paused&&((e=u==null?void 0:u.setPlayback)==null||e.call(u,{paused:!0,restart:a.restart||0}))}catch{self.postMessage({type:"failed"})}}})();
