const $ = s => document.querySelector(s);
const ld = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch(e) { return d; } };
const sv = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch(e) {} };
const f2 = n => n.toLocaleString('en-CA', { style: 'currency', currency: 'CAD' });
const fn = n => isFinite(n) ? n.toLocaleString('en-CA', { maximumSignificantDigits: 6 }) : '—';
const row = (l, v, k) => `<div><span class="${k ? 'key key' + k : ''}">${l}</span><b>${v}</b></div>`;
// The main answer of a calculator
const big = (l, v) => `<div class="big"><span>${l}</span><b>${v}</b></div>`;
// Proportion bar: each part is [amount, colour key], matching the rows with the same key
const bar = parts => `<div class="bar" aria-hidden="true">${parts.map(([n, k]) => `<i class="k${k}" style="flex:${Math.max(0, n)} 0 0"></i>`).join('')}</div>`;
const field = (label, control) => `<label class="field"><span>${label}</span>${control}</label>`;
const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const ICON = {
    calc: svg('<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8.5 7h7M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 16.5h.01M12 16.5h.01M15.5 16.5h.01"/>'),
    shop: svg('<path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9.5 8h5M9.5 12h5"/>'),
    ca: svg('<path d="M4 6h13v12H4zM17 9h3v7a2 2 0 0 1-2 2M7.5 10h6M7.5 14h6"/>'),
    out: svg('<path d="M8 16 17 7M9.5 7H17v7.5"/>')
};
const opts = (a, s) => a.map((x, i) => `<option value="${i}" ${i == s ? 'selected' : ''}>${x}</option>`).join('');

let sys = ld('sys', 'metric'), tab = ld('tab', 'calc');
const TABS = [['calc', 'Calculators'], ['shop', 'Ontario Tax Hub'], ['ca', 'Canada']];

function go(t) {
    tab = t;
    sv('tab', t);
    draw();
    window.scrollTo(0, 0);
}

function draw() {
    try {
        const navEl = $('#nav');
        const appEl = $('#app');
        if (!navEl || !appEl) return;

        navEl.innerHTML = TABS.map(t => `<button class="${t[0] == tab ? 'on' : ''}" ${t[0] == tab ? 'aria-current="page"' : ''} onclick="go('${t[0]}')">${ICON[t[0]]}${t[1]}</button>`).join('');
        const renderer = { calc: pCalc, shop: pShop, ca: pCa }[tab];
        // Redrawing replaces the page, so put keyboard focus back where it was
        const items = () => [...appEl.querySelectorAll('button, select, input, a')];
        const at = items().indexOf(document.activeElement);
        appEl.innerHTML = renderer ? renderer() : '<p>Loading...</p>';
        if (at >= 0) items()[at]?.focus({ preventScroll: true });
        if (tab == 'calc') { cr(); tx(); tp(); mg(); calcItax(); calcTfsa(); }
    } catch (err) {
        document.body.innerHTML = `<div class="err"><h2>The page could not start</h2><p>Resetting your saved settings usually fixes this.</p><pre>${err.stack}</pre><button onclick="localStorage.clear();location.reload();">Reset and reload</button></div>`;
    }
}

