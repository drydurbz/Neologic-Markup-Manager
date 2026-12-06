NEOLOGIC MARKUP MANAGER (NMM)
==============================
PROJECT ROOT README | v1.5 PREPARATION (VERIFIED AGAINST v1.32)

This beta uses reorganized working directories and includes experimental
placeholders, contexts, vocabulary selection, and favorites. This README
organizes project operation and implementation notes by subject. Historical
notes are retained separately where they differ from the current menu.

01. REQUIREMENTS AND LAUNCH
---------------------------
Node.js is required. No third-party packages are required.

From the NMM root:

    node NeologicMarkupManager.js

The manager resolves paths relative to its own location, allowing launch
from another working directory.

Platform commands (not yet verified on all platforms):
    Linux:              ./NeologicMarkupManager.js
    macOS:              ./NeologicMarkupManager.js
    Windows PowerShell: node .\NeologicMarkupManager.js
    Windows CMD:        node NeologicMarkupManager.js
    Portable:           node NeologicMarkupManager.js

Executable launch requires appropriate permissions. Compatibility remains
subject to platform testing.

NOTE: Earlier working builds used alias-manager.js. The manager filename
above reflects the current intended launch name; confirm against the
actual release package before distribution.

02. PROJECT FILES AND DIRECTORIES
---------------------------------
Active editable sources:
    aliases.mup                       Active vocabulary; source of truth
    context.mup                       Active context rules

Generated registries (do not edit manually):
    src/conf/aliases.json             Compiled vocabulary registry
    src/conf/context.json             Compiled context registry

Manager, build, and validation:
    NeologicMarkupManager.js          Interactive manager
    src/build.js                      Registry validation and generation
    src/conf/alias-config.js          Reads and validates aliases.mup
    src/test/smoketest.js             Basic regression tests
    compile/compiler.js               Manual or manager-driven compiler

Default composition:
    compile/input/compiletohtml.mup   Default composition source
    compile/output/composition.html  Default generated HTML

