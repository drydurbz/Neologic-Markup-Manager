#!/usr/bin/env node
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const readline = require('node:readline');
const { parseAliases } = require('./src/conf/alias-config');

const root = __dirname;
const configPath = path.join(root, 'aliases.mup');
const buildPath = path.join(root, 'src', 'build.js');
const compilerPath = path.join(root, 'compile', 'compiler.js');
const inputPath = path.join(root, 'compile', 'input', 'compiletohtml.mup');
const outputPath = path.join(root, 'compile', 'output', 'composition.html');
const contextPath = path.join(root, 'context.mup');
const vocabDir = path.join(root, 'src', 'vocab');
const contextDir = path.join(root, 'src', 'context', 'archive');
const pocketPath = path.join(root, 'favorites', 'pocket.mup');
const versePath = path.join(root, 'favorites', 'verse.mup');
const rootHelpPath = path.join(root, 'README.txt');
const favoritesHelpPath = path.join(root, 'favorites', 'README.txt');
const vocabHelpPath = path.join(vocabDir, 'README.txt');
const contextHelpPath = path.join(root, 'src', 'context', 'README.txt');
const compileHelpPath = path.join(root, 'compile', 'README.txt');
const configHelpPath = path.join(root, 'src', 'conf', 'README.txt');
const helpHint = 'Press H for help.';
function showHelp(file = rootHelpPath) {
  const selected = fs.existsSync(file) ? file : rootHelpPath;
  console.log('\n' + fs.readFileSync(selected, 'utf8'));
}
const { parseContexts } = require('./src/conf/context-config');

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const ask = question => new Promise(resolve => rl.question(question, answer => resolve(answer.trim())));
const yes = value => ['y', 'yes'].includes(value.toLowerCase());

function serialize(aliases) {
  const blocks = [
    '# Complete alias registry. This file is the source of truth.',
    '# Fields: tag, class, category, attr.NAME, param.NAME',
    ''
  ];
  for (const [name, def] of Object.entries(aliases).sort(([a], [b]) => a.localeCompare(b))) {
    blocks.push(`[${name}]`, `tag = ${def.tag}`);
    if (def.class) blocks.push(`class = ${def.class}`);
    if (def.category && def.category !== 'default') blocks.push(`category = ${def.category}`);
    for (const [key, value] of Object.entries(def.attributes || {}).sort(([a], [b]) => a.localeCompare(b))) {
      blocks.push(`attr.${key} = ${value}`);
    }
    for (const [key, value] of Object.entries(def.parameters || {}).sort(([a], [b]) => a.localeCompare(b))) {
      blocks.push(`param.${key} = ${value}`);
    }
    blocks.push('');
  }
  return blocks.join('\n');
}

function load() {
  return parseAliases(configPath);
}

function save(aliases) {
  const temp = `${configPath}.tmp`;
  fs.writeFileSync(temp, serialize(aliases));
  fs.renameSync(temp, configPath);
}

function show(name, def) {
  console.log(`\n${name}`);
  console.log(`  tag: ${def.tag}`);
  console.log(`  class: ${def.class || '(none)'}`);
  console.log(`  category: ${def.category || 'default'}`);
  for (const [key, value] of Object.entries(def.attributes || {})) console.log(`  attr.${key}: ${value}`);
  for (const [key, value] of Object.entries(def.parameters || {})) console.log(`  param.${key}: ${value}`);
}

function runNode(script, args = []) {
  const result = spawnSync(process.execPath, [script, ...args], {
    cwd: root,
    encoding: 'utf8'
  });
  if (result.stdout) process.stdout.write(result.stdout);
  if (result.stderr) process.stderr.write(result.stderr);
  return result.status === 0;
}

