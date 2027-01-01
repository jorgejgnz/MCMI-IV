const KEY = "mcmi4-v1";
const blank = () => ({ view: "start", cur: 1, answers: {}, person: {}, finished: null });
let st = blank(), locked = false;
try { st = Object.assign(blank(), JSON.parse(localStorage.getItem(KEY) || "{}")); } catch { /* datos ilegibles: empezar de cero */ }
const app = document.getElementById("app"), N = ITEMS.length;
let saveOk = true;
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { saveOk = false; } };
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const count = () => Object.keys(st.answers).length;
const firstPending = () => { for (let i = 1; i <= N; i++) if (!(i in st.answers)) return i; return N; };
const go = view => { st.view = view; save(); render(); scrollTo(0, 0); };

function toast(t) {
  const e = document.getElementById("toast"); e.textContent = t; e.classList.add("on");
  clearTimeout(toast.h); toast.h = setTimeout(() => e.classList.remove("on"), 2600);
}
async function copy(text, what) {
  let ok = false;
  try { await navigator.clipboard.writeText(text); ok = true; } catch {
    const t = document.createElement("textarea"); t.value = text; document.body.append(t); t.select();
    try { ok = document.execCommand("copy"); } catch { /* se informa abajo */ } t.remove();
  }
  toast(ok ? `${what} en el portapapeles` : "No se ha podido copiar. Prueba con otro navegador.");
}

function render() { ({ start: viewStart, quiz: viewQuiz, results: viewResults }[st.view] || viewStart)(); }

function viewStart() {
  const p = st.person, n = count();
  const opt = (l, v) => ["", ...l].map(x => `<option ${x === (v || "") ? "selected" : ""}>${x}</option>`).join("");
  app.innerHTML = `<h1>Cuestionario MCMI-IV</h1>
  <p>Son ${N} frases. Marca <strong>Verdadero</strong> si te describe y <strong>Falso</strong> si no. Algunas pueden resultar extrañas o difíciles de decidir; elige la opción que más se acerque a ti y responde con sinceridad.</p>
  <p class="mut">Tus respuestas se guardan solo en este navegador. Puedes parar y seguir otro día.</p>
  <form id="f">
    <label>Nombre o código (opcional)<input name="name" autocomplete="off" value="${esc(p.name)}"></label>
    <label>Edad<input name="age" type="number" min="1" max="120" value="${esc(p.age)}"></label>
    <label>Sexo<select name="sex">${opt(["Hombre", "Mujer"], p.sex)}</select></label>
    <label>Situación actual<select name="setting">${opt(["Paciente ambulatorio sin hospitalización previa", "Paciente ambulatorio con hospitalización previa", "Paciente ingresado", "Sin tratamiento actual", "Otra"], p.setting)}</select></label>
    <label class="full">Los dos problemas que más te preocupan (opcional)<input name="concerns" autocomplete="off" value="${esc(p.concerns)}"></label>
  </form>
  <div id="age"></div>
  <div class="row"><button class="pri" id="go">${n ? `Continuar (${n} de ${N})` : "Empezar"}</button>
  ${st.finished ? '<button id="res">Ver resultados</button>' : ""}
  ${n ? '<button class="link" id="del">Borrar todo y empezar de nuevo</button>' : ""}</div>
  <div class="note small" style="margin-top:28px"><p>El resultado es un pre-análisis orientativo para un profesional de la psicología. No es un diagnóstico ni sustituye a la corrección oficial.</p></div>`;
  const f = document.getElementById("f");
  const age = () => document.getElementById("age").innerHTML = st.person.age && st.person.age < 18 ? '<div class="note warn"><p>El MCMI-IV solo está validado para mayores de 18 años.</p></div>' : "";
  f.onsubmit = e => e.preventDefault();
  f.oninput = () => { st.person = Object.fromEntries(new FormData(f)); st.person.age = +st.person.age || ""; save(); age(); };
  age();
  document.getElementById("go").onclick = () => { st.cur = firstPending(); go("quiz"); };
  if (st.finished) document.getElementById("res").onclick = () => go("results");
  if (n) document.getElementById("del").onclick = wipe;
}
function wipe() {
  if (!confirm("Se borrarán todas las respuestas y datos guardados en este navegador. ¿Continuar?")) return;
  st = blank(); localStorage.removeItem(KEY); render(); scrollTo(0, 0);
}

