// The invite page (/i/#CODE, D134 / ENG_PLAN §27). Pure logic, tested in site/test/invite.test.mjs.
// The code stays in the URL fragment, so it never reaches GitHub's logs. The page records nothing.

/** "K7QM2XAB" from "#K7QM-2XAB" (any case, an optional dash or space), else null. */
export function parseCode(hash) {
  const m = /^#?([A-Za-z2-7]{4})[-\s]?([A-Za-z2-7]{4})$/.exec(String(hash || '').trim());
  return m ? (m[1] + m[2]).toUpperCase() : null;
}

/** "K7QM-2XAB" */
export const showCode = (code) => `${code.slice(0, 4)}-${code.slice(4)}`;

const US = /^\+1([2-9]\d{2})([2-9]\d{2})(\d{4})$/;

/** "(888) 555-0123" from "+18885550123", else null. */
export function showNumber(e164) {
  const m = US.exec(String(e164 || ''));
  return m ? `(${m[1]}) ${m[2]}-${m[3]}` : null;
}

/** The prefilled join text (D134). Her name as the server gave it (first name only). */
export const joinText = (name, code) => `Join ${name} on Hearth (code ${showCode(code)})`;

/** sms: link with a prefilled body. "?&body=" works on both iPhone and Android. */
export function smsHref(e164, body) {
  if (!US.test(String(e164 || ''))) return null;
  return `sms:${e164}?&body=${encodeURIComponent(body)}`;
}

/** The app's own link (app/src/app/code.tsx reads ?c=). */
export const appHref = (code) => `hearth://code?c=${code}`;

const NAME_BAD = /[\u0000-\u001F\u007F-\u009F\u2028\u2029\u202A-\u202E\u2066-\u2069]/;

/**
 * invite_page's answer as {state: 'ok', name, texts, number} | {state: 'inactive' | 'busy' | 'error'}.
 * texts is true only with a usable number.
 */
export function readAnswer(status, body) {
  if (status === 429) return { state: 'busy' };
  if (!body || typeof body !== 'object') return { state: 'error' };
  if (body.ok === false) {
    if (body.error === 'code_inactive') return { state: 'inactive' };
    if (body.error === 'rate_limited') return { state: 'busy' };
    return { state: 'error' };
  }
  const d = body.ok === true && body.data && typeof body.data === 'object' ? body.data : null;
  if (!d || typeof d.first_name !== 'string') return { state: 'error' };
  const name = d.first_name.trim();
  if (!name || [...name].length > 40 || NAME_BAD.test(name)) return { state: 'error' };
  const number = d.texts === true && showNumber(d.join_number) ? d.join_number : null;
  return { state: 'ok', name, texts: number !== null, number };
}

/** POST rpc/invite_page once. Never throws. */
export async function loadInvite(code, { fetchImpl, url, anonKey }) {
  try {
    const res = await fetchImpl(`${url}/rest/v1/rpc/invite_page`, {
      method: 'POST',
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${anonKey}`,
        'Content-Type': 'application/json',
        'Content-Profile': 'api',
        Accept: 'application/json',
      },
      body: JSON.stringify({ p_code: code }),
      referrerPolicy: 'no-referrer',
      credentials: 'omit',
    });
    let body = null;
    try { body = await res.json(); } catch { body = null; }
    return readAnswer(res.status, body);
  } catch {
    return { state: 'error' };
  }
}

// Draft wording (ENG_PLAN §27.5; the owner approves).
export const COPY = {
  // Owner-approved wording (D134, via the hub). Hearth's own texts stay neutral; this page is
  // unlinked and noindex, and never mentions audio.
  title: (name) => `${name} invited you to plan more intimacy together on Hearth`,
  line: "Hearth helps couples plan intimacy ahead, so it's something to look forward to and more fun when it happens.",
  howTitle: 'How it works',
  // No pronoun for her: the page can't know it.
  steps: (name) => [
    `${name} picks times that work, a first choice and a backup.`,
    'You reply with which ones work for you.',
    `On the day, you get a reminder, and a heads-up when ${name}'s ready.`,
  ],
  texts: 'Get texts',
  textsWhat: 'No app needed. You reply with a number.',
  // Owner-approved small print (2026-12-23), shown wherever "Get texts" is.
  textsTerms: 'A few texts a week. Msg & data rates may apply. Reply HELP for help, STOP to stop.',
  textsTermsLink: 'Texting terms',
  textsPrivacyLink: 'Privacy',
  textsAfter: 'Your Messages app will open with a text ready. Just tap Send.',
  textsFallback: (num, code) => `Messages didn't open? Text JOIN ${showCode(code)} to ${num}.`,
  app: 'Get the app',
  // F151 / D143: texts come first; the app is one small line under them.
  appInstead: 'Rather use the app? Get it for iPhone.',
  appWhat: (name) => `See and answer ${name}'s plans on your iPhone.`,
  appInstall: 'Install Hearth',
  appOpen: 'Open Hearth',
  appHow: 'Install Hearth, then tap Open Hearth.',
  appAsk: (name) => `Ask ${name} how to get the test app, then tap Open Hearth.`,
  appCode: (code) => `Your code: ${showCode(code)}`,
  inactive: "This invite link isn't working. Ask for a new one.",
  busy: 'Too many tries right now. Try again later.',
  error: "Something went wrong. Check your connection and try again.",
  retry: 'Try again',
  loading: 'Loading…',
};
