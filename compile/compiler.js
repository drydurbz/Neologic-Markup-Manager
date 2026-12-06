#!/usr/bin/env node
const fs = require('node:fs');
const path = require('node:path');

const VOID_TAGS = new Set([
  'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link',
  'meta', 'param', 'source', 'track', 'wbr'
]);

function escapeText(value) {
  return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
function escapeAttr(value) {
  return escapeText(value).replace(/"/g, '&quot;');
}

// Reads quoted values as a single token, including values containing spaces.
function parseOpenContent(content) {
  const tokens = [];
  const re = /([A-Za-z_:][A-Za-z0-9:._-]*)\s*=\s*"([^\"]*)"|([A-Za-z_:][A-Za-z0-9:._-]*)\s*=\s*'([^']*)'|([^\s]+)/g;
  let match;
  while ((match = re.exec(content))) {
    if (match[1]) tokens.push({ name: match[1], value: match[2], assigned: true });
    else if (match[3]) tokens.push({ name: match[3], value: match[4], assigned: true });
    else tokens.push({ value: match[5], assigned: false });
  }
  return tokens;
}

function parseAttributesAndClasses(tokens, initialClasses, alias) {
  const classes = [...initialClasses];
  const attrs = {};
  const suppliedParams = {};

  for (const token of tokens) {
    if (token.assigned) {
      if (alias && Object.hasOwn(alias.parameters || {}, token.name)) {
        suppliedParams[token.name] = token.value;
      } else {
        attrs[token.name] = token.value;
      }
    } else if (/^[A-Za-z_:][A-Za-z0-9:._-]*$/.test(token.value)) {
      classes.push(token.value);
    } else {
      throw new Error(`Cannot interpret opening-tag token: ${token.value}`);
    }
  }
  return { classes, attrs, suppliedParams };
}


function compile(source, aliases, ancestors = [], contexts = {}, inherited = []) {
  const placeholder = /\{([A-Za-z][A-Za-z0-9_-]*)\}/g;
  const substitute = (value, supplied) => String(value).replace(placeholder, (_, key) => supplied[key] ?? '');
  function expandClasses(tag, rawClasses, active) {
    const result=[];
    for(const item of rawClasses) {
      if(item.startsWith('`')) {
        const key=item.slice(1);
        if(!contexts[key]) throw Error(`Unknown context modifier: ${key}`);
        const definition=contexts[key];
        const lowerTag=tag.toLowerCase();
        const match=rawClasses.find(v=>definition[`${lowerTag}.${v}`] !== undefined || definition[`*.${v}`] !== undefined);
        const value=(match ? (definition[`${lowerTag}.${match}`] ?? definition[`*.${match}`]) : undefined) ?? definition[lowerTag] ?? definition['*'] ?? '';
        if(value) result.push(...value.split(/\s+/).filter(Boolean));
      } else result.push(item);
    }
    for(const key of active) {
      if(!contexts[key]) throw Error(`Unknown inherited context: ${key}`);
      const definition=contexts[key];
      const lowerTag=tag.toLowerCase();
      const match=rawClasses.find(v=>definition[`${lowerTag}.${v}`] !== undefined || definition[`*.${v}`] !== undefined);
      const value=(match ? (definition[`${lowerTag}.${match}`] ?? definition[`*.${match}`]) : undefined) ?? definition[lowerTag] ?? definition['*'] ?? '';
      if(value) result.push(...value.split(/\s+/).filter(Boolean));
    }
    return result;
  }
  // Alias invocations have one syntax everywhere: <Alias ...>.
  // Parameters containing markup are compiled through this same function.
  const stack = [];
  const activeContext = () => stack.length ? stack[stack.length-1].active : inherited;
  const tagPattern = /<!--[^]*?-->|<![^>]*>|<\/?>|<\/([A-Za-z][A-Za-z0-9_-]*)\s*>|<([A-Za-z][A-Za-z0-9_-]*)((?:"[^"]*"|'[^']*'|[^'">])*)>/g;
  let output = '';
  let cursor = 0;

  function renderParameter(value, chain, passedContext) {
    const text = String(value);
    // Ordinary values remain text; actual markup uses the ordinary compiler.
    return /<\/?[A-Za-z][A-Za-z0-9_-]*(?:\s|\/?>)/.test(text)
      ? compile(text, aliases, chain, contexts, passedContext)
      : escapeText(text);
  }

  function closeImplicit(nextTag) {
    // Keep shorthand scope correct without rewriting browser HTML rules.
    if (nextTag === 'body' || nextTag === 'frameset') {
      while (stack.length && stack[stack.length - 1].tag.toLowerCase() === 'head') stack.pop();
    }
  }

  let match;
  while ((match = tagPattern.exec(source))) {
    output += source.slice(cursor, match.index);
    cursor = tagPattern.lastIndex;
    if (match[0].startsWith('<!')) { output += match[0]; continue; }
    if (match[0] === '</>') {
      const open = stack.pop();
      if (!open) throw new Error('Found </> with no open Neologic alias');
      output += `</${open.tag}>`;
      continue;
    }
    if (match[1]) {
      const closingTag = match[1];
      if (Object.hasOwn(aliases, closingTag)) {
        const tag = aliases[closingTag].tag;
        const index = stack.findLastIndex(x => x.name === closingTag);
        if (index >= 0) stack.splice(index);
        output += `</${tag}>`;
      } else {
        const index = stack.findLastIndex(x => x.tag.toLowerCase() === closingTag.toLowerCase());
        if (index >= 0) stack.splice(index);
        output += match[0];
      }
      continue;
    }
    const name = match[2];
    const content = match[3] || '';
    const alias = aliases[name];
    const tag = alias ? alias.tag : name;
    closeImplicit(tag.toLowerCase());
    if (!alias) { output += match[0]; continue; }
    if (ancestors.includes(name)) {
      throw new Error(`Recursive structural alias reference: ${[...ancestors, name].join(' -> ')}`);
    }

    const parsed = parseAttributesAndClasses(parseOpenContent(content), alias.class ? alias.class.split(/\s+/).filter(Boolean) : [], alias);
    const supplied={...parsed.attrs,...parsed.suppliedParams};
    const placeholders=new Set();
    for(const value of [alias.class,...Object.values(alias.attributes||{}),...Object.values(alias.parameters||{})]) {
      for(const m of String(value).matchAll(/\{([A-Za-z][A-Za-z0-9_-]*)\}/g))placeholders.add(m[1]);
    }
    for(const name of placeholders)delete parsed.attrs[name];
    if(parsed.attrs.class) {
      parsed.classes.push(...parsed.attrs.class.split(/\s+/).filter(Boolean));
      delete parsed.attrs.class;
    }
    // Any placeholder name is valid; no compiler-level parameter registration required.
    parsed.classes=parsed.classes.map(v=>substitute(v,supplied)).flatMap(v=>v.split(/\s+/).filter(Boolean));
    const localContexts=parsed.classes.filter(v=>v.startsWith('`')).map(v=>v.slice(1));
    const inheritedContexts=activeContext();
    const combinedContexts=[...new Set([...inheritedContexts,...localContexts])];
    for(const [key,value] of Object.entries(parsed.attrs)) parsed.attrs[key]=substitute(value,supplied);

    for (const [key, value] of Object.entries(alias.attributes || {})) {
      if (!(key in parsed.attrs)) parsed.attrs[key] = substitute(value, supplied);
    }
    let inner = '';
    const params = alias.parameters || {};
    for (const [key, defaultValue] of Object.entries(params)) {
      const value = substitute(parsed.suppliedParams[key] ?? defaultValue, supplied);
      if (value === undefined || value === '') continue;
      if (key === 'text' || /<\/?[A-Za-z][A-Za-z0-9_-]*(?:\s|\/?>)/.test(String(value))) {
        inner += renderParameter(value, [...ancestors, name], combinedContexts);
      } else if (!(key in parsed.attrs)) {
        parsed.attrs[key] = value;
      }
    }
    const mergedClasses = [...new Set(expandClasses(tag, parsed.classes, inheritedContexts))];
    if (mergedClasses.length) parsed.attrs.class = [...new Set([...(parsed.attrs.class || '').split(/\s+/).filter(Boolean), ...mergedClasses])].join(' ');
    const attrText = Object.entries(parsed.attrs).map(([key,value]) => value === '' ? ` ${key}` : ` ${key}="${escapeAttr(value)}"`).join('');
    output += `<${tag}${attrText}>`;
    if (!VOID_TAGS.has(tag.toLowerCase())) {
      stack.push({ name, tag, active: combinedContexts });
      output += inner;
    }
  }
  output += source.slice(cursor);
  return output;
}

