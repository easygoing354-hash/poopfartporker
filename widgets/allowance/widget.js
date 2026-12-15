// Daily allowance: what is left to spend today, from a monthly budget. Tap an amount when you buy something.
const BUDGET = 2500;          // monthly spending budget in dollars
const AMOUNTS = [5, 10, 20];  // the buttons
const M = Modifier, P = ColorProvider, { Normal, Medium, SemiBold, Bold } = FontWeight, middle = Alignment.CenterVertically, center = Alignment.Center;
const K = { ground: P("#FBFBF8", "#1E2024"), ink: P("#141517", "#F2F2F3"), soft: P("#555A61", "#A9ADB4"), muted: P("#5F646B", "#9DA1A8"), accent: P("#FF4F00", "#FF6A26"), onAccent: P("#141517", "#141517"), track: P("#E3E4E7", "#34373D"), line: P("#9EA3AA", "#6A6F77"), ink25: P("#CFD1D4", "#4A4D53") };

// SYSTEM, as it is
const edge = ctx => (ctx.width < 150 || ctx.height < 130 ? 16 : 20);
const say = (text, size, weight, color, m = M, more) => Text(String(text), m, { fontSize: size, fontWeight: weight, color, letterSpacing: 0, maxLines: 1, overflow: TextOverflow.Ellipsis, ...(more?.maxLines > 1 && size < 20 ? { lineHeight: size * 1.3 } : {}), ...more });
const label = (K, text, icon, m = M) => Row(m, { verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(6) }, icon ? Icon(icon, M.size(20), { tint: K.ink }) : null, say(text, 15, FontWeight.Normal, K.soft));
const heroSize = (value, room, most = 34) => [48, 34, 28].find(s => s <= most && [...String(value)].reduce((w, c) => w + (/[a-z .,:]/.test(c) ? 0.52 : c > '⹿' ? 1 : 0.6), 0) * s <= room * 0.92) ?? 20;
const hero = (K, value, room, m = M, most = 34) => say(value, heroSize(value, room, most), FontWeight.Bold, K.ink, m, { maxLines: 2, fontFeatureSettings: "tnum" });
const disc = (icon, says, onClick, fill, ink, m = M, size = 40, enabled = true) => FilledIconButton(m.size(size), { onClick, enabled, colors: IconButtonDefaults.filledIconButtonColors({ containerColor: fill, contentColor: ink }) }, Icon(icon, M.size(20), { bold: true, contentDescription: says }));

// DATES, as they are
const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const partsOf = day => { const d = new Date(day * DAY); return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, n: d.getUTCDate(), weekday: d.getUTCDay() }; };
const daysInMonth = (year, month) => partsOf(dayAt(year, month + 1, 0)).n;
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });
const dayKey = (ms, tz) => new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(new Date(ms));

const money = n => "$" + Math.round(n).toLocaleString("en-US");

// The month so far: spent, today's share of what is left, and where spending should be by tonight.
function stats(ctx) {
  const key = dayKey(ctx.now, ctx.timeZone), [y, m, d] = key.split("-").map(Number), month = key.slice(0, 7), log = ctx.state.log;
  let spent = 0;
  for (const k in log) if (k.startsWith(month)) spent += log[k];
  const dim = daysInMonth(y, m), todaySpent = log[key] ?? 0, before = spent - todaySpent;
  const allowance = Math.max(0, BUDGET - before) / (dim - d + 1);
  return { key, y, m, d, dim, month, spent, allowance, leftToday: allowance - todaySpent, leftMonth: BUDGET - spent, pace: (BUDGET * d) / dim };
}

const lane = (K, share, head, says) => Box(M.fillMaxWidth().height(36).semantics({ contentDescription: says }), { contentAlignment: Alignment.CenterStart }, Box(M.fillMaxWidth().height(12).background(K.track, CircleShape)), Row(M.fillMaxWidth(), { verticalAlignment: Alignment.CenterVertically }, Box(M.weight(Math.max(0.001, share || 0)).height(12).background(K.accent, RoundedCornerShape({ topStart: 6, bottomStart: 6 }))), Box(M.size(36).background(K.accent, CircleShape), { contentAlignment: Alignment.Center }, head), Spacer(M.weight(Math.max(0.001, 1 - (share || 0))))));   // head: a glyph or Icon of 20 in K.onAccent

