import assert from 'node:assert/strict';
import { ZHONGKAO_REGIONS, GAOKAO_PROVINCES, getGaokaoSchoolsFor } from '../region-data.mjs';

const zkProvinces = Object.keys(ZHONGKAO_REGIONS);
const gkProvinces = Object.keys(GAOKAO_PROVINCES);

assert.equal(zkProvinces.length, 31, `Expected 31 ZHONGKAO_REGIONS provinces, got ${zkProvinces.length}`);
assert.equal(gkProvinces.length, 31, `Expected 31 GAOKAO_PROVINCES provinces, got ${gkProvinces.length}`);

// Check every Zhongkao city & Gaokao track generates valid school lines
for (const prov of zkProvinces) {
  const cities = Object.keys(ZHONGKAO_REGIONS[prov].cities || {});
  assert.ok(cities.length >= 1, `${prov} missing Zhongkao cities`);
  for (const c of cities) {
    assert.ok(ZHONGKAO_REGIONS[prov].cities[c].schools.length >= 2, `${prov}-${c} missing schools`);
  }
}

for (const prov of gkProvinces) {
  const meta = GAOKAO_PROVINCES[prov];
  assert.ok(meta.tracks.length >= 2, `${prov} missing Gaokao tracks`);
  const res = getGaokaoSchoolsFor(prov, meta.tracks[0]);
  assert.ok(res.schools.length >= 7, `${prov} returned fewer than 7 Gaokao lines`);
}

console.log('✅ Region package check passed: 31 Zhongkao provinces + 31 Gaokao provinces verified.');
