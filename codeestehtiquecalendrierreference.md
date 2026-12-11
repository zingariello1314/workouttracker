<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0">
<title>Calendrier Sport</title>
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Big+Shoulders+Display:wght@600;700;800&family=Instrument+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>
/* Concept : carnet de scores nocturne. Tout est dérivé de UNE teinte d'accent (--H) en oklch :
   surfaces, libellés, échelle d'intensité (clair = plus intense). Les familles de stats gardent
   leur sens (azur, orange, cyan, jaune, violet) mais s'inclinent légèrement vers l'accent (--tilt).
   Aucune teinte verte nulle part. */
:root{
  --H:285; --tilt:0; --cl:0;
  --bg:oklch(.145 .03 var(--H));
  --surface:oklch(.19 .036 var(--H));
  --surface-2:oklch(.228 .05 var(--H));
  --line:oklch(.33 .08 var(--H));
  --line-soft:oklch(.265 .06 var(--H));
  --lbl:oklch(.76 .085 var(--H));
  --nums:oklch(.95 .03 var(--H));
  --accent:oklch(.75 .16 var(--H));
  --accent-ink:oklch(.2 .06 var(--H));
  --gold:oklch(.85 .15 85);
  /* échelle d'intensité FIXE (identique pour tous les accents) : froid -> chaud, seule la luminosité suit le thème (--cl) */
  --k1:oklch(calc(.92 + var(--cl)) .06 215);
  --k2:oklch(calc(.80 + var(--cl)) .13 238);
  --k3:oklch(calc(.62 + var(--cl)*.5) .20 275);
  --k4:oklch(calc(.60 + var(--cl)*.5) .25 328);
  --k5:oklch(calc(.79 + var(--cl)) .17 62);
  --k6:oklch(calc(.64 + var(--cl)*.5) .25 36);
  --k7:oklch(calc(.46 + var(--cl)*.5) .23 20);
  --kt-d:oklch(.2 .04 250);--kt-l:oklch(.99 .01 300);
  --ramp:linear-gradient(90deg,var(--k1),var(--k2),var(--k3),var(--k4),var(--k5),var(--k6),var(--k7));
  --b-o:oklch(.75 .18 calc(48 + var(--tilt)));
  --b-g:oklch(.88 .15 calc(95 + var(--tilt)*.3));
  --b-e:oklch(.72 .19 calc(352 + var(--tilt)));
  --b-m:oklch(.78 .05 var(--H));
  --b-s:oklch(.7 .17 calc(298 + var(--tilt)));
  --b-p:oklch(.79 .13 calc(212 + var(--tilt)));
  --f-display:'Big Shoulders Display','Barlow Condensed','Arial Narrow',sans-serif;
  --f-body:'Instrument Sans',system-ui,-apple-system,'Segoe UI',sans-serif;
  --cols:4; --cg:4px; --cfs:11px;
  color-scheme:dark;
}
*{box-sizing:border-box}
html{background:var(--bg)}
body{margin:0;background:var(--bg);color:var(--nums);font:14px/1.45 var(--f-body);
  padding-block:28px 72px;padding-left:max(16px,env(safe-area-inset-left,0px));padding-right:max(16px,env(safe-area-inset-right,0px));
  background-image:radial-gradient(900px 420px at 10% -6%,color-mix(in oklab,var(--accent) 16%,transparent),transparent 70%),radial-gradient(800px 380px at 100% 6%,color-mix(in oklab,var(--accent) 9%,transparent),transparent 70%);
  background-repeat:no-repeat}
.wrap{max-width:1560px;margin:0 auto;display:flex;flex-direction:column;gap:22px}
button{font:inherit;color:inherit;cursor:pointer}
input,textarea,select{font:inherit}
:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
svg.i{width:1em;height:1em;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;flex:none}
.crown{width:.9em;height:.9em;fill:var(--gold);flex:none;margin-left:5px;vertical-align:-1px;filter:drop-shadow(0 0 5px color-mix(in oklab,var(--gold) 60%,transparent))}

/* familles de couleur (sens stable, teinte légèrement inclinée par --tilt) */
.c-mus{--fh:calc(257 + var(--tilt))}
.c-run{--fh:calc(48 + var(--tilt))}
.c-pas{--fh:calc(212 + var(--tilt))}
.c-en{--fh:calc(88 + var(--tilt)*.4);--fl:.85}
.c-rec{--fh:calc(298 + var(--tilt))}
.c-pk{--fh:calc(352 + var(--tilt))}
.c-mus,.c-run,.c-pas,.c-en,.c-rec,.c-pk{--c:oklch(var(--fl,.73) .165 var(--fh));--cn:oklch(min(.97,calc(var(--fl,.73) + .2)) .06 var(--fh));--cd:oklch(calc(var(--fl,.73) - .03) .085 var(--fh))}

/* ---------- barre du haut ---------- */
.top{display:flex;align-items:center;gap:18px;flex-wrap:wrap}
.seg{display:inline-flex;gap:2px;padding:4px;border-radius:14px;background:var(--surface);border:1px solid var(--line);flex-wrap:wrap}
.seg button{border:0;background:transparent;padding:8px 18px;border-radius:10px;color:var(--lbl);font-weight:600;transition:background .2s,color .2s}
.seg button:hover{color:var(--nums)}
.seg button[aria-pressed="true"],.seg button[aria-selected="true"]{background:var(--accent);color:var(--accent-ink)}
.year{margin-inline:auto;display:flex;align-items:center;gap:20px}
.year b{font:800 60px/0.9 var(--f-display);letter-spacing:.01em;color:var(--nums);min-width:3ch;text-align:center}
.year button{width:40px;height:40px;border-radius:12px;border:1px solid var(--line);background:var(--surface);color:var(--accent);display:grid;place-items:center;font-size:18px}
.year button:hover:not(:disabled){border-color:var(--accent)}
.year button:disabled{opacity:.35;cursor:default}
.hues{display:flex;gap:8px;align-items:center;flex-wrap:wrap;max-width:210px;justify-content:flex-end}
.hues button{width:22px;height:22px;border-radius:50%;border:2px solid transparent;background:var(--h);padding:0;box-shadow:0 0 0 1px color-mix(in oklab,var(--h) 40%,transparent)}
.hues button[aria-pressed="true"]{border-color:var(--nums);box-shadow:0 0 14px var(--h)}
.note{display:none;font-size:13px;color:var(--accent);padding:2px 4px}

/* ---------- panneaux ---------- */
.panel{background:linear-gradient(180deg,var(--surface-2),var(--surface));border:1px solid var(--line);border-radius:22px;padding:24px;min-width:0}
h2{margin:0;font:700 30px/1 var(--f-display);letter-spacing:.01em;display:flex;align-items:center;gap:10px;color:var(--nums)}
h2 .i{color:var(--accent);font-size:22px}
h3{margin:0 0 12px;font:600 13px/1.2 var(--f-body);color:var(--accent)}

/* ---------- résumé ---------- */
.sum{display:grid;grid-template-columns:1.25fr 1fr 1fr;margin-top:20px;align-items:start}
.sum>div,.sum .jump{padding:4px 28px;border-left:1px solid var(--line)}
.sum>div:first-child{border-left:0;padding-left:0}
.sum .k{color:var(--lbl);font-weight:500}
.sum .big{display:block;font:800 clamp(56px,7vw,96px)/.95 var(--f-display);background:linear-gradient(180deg,var(--nums),var(--accent) 92%);-webkit-background-clip:text;background-clip:text;color:transparent;margin:6px 0 4px}
.sum .u{color:var(--accent);font-weight:500}
.sum .jump{display:block;font:inherit;background:none;border-top:0;border-right:0;border-bottom:0;text-align:left;color:inherit}
.sum .jump:hover .big{filter:brightness(1.25)}
.spark{display:flex;align-items:flex-end;gap:5px;height:44px;margin-top:14px;max-width:300px}
.spark i{flex:1;border-radius:3px 3px 1px 1px;background:color-mix(in oklab,var(--accent) 38%,transparent);min-height:2px}
.spark i.top{background:linear-gradient(180deg,var(--gold),var(--b-o))}
.spark-l{display:flex;gap:5px;max-width:300px;margin-top:4px;font-size:10.5px;color:var(--lbl)}
.spark-l span{flex:1;text-align:center}

/* ---------- légendes ---------- */
.legend{display:grid;grid-template-columns:1.1fr 1.1fr 1.3fr}
.legend>div{padding:0 26px;border-left:1px solid var(--line)}
.legend>div:first-child{padding-left:0;border-left:0}
.int{display:flex;gap:16px;align-items:flex-start}
.int .rest{display:flex;flex-direction:column;align-items:center;gap:6px;font-size:12px;color:var(--lbl)}
.int .rest i{width:26px;height:26px;border-radius:8px;border:1px solid var(--line);background:var(--surface)}
.ramp{flex:1;min-width:0}
.ramp .bar{display:flex;gap:3px}.ramp .bar i{flex:1;height:30px;border-radius:7px;display:grid;place-items:center;font:700 12px var(--f-body);font-style:normal;background:var(--kc);color:var(--kt)}
.ramp .tk{display:flex;justify-content:space-between;margin-top:6px;font-size:12px;color:var(--lbl)}
.traits{display:grid;grid-template-columns:1fr 1fr;gap:11px 18px}
.traits span{display:flex;align-items:center;gap:10px;font-size:12.5px;color:var(--lbl)}
.traits i{width:26px;height:4px;border-radius:3px;background:var(--b);box-shadow:0 0 10px var(--b)}
.just{display:flex;flex-wrap:wrap;gap:8px}
.just span{display:inline-flex;align-items:center;gap:7px;padding:6px 12px;border-radius:999px;font-size:12.5px;font-weight:600;color:var(--j);background:color-mix(in oklab,var(--j) 10%,transparent);border:1px solid color-mix(in oklab,var(--j) 55%,transparent)}
.hint{margin:12px 0 0;font-size:12px;color:var(--lbl)}

/* ---------- barre d'outils ---------- */
.tools{display:flex;align-items:center;gap:20px;flex-wrap:wrap;margin:18px 0 6px}
.tools .lab{color:var(--lbl);font-weight:500}
.tools .grow{margin-inline:auto}
.colsel{display:flex;align-items:center;gap:12px}
.switch{display:inline-flex;align-items:center;gap:10px;background:none;border:0;padding:0;color:var(--lbl);font-weight:500}
.switch .tr{width:40px;height:22px;border-radius:999px;background:var(--line);position:relative;transition:background .2s}
.switch .tr::after{content:"";position:absolute;left:3px;top:3px;width:16px;height:16px;border-radius:50%;background:var(--nums);transition:transform .2s}
.switch[aria-checked="true"] .tr{background:var(--accent)}
.switch[aria-checked="true"] .tr::after{transform:translateX(18px);background:var(--accent-ink)}

/* ---------- cases (année + mois) ---------- */
.dow{display:grid;grid-template-columns:repeat(7,1fr);gap:var(--cg);font-size:10.5px;color:var(--lbl);text-align:center;margin-bottom:4px}
.cal{display:grid;grid-template-columns:repeat(7,1fr);gap:var(--cg)}
.cell{position:relative;aspect-ratio:1;border-radius:10px;border:1px solid var(--line-soft);background:color-mix(in oklab,var(--accent) 5%,var(--bg));color:var(--lbl);padding:0;text-align:left;overflow:hidden;font:600 var(--cfs)/1 var(--f-body);transition:transform .15s}
.cell.blank{visibility:hidden}
.cell .n{position:absolute;left:5px;top:4px;font-variant-numeric:tabular-nums}
/* échelle d'intensité : teinte de l'accent, plus clair et plus saturé = plus intense */
.lv1{--kc:var(--k1);--kt:var(--kt-d)}.lv2{--kc:var(--k2);--kt:var(--kt-d)}.lv3{--kc:var(--k3);--kt:var(--kt-l)}.lv4{--kc:var(--k4);--kt:var(--kt-l)}.lv5{--kc:var(--k5);--kt:var(--kt-d)}.lv6{--kc:var(--k6);--kt:var(--kt-l)}.lv7{--kc:var(--k7);--kt:var(--kt-l)}
.cell.on{border-color:transparent;background:linear-gradient(155deg,color-mix(in oklab,var(--kc),white 16%),color-mix(in oklab,var(--kc),black 12%));color:var(--kt);box-shadow:inset 0 1px 0 oklch(1 0 0 / .28)}
.heat{background:linear-gradient(180deg,color-mix(in oklab,var(--kc),white 16%),color-mix(in oklab,var(--kc),black 12%))}
.cell.pur{border-color:var(--b-s)}
.cell.jst{border-color:var(--j);background:repeating-linear-gradient(135deg,color-mix(in oklab,var(--j) 28%,transparent) 0 4px,color-mix(in oklab,var(--j) 9%,transparent) 4px 8px);color:var(--j)}
.cell:hover{outline:2px solid var(--accent);outline-offset:1px;z-index:2}
.cell.sel{outline:2px solid var(--nums);outline-offset:2px;z-index:3}
.cell .ji{position:absolute;right:3px;top:3px;font-size:calc(var(--cfs) - 1px)}
.cell .pf{position:absolute;left:3px;bottom:calc(var(--nb,0)*5px + 4px);font-size:calc(var(--cfs) - 2px);line-height:1;letter-spacing:-1px;white-space:nowrap}
.cell .bars{position:absolute;left:4px;right:4px;bottom:4px;display:flex;flex-direction:column;gap:2px}
.cell .bars i{height:3px;border-radius:2px;background:var(--b);box-shadow:0 0 0 1px oklch(0 0 0 / .45)}
@keyframes ping{0%{box-shadow:0 0 0 0 var(--accent)}100%{box-shadow:0 0 0 16px transparent}}
.cell.ping{outline:2px solid var(--accent);outline-offset:2px;animation:ping .9s ease-out 3}

