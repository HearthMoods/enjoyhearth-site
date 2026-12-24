// Entry for /i/#CODE (D134). Builds the page with textContent only: nothing from the server is
// ever parsed as HTML.
import { SUPABASE_URL, SUPABASE_ANON_KEY, TESTFLIGHT_URL } from './invite-config.js';
import { parseCode, loadInvite, joinText, smsHref, appHref, showNumber, COPY } from './invite-core.js';

function el(doc, tag, text, attrs = {}) {
  const e = doc.createElement(tag);
  if (text != null) e.textContent = text;
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  return e;
}

export function render(doc, root, r, code, retry, testflight) {
  root.replaceChildren();
  if (r.state !== 'ok') {
    root.append(el(doc, 'p', COPY[r.state] || COPY.error, { class: 'lead' }));
    if (r.state !== 'inactive' && retry) {
      const b = el(doc, 'button', COPY.retry, { type: 'button', class: 'btn secondary' });
      b.addEventListener('click', retry);
      root.append(b);
    }
    return;
  }
  root.append(el(doc, 'h1', COPY.title(r.name)));
  root.append(el(doc, 'p', COPY.line, { class: 'lead' }));
  // The steps describe the partner who picks the times. texts is true only when she is that
  // partner (an unlinked decider), so without it the page doesn't describe who picks.
  if (r.texts) {
    root.append(el(doc, 'h2', COPY.howTitle));
    const ol = el(doc, 'ol', null, { class: 'steps' });
    for (const t of COPY.steps(r.name)) ol.append(el(doc, 'li', t));
    root.append(ol);
  }
  const choices = el(doc, 'div', null, { class: 'choices' });
  if (r.texts) {
    const href = smsHref(r.number, joinText(r.name, code));
    const textsBtn = el(doc, 'a', COPY.texts, { class: 'btn', href });
    const textsBox = el(doc, 'div', null, { class: 'textsbox', hidden: '' });
    textsBox.append(el(doc, 'p', COPY.textsAfter));
    textsBox.append(el(doc, 'p', COPY.textsFallback(showNumber(r.number), code), { class: 'small muted' }));
    textsBtn.addEventListener('click', () => { textsBox.hidden = false; });
    const terms = el(doc, 'p', `${COPY.textsTerms} `, { class: 'small muted' });
    terms.append(el(doc, 'a', COPY.textsTermsLink, { href: '/terms/#texts' }), ' · ',
      el(doc, 'a', COPY.textsPrivacyLink, { href: '/privacy/#texts' }));
    choices.append(textsBtn, el(doc, 'p', COPY.textsWhat, { class: 'muted' }), terms, textsBox);
  }
  // Texts first, the app second (F151). Without texts, the app is the only way in and keeps its button.
  const appBtn = el(doc, 'button', r.texts ? COPY.appInstead : COPY.app, { type: 'button', class: r.texts ? 'textlink' : 'btn', 'aria-expanded': 'false' });
  const appBox = el(doc, 'div', null, { class: 'appbox', hidden: '' });
  if (testflight) appBox.append(el(doc, 'a', COPY.appInstall, { class: 'btn secondary', href: testflight }));
  appBox.append(el(doc, 'a', COPY.appOpen, { class: 'btn secondary', href: appHref(code) }));
  appBox.append(el(doc, 'p', testflight ? COPY.appHow : COPY.appAsk(r.name), { class: 'muted' }));
  appBox.append(el(doc, 'p', COPY.appCode(code), { class: 'code' }));
  appBtn.addEventListener('click', () => {
    appBox.hidden = false;
    appBtn.setAttribute('aria-expanded', 'true');
  });
  choices.append(appBtn);
  if (!r.texts) choices.append(el(doc, 'p', COPY.appWhat(r.name), { class: 'muted' }));
  choices.append(appBox);
  root.append(choices);
}

export async function start(doc, hash, fetchImpl, cfg = {}) {
  const root = doc.getElementById('invite-root');
  const code = parseCode(hash);
  if (!code) { render(doc, root, { state: 'inactive' }, null, null); return 'inactive'; }
  const attempt = async () => {
    root.replaceChildren(el(doc, 'p', COPY.loading, { class: 'muted' }));
    const r = await loadInvite(code, { fetchImpl, url: cfg.url || SUPABASE_URL, anonKey: cfg.anonKey || SUPABASE_ANON_KEY });
    render(doc, root, r, code, attempt, cfg.testflight === undefined ? TESTFLIGHT_URL : cfg.testflight);
    return r.state;
  };
  return attempt();
}

if (typeof window !== 'undefined' && typeof document !== 'undefined' && document.getElementById('invite-root')) {
  start(document, window.location.hash, window.fetch.bind(window));
}
