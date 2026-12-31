// Push értesítés új rendelésről. Csak a munkatárs kérésére kapcsol be, kilépéskor ezen a készüléken megszűnik.
const ertesites = (() => {
  const $ = id => document.getElementById(id), van = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  const ios = /iPhone|iPad/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const fv = t => belepve.hiv('/functions/v1/smooth-processor', { metodus: 'POST', test: t });
  const ment = f => { const { endpoint, keys } = f.toJSON(); return belepve.hiv('/rest/v1/rpc/ertesites_be', { metodus: 'POST', test: { p_vegpont: endpoint, p_p256dh: keys.p256dh, p_auth: keys.auth } }); };
  const jelen = async () => van ? (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription() : null;
  const allas = (s, g = []) => { $('ert').hidden = false; $('e-szoveg').textContent = s; for (const x of ['e-be', 'e-proba', 'e-ki']) $(x).hidden = !g.includes(x); };
  const rajz = async () => {
    if (!kapcsolat.url) return;
    if (!van) return allas(ios ? 'Az értesítésekhez előbb tedd ki az alkalmazást a főképernyőre (Megosztás, majd „Főképernyőhöz adás”), és onnan nyisd meg.' : 'Ez a böngésző nem tud értesítést küldeni. Próbáld Chrome-ban vagy a telepített alkalmazásban!');
    if (Notification.permission === 'denied') return allas('Az értesítések le vannak tiltva. A telefon beállításaiban engedélyezd a László Pékség alkalmazásnál!');
    const f = await jelen();
    f ? allas('Új rendelésnél szólunk ezen a készüléken, zárolt képernyőn is.', ['e-proba', 'e-ki']) : allas('Szóljunk, ha új rendelés érkezik?', ['e-be']);
    return f;
  };
  const hibas = h => allas(h.allapot === 401 ? 'Lépj be újra!' : 'Az értesítést most nem sikerült beállítani. Próbáld újra!', ['e-be']);
  $('e-be').addEventListener('click', async () => {
    const g = $('e-be'); g.disabled = true;
    try {
      // az engedélyt közvetlenül a koppintás után kell kérni, különben az iPhone elutasítja
      if (await Notification.requestPermission() === 'granted') {
        const { kulcs } = await fv({ muvelet: 'kulcs' }), r = await navigator.serviceWorker.ready;
        const k = Uint8Array.from(atob(kulcs.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
        await ment(await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: k }));
      }
      await rajz();
    } catch (h) { await (await jelen().catch(() => null))?.unsubscribe().catch(() => {}); hibas(h); }
    g.disabled = false;
  });
  $('e-proba').addEventListener('click', async () => {
    try { const { elkuldve } = await fv({ muvelet: 'proba' }); $('e-szoveg').textContent = elkuldve ? 'Elküldtük a próbaértesítést, pár másodpercen belül megjelenik.' : 'A próbaértesítés nem ment el. Kapcsold ki, majd be újra!'; } catch { $('e-szoveg').textContent = 'A próbaértesítés most nem ment el. Próbáld újra!'; }
  });
  const ki = async () => { const f = await jelen(); if (!f) return; const v = f.endpoint; await Promise.allSettled([f.unsubscribe(), belepve.hiv('/rest/v1/rpc/ertesites_ki', { metodus: 'POST', test: { p_vegpont: v } })]); };
  $('e-ki').addEventListener('click', async () => { await ki(); rajz(); });
  // belépés után a készülék mostani feliratkozását frissíti az adatbázisban
  return { ki, indul: () => rajz().then(f => f && ment(f)).catch(() => {}) };
})();