function expandSnippets(source, file) {
  if (!fs.existsSync(file)) return source;
  const snippets={};let current=null;
  for(const line of fs.readFileSync(file,'utf8').split(/\r?\n/)) {
    const m=line.trim().match(/^\[([A-Za-z][A-Za-z0-9_-]*)\]$/);
    if(m){current=m[1];snippets[current]=[];}
    else if(current)snippets[current].push(line);
  }
  function expand(text, chain=[]) {
    return text.replace(/\[\[([A-Za-z][A-Za-z0-9_-]*)\]\]/g, (_,name)=>{
      if(!Object.hasOwn(snippets,name))throw Error(`Unknown snippet: ${name}`);
      if(chain.includes(name))throw Error(`Recursive snippet: ${[...chain,name].join(' -> ')}`);
      return expand(snippets[name].join('\n').trim(),[...chain,name]);
    });
  }
  return expand(source);
}

function main() {
  const args = process.argv.slice(2);
  const input = args.find(arg => !arg.startsWith('-'));
  if (!input) {
    console.error('Usage: node compiler.js input.mup [-o output.html]');
    process.exitCode = 1;
    return;
  }
  const outIndex = args.indexOf('-o');
  const outputPath = outIndex >= 0 ? args[outIndex + 1] : null;
  const aliasesPath = path.join(__dirname, '..', 'src', 'conf', 'aliases.json');
  if (!fs.existsSync(aliasesPath)) throw new Error('aliases.json not found. Run node build.js first.');
  const aliases = JSON.parse(fs.readFileSync(aliasesPath, 'utf8'));
  const source = expandSnippets(fs.readFileSync(input, 'utf8'), path.join(__dirname,'..','favorites','verse.mup'));
  const contextPath=path.join(__dirname,'..','src','conf','context.json');
  const contexts=fs.existsSync(contextPath) ? JSON.parse(fs.readFileSync(contextPath,'utf8')) : {};
  const html = compile(source, aliases, [], contexts);
  if (outputPath) fs.writeFileSync(outputPath, html);
  else process.stdout.write(html + '\n');
}

if (require.main === module) {
  try { main(); } catch (error) {
    console.error(`Compile error: ${error.message}`);
    process.exitCode = 1;
  }
}
module.exports = { compile, parseOpenContent };