/* ---------- CALCULATORS ---------- */
const U = {
    Length: { m: [['mm', .001], ['cm', .01], ['m', 1], ['km', 1e3]], i: [['in', .0254], ['ft', .3048], ['yd', .9144], ['mi', 1609.344]] },
    Mass: { m: [['g', .001], ['kg', 1], ['tonne', 1e3]], i: [['oz', .028349523], ['lb', .45359237], ['stone', 6.35029318]] },
    Volume: { m: [['mL', .001], ['L', 1]], i: [['fl oz (imp)', .0284130625], ['pint (imp)', .56826125], ['gal (imp)', 4.54609], ['gal (US)', 3.785411784]] },
    Temperature: { m: [['°C', [x => x, x => x]]], i: [['°F', [f => (f - 32) * 5 / 9, c => c * 9 / 5 + 32]]] },
    Speed: { m: [['km/h', 1], ['m/s', 3.6]], i: [['mph', 1.609344]] },
    'Fuel economy': { m: [['L/100 km', [x => x, x => x]]], i: [['mpg (imp)', [v => 282.481 / v, v => 282.481 / v]], ['mpg (US)', [v => 235.215 / v, v => 235.215 / v]]] },
    Area: { m: [['m²', 1], ['ha', 1e4], ['km²', 1e6]], i: [['ft²', .09290304], ['acre', 4046.8564224], ['mi²', 2589988.11]] }
};
let cv = { c: 'Length', v: 1, u: 0 };
const kf = (u, i) => typeof u[1] == 'number' ? null : u[1][i];
const tb = (u, v) => kf(u, 0) ? kf(u, 0)(v) : v * u[1];
const fb = (u, b) => kf(u, 1) ? kf(u, 1)(b) : b / u[1];
const PR = [
    ['Alberta', 5, 0, ''], ['British Columbia', 5, 7, 'PST'], ['Manitoba', 5, 7, 'RST'],
    ['New Brunswick', 5, 10, 'HST'], ['Newfoundland and Labrador', 5, 10, 'HST'],
    ['Northwest Territories', 5, 0, ''], ['Nova Scotia', 5, 9, 'HST'], ['Nunavut', 5, 0, ''],
    ['Ontario', 5, 8, 'HST'], ['Prince Edward Island', 5, 10, 'HST'], ['Québec', 5, 9.975, 'QST'],
    ['Saskatchewan', 5, 6, 'PST'], ['Yukon', 5, 0, '']
];
const PROV_BRACKETS = {
    'Alberta': [[60000, 0.10], [148269, 0.12], [177922, 0.13], [237230, 0.14], [Infinity, 0.15]],
    'British Columbia': [[47937, 0.0506], [95875, 0.077], [110076, 0.105], [133664, 0.1229], [181232, 0.147], [252752, 0.168], [Infinity, 0.205]],
    'Manitoba': [[47000, 0.108], [100000, 0.1275], [Infinity, 0.174]],
    'New Brunswick': [[49958, 0.094], [99916, 0.14], [185064, 0.16], [Infinity, 0.195]],
    'Newfoundland and Labrador': [[43198, 0.087], [86395, 0.145], [154244, 0.158], [215943, 0.178], [275870, 0.198], [551739, 0.208], [1103478, 0.213], [Infinity, 0.218]],
    'Northwest Territories': [[50597, 0.059], [101198, 0.086], [164525, 0.122], [Infinity, 0.1405]],
    'Nova Scotia': [[29590, 0.0879], [59180, 0.1495], [93000, 0.1667], [150000, 0.175], [Infinity, 0.21]],
    'Nunavut': [[53268, 0.04], [106537, 0.07], [173205, 0.09], [Infinity, 0.115]],
    'Ontario': [[51446, 0.0505], [102894, 0.0915], [150000, 0.1116], [220000, 0.1216], [Infinity, 0.1316]],
    'Prince Edward Island': [[32656, 0.098], [64313, 0.138], [105000, 0.167], [140000, 0.175], [Infinity, 0.18]],
    'Québec': [[51780, 0.14], [103545, 0.19], [126000, 0.24], [Infinity, 0.2575]],
    'Saskatchewan': [[52057, 0.105], [148734, 0.125], [Infinity, 0.145]],
    'Yukon': [[55867, 0.064], [111733, 0.09], [173205, 0.109], [500000, 0.128], [Infinity, 0.15]]
};
let st = { a: '', p: 8, inc: false }, tt = { b: '', p: 15, n: 1 }, mo = { a: '', r: '5', y: 25 };
let itax = { inc: 65000, prov: 8 };
let tfsa = { init: 10000, contrib: 500, rate: 6, years: 10 };

function setSys(s) {
    sys = s;
    sv('sys', s);
    cv.u = 0;
    draw();
}