async function addOrReplace(aliases, replacing) {
  const name = await ask('Alias name: ');
  if (!/^[A-Za-z][A-Za-z0-9_-]*$/.test(name)) return console.log('Invalid alias name.');
  if (!replacing && aliases[name]) return console.log('That alias already exists. Choose Replace instead.');
  if (replacing && !aliases[name]) return console.log('That alias does not exist.');
  if (replacing) show(name, aliases[name]);

  const tag = await ask(`HTML tag [${aliases[name]?.tag || 'div'}]: `) || aliases[name]?.tag || 'div';
  const className = await ask(`CSS classes [${aliases[name]?.class || ''}]: `);
  const category = await ask(`Category [${aliases[name]?.category || 'default'}]: `) || aliases[name]?.category || 'default';
  const attributes = replacing ? { ...(aliases[name].attributes || {}) } : {};
  const parameters = replacing ? { ...(aliases[name].parameters || {}) } : {};

  while (yes(await ask('Add/edit an attribute? (y/n): '))) {
    const key = await ask('Attribute name: ');
    if (!/^[A-Za-z_:][A-Za-z0-9:._-]*$/.test(key)) {
      console.log('Invalid attribute name.');
      continue;
    }
    attributes[key] = await ask('Attribute value (blank creates a boolean attribute): ');
  }

  while (yes(await ask('Add/edit a parameter? (y/n): '))) {
    const key = await ask('Parameter name (use text for element content): ');
    if (!/^[A-Za-z][A-Za-z0-9_-]*$/.test(key)) {
      console.log('Invalid parameter name.');
      continue;
    }
    parameters[key] = await ask('Default parameter value (blank is allowed): ');
  }

  const candidate = { tag, class: className, category, attributes, parameters };
  if (!/^[A-Za-z][A-Za-z0-9-]*$/.test(tag)) return console.log('Invalid HTML tag.');
  show(name, candidate);
  if (yes(await ask('Save this alias? (y/n): '))) {
    aliases[name] = candidate;
    save(aliases);
    console.log('Alias saved to aliases.mup. Use V > 8 or B to rebuild.');
  } else console.log('Cancelled.');
}

async function compileDefault() {
  if (!fs.existsSync(inputPath)) {
    console.log(`Input file not found:\n${inputPath}`);
    return;
  }
  if (!fs.existsSync(path.join(root, 'src', 'conf', 'aliases.json'))) {
    console.log('Generated alias registry is missing. Run B first.');
    return;
  }
  if (fs.existsSync(outputPath)) {
    console.log(`Output already exists: ${path.relative(root, outputPath)}`);
    if (!yes(await ask('Overwrite composition.html? (y/n): '))) {
      console.log('Compilation cancelled; existing output was not changed.');
      return;
    }
  }

  console.log('\nCompiling default input...\n' + helpHint);
  const ok = runNode(compilerPath, [inputPath, '-o', outputPath]);
  if (!ok) {
    console.log('Compilation failed. Existing output was not intentionally replaced.');
    return;
  }
  console.log(`\nHTML saved to: ${path.relative(root, outputPath)}`);

  if (yes(await ask('Display generated HTML in this terminal? (y/n): '))) {
    console.log('\n----- composition.html -----\n');
    process.stdout.write(fs.readFileSync(outputPath, 'utf8'));
    console.log('\n\n----- end of output -----');
  }
}

