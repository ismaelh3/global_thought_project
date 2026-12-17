/* Whose Team? — charts and tables built from data/data.js */
(function () {
  'use strict';

  if (!window.WC || !window.d3) {
    const msg = document.createElement('p');
    msg.className = 'wrap';
    msg.textContent = !window.d3
      ? 'js/vendor/d3.v7.min.js is missing. Keep the js folder next to index.html.'
      : 'data/data.js is missing. Keep the data folder next to index.html.';
    document.body.prepend(msg);
    return;
  }

  const P26 = WC.players2026, P18 = WC.players2018, PTS = new Map(Object.entries(WC.points));
  const css = getComputedStyle(document.documentElement);
  const C = (name) => css.getPropertyValue(name).trim();
  const COL = { stamp: C('--violet'), stampLight: C('--violet-lit'), ochre: C('--ochre'), ochreLit: C('--ochre-lit'), line: C('--line'),
    muted: C('--muted'), home: C('--home-dark'), pitch: C('--pitch'), chalk: C('--chalk'), night: C('--night'), land: C('--night-land') };
  const DAY = { a: COL.ochre, b: COL.stamp }, NIGHT = { a: COL.ochreLit, b: COL.stampLight };
  const fmtInt = d3.format(',');
  const fmtPct = (v) => d3.format('.1f')(v) + '%';
  const short = (c) => c === 'Democratic Republic of the Congo' ? 'DR Congo' : c;
  const listText = (xs) => xs.length < 2 ? (xs[0] || 'none') : xs.slice(0, -1).join(', ') + ' and ' + xs[xs.length - 1];

  /* ---------- summaries ---------- */
  function squads(players) {
    return d3.rollups(players, (rows) => {
      const abroad = rows.filter((r) => r.abroad);
      const top = d3.rollups(abroad, (v) => v.length, (r) => r.country).sort((a, b) => b[1] - a[1] || d3.ascending(a[0], b[0]));
      return { team: rows[0].team, tc: rows[0].tc, conf: rows[0].conf, players: rows.length, abroad: abroad.length,
        pct: Math.round(abroad.length / rows.length * 1000) / 10, top: top.length ? top[0][0] : '' };
    }, (r) => r.team).map((d) => d[1]).sort((a, b) => b.abroad - a.abroad || b.pct - a.pct || d3.ascending(a.team, b.team));
  }
  const sources = (players) => d3.rollups(players.filter((r) => r.abroad), (v) => v.length, (r) => r.country)
    .map(([country, n]) => ({ country, n })).sort((a, b) => b.n - a.n || d3.ascending(a.country, b.country));
  const flows = (players) => d3.rollups(players.filter((r) => r.abroad), (v) => ({ n: v.length, tc: v[0].tc }), (r) => r.team, (r) => r.country)
    .flatMap(([team, list]) => list.map(([country, o]) => ({ team, tc: o.tc, country, n: o.n })));
  const pctOf = (rows) => Math.round(d3.sum(rows, (r) => r.abroad) / d3.sum(rows, (r) => r.players) * 1000) / 10;

  const S26 = squads(P26), S18 = squads(P18);
  const SRC26 = sources(P26), SRC18 = sources(P18);
  const FLOWS = flows(P26);
  const in18 = new Set(S18.map((s) => s.team)), in26 = new Set(S26.map((s) => s.team));
  const same26 = S26.filter((s) => in18.has(s.team)), same18 = S18.filter((s) => in26.has(s.team)), new26 = S26.filter((s) => !in18.has(s.team));
  const map18 = new Map(S18.map((s) => [s.team, s])), map26 = new Map(S26.map((s) => [s.team, s]));
  const COMPARE = [...new Set([...map18.keys(), ...map26.keys()])].map((team) => {
    const a = map18.get(team), b = map26.get(team);
    return { team, conf: (b || a).conf, a18: a ? a.abroad : null, p18: a ? a.pct : null, a26: b ? b.abroad : null, p26: b ? b.pct : null,
      chg: a && b ? Math.round((b.pct - a.pct) * 10) / 10 : null, top: b ? b.top : null };
  });
  const src18 = new Map(SRC18.map((s) => [s.country, s.n])), src26 = new Map(SRC26.map((s) => [s.country, s.n]));
  const abroadCount = (P) => P.filter((r) => r.abroad).length;
  const flowN = (team, country) => (FLOWS.find((f) => f.team === team && f.country === country) || { n: 0 }).n;
  const findPlayer = (P, name) => P.find((r) => r.player === name) || {};
  const movers = COMPARE.filter((r) => r.chg != null);
  const moverText = (rows) => listText(rows.map((r) => `${r.team} (${fmtPct(r.p18)} to ${fmtPct(r.p26)})`));

  /* ---------- numbers in the text ---------- */
  const top5 = SRC26.slice(0, 5);
  const facts = {
    playersAll: fmtInt(P18.length + P26.length), squads26: fmtInt(S26.length), squads18: fmtInt(S18.length),
    birthCountries26: fmtInt(SRC26.length),
    top5share: Math.round(d3.sum(top5, (s) => s.n) / abroadCount(P26) * 100) + '%',
    abroad26: fmtInt(abroadCount(P26)), abroad26b: fmtInt(abroadCount(P26)), abroad26c: fmtInt(abroadCount(P26)),
    players26: fmtInt(P26.length), pct26: fmtPct(pctOf(S26)),
    abroad18: fmtInt(abroadCount(P18)), players18: fmtInt(P18.length), pct18: fmtPct(pctOf(S18)), pct18b: fmtPct(pctOf(S18)),
    majorityCount: fmtInt(S26.filter((s) => s.pct > 50).length), majorityCount2: fmtInt(S26.filter((s) => s.pct > 50).length),
    majority18List: listText(S18.filter((s) => s.pct > 50).map((s) => s.team)),
    pct26b: fmtPct(pctOf(S26)),
    france18sq: fmtInt(new Set(P18.filter((r) => r.abroad && r.country === 'France').map((r) => r.team)).size),
    france26sq: fmtInt(new Set(P26.filter((r) => r.abroad && r.country === 'France').map((r) => r.team)).size),
    majorityList: listText(S26.filter((s) => s.pct > 50).map((s) => s.team)),
    homegrown26: fmtInt(S26.filter((s) => s.abroad === 0).length),
    france26: fmtInt(src26.get('France') || 0), france26b: fmtInt(src26.get('France') || 0), france18: fmtInt(src18.get('France') || 0),
    top5names: listText(top5.map((s) => s.country)), top5sum: fmtInt(d3.sum(top5, (s) => s.n)),
    sameN: fmtInt(same26.length), same18: fmtPct(pctOf(same18)), same26: fmtPct(pctOf(same26)),
    newN: fmtInt(new26.length), newPct: fmtPct(pctOf(new26)), newAbroad: fmtInt(d3.sum(new26, (s) => s.abroad)),
    risers: moverText(movers.filter((r) => r.chg > 0).sort((a, b) => b.chg - a.chg).slice(0, 3)),
    fallers: moverText(movers.filter((r) => r.chg < 0).sort((a, b) => a.chg - b.chg).slice(0, 2)),
    curNL: fmtInt(flowN('Curaçao', 'Netherlands')),
    morAbroad: fmtInt((map26.get('Morocco') || {}).abroad), mor18: fmtInt((map18.get('Morocco') || {}).abroad), mor18p: fmtInt((map18.get('Morocco') || {}).players),
    haiAbroad: fmtInt((map26.get('Haiti') || {}).abroad), haiFR: fmtInt(flowN('Haiti', 'France')),
    jpn26: fmtInt((map26.get('Japan') || {}).abroad),
    suzukiPlace: findPlayer(P26, 'Zion Suzuki').place || '—', sakaiPlace: findPlayer(P18, 'Gōtoku Sakai').place || '—'
  };
  document.querySelectorAll('[data-k]').forEach((el) => {
    if (el.closest('th')) return;
    const v = facts[el.dataset.k];
    if (v != null) el.textContent = v;
  });

  /* ---------- tooltip ---------- */
  const tipEl = document.getElementById('tip');
  function tip(event, head, sub) {
    const b = document.createElement('b'); b.textContent = head;
    const s = document.createElement('span'); s.textContent = sub;
    tipEl.replaceChildren(b, s); tipEl.hidden = false;
    const w = tipEl.offsetWidth, h = tipEl.offsetHeight;
    let x = event.clientX + 14, y = event.clientY + 16;
    if (x + w > window.innerWidth - 8) x = event.clientX - w - 14;
    if (y + h > window.innerHeight - 8) y = event.clientY - h - 12;
    tipEl.style.left = Math.max(8, x) + 'px'; tipEl.style.top = Math.max(8, y) + 'px';
  }
  const hideTip = () => { tipEl.hidden = true; };
  window.addEventListener('scroll', hideTip, { passive: true });

  function newSvg(fig, W, H, label) {
    fig.querySelectorAll('svg').forEach((s) => s.remove());
    const svg = d3.create('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('width', W).attr('height', H).attr('role', 'img').attr('aria-label', label);
    fig.insertBefore(svg.node(), fig.querySelector('figcaption'));
    return svg;
  }
  function labelWidth(svg, rows, cls, fs) {
    const t = svg.append('g').selectAll('text').data(rows).join('text').attr('class', cls).style('font-size', fs ? fs + 'px' : null).text((d) => d);
    let w = 0; t.each(function () { w = Math.max(w, this.getComputedTextLength()); });
    t.remove();
    return Math.ceil(w);
  }

  /* ---------- hero: squad sheet ---------- */
  let sheetAnimated = false;
  function drawSheet() {
    const fig = document.getElementById('sheet');
    const W = fig.clientWidth; if (!W) return;
    const rows = S26;
    const narrow = W < 560, fs = narrow ? 10 : 12;
    const name = (t) => narrow && t === 'Bosnia and Herzegovina' ? 'Bosnia-Herz.' : t;
    const tmp = newSvg(fig, W, 10, '');
    const lw = labelWidth(tmp, rows.map((r) => name(r.team)), 'lab', fs);
    const maxN = d3.max(rows, (r) => r.players);
    const cnt = 26, gap = 2;
    const cell = Math.max(4, Math.min(15, Math.floor((W - lw - 10 - cnt) / maxN) - gap));
    const rowH = Math.max(cell + gap + 2, fs + 3);
    const top = 26;
    const H = top + rows.length * rowH + 4;
    const svg = newSvg(fig, W, H, `Grid of all ${P26.length} players at the 2026 World Cup by squad, with players born abroad highlighted`);
    const x0 = lw + 10;
    const byTeam = d3.group(P26, (r) => r.team);
    // Halfway line: squads whose violet squares cross it were mostly born abroad.
    const hx = x0 + 13 * (cell + gap) - gap / 2;
    svg.append('line').attr('class', 'half').attr('x1', hx).attr('x2', hx).attr('y1', top - 8).attr('y2', H - 2);
    svg.append('text').attr('class', 'half-lab').attr('x', hx).attr('y', top - 14).attr('text-anchor', 'middle').text('Halfway');
    const g = svg.selectAll('g.row').data(rows).join('g').attr('class', 'row').attr('transform', (r, i) => `translate(0,${top + i * rowH})`);
    g.append('text').attr('class', (r) => 'lab' + (r.pct > 50 ? ' over' : '')).attr('x', lw).attr('y', cell / 2).attr('dy', '0.35em').attr('text-anchor', 'end')
      .style('font-size', fs + 'px').text((r) => name(r.team));
    g.each(function (r) {
      const players = byTeam.get(r.team).slice().sort((a, b) => (b.abroad - a.abroad) || a.no - b.no);
      d3.select(this).selectAll('rect').data(players).join('rect')
        .attr('class', (p) => 'cell' + (p.abroad ? ' abroad' : ''))
        .attr('x', (p, i) => x0 + i * (cell + gap)).attr('y', 0).attr('width', cell).attr('height', cell).attr('rx', Math.min(2, cell / 4))
        .style('fill', (p) => p.abroad ? COL.stampLight : COL.home)
        .style('animation-delay', (p, i) => sheetAnimated ? null : `${120 + rows.indexOf(r) * 18 + i * 10}ms`)
        .on('pointermove', (event, p) => tip(event, `${p.player} (${p.team})`, `Born in ${p.place || 'unknown'}${p.country ? ', ' + short(p.country) : ''}`))
        .on('pointerleave', hideTip);
      d3.select(this).append('text').attr('class', 'cnt')
        .attr('x', x0 + players.length * (cell + gap) + 6).attr('y', cell / 2).attr('dy', '0.35em')
        .style('font-size', (fs + 1) + 'px').text(r.abroad ? r.abroad : '');
    });
    svg.select('.half').raise().style('pointer-events', 'none');
    if (!sheetAnimated) { fig.classList.add('animate'); sheetAnimated = true; setTimeout(() => fig.classList.remove('animate'), 3000); }
  }

  /* ---------- paired bars, 2018 vs 2026 ---------- */
  function legend(svg, y, pal) {
    pal = pal || DAY;
    const lg = svg.append('g').attr('transform', `translate(0,${y})`);
    [['2018', pal.a], ['2026', pal.b]].forEach(([t, c], i) => {
      lg.append('rect').attr('x', i * 70).attr('y', -6).attr('width', 12).attr('height', 12).attr('rx', 2).style('fill', c);
      lg.append('text').attr('class', 'cap').attr('x', i * 70 + 17).attr('dy', '0.35em').text(t);
    });
  }
  function drawPairs(fig, rows, opt) {
    const W = fig.clientWidth; if (!W) return;
    const rowH = opt.rowH || 40, top = 28, H = top + rows.length * rowH;
    const svg = newSvg(fig, W, H, opt.label);
    const pal = opt.pal || DAY;
    legend(svg, 8, pal);
    const lw = labelWidth(svg, rows.map((r) => r.key), 'lab') + 10;
    const x = d3.scaleLinear([0, opt.max], [lw, Math.max(lw + 40, W - 140)]);
    const bh = (rowH - 12) / 2;
    const g = svg.selectAll('g.r').data(rows).join('g').attr('class', (r, i) => `r r${i}`).attr('transform', (r, i) => `translate(0,${top + i * rowH})`);
    g.append('text').attr('class', 'lab').attr('x', lw - 10).attr('y', rowH / 2 - 4).attr('dy', '0.35em').attr('text-anchor', 'end').text((r) => r.key);
    [['a', pal.a, 0, '2018'], ['b', pal.b, 1, '2026']].forEach(([k, c, i, yr]) => {
      const y = 2 + i * (bh + 2);
      g.filter((r) => r[k] != null).append('rect').attr('x', lw).attr('y', y).attr('height', bh).attr('rx', 2)
        .attr('width', (r) => Math.max(1, x(r[k]) - lw)).style('fill', c)
        .on('pointermove', (event, r) => tip(event, `${r.key}, ${yr}`, opt.tip(r[k]))).on('pointerleave', hideTip);
      g.append('text').attr('class', (r) => r[k] == null ? 'cap' : 'val').style('font-size', (r) => (r[k] == null ? 13 : (opt.valSize || Math.min(14, bh + 3))) + 'px')
        .attr('x', (r) => r[k] == null ? lw + 2 : x(r[k]) + 6).attr('y', y + bh / 2).attr('dy', '0.35em')
        .text((r) => r[k] == null ? opt.none : opt.fmt(r[k]));
    });
  }

  /* ---------- dumbbell ---------- */
  function drawDumbbell(fig, rows) {
    const W = fig.clientWidth; if (!W) return;
    const rowH = 24, top = 52, H = top + rows.length * rowH;
    const svg = newSvg(fig, W, H, 'Dot chart of each squad’s foreign-born share in 2018 and 2026');
    legend(svg, 8);
    const lw = labelWidth(svg, rows.map((r) => r.team), 'lab') + 12;
    const x = d3.scaleLinear([0, 100], [lw, Math.max(lw + 60, W - 92)]);
    svg.append('g').selectAll('line').data([0, 25, 50, 75, 100]).join('line').attr('class', 'grid')
      .attr('x1', x).attr('x2', x).attr('y1', top - 8).attr('y2', H);
    svg.append('g').selectAll('text').data([0, 25, 50, 75, 100]).join('text').attr('class', 'cap')
      .attr('x', x).attr('y', top - 14).attr('text-anchor', 'middle').text((v) => v + '%');
    const g = svg.selectAll('g.r').data(rows).join('g').attr('class', 'r').attr('transform', (r, i) => `translate(0,${top + i * rowH + rowH / 2})`)
      .on('pointermove', (event, r) => tip(event, r.team, `2018: ${fmtInt(r.a18)} born abroad (${fmtPct(r.p18)}). 2026: ${fmtInt(r.a26)} born abroad (${fmtPct(r.p26)}).`))
      .on('pointerleave', hideTip);
    g.append('rect').attr('x', 0).attr('y', -rowH / 2).attr('width', W).attr('height', rowH).style('fill', 'transparent');
    g.append('text').attr('class', 'lab').attr('x', lw - 12).attr('dy', '0.35em').attr('text-anchor', 'end').text((r) => r.team);
    g.append('line').attr('x1', (r) => x(r.p18)).attr('x2', (r) => x(r.p26)).style('stroke', COL.muted).style('stroke-width', 2).style('opacity', 0.5);
    g.append('circle').attr('cx', (r) => x(r.p18)).attr('r', 5).style('fill', COL.ochre);
    g.append('circle').attr('cx', (r) => x(r.p26)).attr('r', 5.5).style('fill', COL.stamp);
    g.append('text').attr('class', 'val').style('font-size', '13px').attr('x', (r) => x(Math.max(r.p18, r.p26)) + 10).attr('dy', '0.35em')
      .text((r) => `${Math.round(r.p18)}% to ${Math.round(r.p26)}%`);
  }

  /* ---------- flow map, on the night pitch ---------- */
  function drawMap(team) {
    const fig = document.getElementById('chart-map');
    const W = fig.clientWidth - 18; if (W <= 0) return;
    const H = Math.round(Math.max(340, Math.min(640, W * 0.56)));
    const list = FLOWS.filter((f) => PTS.has(f.country) && PTS.has(f.tc));
    const svg = newSvg(fig, W, H, team ? `Map of where ${team}’s foreign-born players were born` : 'Map of lines from birth countries to squads');
    const all = [...new Set(list.flatMap((f) => [f.country, f.tc]))].map((c) => PTS.get(c));
    const proj = d3.geoNaturalEarth1().fitExtent([[24, 24], [W - 24, H - 24]], { type: 'MultiPoint', coordinates: all });
    const path = d3.geoPath(proj);
    const clipId = 'map-clip';
    svg.append('clipPath').attr('id', clipId).append('rect').attr('width', W).attr('height', H);
    const base = svg.append('g').attr('clip-path', `url(#${clipId})`);
    base.append('path').datum(d3.geoGraticule10()).attr('d', path).style('fill', 'none').style('stroke', 'rgba(238,242,234,0.05)').style('stroke-width', 0.7);
    if (window.WORLD_LAND) base.append('path').datum(window.WORLD_LAND).attr('d', path).style('fill', COL.land).style('stroke', 'rgba(238,242,234,0.10)').style('stroke-width', 0.6);
    const at = (c) => proj(PTS.get(c));
    const w = d3.scaleSqrt([1, d3.max(list, (f) => f.n)], [1, 7.5]);
    const on = (f) => !team || f.team === team;
    const curve = (f) => {
      const [x1, y1] = at(f.country), [x2, y2] = at(f.tc);
      const k = 0.22, cx = (x1 + x2) / 2 - (y2 - y1) * k, cy = (y1 + y2) / 2 + (x2 - x1) * k;
      return `M${x1},${y1}Q${cx},${cy} ${x2},${y2}`;
    };
    svg.append('g').selectAll('path').data(list.slice().sort((a, b) => (on(a) - on(b)) || a.n - b.n)).join('path')
      .attr('d', curve).style('fill', 'none').style('stroke-linecap', 'round')
      .style('stroke', (f) => on(f) ? COL.stampLight : COL.chalk)
      .style('stroke-opacity', (f) => team ? (on(f) ? 0.95 : 0.06) : 0.45)
      .style('stroke-width', (f) => w(f.n))
      .on('pointermove', (event, f) => tip(event, `${short(f.country)} to ${short(f.team)}`, `${fmtInt(f.n)} player${f.n === 1 ? '' : 's'} born in ${short(f.country)}, playing for ${short(f.team)}`))
      .on('pointerleave', hideTip);
    const out = d3.rollups(list, (v) => d3.sum(v, (f) => f.n), (f) => f.country).map(([c, n]) => ({ c, n, on: !team || list.some((f) => f.team === team && f.country === c) }));
    const r = d3.scaleSqrt([0, d3.max(out, (d) => d.n)], [0, 14]);
    svg.append('g').selectAll('circle').data(out.sort((a, b) => b.n - a.n)).join('circle')
      .attr('cx', (d) => at(d.c)[0]).attr('cy', (d) => at(d.c)[1]).attr('r', (d) => Math.max(2.5, r(d.n)))
      .style('fill', COL.chalk).style('fill-opacity', (d) => d.on ? 0.92 : 0.12).style('stroke', COL.night).style('stroke-width', 1)
      .on('pointermove', (event, d) => tip(event, short(d.c), `Birthplace of ${fmtInt(d.n)} player${d.n === 1 ? '' : 's'} who represented other countries`))
      .on('pointerleave', hideTip);
    const sq = [...new Set(list.map((f) => f.tc))].map((c) => ({ c, on: !team || list.some((f) => f.team === team && f.tc === c) }));
    svg.append('g').selectAll('circle').data(sq).join('circle')
      .attr('cx', (d) => at(d.c)[0]).attr('cy', (d) => at(d.c)[1]).attr('r', (d) => team && d.on ? 6 : 4)
      .style('fill', COL.night).style('stroke', COL.stampLight).style('stroke-opacity', (d) => d.on ? 1 : 0.2).style('stroke-width', 2)
      .on('pointermove', (event, d) => tip(event, short(d.c), 'Squad'))
      .on('pointerleave', hideTip);
    const tc = team ? (list.find((f) => f.team === team) || {}).tc : null;
    const wanted = team ? [tc, ...out.filter((d) => d.on).sort((a, b) => b.n - a.n).map((d) => d.c)] : out.slice(0, 8).map((d) => d.c);
    const placed = [], named = [];
    [...new Set(wanted)].filter((c) => c && PTS.has(c)).forEach((c) => {
      const [x, y] = at(c);
      if (placed.every(([px, py]) => Math.abs(px - x) > 70 || Math.abs(py - y) > 16)) { placed.push([x, y]); named.push(c); }
    });
    svg.append('g').selectAll('text').data(named).join('text').attr('class', 'val')
      .attr('x', (c) => at(c)[0] + 9).attr('y', (c) => at(c)[1] - 9)
      .style('fill', (c) => c === tc ? COL.stampLight : COL.chalk)
      .style('paint-order', 'stroke').style('stroke', COL.night).style('stroke-width', 4).style('stroke-linejoin', 'round')
      .text(short);
    // One sentence under the buttons that says what the lines show.
    const note = document.getElementById('map-note');
    if (!team) {
      note.textContent = `${fmtInt(d3.sum(list, (f) => f.n))} foreign-born players, ${fmtInt(new Set(list.map((f) => f.team)).size)} squads, ${fmtInt(out.length)} birth countries.`;
    } else {
      const s = map26.get(team) || { abroad: 0, players: 0 };
      const mine = list.filter((f) => f.team === team).sort((a, b) => b.n - a.n);
      const b = document.createElement('b'); b.textContent = `${fmtInt(s.abroad)} of ${fmtInt(s.players)}`;
      const the = (c) => (/^(Netherlands|United States|Democratic Republic|Czech Republic|Central African|Dominican Republic|Philippines)/.test(c) ? 'the ' : '') + short(c);
      const tail = mine.length ? `, most of them in ${the(mine[0].country)} (${fmtInt(mine[0].n)}).` : '.';
      note.replaceChildren(`${team}: `, b, ` players born abroad${tail}`);
    }
  }
  const mapSel = document.getElementById('map-team');
  const chips = [...document.querySelectorAll('.chip')];
  [...new Set(FLOWS.map((f) => f.team))].sort((a, b) => a.localeCompare(b)).forEach((t) => mapSel.append(new Option(t, t)));
  function pickTeam(team) {
    mapSel.value = team;
    chips.forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.team === team)));
    drawMap(team);
  }
  chips.forEach((c) => c.addEventListener('click', () => pickTeam(c.dataset.team)));
  mapSel.addEventListener('change', () => pickTeam(mapSel.value));

  /* ---------- cases ---------- */
  function drawCases() {
    document.querySelectorAll('.case').forEach((el) => {
      const team = el.dataset.team;
      const box = el.querySelector('.case-bars');
      const c26 = d3.rollup(P26.filter((r) => r.team === team && r.abroad), (v) => v.length, (r) => r.country);
      const c18 = d3.rollup(P18.filter((r) => r.team === team && r.abroad), (v) => v.length, (r) => r.country);
      const countries = [...new Set([...c26.keys(), ...c18.keys()])].sort((a, b) => (c26.get(b) || 0) - (c26.get(a) || 0) || (c18.get(b) || 0) - (c18.get(a) || 0));
      const max = d3.max(countries, (c) => Math.max(c26.get(c) || 0, c18.get(c) || 0)) || 1;
      const lg = document.createElement('div'); lg.className = 'cb-legend';
      const played18 = map18.has(team);
      [['cb-18', '2018'], ['cb-26', '2026']].forEach(([cls, t]) => {
        if (t === '2018' && !played18) return;
        const s = document.createElement('span'); const i = document.createElement('i'); i.className = cls; s.append(i, t); lg.append(s);
      });
      const rows = countries.map((c) => {
        const row = document.createElement('div'); row.className = 'cb-row';
        const name = document.createElement('div'); name.className = 'cb-name'; name.textContent = short(c);
        const track = document.createElement('div'); track.className = 'cb-track';
        [[c18, 'cb-18'], [c26, 'cb-26']].forEach(([m, cls]) => {
          if (cls === 'cb-18' && !played18) return;
          const n = m.get(c) || 0;
          const bar = document.createElement('div'); bar.className = 'cb-bar ' + cls;
          bar.style.width = `calc(${(n / max) * 78}% )`;
          const lab = document.createElement('span'); lab.textContent = n; bar.append(lab);
          track.append(bar);
        });
        row.append(name, track);
        return row;
      });
      const note = document.createElement('p'); note.className = 'count';
      note.textContent = played18 ? '' : `${team} did not play at the 2018 World Cup.`;
      box.replaceChildren(lg, ...rows, ...(played18 ? [] : [note]));
    });
  }

  /* ---------- tables ---------- */
  const state = { year: '2026', team: '', abroad: false, q: '', sort: { k: 'team', dir: 1 }, sort2: { k: 'p26', dir: -1 } };
  const yearSel = document.getElementById('t-year'), teamSel = document.getElementById('t-team');
  const abroadCb = document.getElementById('t-abroad'), qIn = document.getElementById('t-q');
  function fillTeams() {
    const P = state.year === '2018' ? P18 : P26;
    const teams = [...new Set(P.map((r) => r.team))].sort((a, b) => a.localeCompare(b));
    if (!teams.includes(state.team)) state.team = '';
    teamSel.replaceChildren(new Option('All squads', ''), ...teams.map((t) => new Option(t, t)));
    teamSel.value = state.team;
  }
  function td(text, cls) { const c = document.createElement('td'); c.textContent = text; if (cls) c.className = cls; return c; }
  function drawPlayers() {
    const P = state.year === '2018' ? P18 : P26;
    const q = state.q.trim().toLowerCase(), { k, dir } = state.sort;
    const rows = P.filter((r) => (!state.team || r.team === state.team) && (!state.abroad || r.abroad) &&
      (!q || [r.player, r.place, r.country, r.club, r.team].some((v) => String(v || '').toLowerCase().includes(q))))
      .sort((a, b) => {
        const va = a[k], vb = b[k];
        const c = typeof va === 'number' || typeof va === 'boolean' ? (va - vb) : String(va || '').localeCompare(String(vb || ''));
        return c * dir || a.team.localeCompare(b.team) || a.no - b.no;
      });
    document.getElementById('t-count').textContent = `Showing ${fmtInt(rows.length)} of ${fmtInt(P.length)} players at the ${state.year} World Cup.`;
    const tbody = document.querySelector('#players tbody');
    if (!rows.length) { const tr = document.createElement('tr'); const c = td('No players match these filters.', 'empty'); c.colSpan = 9; tr.append(c); tbody.replaceChildren(tr); return; }
    tbody.replaceChildren(...rows.map((r) => {
      const tr = document.createElement('tr');
      tr.append(td(r.team), td(r.no, 'num'), td(r.player), td(r.pos), td(r.born), td(r.place), td(r.country), td(r.abroad ? 'Yes' : 'No', r.abroad ? 'yes' : 'no'), td(r.club));
      return tr;
    }));
  }
  function drawSquadTable() {
    const { k, dir } = state.sort2;
    const rows = COMPARE.slice().sort((a, b) => {
      const va = a[k], vb = b[k];
      if (va == null && vb == null) return a.team.localeCompare(b.team);
      if (va == null) return 1;
      if (vb == null) return -1;
      return (typeof va === 'number' ? va - vb : String(va).localeCompare(String(vb))) * dir || a.team.localeCompare(b.team);
    });
    const signed = d3.format('+.1f');
    document.querySelector('#squads tbody').replaceChildren(...rows.map((r) => {
      const tr = document.createElement('tr');
      tr.append(td(r.team), td(r.conf),
        td(r.a18 == null ? '—' : fmtInt(r.a18), 'num'), td(r.p18 == null ? '—' : fmtPct(r.p18), 'num'),
        td(r.a26 == null ? '—' : fmtInt(r.a26), 'num'), td(r.p26 == null ? '—' : fmtPct(r.p26), 'num'),
        td(r.chg == null ? '—' : (r.chg === 0 ? '0.0' : signed(r.chg)), 'num'), td(r.top || '—'));
      return tr;
    }));
  }
  function sortable(tableId, key, draw, numeric) {
    const ths = document.querySelectorAll(`#${tableId} th[data-k]`);
    ths.forEach((th) => th.querySelector('button').addEventListener('click', () => {
      const s = state[key], k = th.dataset.k;
      if (s.k === k) s.dir = -s.dir; else { s.k = k; s.dir = numeric.includes(k) ? -1 : 1; }
      ths.forEach((o) => o === th ? o.setAttribute('aria-sort', s.dir === 1 ? 'ascending' : 'descending') : o.removeAttribute('aria-sort'));
      draw();
    }));
  }
  sortable('players', 'sort', drawPlayers, ['abroad']);
  sortable('squads', 'sort2', drawSquadTable, ['a18', 'p18', 'a26', 'p26', 'chg']);
  yearSel.addEventListener('change', () => { state.year = yearSel.value; fillTeams(); drawPlayers(); });
  teamSel.addEventListener('change', () => { state.team = teamSel.value; drawPlayers(); });
  abroadCb.addEventListener('change', () => { state.abroad = abroadCb.checked; drawPlayers(); });
  let qt; qIn.addEventListener('input', () => { clearTimeout(qt); qt = setTimeout(() => { state.q = qIn.value; drawPlayers(); }, 150); });

  /* ---------- draw everything, and redraw on resize ---------- */
  function drawCharts() {
    drawSheet();
    drawMap(mapSel.value);
    drawPairs(document.getElementById('chart-groups'), [
      { key: 'All squads', a: pctOf(S18), b: pctOf(S26) },
      { key: 'Squads at both', a: pctOf(same18), b: pctOf(same26) },
      { key: 'Squads new in 2026', a: null, b: pctOf(new26) }
    ], { max: 40, rowH: 84, valSize: 20, fmt: fmtPct, none: 'did not play in 2018', tip: (v) => `${fmtPct(v)} born abroad`,
      label: 'Bar chart of the foreign-born share in 2018 and 2026 for all squads, squads at both tournaments and squads new in 2026' });
    drawDumbbell(document.getElementById('chart-dumbbell'), movers.slice().sort((a, b) => b.p26 - a.p26 || b.p18 - a.p18));
    drawPairs(document.getElementById('chart-pairs'), SRC26.slice(0, 10).map((s) => ({ key: short(s.country), a: src18.get(s.country) || 0, b: s.n })), {
      max: d3.max(SRC26.slice(0, 10), (s) => Math.max(s.n, src18.get(s.country) || 0)), fmt: fmtInt, none: '',
      tip: (v) => `${fmtInt(v)} players born here represented other countries`, pal: NIGHT,
      label: 'Bar chart of foreign-born players by birth country in 2018 and 2026' });
  }

  /* ---------- Compared with 2018: the chart shows one bar pair, then the rest as the second step scrolls in ---------- */
  function setupSteps() {
    const fig = document.getElementById('chart-groups');
    const layout = document.querySelector('.steps-layout');
    const steps = [...document.querySelectorAll('.step')];
    const wide = window.matchMedia('(min-width: 861px)');
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!('IntersectionObserver' in window)) return;
    const setStep = (n) => {
      steps.forEach((s) => s.classList.toggle('active', Number(s.dataset.step) === n));
      fig.dataset.step = String(n);
    };
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) setStep(Number(e.target.dataset.step)); });
    }, { rootMargin: '-45% 0px -45% 0px' });
    const apply = () => {
      if (wide.matches && !calm.matches) {
        layout.classList.add('js-steps');
        if (!fig.dataset.step) setStep(1);
        steps.forEach((s) => io.observe(s));
      } else {
        io.disconnect();
        layout.classList.remove('js-steps');
        delete fig.dataset.step;
        steps.forEach((s) => s.classList.remove('active'));
      }
    };
    apply();
    wide.addEventListener('change', apply);
    calm.addEventListener('change', apply);
  }

  /* ---------- the kickoff: one dot per 2026 player, a ball on the centre spot ---------- */
  const calmMQ = window.matchMedia('(prefers-reduced-motion: reduce)');
  function setupKickoff() {
    const hero = document.getElementById('kickoff');
    const canvas = document.getElementById('field');
    const ctx = canvas.getContext('2d');
    const rand = d3.randomLcg(26);
    // Each player gets a fixed spot on the pitch and a slow drift of his own.
    const dots = P26.map((p) => ({ abroad: p.abroad, x: rand(), y: rand(), ph: rand() * Math.PI * 2, sp: 0.4 + rand() * 0.8, vx: 0, vy: 0, dx: 0, dy: 0 }));
    let W = 0, H = 0, raf = 0, visible = true, kickedAt = 0;
    function size() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      W = hero.clientWidth; H = hero.clientHeight;
      canvas.width = W * dpr; canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function frame(t) {
      ctx.clearRect(0, 0, W, H);
      const r = Math.max(1.6, Math.min(3, W / 520));
      const padX = W * 0.04, padY = H * 0.05;
      const kickT = kickedAt ? (t - kickedAt) / 1000 : 0;
      for (const d of dots) {
        if (kickedAt) {
          // On the kick, everyone chases the ball toward the far goal.
          d.vx += 0.9 + d.sp * 0.6; d.vy += (H * 0.15 - (d.y * H + d.dy)) * 0.002;
          d.dx += d.vx * Math.min(1, kickT * 3); d.dy += d.vy;
        }
        const x = padX + d.x * (W - padX * 2) + Math.sin(t / 1000 * d.sp + d.ph) * 6 + d.dx;
        const y = padY + d.y * (H - padY * 2) + Math.cos(t / 1300 * d.sp + d.ph) * 5 + d.dy;
        ctx.beginPath();
        ctx.arc(x, y, d.abroad ? r * 1.15 : r, 0, Math.PI * 2);
        ctx.fillStyle = d.abroad ? COL.stampLight : 'rgba(238,242,234,0.28)';
        if (d.abroad) { ctx.shadowColor = COL.stampLight; ctx.shadowBlur = 8; } else { ctx.shadowBlur = 0; }
        ctx.fill();
      }
      ctx.shadowBlur = 0;
      if (visible && !calmMQ.matches) raf = requestAnimationFrame(frame);
    }
    function start() { cancelAnimationFrame(raf); raf = requestAnimationFrame(frame); }
    size(); start();
    window.addEventListener('resize', () => { size(); start(); });
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) start(); }).observe(hero);
    calmMQ.addEventListener('change', start);

    function reset() {
      kickedAt = 0; hero.classList.remove('kicked');
      dots.forEach((d) => { d.vx = d.vy = d.dx = d.dy = 0; });
      start();
    }
    function kick() {
      const go = () => document.getElementById('intro').scrollIntoView({ behavior: calmMQ.matches ? 'auto' : 'smooth' });
      if (calmMQ.matches || hero.classList.contains('kicked')) { go(); return; }
      hero.classList.add('kicked'); kickedAt = performance.now(); start();
      setTimeout(go, 650);
    }
    document.getElementById('ball').addEventListener('click', kick);
    document.getElementById('open-btn').addEventListener('click', kick);
    window.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' || e.target !== document.body || window.scrollY > window.innerHeight * 0.5) return;
      e.preventDefault(); kick();
    });
    // Back at the top: put the ball back on the spot.
    window.addEventListener('scroll', () => {
      if (kickedAt && window.scrollY < 4 && performance.now() - kickedAt > 1500) reset();
    }, { passive: true });
  }

  /* ---------- top bar: shows once off the pitch, marks the current act ---------- */
  function setupNav() {
    const nav = document.getElementById('topnav');
    const hero = document.getElementById('kickoff');
    new IntersectionObserver(([e]) => nav.classList.toggle('show', e.intersectionRatio < 0.2), { threshold: [0, 0.2, 0.5] }).observe(hero);
    const links = [...nav.querySelectorAll('.topnav-acts a')];
    const owner = { intro: 'intro', act1: 'act1', act2: 'act2', act3: 'act3', cases: 'act3', data: 'data', method: 'data', summary: 'data' };
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        const id = owner[e.target.id];
        links.forEach((a) => a.setAttribute('aria-current', String(a.getAttribute('href') === '#' + id)));
      });
    }, { rootMargin: '-35% 0px -60% 0px' });
    Object.keys(owner).forEach((id) => { const el = document.getElementById(id); if (el) io.observe(el); });
  }

  /* ---------- loader: count up while fonts arrive ---------- */
  function runLoader(ready) {
    const el = document.getElementById('loader'), num = document.getElementById('loader-count');
    if (!el) return;
    if (calmMQ.matches) { ready.then(() => el.classList.add('done')); return; }
    const t0 = performance.now(), dur = 1100;
    let fontsIn = false; ready.then(() => { fontsIn = true; });
    (function tick(t) {
      const k = Math.min(1, (t - t0) / dur);
      const shown = fontsIn ? k : Math.min(k, 0.9);
      num.textContent = Math.round(d3.easeCubicOut(shown) * 100) + '%';
      if (shown >= 1) { setTimeout(() => el.classList.add('done'), 150); return; }
      requestAnimationFrame(tick);
    })(t0);
  }

  fillTeams(); drawPlayers(); drawSquadTable(); drawCases(); setupSteps(); setupKickoff(); setupNav();
  const ready = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
  runLoader(ready);
  ready.then(() => {
    drawCharts();
    let lastW = window.innerWidth, rt;
    window.addEventListener('resize', () => {
      if (window.innerWidth === lastW) return;
      lastW = window.innerWidth;
      clearTimeout(rt); rt = setTimeout(drawCharts, 150);
    });
  });
})();