function pCalc() {
    const ks = Object.keys(U), g = U[cv.c][sys[0]];
    const num = (value, on, extra = '') => `<input type="number" inputmode="decimal" value="${value}" oninput="${on}" ${extra}>`;
    const btn = (on, click, text) => `<button class="${on ? 'on' : ''}" aria-pressed="${!!on}" onclick="${click}">${text}</button>`;
    return `<h1>Canadian calculators &amp; tools</h1>
    <div class="calcs">

    <section class="card"><h2>Unit converter</h2>
        <div class="seg">${btn(sys == 'metric', "setSys('metric')", 'From metric')}${btn(sys == 'imperial', "setSys('imperial')", 'From imperial')}</div>
        ${field('Measure', `<select onchange="cv.c=ks_[this.value];cv.u=0;draw()">${opts(ks, ks.indexOf(cv.c))}</select>`)}
        <div class="row">
            ${field('Value', num(cv.v, 'cv.v=this.value;cr()'))}
            ${field('Unit', `<select onchange="cv.u=+this.value;cr()">${opts(g.map(u => u[0]), cv.u)}</select>`)}
        </div>
        <div id="cr" class="res"></div>
    </section>

    <section class="card"><h2>Sales tax (GST / HST / PST)</h2>
        <div class="seg">${btn(!st.inc, 'st.inc=false;draw()', 'Add tax')}${btn(st.inc, 'st.inc=true;draw()', 'Price includes tax')}</div>
        ${field('Amount ($)', num(st.a, 'st.a=this.value;tx()', 'placeholder="0.00"'))}
        ${field('Province or territory', `<select onchange="st.p=+this.value;tx()">${opts(PR.map(p => p[0]), st.p)}</select>`)}
        <div id="tr" class="res"></div>
    </section>

    <section class="card"><h2>Tip &amp; split</h2>
        <div class="seg">${[10, 15, 18, 20].map(v => btn(tt.p == v, `tt.p=${v};draw()`, v + '%')).join('')}</div>
        <div class="row">
            ${field('Bill before tax ($)', num(tt.b, 'tt.b=this.value;tp()', 'placeholder="0.00"'))}
            ${field('People', num(tt.n, 'tt.n=this.value;tp()', 'min="1"'))}
        </div>
        <div id="tpr" class="res"></div>
    </section>

    <section class="card"><h2>Mortgage payment</h2>
        ${field('Mortgage amount ($)', num(mo.a, 'mo.a=this.value;mg()', 'placeholder="400000"'))}
        <div class="row">
            ${field('Interest rate (%)', num(mo.r, 'mo.r=this.value;mg()'))}
            ${field('Amortization', `<select onchange="mo.y=+this.value;mg()">${[15, 20, 25, 30].map(y => `<option value="${y}" ${y == mo.y ? 'selected' : ''}>${y} years</option>`).join('')}</select>`)}
        </div>
        <div id="mgr" class="res"></div>
        <small>Monthly payments. Fixed rates compound semi-annually, as Canadian lenders do.</small>
    </section>

    <section class="card"><h2>Income tax estimator</h2>
        ${field('Annual income ($)', num(itax.inc, 'itax.inc=parseFloat(this.value)||0;calcItax()'))}
        ${field('Province or territory', `<select onchange="itax.prov=+this.value;calcItax()">${opts(PR.map(p => p[0]), itax.prov)}</select>`)}
        <div id="itxres" class="res"></div>
        <small>Approximate. Based on federal and provincial tax brackets only, before credits and deductions.</small>
    </section>

    <section class="card"><h2>TFSA / savings growth</h2>
        <div class="row">
            ${field('Starting amount ($)', num(tfsa.init, 'tfsa.init=this.value;calcTfsa()'))}
            ${field('Added monthly ($)', num(tfsa.contrib, 'tfsa.contrib=this.value;calcTfsa()'))}
            ${field('Annual return (%)', num(tfsa.rate, 'tfsa.rate=this.value;calcTfsa()'))}
            ${field('Years', num(tfsa.years, 'tfsa.years=this.value;calcTfsa()'))}
        </div>
        <div id="tfsares" class="res"></div>
        <small>Compound growth in a Tax-Free Savings Account (TFSA).</small>
    </section>

    </div>`;
}
const ks_ = Object.keys(U);
function cr() {
    const g = U[cv.c], a = g[sys[0]][cv.u] || g[sys[0]][0], o = g[sys == 'metric' ? 'i' : 'm'], v = parseFloat(cv.v);
    const crEl = $('#cr');
    if (crEl) crEl.innerHTML = isNaN(v) ? '<p class="empty">Enter a number to convert.</p>' : o.map(u => row(u[0], fn(fb(u, tb(a, v))))).join('');
}
function tx() {
    const [n, g, p, l] = PR[st.p], a = parseFloat(st.a) || 0, r = (g + p) / 100, b = st.inc ? a / (1 + r) : a, G = b * g / 100, Q = b * p / 100;
    const trEl = $('#tr');
    if (trEl) trEl.innerHTML = big(st.inc ? 'Before tax' : 'Total', f2(st.inc ? b : b + G + Q)) + (st.inc ? '' : row('Before tax', f2(b))) + (l == 'HST' ? row(`HST ${g + p}%`, f2(G + Q)) : row(`GST ${g}%`, f2(G)) + (p ? row(`${l} ${p}%`, f2(Q)) : '')) + (st.inc ? row('Total', f2(b + G + Q)) : '');
}
function tp() {
    const b = parseFloat(tt.b) || 0, t = b * tt.p / 100, n = Math.max(1, parseInt(tt.n) || 1);
    const tprEl = $('#tpr');
    if (tprEl) tprEl.innerHTML = big(n > 1 ? 'Each person pays' : 'Total with tip', f2((b + t) / n)) + row('Tip', f2(t)) + (n > 1 ? row('Total with tip', f2(b + t)) : '');
}
function mg() {
    const a = parseFloat(mo.a) || 0, r = parseFloat(mo.r) || 0, n = mo.y * 12, i = Math.pow(1 + r / 200, 1 / 6) - 1, pm = i ? a * i / (1 - Math.pow(1 + i, -n)) : a / n;
    const mgrEl = $('#mgr');
    if (mgrEl) mgrEl.innerHTML = a ? big('Monthly payment', f2(pm)) + bar([[a, 1], [pm * n - a, 2]]) + row('Amount borrowed', f2(a), 1) + row('Total interest', f2(pm * n - a), 2) + row('Total paid', f2(pm * n)) : '<p class="empty">Enter a mortgage amount to see the payment.</p>';
}
function calcBrackets(income, brackets) {
    let tax = 0, prev = 0;
    for (const [top, rate] of brackets) {
        if (income <= prev) break;
        const taxable = Math.min(income, top) - prev;
        tax += taxable * rate;
        prev = top;
    }
    return tax;
}
function calcItax() {
    const inc = Math.max(0, parseFloat(itax.inc) || 0);
    const fedBrackets = [[55867, 0.15], [111733, 0.205], [173205, 0.26], [246752, 0.29], [Infinity, 0.33]];
    const f = calcBrackets(inc, fedBrackets);
    const provName = (PR[itax.prov] && PR[itax.prov][0]) || 'Ontario';
    const p = calcBrackets(inc, PROV_BRACKETS[provName] || [[Infinity, 0.10]]);
    const total = f + p;
    const net = inc - total;
    const effRate = inc > 0 ? ((total / inc) * 100).toFixed(1) + '%' : '0.0%';
    const itxEl = $('#itxres');
    if (itxEl) itxEl.innerHTML = big('Take-home income', f2(net)) + bar([[net, 1], [f, 2], [p, 3]]) + row('Take-home', f2(net), 1) + row('Federal tax', f2(f), 2) + row('Provincial or territorial tax', f2(p), 3) + row('Total tax', f2(total)) + row('Effective tax rate', effRate);
}
function calcTfsa() {
    const init = parseFloat(tfsa.init) || 0;
    const contrib = parseFloat(tfsa.contrib) || 0;
    const rate = (parseFloat(tfsa.rate) || 0) / 100;
    const years = parseInt(tfsa.years) || 1;
    let total = init;
    let totalContr = init;
    for (let y = 0; y < years; y++) {
        total = (total + contrib * 12) * (1 + rate);
        totalContr += contrib * 12;
    }
    const interest = total - totalContr;
    const tfsaEl = $('#tfsares');
    if (tfsaEl) tfsaEl.innerHTML = big('Value at the end', f2(total)) + bar([[totalContr, 1], [interest, 3]]) + row('You put in', f2(totalContr), 1) + row('Tax-free growth', f2(interest), 3);
}