/* ---------- vue Année : cartes de mois ---------- */
.months{display:grid;grid-template-columns:repeat(var(--cols),minmax(0,1fr));column-gap:18px;row-gap:22px;align-items:start;margin-top:14px}
.month{display:flex;flex-direction:column;background:linear-gradient(180deg,var(--surface-2),var(--surface));border:1px solid var(--line);border-radius:20px;padding:16px 16px 6px;min-width:0}
.mh{display:flex;align-items:baseline;justify-content:space-between;margin-bottom:10px}
.mh b{font:800 34px/1 var(--f-display);letter-spacing:.01em;color:var(--nums)}
.mh span{font-size:12.5px;color:var(--lbl);font-weight:500}
.mh span em{font:700 20px var(--f-display);font-style:normal;color:var(--accent);margin-right:4px}
.sec{padding:16px 0 18px;border-top:1px solid color-mix(in oklab,var(--c) 28%,var(--line-soft));margin-top:16px;min-width:0}
.sec h4{margin:0 0 12px;font:700 19px/1 var(--f-display);letter-spacing:.02em;color:var(--c)}
.kpis{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:10px;margin-bottom:14px}
.kpi b{display:flex;align-items:center;font:700 31px/1 var(--f-display);color:var(--cn);font-variant-numeric:tabular-nums}
.kpi b small{font:600 14px var(--f-display);margin-left:4px;color:var(--cd)}
.kpi span{display:block;margin-top:4px;font-size:11.5px;color:var(--cd)}
.wk{display:flex;align-items:flex-end;gap:6px;height:112px;margin:4px 0 12px}
.w{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:3px;height:100%}
.w .g{font-size:12px;line-height:1;height:12px}
.w .v{font-size:11px;font-weight:600;color:var(--cn);font-variant-numeric:tabular-nums;white-space:nowrap}
.w .v.z{color:var(--cd);opacity:.7;font-weight:500}
.w .b{width:100%;border-radius:6px 6px 2px 2px;background:linear-gradient(180deg,var(--c),color-mix(in oklab,var(--c) 30%,transparent))}
.w .b.z{background:color-mix(in oklab,var(--c) 22%,transparent)}
.w .s{font-size:10.5px;color:var(--cd)}
.rows{display:flex;flex-direction:column}
.rows>div{display:flex;justify-content:space-between;align-items:baseline;gap:10px;padding:7px 0;border-top:1px solid color-mix(in oklab,var(--c) 13%,transparent)}
.rows .l{color:var(--cd);font-size:12.5px}
.rows .r{color:var(--cn);font-weight:600;font-variant-numeric:tabular-nums;text-align:right;display:flex;align-items:center;gap:6px;flex-wrap:wrap;justify-content:flex-end}
.rows .r em,.top3 em{font-style:normal;font-weight:500;color:var(--cd);font-size:12px}
.top3{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end}
.top3 span{display:inline-flex;align-items:center;gap:5px;font-size:12px;font-weight:600;color:var(--cn);padding:2px 9px 2px 3px;border-radius:999px;background:color-mix(in oklab,var(--c) 14%,transparent)}
.top3 span b{width:16px;height:16px;border-radius:50%;background:var(--c);color:var(--accent-ink);font:800 10px/16px var(--f-body);text-align:center}
.two{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.two>div{min-width:0}
.two .hd{font-size:12px;color:var(--cd);margin-bottom:2px}
.two .num{font:700 29px/1.05 var(--f-display);color:var(--cn);display:flex;align-items:baseline;gap:4px;font-variant-numeric:tabular-nums}
.two .num small{font:600 13px var(--f-display);color:var(--cd)}
.two .rows{margin-top:8px}
.mbar{border-top:1px solid var(--line-soft);margin-top:16px;padding-top:14px}
.mbar-h{display:flex;align-items:center;justify-content:space-between}
.mbar-h b{font:700 19px/1 var(--f-display);letter-spacing:.02em;color:var(--accent)}
.btn-r{border:1px solid var(--line);background:transparent;border-radius:10px;padding:5px 11px;font-size:12px;color:var(--accent);margin:0;display:inline-flex;align-items:center;gap:6px;font-weight:600}
.btn-r:hover{border-color:var(--accent)}
.btn-r .i{transition:transform .2s}
.month.collapsed .btn-r .i{transform:rotate(180deg)}
.compact{display:none;grid-template-columns:repeat(3,1fr);gap:16px 8px;margin-top:16px;padding-bottom:8px}
.month.collapsed .compact{display:grid}
.compact div{min-width:0}
.compact b{display:block;font:700 26px/1 var(--f-display);color:var(--cn);font-variant-numeric:tabular-nums;white-space:nowrap}
.compact span{display:block;margin-top:3px;font-size:11.5px;color:var(--cd)}
.month.collapsed .sec{display:none}
.months.stats-off .sec,.months.stats-off .mbar,.months.stats-off .jchip{display:none}
.jchip{padding:12px 0 14px;border-top:1px solid var(--line-soft);display:flex;justify-content:center;gap:8px;margin-top:2px;flex-wrap:wrap}
.jc{display:inline-flex;align-items:center;gap:7px;padding:5px 12px;border-radius:999px;border:1px solid var(--j);color:var(--j);background:color-mix(in oklab,var(--j) 12%,transparent);font-weight:700;font-size:12.5px;font-variant-numeric:tabular-nums}

/* ---------- vue Mois : calendrier + détail du jour ---------- */
.mgrid{display:grid;grid-template-columns:minmax(360px,.78fr) minmax(0,1.22fr);gap:18px;align-items:start}
.mcal{padding:20px}
.mcal .cal,.mcal .dow{--cg:5px;--cfs:12.5px}
.mcal .cell{border-radius:11px}
.mcal .bars i{height:4px}
.jlist{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-top:16px;padding-top:14px;border-top:1px solid var(--line-soft);font-size:12.5px;color:var(--lbl)}
.mstats{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:16px;margin-top:18px}
.mstats .sec{margin:0;padding:18px;border:1px solid color-mix(in oklab,var(--c) 30%,var(--line));border-radius:18px;background:linear-gradient(170deg,color-mix(in oklab,var(--c) 8%,var(--surface)),var(--surface) 70%)}

/* détail du jour */
.dp{padding:0;overflow:hidden}
.dp-top{display:flex;align-items:center;gap:10px;padding:16px 20px 12px}
.dp-top h3{margin:0;flex:1;font:800 32px/1 var(--f-display);color:var(--nums);letter-spacing:.01em}
.dp-top h3::first-letter{text-transform:uppercase}
.ib{width:34px;height:34px;border-radius:10px;border:1px solid var(--line);background:var(--surface);color:var(--accent);display:grid;place-items:center;padding:0;font-size:16px;flex:none}
.ib:hover{border-color:var(--accent)}
.dp-tabs{padding:0 20px 4px}
.dp-tabs .seg{width:100%;display:grid;grid-auto-flow:column;grid-auto-columns:1fr}
.dp-tabs .seg button{padding:7px 8px;font-size:13px}
.dp-body{padding:14px 20px 22px;display:flex;flex-direction:column;gap:18px}
.blk>h4{margin:0 0 10px;font:700 18px/1 var(--f-display);letter-spacing:.02em;color:var(--c,var(--accent));display:flex;align-items:center;gap:8px}
.blk>h4 em{font:500 12px var(--f-body);font-style:normal;color:var(--cd,var(--lbl));margin-left:auto}
.hero{display:grid;grid-template-columns:132px 1fr;gap:20px;align-items:center}
.ring{position:relative;width:132px;height:132px}
.ring svg{width:100%;height:100%;transform:rotate(-90deg)}
.ring .tr{stroke:var(--line);fill:none;stroke-width:9}
.ring .pg{stroke:var(--accent);fill:none;stroke-width:9;stroke-linecap:round;filter:drop-shadow(0 0 6px color-mix(in oklab,var(--accent) 60%,transparent))}
.ring div{position:absolute;inset:0;display:grid;place-content:center;text-align:center}
.ring b{font:800 44px/1 var(--f-display);color:var(--nums)}
.ring span{font-size:12px;color:var(--lbl)}
.hero-t{font-weight:600;color:var(--accent);margin-bottom:10px}
.stat4{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}
.stat4>div{padding:10px 12px;border-radius:12px;background:color-mix(in oklab,var(--c) 10%,var(--surface));border:1px solid color-mix(in oklab,var(--c) 25%,var(--line-soft));min-width:0}
.stat4 b{display:block;font:700 24px/1 var(--f-display);color:var(--cn);white-space:nowrap}
.stat4 span{font-size:11.5px;color:var(--cd)}
.recap{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.rc{display:flex;align-items:center;gap:11px;padding:10px 12px;border-radius:13px;background:color-mix(in oklab,var(--c) 8%,var(--surface));border:1px solid color-mix(in oklab,var(--c) 22%,var(--line-soft));text-align:left;min-width:0;width:100%}
.rc:hover{border-color:var(--c)}
.rc.wide{grid-column:1/-1}
.rc .ic{width:34px;height:34px;border-radius:50%;display:grid;place-items:center;background:color-mix(in oklab,var(--c) 28%,transparent);font-size:16px;flex:none}
.rc .tx{min-width:0;flex:1}
.rc b{display:block;font-weight:600;color:var(--cn);font-size:13.5px}
.rc span{display:block;font-size:12.5px;color:var(--cd)}
.rc .i{color:var(--cd);font-size:15px;flex:none}
.rc .pbar{height:5px;border-radius:3px;background:color-mix(in oklab,var(--c) 20%,transparent);margin-top:6px;overflow:hidden}
.rc .pbar i{display:block;height:100%;background:var(--c);border-radius:3px}
.acts{display:grid;grid-template-columns:1.4fr 1fr;gap:12px}
.card2{border-radius:16px;padding:16px;border:1px solid var(--line);background:var(--surface)}
.card2 p{margin:4px 0 0;color:var(--lbl);font-size:12.5px}
.card2 h5{margin:0;font:700 17px/1.1 var(--f-display);color:var(--accent);display:flex;align-items:center;gap:8px}
.btns{display:flex;flex-direction:column;gap:8px}
.bt{border-radius:11px;padding:10px 14px;font-weight:700;font-size:13px;border:1px solid var(--line);background:var(--surface-2);color:var(--lbl)}
.bt.pri{background:var(--accent);color:var(--accent-ink);border-color:transparent}
.bt:hover{filter:brightness(1.12)}
.steps{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.steps .v{font-weight:700;color:var(--cn)}
.steps .gd{display:inline-flex;align-items:center;gap:6px;font-size:12px;color:var(--cd)}
.steps .gd i{width:8px;height:8px;border-radius:50%;background:var(--c);box-shadow:0 0 8px var(--c)}
.lk{background:none;border:0;padding:0;color:var(--c);text-decoration:underline;font-size:12.5px}
.picker{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}
.picker button{display:inline-flex;align-items:center;gap:7px;padding:7px 13px;border-radius:999px;font-weight:600;font-size:13px;color:var(--j);background:color-mix(in oklab,var(--j) 10%,transparent);border:1px solid color-mix(in oklab,var(--j) 55%,transparent)}
.picker button[aria-pressed="true"]{background:var(--j);color:oklch(.18 .03 var(--H))}
.empty{padding:26px 16px;text-align:center;color:var(--lbl);border:1px dashed var(--line);border-radius:16px}
.empty b{display:block;font:700 22px var(--f-display);color:var(--nums);margin-bottom:4px}
/* exercices */
.ex{display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:4px 12px;align-items:center;padding:10px 12px;border-radius:13px;background:var(--surface);border:1px solid var(--line-soft)}
.ex+.ex{margin-top:6px}
.ex .nm{display:flex;align-items:center;gap:8px;min-width:0;flex-wrap:wrap}
.ex .nm b{font-weight:600;color:var(--cn)}
.ex .sub{grid-column:1;display:flex;align-items:center;gap:10px;font-size:12px;color:var(--cd);flex-wrap:wrap}
.ex .val{font-weight:700;color:var(--cn);white-space:nowrap;text-align:right;grid-row:1/3;grid-column:2;font-variant-numeric:tabular-nums}
.ex .del{grid-row:1/3;grid-column:3}
.pips{display:inline-flex;gap:2px;align-items:center}
.pips i{width:6px;height:11px;border-radius:2px;background:color-mix(in oklab,var(--gold) 20%,transparent)}
.pips i.on{background:var(--gold)}
.chip{display:inline-flex;align-items:center;gap:6px;padding:2px 9px;border-radius:999px;font-size:12px;font-weight:600;color:var(--cn);background:color-mix(in oklab,var(--c) 16%,transparent);border:1px solid color-mix(in oklab,var(--c) 30%,transparent)}
.sm-b{border:1px solid var(--line);background:var(--surface-2);color:var(--lbl);border-radius:9px;padding:4px 9px;font-size:12px;display:inline-flex;align-items:center;gap:5px}
.sm-b.dg{color:oklch(.78 .15 18);border-color:color-mix(in oklab,oklch(.78 .15 18) 40%,transparent)}
.sm-b:hover{filter:brightness(1.2)}
.endu-c{display:flex;align-items:center;gap:16px;flex-wrap:wrap;padding:12px 14px;border-radius:13px;background:var(--surface);border:1px solid var(--line-soft)}
.endu-c b{color:var(--cn)}.endu-c .m{color:var(--cd);font-size:12.5px}.endu-c .m strong{color:var(--cn)}
.s4g{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}
.s4g>div{padding:10px 12px;border-radius:12px;background:color-mix(in oklab,var(--c) 10%,var(--surface));border:1px solid color-mix(in oklab,var(--c) 24%,var(--line-soft))}
.s4g b{display:block;font:700 22px/1 var(--f-display);color:var(--cn)}.s4g span{font-size:12px;color:var(--cd)}
/* défis */
.form{display:grid;gap:12px}
.fg{display:grid;gap:12px}
.f3{grid-template-columns:repeat(3,1fr)}.f2{grid-template-columns:1fr 1fr}
.fld label,.fl{display:block;font-size:12px;color:var(--cd);margin-bottom:4px}
.fld input,.fld textarea{width:100%;padding:9px 12px;border-radius:11px;border:1px solid var(--line);background:var(--bg);color:var(--cn);outline:none}
.fld input:focus,.fld textarea:focus{border-color:var(--c)}
.fld textarea{min-height:70px;resize:vertical}
.tiny{font-size:11.5px;color:var(--cd);margin:0}
.rate{display:grid;grid-template-columns:1fr 1fr;gap:10px 18px;padding:14px;border-radius:14px;background:var(--surface);border:1px solid var(--line-soft)}
.rate>div{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:13px;color:var(--cn)}
.stars{display:inline-flex}
.stars button{background:none;border:0;padding:1px;font-size:19px;color:color-mix(in oklab,var(--gold) 30%,transparent);line-height:1}
.stars button.on{color:var(--gold)}
.chk{display:flex;gap:9px;align-items:flex-start;font-size:12.5px;color:var(--cd)}
.chk input{margin-top:2px;accent-color:var(--accent)}
.fold{display:flex;align-items:center;justify-content:space-between;width:100%;padding:10px 13px;border-radius:12px;border:1px solid var(--line);background:var(--surface);color:var(--lbl);font-size:13px}
.fold .i{transition:transform .2s}.fold[aria-expanded="true"] .i{transform:rotate(180deg)}
.fold-b{padding:12px;border-radius:12px;background:var(--surface);border:1px solid var(--line-soft);display:flex;gap:8px;align-items:center;flex-wrap:wrap;font-size:13px;color:var(--cd)}
.seg.mini button{padding:5px 12px}
/* notes */
.nsec{border-radius:16px;padding:16px;border:1px solid color-mix(in oklab,var(--c) 30%,var(--line));background:linear-gradient(170deg,color-mix(in oklab,var(--c) 9%,var(--surface)),var(--surface) 70%)}
.nsec>.hd{display:flex;align-items:baseline;justify-content:space-between;gap:12px}
.nsec>.hd h4{margin:0;font:700 19px var(--f-display);color:var(--c)}
.nsec>.hd b{font:800 38px/1 var(--f-display);color:var(--cn)}
.meter{height:7px;border-radius:4px;background:color-mix(in oklab,var(--c) 18%,transparent);overflow:hidden;margin:8px 0}
.meter i{display:block;height:100%;border-radius:4px;background:linear-gradient(90deg,color-mix(in oklab,var(--c) 55%,transparent),var(--c))}
.nsec .desc{font-size:12.5px;color:var(--cd);margin:0 0 12px}
.subs{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.sub{padding:10px 12px;border-radius:12px;background:var(--surface);border:1px solid var(--line-soft)}
.sub .t{display:flex;justify-content:space-between;gap:8px;font-weight:600;color:var(--cn);font-size:13px}
.sub .t span{font-variant-numeric:tabular-nums}
.sub .meter{height:5px;margin:6px 0}
.sub p{margin:0;font-size:12px;color:var(--cd)}
.sub.nc{border-style:dashed;opacity:.65}
.sub.nc .t span{font-size:10.5px;font-weight:600;color:var(--lbl);letter-spacing:.03em}
/* xp */
.xp-h{display:flex;justify-content:space-between;gap:16px;align-items:flex-end;flex-wrap:wrap}
.xp-h small{color:var(--accent);font-weight:600;font-size:12px}
.xp-h h4{margin:2px 0 4px;font:700 26px/1 var(--f-display);color:var(--nums)}
.xp-h p{margin:0;font-size:12.5px;color:var(--lbl);max-width:46ch}
.xp-h .tot{text-align:right}.xp-h .tot b{display:block;font:800 52px/1 var(--f-display);color:var(--accent)}.xp-h .tot span{font-size:12px;color:var(--lbl)}
.xp6{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
.xt{padding:14px;border-radius:14px;border:1px solid color-mix(in oklab,var(--c) 32%,var(--line));background:linear-gradient(160deg,color-mix(in oklab,var(--c) 12%,var(--surface)),var(--surface) 75%);min-width:0}
.xt small{display:block;color:var(--c);font-weight:600;font-size:12px}
.xt b{display:block;font:700 28px/1.1 var(--f-display);color:var(--cn);margin:4px 0}
.xt p{margin:0;font-size:12px;color:var(--cd)}
.axes{display:grid;grid-template-columns:1fr 1fr;gap:10px 22px}
.axes>div>div{display:flex;justify-content:space-between;font-size:12.5px;color:var(--cn)}
.axes .meter{height:5px;margin:5px 0 0}
.pal{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}
.pal b{font:800 34px/1 var(--f-display);color:var(--cn)}.pal span{color:var(--cd)}
.board3{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-top:10px}

/* ---------- compteur ---------- */
.bento{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:14px;margin-top:20px}
.tile{border-radius:18px;padding:20px;border:1px solid color-mix(in oklab,var(--c) 35%,var(--line));background:linear-gradient(160deg,color-mix(in oklab,var(--c) 11%,var(--surface)),var(--surface) 70%);min-width:0}
.tile h3{color:var(--c);display:flex;align-items:center;gap:8px;margin-bottom:10px}
.tile .t-n{font:800 54px/1 var(--f-display);color:var(--cn);font-variant-numeric:tabular-nums}
.tile .t-n small{font:600 20px var(--f-display);color:var(--cd);margin-left:6px}
.tile .t-s{color:var(--cd);font-size:12.5px;margin-top:6px}
.tile.link{cursor:pointer;text-align:left;font:inherit;color:inherit;width:100%}
.tile.link:hover{border-color:var(--c)}
.s12{grid-column:span 12}.s8{grid-column:span 8}.s7{grid-column:span 7}.s5{grid-column:span 5}.s4{grid-column:span 4}.s3{grid-column:span 3}
.best{display:grid;grid-template-columns:minmax(0,5fr) minmax(0,7fr);gap:30px;align-items:start;--c:var(--gold);--cn:oklch(.95 .07 90);--cd:oklch(.78 .1 85)}

.datebtn{display:block;border:0;background:none;padding:0;text-align:left;color:inherit}
.datebtn:hover .date{text-decoration:underline;text-decoration-thickness:3px;text-underline-offset:6px;text-decoration-color:var(--c)}
.metrics{display:grid;grid-template-columns:1fr 1fr;gap:14px 20px}
.metrics b{display:block;font:700 28px/1 var(--f-display);color:var(--cn);font-variant-numeric:tabular-nums}
.metrics span{font-size:12px;color:var(--cd)}
.metrics em{font-style:normal;font-size:12px;font-weight:600;margin-left:6px}
.pos{color:oklch(.82 .14 75)}.neg{color:oklch(.74 .18 12)}
.podium{display:flex;gap:18px;flex-wrap:wrap;margin-top:16px;font-size:13px;color:var(--cd)}
.podium b{color:var(--cn);font-weight:600}
.bgrp{margin-bottom:12px}
.bgrp>p{margin:0 0 6px;font-size:12px;color:var(--cd)}
.chips{display:flex;flex-wrap:wrap;gap:6px}
.chips span{display:inline-flex;align-items:center;gap:6px;padding:4px 10px 4px 7px;border-radius:999px;font-size:12px;color:var(--cn);background:color-mix(in oklab,var(--c) 10%,transparent);border:1px solid color-mix(in oklab,var(--c) 30%,transparent)}
.chips span i{font-style:normal;font-size:13px}
.sm h3 .i{font-size:16px}
.sm .t-n{font-size:46px}
.endu{display:grid;grid-template-columns:1fr;grid-auto-rows:1fr;gap:12px}
.endu .tile{padding:16px 20px;display:flex;flex-direction:column;justify-content:center}
.endu .tile h3{margin-bottom:4px}
.w7{display:flex;align-items:flex-end;gap:10px;height:150px;margin:8px 0 14px;padding-top:10px;border-bottom:1px solid var(--line)}
.w7>div{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:5px;height:100%}
.w7 .b{width:100%;max-width:44px;border-radius:8px 8px 2px 2px}
.w7 .b.z{height:3px!important;background:var(--line)}
.w7 .v{font-weight:700;font-size:13px;color:var(--cn)}
.w7-l{display:flex;gap:10px;margin-bottom:12px}
.w7-l span{flex:1;text-align:center;font-size:12px;color:var(--cd)}
.axis{display:flex;align-items:center;gap:10px;font-size:12px;color:var(--cd)}
.axis i{flex:1;height:5px;border-radius:3px;background:var(--ramp)}
.three{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;border-top:1px solid var(--line);padding-top:14px}
.three div{text-align:center}
.three b{display:block;font:700 30px/1 var(--f-display);color:var(--cn)}
.three span{font-size:12px;color:var(--cd)}
.explain{display:grid;grid-template-columns:1.3fr 1fr;gap:34px;margin-top:16px}
.explain p{margin:0 0 14px;color:var(--lbl)}
.explain ul{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:12px}
.explain li{padding-left:22px;position:relative;color:var(--lbl);line-height:1.5}
.explain li::before{content:"";position:absolute;left:2px;top:.5em;width:11px;height:11px;border-radius:3px;background:var(--kc)}
.vol{border-radius:16px;border:1px solid var(--line);padding:18px;background:var(--surface);align-self:start}
.vol .rows{margin:6px 0 12px}
.vol small{display:block;color:var(--cd);font-size:12px;line-height:1.5}

.minis{display:flex;flex-direction:column;gap:14px;justify-content:space-between}
.mg-l{font:700 17px/1 var(--f-display);letter-spacing:.02em;color:var(--lbl);margin:0 0 8px 2px}
.mg-g{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}
.ms{display:flex;align-items:center;gap:11px;padding:11px 12px;border-radius:14px;border:1px solid color-mix(in oklab,var(--c) 26%,var(--line));background:linear-gradient(160deg,color-mix(in oklab,var(--c) 11%,var(--surface)),var(--surface) 78%);min-width:0}
.ms .ic2{width:34px;height:34px;border-radius:10px;display:grid;place-items:center;background:color-mix(in oklab,var(--c) 24%,transparent);color:var(--c);font-size:17px;flex:none;font-style:normal}
.ms>div{min-width:0}
.ms b{display:block;font:700 25px/1 var(--f-display);color:var(--cn);font-variant-numeric:tabular-nums;white-space:nowrap}
.ms b small{font:600 14px var(--f-display);color:var(--cd);margin-left:3px}
.ms span{display:block;margin-top:3px;font-size:11.5px;line-height:1.25;color:var(--cd)}
.gt{font:700 21px/1 var(--f-display);letter-spacing:.02em;color:var(--lbl);margin:12px 0 -2px}
.tile h3>.i{box-sizing:content-box;padding:6px;border-radius:9px;background:color-mix(in oklab,var(--c) 22%,transparent);font-size:15px}
.int-top{margin-top:18px;padding:16px 18px;border-radius:16px;border:1px solid var(--line);background:var(--surface)}
.int-top .int{max-width:760px}
:root[data-view="year"] .legend{grid-template-columns:1fr 1.3fr}
:root[data-view="year"] .lg-int{display:none}
:root[data-view="year"] .legend>div:nth-child(2){padding-left:0;border-left:0}
.curg{display:grid;grid-template-columns:minmax(0,5fr) minmax(0,7fr);gap:22px;margin-top:18px;align-items:center}
.curh .nm{font:800 clamp(40px,4.4vw,60px)/.95 var(--f-display);color:var(--nums)}
.curh .pg{height:8px;border-radius:5px;background:var(--line);margin:12px 0 6px;overflow:hidden}
.curh .pg i{display:block;height:100%;border-radius:5px;background:linear-gradient(90deg,color-mix(in oklab,var(--accent) 50%,transparent),var(--accent))}
.curh p{margin:0;font-size:12.5px;color:var(--lbl)}
.strip{display:grid;grid-template-columns:repeat(16,1fr);gap:4px;margin-top:14px}
.strip i{aspect-ratio:1;border-radius:6px;border:1px solid var(--line-soft);background:color-mix(in oklab,var(--accent) 5%,var(--bg));display:grid;place-items:center;font:600 10px var(--f-body);font-style:normal;color:var(--lbl)}
.strip i.on{border-color:transparent;background:linear-gradient(155deg,color-mix(in oklab,var(--kc),white 16%),color-mix(in oklab,var(--kc),black 12%));color:var(--kt)}
.strip i.jst{border-color:var(--j);background:repeating-linear-gradient(135deg,color-mix(in oklab,var(--j) 28%,transparent) 0 3px,color-mix(in oklab,var(--j) 9%,transparent) 3px 6px)}
.strip i.td{outline:2px solid var(--nums);outline-offset:1px}
.strip i.fu{opacity:.35}
.curk{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}
.int-top.lg3{display:grid;grid-template-columns:1.25fr 1fr 1.15fr;padding:20px 4px}
.lg3>div{padding:0 22px;border-left:1px solid var(--line);min-width:0}
.lg3>div:first-child{border-left:0}
.int-top .int{max-width:none}
.int{gap:12px}
.int .rest i.rj{border-color:var(--rj);background:repeating-linear-gradient(135deg,color-mix(in oklab,var(--rj) 30%,transparent) 0 4px,color-mix(in oklab,var(--rj) 9%,transparent) 4px 8px)}
:root{--rj:oklch(.73 .15 245)}
:root[data-view="year"] .legend{display:none}
.cpt-h{display:flex;align-items:center;justify-content:space-between;gap:12px}
#cpt .btn-r{padding:8px 14px;font-size:13px}
#cpt:not(.collapsed) .btn-r .i{transform:rotate(180deg)}
#cpt:not(.collapsed) .sumc{display:none}
#cpt.collapsed .full{display:none}
.sumc{display:grid;grid-template-columns:minmax(0,5fr) minmax(0,7fr);gap:18px;margin-top:20px;align-items:stretch}
.bestm{--c:var(--gold);--cn:oklch(.95 .07 90);--cd:oklch(.78 .1 85)}
.bestm .date,.best .date{font:800 clamp(40px,4.4vw,60px)/.95 var(--f-display);color:var(--cn);margin:2px 0 14px}
.bar-a{display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap}
.bar-a .ba{display:flex;gap:8px;flex-wrap:wrap}
.grp+.grp{margin-top:12px}
.gl{font-size:12px;font-weight:600;color:var(--lbl);margin:0 0 6px 2px}
.recap.r3{grid-template-columns:repeat(3,1fr)}
.rc .side{display:flex;flex-direction:column;align-items:flex-end;gap:4px;flex:none;margin:0}
.rc .gd{display:inline-flex;align-items:center;gap:6px;font-size:12px;color:var(--cd);margin:0}
.rc .gd i{width:8px;height:8px;border-radius:50%;background:var(--c);box-shadow:0 0 8px var(--c)}
div.rc{cursor:default}div.rc:hover{border-color:color-mix(in oklab,var(--c) 22%,var(--line-soft))}
.toast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);padding:10px 18px;border-radius:999px;background:var(--accent);color:var(--accent-ink);font-weight:700;box-shadow:0 8px 30px oklch(0 0 0 / .4);z-index:50}

/* ---------- responsive ---------- */
@media (max-width:1180px){
  .mgrid{grid-template-columns:1fr}
  .legend{grid-template-columns:1fr}.legend>div{padding:18px 0;border-left:0;border-top:1px solid var(--line)}.legend>div:first-child{border-top:0;padding-top:0}
  .int-top.lg3{grid-template-columns:1fr;gap:16px;padding:16px 18px}.lg3>div{padding:16px 0 0;border-left:0;border-top:1px solid var(--line)}.lg3>div:first-child{border-top:0;padding-top:0}
  .best,.sumc,.curg{grid-template-columns:1fr}.explain{grid-template-columns:1fr}
  .s7,.s5,.s8,.s4{grid-column:span 12}.s3{grid-column:span 6}
}
@media (max-width:820px){
  .months{--cols:1!important}.colsel{display:none}
  .sum{grid-template-columns:1fr}.sum>div,.sum .jump{border-left:0;border-top:1px solid var(--line);padding:18px 0}.sum>div:first-child{border-top:0}
  .year{margin-inline:0;width:100%;justify-content:space-between}.year b{font-size:44px}
  .panel{padding:18px}.mcal{padding:14px}
  .hero{grid-template-columns:1fr;justify-items:center;text-align:center}
  .mg-g,.curk{grid-template-columns:1fr 1fr}.curg{grid-template-columns:1fr}.recap.r3{grid-template-columns:1fr}.stat4,.s4g{grid-template-columns:1fr 1fr}.recap,.acts,.subs,.xp6,.board3,.axes,.f3,.f2,.rate{grid-template-columns:1fr}
  .dp-tabs .seg{grid-auto-flow:row;grid-template-columns:repeat(3,1fr)}
  .dp-top h3{font-size:24px}
}
@media (prefers-reduced-motion:reduce){.cell.ping{animation:none}*{transition:none!important}}
</style>

<svg width="0" height="0" style="position:absolute" aria-hidden="true">
  <symbol id="crown" viewBox="0 0 24 24"><path d="M3 8l4.6 4L12 5l4.4 7L21 8l-1.8 11H4.8L3 8z"/></symbol>
  <symbol id="i-trend" viewBox="0 0 24 24"><path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/></symbol>
  <symbol id="i-chev-l" viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></symbol>
  <symbol id="i-chev-r" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></symbol>
  <symbol id="i-chev-u" viewBox="0 0 24 24"><path d="M5 15l7-7 7 7"/></symbol>
  <symbol id="i-chev-d" viewBox="0 0 24 24"><path d="M5 9l7 7 7-7"/></symbol>
  <symbol id="i-x" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></symbol>
  <symbol id="i-pulse" viewBox="0 0 24 24"><path d="M3 12h4l2.5-6 4 12 2.5-6H21"/></symbol>
  <symbol id="i-cal" viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/></symbol>
  <symbol id="i-target" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.4"/></symbol>
  <symbol id="i-flame" viewBox="0 0 24 24"><path d="M12 3c.8 3.2 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3.2 2-4.2.1 1.8 1 2.8 2 2.8-.9-3-.2-6 1-8.6z"/></symbol>
  <symbol id="i-clock" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></symbol>
  <symbol id="i-repeat" viewBox="0 0 24 24"><path d="M17 3l3 3-3 3M4 11V9a3 3 0 0 1 3-3h13M7 21l-3-3 3-3M20 13v2a3 3 0 0 1-3 3H4"/></symbol>
  <symbol id="i-bolt" viewBox="0 0 24 24"><path d="M13 3L5 14h6l-1 7 8-11h-6l1-7z"/></symbol>
  <symbol id="i-foot" viewBox="0 0 24 24"><path d="M8 4c2 0 3 2 3 4.5S10 13 8 13s-3-2-3-4.5S6 4 8 4zM16 9c2 0 3 2 3 4.5S18 18 16 18s-3-2-3-4.5S14 9 16 9z"/></symbol>
  <symbol id="i-info" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/></symbol>
  <symbol id="i-edit" viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16v4zM13 7l4 4"/></symbol>
  <symbol id="i-trash" viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></symbol>
  <symbol id="i-save" viewBox="0 0 24 24"><path d="M5 4h11l3 3v13H5V4zM8 4v5h7V4M8 20v-6h8v6"/></symbol>
  <symbol id="i-spark" viewBox="0 0 24 24"><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3zM18 15l.8 2.2L21 18l-2.2.8L18 21l-.8-2.2L15 18l2.2-.8L18 15z"/></symbol>
</svg>

<div class="wrap">

  <!-- ===== En-tête ===== -->
  <header class="top">
    <div class="seg" role="tablist" aria-label="Vue du calendrier">
      <button role="tab" aria-selected="true" data-tab="Mois">Mois</button>
      <button role="tab" aria-selected="false" data-tab="Année">Année</button>
      <button role="tab" aria-selected="false" data-tab="Streaks">Streaks</button>
    </div>
    <div class="year">
      <button id="navPrev" aria-label="Précédent"><svg class="i"><use href="#i-chev-l"/></svg></button>
      <b id="navTitle">Novembre 2026</b>
      <button id="navNext" aria-label="Suivant"><svg class="i"><use href="#i-chev-r"/></svg></button>
    </div>
    <div class="hues" id="hues" role="group" aria-label="Couleur d'accent"></div>
  </header>
  <div class="note" id="note"></div>

  <div id="cptWrap" hidden>
    <section class="panel collapsed" id="cpt" aria-labelledby="t-cpt">
      <div class="cpt-h"><h2 id="t-cpt"><svg class="i"><use href="#i-pulse"/></svg>Compteur de séances</h2>
        <button class="btn-r" id="cptBtn" type="button" aria-expanded="false" aria-controls="cptFull"><span>Tout voir</span><svg class="i"><use href="#i-chev-d"/></svg></button></div>
      <div class="sumc">
        <div class="tile bestm">
          <h3><svg class="crown" style="margin:0"><use href="#crown"/></svg>Meilleur jour</h3>
          <button class="datebtn" data-jump="7-9" aria-label="Ouvrir le 9 août dans le calendrier"><div class="date">9 août 2026</div></button>
          <div class="metrics">
            <div><b>548<em class="pos">+385 %</em></b><span>Reps</span></div>
            <div><b>2 976 kg<em class="pos">+833 %</em></b><span>Volume</span></div>
            <div><b>0 km<em class="neg">−100 %</em></b><span>Course</span></div>
            <div><b>608<em class="pos">+49 %</em></b><span>Kcal</span></div>
          </div>
          <div class="podium"><span>🥈 <b>27 août 2026</b></span><span>🥉 <b>17 juin 2026</b></span></div>
          <p class="hint" style="color:var(--cd)">Touchez pour ouvrir ce jour sur le calendrier (performances en bas à gauche ; au-dessus des barres ; repos en haut à droite).</p>
        </div>
        <div class="minis"><div class="mg"><div class="mg-l">Séances</div><div class="mg-g"><div class="ms c-rec"><i class="ic2"><svg class="i"><use href="#i-cal"/></svg></i><div><b>102</b><span>Total séances</span></div></div><div class="ms c-mus"><i class="ic2"><svg class="i"><use href="#i-target"/></svg></i><div><b>709</b><span>Total exercices</span></div></div><div class="ms c-pk"><i class="ic2"><svg class="i"><use href="#i-pulse"/></svg></i><div><b>7</b><span>Exercices par séance</span></div></div><div class="ms c-en"><i class="ic2"><svg class="i"><use href="#i-flame"/></svg></i><div><b>2</b><span>Séances cette semaine</span></div></div></div></div><div class="mg"><div class="mg-l">Records et charge</div><div class="mg-g"><div class="ms c-run"><i class="ic2"><svg class="i"><use href="#i-flame"/></svg></i><div><b>6<small>j</small></b><span>Meilleure série · 5→10 juin</span></div></div><div class="ms c-pas"><i class="ic2"><svg class="i"><use href="#i-foot"/></svg></i><div><b>26 461</b><span>Pas, record · 21 juin</span></div></div><div class="ms c-mus"><i class="ic2"><svg class="i"><use href="#i-repeat"/></svg></i><div><b>30 253</b><span>Reps programme · 86 886 kg×reps</span></div></div><div class="ms c-rec"><i class="ic2"><svg class="i"><use href="#i-bolt"/></svg></i><div><b>17</b><span>Exercices sur 7 jours · 2 jours actifs</span></div></div></div></div><div class="mg"><div class="mg-l">Endurance</div><div class="mg-g"><div class="ms c-run"><i class="ic2"><svg class="i"><use href="#i-clock"/></svg></i><div><b>750,37</b><span>Minutes sport</span></div></div><div class="ms c-run"><i class="ic2"><svg class="i"><use href="#i-clock"/></svg></i><div><b>10 h 41</b><span>Temps total course</span></div></div><div class="ms c-mus"><i class="ic2"><svg class="i"><use href="#i-bolt"/></svg></i><div><b>20</b><span>Défi Pompes · 6480 reps</span></div></div><div class="ms c-run"><i class="ic2"><svg class="i"><use href="#i-bolt"/></svg></i><div><b>23</b><span>Défi Course · 83 km</span></div></div></div></div></div>
      </div>
      <div class="bento full" id="cptFull">
        <div class="tile s12 best">
          <div>
            <h3><svg class="crown" style="margin:0"><use href="#crown"/></svg>Meilleur jour</h3>
            <button class="datebtn" data-jump="7-9" aria-label="Ouvrir le 9 août dans le calendrier"><div class="date">9 août 2026</div></button>
            <div class="metrics">
              <div><b>548<em class="pos">+385 %</em></b><span>Reps</span></div>
              <div><b>2 976 kg<em class="pos">+833 %</em></b><span>Volume</span></div>
              <div><b>0 km<em class="neg">−100 %</em></b><span>Course</span></div>
              <div><b>608<em class="pos">+49 %</em></b><span>Kcal</span></div>
            </div>
            <div class="podium"><span>🥈 <b>27 août 2026</b></span><span>🥉 <b>17 juin 2026</b></span></div>
            <p class="hint" style="color:var(--cd)">Touchez pour ouvrir ce jour sur le calendrier (performances en bas à gauche ; au-dessus des barres ; repos en haut à droite).</p>
          </div>
          <div id="badges"></div>
        </div>
        <div class="s12 gt">Records</div>
        <button class="tile link c-pas s7" data-jump="5-21" aria-label="Ouvrir le 21 juin dans le calendrier">
          <h3><svg class="i"><use href="#i-foot"/></svg>Jour le plus de pas</h3>
          <div class="t-n">21 juin 2026</div>
          <div class="t-s" style="font-size:16px;color:var(--cn);font-weight:600;margin-top:10px">26 461 pas</div>
          <div class="t-s">2e : 26 août 2026 · 24 404 pas — 3e : 16 août 2026 · 22 175 pas</div>
        </button>
        <div class="tile c-run s5">
          <h3><svg class="i"><use href="#i-flame"/></svg>Meilleure série</h3>
          <div class="t-n">6<small>j</small></div>
          <div class="t-s">5 juin 2026 → 10 juin 2026</div>
        </div>
        <div class="s12 gt">Totaux</div>
        <div class="tile c-rec sm s3"><h3><svg class="i"><use href="#i-cal"/></svg>Total Séances</h3><div class="t-n">102</div><div class="t-s">jours d'entraînement</div></div>
        <div class="tile c-mus sm s3"><h3><svg class="i"><use href="#i-target"/></svg>Total Exercices</h3><div class="t-n">709</div><div class="t-s">exercices réalisés</div></div>
        <div class="tile c-pk sm s3"><h3><svg class="i"><use href="#i-pulse"/></svg>Moy./Séance</h3><div class="t-n">7</div><div class="t-s">exercices/séance</div></div>
        <div class="tile c-en sm s3"><h3><svg class="i"><use href="#i-flame"/></svg>Cette Semaine</h3><div class="t-n">2</div><div class="t-s">séances / 7 jours</div></div>
        <div class="s12 gt">Volume et endurance</div>
        <div class="tile c-mus sm s4"><h3><svg class="i"><use href="#i-repeat"/></svg>Reps programme (exercices cochés)</h3><div class="t-n">30253</div><div class="t-s">86 886 kg×reps (charge effective)</div></div>
        <div class="tile c-run sm s4"><h3><svg class="i"><use href="#i-clock"/></svg>Minutes sport (endurance)</h3><div class="t-n">750.37</div><div class="t-s">min</div></div>
        <div class="tile c-run sm s4"><h3><svg class="i"><use href="#i-clock"/></svg>Temps total course</h3><div class="t-n" style="font-size:40px">10 h 41 min</div></div>
        <div class="s4 c-run" style="display:flex;flex-direction:column;gap:10px">
          <h3 style="margin:2px 0 0;display:flex;align-items:center;gap:8px"><svg class="i"><use href="#i-bolt"/></svg>Défis d'Endurance</h3>
          <div class="endu" style="flex:1">
            <div class="tile c-mus sm"><h3>Pompes</h3><div class="t-n">20</div><div class="t-s">6480 reps</div></div>
            <div class="tile c-run sm"><h3>Course</h3><div class="t-n">23</div><div class="t-s">83 km</div></div>
          </div>
        </div>
        <div class="tile c-rec s8">
          <h3><svg class="i"><use href="#i-pulse"/></svg>Activité des 7 derniers jours</h3>
          <div class="axis"><span>Faible activité</span><i></i><span>Activité élevée</span></div>
          <div class="w7" id="w7"></div>
          <div class="w7-l" id="w7l"></div>
          <div class="three">
            <div><b>17</b><span>Total exercices</span></div>
            <div><b>2</b><span>Jours actifs</span></div>
            <div><b>2</b><span>Moyenne/jour</span></div>
          </div>
        </div>
      </div>
    </section>

  </div>

  <!-- ===== Légendes (communes aux vues Mois et Année) ===== -->
  <section class="panel legend" aria-label="Légendes">
    <div class="lg-int">
      <h3>Intensité</h3>
      <div class="int">
        <div class="rest"><i></i>Sans données</div><div class="rest"><i class="rj"></i>Repos</div>
        <div class="ramp"><div class="bar"><i class="lv1">1</i><i class="lv2">2</i><i class="lv3">3</i><i class="lv4">4</i><i class="lv5">5</i><i class="lv6">6</i><i class="lv7">7</i></div><div class="tk"><span>Léger</span><span>Modéré</span><span>Intense</span><span>Extrême</span></div></div>
      </div>
    </div>
    <div>
      <h3>Traits sous les cases</h3>
      <div class="traits traits-js"></div>
    </div>
    <div>
      <h3>Légende des justifications</h3>
      <div class="just just-js"></div>
      <p class="hint">Cliquez sur un jour sans activité dans le calendrier pour le justifier.</p>
    </div>
  </section>

  <!-- ================= VUE MOIS ================= -->
  <section id="view-month" aria-label="Vue mois">
    <div class="tools" style="margin-top:0"><div class="grow"></div>
      <button class="switch" id="statsSw2" role="switch" aria-checked="true"><span class="tr"></span>Afficher stats</button></div>
    <div class="mgrid">
      <div class="panel mcal">
        <div class="dow" aria-hidden="true"><span>L</span><span>M</span><span>M</span><span>J</span><span>V</span><span>S</span><span>D</span></div>
        <div class="cal" id="mcal"></div>
        <div class="jlist" id="jlist"></div>
      </div>
      <aside class="panel dp" id="dayPanel" aria-live="polite"></aside>
    </div>
    <div class="mstats" id="mstats"></div>
  </section>

  <!-- ================= VUE ANNÉE ================= -->
  <div id="view-year" hidden style="display:flex;flex-direction:column;gap:22px">
    <section class="panel" aria-labelledby="t-sum">
      <h2 id="t-sum"><svg class="i"><use href="#i-trend"/></svg>Résumé 2026</h2>
      <div class="sum">
        <div>
          <span class="k">Meilleur mois</span>
          <span class="big">Juin</span>
          <span class="u">6947 reps</span>
          <div class="spark" id="spark" aria-hidden="true"></div>
          <div class="spark-l" id="sparkl" aria-hidden="true"></div>
        </div>
        <button class="jump" data-jump="7-9" aria-label="Ouvrir le 9 août dans le calendrier">
          <span class="k">Meilleur jour</span>
          <span class="big">09/08</span>
          <span class="u">548 reps</span>
        </button>
        <div>
          <span class="k">Moyenne/séance</span>
          <span class="big">228.3</span>
          <span class="u">reps par séance</span>
        </div>
      </div>
    </section>

    <section class="panel" id="cur" aria-labelledby="t-cur">
      <div class="cpt-h"><h2 id="t-cur"><svg class="i"><use href="#i-cal"/></svg>Mois en cours</h2>
        <button class="btn-r" id="curOpen" type="button" style="padding:8px 14px;font-size:13px"><span>Ouvrir décembre</span><svg class="i"><use href="#i-chev-r"/></svg></button></div>
      <div id="curBody"></div>
    </section>

    <section aria-label="Calendrier de l'année">
      <div class="tools">
        <div class="colsel"><span class="lab">Colonnes par ligne</span>
          <div class="seg" id="colsel" role="group" aria-label="Colonnes par ligne"></div></div>
        <div class="grow"></div>
        <button class="btn-r" id="allBtn" type="button"><svg class="i"><use href="#i-chev-u"/></svg><span>Tout réduire</span></button>
        <button class="switch" id="statsSw" role="switch" aria-checked="true"><span class="tr"></span>Afficher stats</button>
      </div>
      <div class="months" id="months"></div>
    </section>

    <section class="panel" aria-labelledby="t-why">
      <h2 id="t-why"><svg class="i"><use href="#i-info"/></svg>Ce qui colore une case (calendrier sport)</h2>
      <div class="int-top lg3"><div><h3>Intensité</h3><div class="int">
        <div class="rest"><i></i>Sans données</div><div class="rest"><i class="rj"></i>Repos</div>
        <div class="ramp"><div class="bar"><i class="lv1">1</i><i class="lv2">2</i><i class="lv3">3</i><i class="lv4">4</i><i class="lv5">5</i><i class="lv6">6</i><i class="lv7">7</i></div><div class="tk"><span>Léger</span><span>Modéré</span><span>Intense</span><span>Extrême</span></div></div>
      </div></div><div><h3>Traits sous les cases</h3><div class="traits traits-js"></div></div><div><h3>Légende des justifications</h3><div class="just just-js"></div><p class="hint">Cliquez sur un jour sans activité dans le calendrier pour le justifier.</p></div></div>
      <div class="explain">
        <div>
          <p>La teinte d'un jour mélange plusieurs signaux ; aucun seul chiffre ne « décide » tout seul.</p>
          <ul>
            <li style="--kc:var(--k1)">Niveau 0–4 : exercices cochés du programme, reps / charge street, durée (holds), complémentaire Aujourd'hui, activité Garmin si pas de street.</li>
            <li style="--kc:var(--k2)">Charge musculation pondérée : reps × coefficient d'intensité × bonus charge (kg déplacés par rep vs ta médiane).</li>
            <li style="--kc:var(--k3)">kcal actives, pas au-dessus de ta base habituelle, minutes d'intensité Garmin (modéré / soutenu).</li>
            <li style="--kc:var(--k4)">Ratio de complétion du programme du jour (bonus sur la teinte).</li>
            <li style="--kc:var(--k5)">Difficulté ressentie si le feedback de séance est renseigné.</li>
            <li style="--kc:var(--k7)">Volume kg×reps du jour : petit ajustement par rapport à la médiane du mois (jours passés) et aux trois semaines précédentes.</li>
          </ul>
        </div>
        <div class="vol c-mus">
          <h3>Volume de charge sur tes données</h3>
          <div class="rows">
            <div><span class="l">7 derniers jours</span><span class="r">1464 kg×reps</span></div>
            <div><span class="l">Tout l'historique (dédupliqué)</span><span class="r">86886 kg×reps</span></div>
          </div>
          <small>Si plusieurs variantes (ex. semaine A / B) sont cochées pour le même exercice le même jour, seule l'entrée avec le plus de reps compte — comme le récap muscu et l'XP.</small>
        </div>
      </div>
    </section>
  </div>
</div>
<div class="toast" id="toast" role="status" hidden></div>

<script>
/* ================= Données (lues sur les captures) ================= */
const MN=['Janvier','Février','Mars','Avril','Mai','Juin','Juillet','Août','Septembre','Octobre','Novembre','Décembre'];
const MNl=MN.map(x=>x.toLowerCase());
const DJ=['dimanche','lundi','mardi','mercredi','jeudi','vendredi','samedi'];
/* jeton : chiffre 1-7 = niveau d'intensité (0 = pas de teinte) · R = repos justifié · P = bordure violette
   puis traits : o activités · g GTG · e étirements · m marche · s sommeil · p pas */
const CAL=[
 {1:'P',3:'1',4:'2',5:'6o',7:'1',9:'1',12:'7o',13:'4o',14:'2o',16:'2o',17:'4o',19:'2o',20:'2o',21:'2',22:'2o',23:'2o',24:'2',25:'3o',26:'1',27:'3o',28:'2oo',29:'P',31:'3o'},
 {2:'1o',5:'P',6:'2',9:'2o',19:'P',26:'P'},
 {5:'P',6:'2',7:'2o',8:'1',9:'2o',10:'3o',11:'2',12:'2',13:'2',14:'2',15:'2',16:'2',17:'4o',18:'2',19:'2',20:'2',21:'2o',22:'1',23:'3o',24:'2',25:'2',26:'5oo',27:'1',28:'2',29:'3o',30:'2',31:'2'},
 {1:'1',2:'P',3:'1',4:'2',5:'2',6:'2',7:'2',8:'2',9:'P',13:'2',14:'2',15:'2',17:'3oo',19:'2',20:'3',21:'2',22:'1',23:'Po',24:'2',25:'2',26:'2o',27:'3o',28:'2',29:'2',30:'Po'},
 {1:'1',3:'3o',4:'2o',5:'1',6:'2',7:'P',8:'1',9:'1',10:'1',11:'2',12:'1',13:'7o',14:'Po',15:'1',16:'1',17:'1',18:'1',19:'1',20:'2o',21:'P',22:'7',23:'2o',24:'5o',25:'7oo',26:'2',27:'7oo',28:'5o',29:'7',30:'1'},
 {1:'7oo',2:'7o',3:'7o',4:'P',5:'7oo',6:'6o',7:'7o',8:'7o',9:'7o',10:'6o',11:'P',12:'7o',13:'7o',14:'7o',15:'7oo',17:'7oo',18:'7o',19:'7o',20:'7o',21:'1',22:'1',23:'6o',24:'7ooo',26:'6o',27:'7o',28:'1',29:'3o',30:'1'},
 {1:'1',2:'6o',3:'1',4:'1',5:'5o',6:'6o',7:'5o',9:'7o',10:'6o',11:'6o',12:'1',13:'6o',14:'7o',15:'5o',16:'7o',17:'6o',18:'6o',19:'1',20:'1',22:'7o',23:'6o',24:'1',25:'6o',26:'1',27:'7o',28:'7o',29:'1',30:'7o',31:'7o'},
 {1:'7o',2:'7o',3:'7o',4:'1',5:'2',6:'Po',7:'5o',8:'7o',9:'7o',10:'6o',11:'1',12:'6o',14:'4',15:'1',16:'1',17:'7o',18:'7o',19:'1',20:'5o',21:'1',22:'1',23:'1',24:'1',25:'7o',26:'1',27:'7o',28:'7o',29:'1',30:'1',31:'7o'},
 {2:'5g',3:'7o',4:'2',5:'2',6:'7o',7:'7o',8:'2',9:'1',11:'6o',14:'7o',15:'7o',16:'1',18:'6o',19:'7o',20:'1',21:'2',22:'2',23:'2',24:'P',25:'5o',26:'2',27:'3o',28:'5o',29:'7o',30:'7o'},
 {1:'3g',2:'6o',3:'5g',5:'1',6:'3g',10:'2',11:'2o',12:'7o',13:'7o',14:'7go',15:'5',16:'7',17:'7o',18:'1',19:'7oo',20:'6oo',22:'P',24:'7o',26:'7o',27:'7o',29:'P',30:'6o'},
 {1:'7op',2:'7osp',3:'2sp',4:'1sp',5:'Rp',6:'7osp',7:'7osp',8:'7osp',9:'7op',10:'7op',11:'7op',12:'Rp',13:'7osp',14:'7osp',15:'0sp',16:'7osp',17:'7op',18:'7osp',19:'Rp',20:'7op',22:'0sp',23:'4osp',24:'7op',26:'Rp',27:'7op',28:'7osp',29:'7osp',30:'7op'},
 {1:'7o',2:'7o',3:'R',4:'6o',5:'1',10:'P',17:'P',24:'P',31:'P'}
];
const JT={maladie:['😷','Maladie','oklch(.7 .2 22)'],flemme:['😴','Flemme','oklch(.77 .17 55)'],temps:['⏰','Pas le temps','oklch(.88 .16 95)'],repos:['💤','Repos','oklch(.73 .15 245)'],autre:['📝','Autre','oklch(.72 .17 300)']};
const JUST={};
CAL.forEach((c,m)=>Object.entries(c).forEach(([d,t])=>{if(t[0]==='R')JUST[`${m}-${d}`]='repos'}));
const Z5=[0,0,0,0,0],Z6=[0,0,0,0,0,0];
const ST=[
 {mus:{reps:936,kg:792,days:15,w:[0,276,384,276,0],wb:[3,'🥊'],tEx:'13 h 55',tTot:'13 h 55',streak:'2 j',bR:['276','5 janv.'],bV:['792 kg','13 janv.'],top:['Épaules','Biceps','Core']},
  run:{km:'0 km',time:'0 min',n:0,w:Z5,best:null},
  pas:{tot:71708,avg:2868,w:[493,215,4381,4225,2646],wb:[3,'🪶'],top:[9874,'12 janv.']},
  en:{d:8054,a:3452,dA:336,aA:230,dR:[1267,'12 janv.'],aR:[617,'12 janv.']},rec:{sl:'9,8 h',rest:'0/5',st:0}},
 {mus:{reps:0,kg:0,days:2,w:Z5,tEx:'47 min',tTot:'47 min',streak:'0 j'},
  run:{km:'0 km',time:'0 min',n:0,w:Z5,best:null},
  pas:{tot:11372,avg:1895,w:[38,2285,2239,0,0],wb:[2,'🪶'],top:[5020,'6 févr.']},
  en:{d:668,a:195,dA:134,aA:98,dR:[277,'14 févr.'],aR:[131,'9 févr.']},rec:{sl:'11,3 h',rest:'0/4',st:0}},
 {mus:{reps:0,kg:0,days:10,w:Z6,tEx:'8 min',tTot:'3 h 07',streak:'1 j'},
  run:{km:'28,3 km',time:'2 h 59',n:10,w:[0,3.2,4.6,8.3,12.2,0],best:['5,2 km','26 mars'],cr:{n:1}},
  pas:{tot:209337,avg:8051,w:[0,4648,7362,7634,9041,13569],wb:[6,'🪶'],top:[18497,'26 mars']},
  en:{d:8844,a:1681,dA:340,aA:168,dR:[847,'26 mars'],aR:[333,'26 mars']},rec:{sl:'9,6 h',rest:'0/4',st:0}},
 {mus:{reps:0,kg:0,days:6,w:Z5,tEx:'3 h 29',tTot:'3 h 29',streak:'1 j'},
  run:{km:'0 km',time:'0 min',n:0,w:Z5,best:null},
  pas:{tot:153535,avg:5686,w:[5928,5958,3826,6668,6651],wb:[4,'🪶'],top:[14985,'7 avr.']},
  en:{d:6824,a:1077,dA:262,aA:180,dR:[612,'27 avr.'],aR:[235,'26 avr.']},rec:{sl:'9,1 h',rest:'0/5',st:0}},
 {mus:{reps:1889,kg:4518,days:13,w:[0,0,322,507,1044],wb:[5,'🥊'],tEx:'8 h 02',tTot:'9 h 41',streak:'3 j',bR:['352','27 mai'],bV:['1 668 kg','27 mai'],top:['Épaules','Triceps','Core']},
  run:{km:'15,5 km',time:'1 h 39',n:4,w:[0,0,0,3.7,11.9],best:['4,8 km','27 mai']},
  pas:{tot:191905,avg:6190,w:[3502,4492,7584,5075,8763],wb:[5,'🪶'],top:[15323,'25 mai']},
  en:{d:11035,a:3341,dA:356,aA:278,dR:[983,'25 mai'],aR:[607,'27 mai']},rec:{sl:'10 h',rest:'0/4',st:0}},
 {mus:{reps:6947,kg:22505,days:22,w:[1871,1935,1599,1434,108],wb:[2,'🥊'],tEx:'18 h 14',tTot:'22 h 34',streak:'6 j',bR:['448','27 juin'],bV:['2 076 kg','3 juin'],top:['Épaules','Triceps','Biceps'],cr:{reps:1,kg:1,days:1,tEx:1,tTot:1,streak:1}},
  run:{km:'34,5 km',time:'4 h 20',n:8,w:[0,14.3,14.9,5.3,0],best:['10 km','1 juin'],cr:{km:1,time:1}},
  pas:{tot:282864,avg:9754,w:[9606,7663,15619,8469,4495],wb:[3,'🏔️'],top:[26461,'21 juin']},
  en:{d:16460,a:6367,dA:568,aA:289,dR:[1222,'17 juin'],aR:[784,'1 juin'],cr:{d:1}},rec:{sl:'9,9 h',rest:'0/4',st:8}},
 {mus:{reps:6017,kg:16407,days:20,w:[472,1091,1524,1230,1510],wb:[3,'🥊'],tEx:'15 h 23',tTot:'16 h 05',streak:'6 j',bR:['528','22 juil.'],bV:['1 968 kg','28 juil.'],top:['Épaules','Pectoraux','Biceps']},
  run:{km:'4,7 km',time:'42 min',n:1,w:[0,0,0,0,4.7],best:['4,7 km','27 juil.']},
  pas:{tot:183337,avg:6322,w:[2749,7813,5931,6261,8726],wb:[5,'🪶'],top:[19106,'24 juil.']},
  en:{d:12700,a:4571,dA:438,aA:241,dR:[1326,'24 juil.'],aR:[577,'27 juil.']},rec:{sl:'7,8 h',rest:'0/5',st:0}},
 {mus:{reps:5438,kg:20952,days:17,w:[882,1465,952,848,931,360],wb:[2,'🥊'],tEx:'15 h 25',tTot:'15 h 25',streak:'6 j',bR:['548','9 août'],bV:['2 976 kg','9 août'],top:['Épaules','Pectoraux','Triceps']},
  run:{km:'0 km',time:'0 min',n:0,w:Z6,best:null},
  pas:{tot:283950,avg:9160,w:[4166,7568,8825,13054,9645,1982],wb:[4,'🪶'],top:[24404,'26 août'],cr:{tot:1}},
  en:{d:16387,a:4222,dA:529,aA:302,dR:[976,'21 août'],aR:[405,'8 août']},rec:{sl:'7,1 h',rest:'0/4',st:0}},
 {mus:{reps:3728,kg:9464,days:13,w:[683,610,1065,197,1173],wb:[5,'🥊'],tEx:'12 h 05',tTot:'12 h 05',streak:'3 j',bR:['524','30 sept.'],bV:['1 842 kg','30 sept.'],top:['Pectoraux','Épaules','Biceps']},
  run:{km:'0 km',time:'0 min',n:0,w:Z5,best:null},
  pas:{tot:145938,avg:5212,w:[4488,4658,5071,5577,7061],wb:[5,'🪶'],top:[14044,'29 sept.']},
  en:{d:9799,a:3506,dA:363,aA:319,dR:[1352,'29 sept.'],aR:[572,'29 sept.']},rec:{sl:'8,5 h',rest:'0/4',st:0}},
 {mus:{reps:4367,kg:8992,days:14,w:[283,9,2126,910,1039],wb:[3,'💎'],tEx:'13 h 44',tTot:'13 h 44',streak:'6 j',bR:['536','13 oct.'],bV:['1 905 kg','13 oct.'],top:['Pectoraux','Biceps','Épaules']},
  run:{km:'0 km',time:'0 min',n:0,w:Z5,best:null},
  pas:{tot:191421,avg:6836,w:[5905,4860,5963,8384,8163],wb:[4,'🪶'],top:[21342,'22 oct.']},
  en:{d:14487,a:4289,dA:517,aA:429,dR:[1413,'30 oct.'],aR:[749,'13 oct.']},rec:{sl:'8,4 h',rest:'0/5',st:0}},
 {mus:{reps:6915,kg:22064,days:20,w:[418,1210,1740,1430,1520,597],wb:[3,'🥊'],tEx:'14 h 12',tTot:'14 h 12',streak:'6 j',bR:['512','10 nov.'],bV:['2 301 kg','10 nov.'],top:['Épaules','Triceps','Pectoraux']},
  run:{km:'0 km',time:'0 min',n:0,w:Z6,best:null},
  pas:{tot:162647,avg:5420,w:[823,4503,5210,5980,6420,9120],wb:[6,'🪶'],top:[16208,'3 nov.']},
  en:{d:9120,a:3210,dA:304,aA:233,dR:[875,'3 nov.'],aR:[385,'2 nov.']},rec:{sl:'8,6 h',rest:'4/4',st:0}},
 {mus:{reps:1073,kg:4824,days:3,w:[1073,0,0,0,0],tEx:'3 h 40',tTot:'3 h 40',streak:'2 j',bR:['402','2 déc.'],bV:['1 890 kg','2 déc.'],top:['Épaules','Triceps','Pectoraux']},
  run:{km:'0 km',time:'0 min',n:0,w:Z5,best:null},
  pas:{tot:33629,avg:5605,w:[5605,0,0,0,0],top:[9110,'2 déc.']},
  en:{d:1990,a:640,dA:332,aA:213,dR:[502,'2 déc.'],aR:[240,'2 déc.']},rec:{sl:'6,4 h',rest:'1/5',st:0}}
];
const DAYB={'7-9':['👑','🏋️','⚡'],'7-27':['🥈'],'5-17':['🥉','🔥'],'5-21':['👣'],'5-1':['🏃'],'7-26':['🚶'],'0-12':['🔥'],'10-23':['🏃']};

/* ---- jour réel : mardi 17 novembre 2026 (tel qu'affiché dans l'app) ---- */
const REAL={real:true,note:63,
 stats:[['332','Répétitions totales'],['6','Exercices classiques'],['62min','Durée totale'],['Extrême','Intensité globale']],
 recap:[['💪','Entraînement','6 exercice(s) · 332 reps · 62 min · 292 kcal séance','c-run',1],['❤️','Fréquence cardiaque','62 bpm · 117 bpm','c-pk'],['🔋','Body Battery','45','c-mus'],['⚡','Stress','Moyenne : 34','c-run'],['🤸','Kcal activités','292 kcal sur les séances','c-pk'],['🔥','Kcal journée','222 kcal sur la journée','c-en'],['👣','Pas','5 757 · 58 % de l\'objectif','c-pas',0,58]],
 ex:[['Développé couché incliné aux haltères',4,'1.1','48 reps · 8 kg'],['Curl assis dos calé',2,'0.75','36 reps · 8 kg'],['Curl marteau',2,'0.8','36 reps · 8 kg'],['Curl Zottman',3,'0.85','36 reps · 6 kg'],['Curl concentration',3,'0.8','36 reps · 8 kg'],['Pompes déclinées',3,'1.15','40 reps']],
 endu:[{n:'Pompes',date:'2026-11-17',time:'03:20',reps:100,dur:'8.72'}],
 endS:[['1','Sessions'],['—','Distance'],['0','Sauts'],['0min','Durée endurance']],
 steps:5757,
 nm:[83,'Reps, difficulté des exercices et kg soulevés — le poids du corps est valorisé via la difficulté (tractions, dips...).',[['Difficulté des exercices',57,'Coeff. moyen pondéré : 0.95 (tractions / dips / pompes vs curls).'],['Volume de répétitions',77,'337 pts de charge estimée (reps × difficulté).'],['Charge (kg ou équivalent)',100,'2576 kg soulevés · équivalent poids du corps : 228 pts.'],['Variété',100,'7 exercice(s) enregistré(s) ce jour.'],['Précision de saisie',96,'7 exo. · 3 avec charge possible : 20 série(s) détaillée(s).']]],
 ng:[['Musculation / street',83,'Charge pondérée : 337 pts · 7 exo.'],['Endurance saisie',89,'Charge endurance estimée : 100 pts.'],['Activité Garmin / pas',20,'Pas 23/100 · Kcal journée 12/100 · Kcal activités 24/100'],['Étirements',28,'0/11 cochés (0 %) — le pourcentage complété influence directement cette note.'],['Complétude du jour',82,'4 dimension(s) active(s) sur 9 possibles — chaque donnée saisie (étirements, repos, pesée, GTG...) augmente le poids et la fiabilité de la note.']],
 nc:[['Nutrition / repas','Aucun repas saisi — ajoutez un repas dans Nutrition pour enrichir la note globale.'],['Pesée','Pas de pesée ce jour — optionnel, sans malus.']]};

/* ---- autres jours : valeurs illustratives générées à partir du niveau de la case ---- */
const POOL=[['Développé couché incliné aux haltères',1.1,48,8],['Curl assis dos calé',.75,36,8],['Curl marteau',.8,36,8],['Curl Zottman',.85,36,6],['Curl concentration',.8,36,8],['Pompes déclinées',1.15,40,0],['Tractions pronation',1.3,30,0],['Dips aux barres',1.25,36,0],['Rowing haltère',1,40,14],['Développé militaire assis',1.05,32,12],['Élévations latérales',.8,45,6],['Squat bulgare',1.1,36,10]];
function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const fr=n=>Number(n).toLocaleString('fr-FR');
function tokOf(m,d){const t=CAL[m][d]||'';const lv=/^\d/.test(t)?+t[0]:0;return{lv,tr:/^[\dRP]/.test(t)?t.slice(1):t,raw:t}}
function dayData(m,d){
  const key=`${m}-${d}`;if(key==='10-17')return REAL;
  const {lv,tr}=tokOf(m,d),r=rng(m*131+d*7+3),hasP=tr.includes('p');
  const steps=hasP||lv?Math.round(3200+r()*9800):0;
  if(!lv){return{empty:true,steps,note:steps?Math.round(10+r()*16):null,hasP}}
  const n=Math.max(3,Math.min(8,2+Math.round(lv*.85))),pool=[...POOL].sort(()=>r()-.5).slice(0,n);
  const ex=pool.map(([nm,cf,rp,kg])=>{const reps=Math.round(rp*(.7+r()*.5)/4)*4;return[nm,2+Math.floor(r()*4),String(cf),`${reps} reps${kg?` · ${kg} kg`:''}`,reps]});
  const reps=ex.reduce((a,x)=>a+x[4],0),dur=Math.round(n*9+r()*14),kcal=Math.round(reps*.88);
  const nm=Math.min(98,36+lv*8+Math.round(r()*6)),ng=Math.min(95,22+lv*7+Math.round(r()*8));
  const endu=lv>=6&&r()>.5?[{n:'Pompes',date:`2026-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`,time:'07:40',reps:100,dur:'8.40'}]:[];
  return{note:ng,
   stats:[[fr(reps),'Répétitions totales'],[String(n),'Exercices classiques'],[dur+'min','Durée totale'],[lv>=6?'Extrême':lv>=4?'Soutenue':'Modérée','Intensité globale']],
   recap:[['💪','Entraînement',`${n} exercice(s) · ${reps} reps · ${dur} min · ${kcal} kcal séance`,'c-run',1],['❤️','Fréquence cardiaque',`${58+Math.round(r()*8)} bpm · ${110+Math.round(r()*30)} bpm`,'c-pk'],['🔋','Body Battery',String(30+Math.round(r()*50)),'c-mus'],['⚡','Stress',`Moyenne : ${22+Math.round(r()*30)}`,'c-run'],['🤸','Kcal activités',`${kcal} kcal sur les séances`,'c-pk'],['🔥','Kcal journée',`${Math.round(180+r()*260)} kcal sur la journée`,'c-en'],['👣','Pas',`${fr(steps)} · ${Math.round(steps/100)} % de l'objectif`,'c-pas',0,Math.min(100,Math.round(steps/100))]],
   ex,endu,endS:[[String(endu.length),'Sessions'],['—','Distance'],['0','Sauts'],['0min','Durée endurance']],steps,
   nm:[nm,'Reps, difficulté des exercices et kg soulevés — le poids du corps est valorisé via la difficulté (tractions, dips...).',[['Difficulté des exercices',Math.round(45+r()*30),'Coeff. moyen pondéré (tractions / dips / pompes vs curls).'],['Volume de répétitions',Math.min(100,Math.round(reps/4.3)),`${Math.round(reps*1.01)} pts de charge estimée (reps × difficulté).`],['Charge (kg ou équivalent)',Math.min(100,Math.round(60+r()*40)),`${Math.round(reps*7.6)} kg soulevés.`],['Variété',Math.min(100,n*14),`${n} exercice(s) enregistré(s) ce jour.`],['Précision de saisie',Math.round(80+r()*18),`${n} exo. · ${Math.round(n/2)} avec charge possible.`]]],
   ng:[['Musculation / street',nm,`Charge pondérée : ${Math.round(reps*1.01)} pts · ${n} exo.`],['Endurance saisie',endu.length?89:0,endu.length?'Charge endurance estimée : 100 pts.':'Aucune séance d\'endurance saisie.'],['Activité Garmin / pas',Math.min(100,Math.round(steps/150)),'Pas, kcal journée et kcal activités combinés.'],['Étirements',Math.round(r()*30),'0/11 cochés — le pourcentage complété influence directement cette note.'],['Complétude du jour',Math.round(55+lv*5),'Chaque donnée saisie (étirements, repos, pesée, GTG...) augmente le poids et la fiabilité de la note.']],
   nc:[['Nutrition / repas','Aucun repas saisi — ajoutez un repas dans Nutrition pour enrichir la note globale.'],['Pesée','Pas de pesée ce jour — optionnel, sans malus.']]};
}

/* ================= Thème : tout dérive de l'accent ================= */
const THEMES=[{n:'Violet',H:285,tilt:0,cl:0},{n:'Indigo',H:264,tilt:-3,cl:-.02},{n:'Ciel',H:240,tilt:-8,cl:.04},{n:'Cyan',H:205,tilt:-10,cl:.05},{n:'Magenta',H:325,tilt:3,cl:0},{n:'Rose',H:352,tilt:6,cl:.01},{n:'Rouge',H:20,tilt:8,cl:-.03},{n:'Corail',H:38,tilt:8,cl:.01},{n:'Ambre',H:68,tilt:10,cl:.03},{n:'Or',H:84,tilt:10,cl:.04}];
function applyTheme(i){
  const T=THEMES[i],s=document.documentElement.style;
  s.setProperty('--H',T.H);s.setProperty('--tilt',T.tilt);s.setProperty('--cl',T.cl);
  document.querySelectorAll('#hues button').forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)));
}

