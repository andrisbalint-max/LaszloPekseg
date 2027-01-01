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
  // Telefonon a belépés után is látszik, ha nem a telepített app, hanem a böngésző nyitotta meg
  const onallo = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  $('telepit').hidden = onallo;
  $('sajat').hidden = onallo || self !== top || !matchMedia('(pointer: coarse)').matches;
  $('s-lepes').textContent = apple
    ? 'Töröld a régi ikont, majd Safariban nyomd meg a Megosztás gombot, és válaszd a „Főképernyőhöz adás” pontot. Ha van webapp kapcsoló, maradjon bekapcsolva. Ezután az új ikonról nyisd meg.'
    : 'Töröld a régi ikont, majd a Chrome menüjében válaszd a „Telepítés” vagy a „Hozzáadás a kezdőképernyőhöz” pontot. Ezután az új ikonról nyisd meg.';
  let kero; const gombok = [$('t-gomb'), $('s-gomb')];
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); kero = e; gombok.forEach(g => { g.hidden = false; }); $('s-lepes').textContent = 'Töröld a régi ikont, nyomd meg a Telepítés gombot, majd az új ikonról nyisd meg.'; });
  gombok.forEach(g => g.addEventListener('click', async () => { if (!kero) return; kero.prompt(); await kero.userChoice; kero = null; gombok.forEach(x => { x.hidden = true; }); }));
  addEventListener('appinstalled', () => { $('telepit').hidden = true; $('sajat').hidden = true; });
  if (self === top && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