function favoriteNames() {
  if (!fs.existsSync(pocketPath)) return [];
  return fs.readFileSync(pocketPath,'utf8').split(/\r?\n/).map(x=>x.trim()).filter(x=>x&&!x.startsWith('#'));
}
function readSnips() {
  const result={};let name=null;
  if(!fs.existsSync(versePath)) return result;
  for(const line of fs.readFileSync(versePath,'utf8').split(/\r?\n/)) {
    const m=line.trim().match(/^\[([A-Za-z][A-Za-z0-9_-]*)\]$/);
    if(m){name=m[1];result[name]=[];}
    else if(name) result[name].push(line);
  }
  return Object.fromEntries(Object.entries(result).map(([k,v])=>[k,v.join('\n').trim()]));
}
async function favoritesMenu(aliases) {
  while(true) {
    console.log('\nFavorites: [1] Aliases (pocket.mup)  [2] Snips (verse.mup)  [h] Help  [0] Back\n' + helpHint);
    const group=await ask('Select: ');
    if(group==='0')return;
    if(group.toLowerCase()==='h' || group==='?') { showHelp(favoritesHelpPath); continue; }
    if(group==='1') {
      const names=favoriteNames();
      console.log('Favorites: '+(names.join(', ')||'(empty)'));
      const action=await ask('[a] Add  [r] Remove  [l] List definitions  [h] Help  [0] Back: ');
      if(action==='h'||action==='?'){showHelp(favoritesHelpPath);continue;}
      if(action==='a'){
        const name=await ask('Alias name: ');
        if(!aliases[name]){console.log('Alias not found.');continue;}
        if(!names.includes(name))fs.appendFileSync(pocketPath,name+'\n');
      } else if(action==='r'){
        const name=await ask('Alias name: ');
        fs.writeFileSync(pocketPath,'# Favorite alias names\n'+names.filter(x=>x!==name).join('\n')+'\n');
      } else if(action==='l') for(const name of names) if(aliases[name])show(name,aliases[name]);
    } else if(group==='2') {
      const snippets=readSnips();
      console.log('Snips: '+(Object.keys(snippets).join(', ')||'(empty)'));
      const action=await ask('[v] View  [a] Add from file  [r] Remove  [h] Help  [0] Back: ');
      if(action==='h'||action==='?'){showHelp(favoritesHelpPath);continue;}
      if(action==='v') {const name=await ask('Snippet name: ');console.log(snippets[name]??'Not found.');}
      else if(action==='a') {
        const name=await ask('Snippet name: ');
        if(!/^[A-Za-z][A-Za-z0-9_-]*$/.test(name)||snippets[name]){console.log('Invalid or duplicate name.');continue;}
        const file=await ask('Existing .mup file path: ');
        const resolved=path.resolve(root,file);
        if(!resolved.endsWith('.mup')||!fs.existsSync(resolved)){console.log('File not found or not .mup');continue;}
        fs.appendFileSync(versePath,`\n[${name}]\n${fs.readFileSync(resolved,'utf8').trimEnd()}\n`);
      } else if(action==='r') {
        const name=await ask('Snippet name: ');
        delete snippets[name];
        fs.writeFileSync(versePath,'# Reusable snippets\n'+Object.entries(snippets).map(([n,v])=>`\n[${n}]\n${v}\n`).join(''));
      }
    }
  }
}
function contextText(contexts) {
  const lines=['# Contextual class rules: `name resolves by HTML tag or tag.class.',''];
  for (const [name, rules] of Object.entries(contexts)) {
    lines.push(`[${name}]`);
    for (const [key,value] of Object.entries(rules)) lines.push(`${key} = ${value}`);
    lines.push('');
  }
  return lines.join('\n');
}
async function editContext() {
  let contexts;
  try { contexts=parseContexts(contextPath); }
  catch(error) {console.log(`Cannot edit invalid context: ${error.message}`);return;}
  while(true) {
    console.log('\nContext editor: [1] List  [H] Help  [0] Back\n' + helpHint);
    const choice=await ask('Select: ');
    if(choice==='0')return;
    if(choice.toLowerCase()==='h' || choice==='?'){showHelp(contextHelpPath);continue;}
    if(choice==='1') {for(const [name,rules] of Object.entries(contexts))console.log(`[${name}]\n`+Object.entries(rules).map(([k,v])=>`  ${k} = ${v}`).join('\n'));continue;}
    // Editing actions are deferred until v2.0; keep implementation for later.
    if(!['2','3','4'].includes(choice)){console.log('Unknown option.');continue;}
    console.log('Context editor changes are unavailable in v1.5. Edit context.mup manually, then rebuild.');
    continue;
    const name=await ask('Context name: ');
    if(!/^[A-Za-z][A-Za-z0-9_-]*$/.test(name)){console.log('Invalid context name.');continue;}
    if(choice==='2') {
      const key=await ask('HTML tag, tag.class, or *: ');
      if(!/^(\*|[A-Za-z][A-Za-z0-9.*-]*)$/.test(key)){console.log('Invalid rule key.');continue;}
      const value=await ask('Class value: ');
      contexts[name]??={}; contexts[name][key]=value;
    } else if(choice==='3') {
      if(!contexts[name]){console.log('Context not found.');continue;}
      const key=await ask('Rule key to remove: ');
      if(!Object.hasOwn(contexts[name],key)){console.log('Rule not found.');continue;}
      delete contexts[name][key];
    } else if(choice==='4') {
      if(!contexts[name]){console.log('Context not found.');continue;}
      if(!yes(await ask(`Delete context ${name}? (y/n): `)))continue;
      delete contexts[name];
    } else {console.log('Unknown option.');continue;}
    const temp=`${contextPath}.tmp`;
    try {fs.writeFileSync(temp,contextText(contexts));parseContexts(temp);fs.renameSync(temp,contextPath);console.log('Updated context.mup. Rebuild with B.');}
    catch(error){console.log(`Save failed: ${error.message}`);if(fs.existsSync(temp))fs.unlinkSync(temp);}
  }
}
async function archiveContext() {
  if(!yes(await ask('Save active context to archive? (y/N): ')))return;
  const filename=await ask('Archive filename (e.g. default.mup): ');
  if(!/^[A-Za-z0-9][A-Za-z0-9_-]*\.mup$/.test(filename))return console.log('Invalid archive filename.');
  const target=path.join(contextDir,filename);
  if(fs.existsSync(target)&&!yes(await ask(`Overwrite ${filename}? (y/n): `)))return console.log('Archive unchanged.');
  try {parseContexts(contextPath);fs.mkdirSync(contextDir,{recursive:true});fs.copyFileSync(contextPath,target);console.log(`Saved src/context/archive/${filename}`);}
  catch(error){console.log(`Archive save failed: ${error.message}`);}
}
async function selectSource(directory,target,label) {
  const helpFile = label === 'Vocabulary' ? vocabHelpPath : contextHelpPath;
  const options=fs.readdirSync(directory).filter(x=>x.endsWith('.mup')&&fs.statSync(path.join(directory,x)).isFile()).sort();
  if(!options.length)return console.log('No available .mup files.');
  console.log(`\n${label}:`);
  console.log(helpHint);
  options.forEach((x,i)=>console.log(`[${i+1}] ${x}`));
  const answer=(await ask('Choose number (H help, 0 cancels): ')).toLowerCase();
  if(answer==='h'||answer==='?'){showHelp(helpFile);return;}
  const n=Number(answer);
  if(!Number.isInteger(n)||n<1||n>options.length)return;
  const source=path.join(directory,options[n-1]);
  try {
    if(label==='Vocabulary')parseAliases(source);
    else parseContexts(source);
  } catch(error){console.log(`Invalid selection: ${error.message}`);return;}
  if(fs.existsSync(target)&&!yes(await ask(`Overwrite ${path.basename(target)}? (y/n): `)))return;
  fs.copyFileSync(source,target);
  console.log(`${options[n-1]} copied to ${path.basename(target)}. Rebuild with B.`);
}

