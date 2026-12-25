'use strict';
// Felles kursmotor for YSK: fagkort (fag) og spørsmål med kilde (qs). Første alternativ i o er riktig og stokkes ved visning.
function yskKurs({ id, mal, fag: FAG, qs: QS }) {
const $ = s => document.querySelector(s), esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const KEY = 'ysk-' + id + '-v1', KRAV = .85;
function stokk(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function kv(h, d) { try { if (window.Kvalitet) Kvalitet.logg('ysk', h, d); } catch (e) {} }
function best(v) { try { if (v != null) localStorage.setItem(KEY, v); return +localStorage.getItem(KEY) || 0; } catch (e) { return 0; } }

$('#fag').innerHTML = FAG.map(f => `<article class="kort${f.nytt ? ' nytt' : ''}${f.bred ? ' bred' : ''}${f.bilde ? ' med-bilde' : ''}">${f.bilde ? `<img src="${f.bilde[0]}" alt="${f.bilde[1]}" width="${f.bilde[2]}" height="${f.bilde[3]}" loading="lazy">` : ''}<div><h3>${f.t}</h3><ul>${f.p.map(p => `<li>${p}</li>`).join('')}</ul><p class="src">${f.k}</p></div></article>`).join('');

let kjor;
function forside() {
  const b = best();
  $('#quiz').innerHTML = `<p class="sp">${b ? `Beste resultat: ${b} av ${QS.length}.` : 'Klar? Du får forklaring og kilde etter hvert svar.'}</p><button class="btn" id="start">${b ? 'Prøv igjen' : 'Start'}</button>`;
  $('#start').onclick = () => start(QS, true);
}
function start(sett, full) { kjor = { qs: stokk(sett), i: 0, feil: [], full }; if (full) kv('start', { k: id + '-kurs' }); vis(); }
function vis() {
  const q = kjor.qs[kjor.i], alt = stokk(q.o.map((t, i) => ({ t, r: i === 0 })));
  $('#quiz').innerHTML = `<p class="nr">Spørsmål ${kjor.i + 1} av ${kjor.qs.length}</p><p class="sp" tabindex="-1">${esc(q.q)}</p><div class="alts">${alt.map((a, i) => `<button class="alt" data-i="${i}">${esc(a.t)}</button>`).join('')}</div><div aria-live="polite" id="fb"></div>`;
  $('.sp').focus({ preventScroll: true });
  document.querySelectorAll('.alt').forEach(b => b.onclick = () => svar(q, alt, +b.dataset.i));
}
function svar(q, alt, n) {
  const ok = alt[n].r, siste = kjor.i === kjor.qs.length - 1;
  if (!ok) kjor.feil.push(q);
  kv(ok ? 'riktig' : 'feil', { k: q.id, t: q.q, a: ok ? '' : alt[n].t, m: q.m || mal });
  document.querySelectorAll('.alt').forEach((b, i) => {
    b.disabled = true;
    if (alt[i].r) { b.classList.add('r'); b.insertAdjacentHTML('afterbegin', '<b>✓ Riktig svar</b>'); }
    else if (i === n) { b.classList.add('f'); b.insertAdjacentHTML('afterbegin', '<b>✗ Ditt svar</b>'); }
  });
  $('#fb').innerHTML = `<div class="fb"><p class="dom">${ok ? 'Riktig.' : 'Ikke riktig.'}</p><p>${esc(q.f)}</p><blockquote>«${esc(q.c)}»</blockquote><p class="k">${esc(q.k)}</p><button class="btn" id="neste">${siste ? 'Se resultatet' : 'Neste spørsmål'}</button></div>`;
  $('#neste').onclick = () => { if (siste) resultat(); else { kjor.i++; vis(); $('#quiz').scrollIntoView({ block: 'start' }); } };
  $('#neste').focus({ preventScroll: true });
}
function resultat() {
  const n = kjor.qs.length, r = n - kjor.feil.length, ok = r / n >= KRAV;
  if (kjor.full) { if (r > best()) best(r); kv('fullfort', { k: id + '-kurs', a: r + ' av ' + n }); }
  $('#quiz').innerHTML = `<p class="res" tabindex="-1">${r} av ${n} riktige</p><p>${!kjor.full ? (kjor.feil.length ? 'Noen sitter ikke ennå. Les kortene over og prøv igjen.' : 'Nå kan du dem også.') : ok ? 'Over 85 prosent. Det holder til bestått på en slik prøve.' : `Du trenger ${Math.ceil(n * KRAV)} riktige for å komme over 85 prosent. Øv på dem du bommet på.`}</p><div class="rad">${kjor.feil.length ? '<button class="btn" id="ov">Øv på feilene</button>' : ''}<button class="btn lys" id="om">Ta alle på nytt</button></div>`;
  $('.res').focus({ preventScroll: true });
  const f = kjor.feil; if (f.length) $('#ov').onclick = () => start(f, false);
  $('#om').onclick = () => start(QS, true);
}
forside();
}
