// Texto plano para copiar al portapapeles.
const LIMITS = [
  "Pre-análisis orientativo, NO clínico. Debe revisarlo un profesional de la psicología.",
  "Corrección NO oficial: la corrección válida del MCMI-IV se hace en la plataforma de Pearson.",
  "El manual no publica qué ítems puntúan al responder Falso. Se han deducido de su contenido.",
  "Las tasas base se muestran SIN ajustar: el manual indica cuándo se ajustan y en qué sentido, pero no cuánto.",
  "El MCMI-IV está baremado con adultos que buscan o reciben atención psicológica, no con población general."
];
const pad = (s, n) => String(s).padEnd(n);
const lpad = (s, n) => String(s).padStart(n);
const arrows = s => s.adj.length === 2 ? "↑↓" : s.adj[0] === "sube" ? "↑" : s.adj[0] === "baja" ? "↓" : "";

function headerText(p, date) {
  const l = [];
  if (p.name) l.push(`Nombre o código: ${p.name}`);
  if (p.age) l.push(`Edad: ${p.age}`);
  if (p.sex) l.push(`Sexo: ${p.sex}`);
  if (p.setting) l.push(`Situación actual: ${p.setting}`);
  if (p.concerns) l.push(`Lo que más preocupa: ${p.concerns}`);
  l.push(`Fecha: ${date}`);
  return l.join("\n");
}

function answersText(a, p, date) {
  return `MCMI-IV - RESPUESTAS\n${headerText(p, date)}\nV = Verdadero, F = Falso, - = sin responder\n\n` +
    ITEMS.map((t, i) => `${lpad(i + 1, 3)}. [${a[i + 1] === true ? "V" : a[i + 1] === false ? "F" : "-"}] ${t}`).join("\n");
}

function adjustNotes(r) {
  const n = [];
  if (r.adjust.x) n.push(`Sinceridad (X) = ${r.validity.X.raw}, ${r.adjust.x === "sube" ? "inferior a 21: la corrección oficial AUMENTARÍA" : "superior a 60: la corrección oficial REDUCIRÍA"} las tasas base de todas las escalas de personalidad y síndromes.`);
  if (r.adjust.acSum > 0) n.push(`Ansiedad (A) y Depresión mayor (CC) superan 75 en ${r.adjust.acSum} puntos en total: la corrección oficial REDUCIRÍA las escalas 2A, 2B, 8B, S y C.`);
  return n;
}

function resultsText(r, p, date) {
  const L = ["MCMI-IV - PRE-ANÁLISIS DE RESULTADOS", headerText(p, date), "", "AVISOS", ...LIMITS.map(x => "- " + x)];
  if (p.age && p.age < 18) L.push("- Edad inferior a 18 años: el MCMI-IV no es aplicable.");
  if (r.unanswered.length) L.push(`- Ítems sin responder (${r.unanswered.length}): ${r.unanswered.join(", ")}. Cuentan como 0 puntos; el sistema oficial les asigna una respuesta típica que el manual no publica.`);
  L.push("", "VALIDEZ");
  if (r.unscorable) L.push("INVENTARIO IMPUNTUABLE: 14 o más ítems sin responder.");
  if (r.invalid.length) L.push("PROTOCOLO INVÁLIDO, no debe interpretarse:", ...r.invalid.map(x => "- " + x));
  else if (r.questionable.length) L.push("PROTOCOLO CUESTIONABLE, interpretar con cautela:", ...r.questionable.map(x => "- " + x));
  const v = r.validity;
  L.push(`V  Invalidez       PD ${v.V.raw}  ${v.V.t}`, `W  Inconsistencia  PD ${v.W.raw}  ${v.W.t}`);
  if (v.W.pairs.length) L.push(`   Pares discrepantes: ${v.W.pairs.map(x => x.join("-")).join(", ")}`);
  [["X", "Sinceridad"], ["Y", "Deseabilidad"], ["Z", "Devaluación"]].forEach(([k, n]) =>
    L.push(`${k}  ${pad(n, 14)}  PD ${v[k].raw}  TB ${v[k].tb ?? "-"}  ${v[k].t}`));
  const adj = adjustNotes(r);
  if (adj.length) L.push("", "AJUSTES QUE CORRESPONDERÍAN (no aplicados)", ...adj.map(x => "- " + x));
  if (!r.unscorable) {
    if (!r.invalid.length) L.push("", `CÓDIGO DE PUNTUACIONES MÁXIMAS (1-8B, TB >= 60): ${r.code.map(s => `${s.id} ${s.name} (${s.tb})`).join(" / ") || "ninguna"}`);
    L.push("", `ESCALAS${r.invalid.length ? " (NO INTERPRETABLES)" : ""}`, "PD = puntuación directa, TB = tasa base sin ajustar, Pc = percentil",
      "TB >= 60 rasgos o síntomas; >= 75 tipo de personalidad o síndrome presente; >= 85 nivel de trastorno o síndrome prominente");
    if (adj.length) L.push("↑/↓ = sentido del ajuste oficial pendiente; en esas escalas el percentil (~) es solo aproximado");
    for (const g in GROUPS) {
      L.push("", GROUPS[g]);
      inGroup(r, g).forEach(s => L.push(s.scorable
        ? `${pad(s.id, 3)}${pad(s.name, 24)} PD ${lpad(s.raw, 2)}/${s.max}  TB ${lpad(s.tb, 3)}${pad(arrows(s), 2)}  Pc ${s.adj.length ? "~" : " "}${lpad(s.pc, 2)}  ${s.level.t}${s.missing ? ` (${s.missing} sin responder)` : ""}`
        : `${pad(s.id, 3)}${pad(s.name, 24)} Impuntuable (${s.missing} ítems sin responder)`));
    }
    L.push("", "FACETAS DE GROSSMAN", "Se interpretan si su escala tiene TB >= 60; en general son significativas con TB >= 75 (marcadas con *)");
    Object.values(r.facets).forEach(f => L.push(f.scorable
      ? `${pad(f.id, 5)}${pad(f.name, 40)} PD ${lpad(f.raw, 2)}/${pad(f.max, 2)}  TB ${lpad(f.tb, 3)}  Pc ${lpad(f.pc, 2)}${!r.invalid.length && facetRelevant(r, f) ? " *" : ""}`
      : `${pad(f.id, 5)}${pad(f.name, 40)} Impuntuable`));
  }
  L.push("", "RESPUESTAS SIGNIFICATIVAS (ítems que conviene explorar, no son diagnósticos)");
  r.noteworthy.forEach(n => {
    L.push(`${n.name}: ${n.hits.length}/${n.total}${n.min ? ` (el manual pide ${n.min} o más${n.hits.length >= n.min ? ": SE ALCANZA" : ": no se alcanza"})` : ""}`);
    n.hits.forEach(i => L.push(`   ${i}. ${ITEMS[i - 1]}${i === 63 ? " [respondido Falso]" : ""}`));
  });
  return L.join("\n");
}

const facetRelevant = (r, f) => f.scorable && f.tb >= 75 && r.scales[f.parent].scorable && r.scales[f.parent].tb >= 60;