/* ================= Outils ================= */
const $=s=>document.querySelector(s);
const state={view:'month',m:10,d:17,tab:'res',stats:true,closed:false,pick:false,defi:{s:5,r:20,min:0,sec:0,stars:{},recal:false,rythm:false,perWeek:3}};
const crown=`<svg class="crown"><use href="#crown"/></svg>`;
const C=c=>c?crown:'';
const weekOf=(m,d)=>{const off=(new Date(2026,m,1).getDay()+6)%7;return Math.floor((d-1+off)/7)+1};
const dim=m=>new Date(2026,m+1,0).getDate();
const dlabel=(m,d)=>{const dt=new Date(2026,m,d);return`${DJ[dt.getDay()]} ${d} ${MNl[m]} 2026`};
function toast(t){const e=$('#toast');e.textContent=t;e.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>e.hidden=true,2200)}

/* ================= Cases ================= */
function cellHTML(m,d){
  const key=`${m}-${d}`,{lv,tr,raw}=tokOf(m,d),jt=JUST[key],pf=[];
  let cls='cell',style='',inner=`<span class="n">${d}</span>`;
  if(state.view==='month'&&state.m===m&&state.d===d)cls+=' sel';
  if(jt){cls+=' jst';style=`--j:${JT[jt][2]}`;inner+=`<span class="ji">${JT[jt][0]}</span>`}
  else if(lv>0){cls+=' on lv'+lv}
  else if(raw[0]==='P')cls+=' pur';
  {
    const w=weekOf(m,d),S=ST[m];
    if(S.mus.wb&&S.mus.wb[0]===w)pf.push(S.mus.wb[1]);
    if(S.pas.wb&&S.pas.wb[0]===w)pf.push(S.pas.wb[1]);
  }
  (DAYB[key]||[]).forEach(x=>pf.push(x));
  if(tr)inner+=`<span class="bars">${[...tr].map(k=>`<i style="--b:var(--b-${k})"></i>`).join('')}</span>`;
  if(pf.length)inner+=`<span class="pf" style="--nb:${tr.length}">${pf.slice(0,3).join('')}</span>`;
  const lab=`${d} ${MNl[m]}`+(jt?` · ${JT[jt][1]}`:'');
  return`<button class="${cls}" style="${style}" data-key="${key}" title="${lab}" aria-label="${lab}">${inner}</button>`;
}
function monthCal(m,pad){
  const off=(new Date(2026,m,1).getDay()+6)%7;let h='',n=off;
  for(let i=0;i<off;i++)h+='<span class="cell blank"></span>';
  for(let d=1;d<=dim(m);d++){h+=cellHTML(m,d);n++}
  if(pad)while(n<42){h+='<span class="cell blank"></span>';n++}
  return h;
}
function jchips(m){
  const cnt={};Object.keys(JUST).forEach(k=>{if(+k.split('-')[0]===m){cnt[JUST[k]]=(cnt[JUST[k]]||0)+1}});
  return Object.entries(cnt).map(([t,n])=>`<span class="jc" style="--j:${JT[t][2]}">${JT[t][0]} ${n}${t==='repos'?'':' '+JT[t][1]}${t==='repos'?' Repos':''}</span>`).join('');
}

