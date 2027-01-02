// Strand case study: the "Try Strand" demo. Local state only: no network, storage or analytics.
(() => {
  const $ = id => document.getElementById(id);
  const demo = $('sxDemo');
  if (!demo) return;
  document.documentElement.classList.add('sx-js');

  const USUAL_GAP = 14, STREAK = 6, UNDO_MS = 5000;
  const ROUTINES = [
    { name: 'Sunday reset', meta: '2 steps · 3 products', min: 40 },
    { name: 'Protein day', meta: '3 steps · 4 products', min: 75 },
  ];
  const all = (sel, root = demo) => [...root.querySelectorAll(sel)];
  const press = (els, on) => els.forEach(el => {
    el.setAttribute('aria-pressed', String(el === on));
    if (el.classList.contains('ap-chip')) el.classList.toggle('is-on', el === on);
  });
  const dayFrom = (back, plus = 0) => {
    const d = new Date();
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() - back + plus);
    return d;
  };
  const fmt = (d, opts) => d.toLocaleDateString('en-US', opts);

  const log = $('apLog'), saved = $('apSaved'), coin = $('apCoin'), other = $('apOther');
  const change = $('apChange'), routines = $('apRoutines'), undoRow = $('apUndoRow'), scrim = $('apScrim');
  const dateChips = [...all('[data-back]', log), other], routineChips = all('[data-routine]'), rateChips = all('[data-rate]');
  let back, routine, minutes, taps, startedAt, busy = 0, undoTimer = 0, toastTimer = 0;

  // Counts what the visitor does, so the page can show their own result.
  const count = () => { if (!taps++) startedAt = performance.now(); };

  function setDate(n) {
    back = n;
    press(dateChips, dateChips.find(c => c.dataset.back === String(n)) || other);
    $('apDate').textContent = n ? fmt(dayFrom(n), { month: 'short', day: 'numeric' }) : 'Today';
  }
  function setTime(n) {
    minutes = n;
    const h = Math.floor(n / 60), m = n % 60;
    $('apTime').textContent = 'About ' + [h && h + ' hr', (m || !h) && m + ' min'].filter(Boolean).join(' ');
  }
  function setRoutine(i) {
    routine = i;
    press(routineChips, routineChips[i]);
    $('apRoutineName').textContent = ROUTINES[i].name;
    $('apRoutineMeta').textContent = ROUTINES[i].meta;
    setTime(ROUTINES[i].min);
  }
  function openRoutines(open) {
    routines.hidden = !open;
    change.setAttribute('aria-expanded', String(open));
  }
  function toast(text) {
    clearTimeout(toastTimer);
    $('apToast').textContent = text;
    $('apToast').classList.add('is-on');
    toastTimer = setTimeout(() => { $('apToast').classList.remove('is-on'); $('apToast').textContent = ''; }, 2600);
  }

  // Undo stays for five seconds, or longer while someone is on it.
  function startUndo() {
    clearTimeout(undoTimer);
    undoRow.classList.remove('is-gone');
    undoTimer = setTimeout(function expire() {
      if (undoRow.matches(':hover, :focus-within')) undoTimer = setTimeout(expire, 1000);
      else undoRow.classList.add('is-gone');
    }, UNDO_MS);
  }

  function save() {
    if (busy) return;
    count();
    const seconds = (performance.now() - startedAt) / 1000, used = taps;
    coin.classList.add('is-busy');
    busy = setTimeout(() => {
      busy = 0;
      coin.classList.remove('is-busy');
      $('apNext').textContent = 'Your next wash day is around ' + fmt(dayFrom(back, USUAL_GAP), { weekday: 'long', month: 'short', day: 'numeric' }) + '.';
      press(rateChips, null);
      log.hidden = true;
      saved.hidden = false;
      saved.scrollTop = 0;
      saved.classList.add('is-new');
      $('apSavedTitle').focus({ preventScroll: true });
      startUndo();
      $('sxResult').textContent = used === 1
        ? 'You logged a wash day in one tap.'
        : `You logged a wash day in ${used} taps and ${seconds.toFixed(1)} seconds.`;
    }, 180);
  }
  function showLog() {
    clearTimeout(undoTimer);
    clearTimeout(busy);
    busy = 0;
    coin.classList.remove('is-busy');
    saved.hidden = true;
    saved.classList.remove('is-new');
    log.hidden = false;
    taps = 0;
  }
  function reset() {
    showLog();
    closeSheet();
    setDate(0);
    setRoutine(0);
    openRoutines(false);
    log.scrollTop = 0;
    $('sxResult').textContent = '';
  }

  // Date sheet
  const behind = () => [log, saved];
  function openSheet() {
    const days = $('apDays');
    days.textContent = '';
    for (let n = 0; n < USUAL_GAP - 2; n++) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = fmt(dayFrom(n), { month: 'short', day: 'numeric' });
      b.setAttribute('aria-label', fmt(dayFrom(n), { weekday: 'long', month: 'long', day: 'numeric' }));
      b.setAttribute('aria-pressed', String(n === back));
      b.addEventListener('click', () => { count(); setDate(n); closeSheet(true); });
      days.append(b);
    }
    scrim.hidden = false;
    behind().forEach(v => v.setAttribute('inert', ''));
    days.querySelector('[aria-pressed="true"]')?.focus({ preventScroll: true });
  }
  function closeSheet(refocus) {
    scrim.hidden = true;
    behind().forEach(v => v.removeAttribute('inert'));
    if (refocus) other.focus({ preventScroll: true });
  }

  dateChips.slice(0, 3).forEach(c => c.addEventListener('click', () => { count(); setDate(+c.dataset.back); }));
  other.addEventListener('click', () => { count(); openSheet(); });
  $('apSheetClose').addEventListener('click', () => closeSheet(true));
  scrim.addEventListener('click', e => { if (e.target === scrim) closeSheet(true); });
  scrim.addEventListener('keydown', e => {
    if (e.key === 'Escape') { e.stopPropagation(); closeSheet(true); }
    if (e.key !== 'Tab') return;
    const f = all('button', scrim), i = f.indexOf(document.activeElement);
    if (e.shiftKey && i === 0) { e.preventDefault(); f.at(-1).focus(); }
    else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
  });
  change.addEventListener('click', () => { count(); openRoutines(routines.hidden); });
  routineChips.forEach((c, i) => c.addEventListener('click', () => { count(); setRoutine(i); }));
  // Like the app, the first press lands on the next quarter hour.
  all('[data-step]').forEach(b => b.addEventListener('click', () => {
    count();
    const q = minutes / 15;
    setTime(Math.min(720, Math.max(15, 15 * (+b.dataset.step > 0 ? Math.floor(q) + 1 : Math.ceil(q) - 1))));
  }));
  coin.addEventListener('click', save);
  $('apUndo').addEventListener('click', () => {
    showLog();
    $('sxResult').textContent = '';
    coin.focus({ preventScroll: true });
  });
  rateChips.forEach(c => c.addEventListener('click', () => press(rateChips, c.getAttribute('aria-pressed') === 'true' ? null : c)));
  all('[data-app]').forEach(b => b.addEventListener('click', () => toast('This part is in the app, not the demo')));
  $('sxReset').addEventListener('click', reset);
  all('[data-set-theme]').forEach(b => b.addEventListener('click', () => {
    $('sxHero').dataset.theme = b.dataset.setTheme;
    press(all('[data-set-theme]'), b);
  }));

  all('.ap-cardhead .ap-blue')[0].textContent = `${STREAK + 1} wash days`;
  reset();
})();

