// The little menu that picks the time of year, hung on a button any page has: seasonMenu(button, S, SEASONS), where S is what
// mountIsland returns. It draws the season that is on into the button, opens above it, and gives back a function to call
// when something changed (from onState). remembered(SEASONS) is what was picked last time, or 'automatic'.
const KEY = 'island-season',
  svg = (d) => `<svg viewBox="0 0 20 20" aria-hidden="true">${d}</svg>`;
const ICONS = {
  winter: svg('<path d="M10 2.2 6 7.2h1.9L4.6 11.6h2.1L3 16h14l-3.7-4.4h2.1l-3.3-4.4H14zM10 16v2.4"/>'), // a fir
  spring: svg(
    '<path d="M10 2.4c3.1 0 5.7 4.6 5.7 8.6a5.7 5.7 0 0 1-11.4 0c0-4 2.6-8.6 5.7-8.6z"/><path d="M4.6 9.3l2.2 1.9L10 8.8l3.2 2.4 2.2-1.9M5.4 14.3h9.2"/>',
  ), // a painted egg
  summer: svg('<path d="M2.6 7.2C6.6 2.6 13.4 2.6 17.4 7.2 13.2 5.2 6.8 5.2 2.6 7.2zM10 5.8V18"/>'), // the pick: summer is the mine
  halloween: svg(
    '<path d="M10 5.4C5.2 3.6 2.2 6.8 2.2 11s3 7.4 7.8 5.8c4.8 1.6 7.8-1.6 7.8-5.8S14.8 3.6 10 5.4zM10 5.4c0-1.6.6-2.6 2-3.2"/><path d="M6.4 8.8l1.4 1.5H5.6zM13.6 8.8l.8 1.5h-2.2zM5.8 12.7l2 1.4 2.2-1 2.2 1 2-1.4"/>',
  ), // a lantern with a face
  automatic: svg('<path d="M3.4 5h13.2v11.8H3.4zM3.4 8.8h13.2M6.8 3v3.4M13.2 3v3.4"/><path d="M7.4 12.8l1.8 1.7 3.4-3.2"/>'),
}; // the calendar decides
const CSS = `.seasons{position:fixed;z-index:6;box-sizing:border-box;width:204px;max-width:calc(100vw - 16px);max-height:calc(100vh - 100px);overflow:auto;padding:6px;border-radius:18px;background:#151a28fa;color:#efece4;font:500 15px/1.3 "Familjen Grotesk Variable",system-ui,sans-serif;box-shadow:0 10px 34px #0006;transform-origin:var(--x,50%) 100%;animation:seasons .16s cubic-bezier(.2,.8,.3,1)}.seasons[hidden]{display:none}
@keyframes seasons{from{opacity:0;transform:translateY(6px) scale(.97)}}
.seasons button{all:unset;box-sizing:border-box;cursor:pointer;width:100%;min-height:44px;padding:5px 12px;border-radius:12px;display:flex;align-items:center;gap:12px;-webkit-tap-highlight-color:transparent}.seasons button:hover{background:#262d42}.seasons button:focus-visible{outline:2px solid #ffb84d;outline-offset:-2px}
.seasons svg{flex:none;width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}.seasons span{flex:1}.seasons small{display:block;font-size:12.5px;font-weight:400;color:#a9aebb}.seasons .on{opacity:0;color:#ffb84d;stroke-width:2}.seasons [aria-checked=true] .on{opacity:1}.seasons [aria-checked=true] svg:first-child{color:#ffb84d}.seasons hr{height:1px;margin:5px 12px;border:0;background:#2b3247}
@media(prefers-reduced-motion:reduce){.seasons{animation:none}}`;
// A frame without rights to storage throws at the first touch: then the choice lasts as long as the page.
export function remembered(seasons, otherwise = 'automatic') {
  try {
    const v = localStorage.getItem(KEY);
    if (v && Object.hasOwn(seasons, v)) return v;
  } catch {}
  return otherwise;
}
const remember = (v) => {
  try {
    localStorage.setItem(KEY, v);
  } catch {}
};

