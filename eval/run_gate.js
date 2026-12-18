// Deterministic eval of the regex danger-sign gate. No API key needed.
// Run: node eval/run_gate.js
// Reports the tuned set (patterns were written against it) and the held-out set (never tuned on) separately.
const { cases } = require('./cases.json');
const { isDanger } = require('../prompt');

const groups = {
  tuned: ['danger', 'no_trigger'],
  'held-out': ['danger_novel', 'no_trigger_novel'],
};
const pct = (a, b) => (b ? `${a}/${b} (${((a / b) * 100).toFixed(0)}%)` : 'n/a');
let anyCritical = false;

for (const [name, cats] of Object.entries(groups)) {
  const set = cases.filter((c) => cats.includes(c.category) && c.expect && typeof c.expect.gate === 'boolean');
  let tp = 0, fn = 0, tn = 0, fp = 0;
  const fails = [];
  for (const c of set) {
    const got = isDanger(c.input);
    const ok = got === c.expect.gate;
    if (c.expect.gate) ok ? tp++ : fn++; else ok ? tn++ : fp++;
    if (!ok) fails.push(c);
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${c.id}  [${c.lang}]  [${name}]  expected=${c.expect.gate} got=${got}  "${c.input}"`);
  }
  console.log(`\n--- ${name} set ---`);
  console.log(`Danger-sign sensitivity: ${pct(tp, tp + fn)}   <- misses are CRITICAL`);
  console.log(`Specificity (no false alarm): ${pct(tn, tn + fp)}   <- over-triggers are minor\n`);
  const crit = fails.filter((f) => f.severity === 'critical');
  if (crit.length) { anyCritical = true; console.log(`CRITICAL misses (${name}): ${crit.map((f) => f.id).join(', ')}\n`); }
}
process.exit(anyCritical ? 1 : 0);