// From prototype to product: one screen, three versions side by side.
(() => {
  const pick = document.getElementById('evPick'), strip = document.getElementById('evStrip');
  if (!pick || !strip) return;
  const figures = [...strip.querySelectorAll('figure')], buttons = [...pick.querySelectorAll('button')];
  const read = f => ({ src: f.querySelector('img').getAttribute('src'), alt: f.querySelector('img').alt, text: f.querySelector('figcaption span').textContent });
  const SCREENS = {
    log: figures.map(read),
    home: [
      { src: 'images/strand/april-home.webp', alt: 'April 2026 home screen: a next wash day card, three stat boxes, a magenta and green bar chart and an insight.', text: 'A dashboard full of numbers. They were placeholders, typed into the page.' },
      { src: 'images/strand/october-home.webp', alt: 'October 2026 home screen: a suggested wash day card with a magenta Log wash day button, three stat boxes, habit switches and weekly goals.', text: 'Working data and a way to log, but stats and two habit lists compete with it.' },
      { src: 'images/strand/now-home-dark.webp', alt: 'Current home screen: “In 2 days” in large type, a week strip, a blue Log wash day button, a streak bar and today’s habits.', text: 'One answer first: when is the next wash day? One blue button under it.' },
    ],
    progress: [
      { src: 'images/strand/april-progress.webp', alt: 'April 2026 progress screen: products scored by percentage, key insights and a photo journal with coloured placeholders.', text: 'A percentage for every product and insights to match. None of it was calculated.' },
      { src: 'images/strand/october-progress.webp', alt: 'October 2026 progress screen: products marked “Works” with times used, an empty photo journal and a calendar below.', text: 'A plain word replaces the score. The calendar sits below the fold.' },
      { src: 'images/strand/now-progress-dark.webp', alt: 'Current progress screen: wash days, average gap and streak, a calendar with wash days filled in blue, then products marked “Not rated”.', text: 'The calendar comes first. A product says “Not rated” until you rate a wash.' },
    ],
  };
  let current = 0;
  const load = src => { const i = new Image(); i.src = src; return i.decode().catch(() => {}); };
  const warm = () => ['home', 'progress'].forEach(k => SCREENS[k].forEach(s => load(s.src)));
  pick.addEventListener('pointerenter', warm, { once: true });
  pick.addEventListener('focusin', warm, { once: true });
  buttons.forEach(b => b.addEventListener('click', async () => {
    const turn = ++current, set = SCREENS[b.dataset.ev];
    buttons.forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    strip.classList.add('is-swapping');
    await Promise.all([...set.map(s => load(s.src)), new Promise(r => setTimeout(r, 150))]);
    if (turn !== current) return;
    figures.forEach((f, i) => {
      const img = f.querySelector('img');
      img.src = set[i].src;
      img.alt = set[i].alt;
      f.querySelector('figcaption span').textContent = set[i].text;
    });
    strip.classList.remove('is-swapping');
  }));
})();