/* ================= Blocs de stats ================= */
function weekBars(vals,wb,fmt){
  const max=Math.max(...vals,1);
  return`<div class="wk">${vals.map((v,i)=>{const z=v===0,hh=z?3:Math.max(6,Math.round(v/max*62)),g=wb&&wb[0]===i+1?wb[1]:'';
    return`<div class="w"><span class="g">${g}</span><span class="v${z?' z':''}">${fmt?fmt(v):fr(v)}</span><i class="b${z?' z':''}" style="height:${hh}px"></i><span class="s">S${i+1}</span></div>`}).join('')}</div>`;
}
const row=(l,r)=>`<div><span class="l">${l}</span><span class="r">${r}</span></div>`;
function monthStats(m){
  const s=ST[m],mu=s.mus,ru=s.run,pa=s.pas,en=s.en,re=s.rec,cm=mu.cr||{},cr=ru.cr||{};
  const kmF=v=>v===0?'0 km':String(v).replace('.',',')+' km';
  return{
  mus:`<h4>Musculation</h4>
    <div class="kpis"><div class="kpi"><b>${fr(mu.reps)}${C(cm.reps)}</b><span>Reps</span></div><div class="kpi"><b>${fr(mu.kg)}${C(cm.kg)}</b><span>Kg soulevés</span></div><div class="kpi"><b>${mu.days}${C(cm.days)}</b><span>Jours entraînés</span></div></div>
    ${weekBars(mu.w,mu.wb)}
    <div class="rows">${row('Temps d\'exercice',mu.tEx+C(cm.tEx))}${row('Temps total',mu.tTot+C(cm.tTot))}${row('Série max',mu.streak+C(cm.streak))}
      ${row('Meilleur jour en reps',mu.bR?`${mu.bR[0]} <em>${mu.bR[1]}</em>`:'<em>—</em>')}
      ${row('Meilleur jour en volume',mu.bV?`${mu.bV[0]} <em>${mu.bV[1]}</em>`:'<em>—</em>')}
      <div><span class="l">Top muscles</span><div class="top3">${mu.top?mu.top.map((t,i)=>`<span><b>${i+1}</b>${t}</span>`).join(''):'<em>—</em>'}</div></div></div>`,
  run:`<h4>Course</h4>
    <div class="kpis"><div class="kpi"><b>${ru.km.replace(' km','')}<small>km</small>${C(cr.km)}</b><span>Distance</span></div><div class="kpi"><b>${ru.time}${C(cr.time)}</b><span>Temps</span></div><div class="kpi"><b>${ru.n}${C(cr.n)}</b><span>Sortie${ru.n>1?'s':''}</span></div></div>
    ${weekBars(ru.w,null,kmF)}
    <div class="rows">${row('Meilleure course',ru.best?`${ru.best[0]} <em>${ru.best[1]}</em>`:'<em>—</em>')}</div>`,
  pas:`<h4>Pas</h4>
    <div class="kpis"><div class="kpi"><b>${fr(pa.tot)}${C((pa.cr||{}).tot)}</b><span>Pas du mois</span></div><div class="kpi"><b>${fr(pa.avg)}</b><span>Moy. par jour actif</span></div></div>
    ${weekBars(pa.w,pa.wb)}
    <div class="rows">${row('Jour le plus actif',pa.top?`${fr(pa.top[0])} <em>${pa.top[1]}</em>`:'<em>—</em>')}</div>`,
  en:`<h4>Énergie</h4>
    <div class="two">
      <div><div class="hd">Journée</div><div class="num">${fr(en.d)}<small>kcal</small>${C((en.cr||{}).d)}</div>
        <div class="rows">${row('Moyenne',fr(en.dA))}${row('Record',en.dR?`${fr(en.dR[0])} <em>${en.dR[1]}</em>`:'<em>—</em>')}</div></div>
      <div><div class="hd">Activités</div><div class="num">${fr(en.a)}<small>kcal</small></div>
        <div class="rows">${row('Moyenne',fr(en.aA))}${row('Record',en.aR?`${fr(en.aR[0])} <em>${en.aR[1]}</em>`:'<em>—</em>')}</div></div>
    </div>`,
  rec:`<h4>Récupération</h4>
    <div class="kpis"><div class="kpi"><b>${re.sl}</b><span>Sommeil moyen</span></div><div class="kpi"><b>${re.rest}</b><span>Repos cochés</span></div><div class="kpi"><b>${re.st}</b><span>Étirements</span></div></div>`};
}
function compact(m){
  const s=ST[m],mu=s.mus,k=(c,v,l)=>`<div class="${c}"><b>${v}</b><span>${l}</span></div>`;
  return k('c-mus',fr(mu.reps),'Reps')+k('c-mus',fr(mu.kg),'Kg soulevés')+k('c-mus',mu.days,'Jours entraînés')+k('c-pas',fr(s.pas.tot),'Pas du mois')+k('c-run',s.run.km,'Km courus')+k('c-rec',s.rec.sl,'Sommeil moyen');
}
function monthCard(m){
  const s=monthStats(m),j=jchips(m);
  return`<article class="month" id="m${m}">
    <div><div class="mh"><b>${MN[m]}</b><span><em>${ST[m].mus.days}</em>séances</span></div>
      <div class="dow" aria-hidden="true">${['L','M','M','J','V','S','D'].map(x=>`<span>${x}</span>`).join('')}</div>
      <div class="cal">${monthCal(m,true)}</div></div>
    <div class="mbar"><div class="mbar-h"><b>Stats du mois</b><button class="btn-r" aria-expanded="true"><span>Réduire</span><svg class="i"><use href="#i-chev-u"/></svg></button></div>
      <div class="compact">${compact(m)}</div></div>
    <section class="sec c-mus">${s.mus}</section><section class="sec c-run">${s.run}</section><section class="sec c-pas">${s.pas}</section>
    <section class="sec c-en">${s.en}</section><section class="sec c-rec">${s.rec}</section>
    ${j?`<div class="jchip">${j}</div>`:''}</article>`;
}

