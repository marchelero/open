'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  describeTool, kindForTool, kindInfo, actionLine, modelFamily, prettyModelId,
  modelKey, modelIdOf, providerOf, KINDS
} = require('../lib/actions');

test('tool names map to visual action kinds', () => {
  const cases = {
    write: 'write', edit: 'write', apply_patch: 'write', multiedit: 'write',
    read: 'read', grep: 'read', glob: 'read', list: 'read',
    shell: 'shell', bash: 'shell', powershell: 'shell',
    webfetch: 'research', websearch: 'research', context7: 'research',
    browser: 'browse', skill: 'skill', subagent: 'delegate', task: 'delegate',
    todowrite: 'plan', question: 'speak', review: 'review', desconocida: 'work'
  };
  for (const [tool, kind] of Object.entries(cases)) {
    assert.equal(kindForTool(tool), kind, tool);
  }
  assert.equal(kindForTool('SHELL'), 'shell');
  assert.equal(kindForTool('read_file'), 'read');
  assert.equal(kindForTool(''), 'work');
});

test('write/edit actions: pencil prop, no partner, file basename target', () => {
  const w = describeTool('write', { filePath: '/home/me/proj/src/office/scene.js' });
  assert.equal(w.kind, 'write');
  assert.equal(w.partner, null);
  assert.equal(w.prop, 'pencil');
  assert.equal(w.target, 'scene.js');
  assert.equal(actionLine(w.kind, w.target), 'escribe scene.js');
  const e = describeTool('edit', { filePath: 'C:\\proj\\src\\app.js', oldString: 'a', newString: 'b' });
  assert.equal(e.kind, 'write');
  assert.equal(e.target, 'app.js');
});

test('read actions: no forced partner (glasses vary by character)', () => {
  const r = describeTool('read', { filePath: '/x/docs/README.md' });
  assert.equal(r.kind, 'read');
  assert.equal(r.target, 'README.md');
  assert.equal(r.partner, null);
  assert.equal(r.prop, 'book');
  const g = describeTool('grep', { pattern: 'renderOffice', path: 'src' });
  assert.equal(g.kind, 'read');
  assert.equal(g.target, 'renderOffice');
});

test('interactive actions declare their partner character', () => {
  assert.equal(describeTool('shell', { command: 'npm test' }).partner, 'operator');
  assert.equal(describeTool('skill', { id: 'caveman' }).partner, 'librarian');
  assert.equal(describeTool('subagent', { agent: 'code-reviewer', description: 'Revisar escena' }).partner, 'boss');
  assert.equal(describeTool('webfetch', { url: 'https://opencode.ai/docs/build/api' }).partner, 'scout');
  assert.equal(describeTool('todowrite', { todos: [{ content: 'Mapear SSE', status: 'pending' }] }).partner, 'assistant');
  for (const kind of Object.values(KINDS)) {
    if (kind.partner) assert.ok(['operator', 'librarian', 'boss', 'scout', 'assistant'].includes(kind.partner), kind.partner);
  }
});

test('targets are sanitized and truncated', () => {
  const cmd = describeTool('shell', { command: '  \n  FOO=1 node --test .opencode/office/test\nsegunda linea' });
  assert.equal(cmd.kind, 'shell');
  assert.equal(cmd.target, 'node --test .opencode/office/test');
  assert.ok(cmd.target.length <= 60);

  const long = describeTool('write', { filePath: 'a/'.repeat(60) + 'archivo-con-nombre-muy-largo.js' });
  assert.ok(long.target.length <= 48);
  assert.ok(!long.target.includes('/'));

  const web = describeTool('webfetch', { url: 'https://opencode.ai/docs/build/api?token=supersecreto#hash' });
  assert.equal(web.target, 'opencode.ai/docs/build/api');
  assert.ok(!web.target.includes('supersecreto'));

  const skill = describeTool('skill', { id: 'caveman\u0000<script>' });
  assert.ok(!skill.target.includes('\u0000'));
  assert.ok(!skill.target.includes('<'));
});

test('shell commands redact inline secrets, env assignments and query tokens', () => {
  const cmd = describeTool('shell', {
    command: 'API_KEY=sk-supersecreto123 curl -H "Authorization: Bearer abcdef123456789" "https://api.test/x?token=otro-secreto&x=1"'
  });
  assert.equal(cmd.kind, 'shell');
  assert.ok(cmd.target.startsWith('curl '));
  assert.ok(!cmd.target.includes('supersecreto'));
  assert.ok(!cmd.target.includes('abcdef123456789'));
  assert.ok(!cmd.target.includes('otro-secreto'));
  assert.match(cmd.target, /Bearer \*\*\*/);
  const tokenCmd = describeTool('shell', { command: 'curl "https://api.test/x?token=otro-secreto"' });
  assert.ok(!tokenCmd.target.includes('otro-secreto'));
  assert.match(tokenCmd.target, /token=\*\*\*/);
  assert.ok(describeTool('shell', { command: 'ghp_abcdefgh12345678 deploy' }).target.startsWith('***'));
});

test('todo target and delegate target use useful labels', () => {
  const plan = describeTool('todowrite', { todos: [{ content: 'Diseñar pods', status: 'in_progress' }] });
  assert.equal(plan.kind, 'plan');
  assert.equal(plan.target, 'Diseñar pods');
  const del = describeTool('subagent', { agent: 'code-reviewer', description: 'Revisar escena' });
  assert.equal(del.kind, 'delegate');
  assert.match(del.target, /code-reviewer/);
  assert.match(del.target, /Revisar escena/);
});

test('model helpers: families, bosses, keys', () => {
  assert.equal(modelFamily('deepseek-v4.1-flash'), 'DeepSeek');
  assert.equal(modelFamily('mimo-v2.5'), 'MiMo');
  assert.equal(modelFamily('gpt-6-luna'), 'GPT');
  assert.equal(modelFamily('claude-sonnet-4.6'), 'Claude');
  assert.equal(modelFamily('gemini-2.5-pro'), 'Gemini');
  assert.equal(modelFamily('modelo-raro'), '');
  assert.equal(prettyModelId('deepseek-v4.1-flash'), 'DeepSeek');
  assert.equal(prettyModelId('mimo-v2.5'), 'MiMo');
  assert.match(prettyModelId('modelo-raro-extra-largo', 12), /^Modelo/);

  const key = modelKey({ id: 'deepseek-v4.1-flash', providerID: 'opencode-go' });
  assert.equal(key, 'model:opencode-go/deepseek-v4.1-flash');
  assert.equal(modelKey('GPT-6'), 'model:gpt-6');
  assert.equal(modelKey(null), 'model:desconocido');
  assert.equal(modelIdOf({ id: 'x-1', providerID: 'p' }), 'x-1');
  assert.equal(providerOf({ id: 'x-1', providerID: 'p' }), 'p');
  assert.equal(kindInfo('write').label, 'Escribiendo');
  assert.equal(kindInfo('nope').label, 'Trabajando');
});
