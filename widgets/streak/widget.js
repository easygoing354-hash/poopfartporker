// No-spend streak: tap "No spend today" each night. A day with no tap ends the streak.
const M = Modifier, P = ColorProvider;
const K = { ground: P("#FBFBF8", "#1E2024"), ink: P("#141517", "#F2F2F3"), soft: P("#555A61", "#A9ADB4"), muted: P("#5F646B", "#9DA1A8"), accent: P("#FF4F00", "#FF6A26"), onAccent: P("#141517", "#141517"), line: P("#9EA3AA", "#6A6F77") };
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
const count = (n, one, many = one + "s") => n + " " + (+n === 1 ? one : many);                                       // "1 day", "2 days", "0 days"
const daysFrom = (first, n) => Array.from({ length: n }, (_, i) => first + i);                                      // a forecast: daysFrom(dayOf(now, zone), 5)
const weekOf = (day, firstWeekday = 0) => daysFrom(day - (partsOf(day).weekday - firstWeekday + 7) % 7, 7);         // the 7 days of the week that holds the day. firstWeekday: 0 Sunday, 1 Monday
const sayDay = (day, locale, options = { weekday: "short", month: "short", day: "numeric" }) => formatOf(locale, { ...options, timeZone: "UTC" }).format(new Date(day * DAY));   // the weekday and the date from 1 number: "Sat, Nov 14"
const weekdayLabels = (locale, firstWeekday = 0, width = "narrow") => daysFrom(3 + firstWeekday, 7).map(day => sayDay(day, locale, { weekday: width }));   // the head of the grid, in the same order
const streak = (markOf, today) => { if (markOf(today) === false) return 0; let n = 0; for (let day = markOf(today) ? today : today - 1; markOf(day) && n < 3660; day--) n++; return n; };
const bestStreak = (markOf, first, today) => { let best = 0, run = 0; for (let day = first; day <= today; day++) { run = markOf(day) ? run + 1 : 0; best = Math.max(best, run); } return best; };
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });
const edge = ctx => (ctx.width < 150 || ctx.height < 130 ? 16 : 20);
const say = (text, size, weight, color, m = M, more) => Text(String(text), m, { fontSize: size, fontWeight: weight, color, letterSpacing: 0, maxLines: 1, overflow: TextOverflow.Ellipsis, ...(more?.maxLines > 1 && size < 20 ? { lineHeight: size * 1.3 } : {}), ...more });
const heroSize = (value, room, most = 34) => [48, 34, 28].find(s => s <= most && [...String(value)].reduce((w, c) => w + (/[a-z .,:]/.test(c) ? 0.52 : c > '\u2E7F' ? 1 : 0.6), 0) * s <= room * 0.92) ?? 20;
const hero = (K, value, room, m = M, most = 34) => say(value, heroSize(value, room, most), FontWeight.Bold, K.ink, m, { maxLines: 2 });
const label = (K, text, icon, m = M) => Row(m, { verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(6) }, icon ? Icon(icon, M.size(20), { tint: K.ink }) : null, say(text, 15, FontWeight.Normal, K.soft));
const pill = (text, onClick, fill, ink, m = M, high = 40, icon, enabled = true) => Button(m.height(high), { onClick, enabled, shape: CircleShape, colors: ButtonDefaults.buttonColors({ containerColor: fill, contentColor: ink }), contentPadding: PaddingValues({ start: icon ? 12 : 14, end: icon ? 16 : 14 }) }, icon ? [Icon(icon, M.size(20), { bold: true }), Spacer(M.width(6))] : null, say(text, 15, FontWeight.SemiBold));
const { Normal, SemiBold, Bold } = FontWeight;
const undoButton = (text, m) => OutlinedButton(m.height(40), { onClick: action("undo"), shape: CircleShape, border: BorderStroke(1, K.line), colors: ButtonDefaults.outlinedButtonColors({ contentColor: K.ink }), contentPadding: PaddingValues({ start: 12, end: 16 }) }, Icon("arrowBendUpLeft", M.size(20), { bold: true }), Spacer(M.width(6)), say(text, 15, SemiBold));

