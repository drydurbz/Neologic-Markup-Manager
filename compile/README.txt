NEOLOGIC — COMPILATION HELP
===========================
Press P, then H, to display this help; Enter starts compilation.

The manager compiles compile/input/compiletohtml.mup to
compile/output/composition.html, asking before overwriting the output.
Edit the input .mup to write your markup; output .html is generated.
Archives in compile/input/archive and compile/output/archive are
user-managed. The compiler reads generated src/conf/aliases.json and
src/conf/context.json. Never edit those JSON files directly.

From the NMM root, manual commands:
  node src/build.js
  node compile/compiler.js compile/input/compiletohtml.mup -o compile/output/composition.html

Use <Alias>...</> for alias markup. For example:
  <Box id="main" tw="items-center">Hello</>
Use [[SnippetName]] for snippets defined in favorites/verse.mup.
A token like `c forwards a context instruction to receiving elements
and nested aliases; it does not invoke a context. Each element resolves
the instruction using the rebuilt active context rules.
Build after changing root aliases.mup or context.mup; compiling alone
does not regenerate JSON registries.