// The lane: the month's budget from $0 to the end, orange up to what is spent, an ink tick (behind it) where spending should be by tonight.
function laneOf(s) {
  const share = Math.min(1, s.spent / BUDGET), pace = Math.min(1, s.pace / BUDGET), w = v => M.weight(Math.max(0.001, v));
  const says = "Spent " + money(s.spent) + " of " + money(BUDGET) + ", should be about " + money(s.pace) + " by tonight";
  const tick = Row(M.fillMaxWidth(), { verticalAlignment: middle }, Spacer(w(pace)), Box(M.size(4, 36).background(K.ink, CircleShape)), Spacer(w(1 - pace)));
  return Box(M.fillMaxWidth().height(36), { contentAlignment: Alignment.CenterStart }, tick, lane(K, share, Icon("dollarSign", M.size(20), { tint: K.onAccent, bold: true }), says));
}
const ends = room => Row(M.fillMaxWidth().padding({ top: 4 }), say("$0", 13, Normal, K.muted), Spacer(M.weight(1)), say(money(BUDGET) + (room >= 200 ? " budget" : ""), 13, Normal, K.muted));

// This month by day: past days show what was spent (a dot for nothing), today in ink, days to come show the daily allowance as pale bars.
function history(ctx, s, room) {
  const gap = room < 300 ? 1 : 2, w = Math.max(6, (room - gap * (s.dim - 1)) / s.dim);
  const vals = Array.from({ length: s.dim }, (_, i) => (i + 1 <= s.d ? ctx.state.log[s.month + "-" + String(i + 1).padStart(2, "0")] ?? 0 : 0));
  const top = Math.max(s.allowance * 1.5, ...vals, 1);
  return Row(M.fillMaxSize().semantics({ contentDescription: "Spending by day this month, and " + money(s.allowance) + " a day for the days to come" }), { verticalAlignment: Alignment.Bottom, horizontalArrangement: Arrangement.spacedBy(gap) },
    vals.map((v, i) => Box(M.weight(1).fillMaxHeight(), { contentAlignment: Alignment.BottomCenter },
      i + 1 > s.d ? Box(M.fillMaxWidth().fillMaxHeight(Math.min(1, s.allowance / top)).heightIn({ min: w }).background(K.track, RoundedCornerShape(3)))
        : Box(M.fillMaxWidth().fillMaxHeight(Math.min(1, v / top)).heightIn({ min: w }).background(i + 1 === s.d ? K.ink : v > 0 ? K.accent : K.ink25, CircleShape)))));
}

const amt = (by, main, m, fs = 15, high = 40) => {
  const look = { onClick: action("add", { by }), shape: CircleShape, contentPadding: PaddingValues({ horizontal: 6 }) };
  return main
    ? Button(m.height(high), { ...look, colors: ButtonDefaults.buttonColors({ containerColor: K.accent, contentColor: K.onAccent }) }, say("+$" + by, fs, SemiBold))
    : OutlinedButton(m.height(high), { ...look, border: BorderStroke(1.5, K.line), colors: ButtonDefaults.outlinedButtonColors({ contentColor: K.ink }) }, say("+$" + by, fs, SemiBold));
};

