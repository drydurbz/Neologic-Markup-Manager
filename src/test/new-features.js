const assert=require('node:assert/strict');
const {compile}=require('../../compile/compiler');
const {parseContexts}=require('../conf/context-config');
const path=require('node:path');
const contexts=parseContexts(path.join(__dirname,'..','..','context.mup'));
const aliases={Box:{tag:'div',class:'flex {tw} `fancyloud',attributes:{id:'{id}'},parameters:{text:'{t}'}},Child:{tag:'p',class:'',attributes:{},parameters:{text:'{t}'}}};
const output=compile('<Box id="home" tw="items-center" t="Hello"><Child t="Inside"></></>',aliases,[],contexts);
assert.match(output,/<div id="home" class="flex items-center bg-purple-600 text-white">Hello/);
assert.match(output,/<p class="text-xl font-bold">Inside<\/p>/);
assert.doesNotMatch(output,/ tw=| t=/);
assert.equal(compile('<Child t="x"></>',aliases,[],contexts),'<p>x</p>');
console.log('New feature tests passed.');

const sizeAliases={Sized:{tag:'p',class:'`sm',attributes:{},parameters:{}}};
assert.match(compile('<Sized></>',sizeAliases,[],contexts),/class="text-sm"/);
const centerAliases={Centered:{tag:'div',class:'flex `c',attributes:{},parameters:{}}};
assert.match(compile('<Centered></>',centerAliases,[],contexts),/class="flex items-center justify-center"/);