/* ================= Détail d'un jour ================= */
const ic=n=>`<svg class="i"><use href="#i-${n}"/></svg>`;
const pips=n=>`<span class="pips" aria-label="${n}/8">${[...Array(8).keys()].map(i=>`<i class="${i<n?'on':''}"></i>`).join('')}</span>`;
const meter=v=>`<div class="meter"><i style="width:${v}%"></i></div>`;
const TABS=[['res','Résumé'],['sea','Séance'],['def','Défis'],['not','Notes'],['xp','XP']];

function tabRes(D,key){
  const jt=JUST[key];
  const picker=()=>`<div class="picker">${Object.entries(JT).map(([k,[i,l,c]])=>`<button style="--j:${c}" data-act="just" data-t="${k}" aria-pressed="${jt===k}">${i} ${l}</button>`).join('')}${jt?`<button style="--j:var(--lbl)" data-act="unjust">Retirer</button>`:''}</div>`;
  if(D.empty){
    return`<div class="blk c-pas"><div class="empty"><b>${jt?`Jour justifié : ${JT[jt][1]}`:'Aucune séance enregistrée'}</b>${jt?'Tu peux changer la justification ou la retirer.':'Choisis pourquoi, ou laisse ce jour tel quel.'}</div>${picker()}</div>
    ${D.steps?`<div class="card2 c-pas"><div class="steps"><div><h5>${ic('foot')}Compléter les pas</h5><button class="lk" data-act="toast" data-m="Ouverture de la saisie des pas">Compléter les pas</button></div><div style="text-align:right"><div class="v">${fr(D.steps)} pas</div>${D.hasP?'<div class="gd"><i></i>Vérifiés par Garmin</div>':''}</div></div></div>`:''}`;
  }
  const r=D.recap,by=t=>r.find(x=>x[1]===t),[,,pv,,,ppct]=by('Pas');
  const card=t=>{const [e,tt,v,c,wide]=by(t);return`<button class="rc ${c}${wide?' wide':''}" data-act="toast" data-m="Détail : ${tt}"><span class="ic">${e}</span><span class="tx"><b>${tt}</b><span>${v}</span></span>${/^Kcal/.test(tt)?'':ic('chev-r')}</button>`};
  return`<div class="hero c-rec">
      <div class="ring" role="img" aria-label="Note globale du jour ${D.note} sur 100"><svg viewBox="0 0 100 100"><circle class="tr" cx="50" cy="50" r="42"/><circle class="pg" cx="50" cy="50" r="42" stroke-dasharray="${(D.note/100*263.9).toFixed(1)} 263.9"/></svg><div><b>${D.note}</b><span>/100</span></div></div>
      <div><div class="hero-t">Note globale du jour</div>
        <div class="stat4 c-run">${D.stats.map(([v,l])=>`<div><b>${v}</b><span>${l}</span></div>`).join('')}</div></div></div>
    <div class="card2 bar-a"><div><h5>${ic('pulse')}Modifier ma séance</h5><p>Tu peux modifier la séance, ou catégoriser ce jour en repos. Les reps et le GTG restent enregistrés.</p></div>
      <div class="ba"><button class="bt pri" data-act="toast" data-m="Mode édition de la séance">Modifier ma séance</button><button class="bt" data-act="pick" aria-expanded="${state.pick}">Justifier l'absence</button></div></div>
    ${state.pick?picker():''}
    <div class="blk"><h4>Récap du jour</h4>
      <div class="grp"><div class="gl">Séance</div><div class="recap">${card('Entraînement')}</div></div>
      <div class="grp"><div class="gl">Santé · Garmin</div><div class="recap r3">${card('Fréquence cardiaque')}${card('Body Battery')}${card('Stress')}</div></div>
      <div class="grp"><div class="gl">Énergie et pas</div><div class="recap">${card('Kcal activités')}${card('Kcal journée')}
        <div class="rc wide c-pas"><span class="ic">👣</span><span class="tx"><b>Pas</b><span>${pv}</span><div class="pbar"><i style="width:${ppct}%"></i></div></span><span class="side"><span class="gd"><i></i>Vérifiés par Garmin</span><button class="lk" data-act="toast" data-m="Ouverture de la saisie des pas">Compléter les pas</button></span></div></div></div>
    </div>`;
}
function tabSea(D){
  if(D.empty)return`<div class="empty"><b>Aucun exercice ce jour</b>Les séances enregistrées apparaîtront ici.</div>`;
  return`<div class="blk c-mus"><h4>Statistiques d'entraînement</h4><div class="stat4">${D.stats.map(([v,l])=>`<div><b>${v}</b><span>${l}</span></div>`).join('')}</div></div>
  <div class="blk c-run"><h4>Exercices réalisés<em>${D.ex.length}</em></h4>${D.ex.map(([n,rt,cf,v])=>`<div class="ex"><div class="nm"><b>${n}</b><button class="sm-b" data-act="toast" data-m="Modifier l'exercice" aria-label="Modifier ${n}">${ic('edit')}</button></div>
    <div class="sub"><span class="chip">${rt}/8 ${pips(rt)} ×${cf}</span><span>📋 Séance enregistrée</span></div><div class="val">${v}</div><button class="sm-b dg del" data-act="toast" data-m="Suppression désactivée dans la maquette">${ic('trash')}Supprimer</button></div>`).join('')}</div>
  <div class="blk c-pas"><h4>Séances d'endurance (détail)</h4>${D.endu.length?D.endu.map(e=>`<div class="endu-c"><div><b>${e.n}</b> <span class="m">${e.date} ${e.time}</span></div><span class="m">Répétitions totales <strong>${e.reps}</strong></span><span class="m">Durée <strong>${e.dur}</strong></span><button class="sm-b dg" style="margin-left:auto" data-act="toast" data-m="Suppression désactivée dans la maquette">${ic('trash')}Supprimer</button></div>`).join(''):'<div class="empty" style="padding:14px">Aucune séance d\'endurance.</div>'}</div>
  <div class="blk c-run"><h4>Activités d'endurance</h4><div class="s4g">${D.endS.map(([v,l])=>`<div><b>${v}</b><span>${l}</span></div>`).join('')}</div></div>`;
}
function tabDef(D,key){
  const f=state.defi,tot=f.s*f.r,secs=f.min*60+f.sec;
  const [,dd]=key.split('-').map(Number),mm=+key.split('-')[0];
  const dateStr=`${String(dd).padStart(2,'0')}/${String(mm+1).padStart(2,'0')}/2026`;
  const stars=n=>`<span class="stars" data-st="${n}">${[1,2,3,4,5].map(i=>`<button class="${(f.stars[n]||0)>=i?'on':''}" data-act="star" data-n="${n}" data-i="${i}" aria-label="${i} sur 5">★</button>`).join('')}</span>`;
  return`<div class="blk c-run"><h4>${ic('bolt')}Défis (ce jour)</h4>
    <div class="card2" style="border-color:color-mix(in oklab,var(--c) 45%,var(--line))">
      <h5 style="font-size:21px;color:var(--cn)">${ic('target')}Défis pompes — aujourd'hui</h5>
      <p>Enregistre ta séance (séries × reps modifiables). Tu peux aussi t'entraîner un jour « repos » et recaler le rythme.</p>
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;margin:14px 0 10px;flex-wrap:wrap"><div><b style="color:var(--cn);font-size:15px">100 pompes ${f.perWeek} fois par semaine</b><div class="tiny" style="color:var(--c)">Objectif : 5×20 (100 reps)</div></div><button class="sm-b" data-act="toast" data-m="Variations du défi">${ic('bolt')}Variations</button></div>
      <div class="form">
        <div class="card2" style="background:var(--bg)"><div style="display:flex;justify-content:space-between;gap:8px;margin-bottom:8px"><b style="color:var(--cn)">Séries × reps</b><span class="tiny">Prévu défi : 5×20 (100 reps)</span></div>
          <div class="fg f3"><div class="fld"><label for="f-s">Séries</label><input id="f-s" type="number" min="0" value="${f.s}" data-f="s"></div><div class="fld"><label for="f-r">Reps / série</label><input id="f-r" type="number" min="0" value="${f.r}" data-f="r"></div><div class="fld"><label for="f-t">Total reps</label><input id="f-t" type="number" value="${tot}" data-f="t"></div></div>
          <p class="tiny" style="margin-top:8px">Renseigne séries et reps (ex. 10×10) ou le total seul. Le total alimente le calendrier, Aujourd'hui et le Récap.</p></div>
        <div class="fg f2"><div class="fld"><label for="f-d">Date</label><input id="f-d" value="${dateStr}"></div><div class="fld"><label for="f-h">Heure</label><input id="f-h" value="21:37"></div></div>
        <div><span class="fl">Durée (minutes + secondes)</span><div class="fg f2"><div class="fld"><label for="f-m">Minutes</label><input id="f-m" type="number" min="0" value="${f.min}" data-f="min"></div><div class="fld"><label for="f-c">Secondes</label><input id="f-c" type="number" min="0" max="59" value="${f.sec}" data-f="sec"></div></div><p class="tiny" style="margin-top:6px" id="f-tot">Total : ${secs} s</p></div>
        <div class="fld"><label for="f-n">Notes</label><textarea id="f-n" placeholder="Commentaires optionnels..."></textarea></div>
        <div class="rate" style="grid-column:1/-1"><div style="grid-column:1/-1;color:var(--c);font-weight:700;display:flex;gap:8px;align-items:center">${ic('bolt')}Évaluation de la session</div>
          <div>Congestion musculaire : ${stars('cong')}</div><div>Motivation : ${stars('mot')}</div><div>Sentiment avant : ${stars('av')}</div><div>Sentiment après : ${stars('ap')}</div></div>
        <label class="chk"><input type="checkbox" data-f="recal" ${f.recal?'checked':''}>Recaler le rythme à partir de ce jour (ex. demain devient repos si tu t'entraînes aujourd'hui en 1 jour sur 2)</label>
        <button class="fold" data-act="rythm" aria-expanded="${f.rythm}"><span style="display:flex;gap:8px;align-items:center">${ic('repeat')}Changer le rythme du défi</span>${ic('chev-d')}</button>
        ${f.rythm?`<div class="fold-b">Séances par semaine <div class="seg mini">${[1,2,3,4,5].map(n=>`<button data-act="pw" data-n="${n}" aria-pressed="${f.perWeek===n}">${n}</button>`).join('')}</div></div>`:''}
        <button class="bt pri" style="display:flex;gap:8px;justify-content:center;align-items:center" data-act="save">${ic('save')}Enregistrer la séance</button>
      </div></div></div>`;
}
function tabNot(D){
  if(D.empty)return`<div class="empty"><b>Pas de note pour ce jour</b>${D.note!=null?`Note globale provisoire : ${D.note}/100 (activité Garmin seule).`:'Aucune donnée saisie.'}</div>`;
  const sub=([t,v,p],nc)=>`<div class="sub"><div class="t">${t}<span>${v}/100</span></div>${meter(v)}<p>${p}</p></div>`;
  return`<div class="nsec c-rec"><div class="hd"><h4>${ic('spark')} Note globale du jour</h4><b>${D.note}</b></div>${meter(D.note)}<p class="desc">Combine musculation, endurance, Garmin, étirements, repos et pesée si saisis. Plus vous complétez, plus la note est fiable — sans pénaliser l'absence de sommeil.</p>
    <div class="subs">${D.ng.map(sub).join('')}${D.nc.map(([t,p])=>`<div class="sub nc"><div class="t">${t}<span>NON COMPTÉ</span></div><p>${p}</p></div>`).join('')}</div></div>
  <div class="nsec c-pas"><div class="hd"><h4>${ic('spark')} Note musculation</h4><b>${D.nm[0]}</b></div>${meter(D.nm[0])}<p class="desc">${D.nm[1]}</p><div class="subs">${D.nm[2].map(sub).join('')}</div></div>`;
}
function tabXp(){
  const T=(c,s,b,p)=>`<div class="xt ${c}"><small>${s}</small><b>${b}</b><p>${p}</p></div>`;
  const ax=[['Reps pondérées',28804],['Volume chargé',8416],['Calories',14243],['Pas',4359],['Exercices cochés',19768],['Trophées endurance',18634],['Séances / circuits / GTG',125]];
  return`<div class="xp-h c-rec"><div><small>XP Sport — synthèse</small><h4>Ce que ton XP raconte vraiment</h4><p>Volume, durée, feedback, maîtrise et boards trophées — les mêmes sources que la barre XP, mises en forme pour le récap calendrier.</p></div><div class="tot"><b>103 151</b><span>XP total</span></div></div>
  <div class="xp6">${T('c-mus','Volume cumulé','105 204 kg-reps','0,04 XP/kg · plafond 12 000 · dédup. 1 exo/jour → +4 208 XP')}${T('c-pas','Temps pondéré','9h 42m','Exos en durée → +5 XP. La durée compte quand l\'effort est chronométré, pas seulement les reps.')}${T('c-run','Séances + feedback','+125 XP','Chaque séance avec retour (effort / ressenti) nourrit cette ligne — ancrée aussi dans Récap → Séances.')}${T('c-pk','Bonus complétion programme','+0 XP','Récompense la fidélité au plan (exercices cochés vs programme du jour), pas seulement le volume brut.')}${T('c-en','Moyenne XP / jour actif','296 XP','103 151 XP ÷ 349 jours calendrier avec activité XP.')}${T('c-rec','Score de maîtrise','96 008','Niveau 69 · progression maître · mérité maître. Agrégat multi-axes pour les portes de grade.')}</div>
  <div class="blk c-mus"><h4>Détail des axes de maîtrise</h4><div class="axes">${ax.map(([l,v])=>`<div><div><span>${l}</span><span>${fr(v)}</span></div><div class="meter"><i style="width:${v/28804*100}%"></i></div></div>`).join('')}</div></div>
  <div class="blk c-en"><h4>Synthèse paliers / trophées</h4><div class="pal"><b>37</b><span>paliers ·</span><b>20</b><span>trophées avec au moins un palier</span></div><p class="tiny" style="margin-top:6px">Cumul des boards course, corde, gainage et pompes — le même total que le pied de la barre XP.</p>
    <div class="board3">${T('c-pas','Board course','13 374 XP','83 km · 23 sorties')}${T('c-rec','Board corde','0 XP','Trophées corde isolés (Endurance → Corde)')}${T('c-pk','Board gainage','0 XP','Trophées gainage isolés (Endurance → Gainage)')}</div></div>`;
}
function renderPanel(){
  const el=$('#dayPanel');
  if(state.closed){el.innerHTML=`<div class="dp-body"><div class="empty"><b>Aucun jour sélectionné</b>Clique sur une case du calendrier pour voir son détail.</div></div>`;return}
  const {m,d,tab}=state,key=`${m}-${d}`,D=dayData(m,d);
  const body={res:tabRes,sea:tabSea,def:tabDef,not:tabNot,xp:tabXp}[tab](D,key);
  el.innerHTML=`<div class="dp-top"><button class="ib" data-act="day" data-n="-1" aria-label="Jour précédent">${ic('chev-l')}</button><h3>${dlabel(m,d)}</h3><button class="ib" data-act="day" data-n="1" aria-label="Jour suivant">${ic('chev-r')}</button><button class="ib" data-act="close" aria-label="Fermer">${ic('x')}</button></div>
    <div class="dp-tabs"><div class="seg" role="tablist">${TABS.map(([k,l])=>`<button role="tab" data-act="tab" data-k="${k}" aria-selected="${k===tab}">${l}</button>`).join('')}</div></div>
    <div class="dp-body">${body}</div>`;
}