widget = {
  initialState: { log: {}, first: null },   // log: day number -> true for a no-spend day
  refreshMinutes: 720,
  timeline(ctx) { return midnights(ctx.now); },   // a new day can end the streak
  actions: {
    done(ctx) { const s = ctx.state, t = dayOf(ctx.now, ctx.timeZone); s.log[t] = true; s.first = s.first == null ? t : Math.min(s.first, t);
      for (const k of Object.keys(s.log)) if (+k < t - 400) delete s.log[k]; s.first = Math.max(s.first, t - 400); },
    undo(ctx) { delete ctx.state.log[dayOf(ctx.now, ctx.timeZone)]; },
  },
  render(ctx) {
    const W = ctx.width, H = ctx.height, E = edge(ctx), f = ctx.size, fs = ctx.fontScale, s = ctx.state, today = dayOf(ctx.now, ctx.timeZone);
    const mark = d => s.log[d], n = streak(mark, today), best = s.first == null ? 0 : bestStreak(mark, s.first, today), doneToday = mark(today) === true;
    const inW = W - 2 * E, inH = H - 2 * E, hs = inH < 150 ? 28 : 34, line = sz => sz * 1.2 * fs;
    const words = n + (n === 1 ? " day" : " days");
    const meta = w => say(n === 0 && !doneToday ? "Start tonight" : best > n && w >= 170 * fs ? "in a row · best " + best : "in a row", 15, Normal, K.soft);
    const head = (w, withMeta) => Column(M.fillMaxWidth(), label(K, w < 130 * fs ? "No spend" : "No-spend streak"), Spacer(M.height(4)), hero(K, words, w, M, hs), withMeta ? [Spacer(M.height(4)), meta(w)] : null);
    const headH = withMeta => line(15) + 4 + line(hs) + (withMeta ? 4 + line(15) : 0);
    const button = (w, m = M.fillMaxWidth()) => doneToday ? undoButton(w < 170 * fs ? "Undo" : "Undo today", m) : pill(w < 170 * fs ? "No spend" : "No spend today", action("done"), K.accent, K.onAccent, m);
    // The dots: the last weeks, a row a week, an orange dot for each no-spend day, today ringed.
    const dots = (w, h, labels, least = 1) => {
      const lab = labels && h >= 80 ? line(13) + 6 : 0, room = h - lab, dw = Math.min(w, room * 7 / least), rows = Math.max(1, Math.min(26, Math.floor(room / (dw / 7))));
      const first = weekOf(today)[0] - 7 * (rows - 1), data = daysFrom(first, rows * 7).map(d => (d <= today && mark(d) === true ? 1 : 0));
      return Column(M.width(dw), { verticalArrangement: Arrangement.spacedBy(6) },
        lab ? Row(M.fillMaxWidth(), weekdayLabels(ctx.locale, 0).map(t => say(t, 13, Normal, K.muted, M.weight(1), { textAlign: TextAlign.Center }))) : null,
        Dots(M.fillMaxWidth().semantics({ contentDescription: "No-spend days, the last " + rows + " weeks" }), { data, columns: 7, gap: 0.3, color: K.accent, today: today - first, shape: "circle" }));
    };
    const shell = node => Surface({ color: K.ground, contentColor: K.ink }, node);
    const pad = M.fillMaxSize().padding(E);
    if (f === "wide" && H < 160) {
      const bw = Math.min(150, inW * 0.4), weekRoom = inW - 110 - bw - 32;
      return shell(Row(pad, { verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(16) },
        Column(M.weight(1), label(K, "No spend"), hero(K, words, 110, M, 28)), weekRoom >= 98 ? dots(Math.min(weekRoom, 168), weekRoom / 7) : null, button(bw, M.width(bw))));
    }
    if (f === "small") {
      const withMeta = inH - headH(true) - 52 - 12 >= 30, room = inH - headH(withMeta) - 52 - 12;
      return shell(Column(pad, head(inW, withMeta), Spacer(M.height(12)), room >= 14 ? dots(inW, room) : null, Spacer(M.weight(1)), Spacer(M.height(12)), button(inW)));
    }
    if (f === "wide") {
      const col = (inW - 16) / 2;
      return shell(Row(pad, { horizontalArrangement: Arrangement.spacedBy(16) },
        Column(M.weight(1).fillMaxHeight(), head(col, true), Spacer(M.weight(1)), button(col)),
        Box(M.weight(1).fillMaxHeight(), { contentAlignment: Alignment.CenterEnd }, dots(col, inH, true))));
    }
    const p = partsOf(today), month = daysFrom(dayAt(p.year, p.month, 1), p.n).filter(d => mark(d) === true).length;
    const stat = f === "large" ? sayDay(today, ctx.locale, { month: "long" }) + ": " + month + " of " + p.n + " days" : "Best " + Math.max(best, n) + (Math.max(best, n) === 1 ? " day" : " days");
    const room = inH - headH(true) - 16 - 12 - 52 - line(15);
    return shell(Column(pad, head(inW, true), Spacer(M.height(16)), dots(inW, room, true, 4), Spacer(M.weight(1)), say(stat, 15, Normal, K.soft, f === "tall" && best === 0 ? M.alpha(0) : M), Spacer(M.height(12)), button(inW)));
  },
};
