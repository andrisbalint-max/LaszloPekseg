// Belépés: bekötött adatbázisnál a Supabase Auth ellenőriz, és a rendeléseket az adatbázis csak a
// felvett munkatársaknak adja ki (RLS). Regisztrálni nem lehet. Kapcsolat nélkül ez csak vázlat.
(() => {
  const $ = id => document.getElementById(id), K = 'vazlat-belepve';
  const tar = f => { try { return f(); } catch { return null; } };
  const mutat = be => { $('belepo').hidden = be; $('app').hidden = !be; scrollTo(0, 0); if (be) { adminIndul(); ertesites.indul(); } else $('a-tart').textContent = ''; };
  const gomb = $('b-urlap').querySelector('.btn');
  if (kapcsolat.url) {
    for (const x of ['b-vazlat', 'a-vazlat', 't-vazlat']) $(x).remove();
    for (const x of ['b-email', 'b-jelszo']) { $(x).value = ''; $(x).readOnly = false; }
    const uzen = s => { $('b-hiba').textContent = s; $('b-hiba').hidden = !s; };
    $('b-urlap').addEventListener('submit', async e => {
      e.preventDefault(); gomb.disabled = true; uzen('');
      try { await belepve.be($('b-email').value.trim(), $('b-jelszo').value, $('b-marad').checked); $('b-jelszo').value = ''; mutat(true); }
      catch (h) { belepve.torol(); uzen(h.allapot === 400 ? 'Hibás e-mail-cím vagy jelszó.' : h.allapot === 403 ? 'Ennek a fióknak nincs hozzáférése a rendelésekhez.' : h.allapot === 429 ? 'Túl sok próbálkozás. Várj egy kicsit!' : 'Most nem sikerült a belépés. Ellenőrizd az internetkapcsolatot!'); }
      gomb.disabled = false;
    });
    $('ki').addEventListener('click', async () => { await Promise.race([ertesites.ki(), new Promise(r => setTimeout(r, 3000))]).catch(() => {}); belepve.ki(); dispatchEvent(new Event('kileptetve')); });
    addEventListener('kileptetve', () => { mutat(false); $('b-email').focus(); });
    mutat(belepve.van());
  } else {
    $('b-urlap').addEventListener('submit', e => { e.preventDefault(); tar(() => ($('b-marad').checked ? localStorage : sessionStorage).setItem(K, '1')); mutat(true); });
    $('ki').addEventListener('click', () => { tar(() => { localStorage.removeItem(K); sessionStorage.removeItem(K); }); mutat(false); $('b-urlap').querySelector('.btn').focus(); });
    mutat(!!tar(() => localStorage.getItem(K) || sessionStorage.getItem(K)));
  }

  // Telepítés: csak saját címen, önálló oldalként működik, beágyazott előnézetben nem
  if (matchMedia('(display-mode: standalone)').matches || navigator.standalone) $('telepit').hidden = true;
  let kero; const g = $('t-gomb');
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); kero = e; g.hidden = false; });
  g.addEventListener('click', async () => { if (!kero) return; kero.prompt(); await kero.userChoice; kero = null; g.hidden = true; });
  addEventListener('appinstalled', () => { $('telepit').hidden = true; });
  if (self === top && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