/* ================= Rendu des vues ================= */
function renderMonthView(){
  const m=state.m;
  $('#mcal').innerHTML=monthCal(m).replace(/(<span class="cell blank">)/g,'$1');
  $('#jlist').innerHTML=`<span>Justifications du mois :</span>${jchips(m)||'<span style="opacity:.7">aucune</span>'}`;
  const s=monthStats(m);
  $('#mstats').hidden=!state.stats;
  $('#mstats').innerHTML=`<section class="sec c-mus">${s.mus}</section><section class="sec c-run">${s.run}</section><section class="sec c-pas">${s.pas}</section><section class="sec c-en">${s.en}</section><section class="sec c-rec">${s.rec}</section>`;
  renderPanel();
}
function renderYear(){$('#months').innerHTML=[...Array(12).keys()].map(monthCard).join('')}
function renderHeader(){
  const v=state.view;
  document.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.tab===(v==='month'?'Mois':v==='year'?'Année':'Streaks'))));
  $('#navTitle').textContent=v==='month'?`${MN[state.m]} 2026`:'2026';
  $('#navPrev').disabled=v==='month'?state.m===0:true;$('#navNext').disabled=v==='month'?state.m===11:true;
  document.documentElement.dataset.view=v;$('#cptWrap').hidden=v!=='year';
  $('#view-month').hidden=v!=='month';$('#view-year').hidden=v!=='year';
  $('#view-year').style.display=v==='year'?'flex':'none';
  $('#note').style.display=v==='streaks'?'block':'none';$('#note').textContent="La vue Streaks n'est pas encore redessinée.";
}
function setView(v){state.view=v;renderHeader();if(v==='month')renderMonthView();if(v==='year')renderYear()}
function select(m,d){state.m=m;state.d=d;state.closed=false;state.pick=false;setView('month')}