function viewQuiz(keepMap) {
  const i = st.cur, n = count(), a = st.answers[i], left = N - n;
  app.innerHTML = `<div class="row between small"><span>Frase ${i} de ${N}</span><span class="mut">${n} respondidas</span></div>
  <div class="prog" role="progressbar" aria-label="Progreso" aria-valuemin="0" aria-valuemax="${N}" aria-valuenow="${n}"><i style="width:${n / N * 100}%"></i></div>
  ${saveOk ? "" : '<div class="note warn"><p>Este navegador no permite guardar el progreso. No cierres la página hasta copiar los resultados.</p></div>'}
  <div class="q" aria-live="polite"><p>${esc(ITEMS[i - 1])}</p></div>
  <div class="vf"><button data-v="1" aria-pressed="${a === true}">Verdadero<kbd>V</kbd></button><button data-v="0" aria-pressed="${a === false}">Falso<kbd>F</kbd></button></div>
  <div class="row between"><div class="row"><button id="prev" ${i === 1 ? "disabled" : ""}>← Anterior</button><button id="next" ${i === N ? "disabled" : ""}>${a === undefined ? "Saltar" : "Siguiente"} →</button></div>
  <button class="${left ? "" : "pri"}" id="end" ${left >= 14 ? "disabled" : ""}>Terminar y ver resultados</button></div>
  <p class="small mut" style="margin-top:12px">${left === 0 ? "Has respondido todas las frases." : left < 14 ? `Quedan ${left} sin responder.` : "Teclado: V y F para responder, flechas para moverte."}</p>
  <details ${keepMap ? "open" : ""} id="map"><summary>Ver todas las frases</summary><div class="map">${ITEMS.map((_, k) => `<button data-i="${k + 1}" class="${k + 1 in st.answers ? "done" : ""} ${k + 1 === i ? "cur" : ""}" aria-label="Frase ${k + 1}, ${k + 1 in st.answers ? "respondida" : "sin responder"}">${k + 1}</button>`).join("")}</div></details>
  <button class="link small" id="home" style="margin-top:14px">Guardar y volver al inicio</button>`;
  app.querySelectorAll("[data-v]").forEach(b => b.onclick = () => answer(b.dataset.v === "1"));
  app.querySelectorAll("[data-i]").forEach(b => b.onclick = () => move(+b.dataset.i));
  document.getElementById("prev").onclick = () => move(i - 1);
  document.getElementById("next").onclick = () => move(i + 1);
  document.getElementById("home").onclick = () => go("start");
  document.getElementById("end").onclick = finish;
}
function move(i) {
  if (i < 1 || i > N) return;
  const open = document.getElementById("map")?.open; st.cur = i; save(); viewQuiz(open);
}
function answer(v) {
  if (locked) return;
  st.answers[st.cur] = v; save(); viewQuiz(document.getElementById("map")?.open);
  if (st.cur === N) return;
  // Pausa breve para ver la marca; evita también responder dos frases con una pulsación doble.
  locked = true;
  setTimeout(() => { locked = false; if (st.view === "quiz") move(st.cur + 1); }, 180);
}
function finish() {
  const left = N - count();
  if (left >= 14) return;
  if (left && !confirm(`Quedan ${left} frases sin responder y las escalas afectadas saldrán más bajas. ¿Ver los resultados igualmente?`)) { st.cur = firstPending(); return viewQuiz(); }
  st.finished = new Date().toLocaleDateString("es-ES"); go("results");
}
addEventListener("keydown", e => {
  if (st.view !== "quiz" || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key.toLowerCase();
  if (k === "v") answer(true); else if (k === "f") answer(false);
  else if (locked) return;
  else if (k === "arrowleft") move(st.cur - 1); else if (k === "arrowright") move(st.cur + 1);
});

const list = l => `<ul>${l.map(x => `<li>${esc(x)}</li>`).join("")}</ul>`;
const bar = (tb, max, k) => `<div class="track"><i class="k${k}" style="width:${tb / max * 100}%"></i>${[60, 75, 85].map(t => `<b style="left:${t / max * 100}%"></b>`).join("")}</div>`;
const axis = max => `<span class="axis" aria-hidden="true">${[60, 75, 85].map(t => `<span style="left:${t / max * 100}%">${t}</span>`).join("")}</span>`;

function profile(r, g) {
  return `<h3>${GROUPS[g]}</h3><div class="scroll"><table class="prof"><thead><tr><th>Escala</th><th class="bar">${axis(115)}</th><th class="num">TB</th><th class="num">Pc</th><th class="num">PD</th><th class="lvl">Nivel</th></tr></thead><tbody>` +
  inGroup(r, g).map(s => s.scorable
    ? `<tr title="${esc(SCALES[s.id].d)}"><td class="${s.level.k ? "hi" : ""}"><span class="id">${s.id}</span>${s.name}</td><td class="bar">${bar(s.tb, 115, s.level.k)}</td><td class="num">${s.tb}${arrows(s)}</td><td class="num">${s.adj.length ? "~" : ""}${s.pc}</td><td class="num">${s.raw}/${s.max}</td><td class="lvl small">${s.level.t}${s.missing ? `<br><span class="mut">${s.missing} sin responder</span>` : ""}</td></tr>`
    : `<tr><td><span class="id">${s.id}</span>${s.name}</td><td colspan="5" class="mut">Impuntuable: ${s.missing} ítems sin responder</td></tr>`).join("") + "</tbody></table></div>";
}
function facetTable(r, ids) {
  return `<div class="scroll"><table class="prof"><thead><tr><th>Faceta</th><th class="bar">${axis(100)}</th><th class="num">TB</th><th class="num">Pc</th><th class="num">PD</th></tr></thead><tbody>` +
  ids.map(i => r.facets[i]).map(f => f.scorable
    ? `<tr><td class="${facetRelevant(r, f) ? "hi" : ""}"><span class="id">${f.id}</span> ${f.name}</td><td class="bar">${bar(f.tb, 100, f.tb >= 85 ? 3 : f.tb >= 75 ? 2 : f.tb >= 60 ? 1 : 0)}</td><td class="num">${f.tb}</td><td class="num">${f.pc}</td><td class="num">${f.raw}/${f.max}</td></tr>`
    : `<tr><td><span class="id">${f.id}</span> ${f.name}</td><td colspan="4" class="mut">Impuntuable</td></tr>`).join("") + "</tbody></table></div>";
}

// El navegador propone el título de la página como nombre del PDF.
const TITLE = document.title;
let opened = [];
function savePdf(p, date) {
  document.title = ["MCMI-IV", p.name, date.replace(/\//g, "-")].filter(Boolean).join(" ");
  print();
}
// El PDF debe llevar también lo que en pantalla está plegado (facetas, respuestas...).
addEventListener("beforeprint", () => {
  if (st.view !== "results") return;
  const closed = [...app.querySelectorAll("details:not([open])")];
  closed.forEach(d => d.open = true); opened.push(...closed);
});
addEventListener("afterprint", () => { opened.forEach(d => d.open = false); opened = []; document.title = TITLE; });

function viewResults() {
  const a = st.answers, r = scoreAll(a), v = r.validity, date = st.finished || new Date().toLocaleDateString("es-ES"), p = st.person;
  const bad = r.unscorable || r.invalid.length, adj = adjustNotes(r);
  const risk = [40, 78, 134, 164, 181].some(i => a[i] === true);
  const facetsOf = id => Object.keys(FACETS).filter(f => f.split(".")[0] === id);
  const elevated = ["S", "C", "P", "SS", "CC", "PP", ...PERSONALITY, "A", "H", "N", "D", "B", "T", "R"].map(i => r.scales[i]).filter(s => s.scorable && s.tb >= 75);
  const scalesHtml = r.unscorable ? "" : Object.keys(GROUPS).map(g => profile(r, g)).join("");
  app.innerHTML = `<h1>Pre-análisis MCMI-IV</h1>
  <p class="mut">${[p.name, p.age && p.age + " años", p.sex, date].filter(Boolean).map(esc).join(" · ")}</p>
  ${[p.setting && "Situación actual: " + p.setting, p.concerns && "Lo que más preocupa: " + p.concerns].filter(Boolean).map(x => `<p class="mut printonly">${esc(x)}</p>`).join("")}
  <div class="actions row"><button class="pri" id="pdf">Guardar PDF</button><button id="c1">Copiar respuestas</button><button id="c2">Copiar resultados</button><button id="c3">Copiar todo</button></div>
  ${risk ? `<div class="note"><p><strong>Has marcado frases sobre hacerte daño o quitarte la vida.</strong> No hace falta esperar a que se revise este informe para hablarlo. En España puedes llamar gratis, a cualquier hora, al <strong>024</strong>; si hay peligro inmediato, al <strong>112</strong>. Coméntaselo también a tu psicólogo o psicóloga.</p></div>` : ""}
  <div class="note warn small"><strong>Cómo leer este informe</strong>${list(LIMITS)}</div>
  ${p.age && p.age < 18 ? '<div class="note bad"><p>Edad inferior a 18 años: el MCMI-IV no es aplicable.</p></div>' : ""}
  ${r.unanswered.length ? `<div class="note warn"><p>${r.unanswered.length} frases sin responder: ${r.unanswered.join(", ")}. Cuentan como 0 puntos, así que las escalas afectadas pueden salir más bajas.</p></div>` : ""}
  <h2>Validez</h2>
  ${r.unscorable ? '<div class="note bad"><p><strong>Inventario impuntuable:</strong> hay 14 o más frases sin responder.</p></div>' : ""}
  ${r.invalid.length ? `<div class="note bad"><strong>Protocolo inválido: no debe interpretarse</strong>${list(r.invalid)}</div>` : r.questionable.length ? `<div class="note warn"><strong>Protocolo cuestionable: interpretar con cautela</strong>${list(r.questionable)}</div>` : ""}
  <div class="scroll"><table><thead><tr><th>Índice</th><th class="num">PD</th><th class="num">TB</th><th style="padding-left:16px">Valoración</th></tr></thead><tbody>
  ${[["V", "Invalidez"], ["W", "Inconsistencia"], ["X", "Sinceridad"], ["Y", "Deseabilidad social"], ["Z", "Devaluación"]].map(([k, n]) => `<tr><td><span class="id">${k}</span>${n}</td><td class="num">${v[k].raw}</td><td class="num">${v[k].tb ?? "–"}</td><td style="padding-left:16px">${v[k].t}</td></tr>`).join("")}</tbody></table></div>
  ${adj.length ? `<div class="note warn"><strong>Ajustes pendientes, no aplicados aquí</strong>${list(adj)}</div>` : ""}
  ${bad ? "" : `<h2>Lo más destacado</h2>
  <p>Código de puntuaciones máximas: <strong>${r.code.map(s => `${s.id} ${s.name} (${s.tb})`).join(" / ")}</strong></p>
  ${elevated.length ? `<p>Escalas con tasa base de 75 o más. Las graves van primero, como recomienda el manual:</p><ul>${elevated.map(s => `<li><strong>${s.name}</strong> (${s.id}), TB ${s.tb}${arrows(s)}, ${s.level.t.toLowerCase()}. ${esc(SCALES[s.id].d)}</li>`).join("")}</ul>` : "<p>Ninguna escala llega a una tasa base de 75.</p>"}
  <p class="small mut">Las descripciones resumen lo que mide cada escala. No son conclusiones sobre ti.</p>`}
  ${r.unscorable ? "" : r.invalid.length ? `<details><summary><span class="noprint">Ver </span>puntuaciones (no interpretables)</summary>${scalesHtml}</details>` : `<h2>Perfil de escalas</h2>
  <p class="small mut">TB: tasa base sin ajustar (0-115). Pc: percentil. PD: puntuación directa. Las líneas marcan 60 (rasgos o síntomas), 75 (tipo o síndrome presente) y 85 (nivel de trastorno o síndrome prominente).${adj.length ? " ↑ y ↓ indican hacia dónde movería la escala el ajuste oficial; ahí el percentil es aproximado (~)." : ""}</p>${scalesHtml}
  <h2>Facetas de Grossman</h2><p class="small mut">Facetas de las tres escalas de personalidad más altas. En general solo son significativas con una tasa base de 75 o más.</p>
  ${r.top.map(s => `<h3>${s.id} ${s.name}</h3>${facetTable(r, facetsOf(s.id))}`).join("")}
  <details><summary><span class="noprint">Ver </span>las 45 facetas</summary>${facetTable(r, Object.keys(FACETS))}</details>`}
  <h2>Respuestas significativas</h2><p class="small mut">Frases que conviene comentar en consulta. No equivalen a un diagnóstico.</p>
  ${r.noteworthy.map(n => n.hits.length ? `<details><summary>${n.name}: <strong>${n.hits.length} de ${n.total}</strong>${n.min ? (n.hits.length >= n.min ? `, alcanza el mínimo del manual (${n.min})` : `, por debajo del mínimo del manual (${n.min})`) : ""}</summary><ul>${n.hits.map(i => `<li>${i}. ${esc(ITEMS[i - 1])}${i === 63 ? " (respondido Falso)" : ""}</li>`).join("")}</ul></details>` : "").join("")}
  <p class="small mut">Sin respuestas en: ${r.noteworthy.filter(n => !n.hits.length).map(n => n.name).join(", ") || "ninguna categoría"}.</p>
  <h2 class="newpage">Tus respuestas</h2><details><summary class="noprint">Ver las ${N} respuestas</summary><p class="small mut printonly">V: Verdadero. F: Falso. –: sin responder.</p><table><tbody>${ITEMS.map((t, i) => `<tr><td class="num">${i + 1}</td><td>${esc(t)}</td><td><strong>${a[i + 1] === true ? "V" : a[i + 1] === false ? "F" : "–"}</strong></td></tr>`).join("")}</tbody></table></details>
  <div class="row noprint" style="margin-top:30px"><button id="edit">Revisar respuestas</button><button class="link" id="del">Borrar todo de este navegador</button></div>`;
  const A = () => answersText(a, p, date), R = () => resultsText(r, p, date);
  document.getElementById("c1").onclick = () => copy(A(), "Respuestas copiadas");
  document.getElementById("c2").onclick = () => copy(R(), "Resultados copiados");
  document.getElementById("c3").onclick = () => copy(R() + "\n\n" + "=".repeat(60) + "\n\n" + A(), "Resultados y respuestas copiados");
  document.getElementById("edit").onclick = () => { st.cur = 1; go("quiz"); };
  document.getElementById("pdf").onclick = () => savePdf(p, date);
  document.getElementById("del").onclick = wipe;
}
render();