async function saveActive(label) {
  const file = label === 'Vocabulary' ? configPath : contextPath;
  try {
    if (label === 'Vocabulary') parseAliases(file);
    else parseContexts(file);
    console.log(`${label} saved and validated in ${path.basename(file)}. Generated registries unchanged.`);
    return true;
  } catch (error) {
    console.log(`Cannot save invalid ${label.toLowerCase()}: ${error.message}`);
    return false;
  }
}
async function saveAndRebuild(label) {
  if (await saveActive(label)) await rebuild();
}
async function vocabularyMenu() {
  while (true) {
    let aliases;
    try { aliases = load(); }
    catch (error) { console.log(`Configuration error: ${error.message}`); return; }
    console.log(`\nVocabulary (${Object.keys(aliases).length} aliases):`);
    console.log('[1] Select working vocabulary  [2] Add alias  [3] Remove alias');
    console.log('[4] Replace alias  [5] List aliases  [6] Search aliases');
    console.log('[7] Save only  [8] Save & rebuild  [H] Help  [0] Back\n' + helpHint);
    const choice = (await ask('Select: ')).toLowerCase();
    if (choice === '0' || choice === 'q') return;
    if (choice === 'h' || choice === '?') { showHelp(vocabHelpPath); continue; }
    if (choice === '1') await selectSource(vocabDir, configPath, 'Vocabulary');
    else if (choice === '2') await addOrReplace(aliases, false);
    else if (choice === '3') {
      const name = await ask('Alias to remove: ');
      if (!aliases[name]) console.log('Alias not found.');
      else {
        show(name, aliases[name]);
        if (yes(await ask('Remove this alias? (y/n): '))) {
          delete aliases[name]; save(aliases);
          console.log('Removed from aliases.mup. Registries unchanged until rebuild.');
        }
      }
    } else if (choice === '4') await addOrReplace(aliases, true);
    else if (choice === '5') for (const [name, def] of Object.entries(aliases)) show(name, def);
    else if (choice === '6') {
      const term = (await ask('Search text: ')).toLowerCase();
      for (const [name, def] of Object.entries(aliases))
        if (`${name} ${def.tag} ${def.class} ${def.category}`.toLowerCase().includes(term)) show(name, def);
    } else if (choice === '7') await saveActive('Vocabulary');
    else if (choice === '8') await saveAndRebuild('Vocabulary');
    else console.log('Unknown option.');
  }
}
async function contextMenu() {
  while (true) {
    console.log('\nContext: [1] Edit active  [2] Save only  [3] Save & rebuild');
    console.log('[H] Help  [0] Back\n' + helpHint);
    const choice = (await ask('Select: ')).toLowerCase();
    if (choice === '0' || choice === 'q') return;
    if (choice === 'h' || choice === '?') showHelp(contextHelpPath);
    else if (choice === '1') await editContext();
    else if (choice === '2') await saveActive('Context');
    else if (choice === '3') await saveAndRebuild('Context');
    // Reserved for v2.0 Professional: archive selection and saving.
    // Existing selectSource() and archiveContext() functions are retained.
    else console.log('Unknown option.');
  }
}
async function rebuild() {
  try {
    load();
    console.log('Alias source is valid. Rebuilding generated registries...');
    if (runNode(buildPath)) {
      console.log('Registries validated and rebuilt.');

    } else console.log('Build failed. Review the error above.');
  } catch (error) { console.error(`Validation failed: ${error.message}`); }
}

