---
type: Specification
title: Classic, technique and handling rule file format
description: The guide a transcriber follows to write one dish file, one technique file and one handling rule file, field by field, with an invented example, the rules for amounts as the source gives them, source unit words, settled values and the second check, and the command that validates one file.
tags: [classics, techniques, handling, format, transcription, helper]
generated: { by: claude-code/2.1.326, at: 2026-11-19 }
sources:
  - id: plan
    title: Helper build plan, data and rules for content
    url: helper-plan.md
  - id: model
    title: Data model, Technique, Classic and Skill state
    url: data-model.md#technique
  - id: rules
    title: Engine rules for techniques, steps and classics
    url: engine-rules.md#techniques-steps-and-classics
---

# Classic and technique file format

One dish is one file, and so is one technique, so that many people can add
content at the same time without touching a shared file. The shapes and
their reasons are in the [data model](data-model.md#technique); what the engine
checks is in [engine rules](engine-rules.md#techniques-steps-and-classics). This
page is the guide for the one who writes a file. **The examples below are
invented**: no real recipe and no real book. Do not copy them into a dish.

| What       | Where                                            | File name   |
| ---------- | ------------------------------------------------ | ----------- |
| Technique  | `packages/engine/data/techniques/<id>.json`      | `<id>.json` |
| Substitute | `packages/engine/data/substitutes/<id>.json`     | `<id>.json` |
| Dish       | `packages/app/data/classics/<country>/<id>.json` | `<id>.json` |
| Pack dish  | `packages/app/data/pack/<country>/<id>.json`     | `<id>.json` |

The country folder is `de`, `it`, `fr` or `es`. An id is a lower-case slug
(`pommes-puree`), unique among all dishes (or all techniques), equal to the file
name without `.json`. A new file is found by the app and the tests without
editing any other file: the indexes are generated.

# The rules that hold for every file

These come from the [helper plan](helper-plan.md#rules-for-content).

- A dish follows **one** named source. Amounts and ingredients are facts taken
  from it; the **method is written in our own words**, in English and in German;
  no text, image or layout is copied. From one modern site at most three dishes.
  Each dish is read by hand; no crawler.
- **A model's memory is never a source.** Whoever writes a statement returns the
  sentence it rests on (at most 25 words) and the URL.
- Old scans are machine-read: every number is checked a second time by someone
  who did not transcribe it, and the dish records which check it had.
- Every text of a technique or a dish exists in **English and German**, both
  not empty. Wording never judges a dish: no "wrong", "too much", "falsch",
  "zu viel" (a test scans every text).
- The **unit sizes** of a source (Pfund, Loth, cucchiaio, a glass) are never
  taken from memory: they are written in the dish file with where the
  equivalence was read.

# A technique file

```json
{
  "id": "example-technique",
  "name": { "en": "Example technique (fictional)", "de": "Beispieltechnik (erfunden)" },
  "watch": {
    "en": "Example note: say in one short line what to watch.",
    "de": "Beispielnotiz: in einer kurzen Zeile sagen, worauf zu achten ist."
  },
  "why": {
    "en": "Example reason: say in one or two lines why it matters.",
    "de": "Beispielgrund: in ein bis zwei Zeilen sagen, warum es wichtig ist."
  },
  "level": "textbook",
  "sources": [
    {
      "title": "An Example Textbook (fictional, not a real book)",
      "place": "chapter 1, page 1",
      "url": "https://example.org/example-textbook",
      "licence": "CC0-1.0 (invented for this example)",
      "sentence": "This sentence is invented for the example and rests on nothing."
    }
  ]
}
```

| Field     | What to write                                                                                                                                                                                                                                                                                                                             |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`      | The slug; the file name. Steps of dishes name it in `technique`.                                                                                                                                                                                                                                                                          |
| `name`    | `{ en, de }`: the technique as a cook says it ("Folding").                                                                                                                                                                                                                                                                                |
| `watch`   | `{ en, de }`: **the short note** shown beside a step: what to watch. One short line.                                                                                                                                                                                                                                                      |
| `why`     | `{ en, de }`: why it matters, in one or two lines.                                                                                                                                                                                                                                                                                        |
| `level`   | `studied` (a study measured it), `textbook` (a textbook states it), `tested` (the author ran an experiment and reports it), `authority` (an official body states it) or `tradition` (kitchens' sources state it, no study); see [evidence levels](data-model.md#evidence-levels). A statement with no source at all is left out.          |
| `sources` | At least one. `title` and `place` (chapter, page, section) of the work, `url`, `licence` (an SPDX identifier such as `CC-BY-NC-SA-4.0`; every shipped source has one, see [sources licence](decisions/sources-licence.md)), and `sentence`: the sentence of the source the note rests on, **at most 25 words**, in the source's language. |

A note that says more than its source is cut back by the lead. The tests check
the two languages, the sentence length and that the file name is the id.

# A handling rule file

One file per rule in `packages/engine/data/handling/<id>.json`: when an
ingredient goes into a dish and how it is treated, with the reason
([mentor](decisions/mentor.md), point 8). It hangs on an ingredient or a group
of the catalogue and on one technique, so it shows on every dish that uses the
ingredient and fades when the user marks the technique as learned.

```json
{
  "id": "example-handling-rule",
  "target": "fdc-group-butter",
  "text": {
    "en": "Example rule (fictional): say in one or two short sentences when the ingredient goes in and how it is treated.",
    "de": "Beispielregel (erfunden): in ein bis zwei kurzen Sätzen sagen, wann die Zutat hineinkommt und wie sie behandelt wird."
  },
  "why": {
    "en": "Example reason: say in one or two lines why.",
    "de": "Beispielgrund: in ein bis zwei Zeilen sagen, warum."
  },
  "technique": "example-technique",
  "level": "textbook",
  "sources": [
    {
      "title": "An Example Textbook (fictional, not a real book)",
      "place": "chapter 1, page 1",
      "url": "https://example.org/example-textbook",
      "licence": "CC0-1.0 (invented for this example)",
      "sentence": "This sentence is invented for the example and rests on nothing."
    }
  ]
}
```

| Field       | What to write                                                                                                                                                                                                                             |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`        | The slug; the file name. Say what and which ingredient (`potatoes-cold-start`).                                                                                                                                                           |
| `target`    | A catalogue ingredient id (`fdc-173468`) or a catalogue group id (`fdc-group-butter`): the rule then shows for everything under the group. Use the group when the source speaks of the kind, the single id when it speaks of one product. |
| `text`      | `{ en, de }`: the rule in **one or two short sentences**: when it goes in, how it is treated. Own words, never the source's.                                                                                                              |
| `why`       | `{ en, de }`: the reason, in one short sentence, from the same source.                                                                                                                                                                    |
| `technique` | The id of one of the shipped techniques: the skill the rule belongs to. Choose the skill the cook practises while following the rule.                                                                                                     |
| `level`     | As for a technique: `studied` only when a paper measured it, `textbook` when a textbook states it, `tested` when the author ran the experiment, `authority` when an official body states it, `tradition` when kitchens' sources state it. |
| `sources`   | At least one, shaped as for a technique: `title`, `place`, `url`, `licence`, `sentence` (at most 25 words, verbatim).                                                                                                                     |

The order of work: open a source, find the sentence, then write the rule from
it. **No source, no rule**; the owner's own examples are examples of the kind,
not data. Wording never judges (no wrong, error, mistake, bad, too much, too
little, missing and their German counterparts); the wording test covers these
texts. The tests check the schema, the two languages, the sentence length, the
file name, a known technique and a target in the catalogue. Check one file with
`npm run validate:content -- packages/engine/data/handling/<id>.json`. The
build writes every rule into `dist/classics.json` (key `handling`), not into
`main.js`.

# A dish file

The fictional example, in full (`packages/engine/schemas/examples/classic.valid.json`):

```json
{
  "id": "example-dish",
  "name": { "en": "Example dish (fictional)", "de": "Beispielgericht (erfunden)" },
  "originalName": "Example dish",
  "country": "de",
  "vegetarian": true,
  "course": "main",
  "source": {
    "author": "Example Author",
    "title": "An Example Cookbook (fictional, not a real book)",
    "year": 1900,
    "place": "page 1, recipe 1",
    "url": "https://example.org/example-cookbook"
  },
  "persons": { "value": 4, "basis": "settled" },
  "units": {
    "Example-measure": {
      "kind": "mass",
      "factor": 100,
      "read": "Invented for this example: 1 Example-measure = 100 g. A real file names the page or table where the equivalence was read."
    }
  },
  "components": [
    {
      "id": "example-sauce",
      "name": { "en": "Example sauce", "de": "Beispielsauce" },
      "role": "sauce",
      "lines": [
        {
          "key": "fat",
          "wanted": { "en": "Example fat", "de": "Beispielfett" },
          "amount": { "value": 2, "unit": "Example-measure", "original": "2 Example-measures" }
        },
        {
          "key": "liquid",
          "ref": { "kind": "ingredient", "id": "example-liquid" },
          "amount": { "value": 250, "max": 300, "unit": "ml" }
        },
        {
          "key": "salt",
          "wanted": { "en": "Example salt", "de": "Beispielsalz" },
          "amountWord": "to-taste",
          "sourceNote": {
            "en": "Invented example: the source says to taste.",
            "de": "Erfundenes Beispiel: die Quelle sagt nach Geschmack."
          }
        },
        {
          "key": "spice",
          "wanted": { "en": "Example spice", "de": "Beispielgewürz" },
          "amount": { "value": 1, "unit": "tsp" },
          "settled": true,
          "note": { "en": "Stirred in last.", "de": "Zuletzt eingerührt." }
        }
      ],
      "steps": [
        {
          "text": {
            "en": "Melt the fat over low heat.",
            "de": "Das Fett bei schwacher Hitze schmelzen."
          },
          "technique": "example-technique",
          "uses": ["fat"],
          "time": { "value": 5, "unit": "min" },
          "sourceNote": {
            "en": "Invented example: the source gives the time as a fraction that is not legible.",
            "de": "Erfundenes Beispiel: die Quelle nennt die Zeit als Bruch, der nicht lesbar ist."
          }
        },
        {
          "text": {
            "en": "Stir in the liquid and the spice.",
            "de": "Flüssigkeit und Gewürz einrühren."
          },
          "uses": ["liquid", "spice"],
          "temperature": { "value": 170, "to": 180, "unit": "C" }
        }
      ]
    }
  ],
  "slots": [
    { "role": "main", "ref": { "kind": "component", "id": "example-sauce" } },
    {
      "role": "starch",
      "wanted": { "en": "Example starch", "de": "Beispielstärke" },
      "amount": { "value": 1, "unit": "Example-measure" }
    }
  ],
  "settled": [
    {
      "what": "Number of persons",
      "value": "4",
      "reason": "Invented example: the source names no number.",
      "target": "persons"
    },
    {
      "what": "Amount of spice",
      "value": "1 tsp",
      "reason": "Invented example: the source says some.",
      "target": "example-sauce/spice"
    }
  ],
  "check": {
    "method": "second-reader",
    "note": "Example only: a real file says who read the page and what was compared."
  },
  "note": {
    "en": "An invented example, not a recipe.",
    "de": "Ein erfundenes Beispiel, kein Rezept."
  }
}
```

## Top level

| Field          | What to write                                                                                                                                                                     |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`           | The slug; the file name.                                                                                                                                                          |
| `kind`         | `base` for a base to build on ([below](#a-base)), `dish` or nothing for a dish as the source gives it.                                                                            |
| `name`         | `{ en, de }`: how the dish is called in each language.                                                                                                                            |
| `originalName` | The name in the source's own language and spelling.                                                                                                                               |
| `country`      | A country code of `COUNTRY_CODES` (`de`, `it`, `fr`, `es`, `gb`, `gr`, `tr`, `us`, `mx`, `in`, `th`, `cn`, `jp`); the folder the file is in.                                      |
| `vegetarian`   | `true` without meat and fish (also without lard and meat stock).                                                                                                                  |
| `course`       | `starter`, `soup`, `main`, `side`, `dessert`, `baking`, `sauce`, `breakfast` or `snack`.                                                                                          |
| `source`       | `author`, `title`, `year` (of this edition), `place` (page or recipe number), `url` (where the page can be opened), `licence` where stated.                                       |
| `persons`      | `value`: the persons the source's amounts are for; `basis`: `stated` when the source says it, `settled` when we chose it (then an entry in `settled` with target `persons`).      |
| `units`        | Only source unit words that are not in `packages/engine/data/units.json` (see below).                                                                                             |
| `components`   | The made items (a sauce, a dough): `id`, `name`, optional `role`, `lines`, `steps`.                                                                                               |
| `slots`        | The dish's role slots, each filled by a component of this file (`ref` kind `component`) or by an ingredient. `role` is `main`, `sauce`, `starch`, `crunch`, `acid`, `garnish` ... |
| `settled`      | Everything we settled; an empty list when nothing.                                                                                                                                |
| `check`        | The second check (below).                                                                                                                                                         |
| `note`         | Optional `{ en, de }` note on the dish: the transcriber's note on what was left out of the source; shown in Source ("Remarks on the source"), not at the top of the dish.         |

## Lines and slots

A line of a component, or a slot of the dish, names its ingredient in one of two ways:

- `ref`: `{ "kind": "ingredient", "id": "<id of packages/app/data/ingredient-catalogue.json>" }`,
  or `{ "kind": "component", "id": "<a component of this file>" }`. Look the
  ingredient up in the catalogue; the validator refuses an id it does not have.
- `wanted`: `{ en, de }`, **only while the catalogue lacks the ingredient**
  (a food the USDA data does not have: meat, fish, bouquet garni, orange-flower
  water, whole cloves ...). First look for the food in the catalogue by its
  English and German names and in the group nodes of the tree; a food that
  only the selection rule leaves out but the USDA data has is added through
  [named foods](ingredient-catalogue.md#named-foods), not typed. A dish with a
  `wanted` line can be read but not yet copied into the notebook. The finder
  never counts such a line as lacking and names it apart; a line whose English
  or German text is water ("Water", "Cold water", "Wasser") is not asked for at
  all ([engine rules](engine-rules.md#the-shipped-classics-in-the-finder)).
  Plain water is no `wanted` line: it points at the catalogue's tap water
  (`fdc-173647`), cold water with a note that says so. The
  names that remain are an explicit, reviewed list in
  `test/classics-wanted-list.test.ts`: a new unmatched line fails it until a
  reviewer adds the name there.

Exactly one of the two. Further fields: `key` (a slug, unique in the component:
**give one to every line that a step uses, or that is settled**), `role`,
`state` (`raw`, `cooked`, `prepared`), `note`, `sourceNote` and `amountWord`
(lines only, below) and `optional` (slots).

### Cooking help and remarks about the source are two fields

A line has two texts, each `{ en, de }`, and they are shown in different places:

| Field        | What it holds                                                                                                                                                                                                                                     | Where the app shows it                                                                    |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| `note`       | **Cooking help**: what the cook needs to know about this ingredient ("Boiled potatoes, cut into slices.", "For the buttered pan.", "Added only when cooking starts, as onions harden in vinegar.").                                               | With the line, and when cooking.                                                          |
| `sourceNote` | **A remark about the source**: that the source gives no amount, that a number is not legible in a scan, what a second edition reads, which of the source's alternatives we chose, where a sentence is from. Our own words, with what it rests on. | Only inside **Source** at the foot of the dish, never in the line and never when cooking. |

The test is one question: _would a cook standing at the stove want this?_ If it
is about the book, the scan, the edition or our choice, it is a `sourceNote`. A
sentence that says both is split in two. A step may have a `sourceNote` as well
(a time that is not legible); its `text` is only the method. The wording test
scans both. Nothing of the provenance is dropped: a remark is moved, not deleted.
The maintainer texts `settled[].reason` and `check.note` are neither: they are
written for the next transcriber, in English, may name files, and are **not
shown in the app** at all.

## Amounts as the source gives them

`amount` is `{ "value": 2, "unit": "...", "original": "..." }`:

- `value` is a number greater than zero. For a range ("2 to 3") add `max`: `value` 2, `max` 3.
- `unit` is an id of `units.json` (`g`, `kg`, `oz`, `lb`, `ml`, `l`, `tsp`,
  `tbsp`, `cup`, `count`) or a word defined in the file's `units`.
- `original` (optional) is the short original wording, for example the
  source's own "1 Pfund" or "a piece weighing from 5 to 6 pounds"; it is shown
  **only inside Source** ("Remarks on the source"), in quotation marks, not
  beside the amount.
- **No amount in the source** ("salt", "some butter", "a spoonful of an unknown
  size"): write the line **without** `amount`; the app then shows the **name
  alone**, and says nothing about the missing amount in the line. Put the reason
  in `sourceNote` ("The source gives no amount."). Or settle a number (see below).
- **"To taste" and "as needed"** are said only where the source says them, and
  then with `amountWord`: `"to-taste"` (al gusto, nach Geschmack) or `"as-needed"`
  (quanto basta, nach Bedarf). `amountWord` is only for a line without `amount`
  (the schema and the validator refuse both: `amount-word`). Do not use it for a
  line whose source gives no amount: that is a missing amount, not "to taste".
  The source's own words go into `sourceNote` ('Source wording: "al gusto".').
- Never write a fraction as text ("1 1/2"): write `1.5`.

### Source unit words

If the source's unit is not in `units.json`, define it in the file:

```json
"units": {
  "Example-measure": { "kind": "mass", "factor": 100, "read": "where the equivalence was read" }
}
```

A word of the table `packages/engine/data/source-units.json` is not defined
again either: `pr-pfund` (Prussian pound, 467.711 g), `pr-loth` (1/32 pound)
and `pr-quart` (1.145 l; the book's "Maß" is one Quart), each with where its
size was read ([Davidis 1849](davidis-1849.md#the-units)).

`kind` is `mass` (`factor` = grams in one unit), `volume` (millilitres) or
`count` (pieces). `read` names the page, table or standard that gives the
size; **no size from memory**, and none that you cannot point at. A word the
table has (`tsp`) is not defined again, and a defined word that no amount uses
is reported.

## Steps

`steps` (in a component) is the method **in our own words**, in order. Each step is

```json
{
  "text": { "en": "...", "de": "..." },
  "technique": "fold-in",
  "uses": ["fat"],
  "time": { "value": 5, "unit": "min" },
  "temperature": { "value": 180, "unit": "C" }
}
```

**Every step names what is done** (since 2026-11-20), by exactly one of two
words:

- `technique`: a technique file that exists. **A technique is a promise to
  teach:** its note is shown beside the first step of the dish that names it,
  so a step gets a technique only when that note fits what the cook does in
  this step. "Brown the flour in the fat" is a roux; "Bring to the boil" inside
  a skimming step is skimming; cutting a chicken into joints is not knife cuts
  (the note is about pieces of one size).
- `action`: a plain action of `packages/engine/data/actions.json` (42: add,
  stir, season, pour, sprinkle, strain, take off the heat, serve ...). It names
  the step and teaches nothing. **When in doubt, the plain action**, or the
  nearest one: "prepare" for what has no word of its own (tie the meat, break
  the bones, separate the eggs, line a mould).

How to choose when a step does several things: the technique, if one fits;
otherwise the action that handles the lines the step names ("take the pot off
the heat and stir in the butter" is stir); otherwise the first. Salt, pepper
and spices alone are "season", other things "add". Into a mould, a dish or a
tureen is "fill"; over something or into the pan is "pour". A step that does
nothing (a sign that the dish is done) has no word and stands, with the
reason, in the list of `packages/app/test/classics-steps.test.ts`; that test
holds every other step to one word. A plain action that is missing is proposed
to the owner, not invented in a dish file: the validator refuses an unknown
one (`unknown-action`). No technique is added without a sourced note.

`npm run propose:steps -- <part of the path>` prints, for each step, what the
word lists would propose from the English and the German sentence
([engine rules](engine-rules.md#proposing-a-step-from-a-sentence)), beside
what the file says. It is a word match and often not what the step means;
the transcriber decides by reading.

`sourceNote` (optional,
`{ en, de }`) a remark about the source for this step, shown only in Source;
`uses` the `key`s of the lines
the step names (a step that names no ingredient of its component has no
`uses`; "the dough", "the sauce" and water that is no line are no
ingredient); `time` (`s`, `min`, `h`) and `temperature` (`C`, `F`) **as the
source gives them**, one number or a range with `to`. A word ("moderate oven")
or another scale goes into the text.

### No amount in a step

Since 2026-12-23 (issue 225). The ingredient list follows the portions and a
step's text does not: "the 450 ml of water" stood above 225 ml in the list,
because every dish opens at 2 portions. So a step names no amount, in neither
language:

- **Leave the number out** where the step can do without it ("Put the rice and
  the water into a pot"): "You use" shows the scaled amount under the step.
  Two lines of one ingredient are "the first measure of butter" and "the second
  measure of butter", in the order of the lines.
- **A part of a line is a share**: "two thirds of the oil", "keep about a sixth
  of it back".
- **What is no line, and the number of pieces, is said per person**: "2 per
  person", "about 50 ml of their cooking liquid per person", "one of 150 g per
  person". The size of one piece may stand ("about 60 ml of batter for each
  pancake").
- **A pan** is named by how full it gets ("a pan that it fills to three
  quarters"), not by its litres. A number of pieces, yolks or eggs is an amount
  too ("the ten egg yolks" are five at 2 portions).

Times, temperatures and lengths stay. `packages/app/step-amounts.mjs` finds the
rest; `test/step-amounts.test.ts` holds every shipped dish, frame and pack dish
to it, and `npm run validate:content` says it for one file. A number that is no
amount ("two forks") is listed in `MARKED_AMOUNTS` there, with the reason. The
check knows numbers, masses, volumes and spoons; "a ladle of broth" or "a pinch"
passes, so read for those.

#### Nor in the note beside an ingredient

Since 2026-12-23 ([issue 233](https://github.com/nexumia-de/domus/issues/233)).
"About 600 g" stood beside 2½ tomatoes: it was the weight of five. The `note` of
a line follows the same rule, in both languages:

- **The weight or measure of one piece**: "about 120 g each", "about 40 ml per
  lemon", "about 17 g per tablespoon", "about 7 g per sachet".
- **No count that the list shows anyway**: "Cloves, sliced.", not "Three
  cloves, sliced."; also not for one ("Clove.").
- **An amount that is only in the note**, because the source measures with a
  spoon or a size nobody knows, is said per something the list has: "one
  spoonful per egg", "for every 2 egg yolks a piece the size of an egg"; where
  nothing fits, "for every 4 persons a handful", with the number of persons of
  the recipe. In German "pro Ei", "für je 2 Eigelb". One use of several is a
  share ("a third of it for the whites").
- **How the source measured** ("the décilitre is 0.1 litre", "a pan that holds
  4 litres") is a `sourceNote`.

The same test and `npm run validate:content` read the notes. Beside the numbers
they know one piece, vessel or handful ("one clove", "a deep plate full", "a
piece the size of an egg"); "a pinch", "a little" and "a few leaves" pass, as
they name no amount.

### One food, one name

Since 2026-12-23 ([issue 258](https://github.com/nexumia-de/domus/issues/258)).
The list said "Eggplant" and the steps of the same recipe "aubergine". A step
calls a food what the ingredient list calls it, which is the catalogue's
[kitchen name](ingredient-catalogue.md#kitchen-names), in both languages: spring
onions, not scallions; "Karotten", not "Möhren"; "Eigelb", not "Dotter".

- **Shorter is fine**: "the oil" for "Olive oil", "the rice", "the meat".
- **The kind is fine** where the list has only the general name: "the spaghetti"
  for "Dried pasta", "die Champignons" for "Pilze"; so is the general word
  ("das Huhn").
- **The source's own word** goes into the note beside the line ("Ghee.",
  "Carnesecca is salted pork belly"), not into the steps.
- **What the pot holds** has its own name: the broth of a pot-au-feu is no
  ingredient of it.

`packages/app/step-names.mjs` has the table of second names;
`test/step-names.test.ts` holds every shipped step to it, and `npm run
validate:content` says it for one file. It looks only at the foods a step
`uses` and knows only the words of the table: add a pair when you meet a new one.
The name of a dish is not a step: "Garlic prawns" stays.

## What was settled

Where the source is vague, we settle and say so. Every settled thing is an
entry of `settled`: `what`, `value` (text), `reason`, and `target`:

- the number of persons: `persons.basis` `settled` and an entry with target `persons`;
- an amount: the line has `"settled": true` and a `key`, and the entry's
  target is `<component id>/<line key>` (`slots/<key>` for a slot).

A settled line or slot may have no `amount`: then the entry records a choice,
not a number, and its `value` is free text ("water, not broth: the source says
either"). A line left without amount and without `settled` shows its name alone.
The validator checks that both sides exist and does not ask for an amount. What
the app shows of `settled`: only the mark "settled by us" on the line and, for
persons, the sentence "The source names no number; we took 6 persons." in
Source; the `reason` texts are not shown.

## The second check

`check.method`: `page-image` (the numbers were compared with the opened page
image), `second-edition` (with a second scan or edition) or `second-reader`
(a second person read the same text). `check.note` says by whom and what was
compared. It must be someone who did not transcribe the dish. The app shows
one sentence for the method inside Source; the note stays in the file.

# An own recipe

A recipe of the project's own follows no source
([decision](decisions/own-recipes.md)): an AI model wrote it from general
cooking knowledge. It is a dish file with these differences.

- `source` is `{ "own": true, "year": 2026 }` and nothing else. The app
  shows, in place of a source, that it is the app's own recipe, written
  by an AI model, read a second time, cooked by nobody.
- `originalName` is the dish's usual name in the language of its cuisine,
  in Latin letters.
- `persons.basis` is `stated`; `settled` is empty: there is no source that
  was vague.
- Every ingredient line has an `amount` in a unit of the engine's table
  (grams, millilitres, a count; spoons where a cook measures so), without
  `original`. No `sourceNote`, no source unit words in `units`.
- `check.method` is `second-reader`; the note says that a second agent
  session read the recipe for proportions, times and order, and what it
  changed.

Everything else holds as for a cited dish: both languages, the kit's
steps, a role on every component of a base, the wording.

# A base

A base is a shipped file to build one's own dishes on: a sauce, a dough,
a frame such as tacos ([decision](decisions/bases-and-pack.md)). It is a
dish file with `"kind": "base"` and follows every rule above; in
addition:

- **At least one slot is filled by a component** of the file
  (`base-without-component` otherwise).
- **A component that no slot reaches is an alternative** for the slots
  of its `role`, when a component fills such a slot: for a slot `main`
  filled by `beans`, a component `squash` with `"role": "main"` that no
  slot and no line names is offered in its place. Its lines may name
  other components (a dressing); those count as used. A component of a
  role no slot has, or without a role, is unused, as in a dish.
- **There is no list of alternatives.** Give the alternative its role
  and leave it out of the slots. Keep copies it into the notebook with
  its role, where Swap offers it; the finder does not ask for it.
- **An alternative comes from the base's one source**, as every line.
  A variant only another source gives becomes its own base, not a
  component here.

The import pack (`packages/app/data/pack/<country>/`) holds dish files
in the same format and under the same tests; a base never lies there,
and an id lies in one folder only.

# A frame

A frame (tacos, a plate of curry with rice, a pizza) is the project's own
composition and brings no recipe of its own
([building kit](decisions/building-kit.md), answer 1). It is not a dish
file but a short file in `packages/app/data/frames/<id>.json` that names,
per slot, which shipped recipes can fill it:

- `id`, `name` (both languages), `originalName`, `country`, `course`,
  `persons`, `year`, and a `note` in both languages that says in which
  order the parts are made and what the frame leaves out.
- `slots`: each has a `role` and either `parts`, the ids of shipped
  recipes (the first fills the slot, the others are its alternatives), or
  `ingredient` with an `amount`, a plain catalogue ingredient (the
  mozzarella of the pizza), or `options` with a share (below, [a slot of
  ingredients](#a-slot-of-ingredients)). `optional` as on a dish's slot.

**The build composes it into a base** (`packages/app/compose-frames.mjs`):
each part's one component is copied into the frame under the recipe's
name, with the slot's role, its amounts scaled from the recipe's persons
to the frame's, and `from` (the recipe's id, name and source). The result
is a dish file with `kind` `base` and `frame: true` in `classics.json`,
so Keep, Swap, the finder, the characters and the views need nothing of
their own: a part that fills no slot is an alternative by the rule of a
base (the same role).

**What can be a part**: a recipe of the project's own (no source units,
nothing settled) that is one component in one slot, whose lines name
ingredients only. A frame that names another recipe, an unknown id, the
same recipe twice, or whose id a shipped recipe has, fails the build with
every reason. A part with a `wanted` line would keep the whole frame out
of the notebook, so none is used (the miso soup is left out of the
Japanese set meal and its note says so).

**A slot may have a choice.** A second recipe in `parts` is an
alternative of the slot, by the rule of a base. A shipped base is shown
as it is cooked, without its alternatives (`withoutAlternatives`): the
ingredients, the steps, the nutrition, the characters and the list on
Cook see the recipe that fills the slot and not the others. On the dish
screen, a slot with alternatives has a choice under the ingredients
("Choose what goes in"); choosing puts that recipe into the slot
(`chooseAlternative`), and the screen, the cook screen and Keep follow
it, and so does every list that judges the dish: Cook's row, the
filter, "Only with what I have", "Use up first" and the random pick
(since 2026-11-24, [behaviour](behaviour.md#cook)). The choice lasts
while the app is open and is not stored: after a reload the frame is
shipped again, on its page and in the lists alike. One action stores it,
since 2026-12-22: ["Save as my variation"](behaviour.md#my-variation) makes
an own dish of it, linked back by `basedOn`. Keep
copies the base with every alternative, so Swap offers them in the
notebook. A frame's "without meat and fish" follows the parts in the
dish. A first build listed an alternative among the ingredients, seen in a
browser; `e2e/kit-parts.mjs` pins the list before and after a choice.
The native Linux app (since 2026-11-24) shows a frame as it is cooked
and offers the same choice as a combo row per slot under the
ingredients, with the web app's module; its dish page had listed the
alternative among the parts until then
([native app](native-linux.md#a-choice-of-filling)).

**A frame's name names no part the cook can swap.** The name stands in
the list, the search and the heading whatever is chosen, and the choice
is not stored; a name that named the salmon stood under "Without meat
and fish" once the omelette was chosen. A name names only parts of slots
without alternatives, or a word that covers every option ("a stir-fry",
"Einlage"). Five names were changed for this on 2026-11-24.

**What a frame claims.** Its source section says that the app put it
together and lists each part with where it comes from. Nobody read the
combination as a whole and nobody cooked it; `check.note` says so.

## A slot of ingredients

Since 2026-12-06 ([frameworks](decisions/frameworks.md), issue 68). A slot
may be a role with a share and a choice of catalogue ingredients instead of
recipes:

- `options`: catalogue ingredient or group ids; the first fills the slot,
  the others are its alternatives. A slot with `options` has no recipe
  `parts`.
- `parts`: the slot's share of the frame's mass, a number above zero (3
  grain to 7 vegetables to 0.5 herbs), or, for a seasoning, `perPerson`
  instead: a starting amount per person (`{ "value": 1, "unit": "g" }`).
  Exactly one of the two.
- `gramsPerPerson` on the frame: the mass of the slots with a share
  together, for one person (210 g for the grain salad).
- `steps` (optional): the slot's steps, as a component's, the same for
  every option; they name the slot's line by its role (`"uses": ["herb"]`).

**Amounts are derived, never stored**: a slot's grams are
`parts / sum of parts × gramsPerPerson × persons`, to three significant
digits as a scaled recipe's (`slotGrams`); a `perPerson` amount is times
the persons. The build makes each option a component of one ingredient
line with the slot's role (id `<role>-<ingredient id>`, named as the app
names the ingredient), so the rule of a base makes the others alternatives
and Keep, Swap, the finder and "Only with what I have" need nothing new.
The dish screen lists such a component as a line without a heading.

**The build refuses**, with every reason: an option id the catalogue does
not have, an option named twice, an empty `options`, a slot with
`options` and recipe parts or a plain `ingredient` or `amount`, a share that is not a number above zero, a
slot with both or neither of `parts` and `perPerson`, a `perPerson`
that is no amount above zero with a unit, and shares without a `gramsPerPerson` above
zero. A frame of recipe parts only builds as before, byte for byte
(`test/frame-options.test.ts` pins the hashes of the thirteen older ones).

A frame with such a slot is a framework: its `check.note` and the source
section say that its shares, amounts and options are the project's own,
written by an AI model and read a second time by another agent, and list
the recipes it takes. Every option needs a kitchen name
(`test/kitchen-names.test.ts`). A frame has no steps of its own: the
grain salad's folding step belongs to its salt slot; "Taste and adjust"
comes after every part's steps ([below](#what-a-frame-says)).

## What a frame says

Since 2026-12-07 ([frameworks](decisions/frameworks.md), point 2, issue
71). Around its slots a frame file says, in both languages:

- **`why`** on each slot: `text`, one sentence on what the slot brings
  ("the body of the salad: a chewy grain that carries the dressing"), and
  `technique` (optional), the id of a technique file that the slot's work
  uses, best one its steps name; none where none fits (salt, a raw herb).
- **`taste`**: the last step "Taste and adjust". `levers`, one to four
  taste effects of the [taste-effect table](taste-effects.md) (`sour`,
  `salty`, `sweet`, `bitter`, `umami`, `hot`, `fresh`, `fat`) that a cook
  turns at the end of this dish, and `text`, what to taste and what to add,
  **every addition with a number** ("a pinch of salt, about 0.5 g, at a
  time"; [every amount](decisions/frameworks.md#what-follows-agent)).
- **`combinations`** (only on a frame with a choice): two or three named
  fillings, `name` and `choose`, which maps the `role` of a slot with a
  choice to one of that slot's own `parts` (a recipe id) or `options` (a
  catalogue id). A slot it does not name keeps its first filling. The name
  says the character ("Fresh and Mediterranean"), not the parts.
- **`questions`**: one to four, each `question` and `answer`, and either
  `"judgement": true` (the app's judgement, written by an AI model; a
  model's memory is never a source) or a `source` (`title`, `place`,
  `sentence`, optional `url` and `licence`), as a technique's.

The build (`frame-texts.mjs`, called by `compose-frames.mjs`) puts them
into the composed base as `framework`, by slot index and component id
(`classic.schema.json`), and **refuses**, with every reason: a combination
naming a filling its slot lacks, a role that no slot or two slots have, a
slot without a choice, nothing, or the fillings of another combination
(a slot it does not name counts with its first filling);
fewer than two or more than three combinations; a technique that does not
exist; a lever that is no taste effect or comes twice, more than four
levers; a question with
neither a source nor the judgement mark, or with both; more than four
questions; a text missing in one language (`test/frame-texts.test.ts`).
The texts are the project's own, written by an AI model and read once
more by another agent ([own recipes](decisions/own-recipes.md)); nothing
is taken from Cook Well or another source. What the screen does with them:
[behaviour](behaviour.md#what-a-frame-says).

# Validating one file

```sh
npm run validate:content -- packages/app/data/classics/de/<id>.json
npm run validate:content -- packages/app/data/pack/de/<id>.json
```

The command first generates what it needs and git ignores (the compiled
schemas, the technique and dish indexes), so it works in a fresh checkout
after `npm ci`; nothing has to be built or tested before.

For a technique or a handling rule: `npm run validate:content -- packages/engine/data/techniques/<id>.json` or `.../data/handling/<id>.json`.
The command checks the schema, the file name and folder, then the engine's
rules against the shipped techniques and the catalogue, and derives the dish
for two portions; it prints what is wrong and exits with 1, or prints `ok`. It
also says how many `wanted` lines are left. The invented example fails it on
two counts, as it should: its ingredient and its technique are not real.
`npm run check` runs the same rules over every shipped file
(`test/content.test.ts`, `test/classics.test.ts`).

# Open

- Whether the export file gets a collection for skill state
  ([data model](data-model.md#skill-state)).
- A dish's slot with a range is copied as its middle; only components' lines
  keep the range in their note.
- All shipped dishes are bundled into the app's script; when there are many,
  they are loaded per country instead.

# A substitute file

A substitute says what replaces an ingredient and what changes. It is reference
knowledge: the app always offers it and it does not fade when the user learns
skills. **One direction per file**: `flour-to-cornstarch` and
`cornstarch-to-flour` are two files, and the second is written only if the
source says it. The shapes are in the [data model](data-model.md#substitute-effect);
the engine rules are in [engine rules](engine-rules.md#substitute-effects). The
example is invented.

```json
{
  "id": "example-a-to-b",
  "from": "example-ingredient-a",
  "to": "example-ingredient-b",
  "factor": 0.5,
  "changes": {
    "en": "Example effect (fictional): say in one or two short sentences what changes.",
    "de": "Beispielwirkung (erfunden): in ein bis zwei kurzen Sätzen sagen, was sich ändert."
  },
  "level": "textbook",
  "sources": [
    {
      "title": "An Example Textbook (fictional, not a real book)",
      "place": "chapter 1, page 1",
      "url": "https://example.org/example-textbook",
      "licence": "CC0-1.0 (invented for this example)",
      "sentence": "This sentence is invented for the example and rests on nothing."
    }
  ]
}
```

| Field     | What to write                                                                                                                                                                                                                                                  |
| --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`      | The slug, `<from>-to-<to>`; the file name.                                                                                                                                                                                                                     |
| `from`    | The id of a catalogue ingredient or group that is replaced. A group covers everything below it.                                                                                                                                                                |
| `to`      | The id of a catalogue ingredient or group that replaces it. Pick the narrowest one the source names (a source that says "regular corn syrup" does not name the group of all corn syrups).                                                                      |
| `factor`  | Optional: how much of `to` replaces one unit of `from`, **only when the source states a number** (the source says "half the amount" or "1.25"). "Up to 50 % more" is a limit, not a factor: leave `factor` out.                                                |
| `changes` | `{ en, de }`: what changes, in one or two short sentences, in your own words, from the source. Taste, texture, amount, handling. **If the source names the replacement but not the effect, say only that.**                                                    |
| `level`   | `studied` only where a study measured it; `textbook` where a textbook states it; `tested` where the author ran the experiment; `authority` where an official body states it; `tradition` where kitchens' sources state it. No source: the file is not written. |
| `sources` | At least one, each with `sentence`: the sentence of the source the statement rests on, at most 25 words, verbatim. A table row may stand as the sentence, with the table named in `place`.                                                                     |

How to write one: open a source first, find the sentence that states the
replacement and its effect (and the factor), and only then write `changes`. A
note that says more than its source is cut back. Wording never judges: say what
changes, not whether it is good (a test scans `changes` for the words of
[behaviour](behaviour.md)). The tests check the two languages, the sentence
length, that the file name is the id and that `from` and `to` are in the
catalogue.