/* ================= Événements ================= */
document.querySelectorAll('[data-tab]').forEach(b=>b.addEventListener('click',()=>setView({Mois:'month','Année':'year',Streaks:'streaks'}[b.dataset.tab])));
$('#navPrev').addEventListener('click',()=>{if(state.view==='month'&&state.m>0){state.m--;state.d=Math.min(state.d,dim(state.m));state.pick=false;setView('month')}});
$('#navNext').addEventListener('click',()=>{if(state.view==='month'&&state.m<11){state.m++;state.d=Math.min(state.d,dim(state.m));state.pick=false;setView('month')}});
document.addEventListener('click',e=>{
  const cell=e.target.closest('.cell[data-key]');
  if(cell){const[m,d]=cell.dataset.key.split('-').map(Number);if(cell.classList.contains('ping'))cell.classList.remove('ping');select(m,d);
    if(state.view==='month'&&matchMedia('(max-width:1180px)').matches)$('#dayPanel').scrollIntoView({behavior:'smooth',block:'start'});return}
  const a=e.target.closest('[data-act]');
  if(a&&$('#dayPanel').contains(a)){
    const act=a.dataset.act,key=`${state.m}-${state.d}`;
    if(act==='tab'){state.tab=a.dataset.k;state.pick=false;renderPanel()}
    else if(act==='close'){state.closed=true;renderMonthView()}
    else if(act==='day'){let d=state.d+ +a.dataset.n,m=state.m;if(d<1){if(m>0){m--;d=dim(m)}else d=1}else if(d>dim(m)){if(m<11){m++;d=1}else d=dim(m)}state.m=m;state.d=d;state.pick=false;renderMonthView()}
    else if(act==='pick'){state.pick=!state.pick;renderPanel()}
    else if(act==='just'){JUST[key]=a.dataset.t;state.pick=false;renderMonthView();toast(`Jour justifié : ${JT[a.dataset.t][1]}`)}
    else if(act==='unjust'){delete JUST[key];state.pick=false;renderMonthView()}
    else if(act==='star'){const n=a.dataset.n,i=+a.dataset.i;state.defi.stars[n]=state.defi.stars[n]===i?0:i;renderPanel()}
    else if(act==='rythm'){state.defi.rythm=!state.defi.rythm;renderPanel()}
    else if(act==='pw'){state.defi.perWeek=+a.dataset.n;renderPanel()}
    else if(act==='save'){toast('Séance enregistrée (maquette)')}
    else if(act==='toast'){toast(a.dataset.m)}
    return}
  const j=e.target.closest('[data-jump]');
  if(j){const[m,d]=j.dataset.jump.split('-').map(Number);const c=document.querySelector(`#months .cell[data-key="${m}-${d}"]`);if(!c)return;
    c.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth',block:'center'});
    c.classList.remove('ping');void c.offsetWidth;c.classList.add('ping');setTimeout(()=>c.classList.remove('ping'),3000)}
});
$('#dayPanel').addEventListener('input',e=>{
  const t=e.target,f=state.defi,k=t.dataset.f;if(!k)return;
  if(k==='recal'){f.recal=t.checked;return}
  const v=Math.max(0,+t.value||0);
  if(k==='s'||k==='r'){f[k]=v;$('#f-t').value=f.s*f.r}
  else if(k==='t'){const tot=v;if(f.s>0&&tot%f.s===0)f.r=tot/f.s;$('#f-r').value=f.r}
  else{f[k]=v}
  $('#f-tot').textContent=`Total : ${f.min*60+f.sec} s`;
});

