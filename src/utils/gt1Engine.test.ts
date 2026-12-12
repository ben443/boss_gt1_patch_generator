import test from 'node:test';
import assert from 'node:assert/strict';
import {
  INITIAL_PATCHES,
  applyLocalAIToneRequest,
  calculateVolumeNormalization,
  clonePatch,
  detectAssignConflicts,
  exportToTslJson,
  parseTslJson,
} from './gt1Engine';

test('BOSS GT-1 .tsl export and import preserves device format and patch parameters', () => {
  const samplePatches = INITIAL_PATCHES.slice(0, 2);
  const tslString = exportToTslJson('My GT-1 Gig Set', samplePatches);
  const raw = JSON.parse(tslString);

  assert.equal(raw.device, 'GT-1');
  assert.equal(raw.formatRev, '0001');
  assert.equal(raw.patchList.length, 2);

  const reimported = parseTslJson(tslString);
  assert.equal(reimported.name, 'My GT-1 Gig Set');
  assert.equal(reimported.patches.length, 2);
  assert.equal(reimported.patches[0].name, 'X-CRUNCH STUDIO');
  assert.equal(reimported.patches[1].blocks.PDL.params.POS, 40);
});

test('AI tone engine builds Dire Straits Money for Nothing parked wah at 40%', () => {
  const basePatch = clonePatch(INITIAL_PATCHES[0]);
  const res = applyLocalAIToneRequest(
    basePatch,
    'tone to play Money for Nothing by Dire Straits',
    'auto'
  );

  assert.equal(res.resolvedMode, 'new');
  assert.equal(res.updatedPatch.blocks.PDL.enabled, true);
  assert.equal(res.updatedPatch.blocks.PDL.selectedModel, 'CRY WAH');
  assert.equal(res.updatedPatch.blocks.PDL.params.POS, 40);
  assert.equal(res.updatedPatch.blocks.PREAMP.selectedModel, 'BRIT STACK');
  assert.equal(res.updatedPatch.blocks.OD_DS.enabled, false);
});

test('AI tone engine applies surgical parameter tweak and returns before/after diffs', () => {
  const basePatch = clonePatch(INITIAL_PATCHES[0]);
  assert.equal(basePatch.blocks.PREAMP.params.TREBLE, 60);
  assert.equal(basePatch.blocks.DELAY.params.FX_LVL, 30);

  const res = applyLocalAIToneRequest(
    basePatch,
    'less treble and a quieter delay',
    'auto'
  );

  assert.equal(res.resolvedMode, 'tweak');
  assert.equal(res.updatedPatch.blocks.PREAMP.params.TREBLE, 48);
  assert.equal(res.updatedPatch.blocks.DELAY.params.FX_LVL, 18);
  assert.ok(res.changes.some((c) => c.label === 'TREBLE' && c.before === '60' && c.after === '48'));
  assert.ok(res.changes.some((c) => c.label === 'DELAY' && c.before === '30' && c.after === '18'));
});

test('CTL1/EXP1 assign conflict detector flags duplicate targets', () => {
  const patch = clonePatch(INITIAL_PATCHES[0]);
  assert.equal(detectAssignConflicts(patch.assigns).length, 0);

  patch.assigns.push({
    id: 'conflict-row',
    enabled: true,
    source: 'EXP1 SW',
    mode: 'TOGGLE',
    targetBlock: 'OD_DS',
    targetParam: 'ON/OFF',
    min: 0,
    max: 1,
    ledColor: 'RED',
  });

  const conflicts = detectAssignConflicts(patch.assigns);
  assert.equal(conflicts.length, 1);
  assert.match(conflicts[0], /Conflict on OD_DS/);
});

test('LEVEL VOLUME normalizer computes patch level adjustments to match reference LUFS', () => {
  const result = calculateVolumeNormalization(
    INITIAL_PATCHES,
    'U01',
    ['U01', 'U02', 'U04', 'U05']
  );

  assert.equal(result.referenceLufs, -14.2);
  assert.equal(result.adjustments.length, 3);
  const cleanAdj = result.adjustments.find((a) => a.patchId === 'U05');
  assert.ok(cleanAdj);
  assert.ok(cleanAdj.afterLevel > cleanAdj.beforeLevel);
});
