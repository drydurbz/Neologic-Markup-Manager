const fs = require('node:fs');
function parseContexts(file) {
  const contexts = {};
  let current;
  for (const [i, raw] of fs.readFileSync(file,'utf8').split(/\r?\n/).entries()) {
    const line=raw.trim();
    if (!line || line.startsWith('#')) continue;
    const header=line.match(/^\[([A-Za-z][A-Za-z0-9_-]*)\]$/);
    if(header) {if(contexts[header[1]]) throw Error(`Duplicate context at line ${i+1}`);current=contexts[header[1]]={};continue;}
    if(!current) throw Error(`Context setting outside section at line ${i+1}`);
    const eq=line.indexOf('=');
    if(eq<1) throw Error(`Invalid context rule at line ${i+1}`);
    const tag=line.slice(0,eq).trim(), value=line.slice(eq+1).trim();
    if(!/^(\*|[A-Za-z][A-Za-z0-9.*-]*)$/.test(tag)) throw Error(`Invalid tag '${tag}' at line ${i+1}`);
    if(Object.hasOwn(current,tag)) throw Error(`Duplicate tag '${tag}' at line ${i+1}`);
    current[tag]=value;
  }
  return contexts;
}
module.exports={parseContexts};