/* ---------- ONTARIO SHOPPING TAX TRACKER ---------- */
function pShop() {
    return `<h1>Ontario Tax Hub</h1>
    <section class="card move">
        <h2>We're moving to The SiX</h2>
        <p>The Ontario tax tools have moved as we get ready for The SiX platform.</p>
        <div class="notice"><b>Expect delays here</b>Tax calculations and syncing are temporarily slow on this page. Use The SiX for real-time results.</div>
        <a class="cta" href="https://breaultalex44-cmd.github.io/TheSiX/" target="_blank" rel="noopener">Open The SiX</a>
        <small>Opens in a new tab.</small>
    </section>`;
}

/* ---------- CANADA HUB ---------- */
const GN = (q, d) => `https://news.google.com/search?q=${encodeURIComponent(q + (d ? ' when:' + d : ''))}&hl=en-CA&gl=CA&ceid=CA:en`;
const WK = q => `https://en.wikipedia.org/wiki/Special:Search?search=${encodeURIComponent(q)}`;
const YF = s => `https://finance.yahoo.com/quote/${encodeURIComponent(s)}`;
const A = (t, s, h) => `<a class="lk" href="${h}" target="_blank" rel="noopener"><span><b>${t}</b><small>${s}</small></span>${ICON.out}</a>`;
const live = (t, q, d = '1d') => A(t, 'Live headlines, ' + (d == '1d' ? 'last 24 h' : d == '2d' ? 'last 48 h' : d == '72h' ? 'last 72 h' : d), GN(q, d));

