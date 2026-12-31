// Az adatbázis elérése. Üresen hagyva az oldal vázlatként, mintaadatokkal működik.
// A kulcs a nyilvános (publishable) kulcs: titkos kulcs ide soha nem kerülhet.
const kapcsolat = { url: "https://hscrftdupbmzojuxnbqn.supabase.co", kulcs: "sb_publishable_WVk64kFTGxOzif_0AeWrIg__FOILTY2" };
async function hivas(ut, { metodus = 'GET', test, jegy, fejlec } = {}) {
  const v = await fetch(kapcsolat.url + ut, { method: metodus, cache: 'no-store', headers: { apikey: kapcsolat.kulcs, ...(jegy && { Authorization: 'Bearer ' + jegy }), ...(test && { 'Content-Type': 'application/json' }), ...fejlec }, body: test && JSON.stringify(test) });
  const t = await v.text(); let j = null; try { j = t ? JSON.parse(t) : null; } catch {}
  if (!v.ok) throw Object.assign(new Error('Sikertelen kérés'), { allapot: v.status, kod: j?.code, uzenet: j?.message });
  return j;
}
