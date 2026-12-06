#!/usr/bin/env node
const fs=require('node:fs');
const path=require('node:path');
const {parseAliases}=require('./conf/alias-config');
const {parseContexts}=require('./conf/context-config');
const root=path.resolve(__dirname,'..');
const dir=path.join(__dirname,'conf');
// Validate both sources before replacing either generated registry.
const aliases=parseAliases(path.join(root,'aliases.mup'));
const contexts=parseContexts(path.join(root,'context.mup'));
fs.mkdirSync(dir,{recursive:true});
const staged=[];
try {
  for(const [name,data] of [['aliases',aliases],['context',contexts]]) {
    const tmp=path.join(dir,`${name}.json.tmp`);
    fs.writeFileSync(tmp,JSON.stringify(data,null,2)+'\n');
    staged.push([tmp,path.join(dir,`${name}.json`)]);
  }
  for(const [tmp,dest] of staged) fs.renameSync(tmp,dest);
} finally {for(const [tmp] of staged) if(fs.existsSync(tmp))fs.unlinkSync(tmp);}
console.log(`Build complete: ${Object.keys(aliases).length} aliases, ${Object.keys(contexts).length} contexts`);
