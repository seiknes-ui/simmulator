// Lager kursdata.json fra index.html: stasjonene, labene, fagstoffet og spørsmålene.
// Undervisningsmodusen i Taktlinja (okt.html) leser fila fra GitHub Pages, så kurset bare finnes ett sted.
//
// Bruk (fra rota av repoet):
//   node adr-kurs/verktoy/kursdata.mjs
// Kjør skriptet etter hver endring av spørsmål, fagstoff, stasjoner eller labber, og etter bokreferanser.py.
import { readFileSync, writeFileSync } from 'node:fs';
import vm from 'node:vm';

const dir = new URL('../', import.meta.url);
const html = readFileSync(new URL('index.html', dir), 'utf8');
const m = html.match(/<script>([\s\S]*?)<\/script>/);
if (!m) throw new Error('Fant ikke skriptet i index.html');

// Siden kjøres uten nettleser: alt som har med DOM og lagring å gjøre, svelges av en stubb.
const stub = new Proxy(function () {}, {
  get: (t, k) => k === Symbol.toPrimitive ? () => '' : k === 'length' ? 0 : stub,
  set: () => true,
  apply: () => stub,
  construct: () => stub,
});
const ctx = vm.createContext({
  document: stub, window: {}, localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
  location: { hash: '' }, addEventListener() {}, setTimeout() {}, clearTimeout() {}, setInterval() {}, clearInterval() {},
  requestAnimationFrame() {}, matchMedia: () => ({ matches: false, addEventListener() {} }), navigator: {},
  console,
});
vm.runInContext(m[1], ctx, { filename: 'index.html' });

const data = vm.runInContext(`({
  emner: EMNER,
  stasjoner: STATIONS.map(s => ({ id: s.id, n: ST[s.id].n, dag: s.day, tittel: s.title, emner: s.emner, beskrivelse: s.desc, labs: s.labs, kapitler: s.kap })),
  labs: Object.fromEntries(Object.entries(LABS).map(([id, l]) => [id, { navn: l.name, beskrivelse: l.desc }])),
  // Tittel og punkter er HTML: {1.1}-plassholderne er byttet ut med kapittel og sidetall. Bilde er SVG.
  fagstoff: FACTS.map(f => ({ st: f.st, em: f.em, tittel: fillBok(f.title), punkter: f.pts.map(fillBok), bilde: f.img ? f.img() : '' })),
  sporsmal: QS.map(q => ({
    id: q.id, st: q.st, em: q.em, kilde: q.src, sporsmal: q.q, alternativer: q.o, forklaring: q.ex || '',
    malgruppe: q.aud || '', oppslag: !!q.opp, utenforBoka: UTENFOR_BOKA[q.q] || '',
    bok: bokRefs(q.src).map(r => ({ tekst: r.t, side: r.p }))
  }))
})`, ctx);

for (const q of data.sporsmal) if (q.alternativer.length < 2) throw new Error('Spørsmålet har for få alternativer: ' + q.sporsmal);
data.laget = new Date().toISOString().slice(0, 10);

writeFileSync(new URL('kursdata.json', dir), JSON.stringify(data) + '\n');
console.log(`adr-kurs/kursdata.json: ${data.stasjoner.length} stasjoner, ${data.fagstoff.length} fagkort, ${data.sporsmal.length} spørsmål, ${Object.keys(data.labs).length} labber`);
