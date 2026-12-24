// Counts visitors with Vercel Web Analytics: a page view, where they came from, the country and the browser. No cookies.
// It runs on the author's own address and nowhere else, so your copy counts nobody. It is never loaded while a board is
// connected, and what stands after the ? or # in the address is never sent, since a sign-in can leave a code there.
import config from '../island.config.js';

export const counting = () => location.hostname === config.countVisitorsOn;

export function countVisitor() {
  if (!counting()) return;
  window.vaq = [['beforeSend', (e) => ({ ...e, url: location.origin + location.pathname })]];
  window.va = (...what) => window.vaq.push(what);
  const script = document.createElement('script');
  script.src = '/_vercel/insights/script.js';
  script.defer = true;
  document.head.append(script);
}
