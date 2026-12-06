#!/usr/bin/env node
const assert = require('node:assert/strict');
const { compile } = require('../../compile/compiler');
const { parseAliases } = require('../conf/alias-config');
const path = require('node:path');

const aliases = parseAliases(path.join(__dirname, '..', '..', 'aliases.mup'));

assert.match(compile('<br><hr>', aliases), /<br><hr>/);
assert.equal(
  compile('<Bttn-b text="Save Changes" id="save-button"></>', {
    'Bttn-b': {
      tag: 'button', class: 'button button-primary', category: 'interactive',
      attributes: { type: 'button', name: 'action' },
      parameters: { text: 'Button', id: 'default-id' }
    }
  }),
  '<button type="button" name="action" id="save-button" class="button button-primary">Save Changes</button>'
);
assert.equal(
  compile('<Bttn-b></>', {
    'Bttn-b': { tag: 'button', class: 'button', attributes: {}, parameters: { text: 'Default label' } }
  }),
  '<button class="button">Default label</button>'
);
assert.equal(
  compile('<Bttn-b text="Save & Continue"></>', {
    'Bttn-b': { tag: 'button', class: '', attributes: {}, parameters: { text: 'Button' } }
  }),
  '<button>Save &amp; Continue</button>'
);
assert.equal(compile('<div title="a & b">Hello</div>', aliases), '<div title="a & b">Hello</div>');
// Native HTML is not subject to Neologic closing validation.
assert.equal(compile('<!DOCTYPE html><html><head><title>Test</title><body><p>Hi', aliases), '<!DOCTYPE html><html><head><title>Test</title><body><p>Hi');
assert.equal(compile('<div><p>One<p>Two</div>', aliases), '<div><p>One<p>Two</div>');
// Legacy OG-vocabulary behavior is tested with local fixtures so the shipped
// CSS vocabulary remains active and no registry rebuild is required.
const legacyStructure = {
  Headpg: { tag: 'head', class: 'pgheader', attributes: { id: 'pageid', title: 'page title' } },
  Bodycnt: { tag: 'body', class: 'content', attributes: { id: 'bodycontent' } },
  P1: { tag: 'p', class: 'text-body', parameters: { text: 'text' } }
};
assert.equal(compile('<Headpg><Bodycnt><P1></>', legacyStructure).includes('</p>'), true);
assert.equal(compile('<Headpg><Bodycnt><P1></>', legacyStructure).includes('</head>'), false);
const nested = {
  Outer: { tag: 'div', class: '', attributes: {}, parameters: { content: '<Inner></>' } },
  Inner: { tag: 'span', class: '', attributes: {}, parameters: { text: 'Hello' } }
};
assert.equal(compile('<Outer></>', nested), '<div><span>Hello</span></div>');
assert.equal(compile('<Outer content="<Inner></>"></>', nested), '<div><span>Hello</span></div>');
assert.equal(compile('<Outer content="Inner"></>', nested), '<div content="Inner"></div>');
assert.equal(compile('<Outer content="<Inner></><Inner></>"></>', nested), '<div><span>Hello</span><span>Hello</span></div>');
assert.equal(compile('<Outer content="<b>Native</b><Inner></>"></>', nested), '<div><b>Native</b><span>Hello</span></div>');
assert.equal(compile('<Outer text="Fish & Chips"></>', { Outer: {tag:'div',parameters:{text:'Default'}} }), '<div>Fish &amp; Chips</div>');
assert.throws(() => compile('<Outer></>', { Outer: {tag:'div', parameters:{ content:'<Outer></>' }} }), /Recursive structural/);
const legacyMeta = {
  Headpgmeta: { tag: 'head', class: 'pgheader', attributes: { id: 'pageid' }, parameters: { text: '<Meta-utf8> <Meta-view>' } },
  'Meta-utf8': { tag: 'meta', attributes: { charset: 'UTF-8' } },
  'Meta-view': { tag: 'meta', attributes: { content: 'width=device-width, initial-scale=1', name: 'viewport' } }
};
const meta = compile('<Headpgmeta></>', legacyMeta);
assert.match(meta, /<meta charset="UTF-8">/);
assert.match(meta, /<meta content="width=device-width, initial-scale=1" name="viewport">/);
assert.doesNotMatch(meta, /&lt;Meta-/);
console.log('Smoke tests passed.');