$('#cptBtn').addEventListener('click',()=>{const c=$('#cpt'),col=c.classList.toggle('collapsed');$('#cptBtn').setAttribute('aria-expanded',String(!col));$('#cptBtn span').textContent=col?'Tout voir':'Réduire'});

/* mois en cours (maquette : nous sommes le 11 décembre) */
function renderCur(){
  const m=11,td=11,S=ST[m],n=dim(m),mu=S.mus;
  let cells='';
  for(let d=1;d<=n;d++){const{lv}=tokOf(m,d),jt=JUST[`${m}-${d}`];
    cells+=`<i class="${jt?'jst':lv?'on lv'+lv:''}${d===td?' td':''}${d>td?' fu':''}" ${jt?`style="--j:${JT[jt][2]}"`:''} title="${d} décembre">${d}</i>`}
  const k=(c,ic,v,l)=>`<div class="ms ${c}"><i class="ic2"><svg class="i"><use href="#i-${ic}"/></svg></i><div><b>${v}</b><span>${l}</span></div></div>`;
  $('#curBody').innerHTML=`<div class="curg"><div class="curh"><div class="nm">Décembre 2026</div>
    <div class="pg" role="img" aria-label="Jour ${td} sur ${n}"><i style="width:${td/n*100}%"></i></div><p>Jour ${td} sur ${n} · ${Math.round(td/n*100)} % du mois écoulé</p>
    <div class="strip" aria-hidden="true">${cells}</div></div>
    <div class="curk">${k('c-rec','cal',mu.days,'Séances')}${k('c-mus','repeat',fr(mu.reps),'Reps')}${k('c-mus','target',fr(mu.kg),'Kg soulevés')}${k('c-pas','foot',fr(S.pas.tot),'Pas du mois')}
    ${k('c-run','flame','0<small>km</small>','Course')}${k('c-rec','clock',S.rec.sl,'Sommeil moyen')}${k('c-en','bolt',`${mu.bR[0]}`,`Meilleur jour · ${mu.bR[1]}`)}${k('c-rec','pulse',S.rec.rest,'Repos cochés')}</div></div>`;
}
$('#curOpen').addEventListener('click',()=>{state.m=11;state.d=11;state.closed=false;state.pick=false;setView('month')});
/* tout réduire / afficher stats / colonnes */
const monthsEl=$('#months');
function setCollapsed(card,c){card.classList.toggle('collapsed',c);const b=card.querySelector('.btn-r');b.setAttribute('aria-expanded',String(!c));b.firstElementChild.textContent=c?'Tout voir':'Réduire'}
monthsEl.addEventListener('click',e=>{const b=e.target.closest('.btn-r');if(!b)return;const card=b.closest('.month');setCollapsed(card,!card.classList.contains('collapsed'))});
$('#allBtn').addEventListener('click',()=>{const cards=[...monthsEl.querySelectorAll('.month')],c=cards.some(x=>!x.classList.contains('collapsed'));cards.forEach(x=>setCollapsed(x,c));
  $('#allBtn').querySelector('span').textContent=c?'Tout développer':'Tout réduire';$('#allBtn').querySelector('svg').style.transform=c?'rotate(180deg)':''});
function setStats(on){state.stats=on;['#statsSw','#statsSw2'].forEach(s=>$(s).setAttribute('aria-checked',String(on)));monthsEl.classList.toggle('stats-off',!on);$('#mstats').hidden=!on}
['#statsSw','#statsSw2'].forEach(s=>$(s).addEventListener('click',()=>setStats($(s).getAttribute('aria-checked')!=='true')));
const colsel=$('#colsel');
function setCols(n){monthsEl.style.setProperty('--cols',n);monthsEl.style.setProperty('--cfs',{1:14,2:13,3:12,4:11,5:10}[n]+'px');monthsEl.style.setProperty('--cg',{1:6,2:5,3:4,4:4,5:3}[n]+'px');colsel.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.n===n)))}
colsel.innerHTML=[1,2,3,4,5].map(n=>`<button data-n="${n}" aria-pressed="false">${n}</button>`).join('');
colsel.addEventListener('click',e=>{const b=e.target.closest('button');if(b)setCols(+b.dataset.n)});
setCols(4);

/* légendes + compteur */
{const h=[['o','Activités physiques'],['g','Grease the Groove'],['e','Étirements'],['m','Garmin · marche'],['s','Sommeil'],['p','Pas']].map(([k,l])=>`<span><i style="--b:var(--b-${k})"></i>${l}</span>`).join('');document.querySelectorAll('.traits-js').forEach(e=>e.innerHTML=h)}
{const h=Object.values(JT).map(([i,l,c])=>`<span style="--j:${c}">${i} ${l}</span>`).join('');document.querySelectorAll('.just-js').forEach(e=>e.innerHTML=h)}
const reps=ST.map(s=>s.mus.reps),mx=Math.max(...reps);
$('#spark').innerHTML=reps.map((v,i)=>`<i class="${v===mx?'top':''}" style="height:${Math.max(2,v/mx*100)}%" title="${MN[i]} : ${fr(v)} reps"></i>`).join('');
$('#sparkl').innerHTML=MN.map(n=>`<span>${n[0]}</span>`).join('');
const BG=[['Meilleurs jours',[['👑','1er jour'],['🥈','2e jour'],['🥉','3e jour'],['👣','pas (année)'],['🚶','pas (mois)'],['🔥','kcal'],['🏋️','volume'],['🏃','course'],['⚡','intensité']]],
 ['Meilleures semaines · pas',[['🪶','mois'],['🏔️','année'],['🌐','toujours'],['🏞️','mois + année'],['🗺️','année + toujours'],['💎','les trois']]],
 ['Meilleures semaines · reps',[['🥊','mois'],['💪','année'],['🦁','toujours'],['🏅','mois + année'],['🏆','année + toujours'],['💎','les trois']]]];
$('#badges').innerHTML=BG.map(([t,a])=>`<div class="bgrp"><p>${t}</p><div class="chips">${a.map(([g,l])=>`<span title="${t} · ${l}"><i>${g}</i>${l}</span>`).join('')}</div></div>`).join('');
const W7=[['lun.',10],['mar.',0],['mer.',0],['jeu.',0],['ven.',0],['sam.',7],['dim.',0]];
$('#w7').innerHTML=W7.map(([d,v])=>`<div>${v?`<span class="v">${v}</span><i class="b heat lv${Math.max(1,Math.round(v/10*6)+1)}" style="height:${v/10*100}px"></i>`:`<i class="b z"></i>`}</div>`).join('');
$('#w7l').innerHTML=W7.map(([d,v])=>`<span>${d}<br><b style="color:${v?'var(--cn)':'var(--cd)'};font-weight:${v?700:500}">${v}</b></span>`).join('');

/* accent */
$('#hues').innerHTML=THEMES.map((t,i)=>`<button style="--h:oklch(.75 .16 ${t.H})" data-i="${i}" aria-label="Accent ${t.n}" title="${t.n}" aria-pressed="false"></button>`).join('');
$('#hues').addEventListener('click',e=>{const b=e.target.closest('button');if(b)applyTheme(+b.dataset.i)});
const q=new URLSearchParams(location.search);
renderCur();applyTheme(0);renderHeader();renderMonthView();renderYear();
</script>
</body></html>