Vocabulary and context libraries:
    src/vocab/ogtesting-vocabulary.mup
        Original baseline of 24 test aliases
    src/vocab/tailwindtesting-vocabulary.mup
        Tailwind test vocabulary
    src/context/archive/*.mup
        Archived context selections, including default.mup

Favorites:
    favorites/pocket.mup              Saved alias favorites
    favorites/verse.mup               Named reusable snippets

User-managed archives:
    compile/input/archive/            Archived composition sources
    compile/output/archive/           Archived generated outputs

The active vocabulary is the last selected or edited root aliases.mup.
Selecting a library vocabulary copies it to root aliases.mup. The active
context is root context.mup. An archived-context selector exists in this
development manager, but context swapping is not a supported v1.5 workflow.

03. VOCABULARIES AND ALIASES
----------------------------
Edit aliases.mup directly or through the manager. Direct editing bypasses
the guided modification workflow and may introduce invalid attributes or
values; rebuild validation is still required. Never manually edit
src/conf/aliases.json: it is regenerated during builds.

The manager's vocabulary tools support selecting a working vocabulary,
adding/removing/replacing aliases, listing/searching, and saving changes.
The baseline and Tailwind test vocabularies can be selected through the
manager or manually copied to root aliases.mup.

04. CONTEXT RULES
-----------------
Backtick-prefixed class tokens, for example:

    `c    `sml    `sm    `fancyloud

forward a context instruction; they do not invoke or define a context.
The active context.mup defines the matching rules, compiled into
src/conf/context.json. Rules may match an HTML tag or tag.class (div.flex).
The instruction passes to nested aliases; each receiving element resolves
it against its own HTML tag and applicable rule.
Unprefixed ordinary classes remain literal.

Edit root context.mup and rebuild to update the registry; JavaScript edits
are not required. The development manager includes [C] > [1] to copy an archived context
from src/context/archive/*.mup over the active source after confirmation.
This is not a supported v1.5 context-swapping feature. Do not rely on it
for normal use. Archiving is optional and rebuilds do not overwrite archives.

Contextual modifiers and generic {name} placeholders remain experimental
in this working beta.

05. FAVORITES AND SNIPPETS
--------------------------
Favorites [F] uses:
    favorites/pocket.mup  - saved aliases
    favorites/verse.mup   - named snippets

Invoke a named snippet in a composition with:

    [[Name]]

The earlier favorites/aliases.mup and favorites/compositions/ paths were
superseded by pocket.mup and verse.mup. The compositions/ directory was
removed. Historical @CompositionName authoring and composition lookup,
insertion, and parameter substitution were proposed but are NOT implemented
in this release.

06. BUILD AND VALIDATION
------------------------
From the project root:

    node src/build.js

Build/validate regenerates JSON registries from the active .mup sources.
Rebuild after changing either vocabulary or context. Generated registries
are consumed by the compiler and must not be edited manually.

In the v1.32 manager workflow:
    Save only       Validates the active .mup source
    Save & rebuild  Regenerates both JSON registries
    [B]             Builds both registries

Manager edits are written to the active .mup as they are confirmed; the
Save menu action does not create a separate copy.

07. COMPILATION
---------------
Manual compilation from the project root:

    node compile/compiler.js compile/input/compiletohtml.mup

To save to the default output file:

    node compile/compiler.js compile/input/compiletohtml.mup -o compile/output/composition.html

The compiler reads src/conf/aliases.json. Build first when the registry is
missing or sources have changed.

Manager [P] compiles compile/input/compiletohtml.mup to
compile/output/composition.html. When the output exists, the manager asks
before overwriting it. After a successful compile, it offers to display
the generated HTML in the terminal.

The input and output archive directories are user-managed; files may be
moved or renamed there manually.

08. MANAGER MENU AND HELP
-------------------------
Current working menu (v1.32):
    [V]  Vocabulary: select, add/remove/replace, list/search,
         Save only, Save & rebuild
    [C]  Context: edit, archive, Save only, Save & rebuild
         (archive selection exists but is unsupported for v1.5)
    [F]  Favorites: pocket.mup aliases and verse.mup snippets
    [B]  Build both registries
    [P]  Compile the default composition
    [H]  Help
    [Q]  Quit

The old main [A] alias option is merged into [V]; [A] remains an alias
shortcut. In the inspected v1.32 main menu, numeric shortcuts are [6] Build,
[7] Compile, and [0] Quit. Other numeric shortcuts belong to submenus
or earlier versions; verify the final v1.5 menu before release.

Help is shown on request:
    Main [H]         Root README.txt
    [V] help         src/vocab/README.txt
    [C] help         src/context/README.txt
    [P] > [H]        compile/README.txt
    [B] > [H]        src/conf/README.txt
    [F] help         favorites/README.txt

Favorites submenu actions also accept [H]. Other menus without dedicated
help fall back to the root README.txt. Generated JSON and internal
src/conf/*-config.js files are not intended for user editing.

09. HASHES AND DISTRIBUTION
---------------------------
SHA-256 hashes can identify official files and support verification before
forking or distribution. Project managers may record relationships between
aliases.mup and aliases.json, or include hashes for all files where stricter
team control is required.

Verified against NMM-v132(in).zip (not yet a v1.5 release hash):
    src/vocab/ogtesting-vocabulary.mup
    SHA-256: c0e3cb499c74d0ed40eb4ccacf0e95c6928c57f46ec054a30aec28b6d415aba1

Pending recalculation for beta:
    Manager script, src/conf/alias-config.js, src/build.js,
    src/test/smoketest.js, compile/compiler.js,
    src/conf/aliases.json, src/vocab/tailwindtesting-vocabulary.mup

User-generated hashes:
    aliases.mup (generate before fork)
    compile/input/compiletohtml.mup
    compile/output/composition.html

The baseline hash above matches the v1.32 archive file bytes. Recalculate
it and all release hashes against the final v1.5 distribution. Do not
treat pending or user-generated hashes as verified values.

10. LIMITATIONS AND TESTING
---------------------------
This working beta contains experimental placeholders and context behavior.
Advanced grouped aliases and historical @Composition expansion remain
future work. The reviewed compiler checks for recursive structural alias
references and recursive snippet references; verify error behavior with
the final v1.5 test suite before distribution.

11. HISTORICAL WORKFLOW NOTES
-----------------------------
These notes are retained for reference and are not instructions for the
current menu. They document earlier behavior and changes across builds.

Earlier manager versions:
    Option 6: validate/rebuild aliases.mup into aliases.json.
    Option 7: compile default input; confirm output overwrite.
    Option 8: select vocabulary from src/vocab/.
    Option 9: select context from src/context/.

Context library v1.27:
    Option 9 selected only src/context/archive/*.mup, including default.mup.
    [C] edited active context rules. Option 6 validated both sources,
    rebuilt both registries, then optionally saved context.mup to the
    archive under a user-selected filename with overwrite confirmation.

Intermediate menu:
    [A] aliases; [V] vocabulary selection; [C] context;
    [F] favorites; [B] build/validate; [P] compile; [H] help; [Q] quit.

Manager menu v1.32:
    [A] merged into [V]; Save only and Save & rebuild introduced within
    vocabulary/context management; [B] builds both registries.

Earlier favorites notes:
    favorites/aliases.mup was reserved for alias copies from JSON.
    favorites/compositions/ and @CompositionName were proposed only.
    The later working structure uses favorites/pocket.mup and
    favorites/verse.mup; the compositions directory was removed.

Earlier manager script name:
    alias-manager.js; original launch examples used this filename.
    Current intended name: NeologicMarkupManager.js.

END OF README