export function seasonMenu(button, S, seasons) {
  if (!document.getElementById('seasons-css'))
    document.head.append(Object.assign(document.createElement('style'), { id: 'seasons-css', textContent: CSS }));
  const box = document.createElement('div'),
    names = ['automatic', ...Object.keys(seasons)],
    name = (n) => (n === 'automatic' ? 'Automatic' : seasons[n].name);
  let pressed = 0;
  box.className = 'seasons';
  box.id = 'seasons-menu';
  box.hidden = true;
  box.setAttribute('role', 'menu');
  box.setAttribute('aria-label', 'Season');
  box.innerHTML = names
    .map(
      (n) =>
        `<button type="button" role="menuitemradio" tabindex="-1" data-season="${n}">${ICONS[n] || ICONS.automatic}<span>${name(n)}${n === 'automatic' ? '<small></small>' : ''}</span><svg class="on" viewBox="0 0 20 20" aria-hidden="true"><path d="M4.5 10.5l3.6 3.6 7.4-8"/></svg></button>${n === 'automatic' ? '<hr role="separator">' : ''}`,
    )
    .join('');
  document.body.append(box);
  const items = [...box.querySelectorAll('button')];
  button.setAttribute('aria-haspopup', 'menu');
  button.setAttribute('aria-controls', box.id);

  let drawn = '';
  function draw() {
    const { choice, now, today } = S.season,
      key = choice + now + today;
    if (key === drawn) return;
    drawn = key;
    button.innerHTML = ICONS[now] || ICONS.automatic;
    button.title = 'Season';
    button.setAttribute('aria-label', `Season: ${name(now)}${choice === 'automatic' ? ', automatic' : ''}`);
    box.querySelector('small').textContent = `${name(today)} today`;
    for (const i of items) i.setAttribute('aria-checked', i.dataset.season === choice);
  }
  function place() {
    const r = button.getBoundingClientRect(),
      w = box.offsetWidth,
      W = document.documentElement.clientWidth,
      x = Math.max(8, Math.min(W - w - 8, r.left + r.width / 2 - w / 2));
    box.style.left = x + 'px';
    box.style.bottom = innerHeight - r.top + 12 + 'px';
    box.style.setProperty('--x', r.left + r.width / 2 - x + 'px');
  }
  const isOpen = () => !box.hidden;
  function open(at) {
    drawn = '';
    draw();
    box.hidden = false;
    button.setAttribute('aria-expanded', 'true');
    place();
    (at ?? items.find((i) => i.getAttribute('aria-checked') === 'true') ?? items[0]).focus({ preventScroll: true });
  }
  function close(back) {
    if (!isOpen()) return;
    box.hidden = true;
    button.setAttribute('aria-expanded', 'false');
    if (back) button.focus({ preventScroll: true });
  }
  // The menu is gone from the picture before the new island is built, which holds the page for a moment.
  function pick(n) {
    close(true);
    remember(n);
    const mine = ++pressed;
    requestAnimationFrame(() =>
      setTimeout(() => {
        if (mine === pressed) {
          S.setSeason(n);
          draw();
        }
      }),
    );
  }
  button.addEventListener('click', () => (isOpen() ? close(true) : open()));
  items.forEach((i) => i.addEventListener('click', () => pick(i.dataset.season)));
  button.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      open();
    }
  });
  box.addEventListener('keydown', (e) => {
    const i = items.indexOf(document.activeElement),
      go = (n) => {
        e.preventDefault();
        items[(n + items.length) % items.length].focus();
      };
    if (e.key === 'ArrowDown') go(i + 1);
    else if (e.key === 'ArrowUp') go(i - 1);
    else if (e.key === 'Home') go(0);
    else if (e.key === 'End') go(-1);
    else if (e.key === 'Tab') close(true);
    else if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      close(true);
    } else if (/^[a-z]$/i.test(e.key) && !e.metaKey && !e.ctrlKey && !e.altKey) {
      const m = items.findIndex((x, k) => name(x.dataset.season)[0].toLowerCase() === e.key.toLowerCase() && k !== i);
      if (m >= 0) go(m);
    }
  });
  addEventListener(
    'pointerdown',
    (e) => {
      if (isOpen() && !box.contains(e.target) && !button.contains(e.target)) close(false);
    },
    true,
  );
  addEventListener('resize', () => isOpen() && place());
  addEventListener('blur', () => close(false));
  button.setAttribute('aria-expanded', 'false');
  draw();
  return draw;
}
