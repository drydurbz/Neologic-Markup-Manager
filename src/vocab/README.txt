NEOLOGIC — VOCABULARY HELP
==========================
Press H to show this help when selecting a vocabulary. Help is optional.

src/vocab/*.mup are saved vocabularies; root aliases.mup is the active copy.
Manager [V] > [1] lists the saved vocabularies and copies the chosen .mup to
root aliases.mup after overwrite confirmation. [B] validates and rebuilds
src/conf/aliases.json. Do not edit the generated JSON.

To customize: edit root aliases.mup, or use manager [V] to add, remove,
replace or list aliases. To preserve a vocabulary, save a named .mup in
src/vocab/ before replacing the active one.

An alias block looks like:
  [Box]
  tag = div
  class = flex {tw} `c
  attr.id = {id}
  param.text = {t}

{tw}, {id}, and {t} are editable placeholders supplied at invocation.
The `c token forwards a context instruction to the receiving HTML
element and nested aliases; it does not invoke or define a context.
The active root context.mup supplies element-specific resolution rules.
Context names and tag-specific class values are editable in context.mup.

The original, CSS and Tailwind testing vocabularies are alternatives,
not cumulative layers. The compiler reads the rebuilt JSON registry,
not the selected .mup directly. [V] > [7] Save only validates the active .mup without regenerating JSON.
[V] > [8] Save & rebuild validates both .mup sources and regenerates both JSON files.
[B] on the main menu does the same coordinated rebuild.
Alias add/remove/replace writes the active .mup immediately; these Save
actions do not create additional archive copies.
Review [V] > [5] reads active aliases.mup, even before a rebuild.
Rebuild before compiling changed aliases.
