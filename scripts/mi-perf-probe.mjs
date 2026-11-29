/**
 * Sonde de performance MI — à lancer dans la console navigateur après chargement.
 * Copie le bloc `probe()` dans DevTools sur l’onglet Intelligence.
 * Les résultats doivent être collés dans le rapport (ne pas inventer de chiffres).
 */
export function probeBrowserSnippet() {
  return `
(() => {
  const marks = [];
  const mem = () => performance.memory
    ? { usedMB: +(performance.memory.usedJSHeapSize/1e6).toFixed(1),
        totalMB: +(performance.memory.totalJSHeapSize/1e6).toFixed(1) }
    : null;
  const mark = (name) => {
    const t = performance.now();
    marks.push({ name, t: +t.toFixed(1), mem: mem() });
    performance.mark('mi-' + name);
  };
  mark('probe-start');
  const long = [];
  const obs = new PerformanceObserver((list) => {
    for (const e of list.getEntries()) {
      if (e.duration > 50) long.push({ name: e.name, duration: +e.duration.toFixed(1) });
    }
  });
  try { obs.observe({ type: 'longtask', buffered: true }); } catch (_) {}
  window.__miPerf = {
    mark,
    flush() {
      mark('probe-flush');
      const out = { marks, longTasks: long.slice(-20), href: location.href, at: new Date().toISOString() };
      console.table(marks);
      console.log(JSON.stringify(out, null, 2));
      return out;
    }
  };
  console.log('MI probe prêt — window.__miPerf.mark("accueil") puis .flush()');
})();
`.trim();
}

console.log(probeBrowserSnippet());