async function main() {
  console.log('\n=== NEOLOGIC MARKUP MANAGER ===');
  console.log(`Project: ${root}`);
  while (true) {
    console.log('\n[V] Vocabulary management\n[C] Context management\n[F] Favorites\n[B] Build / validate\n[P] Compile\n[H] Help\n[Q] Quit\n' + helpHint);
    const choice = (await ask('\nSelect: ')).toLowerCase();
    if (choice === 'v' || choice === 'a') await vocabularyMenu();
    else if (choice === 'c') await contextMenu();
    else if (choice === 'f') {
      try { await favoritesMenu(load()); }
      catch (error) { console.log(`Favorites unavailable: ${error.message}`); }
    } else if (choice === 'b' || choice === '6') {
      const action=(await ask('Build [Enter] or [H] Configuration help: ')).toLowerCase();
      if(action==='h'||action==='?')showHelp(configHelpPath);
      else if(action==='')await rebuild();
    }
    else if (choice === 'p' || choice === '7') {
      const action=(await ask('Compile [Enter] or [H] Help: ')).toLowerCase();
      if(action==='h'||action==='?')showHelp(compileHelpPath);
      else if(action==='')await compileDefault();
    }
    else if (choice === 'h' || choice === '?') showHelp();
    else if (choice === 'q' || choice === '0') break;
    else console.log('Unknown option.');
  }
  rl.close();
}
main().catch(error => {
  console.error(error);
  rl.close();
  process.exitCode = 1;
});
