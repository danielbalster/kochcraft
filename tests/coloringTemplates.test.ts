import assert from 'node:assert/strict';
import { test } from 'node:test';
import { coloringTemplates, findColoringTemplate } from '../src/lib/coloringTemplates.ts';

test('coloring templates cover twelve typical dish types with unique ids', () => {
  assert.equal(coloringTemplates.length, 12);
  assert.equal(new Set(coloringTemplates.map((template) => template.id)).size, 12);
  assert.deepEqual(
    coloringTemplates.map((template) => template.id),
    ['pizza', 'burger', 'spaghetti', 'suppe', 'salat', 'auflauf', 'pfannkuchen', 'eis', 'kuchen', 'donut', 'brot', 'sushi'],
  );
  for (const template of coloringTemplates) {
    assert.ok(template.name.trim().length > 0);
    assert.ok(template.description.trim().length > 0);
  }
  assert.equal(findColoringTemplate('pizza').name, 'Pizza');
});

test('coloring artwork uses black outlines and white fills without text or dark fills', () => {
  for (const template of coloringTemplates) {
    const art = template.art.trim();
    assert.ok(art.length > 100, `${template.id} needs line art`);
    assert.ok(!/<text/i.test(art), `${template.id} must not contain text`);
    assert.ok(!/fill="(?!none|#fff|#ffffff)/i.test(art), `${template.id} must only use white fills`);
    assert.ok(!/stroke="(?!none|#000|#000000)/i.test(art), `${template.id} must only use black outlines`);
    assert.ok(/fill="#fff"/i.test(art), `${template.id} should use white foreground shapes`);
  }
});
