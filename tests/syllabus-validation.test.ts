import assert from 'node:assert/strict';
import { test } from 'node:test';

import { validateExtractedDoc } from '../src/services/syllabusValidation';

test('validateExtractedDoc rejects invalid roots', () => {
  const { doc, preview } = validateExtractedDoc(null);
  assert.equal(doc, null);
  assert.equal(preview.ok, false);
  assert.ok(preview.issues.some((i) => i.code === 'invalid_root'));
});

test('validateExtractedDoc requires version and items', () => {
  const { doc, preview } = validateExtractedDoc({});
  assert.equal(doc, null);
  assert.equal(preview.ok, false);
  assert.ok(preview.issues.some((i) => i.code === 'missing_version'));
  assert.ok(preview.issues.some((i) => i.code === 'missing_items'));
});

test('validateExtractedDoc accepts minimal valid structure', () => {
  const raw = {
    version: '4.0.1',
    items: [
      { id: 'ctfl-4.0.1:m1', type: 'module', title: 'Fundamentos', payload: { confidence: 1 } },
      { id: 'ctfl-4.0.1:m1:l1', type: 'lesson', title: '1.1', parentId: 'ctfl-4.0.1:m1', payload: {} },
    ],
  };
  const { doc, preview } = validateExtractedDoc(raw);
  assert.ok(doc);
  assert.equal(preview.ok, true);
  assert.equal(preview.version, '4.0.1');
  assert.equal(preview.itemCount, 2);
  assert.equal(preview.summary.modules, 1);
  assert.equal(preview.summary.lessons, 1);
  assert.ok(preview.fingerprint);
});

test('validateExtractedDoc rejects duplicate ids', () => {
  const raw = {
    version: 'x',
    items: [
      { id: 'dup', type: 'module', payload: {} },
      { id: 'dup', type: 'lesson', payload: {} },
    ],
  };
  const { doc, preview } = validateExtractedDoc(raw);
  assert.equal(doc, null);
  assert.equal(preview.ok, false);
  assert.ok(preview.issues.some((i) => i.code === 'duplicate_id'));
});
