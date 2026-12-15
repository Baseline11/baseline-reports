// ================= V2 · priorities P3 / P4 / P5 (City map of 3 Dec 2026), playbooks A-D =================
(function(){
const V = window.V2DATA;
const $v = id => document.getElementById(id);
const tr = (fr, en) => ((typeof LANG !== 'undefined' && LANG === 'en') ? en : fr);
const RTN = {autoroute:['Autoroute','Highway'], artere:['Artère','Arterial'], collectrice:['Collectrice','Collector'], locale:['Locale','Local']};
const SEC = {Orange:'#EB6834', Mauve:'#8E44AD', Vert:'#2E9E4F'};
const SECN = {Orange:['Orange (Ouest)','Orange (West)'], Mauve:['Mauve (Nord)','Purple (North)'], Vert:['Vert (Est)','Green (East)']};
const P4C = {P2:'#1F2A9C', '2':'#1BA6F0'};
const KEY = 'mhm-v2-settings';
let SET = JSON.parse(JSON.stringify(V.settings));
try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && s.work && s.drive) SET = s; } catch(e) {}
const SA = !document.getElementById('nav');
const ST = {step: 'chg', pb: 'A', sel: null, salter: true, drive: false, stage: -1, v1: true};
try { const s = JSON.parse(localStorage.getItem('mhm-v2-ui') || 'null'); if (s) Object.assign(ST, s, {sel: null}); } catch(e) {}
const saveUI = () => { try { localStorage.setItem('mhm-v2-ui', JSON.stringify({step: ST.step, pb: ST.pb, salter: ST.salter, drive: ST.drive, v1: ST.v1})); } catch(e) {} };
const f1 = x => (Math.round(x * 10) / 10).toLocaleString(tr('fr-CA','en-CA'), {minimumFractionDigits: 1, maximumFractionDigits: 1});
const f0 = x => Math.round(x).toLocaleString(tr('fr-CA','en-CA'));
const hm = s => { const m = Math.round(s / 60); return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`; };
const RT = V.rt, E = V.edges;

// ---------- truck maths (recomputed from the settings)
function shade(hex, k, n){ if (n <= 1) return hex; const c = parseInt(hex.slice(1), 16), r = c >> 16, g = (c >> 8) & 255, b = c & 255;
  const t = (k - 1) / (n - 1) * 0.55 - 0.2; const f = x => Math.max(0, Math.min(255, Math.round(t > 0 ? x + (255 - x) * t : x * (1 + t))));
  return '#' + [f(r), f(g), f(b)].map(x => x.toString(16).padStart(2, '0')).join(''); }
function truckStats(t, prios){
  let s = 0; const end = {}; const wkm = {P3:0, P4:0, P5:0}; const rkm = {}; let dkm = 0, stops = 0, lights = 0, onm = 0, onn = 0;
  const seq = t.w.map(x => ['w', ...x]).concat(t.dr.map(x => ['d', ...x]));
  // items keep their order inside w and dr; rebuild the true order by stage: drives of a stage come before / between its work.
  // Times only need sums per stage, so stage order is enough.
  const byStage = prios.map(() => ({w: [], d: []})); const back = [];
  t.w.forEach(x => byStage[x[2]].w.push(x)); t.dr.forEach(x => (x[2] < prios.length ? byStage[x[2]].d : back).push(x));
  byStage.forEach((B, si) => {
    B.d.forEach(([ei]) => { const e = E[ei]; s += e.m / (SET.drive[RT[e.rt]] / 3.6); dkm += e.m / 1000; });
    B.w.forEach(([ei, trv]) => { const e = E[ei], c = trv === 1 ? e.c.f : e.c.r; s += e.m / (SET.work[RT[e.rt]] / 3.6) + c[0] * SET.stop_s + c[1] * SET.light_s;
      wkm[prios[si]] += e.m / 1000; rkm[RT[e.rt]] = (rkm[RT[e.rt]] || 0) + e.m / 1000; stops += c[0]; lights += c[1];
      (e.on[trv === 1 ? 'f' : 'r'] || []).forEach(z => { onm += z[2]; onn += 1; }); });
    end[prios[si]] = s; });
  back.forEach(([ei]) => { const e = E[ei]; s += e.m / (SET.drive[RT[e.rt]] / 3.6); dkm += e.m / 1000; });
  return {sec: s, end, wkm, rkm, dkm, stops, lights, onm, onn};
}
function pbStats(key){ const P = V.pbs[key]; return P.trucks.map(t => Object.assign({t}, truckStats(t, P.prios))); }

// ---------- map
let map2 = null, LAY = null, BASE = null;
function ensureMap(){
  if (map2) { setTimeout(() => map2.invalidateSize(), 0); return; }
  map2 = L.map('v2map', {zoomControl: true, attributionControl: true, preferCanvas: true});
  map2.attributionControl.setPrefix(false);
  map2.attributionControl.addAttribution(tr('Rues © contributeurs OpenStreetMap · carte des opérations hivernales MHM 2026-2027 (Ville de Montréal)', 'Streets © OpenStreetMap contributors · MHM winter operations map 2026-2027 (Ville de Montréal)'));
  const b = L.latLngBounds([]); E.forEach(e => e.g.forEach(p => b.extend(p))); map2.fitBounds(b, {padding: [16, 16]});
  BASE = L.layerGroup().addTo(map2); LAY = L.layerGroup().addTo(map2);
  E.forEach(e => { if (e.p) L.polyline(e.g, {color: getComputedStyle(document.documentElement).getPropertyValue('--st1c') || '#C9CDD3', weight: 1.2, opacity: .9, interactive: false}).addTo(BASE); });
  L.circleMarker(V.yard, {radius: 8, color: '#1C1C1E', weight: 3, fillColor: '#fff', fillOpacity: 1}).bindTooltip(tr('Cour Dickson (2150, rue Dickson)', 'Dickson yard (2150 rue Dickson)'), {permanent: true, direction: 'right', className: 'v2lab'}).addTo(BASE);
}
const tip = e => `<b>${e.n || tr('(sans nom)', '(unnamed)')}</b><br>${e.p}${e.p === 'P4' ? (e.src === 'P2' ? tr(' · P2 déblaiement', ' · P2 clearing') : tr(' · priorité 2', ' · priority 2')) : ''} · ${tr(SECN[e.s][0], SECN[e.s][1])} · ${f0(e.m)} m · ${tr(RTN[RT[e.rt]][0], RTN[RT[e.rt]][1])}${e.d ? tr(' · sens unique', ' · one-way') : ''}<br>${e.pk.length ? tr('Dans les routes actuelles : ', 'In today\'s routes: ') + e.pk.join(', ') : tr('Dans aucune route de sel actuelle', 'In no current salt route')}`;
function drawPriorities(){
  LAY.clearLayers();
  if (ST.v1) Object.entries(V.v1).forEach(([k, parts]) => { if (!k.startsWith('SelP1')) return; parts.forEach(g => L.polyline(g, {color: '#1C1C1E', weight: 9, opacity: .16, interactive: false}).addTo(LAY)); });
  const order = {P5: 0, P4: 1, P3: 2};
  E.filter(e => e.p).sort((a, b) => order[a.p] - order[b.p]).forEach(e => {
    const st = e.p === 'P3' ? {color: SEC[e.s], weight: 5} : e.p === 'P4' ? {color: P4C[e.src] || P4C.P2, weight: 3.5} : {color: shade(SEC[e.s], 3, 3), weight: 1.6, opacity: .85};
    L.polyline(e.g, Object.assign({opacity: 1}, st)).bindTooltip(tip(e), {sticky: true}).addTo(LAY); });
}
function drawPlaybook(){
  LAY.clearLayers(); const P = V.pbs[ST.pb], stats = pbStats(ST.pb);
  P.trucks.forEach((t, ti) => {
    const col = shade(SEC[t.col], t.n, t.of), on = ST.sel === null || ST.sel === ti, op = on ? 1 : .18;
    if (ST.drive && on) t.dr.forEach(([ei]) => L.polyline(E[ei].g, {color: col, weight: 2, dashArray: '4 6', opacity: .8, interactive: false}).addTo(LAY));
    t.w.forEach(([ei, trv, si]) => { if (ST.stage >= 0 && si !== ST.stage) return; const e = E[ei];
      L.polyline(e.g, {color: col, weight: e.p === 'P5' ? 2.6 : 4.5, opacity: op}).bindTooltip(`<b>${tr('Camion', 'Truck')} ${t.col} ${t.n}/${t.of}</b> · ${P.prios[si]}<br>` + tip(e), {sticky: true})
        .on('click', () => { ST.sel = ST.sel === ti ? null : ti; render(); }).addTo(LAY); });
  });
  if (ST.salter) P.trucks.forEach((t, ti) => { if (!(ST.sel === null || ST.sel === ti)) return;
    t.w.forEach(([ei, trv, si]) => { if (ST.stage >= 0 && si !== ST.stage) return; (E[ei].on[trv === 1 ? 'f' : 'r'] || []).forEach(z => L.polyline(z[0], {color: z[1] ? '#E53935' : '#FFB300', weight: 6, opacity: .95, interactive: false}).addTo(LAY)); }); });
}

// ---------- panels
const STEPS = () => [
  ['chg', tr('Ce qui change', 'What changes'), tr('V1 → V2 en un coup d’œil', 'V1 → V2 at a glance')],
  ['prio', tr('Priorités P3 · P4 · P5', 'Priorities P3 · P4 · P5'), tr('Carte de la Ville du 3 déc.', 'City map of 3 Dec')],
  ['A', tr('Plan A · 3 camions', 'Playbook A · 3 trucks'), tr('P3 puis P4, 1 par couleur', 'P3 then P4, 1 per colour')],
  ['B', tr('Plan B · 6 camions', 'Playbook B · 6 trucks'), tr('P3 puis P4, chaque couleur en deux', 'P3 then P4, each colour in two')],
  ['C', tr('Plan C · 6 camions', 'Playbook C · 6 trucks'), tr('P5 seulement, après B', 'P5 only, after B')],
  ['D', tr('Plan D · 9 camions', 'Playbook D · 9 trucks'), tr('P3 → P4 → P5 · 2 orange, 3 mauves, 4 verts', 'P3 → P4 → P5 · 2 orange, 3 purple, 4 green')],
  ['set', tr('Réglages', 'Settings'), tr('Vitesses, arrêts et feux', 'Speeds, stops and lights')],
  ['how', tr('Méthode et hypothèses', 'Method and assumptions'), tr('Sources, règles, à confirmer', 'Sources, rules, to confirm')],
];
function renderSteps(){
  const box = $v('v2steps'); box.innerHTML = '';
  STEPS().forEach(([k, t, s], i) => { const b = document.createElement('button'); b.className = 'v2step' + (ST.step === k ? ' on' : '');
    b.innerHTML = `<span class="k">${i + 1}</span><span>${t}<small>${s}</small></span>`; b.onclick = () => { ST.step = k; if ('ABCD'.includes(k) && k.length === 1) { ST.pb = k; ST.sel = null; ST.stage = -1; } saveUI(); render(); }; box.appendChild(b); });
  document.querySelectorAll('#pgV2 [data-v2t]').forEach(el => { el.textContent = {side_title: tr('V2 · routes de sel par priorité', 'V2 · salt routes by priority'), side_note: (SA ? tr('Brouillon pour discussion avec l’arrondissement. Rien n’est encore changé dans Citycare : les routes V1 restent celles de l’application.', 'Draft for discussion with the borough. Nothing is changed in Citycare yet: the V1 routes stay the ones in the app.') : tr('Brouillon pour discussion avec Simon Carrière. Rien n’est changé dans Citycare. La V1 (3 déc.) reste dans les onglets à côté.', 'Draft for discussion with Simon Carrière. Nothing is changed in Citycare. V1 (3 Dec) stays in the tabs next to this one.'))}[el.dataset.v2t]; });
}
function kmBy(p, s){ return E.filter(e => e.p === p && (!s || e.s === s)).reduce((a, e) => a + e.m / 1000, 0); }
function sideControls(){
  const box = $v('v2side'); box.innerHTML = '';
  if (ST.step === 'prio') {
    box.innerHTML = `<div class="gl">${tr('Légende', 'Legend')}</div>
      <div class="note"><span class="sw" style="background:${SEC.Orange}"></span><span class="sw" style="background:${SEC.Mauve}"></span><span class="sw" style="background:${SEC.Vert}"></span>P3 · ${tr('traits épais des secteurs', 'thick sector lines')}</div>
      <div class="note"><span class="sw" style="background:${P4C.P2}"></span>P4 · ${tr('« P2 déblaiement voirie » (bleu foncé)', '"P2 déblaiement voirie" (dark blue)')}</div>
      <div class="note"><span class="sw" style="background:${P4C['2']}"></span>P4 · ${tr('« 2 » (bleu clair)', '"2" (light blue)')}</div>
      <div class="note"><span class="sw" style="background:${shade(SEC.Vert, 3, 3)}"></span>P5 · ${tr('toutes les autres rues de l’arrondissement (couleur du secteur)', 'every other street in the borough (sector colour)')}</div>
      <div class="ctl"><button class="chip ${ST.v1 ? 'on' : ''}" id="v2v1">${tr('Montrer la V1 · Sel P1 (prod)', 'Show V1 · Sel P1 (prod)')}</button></div>`;
    $v('v2v1').onclick = () => { ST.v1 = !ST.v1; saveUI(); render(); };
  }
  if ('ABCD'.includes(ST.step) && ST.step.length === 1) {
    const P = V.pbs[ST.pb];
    box.innerHTML = `<div class="gl">${tr('Affichage', 'Display')}</div>
      <div class="ctl"><button class="chip ${ST.salter ? 'on' : ''}" id="v2sal">${tr('Saleuse en marche', 'Salter on')}</button><button class="chip ${ST.drive ? 'on' : ''}" id="v2drv">${tr('Trajets sans épandage', 'Driving, not salting')}</button></div>
      <div class="ctl">${[-1, ...P.prios.map((_, i) => i)].map(i => `<button class="chip ${ST.stage === i ? 'on' : ''}" data-stg="${i}">${i < 0 ? tr('Toutes priorités', 'All priorities') : P.prios[i]}</button>`).join('')}</div>
      <div class="note"><span class="sw" style="background:#FFB300"></span>${tr('Saleuse en marche avant un arrêt', 'Salter on before a stop sign')}<br><span class="sw" style="background:#E53935"></span>${tr('Saleuse en marche avant un feu', 'Salter on before a traffic light')}</div>
      <div class="note">${tr('Cliquez un camion (carte ou tableau) pour le voir seul.', 'Click a truck (map or table) to see it alone.')}</div>`;
    $v('v2sal').onclick = () => { ST.salter = !ST.salter; saveUI(); render(); };
    $v('v2drv').onclick = () => { ST.drive = !ST.drive; saveUI(); render(); };
    box.querySelectorAll('[data-stg]').forEach(b => b.onclick = () => { ST.stage = +b.dataset.stg; render(); });
  }
}
function tilesHTML(arr){ return `<div class="tiles">${arr.map(([l, v, n]) => `<div class="tile"><div class="l">${l}</div><div class="v">${v}</div>${n ? `<div class="n">${n}</div>` : ''}</div>`).join('')}</div>`; }
function v1Km(kind, col){ return V.v1km[`${kind}|${col}`] || 0; }

function panelChg(){
  const p3 = kmBy('P3'), p4 = kmBy('P4'), p5 = kmBy('P5'), v1p1 = ['Orange', 'Mauve', 'Vert'].reduce((a, c) => a + v1Km('SelP1', c), 0);
  const A = pbStats('A'), D = pbStats('D');
  return `<h2>${tr('Ce qui change entre la V1 et la V2', 'What changes from V1 to V2')}</h2>
  <p class="lead">${tr((SA ? 'La V1 (celle de l’application Citycare aujourd’hui) suit' : 'La V1 (onglets à côté) suit')+' les routes importées dans Citycare en novembre : P1, résidentiel en régie et résidentiel à contrat. La V2 repart de la carte des opérations hivernales que Simon a envoyée le 3 décembre et de ses nouvelles règles.', (SA ? 'V1 (the one in the Citycare app today) follows' : 'V1 (the tabs next to this one) follows')+' the routes imported into Citycare in November: P1, in-house residential and contract residential. V2 starts again from the winter operations map Simon sent on 3 December and his new rules.')}</p>
  <div class="chg"><ol>
   <li>${tr('<b>Trois niveaux au lieu de deux.</b> P3 = les traits épais des secteurs (orange, mauve, vert). P4 = les deux bleus de la carte. P5 = toutes les autres rues.', '<b>Three levels instead of two.</b> P3 = the thick sector lines (orange, purple, green). P4 = both blues on the map. P5 = every other street.')}</li>
   <li>${tr('<b>Toujours dans cet ordre :</b> chaque camion finit ses P3, puis ses P4, puis ses P5.', '<b>Always in this order:</b> each truck finishes its P3, then its P4, then its P5.')}</li>
   <li>${tr('<b>La Ville sale toutes les rues.</b> Les zones X (110 N, 110 S, 111, 112, 113) sont données à contrat pour le déneigement seulement ; le sel y reste à nous.', '<b>The City salts every street.</b> The X zones (110 N, 110 S, 111, 112, 113) are contracted for plowing only; salting there stays with the City.')}</li>
   <li>${tr('<b>Quatre plans :</b> A (3 camions, P3+P4), B (6 camions, P3+P4), C (6 camions, P5 après B), D (9 camions, tout).', '<b>Four playbooks:</b> A (3 trucks, P3+P4), B (6 trucks, P3+P4), C (6 trucks, P5 after B), D (9 trucks, everything).')}</li>
   <li>${tr('<b>Équilibrés au temps</b>, pas aux lignes noires de la carte : distance par type de rue × vitesse, plus les trajets entre les rues et l’aller-retour à la cour Dickson.', '<b>Balanced on time</b>, not on the black lines of the map: distance by road type × speed, plus driving between streets and to and from the Dickson yard.')}</li>
   <li>${tr('<b>Saleuse marche / arrêt seulement :</b> fermée par défaut ; en marche 50 m avant un arrêt sur P3/P4, 20 m avant un arrêt sur P5, et 50 m avant chaque feu.', '<b>Salter on/off only:</b> off by default; on 50 m before a stop sign on P3/P4, 20 m before a stop sign on P5, and 50 m before every traffic light.')}</li>
   <li>${tr('<b>Pas encore de séquence</b> virage par virage : on valide d’abord les priorités et le partage des camions.', '<b>No turn-by-turn sequence yet:</b> priorities and the truck split come first.')}</li>
  </ol></div>
  ${tilesHTML([
    [tr('P3 · km de rue', 'P3 · street km'), f1(p3), tr(`V1 « Sel P1 » : ${f1(v1p1)} km de trajet`, `V1 "Sel P1": ${f1(v1p1)} km of route`)],
    [tr('P4 · km de rue', 'P4 · street km'), f1(p4), tr('les deux bleus de la carte', 'both blues on the map')],
    [tr('P5 · km de rue', 'P5 · street km'), f1(p5), tr('toutes les autres rues', 'every other street')],
    [tr('Plan A · camion le plus long', 'Playbook A · longest truck'), hm(Math.max(...A.map(x => x.sec))), tr('3 camions, P3 puis P4', '3 trucks, P3 then P4')],
    [tr('Plan D · camion le plus long', 'Playbook D · longest truck'), hm(Math.max(...D.map(x => x.sec))), tr('9 camions, tout le réseau', '9 trucks, the whole network')],
  ])}
  <div class="card"><h3>${tr('Écarts avec les routes en production', 'Differences with the routes in production')}</h3><div class="why">${tr('Lecture seule des 43 routes MHM dans Citycare, le 15 décembre.', 'Read-only look at the 43 MHM routes in Citycare, 15 December.')}</div>
  <ul>${['P3', 'P4', 'P5'].map(p => { const m = ['Orange', 'Mauve', 'Vert'].map(c => (V.compare.by_class[`${p}/${c}`] || {}).not_in_any_prod_route_km || 0).reduce((a, b) => a + b, 0);
    const ex = ['Orange', 'Mauve', 'Vert'].flatMap(c => Object.keys((V.compare.by_class[`${p}/${c}`] || {}).top_missing_streets || {})).filter(n => n !== '(sans nom)').slice(0, 6);
    return `<li>${p} : <b>${f1(m)} km</b> ${tr('ne sont dans aucune route de sel actuelle', 'are in no current salt route')}${ex.length ? ` (${ex.join(', ')})` : ''}.</li>`; }).join('')}
   <li>${tr('Les rues résidentielles absentes en V1 (environ 5 km, connues depuis novembre) sont incluses en P5.', 'The residential streets missing in V1 (about 5 km, known since November) are included in P5.')}</li></ul></div>`;
}
function panelPrio(){
  const cols = ['Orange', 'Mauve', 'Vert'];
  const rows = cols.map(c => `<tr><td class="lft"><span class="sw" style="background:${SEC[c]}"></span>${tr(SECN[c][0], SECN[c][1])}</td>${['P3', 'P4', 'P5'].map(p => `<td>${f1(kmBy(p, c))}</td>`).join('')}<td><b>${f1(kmBy('P3', c) + kmBy('P4', c) + kmBy('P5', c))}</b></td><td>${f1(v1Km('SelP1', c))}</td></tr>`).join('');
  const tot = ['P3', 'P4', 'P5'].map(p => kmBy(p));
  const p4src = s => E.filter(e => e.p === 'P4' && e.src === s).reduce((a, e) => a + e.m / 1000, 0);
  return `<h2>${tr('Étape 1 · Les priorités de la carte de la Ville', 'Step 1 · The priorities on the City map')}</h2>
  <p class="lead">${tr('Chaque couleur de la carte du 3 décembre a été recalée sur les rues OpenStreetMap (données du 14 décembre), puis classée. Survolez une rue pour voir sa priorité, son secteur et si elle est déjà dans une route.', 'Each colour of the 3 December map was matched to OpenStreetMap streets (14 December data), then classified. Hover a street to see its priority, its sector and whether it is already in a route.')}</p>
  <div class="card"><h3>${tr('Kilomètres de rue par secteur et priorité', 'Street kilometres by sector and priority')}</h3><div class="why">${tr('Longueur de rue (axe), pas de trajet. Sur P3 et P4, une rue à double sens compte deux passages dans les plans.', 'Street (centreline) length, not route length. On P3 and P4, a two-way street counts two passes in the playbooks.')}</div>
  <div class="tblwrap"><table class="tbl"><tr><th class="lft">${tr('Secteur', 'Sector')}</th><th>P3</th><th>P4</th><th>P5</th><th>Total</th><th>${tr('V1 Sel P1 (km de trajet)', 'V1 Sel P1 (route km)')}</th></tr>${rows}
  <tr><td class="lft"><b>Total</b></td>${tot.map(x => `<td><b>${f1(x)}</b></td>`).join('')}<td><b>${f1(tot[0] + tot[1] + tot[2])}</b></td><td>${f1(cols.reduce((a, c) => a + v1Km('SelP1', c), 0))}</td></tr></table></div>
  <div class="note">${tr(`P4 : ${f1(p4src('P2'))} km de « P2 déblaiement voirie » et ${f1(p4src('2'))} km de « 2 ».`, `P4: ${f1(p4src('P2'))} km of "P2 déblaiement voirie" and ${f1(p4src('2'))} km of "2".`)}</div></div>
  <div class="warn">${tr('À vérifier sur la carte : quelques bouts de rue très courts aux intersections, les bretelles de l’A-25 (en vert sur la carte) et le secteur des rues du nord de 110 N, où la carte est la moins précise.', 'To check on the map: a few very short pieces at intersections, the A-25 ramps (green on the map) and the north end of 110 N, where the map is least precise.')}</div>`;
}
function panelPB(key){
  const P = V.pbs[key], S = pbStats(key), cols = ['Orange', 'Mauve', 'Vert'];
  const maxs = Math.max(...S.map(x => x.sec));
  const endAll = p => Math.max(...S.map(x => x.end[p] || 0));
  let extra = '';
  if (key === 'C') { const B = pbStats('B'); extra = `<div class="note">${tr('Lancé après B. Fin cumulée = fin de B dans la même couleur + C.', 'Launched after B. Cumulative finish = B finish in the same colour + C.')}</div>`;
    S.forEach(x => { x.cum = Math.max(...B.filter(b => b.t.col === x.t.col).map(b => b.sec)) + x.sec; }); }
  const avgCol = c => { const a = S.filter(x => x.t.col === c); return a.reduce((s, x) => s + x.sec, 0) / a.length; };
  const sumOn = S.reduce((a, x) => a + x.onm, 0), sumN = S.reduce((a, x) => a + x.onn, 0), sumW = S.reduce((a, x) => a + x.wkm.P3 + x.wkm.P4 + x.wkm.P5, 0);
  const tiles = [[tr('Camions', 'Trucks'), P.trucks.length, cols.map(c => `${tr(SECN[c][0], SECN[c][1]).split(' ')[0]} ${P.k[c]}`).join(' · ')],
    [tr('Camion le plus long', 'Longest truck'), hm(maxs), tr('cour → cour, avec le retour', 'yard to yard, drive back included')]];
  P.prios.forEach(p => tiles.push([tr(`Toutes les ${p} finies`, `All ${p} done`), hm(endAll(p)), tr('après le départ de la cour', 'after leaving the yard')]));
  tiles.push([tr('Saleuse en marche', 'Salter on'), `${f1(sumOn / 1000)} <small>km</small>`, tr(`${f0(sumN)} mises en marche · ${f0(sumOn / 10 / sumW)} % des km salés`, `${f0(sumN)} switch-ons · ${f0(sumOn / 10 / sumW)} % of salted km`)]);
  if (key === 'C') tiles.push([tr('Fin cumulée B + C', 'B + C cumulative finish'), hm(Math.max(...S.map(x => x.cum))), tr('camion le plus long', 'longest truck')]);
  const W = Math.max(...S.map(x => x.sec));
  const rows = S.map((x, i) => { const col = shade(SEC[x.t.col], x.t.n, x.t.of), d = x.sec - avgCol(x.t.col);
    const segs = P.prios.map((p, j) => { const a = j ? x.end[P.prios[j - 1]] : 0; return `<i style="width:${(x.end[p] - a) / W * 100}%;background:${col};opacity:${1 - j * 0.28}" title="${p}"></i>`; }).join('') + `<i style="width:${(x.sec - x.end[P.prios[P.prios.length - 1]]) / W * 100}%;background:var(--sBefore,#9AA3AE)" title="${tr('retour', 'back')}"></i>`;
    return `<tr data-t="${i}" class="${ST.sel === i ? 'sel' : ''}"><td class="lft"><span class="sw" style="background:${col}"></span>${tr(SECN[x.t.col][0], SECN[x.t.col][1]).split(' ')[0]} ${x.t.n}/${x.t.of}</td>
      ${['P3', 'P4', 'P5'].map(p => `<td>${P.prios.includes(p) ? f1(x.wkm[p]) : '–'}</td>`).join('')}<td>${f1(x.dkm)}</td><td>${f0(x.stops)} / ${f0(x.lights)}</td><td>${f1(x.onm / 1000)} · ${f0(x.onn)}</td>
      ${P.prios.map(p => `<td>${hm(x.end[p])}</td>`).join('')}<td><b>${hm(x.sec)}</b></td>${key === 'C' ? `<td>${hm(x.cum)}</td>` : ''}<td>${d >= 0 ? '+' : '−'}${f0(Math.abs(d) / 60)} min</td><td style="width:22%"><div class="bar">${segs}</div></td></tr>`; }).join('');
  const chg = {
    A: tr('V1 « 3 camions » salait les P1 seulement (3 routes Sel P1, une par couleur). Plan A garde 3 camions, un par couleur, mais ajoute les P4 après les P3 : chaque camion fait plus de rues et finit plus tard.', 'V1 "3 trucks" salted P1 only (3 Sel P1 routes, one per colour). Playbook A keeps 3 trucks, one per colour, but adds P4 after P3: each truck covers more streets and finishes later.'),
    B: tr('Nouveau : chaque couleur est coupée en deux camions de même durée, peu importe les lignes noires de la carte. Les P3 sont finies bien plus tôt qu’en A.', 'New: each colour is cut into two trucks of equal time, whatever the black lines on the map. P3 is done much earlier than in A.'),
    C: tr('Remplace le résidentiel de la V1 (régie + contrat) : une seule passe par rue P5, saleuse marche/arrêt, 2 camions par couleur, lancé une fois B terminé.', 'Replaces V1 residential (in-house + contract): one pass per P5 street, salter on/off, 2 trucks per colour, launched once B is done.'),
    D: tr('Comme le « 9 camions » de la V1 mais avec la nouvelle répartition (2 orange, 3 mauves, 4 verts au lieu de 2 / 4 / 3) et l’ordre P3 → P4 → P5 pour chaque camion.', 'Like V1 "9 trucks" but with the new split (2 orange, 3 purple, 4 green instead of 2 / 4 / 3) and the P3 → P4 → P5 order for every truck.')}[key];
  return `<h2>${tr(`Plan ${key} · `, `Playbook ${key} · `)}${tr(P.title, {A: '3 trucks · P3 then P4', B: '6 trucks · P3 then P4, each colour in two', C: '6 trucks · P5 only, after B', D: '9 trucks · P3 then P4 then P5'}[key])}</h2>
  <div class="chg">${chg}</div>${tilesHTML(tiles)}${extra}
  <div class="card"><h3>${tr('Camions', 'Trucks')}</h3><div class="why">${tr('km salés par priorité, km roulés sans épandage (cour, entre les rues, retour), arrêts / feux traversés en salant, saleuse en marche (km · nombre de mises en marche), heure de fin de chaque priorité après le départ de la cour. Δ = écart à la moyenne de la couleur.', 'Salted km per priority, km driven without salting (yard, between streets, back), stop signs / lights passed while salting, salter on (km · number of switch-ons), finish time of each priority after leaving the yard. Δ = gap to the colour average.')}</div>
  <div class="tblwrap"><table class="tbl"><tr><th class="lft">${tr('Camion', 'Truck')}</th><th>P3 km</th><th>P4 km</th><th>P5 km</th><th>${tr('Sans épandage km', 'Not salting km')}</th><th>${tr('Arrêts / feux', 'Stops / lights')}</th><th>${tr('Saleuse en marche', 'Salter on')}</th>${P.prios.map(p => `<th>${tr('Fin', 'Done')} ${p}</th>`).join('')}<th>Total</th>${key === 'C' ? `<th>${tr('Fin B + C', 'B + C done')}</th>` : ''}<th>Δ</th><th class="lft">${P.prios.join(' · ')} · ${tr('retour', 'back')}</th></tr>${rows}</table></div></div>
  <div class="note">${tr('Temps estimés avec les vitesses de l’onglet Réglages. Le partage des rues est fixé ; changer les vitesses change les heures, pas le partage.', 'Times use the speeds on the Settings step. The street split is fixed; changing speeds changes the hours, not the split.')}</div>`;
}
function panelSet(){
  const row = k => `<tr><td class="lft">${tr(RTN[k][0], RTN[k][1])}</td><td><input type="number" min="3" max="90" step="1" data-w="${k}" value="${SET.work[k]}"> km/h</td><td><input type="number" min="5" max="110" step="1" data-d="${k}" value="${SET.drive[k]}"> km/h</td></tr>`;
  return `<h2>${tr('Réglages', 'Settings')}</h2><p class="lead">${tr('Une seule sorte de camion (saleuse). Les heures de tous les plans se recalculent tout de suite. Les valeurs restent sur cet appareil.', 'One kind of truck (salter). The hours of every playbook recompute right away. Values stay on this device.')}</p>
  <div class="card spd"><h3>${tr('Vitesse par type de rue', 'Speed by road type')}</h3><div class="why">${tr('En salant et en roulant sans épandage (cour, entre les rues, retour).', 'While salting and while driving without salting (yard, between streets, back).')}</div>
  <table class="tbl" style="max-width:560px"><tr><th class="lft">${tr('Type de rue', 'Road type')}</th><th>${tr('En salant', 'Salting')}</th><th>${tr('Sans épandage', 'Not salting')}</th></tr>${RT.map(row).join('')}</table></div>
  <div class="card spd"><h3>${tr('Temps perdu aux intersections', 'Time lost at intersections')}</h3><div class="why">${tr('Ajouté à chaque arrêt et à chaque feu traversé en salant.', 'Added at each stop sign and light passed while salting.')}</div>
  <table class="tbl" style="max-width:420px"><tr><td class="lft">${tr('Arrêt', 'Stop sign')}</td><td><input type="number" min="0" max="120" data-x="stop_s" value="${SET.stop_s}"> s</td></tr><tr><td class="lft">${tr('Feu', 'Traffic light')}</td><td><input type="number" min="0" max="180" data-x="light_s" value="${SET.light_s}"> s</td></tr></table>
  <div class="ctl" style="margin-top:10px"><button class="btn" id="v2reset">${tr('Revenir aux valeurs de départ', 'Back to the default values')}</button></div></div>`;
}
function bindSet(){
  document.querySelectorAll('#v2panel input').forEach(inp => inp.onchange = () => { const v = +inp.value; if (!isFinite(v) || v <= 0 && !inp.dataset.x) return;
    if (inp.dataset.w) SET.work[inp.dataset.w] = v; if (inp.dataset.d) SET.drive[inp.dataset.d] = v; if (inp.dataset.x) SET[inp.dataset.x] = v;
    try { localStorage.setItem(KEY, JSON.stringify(SET)); } catch(e) {} });
  const r = $v('v2reset'); if (r) r.onclick = () => { SET = JSON.parse(JSON.stringify(V.settings)); try { localStorage.removeItem(KEY); } catch(e) {} render(); };
}
function panelHow(){
  return `<h2>${tr('Méthode et hypothèses', 'Method and assumptions')}</h2>
  <div class="card"><h3>${tr('Sources', 'Sources')}</h3><ul>
   <li>${tr('Carte des opérations hivernales en régie MHM 2026-2027, envoyée par Simon Carrière le 3 décembre (et les 3 cartes de secteur du 9 décembre).', 'MHM in-house winter operations map 2026-2027, sent by Simon Carrière on 3 December (and the 3 sector maps of 9 December).')}</li>
   <li>${tr(`Rues OpenStreetMap, serveur Baseline, données du ${String(V.summary.osm_base || '').slice(0, 10)} ; sens de circulation corrigés avec la Géobase de Montréal (comme en novembre).`, `OpenStreetMap streets, Baseline server, data of ${String(V.summary.osm_base || '').slice(0, 10)}; traffic directions corrected with Montréal's Géobase (as in November).`)}</li>
   <li>${tr(`Arrêts et feux : OpenStreetMap (${f0(V.summary.stops)} arrêts, ${f0(V.summary.signals)} points de feux dans la zone). La couverture peut avoir des trous ; un fichier de la Ville serait meilleur.`, `Stop signs and lights: OpenStreetMap (${f0(V.summary.stops)} stops, ${f0(V.summary.signals)} signal points in the area). Coverage may have gaps; a City file would be better.`)}</li>
   <li>${tr('Routes actuelles : lecture seule des routes MHM dans Citycare le 15 décembre, pour comparer.', 'Current routes: read-only look at the MHM routes in Citycare on 15 December, to compare.')}</li></ul></div>
  <div class="card"><h3>${tr('Règles appliquées', 'Rules applied')}</h3><ul>
   <li>${tr('P3 = traits épais orange (Ouest 214 + 112), mauves (Nord 213 + 113 + 110 N), verts (Est 215 + 111 + 110 S + A-25). P4 = les deux bleus. P5 = toutes les autres rues de l’arrondissement. Les traits rouges fins sont ignorés.', 'P3 = thick orange (West 214 + 112), purple (North 213 + 113 + 110 N), green (East 215 + 111 + 110 S + A-25) lines. P4 = both blues. P5 = every other street in the borough. The thin red lines are ignored.')}</li>
   <li>${tr('Passes : sur P3 et P4, une passe par sens de circulation ; sur P5, une passe par rue (sens uniques respectés).', 'Passes: on P3 and P4, one pass per direction of travel; on P5, one pass per street (one-ways respected).')}</li>
   <li>${tr('Chaque camion part de la cour Dickson (2150, rue Dickson) et y revient ; P3, puis P4, puis P5.', 'Every truck leaves from the Dickson yard (2150 rue Dickson) and comes back to it; P3, then P4, then P5.')}</li>
   <li>${tr('Partage : regroupement géographique équilibré au temps, puis ajustement en déplaçant des rues du camion le plus long vers le plus court. Le temps compte le salage, les trajets entre les rues (chemin le plus court, sens uniques respectés), l’aller et le retour à la cour, les arrêts et les feux.', 'Split: geographic grouping balanced on time, then adjusted by moving streets from the longest truck to the shortest. Time counts salting, driving between streets (shortest path, one-ways respected), the drive out of and back to the yard, stop signs and lights.')}</li>
   <li>${tr('Saleuse : fermée par défaut ; en marche sur les 50 m avant un arrêt sur P3/P4, les 20 m avant un arrêt sur P5 et les 50 m avant chaque feu, dans le sens de l’arrêt quand OpenStreetMap le donne.', 'Salter: off by default; on for the 50 m before a stop sign on P3/P4, the 20 m before a stop sign on P5 and the 50 m before every light, in the sign\'s direction when OpenStreetMap gives it.')}</li></ul></div>
  <div class="card"><h3>${tr('À confirmer avec Simon', 'To confirm with Simon')}</h3><ul>
   <li>${tr('Une passe par sens sur les P3/P4 à double sens, ou une seule passe ?', 'One pass per direction on two-way P3/P4 streets, or a single pass?')}</li>
   <li>${tr('Le taux de sel quand la saleuse est en marche (pour calculer les tonnes).', 'The salt rate while the salter is on (to work out tonnes).')}</li>
   <li>${tr('Les vitesses réelles en salant (onglet Réglages).', 'Real salting speeds (Settings step).')}</li>
   <li>${tr('Un fichier des arrêts et des feux de la Ville, s’il existe.', 'A City file of stop signs and lights, if one exists.')}</li>
   <li>${tr('Ensuite : la séquence virage par virage, puis l’ajout dans Citycare avec une étiquette V2.', 'Next: the turn-by-turn sequence, then adding the routes to Citycare with a V2 tag.')}</li></ul></div>`;
}
function render(){
  if ($v('pgV2').hidden) return;
  ensureMap(); renderSteps(); sideControls();
  const p = $v('v2panel');
  if (ST.step === 'chg') { drawPriorities(); p.innerHTML = panelChg(); }
  else if (ST.step === 'prio') { drawPriorities(); p.innerHTML = panelPrio(); }
  else if (ST.step === 'set') { LAY.clearLayers(); p.innerHTML = panelSet(); bindSet(); }
  else if (ST.step === 'how') { drawPriorities(); p.innerHTML = panelHow(); }
  else { ST.pb = ST.step; drawPlaybook(); p.innerHTML = panelPB(ST.pb);
    p.querySelectorAll('tr[data-t]').forEach(r => r.onclick = () => { const i = +r.dataset.t; ST.sel = ST.sel === i ? null : i; render(); }); }
}
window.V2show = () => { render(); setTimeout(() => map2 && map2.invalidateSize(), 50); };
// ---------- tab wiring: the V2 tab is handled here, the V1 tabs by the page's own code.
// Deep links: #/V2, #/V2/FR, #/V2/EN, optionally a step: #/V2/FR/D (chg, prio, A, B, C, D, set, how).
const nav = document.getElementById('nav'), pg = $v('pgV2');
function route(){ const m = (location.hash || '').match(/^#\/?v2(?:\/(fr|en))?(?:\/(chg|prio|a|b|c|d|set|how))?\/?$/i); if (!m) return null;
  const st = m[2] ? (m[2].length === 1 ? m[2].toUpperCase() : m[2].toLowerCase()) : null; return {lang: m[1] ? m[1].toLowerCase() : null, step: st}; }
function applyLang(l){ if (!l) return; if (typeof setLang === 'function') { try { setLang(l); } catch(e) {} }
  try { LANG = l; } catch(e) { window.LANG = l; } document.documentElement.lang = l; }
function openV2(){
  document.querySelectorAll('.app > .main, .app > section.page').forEach(el => { if (el.id !== 'pgV2') el.hidden = true; });
  pg.hidden = false;
  if (nav) nav.querySelectorAll('.bl-vb').forEach(b => b.classList.toggle('on', b.dataset.v === 'v2'));
  ['scenSw', 'plans'].forEach(id => { const e = $v(id); if (e) e.style.visibility = 'hidden'; });
  try { sessionStorage.setItem('mhm-v2-open', '1'); } catch(e) {}
  window.V2show();
}
function follow(){ const r = route(); if (!r) return false; applyLang(r.lang);
  if (r.step) { ST.step = r.step; if (r.step.length === 1) { ST.pb = r.step; ST.sel = null; ST.stage = -1; } }
  openV2(); return true; }
if (nav) nav.addEventListener('click', ev => {
  const b = ev.target.closest('.bl-vb'); if (!b) return;
  if (b.dataset.v === 'v2') { ev.stopPropagation(); ev.preventDefault(); openV2(); return; }
  pg.hidden = true; const s = $v('scenSw'); if (s) s.style.visibility = '';
  try { sessionStorage.removeItem('mhm-v2-open'); } catch(e) {}
}, true);
const lb = document.querySelector('#lang'); if (lb) lb.addEventListener('click', () => setTimeout(() => { if (!pg.hidden) render(); }, 0));
window.addEventListener('hashchange', follow);
setTimeout(() => { if (follow()) return; if (!nav) { openV2(); return; }
  try { if (sessionStorage.getItem('mhm-v2-open') === '1') openV2(); } catch(e) {} }, 300);
new MutationObserver(() => { if (!$v('pgV2').hidden) render(); }).observe(document.documentElement, {attributes: true, attributeFilter: ['lang', 'data-theme']});
})();
