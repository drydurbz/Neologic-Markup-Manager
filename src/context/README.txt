NEOLOGIC — CONTEXT HELP
=======================
Press H in [C] Context management or the context editor for this help.

Root context.mup is the active editable ruleset. Edit context.mup directly
with a text editor to change or add rules. The generated registry is
src/conf/context.json; do not edit the JSON directly.

CONTEXT MANAGEMENT MENU (v1.5)
------------------------------
[C] > [1] Edit active: opens the context editor (read-only in v1.5).
[C] > [2] Save only: validates the active context.mup; JSON stays unchanged.
[C] > [3] Save & rebuild: validates both active .mup files and regenerates
          src/conf/aliases.json and src/conf/context.json.
[B] on the main menu also rebuilds both registries.

CONTEXT EDITOR MENU (v1.5)
--------------------------
[1] List: display the active context definitions.
[H] Help: display this file.
[0] Back: return to Context management.

The editor's existing [2] Add/edit rule, [3] Remove rule, and [4] Remove
context operations are unavailable in v1.5 because they did not function
reliably. Their implementations are retained for future correction.
The same changes can still be made by editing context.mup manually and
rebuilding. These options are documented here but not shown or executable
in the v1.5 editor.

ARCHIVE OPERATIONS (DEFERRED)
-----------------------------
The archived-context selection and save-to-archive operations are hidden
and unavailable in v1.5. They are reserved for later editions and must
not be treated as a supported context-swapping workflow.

CONTEXT RULES
-------------
Example context.mup:
  [c]
  div.flex = items-center justify-center
  div = text-center
  p = text-center

  [sml]
  small = text-sm
  p = text-sm
  button = px-2 py-1

A backtick-prefixed token such as `c or `sml forwards a context
instruction; it does not invoke or define a context. The compiler
resolves classes for each receiving HTML tag, optionally qualified by
an existing class (div.flex), with * as a fallback. The instruction
passes through nested aliases, resolved independently for each element.

After editing context.mup manually, rebuild with [B] or [C] > [3] to
apply the changes.