const CATS = ['Major News', 'Diplomacy', 'Economics', 'Local', 'Elections', 'International', 'Active Wars'];
const INT = {
    'United States': 'United States',
    'United Kingdom': 'United Kingdom',
    'Australia': 'Australia',
    'Germany': 'Germany',
    'France': 'France',
    'Italy': 'Italy',
    'Poland': 'Poland',
    'Ukraine': 'Ukraine',
    'China': 'China',
    'New Zealand': 'New Zealand',
    'India': 'India',
    'ASEAN': 'ASEAN Southeast Asia',
    'Brazil': 'Brazil',
    'Mexico': 'Mexico',
    'United Nations': 'United Nations UN',
    'European Union': 'European Union',
    'NATO': 'NATO',
    'G7': 'G7',
    'G20': 'G20',
    'USMCA': 'CUSMA USMCA',
    'African Union': 'African Union AU',
    'Antarctica': 'Antarctica treaty polar',
    'Nordic Council': 'Nordic Council Scandinavia'
};
const P = {
    'Ontario': ['Toronto', 'Mississauga', 'Brampton'],
    'Québec': ['Montréal', 'Québec City', 'Laval'],
    'British Columbia': ['Vancouver', 'Surrey', 'Burnaby'],
    'Alberta': ['Calgary', 'Edmonton', 'Red Deer'],
    'Manitoba': ['Winnipeg', 'Brandon', 'Steinbach'],
    'Saskatchewan': ['Saskatoon', 'Regina', 'Prince Albert'],
    'Nova Scotia': ['Halifax', 'Sydney', 'Truro'],
    'New Brunswick': ['Moncton', 'Saint John', 'Fredericton'],
    'Newfoundland & Labrador': ["St. John's", 'Mount Pearl', 'Corner Brook'],
    'Prince Edward Island': ['Charlottetown', 'Summerside', 'Stratford'],
    'Yukon': ['Whitehorse', 'Dawson City', 'Watson Lake'],
    'Northwest Territories': ['Yellowknife', 'Hay River', 'Inuvik'],
    'Nunavut': ['Iqaluit', 'Rankin Inlet', 'Arviat']
};