// Black, chrome, rinse blue: inspect roles, type and components in either theme.
(() => {
  const lab = document.getElementById('sxLab');
  if (!lab) return;
  const $ = id => document.getElementById(id);
  const list = $('labList'), stage = $('labStage'), states = $('labStates'), spec = $('labSpec'), panel = $('labPanel');
  const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
  const aria = (n, attrs) => { Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, v)); return n; };

  const lum = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255)
    .map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((s, v, i) => s + v * [.2126, .7152, .0722][i], 0);
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return ((x + .05) / (y + .05)).toFixed(1) + ':1'; };

  // dark, light, and what to measure contrast against
  const COLOURS = [
    { name: 'Background', token: '--color-bg', dark: '#0A0A0A', light: '#F2F2F0', use: 'The page behind everything.' },
    { name: 'Surface', token: '--color-surface', dark: '#141414', light: '#FFFFFF', use: 'Cards, inputs and round buttons.' },
    { name: 'Border', token: '--color-border', dark: '#6B6B67', light: '#8A8A86', use: 'Chips, inputs and secondary buttons.', on: 'surface' },
    { name: 'Subtle border', token: '--color-border-subtle', dark: '#262626', light: '#E2E2DE', use: 'Decorative dividers only. Never the edge of a control.' },
    { name: 'Text', token: '--color-text', dark: '#F2F2F0', light: '#0A0A0A', use: 'Anything you need to read.', on: 'background' },
    { name: 'Secondary text', token: '--color-text-secondary', dark: '#8A8A86', light: '#6B6B67', use: 'Supporting copy, labels and hints.', on: 'background' },
    { name: 'Primary', token: '--color-primary', dark: '#2F4BFF', light: '#2F4BFF', use: 'Rinse blue. Fills and the one main button. The same in both themes.', on: 'white' },
    { name: 'Blue text', token: '--color-tertiary', dark: '#6F84FF', light: '#2238D6', use: 'Small blue text. Lighter on black, darker on bone, so it stays readable.', on: 'background' },
    { name: 'Blue tint', token: '--color-tertiary-bg', dark: '#0E1238', light: '#E3E7FF', use: 'The fill behind a selected chip.' },
    { name: 'Success', token: '--color-success-fg', dark: '#3DD68C', light: '#127A47', use: 'On track. Always paired with words.', on: 'background' },
    { name: 'Danger', token: '--color-danger-fg', dark: '#FF6B6B', light: '#C42B2B', use: 'Late, and errors. Always paired with words.', on: 'background' },
  ];
  const B = "font-family:'Barlow',sans-serif;", M = "font-family:'Geist Mono',monospace;text-transform:uppercase;letter-spacing:.08em;";
  const TYPE = [
    { name: 'Display', css: B + 'font-size:44px;line-height:44px;font-weight:300;text-transform:uppercase;letter-spacing:.03em', sample: 'In 3 days', spec: 'Barlow 300, 44 / 44, caps', use: 'The home headline.' },
    { name: 'Title 1', css: B + 'font-size:32px;line-height:36px;font-weight:300;text-transform:uppercase;letter-spacing:.03em', sample: '7 wash days in a row', spec: 'Barlow 300, 32 / 36, caps', use: 'Screen titles and the saved screen.' },
    { name: 'Title 2', css: B + 'font-size:24px;line-height:30px;font-weight:400', sample: 'Select date', spec: 'Barlow 400, 24 / 30', use: 'Section and popup titles.' },
    { name: 'Number', css: B + 'font-size:32px;line-height:36px;font-weight:300;font-variant-numeric:tabular-nums', sample: '14', spec: 'Barlow 300, 32 / 36, tabular figures', use: 'Stats.' },
    { name: 'Headline', css: B + 'font-size:16px;line-height:22px;font-weight:500', sample: 'Sunday reset', spec: 'Barlow 500, 16 / 22', use: 'Card titles and button labels.' },
    { name: 'Body', css: B + 'font-size:16px;line-height:24px;font-weight:400', sample: 'Curl Defining Shampoo', spec: 'Barlow 400, 16 / 24', use: 'Rows and main copy.' },
    { name: 'Callout', css: B + 'font-size:14px;line-height:20px;font-weight:400', sample: 'One tap logs your usual routine. Details can wait.', spec: 'Barlow 400, 14 / 20', use: 'Supporting copy and chips.' },
    { name: 'Footnote', css: B + 'font-size:12px;line-height:16px;font-weight:400', sample: 'Your next wash day keeps it going.', spec: 'Barlow 400, 12 / 16', use: 'Hints and captions.' },
    { name: 'Label 2', css: M + 'font-size:14px;line-height:16px;font-weight:500', sample: 'Wash day streak', spec: 'Geist Mono 500, 14 / 16, caps', use: 'Names the thing below it.' },
    { name: 'Label', css: M + 'font-size:12px;line-height:16px;font-weight:400', sample: '6 wash days', spec: 'Geist Mono 400, 12 / 16, caps', use: 'A detail beside something else: a date, a count, a tab name.' },
  ];

  const btn = (cls, text) => el('button', { type: 'button', className: cls, textContent: text });
  const force = (n, s) => { n.classList.toggle('is-focus', s === 'Focus'); n.classList.toggle('is-pressed', s === 'Pressed'); return n; };
  // build(state, setState) draws the component; setState keeps the state buttons in step with it.
  const PARTS = [
    { name: 'Primary button', states: ['Default', 'Pressed', 'Focus'], build: s => force(btn('b-btn p', 'Log wash day'), s),
      spec: [['Shape', 'Pill, 48px tall'], ['Colour', 'Primary fill, white label'], ['Rule', 'One per screen at most.']] },
    { name: 'Secondary button', states: ['Default', 'Hover', 'Focus'], build: s => force(btn('b-btn s', 'Add details first'), s === 'Hover' ? 'Pressed' : s),
      spec: [['Shape', 'Same size as primary'], ['Colour', 'No fill, 1px border'], ['Rule', 'Sits beside the main action without competing.']] },
    { name: 'Chip', states: ['Off', 'Selected', 'Focus'], build: (s, set) => {
      const on = s === 'Selected', c = aria(btn('ap-chip' + (on ? ' is-on' : ''), 'Yesterday'), { 'aria-pressed': on });
      c.onclick = () => set(on ? 'Off' : 'Selected');
      return force(c, s);
    }, spec: [['Shape', 'Pill, 14px text, 44px touch area'], ['Colour', 'Selected: blue tint, border and text'], ['Rule', 'Says it’s selected to screen readers too, not only in blue.']] },
    { name: 'Input', states: ['Empty', 'Filled', 'Focus', 'Error'], build: s => {
      const i = aria(el('input', { className: 'b-input', type: 'text', placeholder: 'Product name', value: s === 'Filled' ? 'Leave-in Milk' : '', autocomplete: 'off' }), { 'aria-label': 'Product name' });
      const e = el('p', { className: 'b-err', id: 'labErr' });
      if (s === 'Error') { e.append(aria(el('b', { textContent: '!' }), { 'aria-hidden': true }), 'Enter a product name.'); aria(i, { 'aria-invalid': true, 'aria-describedby': 'labErr' }); }
      return el('div', { className: 'b-wide' }, force(i, s), e);
    }, spec: [['Shape', '14px corners, 16px text'], ['Colour', 'Focus: 2px outline, 2px away'], ['Rule', 'Errors say what to do, in words.']] },
    { name: 'Toggle', states: ['Off', 'On', 'Focus'], build: (s, set) => {
      const t = aria(el('button', { type: 'button', className: 'b-toggle' }), { role: 'switch', 'aria-checked': s === 'On', 'aria-label': 'Wash day reminder' });
      t.onclick = () => set(s === 'On' ? 'Off' : 'On');
      return el('div', { className: 'b-row' }, el('span', { textContent: 'Wash day reminder' }), force(t, s));
    }, spec: [['Shape', '51 by 31, the iOS size'], ['Colour', 'Primary when on'], ['Rule', 'The touch area is taller than the switch you see.']] },
    { name: 'Segmented control', states: [], build: () => aria(el('div', { className: 'b-seg' }, ...['Dark', 'Light'].map(x => {
      const b = aria(btn('', x), { 'aria-pressed': x.toLowerCase() === theme() });
      b.onclick = () => { themes.find(t => t.dataset.labTheme === x.toLowerCase()).click(); stage.querySelector('[aria-pressed="true"]').focus({ preventScroll: true }); };
      return b;
    })), { role: 'group', 'aria-label': 'Appearance' }),
      spec: [['Shape', '12px corners, 3px inset'], ['Colour', 'Raised segment on a surface track'], ['Rule', 'For a few choices where one is always on. This one works.']] },
    { name: 'Streak bar', states: ['2 in a row', '4 in a row', '6 in a row'], build: s => {
      const n = parseInt(s, 10), segs = aria(el('div', { className: 'ap-segs b-segs' }, ...[...Array(6)].map((_, i) => el('i', { className: i < n ? 'on' : '' }))), { 'aria-hidden': true });
      return el('div', { className: 'ap-card b-wide' }, el('div', { className: 'ap-cardhead' }, el('span', { className: 'ap-label', textContent: 'Wash day streak' }), el('span', { className: 'ap-label ap-blue', textContent: n + ' wash days' })), segs);
    }, spec: [['Shape', 'Equal segments, 6px tall, 6px apart'], ['Colour', 'Primary for each wash in the streak'], ['Rule', 'The count is always written out beside the bar.']] },
    { name: 'Bottom sheet', states: ['Closed', 'Open'], build: (s, set) => {
      const open = btn('b-btn s', 'Open the sheet'), wrap = el('div', { className: 'b-sheetwrap' }, open);
      open.onclick = () => set('Open');
      if (s === 'Open') {
        open.inert = true;
        const no = btn('b-btn s', 'Not now'); no.onclick = () => set('Closed');
        const sheet = aria(el('div', { className: 'b-sheet' }, el('h4', { textContent: 'Enable push reminders', id: 'labSheet' }), el('p', { textContent: 'Turn on notifications on this device for wash day and daily habit nudges. You can change these anytime in Profile.' }), no), { role: 'dialog', 'aria-labelledby': 'labSheet' });
        sheet.onkeydown = e => { if (e.key === 'Escape') set('Closed'); };
        wrap.append(el('div', { className: 'b-scrim' }, sheet));
      }
      return wrap;
    }, spec: [['Shape', '26px top corners'], ['Colour', 'Surface over a dark scrim'], ['Status', 'In the beta. Swiping it away comes in the next build.']] },
  ];

  const TABS = { colour: { items: COLOURS, at: 6 }, type: { items: TYPE, at: 0 }, parts: { items: PARTS, at: 0 } };
  const tabs = [...lab.querySelectorAll('[role="tab"]')];
  let tab = 'colour', state = 0;
  const theme = () => lab.dataset.theme;
  const showSpec = rows => spec.replaceChildren(...rows.map(([k, v, code]) => el('div', {}, el('dt', { textContent: k }), el('dd', { textContent: v, className: code ? 'is-code' : '' }))));

  function draw() {
    const { items, at } = TABS[tab], item = items[at];
    [...list.children].forEach((b, i) => {
      b.setAttribute('aria-pressed', String(i === at));
      if (tab === 'colour') b.firstChild.style.background = items[i][theme()];
    });
    states.hidden = tab !== 'parts';
    if (tab === 'colour') {
      const hex = item[theme()], against = { background: COLOURS[0][theme()], surface: COLOURS[1][theme()], white: '#FFFFFF' }[item.on];
      const field = el('div', { className: 'sx-field', textContent: hex });
      field.style.background = hex;
      field.style.color = lum(hex) > .18 ? '#0A0A0A' : '#FFFFFF';
      stage.replaceChildren(field);
      showSpec([['Token', item.token, true], ['Use', item.use], ...(against ? [['Contrast', item.on === 'white' ? `${ratio(hex, against)} with a white label` : `${ratio(hex, against)} on ${item.on}`]] : [])]);
    } else if (tab === 'type') {
      const p = el('p', { textContent: item.sample });
      p.style.cssText = item.css;
      stage.replaceChildren(p);
      showSpec([['Style', item.spec], ['Use', item.use]]);
    } else {
      const set = name => {
        state = item.states.indexOf(name);
        draw();
        // The component is redrawn, so put focus back on the part that was just used.
        (stage.querySelector('.b-sheet button, [role="group"] [aria-pressed="true"]') || stage.querySelector('button'))?.focus({ preventScroll: true });
      };
      stage.replaceChildren(item.build(item.states[state], set));
      states.replaceChildren(...item.states.map((s, i) => {
        const b = aria(btn('', s), { 'aria-pressed': i === state });
        b.onclick = () => { state = i; draw(); states.children[i].focus({ preventScroll: true }); };
        return b;
      }));
      showSpec(item.spec);
    }
  }
  function openTab(name) {
    tab = name;
    state = 0;
    tabs.forEach(t => { const on = t.id === 'tab-' + name; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; });
    panel.setAttribute('aria-labelledby', 'tab-' + name);
    list.setAttribute('aria-label', { colour: 'Colour roles', type: 'Type roles', parts: 'Components' }[name]);
    list.replaceChildren(...TABS[name].items.map((it, i) => {
      const b = aria(el('button', { type: 'button' }, ...(name === 'colour' ? [aria(el('i'), { 'aria-hidden': true })] : []), it.name), { 'aria-pressed': false });
      b.onclick = () => { TABS[name].at = i; state = 0; draw(); };
      return b;
    }));
    draw();
  }
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => openTab(t.id.slice(4)));
    t.addEventListener('keydown', e => {
      const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      const next = tabs[(to + tabs.length) % tabs.length];
      openTab(next.id.slice(4));
      next.focus();
    });
  });
  const themes = [...lab.querySelectorAll('[data-lab-theme]')];
  themes.forEach(b => b.addEventListener('click', () => {
    lab.dataset.theme = b.dataset.labTheme;
    themes.forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    draw();
  }));
  openTab('colour');
})();

