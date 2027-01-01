// Motor de corrección. Sin acceso a la página: recibe respuestas y devuelve resultados.
// answers: {número de ítem: true (Verdadero) | false (Falso)}; ausente = sin responder.
const PERSONALITY = ["1","2A","2B","3","4A","4B","5","6A","6B","7","8A","8B"];
const SEVERE = ["S","C","P"];
// Orden del manual (Object.keys pondría 1, 3, 5 y 7 antes que 2A).
const SCALE_ORDER = [...PERSONALITY, ...SEVERE, "A", "H", "N", "D", "B", "T", "R", "SS", "CC", "PP"];
const inGroup = (r, g) => SCALE_ORDER.map(i => r.scales[i]).filter(s => s.group === g);
const AC_ADJUSTED = ["2A","2B","8B","S","C"];

const answered = (a, i) => typeof a[Math.abs(i)] === "boolean";
const scores = (a, i) => a[Math.abs(i)] === (i > 0);

function sumItems(a, items, weight) {
  let raw = 0, missing = 0;
  items.forEach(i => { if (!answered(a, i)) missing++; else if (scores(a, i)) raw += weight; });
  return { raw, missing };
}

function levelOf(tb, group) {
  const syndrome = group === "C" || group === "CG";
  if (tb >= 85) return { k: 3, t: syndrome ? "Síndrome prominente" : "Nivel de trastorno" };
  if (tb >= 75) return { k: 2, t: syndrome ? "Síndrome presente" : "Tipo de personalidad" };
  if (tb >= 60) return { k: 1, t: syndrome ? "Síntomas sugeridos" : "Rasgos / estilo" };
  return { k: 0, t: "Sin elevación" };
}

function percentile(id, tb) {
  const r = PC[id].find(([lo, hi]) => tb >= lo && tb <= hi);
  return r ? r[2] : null;
}

function scoreAll(a) {
  const unanswered = ITEMS.map((_, i) => i + 1).filter(i => !answered(a, i));

  const V = VALIDITY.V.filter(i => a[i] === true).length;
  const pairs = VALIDITY.W.filter(([x, y]) => answered(a, x) && answered(a, y) && a[x] !== a[y]);
  const W = pairs.length;
  // X cuenta las respuestas afirmativas a los 121 ítems de las escalas 1-8B (cap. 4 y 5).
  const X = VALIDITY.X.filter(i => a[i] === true).length;
  const Y = sumItems(a, VALIDITY.Y, 1).raw, Z = sumItems(a, VALIDITY.Z, 1).raw;
  const validity = {
    V: { raw: V, t: V === 0 ? "Aceptable" : V === 1 ? "Cuestionable" : "Inválido" },
    W: { raw: W, pairs, t: W <= 8 ? "Aceptable" : W <= 19 ? "Cuestionable" : "Inválido" },
    X: { raw: X, tb: X < 7 || X > 114 ? null : X >= 99 ? 100 : TB_X[X - 7],
      t: X < 7 || X > 114 ? "Inválido" : X < 21 ? "Posible minimización de los síntomas" : X <= 60 ? "Aceptable" : "Posible exageración de los síntomas" },
    Y: { raw: Y, tb: TB_Y[Y], t: TB_Y[Y] >= 75 ? "Tendencia a dar una imagen favorable" : "Sin elevación" },
    Z: { raw: Z, tb: TB_Z[Z], t: TB_Z[Z] >= 75 ? "Tendencia a describirse de forma muy negativa, o petición de ayuda" : "Sin elevación" }
  };

  const scales = {};
  for (const id in SCALES) {
    const s = SCALES[id], p = sumItems(a, s.proto, 2), o = sumItems(a, s.otros, 1);
    const raw = p.raw + o.raw, missing = p.missing + o.missing, scorable = missing < 5;
    const tb = scorable ? TB[id][raw] : null;
    scales[id] = { id, name: s.n, group: s.g, raw, max: s.max, missing, scorable, tb,
      pc: scorable ? percentile(id, tb) : null, level: scorable ? levelOf(tb, s.g) : null, adj: [] };
  }

  // Ajustes: el manual dice cuándo y en qué sentido se aplican, pero no su magnitud.
  const over = id => scales[id].scorable ? Math.max(0, scales[id].tb - 75) : 0;
  const adjust = { x: X < 21 ? "sube" : X > 60 ? "baja" : null, acSum: over("A") + over("CC") };
  Object.values(scales).forEach(s => {
    if (adjust.x) s.adj.push(adjust.x);
    if (adjust.acSum > 0 && AC_ADJUSTED.includes(s.id)) s.adj.push("baja");
    s.adj = [...new Set(s.adj)];
  });

  const facets = {};
  for (const id in FACETS) {
    const [name, items] = FACETS[id], r = sumItems(a, items, 1), scorable = r.missing < 5;
    const [tb, pc] = scorable ? FACET_TB[id][r.raw] : [null, null];
    facets[id] = { id, name, parent: id.split(".")[0], raw: r.raw, max: items.length, missing: r.missing, scorable, tb, pc };
  }

  const rank = ids => ids.map(i => scales[i]).filter(s => s.scorable && s.tb >= 60).sort((x, y) => y.tb - x.tb);
  const code = rank(PERSONALITY).slice(0, 3);
  const top = rank([...PERSONALITY, ...SEVERE]).slice(0, 3);

  const noteworthy = NOTEWORTHY.map(([name, items, min]) => ({
    name, total: items.length, min, hits: items.filter(i => answered(a, i) && scores(a, i)).map(Math.abs)
  }));

  const unscorable = unanswered.length >= 14;
  const invalid = [];
  if (V > 1) invalid.push(`Escala V (Invalidez) = ${V}: posible respuesta aleatoria.`);
  if (W > 19) invalid.push(`Escala W (Inconsistencia) = ${W}: respuestas contradictorias en ítems de contenido similar.`);
  if (X < 7 || X > 114) invalid.push(`Escala X (Sinceridad) = ${X}: fuera del rango interpretable (7-114).`);
  if (PERSONALITY.every(i => scales[i].scorable && scales[i].tb < 60))
    invalid.push("Todas las escalas 1-8B tienen una tasa base inferior a 60: no aparece un patrón de personalidad claro.");
  const questionable = [];
  if (V === 1) questionable.push("La escala V (Invalidez) es 1.");
  if (W >= 9 && W <= 19) questionable.push(`La escala W (Inconsistencia) es ${W}.`);

  return { unanswered, unscorable, invalid, questionable, validity, scales, adjust, facets, code, top, noteworthy };
}

if (typeof module !== "undefined") module.exports = { scoreAll };