// Verified upcoming elections from December 15, 2026 onward (out-of-date past elections removed)
const EL = [
    ['C', 'Parry Sound–Muskoka federal by-election (ON, earliest possible)', '2027-01-18'],
    ['C', 'Prince Edward Island general election (on or before)', '2027-10-04'],
    ['C', 'Manitoba general election', '2027-10-05'],
    ['C', 'Northwest Territories general election', '2027-10-05'],
    ['C', 'Alberta general election (on or before)', '2027-10-18'],
    ['C', 'Northwest Territories municipal elections', '2027-10-18'],
    ['W', 'Dominica general election', '2026-12-16'],
    ['W', 'South Sudan general election', '2026-12-22'],
    ['W', 'Serbia presidential election', '2026-12-27'],
    ['W', 'Nigeria general election (Presidential & National Assembly)', '2027-01-16'],
    ['W', 'Kyrgyzstan presidential election', '2027-01-27'],
    ['W', 'Germany presidential election (Federal Convention)', '2027-01-30'],
    ['W', 'Fiji general election (on or before)', '2027-02-06'],
    ['W', 'Cameroon parliamentary & municipal elections', '2027-02-07'],
    ['W', 'Libya presidential & parliamentary elections', '2027-02-17'],
    ['W', 'El Salvador presidential & legislative elections', '2027-02-28'],
    ['W', 'Micronesia parliamentary election', '2027-03-02'],
    ['W', 'Estonia parliamentary election', '2027-03-07'],
    ['W', 'New South Wales state election (Australia)', '2027-03-13'],
    ['W', 'Netherlands provincial elections', '2027-03-17'],
    ['W', 'Gambia parliamentary election', '2027-04-10'],
    ['W', 'France presidential election (1st round)', '2027-04-18'],
    ['W', 'Finland parliamentary election', '2027-04-18'],
    ['W', 'Burundi presidential election', '2027-05-03'],
    ['W', 'United Kingdom local & Northern Ireland Assembly elections', '2027-05-06'],
    ['W', 'Spain regional & municipal elections', '2027-05-23'],
    ['W', 'Mexico legislative & state elections', '2027-06-06'],
    ['W', 'Guatemala general election', '2027-06-27'],
    ['W', 'Montenegro parliamentary election', '2027-06-30'],
    ['W', 'Haiti general election (rescheduled)', '2027-07-18'],
    ['W', 'Greece parliamentary election', '2027-07-25'],
    ['W', 'Kenya general election', '2027-08-10'],
    ['W', 'Angola general election', '2027-08-24'],
    ['W', 'Palestine presidential & legislative elections', '2027-09-11'],
    ['W', 'Slovakia parliamentary election', '2027-09-25'],
    ['W', 'Argentina general election', '2027-10-24'],
    ['W', 'Switzerland federal election', '2027-10-24'],
    ['W', 'United States off-year gubernatorial & state elections', '2027-11-02']
];
const BOC = ['2027-01-27', '2027-03-17', '2027-04-28', '2027-06-09', '2027-07-14', '2027-09-01', '2027-10-27', '2027-12-08'];
let ca = { c: 0, s: 0, y: 0, w: '1d' };

const cC = i => { ca.c = i; ca.s = 0; ca.y = 0; draw(); },
      cS = i => { ca.s = i; ca.y = 0; draw(); },
      cY = i => { ca.y = i; draw(); },
      cW = w => { ca.w = w; draw(); };

function nextBoC() {
    const n = new Date(), d = BOC.find(x => new Date(x + 'T23:59:59') >= n);
    if (!d) return 'See bankofcanada.ca';
    const t = new Date(d + 'T00:00:00');
    return t.toLocaleDateString('en-CA', { month: 'short', day: 'numeric', year: 'numeric' }) + ', in ' + Math.max(0, Math.ceil((t - n) / 864e5)) + ' days';
}