widget = {
  initialState: { log: {}, undo: [] },
  refreshMinutes: 720,
  timeline(ctx) { return midnights(ctx.now); },
  actions: {
    add(ctx, a) {
      const by = AMOUNTS.includes(a?.by) ? a.by : 10, k = dayKey(ctx.now, ctx.timeZone), log = ctx.state.log;
      log[k] = Math.min(99999, (log[k] ?? 0) + by);
      ctx.state.undo = [...ctx.state.undo.slice(-19), { k, by }];
      const [y, m] = k.split("-").map(Number), keep = new Date(Date.UTC(y, m - 2, 1)).toISOString().slice(0, 7);   // this month and the last
      for (const old in log) if (old.slice(0, 7) < keep) delete log[old];
    },
    undo(ctx) {
      const u = ctx.state.undo.pop();
      if (u && ctx.state.log[u.k] != null) ctx.state.log[u.k] = Math.max(0, ctx.state.log[u.k] - u.by);
    },
  },
  render(ctx) {
    const s = stats(ctx), W = ctx.width, H = ctx.height, E = edge(ctx), room = W - 2 * E, inH = H - 2 * E, can = ctx.state.undo.length > 0;
    const over = s.leftToday < -0.5, value = money(Math.abs(s.leftToday));
    const lbl = label(K, over ? "Over today" : "Left today");
    const heroN = (most, r = room) => hero(K, value, r, M.semantics({ contentDescription: value + (over ? " over budget today" : " left to spend today") }), most);
    const meta = size => say(s.leftMonth >= 0 ? money(s.leftMonth) + " left this month" : money(-s.leftMonth) + " over this month", size, Normal, K.soft, M, { maxLines: 2 });
    const undo = (size = 40) => disc("arrowBendUpLeft", "Undo", action("undo"), K.track, K.ink, M, size, can);
    const flex = (by, main, fs = 15, high = 40) => amt(by, main, M.weight(1), fs, high);
    const shell = node => Surface({ color: K.ground, contentColor: K.ink }, node);
    const gap8 = { verticalAlignment: middle, horizontalArrangement: Arrangement.spacedBy(8) };

    if (ctx.size === "wide" && H < 160) {   // a phone on its side: one row
      return shell(Row(M.fillMaxSize().padding({ horizontal: E }), gap8, Column(M.weight(1), lbl, heroN(28, room - 140)), amt(10, true, M.width(76)), undo()));
    }
    if (ctx.size === "small") {
      const tight = inH < 150, fs = room < 120 ? 13 : 15;
      if (tight && room >= 180)   // low and wide: the buttons go beside the number
        return shell(Column(M.fillMaxSize().padding(E), { verticalArrangement: Arrangement.spacedBy(4) }, lbl,
          Row(M.fillMaxWidth(), gap8, Box(M.weight(1), heroN(28, room - 132)), amt(10, true, M.width(76), 15, 36), undo(36)), laneOf(s)));
      return shell(Column(M.fillMaxSize().padding(E), lbl, tight ? null : Spacer(M.height(4)), heroN(tight ? 28 : 34), Spacer(M.weight(1)), laneOf(s), Spacer(M.height(tight ? 2 : 12)),
        Row(M.fillMaxWidth(), gap8, flex(10, true, fs, tight ? 36 : 40), undo(tight ? 36 : 40))));
    }
    if (ctx.size === "tall") {   // the head, the lane, this month by day, then the buttons: a 2 by 2 grid where there is room
      const fs = room < 120 ? 13 : 15, grid = inH >= 330;
      const keys = grid
        ? Column(M.fillMaxWidth(), { verticalArrangement: Arrangement.spacedBy(8) }, Row(M.fillMaxWidth(), gap8, flex(5, false, fs), flex(10, true, fs)),
          Row(M.fillMaxWidth(), gap8, flex(20, false, fs), Box(M.weight(1), { contentAlignment: center }, undo())))
        : Row(M.fillMaxWidth(), gap8, flex(10, true, fs), undo());
      return shell(Column(M.fillMaxSize().padding(E), lbl, Spacer(M.height(4)), heroN(34), meta(13), Spacer(M.height(12)), laneOf(s), ends(room), Spacer(M.height(12)),
        Box(M.weight(1).fillMaxWidth(), history(ctx, s, room)), Spacer(M.height(12)), keys));
    }
    const pills = Row(M.fillMaxWidth(), gap8, W >= 320 ? flex(5, false) : null, flex(10, true), flex(20, false));
    const head = withMeta => Row(M.fillMaxWidth(), { verticalAlignment: Alignment.Top },
      Column(M.weight(1), lbl, Spacer(M.height(4)), heroN(withMeta || inH >= 150 ? 34 : 28, room - 48), withMeta ? meta(15) : null), undo());
    if (ctx.size === "wide") {
      const thin = inH < 150;
      if (thin)   // low: the buttons go beside the number, the lane under it
        return shell(Column(M.fillMaxSize().padding(E), { verticalArrangement: Arrangement.spacedBy(4) },
          Row(M.fillMaxWidth(), gap8, Column(M.weight(1), lbl, heroN(28, room - (room >= 300 ? 216 : 132))), room >= 300 ? amt(20, false, M.width(76), 15, 36) : null, amt(10, true, M.width(76), 15, 36), undo(36)),
          Spacer(M.weight(1)), laneOf(s)));
      return shell(Column(M.fillMaxSize().padding(E), head(false), Spacer(M.weight(1)), laneOf(s), Spacer(M.height(12)), pills));
    }
    // large: the head, the lane, then this month by day
    const monthName = new Intl.DateTimeFormat(ctx.locale, { month: "long", timeZone: "UTC" }).format(new Date(Date.UTC(s.y, s.m - 1, 1)));
    const fig = (value, name) => Column(M.weight(1), { verticalArrangement: Arrangement.spacedBy(4) }, say(value, 13, SemiBold, K.ink), say(name, 13, Normal, K.soft));
    const figures = Row(M.fillMaxWidth(), fig(money(s.spent), "Spent"), fig(money(s.pace), "Pace"), fig(String(s.dim - s.d + 1), "Days left"));
    const roomy = inH >= 320, g = roomy ? 12 : 8;
    return shell(Column(M.fillMaxSize().padding(E), head(true), Spacer(M.height(g)), laneOf(s), ends(room), Spacer(M.height(g)), roomy ? figures : null, roomy ? Spacer(M.height(g)) : null,
      roomy ? say(monthName + " by day", 13, Medium, K.soft) : null, roomy ? Spacer(M.height(6)) : null, Box(M.weight(1).fillMaxWidth(), history(ctx, s, room)), Spacer(M.height(g)), pills));
  },
};
