// Investing goal: what you put in this month toward GOAL, one tap at a time. Starts fresh each month.
const GOAL = 500;   // dollars a month. Ask Claude to change it
const M = Modifier, P = ColorProvider;
const K = { ground: P("#FBFBF8", "#1E2024"), ink: P("#141517", "#F2F2F3"), soft: P("#555A61", "#A9ADB4"), muted: P("#5F646B", "#9DA1A8"), accent: P("#FF4F00", "#FF6A26"), onAccent: P("#141517", "#141517"), track: P("#E3E4E7", "#34373D"), ink25: P("#C4C6CA", "#55585E"), line: P("#9EA3AA", "#6A6F77") };
const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;                                           // month: 1 to 12. dayAt(2026, 11, 31) is Dec 1
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };   // each format is made 1 time: to make one is slow
const dayOf = (when, zone) => {   // NaN when there is no date: null, "", a text that is no date. Guard it, and show a dash
  if (typeof when === "string" && /^\d{4}-\d{2}-\d{2}([T ][\d:.]+)?$/.test(when)) return dayAt(+when.slice(0, 4), +when.slice(5, 7), +when.slice(8, 10));
  if (typeof when === "number" && Math.abs(when) < 1e7) return when;   // a day already
  const date = new Date(typeof when === "number" && when >= 1e9 && when < 4e9 ? when * 1000 : when ?? NaN), p = {};   // 1e9 to 4e9 are the seconds of 2001 to 2096. As ms they would be 5 weeks of 1970
  if (isNaN(date)) return NaN;
  for (const { type, value } of formatOf("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(date)) p[type] = +value;
  return dayAt(p.year, p.month, p.day);
};
const partsOf = day => { const d = new Date(day * DAY); return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, n: d.getUTCDate(), weekday: d.getUTCDay() }; };   // weekday: 0 is Sunday
const sayDay = (day, locale, options = { weekday: "short", month: "short", day: "numeric" }) => formatOf(locale, { ...options, timeZone: "UTC" }).format(new Date(day * DAY));   // the weekday and the date from 1 number: "Sat, Nov 14"
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });
const edge = ctx => (ctx.width < 150 || ctx.height < 130 ? 16 : 20);
const say = (text, size, weight, color, m = M, more) => Text(String(text), m, { fontSize: size, fontWeight: weight, color, letterSpacing: 0, maxLines: 1, overflow: TextOverflow.Ellipsis, ...(more?.maxLines > 1 && size < 20 ? { lineHeight: size * 1.3 } : {}), ...more });
const heroSize = (value, room, most = 34) => [48, 34, 28].find(s => s <= most && [...String(value)].reduce((w, c) => w + (/[a-z .,:]/.test(c) ? 0.52 : c > '\u2E7F' ? 1 : 0.6), 0) * s <= room * 0.92) ?? 20;
const hero = (K, value, room, m = M, most = 34) => say(value, heroSize(value, room, most), FontWeight.Bold, K.ink, m, { maxLines: 2 });
const label = (K, text, icon, m = M) => Row(m, { verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(6) }, icon ? Icon(icon, M.size(20), { tint: K.ink }) : null, say(text, 15, FontWeight.Normal, K.soft));
const pill = (text, onClick, fill, ink, m = M, high = 40, icon, enabled = true) => Button(m.height(high), { onClick, enabled, shape: CircleShape, colors: ButtonDefaults.buttonColors({ containerColor: fill, contentColor: ink }), contentPadding: PaddingValues({ start: icon ? 12 : 14, end: icon ? 16 : 14 }) }, icon ? [Icon(icon, M.size(20), { bold: true }), Spacer(M.width(6))] : null, say(text, 15, FontWeight.SemiBold));
const quiet = (K, text, onClick, size = 15, m = M, high = 32) => OutlinedButton(m.height(high), { onClick, shape: CircleShape, border: BorderStroke(1, K.line), colors: ButtonDefaults.outlinedButtonColors({ contentColor: K.ink }), contentPadding: PaddingValues({ horizontal: 12 }) }, say(text, size, FontWeight.Medium));
const disc = (icon, says, onClick, fill, ink, m = M, size = 40, enabled = true) => FilledIconButton(m.size(size), { onClick, enabled, colors: IconButtonDefaults.filledIconButtonColors({ containerColor: fill, contentColor: ink }) }, Icon(icon, M.size(20), { bold: true, contentDescription: says }));
const paint = (d, parts) => parts.flat(20).forEach(part => part && part(d));
const scene = (w, h, ...parts) => Canvas(M.size(w, h), d => paint(d, parts));
const rect = (x, y, w, h, color, r = 0, more) => d => d.drawRoundRect({ color, topLeft: Offset(x, y), size: Size(w, h), cornerRadius: CornerRadius(Math.min(r, w / 2, h / 2)), ...more });   // r 99: a pill
const { Normal, SemiBold } = FontWeight;
const money = n => "$" + Math.round(n).toLocaleString("en-US");
const monthKey = (now, zone) => { const p = partsOf(dayOf(now, zone)); return p.year * 12 + p.month - 1; };   // months since year 0
const monthName = (k, locale, form = "short") => sayDay(dayAt(Math.floor(k / 12), k % 12 + 1, 1), locale, { month: form });

