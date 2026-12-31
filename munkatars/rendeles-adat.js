// Előrendelés: beállítások és tárolás. A rendelési oldal és az admin is ezt használja.
const beallitas = {
  hatarido: 13,        // eddig az óráig (budapesti idő) lehet másnapra rendelni
  napokElore: 14,      // ennyi naptári napra előre lehet rendelni. Egyeztetendő.
  idokapuPerc: 120,
  maxDarab: 50,
  // nyitvatartás percben, 0 = vasárnap … 6 = szombat
  nyitva: { 1: [360, 1080], 2: [360, 1080], 3: [360, 1080], 4: [360, 1080], 5: [360, 1080], 6: [390, 720] },
  // ezeken a napokon nincs átvétel (2027 munkaszüneti napjai). Egyeztetendő.
  zarva: ['2027-01-01', '2027-03-15', '2027-03-26', '2027-03-29', '2027-05-01', '2027-05-17', '2027-08-20', '2027-10-23', '2027-11-01', '2027-12-25', '2027-12-26'],
};

const nap = {
  datum: iso => new Date(iso + 'T12:00:00Z'),
  plusz: (iso, n) => { const d = nap.datum(iso); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); },
  het: iso => nap.datum(iso).getUTCDay(),
  most: () => {
    const r = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Budapest', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).map(x => [x.type, x.value]));
    return { ma: `${r.year}-${r.month}-${r.day}`, ora: +r.hour };
  },
  ir: (iso, o) => new Intl.DateTimeFormat('hu-HU', { timeZone: 'UTC', ...o }).format(nap.datum(iso)),
  hosszu: iso => nap.ir(iso, { month: 'long', day: 'numeric', weekday: 'long' }),
};
const idopont = p => `${Math.floor(p / 60)}:${String(p % 60).padStart(2, '0')}`;

// A választható átvételi napok: legkorábban másnap, zárt nap nélkül
function atveteliNapok({ ma, ora } = nap.most()) {
  const ki = [];
  for (let i = ora < beallitas.hatarido ? 1 : 2; i <= beallitas.napokElore; i++) {
    const d = nap.plusz(ma, i);
    if (beallitas.nyitva[nap.het(d)] && !beallitas.zarva.includes(d)) ki.push(d);
  }
  return ki;
}
// 2 órás időkapuk a nyitvatartáson belül; szombaton az utolsó rövidebb, mert délben zárunk
function idokapuk(iso) {
  const ny = beallitas.nyitva[nap.het(iso)], ki = [];
  if (ny) for (let p = ny[0]; p < ny[1]; p += beallitas.idokapuPerc) ki.push(`${idopont(p)}–${idopont(Math.min(p + beallitas.idokapuPerc, ny[1]))}`);
  return ki;
}
// 06 30…, 0036…, +36… és 30… is jó; az eredmény +36301234567 alakú, hibás számnál null
function telefon(s) {
  let t = s.replace(/[\s\-/().]/g, '');
  t = t.replace(/^(\+36|0036|06)/, '');
  return /^(1\d{7}|(20|30|31|50|70)\d{7}|[2-9]\d{7})$/.test(t) ? '+36' + t : null;
}
const telefonIr = t => t.replace(/^\+36(1|\d\d)(\d{3})(\d+)$/, '+36 $1 $2 $3');

// Belépett munkatárs: a jegy lejárat előtt magától megújul, kilépéskor törlődik.
const belepve = (() => {
  const K = 'laszlo-belepes', hely = [localStorage, sessionStorage]; let j = null, uj = null;
  const olvas = () => { for (const h of hely) try { const x = JSON.parse(h.getItem(K)); if (x) return x; } catch {} return null; };
  const tesz = (v, marad) => { j = { jegy: v.access_token, meg: v.refresh_token, vege: Date.now() + v.expires_in * 1000, marad }; try { hely[marad ? 0 : 1].setItem(K, JSON.stringify(j)); } catch {} };
  const torol = () => { j = null; for (const h of hely) try { h.removeItem(K); } catch {} };
  const kerJegy = async () => {
    j = olvas() || j; if (!j) throw Object.assign(new Error('Nincs belépve'), { allapot: 401 });
    if (j.vege - Date.now() > 60000) return j.jegy;
    uj ||= hivas('/auth/v1/token?grant_type=refresh_token', { metodus: 'POST', test: { refresh_token: j.meg } }).then(v => tesz(v, j.marad)).finally(() => { uj = null; });
    try { await uj; } catch (h) { if (h.allapot >= 400 && h.allapot < 500 && h.allapot !== 429) h.allapot = 401; throw h; }
    return j.jegy;
  };
  return {
    van: () => !!olvas(), torol,
    async be(email, jelszo, marad) {
      tesz(await hivas('/auth/v1/token?grant_type=password', { metodus: 'POST', test: { email, password: jelszo } }), marad);
      if (await this.hiv('/rest/v1/rpc/munkatars', { metodus: 'POST', test: {} }) !== true) { await this.ki(); throw Object.assign(new Error('Nem munkatárs'), { allapot: 403 }); }
    },
    async ki() { const t = j?.jegy || olvas()?.jegy; torol(); if (t) await hivas('/auth/v1/logout?scope=local', { metodus: 'POST', jegy: t }).catch(() => {}); },
    async hiv(ut, o) { return hivas(ut, { ...o, jegy: await kerJegy() }); },
  };
})();

// Kapcsolattal az adatbázisból dolgozik, nélküle (vázlat) mintaadatokkal, az állapotok csak a böngészőben maradnak.
const tarolo = kapcsolat.url ? {
  async lista() {
    const ki = [], tol = nap.plusz(nap.most().ma, -365);
    for (let i = 0; ; i += 1000) {
      const l = await belepve.hiv(`/rest/v1/rendelesek?select=id,nev,tel,nap,ido,tetelek,allapot&nap=gte.${tol}&order=nap,id&limit=1000&offset=${i}`);
      ki.push(...l); if (l.length < 1000) return ki.map(r => ({ ...r, id: String(r.id) }));
    }
  },
  async allapot(id, uj) {
    const l = await belepve.hiv(`/rest/v1/rendelesek?id=eq.${+id}&select=id`, { metodus: 'PATCH', test: { allapot: uj }, fejlec: { Prefer: 'return=representation' } });
    if (l.length !== 1) throw new Error('Nem módosult');
  },
} : (() => {
  const K = 'vazlat-allapotok'; let mem = {};
  const olvas = () => { try { return JSON.parse(localStorage.getItem(K)) || {}; } catch { return mem; } };
  return {
    async lista(minta) { const a = olvas(); return minta.map(r => ({ ...r, allapot: a[r.id] || r.allapot })); },
    async allapot(id, uj) { mem = { ...olvas(), [id]: uj }; try { localStorage.setItem(K, JSON.stringify(mem)); } catch {} },
  };
})();
const tartalom = { termekek: () => fetch('data/termekek.json').then(r => r.json()) };
const seged = {
  esc: s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`),
  ft: n => String(n).replace(/\B(?=(\d{3})+$)/g, '\u00a0') + '\u00a0Ft',
  kulcs: t => `${t.kategoria}-${t.sorrend}`,
};
