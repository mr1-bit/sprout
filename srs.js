// Spaced repetition: SM-2 style scheduling, close to classic Anki.
// Grades: 1 Again, 2 Hard, 3 Good, 4 Easy. No DOM code here, so it can be tested in Node.
(function (root) {
  const MIN = 60000;
  const ROLLOVER_HOUR = 4; // a "day" starts at 04:00 local time
  const LEARN_STEPS = [1, 10]; // minutes
  const RELEARN_STEPS = [10];

  function dayStart(now) {
    const d = new Date(now);
    if (d.getHours() < ROLLOVER_HOUR) d.setDate(d.getDate() - 1);
    d.setHours(ROLLOVER_HOUR, 0, 0, 0);
    return d.getTime();
  }
  function addDays(now, days) {
    const d = new Date(dayStart(now));
    d.setDate(d.getDate() + days); // calendar days, safe across DST changes
    return d.getTime();
  }
  const newCard = () => ({ state: 'new', step: 0, ease: 2.5, interval: 0, due: 0, reps: 0, lapses: 0 });

  function toReview(c, interval, now) {
    c.state = 'review';
    c.step = 0;
    c.interval = Math.min(36500, Math.max(1, Math.round(interval)));
    c.due = addDays(now, c.interval);
  }

  function schedule(card, grade, now = Date.now()) {
    const c = { ...card, reps: card.reps + 1 };
    if (c.state === 'review') {
      const i = c.interval;
      if (grade === 1) {
        c.lapses++;
        c.ease = Math.max(1.3, c.ease - 0.2);
        c.state = 'relearning';
        c.step = 0;
        c.interval = 1;
        c.due = now + RELEARN_STEPS[0] * MIN;
        return c;
      }
      const hard = Math.max(i + 1, Math.round(i * 1.2));
      const good = Math.max(hard + 1, Math.round(i * c.ease));
      const easy = Math.max(good + 1, Math.round(i * c.ease * 1.3));
      if (grade === 2) c.ease = Math.max(1.3, c.ease - 0.15);
      if (grade === 4) c.ease += 0.15;
      toReview(c, [hard, good, easy][grade - 2], now);
      return c;
    }
    const relearning = c.state === 'relearning';
    const steps = relearning ? RELEARN_STEPS : LEARN_STEPS;
    if (!relearning) c.state = 'learning';
    if (grade === 1) {
      c.step = 0;
      c.due = now + steps[0] * MIN;
    } else if (grade === 2) {
      const mins = c.step === 0 && steps.length > 1 ? (steps[0] + steps[1]) / 2 : steps[c.step];
      c.due = now + mins * MIN;
    } else if (grade === 3) {
      if (c.step + 1 < steps.length) {
        c.step++;
        c.due = now + steps[c.step] * MIN;
      } else toReview(c, relearning ? c.interval : 1, now);
    } else toReview(c, relearning ? c.interval + 1 : 4, now);
    return c;
  }

  function isDue(c, now = Date.now()) {
    if (!c || c.state === 'new') return false;
    return c.due <= now;
  }

  function preview(card, grade, now = Date.now()) {
    const n = schedule(card, grade, now);
    if (n.state === 'review') {
      const d = n.interval;
      return d < 30 ? d + 'd' : d < 365 ? Math.round(d / 30) + 'mo' : (d / 365).toFixed(1) + 'y';
    }
    return Math.round((n.due - now) / MIN) + 'm';
  }

  // Answer checking -----------------------------------------------------------
  // Stress marks are optional and ё is commonly written as е, so neither counts as a mistake.
  // Only the stress accents are removed: й must stay different from и.
  const clean = s => s.normalize('NFD').replace(/[\u0300\u0301]/g, '').normalize('NFC')
    .toLowerCase().replace(/ё/g, 'е').replace(/\([^)]*\)/g, '')
    .replace(/[?!.,;:"“”«»—–]/g, '').replace(/[’']/g, "'").replace(/\s+/g, ' ').trim();

  function distance(a, b) {
    let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const row = [i];
      for (let j = 1; j <= b.length; j++)
        row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = row;
    }
    return prev[b.length];
  }

  // Returns 'exact', 'close' (one-letter typo) or 'wrong'.
  function check(input, answer) {
    const got = clean(input);
    if (!got) return 'wrong';
    const options = answer.split(/\s*[\/;|]\s*/).map(clean).filter(Boolean);
    if (options.includes(got)) return 'exact';
    return options.some(o => o.length >= 5 && distance(o, got) === 1) ? 'close' : 'wrong';
  }

  // Importing words -----------------------------------------------------------
  const RU_KEYS = ['ru', 'russian', 'word', 'answer', 'back'];
  const EN_KEYS = ['en', 'english', 'translation', 'meaning', 'prompt', 'front'];
  const HINT_KEYS = ['translit', 'transliteration', 'pronunciation'];
  const cyrillic = s => /[\u0400-\u04ff]/.test(s);
  const text = v => Array.isArray(v) ? v.map(text).filter(Boolean).join(' / ')
    : typeof v === 'string' || typeof v === 'number' ? String(v).trim() : '';

  // Turns [prompt, russian, hint?] rows into clean cards, fixing swapped columns.
  function tidy(rows) {
    const seen = new Set(), cards = [];
    let skipped = 0;
    for (let [q, a, hint] of rows) {
      if (cyrillic(q) && !cyrillic(a)) [q, a] = [a, q];
      if (!q || !a || !cyrillic(a) || seen.has(q + '\n' + a)) { skipped++; continue; }
      seen.add(q + '\n' + a);
      cards.push(hint ? [q, a, hint] : [q, a]);
    }
    return { cards, skipped };
  }

  // Accepts a list of objects or pairs, an {english: russian} map, or {name, words}.
  function parseJSON(source) {
    let data = JSON.parse(source.replace(/^\uFEFF/, ''));
    let name = '';
    if (data && !Array.isArray(data) && typeof data === 'object') {
      const list = data.words || data.cards;
      if (list && typeof list === 'object') { name = text(data.name || data.title); data = Array.isArray(list) ? list : Object.entries(list); }
      else data = Object.entries(data);
    }
    if (!Array.isArray(data)) throw new Error('Expected a list of words');
    const pick = (o, keys) => {
      const lower = Object.fromEntries(Object.entries(o).map(([k, v]) => [k.toLowerCase(), v]));
      return text(lower[keys.find(k => k in lower)]);
    };
    const rows = data.map(w => Array.isArray(w) ? [text(w[0]), text(w[1]), text(w[2])]
      : w && typeof w === 'object' ? [pick(w, EN_KEYS), pick(w, RU_KEYS), pick(w, HINT_KEYS)]
      : ['', '']);
    return { name, ...tidy(rows) };
  }

  const api = { newCard, schedule, isDue, preview, check, tidy, parseJSON, dayStart };
  if (typeof module !== 'undefined') module.exports = api;
  else root.SRS = api;
})(this);
