// The 18+ step on Home. The answer stays in this browser tab only; nothing is sent anywhere.
const KEY = 'hearth-18';
const el = (id) => document.getElementById(id);

function show(id) {
  for (const s of ['age-gate', 'age-under', 'home']) el(s).hidden = s !== id;
}
function saved() {
  try { return sessionStorage.getItem(KEY) === 'yes'; } catch { return false; }
}

if (saved()) show('home');
el('age-yes').addEventListener('click', () => {
  try { sessionStorage.setItem(KEY, 'yes'); } catch { /* private mode: just ask again next time */ }
  show('home');
  window.scrollTo(0, 0);
  el('home').focus({ preventScroll: true });
});
el('age-no').addEventListener('click', () => { show('age-under'); el('age-under').focus({ preventScroll: true }); });
el('age-back').addEventListener('click', () => { show('age-gate'); el('age-yes').focus(); });
