(function () {
  'use strict';

  /* ------------------------------------------------------------------ helpers */
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const nf = (n, d = 0) => Number(n).toLocaleString('en-MY', { minimumFractionDigits: d, maximumFractionDigits: d });
  const kg = (n) => nf(n) + ' kg';
  const rm = (n, d = 0) => 'RM' + nf(n, d);
  const tonnes = (k) => (k === 0 ? '0 t' : nf(k / 1000, k % 1000 === 0 ? 1 : 2).replace(/(\.\d)0$/, '$1') + ' t');
  const icon = (name, cls) => `<svg class="ico ${cls || 'h-4 w-4'}" aria-hidden="true"><use href="#i-${name}"/></svg>`;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const day = (offset) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + offset); return d; };
  const dlabel = (offset) => day(offset).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  const dshort = (offset) => day(offset).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

  const TONES = {
    good: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
    warn: 'bg-amber-50 text-amber-700 ring-amber-600/20',
    bad: 'bg-rose-50 text-rose-700 ring-rose-600/20',
    info: 'bg-sky-50 text-sky-700 ring-sky-600/20',
    mute: 'bg-slate-100 text-slate-600 ring-slate-500/20',
    brand: 'bg-dew text-forest ring-forest/15',
  };
  const pill = (text, tone) => `<span class="inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset ${TONES[tone] || TONES.mute}">${text}</span>`;

  /* --------------------------------------------------------------------- data */
  // Sample warehouse modelled on the business case: about 500 t a month, 5% baseline loss, 10% relative reduction.
  const PRODUCTS = [
    { id: 'tomatoes', name: 'Tomatoes', supplier: 'Cameron Fresh', cost: 3.8, forecast: 9800, committed: 4200, usable: 3200, inbound: 6000, accuracy: 93.1, bias: 1.8, seed: 11 },
    { id: 'chili', name: 'Chili', supplier: 'Tanah Subur Farm', cost: 9.5, forecast: 3650, committed: 2000, usable: 1150, inbound: 2000, accuracy: 90.4, bias: -2.4, seed: 23 },
    { id: 'leafy', name: 'Leafy greens', supplier: 'Agro Segar Maju', cost: 3.2, forecast: 9300, committed: 4500, usable: 2800, inbound: 5000, accuracy: 91.2, bias: 2.9, seed: 37 },
    { id: 'cucumber', name: 'Cucumber', supplier: 'Ladang Bersatu', cost: 2.4, forecast: 7400, committed: 3700, usable: 3900, inbound: 4000, accuracy: 94.0, bias: -1.1, seed: 41 },
    { id: 'cabbage', name: 'Cabbage', supplier: 'Cameron Fresh', cost: 2.1, forecast: 5200, committed: 2400, usable: 2600, inbound: 3000, accuracy: 93.6, bias: 0.7, seed: 53 },
    { id: 'longbeans', name: 'Long beans', supplier: 'Tanah Subur Farm', cost: 5.6, forecast: 2100, committed: 900, usable: 700, inbound: 800, accuracy: 89.8, bias: -3.2, seed: 67 },
  ];
  const product = (id) => PRODUCTS.find((p) => p.id === id);
  const rec = (p) => p.forecast + p.committed - p.usable - p.inbound;

  const DRIVERS = {
    tomatoes: [['up', 'Weekend market pattern', '+14% on Fri and Sat'], ['up', 'Festive-period orders', '+8% from restaurants'], ['risk', 'Heavy rain forecast, Cameron Highlands', 'Inbound may slip a day']],
    chili: [['up', 'Weekend market pattern', '+12% on Fri and Sat'], ['up', 'Restaurant promotions', '+5% from Hotel Supply Sdn Bhd'], ['flat', 'Stable farm-gate price', 'No price-led shift expected']],
    leafy: [['up', 'Weekend market pattern', '+15% on Fri and Sat'], ['risk', 'Short shelf life', 'Order daily, not in bulk'], ['risk', 'Heavy rain forecast, Cameron Highlands', 'Quality risk on inbound']],
    cucumber: [['up', 'Weekend market pattern', '+10% on Fri and Sat'], ['flat', 'Steady hotel demand', 'In line with last month'], ['down', 'Glut in Johor supply', 'Market price easing 6%']],
    cabbage: [['up', 'Weekend market pattern', '+9% on Fri and Sat'], ['risk', 'Heavy rain forecast, Cameron Highlands', 'Inbound may slip a day'], ['flat', 'Long shelf life', 'Lower spoilage risk']],
    longbeans: [['up', 'Weekend market pattern', '+11% on Fri and Sat'], ['down', 'Two buyers on holiday break', '-6% this week'], ['flat', 'Stable farm-gate price', 'No price-led shift expected']],
  };

  const BATCHES = [
    { id: 'TM-0418', pid: 'tomatoes', supplier: 'Cameron Fresh', qty: 2000, age: 2, shelf: 8 },
    { id: 'TM-0412', pid: 'tomatoes', supplier: 'Tanah Subur Farm', qty: 1200, age: 5, shelf: 8 },
    { id: 'CH-0421', pid: 'chili', supplier: 'Tanah Subur Farm', qty: 800, age: 1, shelf: 10 },
    { id: 'CH-0402', pid: 'chili', supplier: 'Ladang Bersatu', qty: 350, age: 6, shelf: 10 },
    { id: 'LG-0425', pid: 'leafy', supplier: 'Agro Segar Maju', qty: 1900, age: 1, shelf: 4 },
    { id: 'LG-0388', pid: 'leafy', supplier: 'Agro Segar Maju', qty: 900, age: 3, shelf: 4 },
    { id: 'CU-0419', pid: 'cucumber', supplier: 'Ladang Bersatu', qty: 2400, age: 1, shelf: 7 },
    { id: 'CU-0397', pid: 'cucumber', supplier: 'Agro Segar Maju', qty: 1500, age: 4, shelf: 7 },
    { id: 'CB-0409', pid: 'cabbage', supplier: 'Cameron Fresh', qty: 1700, age: 3, shelf: 14 },
    { id: 'CB-0371', pid: 'cabbage', supplier: 'Cameron Fresh', qty: 900, age: 9, shelf: 14 },
    { id: 'LB-0423', pid: 'longbeans', supplier: 'Tanah Subur Farm', qty: 700, age: 2, shelf: 5 },
  ];
  const daysLeft = (b) => b.shelf - b.age;
  const batchStatus = (b) => { const f = daysLeft(b) / b.shelf; return f >= 0.5 ? 'ready' : f >= 0.3 ? 'first' : 'risk'; };
  const STATUS = { ready: ['Ready', 'good', 'bg-sprout'], first: ['Sell first', 'warn', 'bg-amber-400'], risk: ['At risk', 'bad', 'bg-rose-500'] };

  const SURPLUS = [
    { id: 's1', pid: 'tomatoes', batch: 'TM-0412', qty: 1200, list: 4.0, reason: 'Older batch. It no longer meets the 5-day freshness window that committed retail orders need.',
      buyers: [['Restoran Nasi Kandar Zam', 500, 3.6, 94, 'Buys cooking-grade tomatoes every week'], ['Hotel Supply Sdn Bhd', 400, 3.8, 88, 'Open order for the weekend banquet run'], ['Pasar Segar PJ', 300, 3.4, 81, 'Took a similar batch last week']] },
    { id: 's2', pid: 'leafy', batch: 'LG-0388', qty: 300, list: 3.5, reason: '600 kg of this batch is committed. The remaining 300 kg has one day of freshness left.',
      buyers: [['Restoran Nasi Kandar Zam', 180, 2.8, 91, 'Same-day kitchen use'], ['Pasar Segar PJ', 120, 2.6, 84, 'Evening market stall']] },
    { id: 's3', pid: 'cucumber', batch: 'CU-0397', qty: 250, list: 2.8, reason: 'Forecast demand for this grade is lower than the stock on hand.',
      buyers: [['Hotel Supply Sdn Bhd', 150, 2.5, 89, 'Regular salad-bar order'], ['FreshMart KL', 100, 2.6, 78, 'Promotion slot available this week']] },
    { id: 's4', pid: 'cabbage', batch: 'CB-0371', qty: 150, list: 2.6, reason: 'Unallocated after this week\'s committed orders were picked.',
      buyers: [['Pasar Segar PJ', 150, 2.3, 86, 'Buys cabbage in bulk mid-week']] },
  ];
  const surplusValue = (s) => s.buyers.reduce((a, b) => a + b[1] * b[2], 0);

  const INVOICES = [
    { id: 'INV-2318', supplier: 'Tanah Subur Farm', ago: 1, grn: 'GRN-7741', lines: [['Chili', 1880, 2000, 9.5, 9.5], ['Long beans', 800, 800, 5.6, 5.6]] },
    { id: 'INV-2319', supplier: 'Cameron Fresh', ago: 1, grn: 'GRN-7742', lines: [['Tomatoes', 6000, 6000, 3.8, 4.0], ['Cabbage', 3000, 3000, 2.1, 2.1]] },
    { id: 'INV-2320', supplier: 'Agro Segar Maju', ago: 1, grn: 'GRN-7744', lines: [['Leafy greens', 4910, 5000, 3.2, 3.2]] },
    { id: 'INV-2321', supplier: 'Ladang Bersatu', ago: 2, grn: 'GRN-7738', lines: [['Cucumber', 4000, 4000, 2.4, 2.4]] },
    { id: 'INV-2322', supplier: 'Agro Segar Maju', ago: 2, grn: 'GRN-7736', lines: [['Cucumber', 1460, 1500, 2.4, 2.5]] },
    { id: 'INV-2323', supplier: 'Ladang Bersatu', ago: 3, grn: 'GRN-7729', lines: [['Chili', 350, 350, 9.5, 9.8]] },
    { id: 'INV-2324', supplier: 'Cameron Fresh', ago: 3, grn: 'GRN-7727', lines: [['Cabbage', 880, 900, 2.1, 2.1], ['Tomatoes', 2000, 2000, 3.8, 3.8]] },
    { id: 'INV-2325', supplier: 'Tanah Subur Farm', ago: 4, grn: 'GRN-7720', lines: [['Tomatoes', 1200, 1200, 3.8, 3.8]] },
  ];
  // line = [produce, received kg, invoiced kg, agreed RM/kg, billed RM/kg]
  const lineBilled = (l) => l[2] * l[4];
  const lineExpected = (l) => l[1] * l[3];
  const invBilled = (v) => v.lines.reduce((a, l) => a + lineBilled(l), 0);
  const invVariance = (v) => Math.round(v.lines.reduce((a, l) => a + lineBilled(l) - lineExpected(l), 0) * 100) / 100;

  const SUPPLIERS = [
    { name: 'Cameron Fresh', ontime: 98, quality: 96, volume: 48 },
    { name: 'Tanah Subur Farm', ontime: 96, quality: 94, volume: 31 },
    { name: 'Ladang Bersatu', ontime: 94, quality: 92, volume: 27 },
    { name: 'Agro Segar Maju', ontime: 91, quality: 89, volume: 36 },
  ];

  const LOSS_BY_CROP = [['Leafy greens', 6300, 7000], ['Tomatoes', 4900, 5450], ['Cucumber', 3400, 3780], ['Cabbage', 2800, 3110], ['Chili', 2300, 2550], ['Long beans', 1200, 1330], ['Other produce', 1600, 1780]];
  const LOSS_TREND = [5.0, 5.1, 4.9, 4.9, 4.8, 4.7, 4.7, 4.6, 4.6, 4.5, 4.5, 4.5];

  /* -------------------------------------------------------------------- state */
  const freshState = () => ({
    orderQty: Object.fromEntries(PRODUCTS.map((p) => [p.id, rec(p)])),
    poApproved: false,
    allocated: {},
    invoiceStatus: {},
    forecastProduct: 'tomatoes',
    invFilter: 'all',
  });
  let state = freshState();

  const unallocated = () => SURPLUS.filter((s) => !state.allocated[s.id]);
  const unallocatedKg = () => unallocated().reduce((a, s) => a + s.qty, 0);
  const allocatedKg = () => SURPLUS.filter((s) => state.allocated[s.id]).reduce((a, s) => a + s.qty, 0);
  const recovered = () => SURPLUS.filter((s) => state.allocated[s.id]).reduce((a, s) => a + surplusValue(s), 0);
  const invState = (v) => state.invoiceStatus[v.id] || (invVariance(v) > 0 ? 'review' : 'matched');
  const openInvoices = () => INVOICES.filter((v) => invState(v) === 'review');
  const openVariance = () => openInvoices().reduce((a, v) => a + invVariance(v), 0);
  const overallAccuracy = () => PRODUCTS.reduce((a, p) => a + p.accuracy * p.forecast, 0) / PRODUCTS.reduce((a, p) => a + p.forecast, 0);

  /* ------------------------------------------------------------------- series */
  const WEEKDAY = [0.86, 0.95, 0.94, 0.98, 1.04, 1.14, 1.09];
  const HIST = 7, AHEAD = 14;
  const rng = (seed) => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const r10 = (v) => Math.round(v / 10) * 10;
  const cache = {};
  function series(p) {
    if (cache[p.id]) return cache[p.id];
    const rand = rng(p.seed);
    const offsets = []; for (let o = -HIST; o < AHEAD; o++) offsets.push(o);
    const raw = offsets.map((o) => WEEKDAY[day(o).getDay()] * (1 + 0.004 * Math.max(o, 0)));
    const k = p.forecast / (raw[HIST] + raw[HIST + 1] + raw[HIST + 2]);
    const fc = raw.map((v) => r10(v * k));
    fc[HIST + 2] = p.forecast - fc[HIST] - fc[HIST + 1];
    const err = (100 - p.accuracy) / 100;
    const actual = fc.map((v, i) => (i < HIST ? r10(v * (1 + (rand() * 2 - 1) * err * 1.7)) : null));
    const hi = fc.map((v, i) => (i < HIST ? null : r10(v * (1.05 + 0.006 * (i - HIST)))));
    const lo = fc.map((v, i) => (i < HIST ? null : r10(v * (0.95 - 0.006 * (i - HIST)))));
    return (cache[p.id] = { offsets, labels: offsets.map(dshort), fc, actual, hi, lo });
  }

  /* ------------------------------------------------------------------- charts */
  let charts = [];
  const C = { forest: '#134A3C', sprout: '#72AF47', leaf: '#A8D46F', slate: '#94A3B8', grid: '#EEF2F6', amber: '#F59E0B' };
  const todayLine = {
    id: 'todayLine',
    afterDatasetsDraw(chart, _args, opts) {
      if (opts.index == null) return;
      const x = chart.scales.x.getPixelForValue(opts.index);
      const { top, bottom } = chart.chartArea;
      const g = chart.ctx;
      g.save();
      g.strokeStyle = C.slate; g.lineWidth = 1; g.setLineDash([4, 4]);
      g.beginPath(); g.moveTo(x, top); g.lineTo(x, bottom); g.stroke();
      g.setLineDash([]); g.fillStyle = '#64748B'; g.font = '600 11px Inter, sans-serif'; g.textAlign = 'center';
      g.fillText('Today', x, top - 6);
      g.restore();
    },
  };
  function baseOptions(unit) {
    return {
      responsive: true,
      maintainAspectRatio: false,
      animation: reduceMotion ? false : { duration: 500 },
      interaction: { mode: 'index', intersect: false },
      layout: { padding: { top: 18 } },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#0E3A2F', padding: 10, cornerRadius: 10, titleFont: { weight: '600' },
          filter: (item) => !item.dataset.band,
          callbacks: { label: (c) => ` ${c.dataset.label}: ${nf(c.parsed.y ?? c.parsed.x, unit === '%' || unit === ' t' ? 1 : 0)}${unit}` },
        },
      },
      scales: {
        x: { grid: { display: false }, border: { color: '#E2E8F0' }, ticks: { maxRotation: 0, autoSkip: true, maxTicksLimit: 8 } },
        y: { grid: { color: C.grid }, border: { display: false }, ticks: { callback: (v) => nf(v, unit === '%' ? 1 : 0) + unit, maxTicksLimit: 6 } },
      },
    };
  }
  function mk(id, config) {
    const el = document.getElementById(id);
    if (!el) return;
    if (!window.Chart) {
      el.parentElement.innerHTML = '<div class="grid h-full place-items-center text-center text-sm text-slate-400">Charts need an internet connection to load Chart.js.</div>';
      return;
    }
    charts.push(new window.Chart(el, config));
  }
  const line = (label, data, color, extra) => Object.assign({ label, data, borderColor: color, backgroundColor: color, borderWidth: 2.5, cubicInterpolationMode: 'monotone', pointRadius: 0, pointHoverRadius: 4, spanGaps: false }, extra || {});
  const legend = (items) => `<div class="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">${items.map(([label, cls]) => `<span class="flex items-center gap-1.5"><span class="${cls}"></span>${label}</span>`).join('')}</div>`;
  const chartBox = (id, h, label) => `<div class="relative mt-4 ${h}"><canvas id="${id}" role="img" aria-label="${label}"></canvas></div>`;

  /* ---------------------------------------------------------------- UI pieces */
  const kpi = (k) => `
    <div class="card p-4">
      <div class="flex items-center justify-between gap-2">
        <span class="text-xs font-medium text-slate-500">${k.label}</span>
        <span class="grid h-8 w-8 shrink-0 place-items-center rounded-lg ${k.tone === 'warn' ? 'bg-amber-50 text-amber-600' : 'bg-dew text-forest'}">${icon(k.icon)}</span>
      </div>
      <div class="num mt-2 font-display text-2xl font-semibold text-ink">${k.value}</div>
      <div class="num mt-1 text-xs font-medium ${k.tone === 'warn' ? 'text-amber-600' : k.tone === 'mute' ? 'text-slate-500' : 'text-sprout'}">${k.note}</div>
    </div>`;
  const head = (title, sub, right) => `
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div><h2 class="font-display text-2xl font-semibold tracking-tight text-ink">${title}</h2><p class="mt-1 max-w-2xl text-sm text-slate-500">${sub}</p></div>
      ${right || ''}
    </div>`;

  /* ----------------------------------------------------------------- overview */
  function alerts() {
    const list = [];
    const s = unallocated()[0];
    if (s) list.push(['warn', 'alert', `${kg(s.qty)} of ${product(s.pid).name.toLowerCase()} unallocated`, `${daysLeft(BATCHES.find((b) => b.id === s.batch))} days of freshness left. ${s.buyers.length} matching buyers found.`, 'distribution', 'Reallocate']);
    const v = openInvoices()[0];
    if (v) list.push(['warn', 'file', `${v.supplier} invoice is ${rm(invVariance(v))} over`, `${v.id} does not match the receiving record.`, 'invoices', 'Review']);
    list.push(['bad', 'clock', 'Leafy greens batch LG-0388 at risk', '900 kg with one day of freshness left.', 'inventory', 'View stock']);
    list.push(['info', 'rain', 'Heavy rain forecast in Cameron Highlands', 'Tomato and cabbage deliveries may slip by a day.', 'forecast', 'See forecast']);
    if (!state.poApproved) list.push(['brand', 'cart', 'Purchase plan ready for approval', `${kg(PRODUCTS.reduce((a, p) => a + rec(p), 0))} across ${PRODUCTS.length} products.`, 'purchasing', 'Review']);
    const bg = { warn: 'bg-amber-50 text-amber-600', bad: 'bg-rose-50 text-rose-600', info: 'bg-sky-50 text-sky-600', brand: 'bg-dew text-forest' };
    return list.map(([tone, ic, title, text, view, cta]) => `
      <li class="flex items-start gap-3 py-3.5">
        <span class="grid h-9 w-9 shrink-0 place-items-center rounded-xl ${bg[tone]}">${icon(ic)}</span>
        <div class="min-w-0 flex-1"><div class="text-sm font-semibold text-ink">${title}</div><div class="mt-0.5 text-xs text-slate-500">${text}</div></div>
        <a href="#${view}" class="mt-0.5 inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-forest hover:underline">${cta}${icon('chev', 'h-3 w-3')}</a>
      </li>`).join('');
  }

  function viewOverview() {
    const hour = new Date().getHours();
    const greet = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
    const left = unallocatedKg();
    const open = openInvoices().length;
    const kpis = [
      { label: 'Forecast accuracy', value: overallAccuracy().toFixed(1) + '%', note: '+3.2 pp vs last month', icon: 'target' },
      { label: 'Surplus to reallocate', value: tonnes(left), note: left ? `${unallocated().length} batches flagged today` : 'All surplus allocated', icon: 'split', tone: left ? 'warn' : 'good' },
      { label: 'Food loss avoided', value: '2.5 t', note: 'Last 30 days, about RM10,000', icon: 'leaf' },
      { label: 'Order fulfilment', value: '97.6%', note: '+1.9 pp vs last month', icon: 'truck' },
      { label: 'Food loss rate', value: '4.5%', note: 'Down from a 5.0% baseline', icon: 'down' },
      { label: 'Invoice discrepancies', value: open + ' open', note: open ? rm(openVariance()) + ' flagged' : 'Nothing to review', icon: 'file', tone: open ? 'warn' : 'good' },
    ];
    const rows = PRODUCTS.slice(0, 4).map((p) => `
      <tr><td class="td font-medium !text-ink">${p.name}</td><td class="td text-right">${kg(p.usable)}</td><td class="td text-right">${kg(p.inbound)}</td><td class="td text-right font-semibold !text-forest">${kg(state.orderQty[p.id])}</td></tr>`).join('');
    return `
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div><h2 class="font-display text-2xl font-semibold tracking-tight text-ink">${greet}, Nur Aisyah.</h2><p class="mt-1 text-sm text-slate-500">Here is what needs a decision at Klang Central Warehouse today.</p></div>
        <div class="num flex items-center gap-2 rounded-xl bg-dew px-4 py-2.5 text-sm font-medium text-forest">${icon('leaf')}Last 30 days: 2.5 t of food loss avoided, about RM10,000</div>
      </div>
      <div id="kpis" class="mt-6 grid grid-cols-2 gap-4 md:grid-cols-3 2xl:grid-cols-6">${kpis.map(kpi).join('')}</div>
      <div class="mt-6 grid gap-6 xl:grid-cols-5">
        <div class="card p-5 xl:col-span-3">
          <div class="flex flex-wrap items-center justify-between gap-3"><div><h3 class="card-title">Demand forecast vs actual sales</h3><p class="text-xs text-slate-500">All produce, tonnes per day</p></div>
            ${legend([['Actual', 'h-0.5 w-4 bg-forest'], ['Forecast', 'h-0 w-4 border-t-2 border-dashed border-sprout']])}</div>
          ${chartBox('ch-overview', 'h-64', 'Line chart of forecast and actual daily sales for the past week and the week ahead')}
        </div>
        <div id="alerts" class="card p-5 xl:col-span-2">
          <div class="flex items-center justify-between"><h3 class="card-title">Needs attention</h3>${pill('Live sample', 'brand')}</div>
          <ul class="mt-1 divide-y divide-slate-100">${alerts()}</ul>
        </div>
      </div>
      <div class="mt-6 grid gap-6 xl:grid-cols-5">
        <div class="card overflow-hidden xl:col-span-3">
          <div class="flex items-center justify-between p-5 pb-2"><div><h3 class="card-title">Smart purchasing</h3><p class="text-xs text-slate-500">Recommended buy for the next 3 days</p></div>
            <a href="#purchasing" class="inline-flex items-center gap-1 text-sm font-semibold text-forest hover:underline">${state.poApproved ? 'View approved plan' : 'Review and approve'}${icon('arrow', 'h-3.5 w-3.5')}</a></div>
          <div class="overflow-x-auto"><table class="num w-full"><thead><tr><th class="th">Produce</th><th class="th text-right">Usable stock</th><th class="th text-right">Inbound</th><th class="th text-right">Buy</th></tr></thead><tbody class="divide-y divide-slate-100">${rows}</tbody></table></div>
        </div>
        <div class="card p-5 xl:col-span-2">
          <h3 class="card-title">Food loss rate</h3><p class="text-xs text-slate-500">Share of handled volume written off, by week</p>
          ${chartBox('ch-loss-mini', 'h-52', 'Line chart of the weekly food loss rate falling from 5.0% to 4.5% over twelve weeks')}
        </div>
      </div>`;
  }
  function chartsOverview() {
    const all = PRODUCTS.map(series);
    const n = HIST + 7;
    const sum = (key, i) => { const vals = all.map((s) => s[key][i]); return vals[0] == null ? null : Math.round(vals.reduce((a, b) => a + b, 0) / 100) / 10; };
    const idx = Array.from({ length: n }, (_, i) => i);
    const opts = baseOptions(' t');
    opts.plugins.todayLine = { index: HIST };
    mk('ch-overview', { type: 'line', plugins: [todayLine], options: opts, data: { labels: all[0].labels.slice(0, n), datasets: [
      line('Actual', idx.map((i) => sum('actual', i)), C.forest),
      line('Forecast', idx.map((i) => sum('fc', i)), C.sprout, { borderDash: [6, 6] }),
    ] } });
    lossChart('ch-loss-mini');
  }
  function lossChart(id) {
    const opts = baseOptions('%');
    opts.scales.y.min = 4; opts.scales.y.max = 5.5;
    opts.layout.padding.top = 6;
    mk(id, { type: 'line', options: opts, data: { labels: LOSS_TREND.map((_, i) => 'Wk ' + (i + 1)), datasets: [
      line('Loss rate', LOSS_TREND, C.forest, { fill: true, backgroundColor: 'rgba(168,212,111,.22)' }),
      line('Baseline', LOSS_TREND.map(() => 5), C.slate, { borderDash: [5, 5], borderWidth: 1.5 }),
    ] } });
  }

  /* ----------------------------------------------------------------- forecast */
  function viewForecast() {
    const p = product(state.forecastProduct);
    const s = series(p);
    const future = s.fc.slice(HIST);
    const peak = future.indexOf(Math.max(...future.slice(0, 7)));
    const tabs = PRODUCTS.map((x) => `<button type="button" data-action="pick-product" data-id="${x.id}" class="seg ${x.id === p.id ? 'active' : ''}" aria-pressed="${x.id === p.id}">${x.name}</button>`).join('');
    const tiles = [
      ['Next 3 days', kg(p.forecast), 'Feeds the purchase plan'],
      ['Next 14 days', kg(future.reduce((a, b) => a + b, 0)), 'Total forecast demand'],
      ['Peak day this week', dlabel(peak), kg(future[peak]) + ' expected'],
      ['Accuracy, last 30 days', p.accuracy.toFixed(1) + '%', (p.bias > 0 ? 'Over' : 'Under') + '-forecast by ' + Math.abs(p.bias).toFixed(1) + '%'],
    ].map(([a, b, c]) => `<div class="card p-4"><div class="text-xs font-medium text-slate-500">${a}</div><div class="num mt-1.5 font-display text-xl font-semibold text-ink">${b}</div><div class="num mt-0.5 text-xs text-slate-500">${c}</div></div>`).join('');
    const tone = { up: ['bg-dew text-forest', 'up'], down: ['bg-sky-50 text-sky-600', 'down'], risk: ['bg-amber-50 text-amber-600', 'alert'], flat: ['bg-slate-100 text-slate-500', 'check'] };
    const drivers = DRIVERS[p.id].map(([t, title, text]) => `
      <li class="flex items-start gap-3 py-3"><span class="grid h-9 w-9 shrink-0 place-items-center rounded-xl ${tone[t][0]}">${icon(tone[t][1])}</span>
        <div><div class="text-sm font-semibold text-ink">${title}</div><div class="text-xs text-slate-500">${text}</div></div></li>`).join('');
    const acc = PRODUCTS.map((x) => `
      <tr class="${x.id === p.id ? 'bg-mist' : ''}"><td class="td font-medium !text-ink">${x.name}</td>
        <td class="td"><div class="flex items-center gap-3"><div class="h-1.5 w-24 overflow-hidden rounded-full bg-slate-100"><div class="h-full rounded-full bg-sprout" style="width:${(x.accuracy - 80) * 5}%"></div></div><span class="font-semibold text-ink">${x.accuracy.toFixed(1)}%</span></div></td>
        <td class="td">${x.bias > 0 ? '+' : '−'}${Math.abs(x.bias).toFixed(1)}%</td>
        <td class="td text-right">${kg(x.forecast)}</td></tr>`).join('');
    return `
      ${head('Demand forecast', 'Daily demand for each produce line, learned from sales history, weekday patterns, committed orders and supply signals.')}
      <div class="mt-5 flex flex-wrap gap-2" role="group" aria-label="Choose produce">${tabs}</div>
      <div class="mt-5 grid grid-cols-2 gap-4 xl:grid-cols-4">${tiles}</div>
      <div class="mt-6 grid gap-6 xl:grid-cols-3">
        <div id="forecast-card" class="card p-5 xl:col-span-2">
          <div class="flex flex-wrap items-center justify-between gap-3"><div><h3 class="card-title">${p.name}: 14-day demand forecast</h3><p class="text-xs text-slate-500">Kilograms per day, with last week's actual sales for comparison</p></div>
            ${legend([['Actual', 'h-0.5 w-4 bg-forest'], ['Forecast', 'h-0 w-4 border-t-2 border-dashed border-sprout'], ['Likely range', 'h-2.5 w-4 rounded-sm bg-leaf/40']])}</div>
          ${chartBox('ch-forecast', 'h-72', `Line chart of the 14-day demand forecast for ${p.name} with a likely range and last week's actual sales`)}
        </div>
        <div class="card p-5">
          <h3 class="card-title">What is driving demand</h3><p class="text-xs text-slate-500">Signals the model weighed for ${p.name.toLowerCase()}</p>
          <ul class="mt-2 divide-y divide-slate-100">${drivers}</ul>
          <a href="#purchasing" class="btn btn-primary btn-sm mt-3 w-full">Use this forecast in purchasing${icon('arrow', 'h-3.5 w-3.5')}</a>
        </div>
      </div>
      <div class="card mt-6 overflow-hidden">
        <div class="p-5 pb-2"><h3 class="card-title">Forecast accuracy by produce</h3><p class="text-xs text-slate-500">Last 30 days. Volume-weighted average: ${overallAccuracy().toFixed(1)}%</p></div>
        <div class="overflow-x-auto"><table class="num w-full"><thead><tr><th class="th">Produce</th><th class="th">Accuracy</th><th class="th">Bias</th><th class="th text-right">Next 3 days</th></tr></thead><tbody class="divide-y divide-slate-100">${acc}</tbody></table></div>
      </div>`;
  }
  function chartsForecast() {
    const s = series(product(state.forecastProduct));
    const opts = baseOptions(' kg');
    opts.plugins.todayLine = { index: HIST };
    opts.scales.x.ticks.maxTicksLimit = 11;
    mk('ch-forecast', { type: 'line', plugins: [todayLine], options: opts, data: { labels: s.labels, datasets: [
      line('Actual', s.actual, C.forest),
      line('Forecast', s.fc, C.sprout, { borderDash: [6, 6] }),
      line('Upper', s.hi, 'transparent', { band: true, borderWidth: 0, fill: '+1', backgroundColor: 'rgba(168,212,111,.28)', pointHoverRadius: 0 }),
      line('Lower', s.lo, 'transparent', { band: true, borderWidth: 0, pointHoverRadius: 0 }),
    ] } });
  }

  /* --------------------------------------------------------------- purchasing */
  const poTotals = () => {
    const qty = PRODUCTS.reduce((a, p) => a + state.orderQty[p.id], 0);
    const cost = PRODUCTS.reduce((a, p) => a + state.orderQty[p.id] * p.cost, 0);
    const recommended = PRODUCTS.reduce((a, p) => a + rec(p), 0);
    return { qty, cost, recommended, delta: qty - recommended };
  };
  const deltaBadge = (p) => {
    const d = state.orderQty[p.id] - rec(p);
    if (d === 0) return pill(icon('check', 'h-3 w-3') + 'Matches plan', 'good');
    return d > 0 ? pill(`+${nf(d)} kg · surplus risk`, 'warn') : pill(`−${nf(-d)} kg · shortfall risk`, 'bad');
  };
  const poSummaryText = (t) => (t.delta === 0 ? 'Order matches the recommendation.' : t.delta > 0 ? `${kg(t.delta)} above the recommendation. Expect more surplus to reallocate.` : `${kg(-t.delta)} below the recommendation. Some committed orders may go short.`);

  function viewPurchasing() {
    const t = poTotals();
    const rows = PRODUCTS.map((p) => `
      <tr>
        <td class="td"><div class="font-semibold text-ink">${p.name}</div><div class="text-xs text-slate-400">${p.supplier}</div></td>
        <td class="td text-right">${nf(p.forecast)}</td>
        <td class="td text-right">${nf(p.committed)}</td>
        <td class="td text-right">${nf(p.usable)}</td>
        <td class="td text-right">${nf(p.inbound)}</td>
        <td class="td text-right font-semibold !text-forest">${nf(rec(p))}</td>
        <td class="td text-right"><label class="sr-only" for="qty-${p.id}">Order quantity for ${p.name} in kilograms</label><input id="qty-${p.id}" data-qty="${p.id}" class="qty num" type="number" inputmode="numeric" min="0" max="99999" step="100" value="${state.orderQty[p.id]}" ${state.poApproved ? 'disabled' : ''}></td>
        <td class="td text-right" id="cost-${p.id}">${rm(state.orderQty[p.id] * p.cost)}</td>
        <td class="td" id="delta-${p.id}">${deltaBadge(p)}</td>
      </tr>`).join('');
    const actions = state.poApproved
      ? `<div class="flex items-center gap-2 rounded-full bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20">${icon('check')}Purchase orders approved</div>`
      : `<div class="flex gap-2"><button type="button" data-action="po-reset" class="btn btn-ghost">${icon('reset')}Reset to recommended</button><button type="button" data-action="po-open" class="btn btn-primary">Approve purchase order${icon('arrow')}</button></div>`;
    return `
      ${head('Smart purchasing', `Recommended buy for the next 3 days, ${dlabel(0)} to ${dlabel(2)}. Adjust any quantity and the totals update as you type.`, actions)}
      <div class="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl bg-forest px-5 py-4 text-sm text-white">
        <span class="grid h-9 w-9 place-items-center rounded-xl bg-white/10 text-leaf">${icon('spark')}</span>
        <span class="font-medium text-white/70">Recommended buy =</span>
        <span class="rounded-lg bg-white/10 px-2.5 py-1 font-semibold">forecast demand</span><span class="text-leaf">+</span>
        <span class="rounded-lg bg-white/10 px-2.5 py-1 font-semibold">committed orders</span><span class="text-leaf">−</span>
        <span class="rounded-lg bg-white/10 px-2.5 py-1 font-semibold">usable stock</span><span class="text-leaf">−</span>
        <span class="rounded-lg bg-white/10 px-2.5 py-1 font-semibold">inbound supply</span>
      </div>
      <div id="po-table" class="card mt-6 overflow-hidden">
        <div class="overflow-x-auto"><table class="num w-full">
          <thead class="bg-slate-50/70"><tr><th class="th">Produce</th><th class="th text-right">Forecast demand</th><th class="th text-right">Committed</th><th class="th text-right">Usable stock</th><th class="th text-right">Inbound</th><th class="th text-right">Recommended</th><th class="th text-right">Order qty (kg)</th><th class="th text-right">Est. cost</th><th class="th">Check</th></tr></thead>
          <tbody class="divide-y divide-slate-100">${rows}</tbody>
        </table></div>
        <div class="grid gap-4 border-t border-slate-200 bg-mist/60 p-5 sm:grid-cols-3">
          <div><div class="text-xs font-medium text-slate-500">Total to order</div><div id="po-qty" class="num mt-1 font-display text-2xl font-semibold text-ink">${kg(t.qty)}</div></div>
          <div><div class="text-xs font-medium text-slate-500">Estimated cost</div><div id="po-cost" class="num mt-1 font-display text-2xl font-semibold text-ink">${rm(t.cost)}</div></div>
          <div><div class="text-xs font-medium text-slate-500">Against the recommendation</div><div id="po-note" class="num mt-1.5 text-sm font-medium ${t.delta === 0 ? 'text-forest' : 'text-amber-700'}">${poSummaryText(t)}</div></div>
        </div>
      </div>
      <p class="mt-3 text-xs text-slate-400">All figures in kilograms. Prices are sample supplier agreement rates.</p>`;
  }
  function updatePurchasing() {
    const t = poTotals();
    PRODUCTS.forEach((p) => {
      $('#cost-' + p.id).textContent = rm(state.orderQty[p.id] * p.cost);
      $('#delta-' + p.id).innerHTML = deltaBadge(p);
    });
    $('#po-qty').textContent = kg(t.qty);
    $('#po-cost').textContent = rm(t.cost);
    const note = $('#po-note');
    note.textContent = poSummaryText(t);
    note.className = 'num mt-1.5 text-sm font-medium ' + (t.delta === 0 ? 'text-forest' : 'text-amber-700');
  }
  function poModal() {
    const bySupplier = {};
    PRODUCTS.filter((p) => state.orderQty[p.id] > 0).forEach((p) => { (bySupplier[p.supplier] = bySupplier[p.supplier] || []).push(p); });
    const names = Object.keys(bySupplier);
    const t = poTotals();
    const blocks = names.map((name, i) => {
      const lines = bySupplier[name];
      const sub = lines.reduce((a, p) => a + state.orderQty[p.id] * p.cost, 0);
      return `
        <div class="rounded-2xl ring-1 ring-slate-200">
          <div class="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3"><div><div class="text-sm font-semibold text-ink">${name}</div><div class="num text-xs text-slate-400">PO-${1042 + i} · delivery by ${dlabel(1)}</div></div><div class="num text-sm font-semibold text-ink">${rm(sub)}</div></div>
          <ul class="num divide-y divide-slate-100 px-4 text-sm">${lines.map((p) => `<li class="flex justify-between gap-3 py-2.5"><span class="text-slate-600">${p.name}</span><span class="text-slate-500">${kg(state.orderQty[p.id])} × ${rm(p.cost, 2)}</span></li>`).join('')}</ul>
        </div>`;
    }).join('');
    return `
      <div class="p-6 sm:p-7">
        <div class="flex items-start justify-between gap-4"><div><h2 id="modal-title" class="font-display text-xl font-semibold text-ink">Approve purchase orders</h2><p class="mt-1 text-sm text-slate-500">${names.length} ${names.length === 1 ? 'order' : 'orders'} for the next 3 days. ${poSummaryText(t)}</p></div>
          <button type="button" data-action="modal-close" class="icon-btn -mr-2 -mt-2" aria-label="Close">${icon('x', 'h-5 w-5')}</button></div>
        <div class="mt-5 space-y-3">${blocks || '<p class="text-sm text-slate-500">Every quantity is zero, so there is nothing to order.</p>'}</div>
        <div class="num mt-5 flex items-center justify-between rounded-2xl bg-mist px-4 py-3.5"><span class="text-sm font-medium text-slate-600">Total: ${kg(t.qty)}</span><span class="font-display text-xl font-semibold text-ink">${rm(t.cost)}</span></div>
        <div class="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><button type="button" data-action="modal-close" class="btn btn-ghost">Keep editing</button><button type="button" data-action="po-confirm" class="btn btn-primary" ${names.length ? '' : 'disabled'}>${icon('check')}Confirm and send to suppliers</button></div>
        <p class="mt-3 text-right text-xs text-slate-400">Demo only. No order is sent.</p>
      </div>`;
  }

  /* ---------------------------------------------------------------- inventory */
  function viewInventory() {
    const sumBy = (st) => BATCHES.filter((b) => batchStatus(b) === st).reduce((a, b) => a + b.qty, 0);
    const total = BATCHES.reduce((a, b) => a + b.qty, 0);
    const tiles = [
      { label: 'Usable stock', value: tonnes(total), note: `${BATCHES.length} batches on hand`, icon: 'box', tone: 'mute' },
      { label: 'Ready', value: tonnes(sumBy('ready')), note: 'Fresh enough for any order', icon: 'check' },
      { label: 'Sell first', value: tonnes(sumBy('first')), note: 'Pick these before newer stock', icon: 'clock', tone: 'warn' },
      { label: 'At risk', value: tonnes(sumBy('risk')), note: 'Needs a buyer today', icon: 'alert', tone: 'warn' },
    ];
    const filters = [['all', 'All stock'], ['ready', 'Ready'], ['first', 'Sell first'], ['risk', 'At risk']]
      .map(([id, label]) => `<button type="button" data-action="inv-filter" data-id="${id}" class="seg ${state.invFilter === id ? 'active' : ''}" aria-pressed="${state.invFilter === id}">${label}</button>`).join('');
    const list = BATCHES.filter((b) => state.invFilter === 'all' || batchStatus(b) === state.invFilter);
    const rows = list.map((b) => {
      const st = STATUS[batchStatus(b)];
      const left = daysLeft(b);
      const s = SURPLUS.find((x) => x.batch === b.id && !state.allocated[x.id]);
      return `
        <tr>
          <td class="td"><div class="font-semibold text-ink">${product(b.pid).name}</div><div class="text-xs text-slate-400">${b.id}</div></td>
          <td class="td">${b.supplier}</td>
          <td class="td text-right font-semibold !text-ink">${kg(b.qty)}</td>
          <td class="td">${dlabel(-b.age)}</td>
          <td class="td"><div class="flex items-center gap-3"><div class="h-2 w-32 overflow-hidden rounded-full bg-slate-100" role="img" aria-label="${left} of ${b.shelf} days of freshness left"><div class="h-full rounded-full ${st[2]}" style="width:${Math.round((left / b.shelf) * 100)}%"></div></div><span class="text-xs text-slate-500">${pl(left, 'day')} left</span></div></td>
          <td class="td">${pill(st[0], st[1])}</td>
          <td class="td text-right">${s ? `<a href="#distribution" class="inline-flex items-center gap-1 text-xs font-semibold text-forest hover:underline">Reallocate ${kg(s.qty)}${icon('chev', 'h-3 w-3')}</a>` : '<span class="text-xs text-slate-300">No action</span>'}</td>
        </tr>`;
    }).join('');
    return `
      ${head('Inventory', 'Every batch on hand with its remaining freshness, so older stock is sold before it turns into a write-off.')}
      <div class="mt-6 grid grid-cols-2 gap-4 xl:grid-cols-4">${tiles.map(kpi).join('')}</div>
      <div class="mt-6 flex flex-wrap gap-2" role="group" aria-label="Filter by status">${filters}</div>
      <div class="card mt-4 overflow-hidden"><div class="overflow-x-auto"><table class="num w-full">
        <thead class="bg-slate-50/70"><tr><th class="th">Produce</th><th class="th">Supplier</th><th class="th text-right">Quantity</th><th class="th">Received</th><th class="th">Freshness</th><th class="th">Status</th><th class="th text-right">Next step</th></tr></thead>
        <tbody class="divide-y divide-slate-100">${rows || '<tr><td class="td" colspan="7">No batches with this status.</td></tr>'}</tbody>
      </table></div></div>`;
  }

  /* ------------------------------------------------------------- distribution */
  function viewDistribution() {
    const left = unallocated();
    const done = SURPLUS.filter((s) => state.allocated[s.id]);
    const tiles = [
      { label: 'Unallocated surplus', value: tonnes(unallocatedKg()), note: left.length ? pl(left.length, 'batch') + ' waiting for a buyer' : 'Nothing left to place', icon: 'split', tone: left.length ? 'warn' : 'good' },
      { label: 'Allocated today', value: tonnes(allocatedKg()), note: pl(done.length, 'transfer order') + ' created', icon: 'truck' },
      { label: 'Value recovered', value: rm(recovered()), note: 'Sold instead of written off', icon: 'wallet' },
      { label: 'Still recoverable', value: rm(left.reduce((a, s) => a + surplusValue(s), 0)), note: 'If every match below is accepted', icon: 'target', tone: 'mute' },
    ];
    const card = (s) => {
      const b = BATCHES.find((x) => x.id === s.batch);
      const d = daysLeft(b);
      return `
        <article data-surplus="${s.id}" class="card flex flex-col p-5">
          <div class="flex items-start justify-between gap-3">
            <div><div class="num font-display text-xl font-semibold text-ink">${kg(s.qty)} ${product(s.pid).name.toLowerCase()}</div><div class="num mt-0.5 text-xs text-slate-400">Batch ${s.batch} · list price ${rm(s.list, 2)}/kg</div></div>
            ${pill(icon('clock', 'h-3 w-3') + pl(d, 'day') + ' left', d <= 1 ? 'bad' : 'warn')}
          </div>
          <p class="mt-3 text-sm text-slate-500">${s.reason}</p>
          <div class="mt-4 text-[11px] font-semibold uppercase tracking-wider text-slate-400">Suggested buyers</div>
          <ul class="mt-1 flex-1 divide-y divide-slate-100">${s.buyers.map(([name, q, price, score, why]) => `
            <li class="flex items-center gap-3 py-3">
              <span class="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-dew text-forest">${icon('store')}</span>
              <div class="min-w-0 flex-1"><div class="truncate text-sm font-semibold text-ink">${name}</div><div class="truncate text-xs text-slate-500">${why}</div></div>
              <div class="num shrink-0 text-right"><div class="text-sm font-semibold text-ink">${kg(q)} · ${rm(price, 2)}</div><div class="text-xs font-medium text-sprout">${score}% match</div></div>
            </li>`).join('')}</ul>
          <div class="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
            <div class="num text-sm text-slate-500">Recovers <span class="font-semibold text-ink">${rm(surplusValue(s))}</span></div>
            <button type="button" data-action="allocate" data-id="${s.id}" class="btn btn-primary btn-sm">Create transfer order${icon('arrow', 'h-3.5 w-3.5')}</button>
          </div>
        </article>`;
    };
    const doneRows = done.map((s) => `
      <li class="flex flex-wrap items-center gap-3 px-5 py-3.5">
        <span class="grid h-8 w-8 place-items-center rounded-full bg-emerald-50 text-emerald-600">${icon('check')}</span>
        <div class="min-w-0 flex-1"><div class="num text-sm font-semibold text-ink">${kg(s.qty)} ${product(s.pid).name.toLowerCase()} · TO-${3180 + SURPLUS.indexOf(s)}</div><div class="truncate text-xs text-slate-500">${s.buyers.map((x) => x[0]).join(', ')}</div></div>
        <span class="num text-sm font-semibold text-forest">${rm(surplusValue(s))}</span>
        <button type="button" data-action="unallocate" data-id="${s.id}" class="text-xs font-medium text-slate-400 underline-offset-2 hover:text-ink hover:underline">Undo</button>
      </li>`).join('');
    return `
      ${head('Intelligent distribution', 'Stock that will not sell through its usual channel is matched to buyers who can take it before it spoils.')}
      <div class="mt-6 grid grid-cols-2 gap-4 xl:grid-cols-4">${tiles.map(kpi).join('')}</div>
      <h3 class="card-title mt-8">Surplus to reallocate</h3>
      ${left.length ? `<div class="mt-4 grid gap-6 lg:grid-cols-2">${left.map(card).join('')}</div>` : `<div class="card mt-4 grid place-items-center p-10 text-center"><span class="grid h-12 w-12 place-items-center rounded-full bg-dew text-forest">${icon('check', 'h-6 w-6')}</span><div class="mt-3 font-display text-lg font-semibold text-ink">All surplus has a buyer.</div><p class="mt-1 text-sm text-slate-500">${tonnes(allocatedKg())} moved today and ${rm(recovered())} recovered.</p></div>`}
      ${done.length ? `<h3 class="card-title mt-8">Allocated today</h3><ul class="card mt-4 divide-y divide-slate-100 overflow-hidden">${doneRows}</ul>` : ''}`;
  }

  /* ----------------------------------------------------------------- invoices */
  const INV_STATE = { review: ['Needs review', 'warn'], matched: ['Matched', 'good'], approved: ['Approved', 'brand'], disputed: ['Disputed', 'bad'] };
  const invoice = (id) => INVOICES.find((v) => v.id === id);

  function viewInvoices() {
    const open = openInvoices();
    const disputed = INVOICES.filter((v) => invState(v) === 'disputed');
    const tiles = [
      { label: 'Invoices checked', value: String(INVOICES.length), note: 'Last 7 days, checked automatically', icon: 'file', tone: 'mute' },
      { label: 'Need review', value: String(open.length), note: open.length ? 'Do not match the receiving record' : 'Nothing waiting', icon: 'alert', tone: open.length ? 'warn' : 'good' },
      { label: 'Amount flagged', value: rm(openVariance()), note: 'Billed above what was received', icon: 'wallet', tone: open.length ? 'warn' : 'good' },
      { label: 'Disputes raised', value: String(disputed.length), note: disputed.length ? rm(disputed.reduce((a, v) => a + invVariance(v), 0)) + ' being recovered' : 'None so far', icon: 'shield' },
    ];
    const rows = INVOICES.map((v) => {
      const st = INV_STATE[invState(v)];
      const variance = invVariance(v);
      return `
        <tr data-action="invoice-open" data-id="${v.id}" class="cursor-pointer transition hover:bg-mist/70">
          <td class="td font-semibold !text-ink">${v.id}</td>
          <td class="td">${v.supplier}</td>
          <td class="td">${dlabel(-v.ago)}</td>
          <td class="td">${v.lines.map((l) => l[0]).join(', ')}</td>
          <td class="td text-right">${rm(invBilled(v))}</td>
          <td class="td text-right font-semibold ${variance > 0 ? '!text-amber-700' : '!text-slate-400'}">${variance > 0 ? '+' + rm(variance) : 'None'}</td>
          <td class="td">${pill(st[0], st[1])}</td>
          <td class="td text-right"><button type="button" class="inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-semibold text-forest hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-sprout">${invState(v) === 'review' ? 'Review' : 'Open'}${icon('chev', 'h-3 w-3')}</button></td>
        </tr>`;
    }).join('');
    return `
      ${head('Invoice check', 'Each supplier invoice is compared with the weight received at the dock and the agreed price before it is paid.')}
      <div class="mt-6 grid grid-cols-2 gap-4 xl:grid-cols-4">${tiles.map(kpi).join('')}</div>
      <div id="inv-table" class="card mt-6 overflow-hidden"><div class="overflow-x-auto"><table class="num w-full">
        <thead class="bg-slate-50/70"><tr><th class="th">Invoice</th><th class="th">Supplier</th><th class="th">Received</th><th class="th">Produce</th><th class="th text-right">Billed</th><th class="th text-right">Over-billed</th><th class="th">Status</th><th class="th"><span class="sr-only">Open</span></th></tr></thead>
        <tbody class="divide-y divide-slate-100">${rows}</tbody>
      </table></div></div>`;
  }

  function invoiceDrawer(v) {
    const status = invState(v);
    const st = INV_STATE[status];
    const variance = invVariance(v);
    const hot = 'bg-amber-50 font-semibold !text-amber-800';
    const rows = v.lines.map((l) => {
      const [name, recv, inv, agreed, billed] = l;
      const diff = Math.round((lineBilled(l) - lineExpected(l)) * 100) / 100;
      return `
        <tr>
          <td class="td font-semibold !text-ink">${name}</td>
          <td class="td text-right">${nf(recv)}</td>
          <td class="td text-right ${inv !== recv ? hot : ''}">${nf(inv)}</td>
          <td class="td text-right">${rm(agreed, 2)}</td>
          <td class="td text-right ${billed !== agreed ? hot : ''}">${rm(billed, 2)}</td>
          <td class="td text-right font-semibold ${diff > 0 ? '!text-amber-700' : '!text-slate-400'}">${diff > 0 ? '+' + rm(diff) : 'None'}</td>
        </tr>`;
    }).join('');
    const findings = v.lines.map(([name, recv, inv, agreed, billed]) => {
      const out = [];
      if (inv !== recv) out.push(`<li class="flex gap-2.5">${icon('alert', 'mt-0.5 h-4 w-4 shrink-0 text-amber-600')}<span><strong class="font-semibold text-ink">${name}, weight:</strong> invoiced ${kg(inv)} but ${kg(recv)} was received, a gap of ${kg(inv - recv)}.</span></li>`);
      if (billed !== agreed) out.push(`<li class="flex gap-2.5">${icon('alert', 'mt-0.5 h-4 w-4 shrink-0 text-amber-600')}<span><strong class="font-semibold text-ink">${name}, price:</strong> billed ${rm(billed, 2)}/kg against an agreed ${rm(agreed, 2)}/kg.</span></li>`);
      return out.join('');
    }).join('');
    const buttons = {
      review: `<button type="button" data-action="invoice-set" data-id="${v.id}" data-status="approved" class="btn btn-ghost">Approve as billed</button><button type="button" data-action="invoice-set" data-id="${v.id}" data-status="disputed" class="btn btn-primary">${icon('shield')}Raise dispute for ${rm(variance)}</button>`,
      matched: `<button type="button" data-action="invoice-set" data-id="${v.id}" data-status="approved" class="btn btn-primary">${icon('check')}Approve for payment</button>`,
      approved: `<span class="text-sm font-medium text-slate-500">Approved for payment.</span><button type="button" data-action="invoice-set" data-id="${v.id}" data-status="" class="btn btn-ghost btn-sm">Undo</button>`,
      disputed: `<span class="text-sm font-medium text-slate-500">Dispute sent to ${v.supplier}. Payment on hold.</span><button type="button" data-action="invoice-set" data-id="${v.id}" data-status="" class="btn btn-ghost btn-sm">Undo</button>`,
    };
    return `
      <div class="flex items-start justify-between gap-4 border-b border-slate-200 p-6">
        <div><div class="flex flex-wrap items-center gap-2.5"><h2 id="drawer-title" class="font-display text-xl font-semibold text-ink">${v.id}</h2>${pill(st[0], st[1])}</div>
          <p class="num mt-1 text-sm text-slate-500">${v.supplier} · received ${dlabel(-v.ago)} · matched to ${v.grn}</p></div>
        <button type="button" data-action="drawer-close" class="icon-btn -mr-2 -mt-1" aria-label="Close">${icon('x', 'h-5 w-5')}</button>
      </div>
      <div class="flex-1 overflow-y-auto p-6">
        <div class="num grid grid-cols-3 gap-3">
          <div class="rounded-2xl bg-slate-50 p-4"><div class="text-xs font-medium text-slate-500">Billed</div><div class="mt-1 font-display text-lg font-semibold text-ink">${rm(invBilled(v))}</div></div>
          <div class="rounded-2xl bg-slate-50 p-4"><div class="text-xs font-medium text-slate-500">Should be</div><div class="mt-1 font-display text-lg font-semibold text-ink">${rm(invBilled(v) - variance)}</div></div>
          <div class="rounded-2xl ${variance > 0 ? 'bg-amber-50' : 'bg-emerald-50'} p-4"><div class="text-xs font-medium ${variance > 0 ? 'text-amber-700' : 'text-emerald-700'}">Over-billed</div><div class="mt-1 font-display text-lg font-semibold ${variance > 0 ? 'text-amber-800' : 'text-emerald-800'}">${variance > 0 ? rm(variance) : 'None'}</div></div>
        </div>
        <h3 class="card-title mt-6">Line-by-line check</h3>
        <div class="mt-3 overflow-x-auto rounded-2xl ring-1 ring-slate-200"><table class="num w-full">
          <thead class="bg-slate-50/70"><tr><th class="th">Produce</th><th class="th text-right">Received (kg)</th><th class="th text-right">Invoiced (kg)</th><th class="th text-right">Agreed /kg</th><th class="th text-right">Billed /kg</th><th class="th text-right">Over-billed</th></tr></thead>
          <tbody class="divide-y divide-slate-100">${rows}</tbody>
        </table></div>
        ${findings
          ? `<h3 class="card-title mt-6">What Hasil. found</h3><ul class="mt-3 space-y-2.5 text-sm text-slate-600">${findings}</ul>`
          : `<div class="mt-6 flex items-center gap-3 rounded-2xl bg-emerald-50 p-4 text-sm font-medium text-emerald-800">${icon('check', 'h-5 w-5')}Weights and prices match the receiving record and the supplier agreement.</div>`}
      </div>
      <div class="flex flex-wrap items-center justify-end gap-2 border-t border-slate-200 bg-slate-50/70 p-5">${buttons[status]}</div>`;
  }

  /* ----------------------------------------------------------------- insights */
  function viewInsights() {
    const before = LOSS_BY_CROP.reduce((a, c) => a + c[2], 0);
    const after = LOSS_BY_CROP.reduce((a, c) => a + c[1], 0);
    const saved = before - after;
    const tiles = [
      { label: 'Food loss rate', value: '4.5%', note: 'Baseline before Hasil.: 5.0%', icon: 'down' },
      { label: 'Food loss avoided', value: tonnes(saved), note: 'Last 30 days', icon: 'leaf' },
      { label: 'Write-offs avoided', value: rm(saved * 4), note: 'Last 30 days, at RM4/kg', icon: 'wallet' },
      { label: 'Forecast accuracy', value: overallAccuracy().toFixed(1) + '%', note: 'Volume-weighted, last 30 days', icon: 'target' },
    ];
    const issues = (name) => INVOICES.filter((v) => v.supplier === name && invVariance(v) > 0).length;
    const meter = (v) => `<div class="flex items-center gap-3"><div class="h-1.5 w-20 overflow-hidden rounded-full bg-slate-100"><div class="h-full rounded-full ${v >= 95 ? 'bg-sprout' : v >= 92 ? 'bg-leaf' : 'bg-amber-400'}" style="width:${(v - 80) * 5}%"></div></div><span class="font-semibold text-ink">${v}%</span></div>`;
    const suppliers = SUPPLIERS.map((s) => `
      <tr><td class="td font-semibold !text-ink">${s.name}</td><td class="td">${meter(s.ontime)}</td><td class="td">${meter(s.quality)}</td><td class="td text-right">${issues(s.name)}</td><td class="td text-right">${s.volume} t</td></tr>`).join('');
    const compare = [['Monthly food loss', tonnes(before), tonnes(after), after / before], ['Monthly write-offs', rm(before * 4), rm(after * 4), after / before]].map(([label, a, b, ratio]) => `
      <div class="num">
        <div class="text-sm font-semibold text-ink">${label}</div>
        <div class="mt-2.5 space-y-2 text-xs">
          <div class="flex items-center gap-3"><span class="w-20 shrink-0 text-slate-500">Before</span><div class="h-7 flex-1 rounded-lg bg-slate-200"></div><span class="w-20 shrink-0 text-right font-semibold text-slate-600">${a}</span></div>
          <div class="flex items-center gap-3"><span class="w-20 shrink-0 text-forest">With Hasil.</span><div class="h-7 flex-1"><div class="h-full rounded-lg bg-forest" style="width:${ratio * 100}%"></div></div><span class="w-20 shrink-0 text-right font-semibold text-forest">${b}</span></div>
        </div>
      </div>`).join('');
    return `
      ${head('Business insights', 'Where produce is lost, which suppliers deliver as agreed, and what the change is worth.')}
      <div class="mt-6 grid grid-cols-2 gap-4 xl:grid-cols-4">${tiles.map(kpi).join('')}</div>
      <div class="mt-6 grid gap-6 xl:grid-cols-5">
        <div class="card p-5 xl:col-span-3">
          <div class="flex flex-wrap items-center justify-between gap-3"><div><h3 class="card-title">Food loss by crop</h3><p class="text-xs text-slate-500">Kilograms written off in the last 30 days</p></div>
            ${legend([['Before Hasil.', 'h-2.5 w-4 rounded-sm bg-slate-300'], ['With Hasil.', 'h-2.5 w-4 rounded-sm bg-forest']])}</div>
          ${chartBox('ch-crops', 'h-80', 'Bar chart comparing food loss by crop before and with Hasil.')}
        </div>
        <div class="card p-5 xl:col-span-2">
          <h3 class="card-title">Food loss rate</h3><p class="text-xs text-slate-500">Share of handled volume written off, by week since go-live</p>
          ${chartBox('ch-loss', 'h-80', 'Line chart of the weekly food loss rate falling from 5.0% to 4.5% over twelve weeks')}
        </div>
      </div>
      <div class="mt-6 grid gap-6 xl:grid-cols-5">
        <div class="card overflow-hidden xl:col-span-3">
          <div class="p-5 pb-2"><h3 class="card-title">Supplier performance</h3><p class="text-xs text-slate-500">Last 30 days. Invoice issues counted over the last 7 days.</p></div>
          <div class="overflow-x-auto"><table class="num w-full"><thead><tr><th class="th">Supplier</th><th class="th">On-time delivery</th><th class="th">Quality accepted</th><th class="th text-right">Invoice issues</th><th class="th text-right">Volume</th></tr></thead><tbody class="divide-y divide-slate-100">${suppliers}</tbody></table></div>
        </div>
        <div class="card p-5 xl:col-span-2">
          <h3 class="card-title">Before and with Hasil.</h3><p class="text-xs text-slate-500">About 500 tonnes handled a month</p>
          <div class="mt-5 space-y-6">${compare}</div>
          <div class="num mt-6 rounded-2xl bg-mist p-4 text-sm text-slate-600"><span class="font-display text-xl font-semibold text-forest">${rm(saved * 4 * 12)}</span> a year in avoided write-offs at this rate, against a Professional plan at RM999 a month.</div>
        </div>
      </div>
      <p class="mt-4 text-xs text-slate-400">Sample data modelled on the Hasil. business case: 500 tonnes a month, 5% baseline loss, 10% relative reduction, RM4/kg. These are not pilot results.</p>`;
  }
  function chartsInsights() {
    const opts = baseOptions(' kg');
    opts.indexAxis = 'y';
    opts.layout.padding.top = 6;
    opts.scales = {
      x: { grid: { color: C.grid }, border: { display: false }, ticks: { callback: (v) => nf(v) + ' kg', maxTicksLimit: 6 } },
      y: { grid: { display: false }, border: { color: '#E2E8F0' } },
    };
    opts.plugins.tooltip.callbacks.label = (c) => ` ${c.dataset.label}: ${kg(c.parsed.x)}`;
    const bar = (label, data, color) => ({ label, data, backgroundColor: color, borderRadius: 5, barPercentage: 0.85, categoryPercentage: 0.7 });
    mk('ch-crops', { type: 'bar', options: opts, data: { labels: LOSS_BY_CROP.map((c) => c[0]), datasets: [bar('Before Hasil.', LOSS_BY_CROP.map((c) => c[2]), '#CBD5E1'), bar('With Hasil.', LOSS_BY_CROP.map((c) => c[1]), C.forest)] } });
    lossChart('ch-loss');
  }

  /* ------------------------------------------------------------------- router */
  function pl(n, word) { return n + ' ' + word + (n === 1 ? '' : /ch$/.test(word) ? 'es' : 's'); }

  const VIEWS = {
    overview: { title: 'Overview', sub: 'Today at a glance', html: viewOverview, charts: chartsOverview },
    forecast: { title: 'Demand Forecast', sub: 'What will sell over the next 14 days', html: viewForecast, charts: chartsForecast },
    purchasing: { title: 'Smart Purchasing', sub: 'How much to buy, and from whom', html: viewPurchasing },
    inventory: { title: 'Inventory', sub: 'Stock on hand by freshness', html: viewInventory },
    distribution: { title: 'Distribution', sub: 'Surplus matched to buyers', html: viewDistribution },
    invoices: { title: 'Invoice Check', sub: 'Supplier invoices against receiving records', html: viewInvoices },
    insights: { title: 'Insights', sub: 'Losses, suppliers and savings', html: viewInsights, charts: chartsInsights },
  };
  let current = null;
  const main = $('#main');

  function render(keepScroll) {
    const top = main.scrollTop;
    charts.forEach((c) => c.destroy());
    charts = [];
    $$('[data-view]').forEach((el) => {
      const on = el.dataset.view === current;
      el.hidden = !on;
      el.innerHTML = on ? VIEWS[current].html() : '';
    });
    if (VIEWS[current].charts) VIEWS[current].charts();
    $$('[data-nav]').forEach((a) => {
      const on = a.dataset.nav === current;
      a.classList.toggle('active', on);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    $('#view-title').textContent = VIEWS[current].title;
    $('#view-sub').textContent = VIEWS[current].sub;
    document.title = 'Hasil. | ' + VIEWS[current].title + ' (demo)';
    const s = unallocated().length, v = openInvoices().length;
    $('#nav-surplus').textContent = s || '';
    $('#nav-surplus').classList.toggle('hidden', !s);
    $('#nav-invoices').textContent = v || '';
    $('#nav-invoices').classList.toggle('hidden', !v);
    main.scrollTop = keepScroll ? top : 0;
  }
  function route() {
    const view = location.hash.slice(1);
    if (!VIEWS[view]) { history.replaceState(null, '', '#overview'); return route(); }
    if (view === current) return;
    current = view;
    closeMenu();
    render(false);
  }
  function go(view) {
    if (location.hash !== '#' + view) location.hash = view;
    route();
  }

  /* -------------------------------------------------------------------- toast */
  function toast(text, tone) {
    const el = document.createElement('div');
    el.className = 'flex items-start gap-3 rounded-2xl bg-pine px-4 py-3.5 text-sm text-white shadow-lift transition duration-300 ' + (reduceMotion ? '' : 'translate-y-2 opacity-0');
    el.innerHTML = `<span class="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full ${tone === 'warn' ? 'bg-amber-400 text-pine' : 'bg-leaf text-pine'}">${icon(tone === 'warn' ? 'alert' : 'check', 'h-3 w-3')}</span><span></span>`;
    el.lastChild.textContent = text;
    $('#toasts').appendChild(el);
    requestAnimationFrame(() => el.classList.remove('translate-y-2', 'opacity-0'));
    setTimeout(() => { el.classList.add('opacity-0'); setTimeout(() => el.remove(), 300); }, 4200);
  }

  /* ------------------------------------------------------- menu, modal, drawer */
  let lastFocus = null;
  const sidebar = $('#sidebar'), backdrop = $('#backdrop'), modal = $('#modal'), drawerWrap = $('#drawer-wrap'), drawer = $('#drawer');
  function openMenu() { sidebar.classList.remove('-translate-x-full'); backdrop.classList.remove('hidden'); }
  function closeMenu() { sidebar.classList.add('-translate-x-full'); backdrop.classList.add('hidden'); }

  function openModal(html) {
    lastFocus = document.activeElement;
    $('#modal-card').innerHTML = html;
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    const first = $('.btn-primary', modal) || $('button', modal);
    if (first) first.focus();
  }
  function closeModal() {
    if (modal.classList.contains('hidden')) return;
    modal.classList.add('hidden');
    modal.classList.remove('flex');
    if (lastFocus && document.contains(lastFocus)) lastFocus.focus();
  }
  let drawerId = null;
  function openDrawer(id) {
    if (!drawerId) lastFocus = document.activeElement;
    drawerId = id;
    drawer.innerHTML = invoiceDrawer(invoice(id));
    drawerWrap.classList.remove('hidden');
    requestAnimationFrame(() => drawer.classList.remove('translate-x-full'));
    const close = $('[data-action="drawer-close"]', drawer);
    if (close) close.focus();
  }
  function closeDrawer() {
    if (!drawerId) return;
    drawerId = null;
    drawer.classList.add('translate-x-full');
    setTimeout(() => { if (!drawerId) drawerWrap.classList.add('hidden'); }, reduceMotion ? 0 : 300);
    if (lastFocus && document.contains(lastFocus)) lastFocus.focus();
  }

  /* --------------------------------------------------------------------- tour */
  const TOUR = [
    { view: 'overview', sel: '#kpis', title: 'Start with what needs a decision', text: 'Forecast accuracy, surplus waiting for a buyer, food loss and invoice discrepancies sit on one screen. Every number links to the page that explains it.' },
    { view: 'forecast', sel: '#forecast-card', title: 'Predict demand', text: 'Hasil. forecasts daily demand for each produce line 14 days ahead and shows a likely range. Use the buttons above the chart to switch produce.' },
    { view: 'purchasing', sel: '#po-table', title: 'Buy the right quantity', text: 'Recommended buy = forecast demand + committed orders − usable stock − inbound supply. Change a quantity and Hasil. warns about surplus or shortfall.' },
    { view: 'distribution', sel: '[data-surplus]', title: 'Move surplus before it spoils', text: 'Unallocated stock is matched to buyers who can take it in time. "Create transfer order" places the whole batch in one click.' },
    { view: 'invoices', sel: '#inv-table', title: 'Check every supplier invoice', text: 'Invoices are compared with the weight received and the agreed price. Open INV-2318 to see chili billed for 120 kg more than was delivered.' },
  ];
  const tourEl = $('#tour'), ring = $('#tour-ring'), pop = $('#tour-pop');
  let tourAt = -1;
  function placeTour() {
    if (tourAt < 0) return;
    const step = TOUR[tourAt];
    const target = $(step.sel) || $('[data-view="' + step.view + '"]');
    const r = target.getBoundingClientRect();
    const vw = window.innerWidth, vh = window.innerHeight, pad = 6;
    const top = Math.max(r.top - pad, 8), left = Math.max(r.left - pad, 8);
    const bottom = Math.min(r.bottom + pad, vh - 8), right = Math.min(r.right + pad, vw - 8);
    Object.assign(ring.style, { top: top + 'px', left: left + 'px', width: Math.max(right - left, 0) + 'px', height: Math.max(bottom - top, 0) + 'px' });
    const pw = pop.offsetWidth, ph = pop.offsetHeight;
    let ptop = bottom + 14;
    if (ptop + ph > vh - 12) ptop = top - ph - 14;
    if (ptop < 12) ptop = vh - ph - 16;
    const pleft = Math.min(Math.max(left, 12), vw - pw - 12);
    Object.assign(pop.style, { top: ptop + 'px', left: pleft + 'px' });
  }
  function showTour(i) {
    tourAt = i;
    const step = TOUR[i];
    closeModal(); closeDrawer(); closeMenu();
    go(step.view);
    $('#tour-step').textContent = `Step ${i + 1} of ${TOUR.length}`;
    $('#tour-title').textContent = step.title;
    $('#tour-text').textContent = step.text;
    $('#tour-dots').innerHTML = TOUR.map((_, n) => `<span class="h-1.5 rounded-full ${n === i ? 'w-5 bg-forest' : 'w-1.5 bg-slate-200'}"></span>`).join('');
    $('#tour-back').classList.toggle('invisible', i === 0);
    $('#tour-next').textContent = i === TOUR.length - 1 ? 'Finish' : 'Next';
    tourEl.classList.remove('hidden');
    const target = $(step.sel) || $('[data-view="' + step.view + '"]');
    const r = target.getBoundingClientRect(), m = main.getBoundingClientRect();
    main.scrollTop += r.top - m.top - Math.max((m.height - Math.min(r.height, m.height) - pop.offsetHeight) / 2, 16);
    placeTour();
    $('#tour-next').focus();
  }
  function endTour(done) {
    if (tourAt < 0) return;
    tourAt = -1;
    tourEl.classList.add('hidden');
    if (done) toast('Tour complete. Everything here is clickable, so explore freely.');
  }
  window.addEventListener('resize', placeTour);
  main.addEventListener('scroll', placeTour, { passive: true });

  /* ------------------------------------------------------------------ actions */
  const refocus = (sel) => { const el = $(sel); if (el) el.focus(); };
  const actions = {
    'menu-open': openMenu,
    'menu-close': closeMenu,
    'modal-close': closeModal,
    'drawer-close': closeDrawer,
    'tour-start': () => showTour(0),
    'tour-next': () => (tourAt === TOUR.length - 1 ? endTour(true) : showTour(tourAt + 1)),
    'tour-back': () => showTour(Math.max(tourAt - 1, 0)),
    'tour-end': () => endTour(false),
    'reset': () => { state = freshState(); closeModal(); closeDrawer(); render(false); toast('Demo reset to its starting data.'); },
    'show-alerts': (_el, e) => { e.preventDefault(); go('overview'); const a = $('#alerts'); if (a) a.scrollIntoView({ block: 'start', behavior: reduceMotion ? 'auto' : 'smooth' }); },
    'pick-product': (el) => { state.forecastProduct = el.dataset.id; render(true); refocus(`[data-action="pick-product"][data-id="${el.dataset.id}"]`); },
    'inv-filter': (el) => { state.invFilter = el.dataset.id; render(true); refocus(`[data-action="inv-filter"][data-id="${el.dataset.id}"]`); },
    'po-reset': () => { PRODUCTS.forEach((p) => { state.orderQty[p.id] = rec(p); }); render(true); toast('Quantities reset to the recommendation.'); },
    'po-open': () => openModal(poModal()),
    'po-confirm': () => {
      const t = poTotals();
      const n = new Set(PRODUCTS.filter((p) => state.orderQty[p.id] > 0).map((p) => p.supplier)).size;
      state.poApproved = true;
      closeModal();
      render(true);
      toast(`${pl(n, 'purchase order')} approved: ${kg(t.qty)} for ${rm(t.cost)}. Demo only, nothing was sent.`);
    },
    'allocate': (el) => {
      const s = SURPLUS.find((x) => x.id === el.dataset.id);
      state.allocated[s.id] = true;
      render(true);
      toast(`Transfer order created: ${kg(s.qty)} of ${product(s.pid).name.toLowerCase()} to ${pl(s.buyers.length, 'buyer')}, ${rm(surplusValue(s))} recovered.`);
    },
    'unallocate': (el) => { delete state.allocated[el.dataset.id]; render(true); },
    'invoice-open': (el) => openDrawer(el.dataset.id),
    'invoice-set': (el) => {
      const v = invoice(el.dataset.id), status = el.dataset.status;
      if (status) state.invoiceStatus[v.id] = status; else delete state.invoiceStatus[v.id];
      render(true);
      openDrawer(v.id);
      if (status === 'disputed') toast(`Dispute raised with ${v.supplier} for ${rm(invVariance(v))}. Payment is on hold.`);
      else if (status === 'approved') toast(`${v.id} approved for payment.`, invVariance(v) > 0 ? 'warn' : undefined);
    },
  };

  document.addEventListener('click', (e) => {
    if (e.target === modal) return closeModal();
    const el = e.target.closest('[data-action]');
    if (el && actions[el.dataset.action]) actions[el.dataset.action](el, e);
  });
  document.addEventListener('input', (e) => {
    const id = e.target.dataset && e.target.dataset.qty;
    if (!id) return;
    state.orderQty[id] = Math.min(99999, Math.max(0, Math.round(Number(e.target.value) || 0)));
    updatePurchasing();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (tourAt >= 0) endTour(false);
    else if (!modal.classList.contains('hidden')) closeModal();
    else if (drawerId) closeDrawer();
    else closeMenu();
  });
  $('#search').addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    const q = e.target.value.trim().toLowerCase();
    if (!q) return;
    const view = Object.keys(VIEWS).find((k) => VIEWS[k].title.toLowerCase().includes(q) || k.includes(q));
    const p = PRODUCTS.find((x) => x.name.toLowerCase().includes(q));
    if (view) go(view);
    else if (p) { state.forecastProduct = p.id; if (current === 'forecast') render(false); else go('forecast'); }
    else return toast(`Nothing matches "${e.target.value.trim()}". Try a view name or a produce name.`, 'warn');
    e.target.value = '';
    e.target.blur();
  });
  window.addEventListener('hashchange', route);

  /* --------------------------------------------------------------------- init */
  if (window.Chart) {
    window.Chart.defaults.font.family = 'Inter, ui-sans-serif, system-ui, sans-serif';
    window.Chart.defaults.font.size = 11;
    window.Chart.defaults.color = '#64748B';
  }
  $('#today-label').textContent = 'Today, ' + dlabel(0);
  route();
})();