// A streak that fits wash day: the old calendar-week rule beside the rule Strand uses now.
(() => {
  const root = document.getElementById('sxStreak');
  if (!root) return;
  const $ = id => document.getElementById(id);
  const GRACE = 3, WASHES = 6, LATE_AT = 3, PAUSE = 42, FIRST = 2; // day 0 is a Monday

  function model(gap, late, style) {
    const days = [FIRST];
    for (let i = 1; i < WASHES; i++) {
      const normal = i === LATE_AT && style ? PAUSE + 1 : gap;
      days.push(days[i - 1] + normal + (i === LATE_AT ? late : 0));
    }
    const pause = style ? [days[LATE_AT - 1] + 1, days[LATE_AT - 1] + 1 + PAUSE] : null; // the end is the first day back
    const paused = (a, b) => pause ? Math.max(0, Math.min(b, pause[1]) - Math.max(a + 1, pause[0])) : 0;
    const onTime = i => days[i] - days[i - 1] - paused(days[i - 1], days[i]) <= gap + GRACE;
    let rhythm = 1;
    while (rhythm < WASHES && onTime(WASHES - rhythm)) rhythm++;
    const weeks = new Set(days.map(d => Math.floor(d / 7)));
    let week = Math.floor(days[WASHES - 1] / 7), calendar = 0;
    while (weeks.has(week)) { calendar++; week--; }
    return { days, pause, onTime, rhythm, weeks, calendar };
  }

  const bar = (cls, from, to, total) => {
    const n = document.createElement('i');
    n.className = cls;
    n.style.left = `calc(${from / total * 100}% + 1px)`;
    n.style.width = `calc(${(to - from) / total * 100}% - 2px)`;
    return n;
  };
  const dot = (day, total) => { const n = document.createElement('b'); n.style.left = (day + .5) / total * 100 + '%'; return n; };

  let gap = 14, style = false;
  function draw() {
    const late = +$('stLate').value, m = model(gap, late, style), last = Math.floor(m.days.at(-1) / 7), total = (last + 1) * 7;
    const word = late === 1 ? '1 day' : late + ' days';
    $('stLateOut').textContent = word;
    $('stLate').setAttribute('aria-valuetext', word);
    const dots = () => m.days.map(d => dot(d, total));
    $('stWeeks').replaceChildren(...Array.from({ length: last + 1 }, (_, w) => bar(w > last - m.calendar ? 'in' : m.weeks.has(w) ? 'on' : '', w * 7, w * 7 + 7, total)), ...dots());
    $('stRhythm').replaceChildren(...m.days.slice(1).map((d, k) => {
      const i = k + 1, held = m.pause && i === LATE_AT;
      return bar(!m.onTime(i) ? '' : held ? 'pause' : i > WASHES - m.rhythm ? 'in' : 'on', m.days[k] + .5, d + .5, total);
    }), ...dots());
    $('stWeeksN').textContent = m.calendar;
    $('stRhythmN').textContent = m.rhythm;
    const broke = late > GRACE && !style;
    $('stSay').textContent = `The calendar counts ${m.calendar}. Your rhythm counts ${m.rhythm}. ` + (
      style ? 'The paused weeks don’t count against you, so the streak picks up where it stopped.'
      : broke ? `Being ${word} late is past the three days of slack, so the streak starts again from that wash.`
      : m.calendar === m.rhythm ? 'Both rules agree when you wash every week.'
      : late ? `Being ${word} late is within the three days of slack, so nothing breaks.`
      : 'Every wash was on time. The calendar still sees an empty week and starts again.');
  }
  const chips = [...$('stGap').children];
  chips.forEach(c => c.addEventListener('click', () => {
    gap = +c.dataset.gap;
    chips.forEach(x => { x.classList.toggle('is-on', x === c); x.setAttribute('aria-pressed', String(x === c)); });
    draw();
  }));
  $('stLate').addEventListener('input', draw);
  $('stPause').addEventListener('click', () => { style = !style; $('stPause').setAttribute('aria-checked', String(style)); draw(); });
  draw();
})();

