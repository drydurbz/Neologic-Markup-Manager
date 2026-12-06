NEOLOGIC FAVORITES — HELP
=========================
From the main manager, select [f] Favorites, then [h] Help to display this file.
Other manager menus without their own README display the root README.txt.

[1] Aliases — pocket.mup
-------------------------
This is a list of favorite alias names, not a second alias registry.
Manager: Favorites > 1 > [a] add an existing alias, [r] remove, [l] list definitions.
Manual: edit favorites/pocket.mup, one existing alias name per line.
Lines starting with # are comments. Alias definitions remain in root aliases.mup;
run manager [B] (or shortcut 6) to rebuild after changing definitions, not after editing pocket.

[2] Snips — verse.mup
----------------------
This file stores named, reusable markup fragments.
Manager: Favorites > 2 > [a] import a .mup file as a named snippet,
[v] view a snippet, [r] remove one.
Manual: edit favorites/verse.mup using this format:

[PageIntro]
<h1>Welcome</h1>

[Callout]
<div class="note">Example</div>

Insert a snippet in compile/input/compiletohtml.mup using [[PageIntro]].
Snippet names use letters, numbers, underscore or hyphen and begin with a letter.
Snippets may contain aliases; alias expansion occurs during compilation.
Do not put [Section] headings inside a snippet unless starting another snippet.
Snippets can reference other snippets, but recursive references are rejected.
No build is needed after editing verse.mup; compile again to use changes.

CONTEXTUAL CLASSES AND PLACEHOLDERS
------------------------------------
Alias definitions in root aliases.mup can include:
  class = flex {tw} `fancyloud
  attr.id = {id}
  param.text = {t}
The caller supplies values, for example:
  <Box id="home" tw="items-center" t="Hello"></>
The backtick forwards a context instruction rather than invoking a
context. It passes to nested aliases; each receiving HTML element resolves
the instruction using rules from root context.mup (generated as
src/conf/context.json by manager [B] or shortcut 6).

Context definitions live in root context.mup. Edit a rule there, rebuild
with manager option 6, and compile again. The development manager has [C] > [1] to select an archived context,
but context swapping is NOT supported for v1.5. Vocabulary selection
remains available under [V] > [1]. Both operations may replace an active
source after confirmation.

[GPTStyle]
Uses Tailwind browser CDN, suggested for local prototyping only. Internet required. For production, compile Tailwind CSS into a static stylesheet. Future implementations should be able to use Tailwind CLI from NMM to compile these.

[Meta01]
Instead of raw html, this uses aliases. This convention works due to the compiler expanding snippets before aliases; and is worth note so that you can have set combos of aliases for page types while the aliases are saved to call individually as well. This shows that not only can NMM save time in producing code, it can save time in configuring itself.
