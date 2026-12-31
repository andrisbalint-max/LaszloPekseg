// Rendelések és vendégek. A mintarendelések kitaláltak.
const adminIndul = (() => {
  const { esc, ft } = seged, $ = id => document.getElementById(id);
  const ALL = { uj: 'Új', kesz: 'Összekészítve', atvett: 'Átvették' };
  const KAT = new Map(), figura = n => `<svg class="fig" viewBox="-104 -72 208 140" aria-hidden="true"><use href="#i-${esc(KAT.get(n) || 'sos')}"/></svg>`;
  let rend = [], ful = 'rendelesek', valasztott = '', keres = '';
  const ertek = r => r.tetelek.reduce((a, t) => a + t.db * t.ar, 0);

  // Mintaadatok: nem létező vendégek és telefonszámok, a dátumok a mai naphoz igazodnak
  const minta = termekek => {
    const t = (n, db) => { const x = termekek.find(y => y.nev === n); return { nev: x.nev, kiszereles: x.kiszereles || '', db, ar: x.ar_ft }; };
    const { ma } = nap.most(), elore = atveteliNapok({ ma, ora: 0 }), hatra = [];
    for (let i = 1; hatra.length < 3; i++) { const d = nap.plusz(ma, -i); if (beallitas.nyitva[nap.het(d)] && !beallitas.zarva.includes(d)) hatra.push(d); }
    const v = { A: ['Minta Anna', '+36200000001'], B: ['Minta Béla', '+36300000002'], C: ['Minta Csilla', '+36700000003'], D: ['Minta Dénes', '+36200000004'], E: ['Minta Erika', '+36300000005'] };
    return [
      ['A', elore[0], 0, [['Vadkovászos kenyér', 1], ['Kiskifli', 6]]], ['B', elore[0], 1, [['Kakaós csiga', 4], ['Sajtos pogácsa', 10]]],
      ['C', elore[0], 1, [['Vadkovászos kenyér', 2], ['Túróstáska', 3]]], ['D', elore[0], 2, [['Mignon', 12], ['Linzer', 8]]],
      ['E', elore[1], 0, [['Foszlós kalács', 1], ['Fánk', 6]]], ['A', elore[1], 1, [['Pilisi pityókás kenyér', 1], ['Sós perec', 4]]],
      ['B', elore[2], 0, [['Kiskifli', 20], ['Puhacipó', 2]]],
      ['A', hatra[0], 1, [['Vadkovászos kenyér', 1], ['Kakaós csiga', 2]], 'atvett'], ['C', hatra[1], 0, [['Rétes', 5]], 'atvett'], ['A', hatra[2], 0, [['Vadkovászos kenyér', 1]], 'atvett'],
    ].map(([k, d, i, l, a], n) => ({ id: 'M' + (n + 1), nev: v[k][0], tel: v[k][1], nap: d, ido: idokapuk(d)[i], tetelek: l.map(x => t(...x)), allapot: a || 'uj' }));
  };
  const tetelSor = t => `<li>${t.db} × ${esc(t.nev)}${t.kiszereles ? ` <small>${esc(t.kiszereles)}</small>` : ''}</li>`;

  const rendelesek = () => {
    if (!rend.length) return '<p class="ures">Még nincs rendelés. Amint valaki rendel a weboldalon, itt jelenik meg.</p>';
    const { ma } = nap.most(), napok = [...new Set(rend.map(r => r.nap))].sort();
    if (!napok.includes(valasztott)) valasztott = napok.find(d => d > ma) || napok.at(-1);
    const l = rend.filter(r => r.nap === valasztott), sut = new Map();
    for (const r of l) for (const t of r.tetelek) { const k = t.nev + (t.kiszereles ? ` (${t.kiszereles})` : ''); const e = sut.get(k) || { nev: t.nev, db: 0 }; e.db += t.db; sut.set(k, e); }
    const kapuk = [...new Set([...idokapuk(valasztott), ...l.map(r => r.ido)])].filter(i => l.some(r => r.ido === i));
    return `<div class="napsor" role="group" aria-label="Átvételi nap">${napok.map(d => `<button type="button" data-nap="${d}" aria-pressed="${d === valasztott}"${d < ma ? ' class="mult"' : ''}><b>${esc(nap.ir(d, { month: 'short', day: 'numeric' }))}</b>${d === ma ? 'ma' : d === nap.plusz(ma, 1) ? 'holnap' : esc(nap.ir(d, { weekday: 'long' }))}<i>${rend.filter(r => r.nap === d).length} rendelés</i></button>`).join('')}</div>
    <div class="naplap"><div>${kapuk.map(i => `<section><h3>${esc(i)}</h3>${l.filter(r => r.ido === i).map(r => `<article class="${r.allapot}"><header>${figura(r.tetelek[0].nev)}<b>${esc(r.nev)}</b><small>${esc(r.id)}</small></header><a href="tel:${esc(r.tel)}">${esc(telefonIr(r.tel))}</a><ul>${r.tetelek.map(tetelSor).join('')}</ul><p>Fizet: <b>${ft(ertek(r))}</b></p>
      <div class="all" role="group" aria-label="${esc(r.nev)} rendelésének állapota">${Object.entries(ALL).map(([k, s]) => `<button type="button" data-id="${esc(r.id)}" data-a="${k}" aria-pressed="${r.allapot === k}">${s}</button>`).join('')}</div></article>`).join('')}</section>`).join('')}</div>
    <aside><h3>Ennyit kell készíteni</h3><ul>${[...sut].sort((a, b) => b[1].db - a[1].db).map(([k, e]) => `<li>${figura(e.nev)}<span>${esc(k)}</span><b>${e.db} db</b></li>`).join('')}</ul></aside></div>`;
  };

  // Vendéglista: a telefonszám azonosítja a vendéget, a név a legutóbbi rendelésből jön
  const vendegek = () => {
    const m = new Map();
    for (const r of [...rend].sort((a, b) => a.nap.localeCompare(b.nap))) { const v = m.get(r.tel) || { tel: r.tel, nevek: new Set(), r: [] }; v.nev = r.nev; v.nevek.add(r.nev); v.r.push(r); m.set(r.tel, v); }
    const q = keres.toLowerCase(), qt = keres.replace(/\D/g, '').replace(/^(06|36)/, '');
    const l = [...m.values()].filter(v => !q || [...v.nevek].some(n => n.toLowerCase().includes(q)) || (qt && v.tel.includes(qt))).sort((a, b) => a.nev.localeCompare(b.nev, 'hu'));
    return l.length ? l.map(v => `<details><summary><i class="kezdo" aria-hidden="true">${esc(v.nev.split(' ').map(x => x[0]).join('').slice(0, 2))}</i><b>${esc(v.nev)}</b><span>${esc(telefonIr(v.tel))}</span><span>${v.r.length} rendelés</span><span>${ft(v.r.reduce((a, r) => a + ertek(r), 0))}</span></summary>${v.nevek.size > 1 ? `<p>Más néven is rendelt: ${esc([...v.nevek].filter(n => n !== v.nev).join(', '))}</p>` : ''}
      <ul>${[...v.r].reverse().map(r => `<li><b>${esc(nap.hosszu(r.nap))}, ${esc(r.ido)}</b> <em>${ALL[r.allapot]}</em><br>${r.tetelek.map(t => `${t.db} × ${esc(t.nev)}`).join(', ')}</li>`).join('')}</ul></details>`).join('') : '<p>Nincs ilyen vendég.</p>';
  };
  // Fejléc: köszönés napszak szerint, a kiválasztott nap számai és a haladás
  const fejlec = () => {
    const o = nap.most().ora; $('u-koszon').textContent = o < 10 && o > 3 ? 'Jó reggelt!' : o < 18 && o > 3 ? 'Szép napot!' : 'Szép estét!';
    const szam = l => $('u-szam').innerHTML = l.map(([a, b]) => `<li><b>${a}</b>${b}</li>`).join('');
    if (ful === 'vendegek') {
      $('u-cim').textContent = 'Vendégeink'; $('u-halad').innerHTML = '';
      return szam([[new Set(rend.map(r => r.tel)).size, 'vendég'], [rend.length, 'rendelés'], [ft(rend.reduce((a, r) => a + ertek(r), 0)), 'összesen']]);
    }
    const l = rend.filter(r => r.nap === valasztott), k = l.filter(r => r.allapot !== 'uj').length;
    $('u-cim').textContent = l.length ? nap.hosszu(valasztott) : 'Rendelések';
    szam([[l.length, 'rendelés'], [l.reduce((a, r) => a + r.tetelek.reduce((x, t) => x + t.db, 0), 0), 'darab'], [ft(l.reduce((a, r) => a + ertek(r), 0)), 'összesen']]);
    $('u-halad').innerHTML = !l.length ? '' : `<div class="sin" aria-hidden="true"><i style="width:${l.length ? k / l.length * 100 : 0}%"></i></div><p>${k === l.length ? 'Minden rendelés össze van készítve. Szép munka!' : `${l.length} rendelésből ${k} van összekészítve`}</p>`;
    $('u-halad').classList.toggle('mind', k === l.length);
  };
  const rajz = () => {
    for (const b of $('a-fulek').children) b.setAttribute('aria-pressed', b.dataset.ful === ful);
    $('a-tart').innerHTML = ful === 'rendelesek' ? rendelesek() : `<label class="keres">Keresés név vagy telefonszám alapján<input id="a-keres" type="search" autocomplete="off"></label><div class="vendegek" id="a-vend">${vendegek()}</div>`;
    fejlec();
    const v = $('a-tart').querySelector('.napsor [aria-pressed=true]'); if (v) v.parentNode.scrollLeft = v.offsetLeft - v.parentNode.offsetLeft - 20;
    if (ful === 'vendegek') { $('a-keres').value = keres; $('a-keres').oninput = e => { keres = e.target.value.trim(); $('a-vend').innerHTML = vendegek(); }; }
  };
  const hiba = s => { $('a-hiba').textContent = s; $('a-hiba').hidden = !s; };
  const kezel = h => { if (h.allapot === 401) { belepve.torol(); dispatchEvent(new Event('kileptetve')); } else hiba('Most nem érhető el az adatbázis. Ellenőrizd az internetkapcsolatot, a lista magától újra próbálkozik.'); };
  const tolt = async () => {
    if (!KAT.size || !kapcsolat.url) { const { termekek } = await tartalom.termekek(); for (const t of termekek) KAT.set(t.nev, t.kategoria); if (!kapcsolat.url) { rend = await tarolo.lista(minta(termekek)); return rajz(); } }
    const l = await tarolo.lista(); hiba('');
    if (kesz && JSON.stringify(l) === JSON.stringify(rend)) return;
    rend = l; kesz = true;
    // frissítéskor a görgetés, a keresés és a fókusz a helyén marad
    if (ful === 'vendegek' && $('a-vend')) { $('a-vend').innerHTML = vendegek(); fejlec(); return; }
    const f = document.activeElement?.dataset || {}, y = scrollY, sor = f.nap ? `[data-nap="${f.nap}"]` : f.id ? `[data-id="${f.id}"][data-a="${f.a}"]` : '';
    rajz(); scrollTo({ top: y, behavior: 'instant' }); if (sor) $('a-tart').querySelector(sor)?.focus({ preventScroll: true });
  };
  let kesz = false, fut = false;
  const frissit = async () => { if (fut) return; fut = true; try { await tolt(); } catch (h) { kezel(h); } fut = false; };
  if (kapcsolat.url) {
    const lat = () => { if (!document.hidden && !$('app').hidden) frissit(); };
    setInterval(lat, 30000); document.addEventListener('visibilitychange', lat); addEventListener('online', lat);
    navigator.serviceWorker?.addEventListener('message', lat);
    addEventListener('kileptetve', () => { rend = []; kesz = false; keres = ''; valasztott = ''; hiba(''); });
  }
  $('a-fulek').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { ful = b.dataset.ful; rajz(); } });
  $('a-tart').addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.nap) { valasztott = b.dataset.nap; rajz(); $('a-tart').querySelector(`[data-nap="${valasztott}"]`).focus(); }
    if (b.dataset.a) { const { id, a } = b.dataset; try { await tarolo.allapot(id, a); hiba(''); } catch (h) { h.allapot === 401 ? kezel(h) : hiba('Az állapotot nem sikerült menteni. Próbáld újra!'); return; }
      const r = rend.find(r => r.id === id); if (!r) return; r.allapot = a; const y = scrollY; rajz(); scrollTo({ top: y, behavior: 'instant' }); $('a-tart').querySelector(`[data-id="${id}"][data-a="${a}"]`).focus({ preventScroll: true }); }
  });
  return () => kapcsolat.url ? frissit() : tolt().catch(() => { $('a-tart').textContent = 'A rendelések most nem tölthetők be. Ellenőrizd az internetkapcsolatot.'; });
})();

// A malom vitorlái lassan forognak; kattintásra megállnak, és csökkentett mozgásnál el sem indulnak.
for (const gomb of document.querySelectorAll('.malomgomb')) {
  const ir = (k, d) => gomb.querySelectorAll(`[data-m=${k}]`).forEach(e => e.setAttribute('d', d)), kor = 4200;
  let all = matchMedia('(prefers-reduced-motion: reduce)').matches, lat = true, t = 0, elozo = 0, fut = false;
  const kep = most => {
    if (all || !lat) { fut = false; return; }
    if (elozo && most - elozo < 30) { requestAnimationFrame(kep); return; }
    t = (t + Math.min(most - (elozo || most), 50) / kor) % 1; elozo = most;
    const m = malom(t); for (const k of 'vrhb') ir(k, m[k]);
    requestAnimationFrame(kep);
  };
  const indul = () => { gomb.setAttribute('aria-pressed', all); if (!fut) { fut = true; elozo = 0; requestAnimationFrame(kep); } };
  gomb.addEventListener('click', () => { all = !all; indul(); });
  new IntersectionObserver(([e]) => { lat = e.isIntersecting; if (lat) indul(); }).observe(gomb);
}