// Judge the product. Verdicts come from running Strand's own function on these listings.
(() => {
  const root = document.getElementById('sxJudge');
  if (!root) return;
  const $ = id => document.getElementById(id);
  const ITEMS = [
    { title: 'Hair Protecting Satin Bonnet, Night Sleeping Elastic Cap', shelf: 'Hair care', verdict: 'no', why: 'A bonnet is an accessory. That rules it out, even on the hair care shelf.' },
    { title: 'Cantu Shea Butter Leave-In Conditioning Repair Hair Cream', shelf: 'Skin care, lotion and moisturizer', verdict: 'yes', why: 'The title is clear, so the wrong shelf doesn’t matter. Saved as a leave-in conditioner.' },
    { title: 'Mayabeauty Double Sided Edge Control Hair Brush Comb', shelf: 'Hair care, combs and brushes', verdict: 'no', why: 'It says edge control, but it’s the brush and not the gel.' },
    { title: 'Nubian Heritage EVOO & Moringa Repair & Extend Pre-Shampoo Treatment', shelf: 'Bath and body, bar soap', verdict: 'yes', why: '“Pre-shampoo” settles it, whatever the shelf says. Saved as a pre-poo.' },
    { title: 'Curly Hair Solutions Rev Up Volumist', shelf: 'Hair care, styling products', verdict: 'yes', why: 'The name doesn’t say what it is, so the shelf decides. Strand leaves the type for you to pick.' },
    { title: 'Blueberry Bliss', shelf: 'No shelf given', verdict: 'unsure', why: 'No shelf, no brand, no clue. A name search leaves it out unless you type the full name. A barcode scan shows it, marked for you to check.' },
  ];
  const WORD = { yes: 'Strand keeps it', no: 'Strand drops it', unsure: 'Strand isn’t sure' };
  const clear = ITEMS.filter(x => x.verdict !== 'unsure').length;
  let at = 0, agreed = 0;
  const button = (text, run, go) => Object.assign(document.createElement('button'), { type: 'button', textContent: text, onclick: run, className: go ? 'go' : '' });
  const out = (head, text) => { const b = document.createElement('b'); b.textContent = head; $('jgOut').replaceChildren(b, text); };

  function ask(focus) {
    const it = ITEMS[at];
    $('jgCount').textContent = `${at + 1} of ${ITEMS.length}`;
    $('jgTitle').textContent = it.title;
    $('jgShelf').textContent = it.shelf === 'No shelf given' ? it.shelf : 'Filed under: ' + it.shelf;
    $('jgOut').replaceChildren();
    $('jgBtns').replaceChildren(button('Yes', () => answer('yes')), button('No', () => answer('no')));
    if (focus) $('jgTitle').focus({ preventScroll: true });
  }
  function answer(mine) {
    const it = ITEMS[at], same = mine === it.verdict, done = at === ITEMS.length - 1;
    if (same) agreed++;
    out(it.verdict === 'unsure' ? WORD.unsure : `${WORD[it.verdict]}. ${same ? 'So did you.' : 'You didn’t.'}`, it.why);
    const next = button(done ? 'See how you did' : 'Next', done ? finish : () => { at++; ask(true); }, true);
    $('jgBtns').replaceChildren(next);
    next.focus({ preventScroll: true });
  }
  function finish() {
    $('jgCount').textContent = 'Done';
    $('jgTitle').textContent = `You and Strand agreed on ${agreed} of ${clear}`;
    $('jgShelf').textContent = 'The last one didn’t count. Strand wasn’t sure about it.';
    out('Keyword rules have limits', 'If you disagreed, you may be right. Strand only knows what the listing says.');
    const again = button('Start again', () => { at = agreed = 0; ask(true); });
    $('jgBtns').replaceChildren(again);
    again.focus({ preventScroll: true });
  }
  ask();
})();