function pCa() {
    const c = CATS[ca.c], w = ca.w;
    let h = `<h1>Canada Hub</h1>
    <div class="hub">
    <aside class="card glance">
        <h2>Canada at a glance</h2>
        <div class="res">${[
            ['Population', '~40.5M – 41.8M (2026)'],
            ['GDP', '~ $2.24 Trillion CAD'],
            ['GDP per capita', '~ $58,400 CAD'],
            ['Capital', 'Ottawa'],
            ['Government', 'Parliamentary Monarchy (PM Mark Carney)'],
            ['Currency', 'Canadian Dollar (CAD)'],
            ['Languages', 'English, French']
        ].map(r => row(...r)).join('')}</div>
        <div class="chips">${['Canada Overview', 'Economy', 'Politics', 'Trade'].map(t => `<a href="${WK(t)}" target="_blank" rel="noopener">${t}</a>`).join('')}</div>
    </aside>
    <div>
    <div class="cats">
        ${CATS.map((catName, idx) => `<button class="${idx === ca.c ? 'on' : ''}" aria-pressed="${idx === ca.c}" onclick="cC(${idx})">${catName}</button>`).join('')}
    </div>`;

    let b = '';

    if (c === 'Major News') {
        b = `<div class="seg"><button class="${w == '1d' ? 'on' : ''}" onclick="cW('1d')">Last 24 h</button><button class="${w == '2d' ? 'on' : ''}" onclick="cW('2d')">Last 48 h</button></div>` +
            live(w == '1d' ? 'Top Canadian Stories' : 'Biggest Stories (Last 48 h)', 'Canada top news', w) +
            live('Politics & Parliament', 'Canada politics Ottawa', w) +
            live('Business & Markets', 'Canada economy TSX', w) +
            `<section class="card">
                <h2>Bank of Canada</h2>
                <div class="rate"><b>2.75%</b><span>Target overnight rate<br>+0.25% on Dec 9, 2026</span></div>
                <div class="res">
                    ${row('Next rate decision', nextBoC())}
                    ${row('Bank rate', '3.00%')}
                    ${row('Deposit rate', '2.70%')}
                </div>
                <small>Entered by hand. Check bankofcanada.ca for the latest.</small>
            </section>` +
            live('Daily Bank of Canada & Rate News', 'Bank of Canada interest rate target overnight rate decision', '1d') +
            A('TSX Composite — % Change', 'Live quote on Yahoo Finance', YF('^GSPTSE')) +
            A('USD / CAD Exchange Rate', 'Live quote on Yahoo Finance', YF('CAD=X')) +
            A('CPI & Inflation Tracker', 'Statistics Canada', 'https://www.statcan.gc.ca/en/subjects-start/prices_and_price_indexes/consumer_price_indexes') +
            A('Key Interest Rate Policy', 'Bank of Canada', 'https://www.bankofcanada.ca/core-functions/monetary-policy/key-interest-rate/') +
            live('How Markets Are Reacting', 'TSX reaction Canadian dollar', w);
    } else if (c === 'Diplomacy') {
        b = live('Canadian Foreign Diplomacy', 'Canada diplomacy foreign policy') +
            live('Global Affairs Canada Feed', 'Global Affairs Canada') +
            live('Sanctions & Foreign Relations', 'Canada sanctions foreign minister') +
            live('Consular & Travel Advisories', 'Canada travel advisory consular') +
            A('Foreign Policy Background', 'Wikipedia: Foreign relations of Canada', WK('Foreign relations of Canada'));
    } else if (c === 'Economics') {
        b = live('National Economy & GDP', 'Canada economy GDP') +
            live('Trade, Exports & Tariffs', 'Canada trade tariffs exports') +
            live('Inflation & Consumer Prices', 'Canada inflation prices CPI') +
            live('Jobs & Unemployment Report', 'Canada unemployment jobs report') +
            live('Housing & Rent Affordability', 'Canada housing affordability rent') +
            '<h2 class="sub">Key National Topics</h2>' +
            live('Healthcare System Status', 'Canada health care wait times', '2d') +
            live('Wildfires & Climate Action', 'Canada wildfires climate', '2d') +
            live('Immigration Policies', 'Canada immigration levels', '2d') +
            live('Defence Spending & Policy', 'Canada defence spending', '2d');
    } else if (c === 'Local') {
        const pv = Object.keys(P), p = pv[ca.s], cs = P[p];
        b = `<label class="field"><span>Select Province or Territory</span><select id="prov-select" onchange="cS(+this.value)">${opts(pv, ca.s)}</select></label>
            <div class="chips">${['Overview', ...cs, 'Ottawa'].map((x, i) => `<button class="${i == ca.y ? 'on' : ''}" onclick="cY(${i})">${x}</button>`).join('')}</div>` +
            (ca.y === 0 ? live(p + ' News Headlines', p + ' news') + live(p + ' Legislature & Politics', p + ' legislature government') + live(p + ' Regional Economy', p + ' economy jobs') :
            ca.y === 4 ? live('Ottawa News Bulletin', 'Ottawa news') + live('Parliament Hill Updates', 'Parliament Hill Ottawa') + A('Background', 'Wikipedia: Ottawa', WK('Ottawa')) :
            live(cs[ca.y - 1] + ' City News', cs[ca.y - 1] + ' ' + p + ' news') + live(cs[ca.y - 1] + ' City Hall', cs[ca.y - 1] + ' city council') + A('Background', 'Wikipedia: ' + cs[ca.y - 1], WK(cs[ca.y - 1] + ' ' + p)));
    } else if (c === 'Elections') {
        const k = ca.s ? 'W' : 'C';
        const now = new Date();
        const todayStr = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');
        const twoMonthsMs = 60 * 864e5;
        const unheldElections = EL.filter(e => e[0] === k && e[2] >= todayStr).sort((a, b) => a[2] < b[2] ? -1 : 1);
        
        b = `<div class="seg"><button class="${ca.s == 0 ? 'on' : ''}" onclick="cS(0)">Canada</button><button class="${ca.s == 1 ? 'on' : ''}" onclick="cS(1)">International</button></div>` +
            `<section class="card"><h2>Upcoming elections ${ca.s ? 'around the world' : 'in Canada'}</h2>` +
            (unheldElections.length ? unheldElections.map(e => {
                const d = new Date(e[2] + 'T00:00:00');
                const isNext2Mo = (d - now) <= twoMonthsMs;
                const days = Math.max(0, Math.ceil((d - now) / 864e5));
                const when = days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : `In ${days} days`;
                const part = o => d.toLocaleDateString('en-CA', o);
                return `<div class="ev ${isNext2Mo ? 'soon' : ''}"><time datetime="${e[2]}">${part({ month: 'short' }).replace('.', '')}<b>${d.getDate()}</b>${d.getFullYear()}</time><div><p>${e[1]}</p><small>${part({ weekday: 'long' })}, ${when.toLowerCase()}</small></div></div>`;
            }).join('') : `<p class="empty">No upcoming elections currently scheduled.</p>`) +
            `<small>Dates can change. Confirm with the official election body.</small></section>` +
            (ca.s ? '' : A('Elections Canada Official Portal', 'By-elections, voter registration & calendar', 'https://www.elections.ca'));
    } else if (c === 'Active Wars') {
        b = `<div class="seg"><button class="${ca.s == 0 ? 'on' : ''}" onclick="cS(0)">Strategic Updates</button><button class="${ca.s == 1 ? 'on' : ''}" onclick="cS(1)">Canadian Military</button></div>`;
        if (ca.s === 0) {
            b += live('Europe Strategic Updates', 'Europe war conflict strategic updates', '2d') +
                 live('Middle East Strategic Updates', 'Middle East conflict war updates', '2d') +
                 live('Africa Strategic Updates', 'Africa conflict civil war updates', '2d') +
                 live('Asia-Pacific Military Tensions', 'Asia Pacific military tension conflict', '2d') +
                 live('Americas & Global Conflicts', 'global conflict strategic updates', '2d');
        } else {
            b += `<div class="chips">${['Overview', 'Canadian Army', 'Royal Canadian Navy', 'RCAF'].map((x, i) => `<button class="${i == ca.y ? 'on' : ''}" onclick="cY(${i})">${x}</button>`).join('')}</div>`;
            if (ca.y === 0) {
                b += live('Canadian Armed Forces Overview', 'Canadian Armed Forces military news', '2d') +
                     live('Defence Policy & Strategy', 'Canada defence policy military strategic', '2d') +
                     live('Military Procurements', 'Canada military procurement equipment contract', '2d');
            } else if (ca.y === 1) {
                b += live('Canadian Army Operations', 'Canadian Army operations deployments', '2d') +
                     live('Army Equipment & Contracts', 'Canadian Army vehicle procurement equipment', '2d');
            } else if (ca.y === 2) {
                b += live('Royal Canadian Navy Fleet Deployments', 'Royal Canadian Navy operations fleet deployments', '2d') +
                     live('Navy Shipbuilding Procurements', 'Royal Canadian Navy ship procurement shipbuilding contract', '2d');
            } else if (ca.y === 3) {
                b += live('RCAF Aircraft Deployments', 'Royal Canadian Air Force operations aircraft deployments', '2d') +
                     live('Air Force Procurement & Jet Fleet', 'RCAF aircraft procurement fighter jet radar', '2d');
            }
        }
    } else {
        const ks = Object.keys(INT), k = ks[ca.s], q = INT[k];
        h += `<label class="field"><span>Select Country or Global Organization</span><select id="int-select" onchange="cS(+this.value)">${opts(ks, ca.s)}</select></label>`;
        b = live('Canada & ' + k + ' Affairs', 'Canada ' + q) +
            live('Latest ' + k + ' News', q) +
            (k === 'United States' || k === 'USMCA' ? live('Bilateral Tariffs & Trade', 'Canada US tariffs trade') : '') +
            A('Background Information', 'Wikipedia: Canada and ' + k, WK('Canada ' + q));
    }
    return h + b + '<small class="foot">Headlines open live in Google News. Financial metrics open on Yahoo Finance live quote pages.</small></div></div>';
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', draw);
} else {
    draw();
}