widget = {
  initialState: { months: {}, undo: [] },   // months: month key -> dollars put in
  refreshMinutes: 720,
  timeline(ctx) { return midnights(ctx.now); },   // a new month starts at midnight
  actions: {
    add(ctx, a) { const s = ctx.state, k = monthKey(ctx.now, ctx.timeZone), by = a?.by ?? 50; s.months[k] = (s.months[k] ?? 0) + by; s.undo = [...s.undo, { k, by }].slice(-20);
      for (const m of Object.keys(s.months)) if (+m < k - 24) delete s.months[m]; },
    undo(ctx) { const s = ctx.state, last = s.undo.pop(); if (last && s.months[last.k] != null) s.months[last.k] = Math.max(0, s.months[last.k] - last.by); },
  },
  render(ctx) {
    const W = ctx.width, H = ctx.height, E = edge(ctx), f = ctx.size, fs = ctx.fontScale, s = ctx.state, k = monthKey(ctx.now, ctx.timeZone);
    const inW = W - 2 * E, inH = H - 2 * E, hs = inH < 150 ? 28 : 34, line = sz => sz * 1.2 * fs, got = s.months[k] ?? 0, left = Math.max(0, GOAL - got);
    const canUndo = s.undo.some(u => u.k === k);
    // Narrow: the label says "To invest" and the hero is the bare amount.
    const narrowAt = w => w < 160 * fs;
    const lbl = w => label(K, left === 0 ? "Invested" : narrowAt(w) ? "To invest" : w >= 190 * fs ? "Invested in " + monthName(k, ctx.locale, "long") : "Investing goal");
    const heroText = w => (left === 0 ? "Goal hit" : narrowAt(w) ? money(left) : money(left) + " to go");
    const meta = w => say(money(got) + " of " + money(GOAL) + (w >= 170 * fs ? " goal" : ""), 15, Normal, K.soft, got === 0 ? M.alpha(0) : M);
    const head = (w, withMeta) => Column(M.fillMaxWidth(), lbl(w), Spacer(M.height(4)), hero(K, heroText(w), w, M, hs), withMeta ? [Spacer(M.height(4)), meta(w)] : null);
    const headH = withMeta => line(15) + 4 + line(hs) * (hs > 30 ? 1 : 1) + (withMeta ? 4 + line(15) : 0);
    // The bars: one a month, this month lit in its track (the track's top is the goal), past months grow out of a dot. axis: dollar marks at the start.
    const bars = (w, h, most, labels, axis) => {
      const lab = labels && h >= 70 ? line(13) + 6 : 0, bh = Math.max(12, h - lab), aw = axis ? 44 : 0, cw = w - aw, n = Math.max(3, Math.min(most, Math.floor(cw / 30))), slot = cw / n, bw = Math.min(28, Math.max(8, slot * 0.55));
      const ks = Array.from({ length: n }, (_, i) => k - n + 1 + i), amt = m => s.months[m] ?? 0, marks = bh >= 200 ? 5 : bh >= 100 ? 3 : 2;
      const parts = ks.map((m, i) => { const x = i * slot + (slot - bw) / 2, share = Math.min(1, amt(m) / GOAL), hh = Math.max(bw, share * bh);
        return m === k ? [rect(x, 0, bw, bh, K.track, 99), rect(x, bh - hh, bw, hh, K.accent, 99)] : rect(x, bh - hh, bw, hh, amt(m) >= GOAL ? K.ink : K.ink25, 99); });
      const axisCol = Column(M.width(aw).height(bh), { verticalArrangement: Arrangement.SpaceBetween }, Array.from({ length: marks }, (_, i) => say(money(GOAL * (marks - 1 - i) / (marks - 1)), 13, Normal, K.muted)));
      return Column(M.width(w).semantics({ contentDescription: ks.map(m => monthName(m, ctx.locale) + " " + money(amt(m))).join(", ") + ", goal " + money(GOAL) }), { verticalArrangement: Arrangement.spacedBy(6) },
        Row(axis ? axisCol : null, scene(cw, bh, parts)),
        lab ? Row(M.fillMaxWidth().padding({ start: aw }), ks.map(m => say(monthName(m, ctx.locale, slot < 28 ? "narrow" : "short"), 13, m === k ? SemiBold : Normal, m === k ? K.ink : K.muted, M.weight(1), { textAlign: TextAlign.Center }))) : null);
    };
    const tight = inW < 120 * fs;
    const undo = () => disc("arrowBendUpLeft", "Undo", action("undo"), K.track, K.ink, M, tight ? 36 : 40, canUndo);
    const add50 = m => Button(m.height(40), { onClick: action("add", { by: 50 }), shape: CircleShape, colors: ButtonDefaults.buttonColors({ containerColor: K.accent, contentColor: K.onAccent }), contentPadding: PaddingValues({ horizontal: tight ? 6 : 14 }) }, say("+$50", 15, SemiBold));
    const add100 = m => OutlinedButton(m.height(40), { onClick: action("add", { by: 100 }), shape: CircleShape, border: BorderStroke(1, K.line), colors: ButtonDefaults.outlinedButtonColors({ contentColor: K.ink }), contentPadding: PaddingValues({ horizontal: 14 }) }, say("+$100", 15, SemiBold));
    const gap8 = { horizontalArrangement: Arrangement.spacedBy(8), verticalAlignment: Alignment.CenterVertically };
    const keys = w => w >= 280 * fs ? Row(M.fillMaxWidth(), gap8, add50(M.weight(1)), add100(M.weight(1)), undo()) : Row(M.fillMaxWidth(), gap8, add50(M.weight(1)), undo());
    const shell = node => Surface({ color: K.ground, contentColor: K.ink }, node);
    const pad = M.fillMaxSize().padding(E);
    if (f === "wide" && H < 160) { const hw = inW - 84 - 40 - 16;
      return shell(Row(pad, gap8, Column(M.weight(1), lbl(hw), hero(K, heroText(hw), hw, M, 28)), add50(M.width(84)), undo())); }
    if (f === "small") {
      const withMeta = inH - headH(true) - 52 - 8 >= 32, room = inH - headH(withMeta) - 52 - 8;
      return shell(Column(pad, head(inW, withMeta), Spacer(M.height(8)), room >= 20 ? bars(inW, room, 4, false) : null, Spacer(M.weight(1)), Spacer(M.height(12)), keys(inW)));
    }
    if (f === "wide") {
      const col = (inW - 16) / 2, withMeta = inH - 52 >= headH(true);
      return shell(Column(pad, Row(M.weight(1).fillMaxWidth(), { horizontalArrangement: Arrangement.spacedBy(16) }, Column(M.weight(1), head(col, withMeta)), bars(col, inH - 52, 6, true)), Spacer(M.height(12)), keys(inW)));
    }
    const year = Object.keys(s.months).filter(m => Math.floor(m / 12) === Math.floor(k / 12)).reduce((t, m) => t + s.months[m], 0);
    const twoRows = f === "tall" && inH >= 330 * fs, btnH = twoRows ? 92 : 40, statH = f === "large" ? line(15) + 12 : 0;
    // Large and high: what the goal adds up to (money put in, no growth assumed), with this year's total.
    const facts = [[Math.floor(k / 12) + " so far", money(year)], ["Each year at goal", money(GOAL * 12)], ["5 years at goal", money(GOAL * 60)], ["10 years at goal", money(GOAL * 120)], ["Each week at goal", money(GOAL * 12 / 52)]];
    const rowsN = f === "large" ? Math.max(0, Math.min(5, Math.floor((inH - headH(true) - 16 - 16 - 110 - 12 - 40) / (44 * fs)))) : 0, block = rowsN >= 2;
    const list = Column(M.fillMaxWidth(), facts.slice(0, rowsN).map((r, i) => [i ? HorizontalDivider({ thickness: 1, color: K.track }) : null,
      Row(M.fillMaxWidth().heightIn({ min: 44 }), { verticalAlignment: Alignment.CenterVertically }, say(r[0], 15, Normal, K.soft, M.weight(1)), say(r[1], 15, SemiBold, K.ink, M, { fontFeatureSettings: "tnum" }))]));
    const room = inH - headH(true) - 16 - 12 - btnH - (block ? 16 + rowsN * 44 * fs + 12 : statH);
    const buttons = twoRows ? Column(M.fillMaxWidth(), { verticalArrangement: Arrangement.spacedBy(12) }, Row(M.fillMaxWidth(), gap8, add50(M.weight(1)), undo()), add100(M.fillMaxWidth())) : keys(inW);
    return shell(Column(pad, head(inW, true), Spacer(M.height(16)), bars(inW, room, f === "large" ? 6 : 4, true, true), Spacer(M.weight(1)),
      block ? [Spacer(M.height(16)), list] : f === "large" ? [say(Math.floor(k / 12) + " so far: " + money(year), 15, Normal, K.soft), Spacer(M.height(12))] : null, Spacer(M.height(12)), buttons));
  },
};
