---
type: Reference
title: Reviews
description: The record of changes that several agents made together - per change who did which part, who checked what, what the checks found and fixed, the test counts, and what nobody verified; the first entry is roadmap goal 6 (Mixtura on spaces) of 2026-11-20; where the rules for this record come from.
tags: [reviews, agents, process, verification]
generated: { by: claude-code, at: 2026-11-20 }
sources:
  - id: rules
    title: 'AGENTS.md: Fixes and reviews'
    url: ../AGENTS.md
  - id: morphcook
    title: 'TheMorpheus407/morphcook-refined (docs/production-issue-reviews.md and the ordering documents; read on 2026-11-20, its tests were not run)'
    url: https://github.com/TheMorpheus407/morphcook-refined
---

# Reviews

One entry per change that more than one agent worked on, newest first.
The rule is in [AGENTS.md](../AGENTS.md). An entry says who did what and
who checked it, so a reader can tell a checked claim from an unchecked
one. "Lead" is the agent that held the task and committed; the others
were given one part each and reported back.

## 2027-01-01: review of the deploy checks and the one toolkit pin

- **Written by**: one agent (Claude Code): `scripts/check-deploy.mjs` and `scripts/toolkit-commit.sh` with their tests, the workflow and action changes, `dependencies.md`, docs.
- **Reviewed by**: an independent review run that wrote none of it, on commit `ac4cb6b`. Verdict: REQUEST CHANGES.
- **Findings, fixed** (by the writer, 6 required, 5 optional): the check after the deploy failed all four pages when Cloudflare injects a script from `/cdn-cgi/`; the log said the old check did not ask for `/emptio/`, which it did; Mixtura's `deployment.md` still described the old check; the root `dependencies.md` repeated versions against issue 290; a comment in `native-flatpak` said there is no `dependencies.md`; this entry was missing. Optional: `toolkit-commit.sh` accepted a pin beside a job on `@main` or a tag; an empty `DEPLOY_CHECK_TRIES` reported success without a request (the variable is gone); the total time of the requests had no bound; `deployment.md` did not say which files are compared or that a red check skips the redirects; an unrelated entry in Culina's index.
- **Findings, left**: none.
- **Not verified by anyone**: the changed workflows and the screenshot step on GitHub; the check after the deploy and the rollback against Cloudflare. The fixes themselves had no second review when this was written.

## 2026-12-24: review of pull request 320 (Native apps: the Undo button of a toast is whole, issue 316)

- **Written by**: one agent (Claude Code): the height request in `packages/gjs/src/toasts.ts`, the `next-toast` cases, docs.
- **Reviewed by**: one agent (Claude Code) that wrote none of it: the diff against issue 316 and the rules; `interact:messages` with the new and the old `toasts.ts` (old: 2 of 7 `next-toast` cases fail in English, 4 of 7 in German, everything else passes); the screenshots of both side by side at 360 x 720 light; with a throwaway script the same texts at 125 % text size and in a window 1000 px wide, every button whole.
- **Findings, fixed**: none.
- **Findings, left**: at 125 % a toast of six lines loses its first and last letters in its round corners (issue 322); the old code cut the button there instead.
- **Counts**: the checks of all parts and the root; the smoke and interaction checks of the three native apps (Mixtura 39, Emptio 64, Culina 120 lines) and `interact:toasts` (14); the browser suites of the four web apps and the site check. One slow Mixtura step timed out while three suites ran side by side and passed alone.
- **Not verified**: the Flatpaks and a libadwaita newer than 1.5, a real phone, dark style, a screen reader.

## 2026-12-24: review of pull request 313 (Mixtura native: what a drink lacks on the shopping list, issue 263)

- **Written by**: one agent (Claude Code): the button on the drink's page, the list writer shared with the web app, the sync loop, the toast of several lines in `packages/gjs`, tests, docs.
- **Reviewed by**: one agent (Claude Code) that wrote none of it: the diff against issue 263 and the rules; the interaction checks of the three native apps and `interact:messages`; the screenshots of the new step at 360 x 720 light, and of the long toast in German.
- **Findings, fixed**: a word longer than a toast's line made the toast wider than a phone's window and pushed Undo over its edge; before the pull request such a text ended in "…" and Undo stayed. `toasts.ts` breaks the word; 'long-word: the text and its Undo show whole' in `packages/gjs/tooling/interact-messages.mjs` fails on 23f3c5bd, the long-toast cases of that file pass before and after.
- **Findings, left**: none.
- **Counts**: the checks of every part but `model`, `host` and `domus`, which the pull request does not touch; 38 lines of Mixtura's native interaction check.
- **Not verified**: the web browser suites here (they passed in CI on 23f3c5bd, and the review changed no web code), the Flatpak builds with the review's fix, a real phone, dark style, a screen reader.

## 2026-12-24: review of pull request 300 (Culina: no Undo after a catalogue pick of what is in stock, issue 250)

- **Written by**: one agent (Claude Code): `tick` and its Undo in `src/notebook/stock.ts`, the toast in `stock-add.ts`, tests, docs.
- **Reviewed by**: one agent (Claude Code) that wrote none of it, with one forked reviewer for the diff: the diff against issue 250 and the rules; the unit tests with the two source files of 6c79ba5b, where the two new ones and the changed one of issue 242 fail and the other 16 pass; the toast at 360 x 720 light and 1000 x 700 dark.
- **Findings, fixed**: a quick double tap on a catalogue entry was two picks; the second found the thing there, and its toast without Undo took the place of the first one's. `catalogue-section.ts` ignores a tap on an entry that is still being copied; 'a double tap on an entry is one pick' in `e2e/stock-already.mjs` fails on efe47ad0, the other checks of that file pass before and after.
- **Findings, left**: none.
- **Counts**: Culina 1367 engine, 2014 app and 72 native tests; all 64 browser suites, in four parallel parts; the root checks; the site check.
- **Not verified by anyone**: two real devices, a real storage, a phone; the native jobs (`culina-linux-check`, `culina-flatpak`) ran only in CI.

## 2026-12-24: review of pull request 287 (one check command, issue 223)

- **Written by**: one agent (Claude Code): `scripts/check.sh`, its test, the jobs of `ci.yml`, the docs.
- **Reviewed by**: one agent (Claude Code) that wrote none of it, with one forked reviewer for the diff: each job's old steps against the script's (same npm scripts, permissions, triggers, names and artifacts), the lock and the install, the docs that name the old steps.
- **Findings, fixed**: a failed build of the model leaves `dist/index.d.ts`, so the next run took it for a good build and could print `check: passed.` on a model that CI rejects. The script removes the file now; 'a failed build of the model is not taken for a build by the next run' in `scripts/check.test.mjs` fails on fcd46543, the nine other cases pass before and after. Mixtura's CI section still named the old command.
- **Findings, left**: the CI sections of Culina, Emptio and the model describe the jobs of their old repositories, as before this change.
- **Not verified by anyone**: `playwright install --with-deps` in a session without a Chromium; the test only checks that it is called.

## 2026-12-24: review of pull request 281 (Culina: "Cooking now" by role, issue 210)

- **Written by**: one agent (Claude Code): `src/cooking/role-groups.ts`, both shells' lists, two rows of `ingredient-roles.json`, tests, docs, screenshots.
- **Reviewed by**: one agent (Claude Code) that wrote none of it, by itself without further reviewers: the diff against issue 210 and the rules; the groups of the owner's pan read food by food; the two new role rows (coriander leaves to finish, lime juice for the sauce, both agreed with); over 21 pans, that every row with a fit has a reason to say it with (3601 rows); the committed screenshots.
- **Findings, fixed**: none in the code; this entry was missing.
- **Findings, left**: none.
- **Counts**: Culina 1367 engine, 1991 app and 65 native tests; all 63 browser suites, those of the pairing lists also in CI's font; 101 native interaction checks; the site check.
- **Not verified by anyone**: a real phone, a screen reader, whether a cook would sort every food into the same role.

## 2026-12-23: review of pull request 275 (Mixtura: acid value for pineapple juice, issue 171)

- **Written by**: one agent (Claude Code): the value in `packages/engine/data/mixtura/values.json`, the seed version, two tests, the counts in `seed-data.md`.
- **Reviewed by**: one agent (Claude Code) that wrote none of it, by itself without further reviewers: the diff against issue 171 and the rules; the value against the one the checked classics already use; the table of counts, counted again over all 639 drinks with the app's model, with and without the value; both tests with the `values.json` of 3aad1916, where they fail and the other cases of their two files pass.
- **Findings, fixed**: none.
- **Findings, left**: the notice that names the paper is shown in the native app's About only; the web app's About never showed the seed's notice ([issue 277](https://github.com/nexumia-de/domus/issues/277)).
- **Counts**: Mixtura 1769 engine, 579 app and 14 native tests.
- **Not verified by anyone in this pull request**: the paper itself. Its page was read on 2026-11-17 for the classics and was blocked for the writer and the reviewer. It does not say which acid the 0.57 % is expressed as, while the citrus values are citric acid.

## 2026-12-23: review of pull request 272 (Frame: header titles and hyphens, issue 152)

- **Written by**: one agent (Claude Code): `packages/host/src/frame/title-fit.ts`, `testing/title.mjs`, the four apps' browser checks, docs.
- **Reviewed by**: one agent (Claude Code) that wrote none of it: the diff against issue 152 and the rules, the two red jobs on 96f91d30, and all shipped dish and drink names (about 1390 per language) laid out at 104 and 148 px in DejaVu Sans and Liberation Sans with the old CSS, the first version and the fixed one. The reviewer wrote the fixes; nobody else has checked those.
- **Findings, fixed**: with CI's font (DejaVu Sans) hyphens made "Daiquiri: Versionen" a line longer at 320 px and 200 % text, so its end was cut off (`mixtura-e2e`, `reflow.mjs`), hence a fifth line (not in Culina, whose header keeps its two); "Sauerb-ra-ten" was too wide for its line and broke without a hyphen (`culina-e2e`, `title-words.mjs`), hence pairs such as "br" stay together; "Whiskey Peach Smash" holds a no-break space and broke inside a word (new route in `reflow.mjs`). All three fail on 96f91d30 in that font and pass now; in Liberation Sans `reflow.mjs` passed there too. At 100 % text no shipped name is broken without a hyphen in either font.
- **Findings, left**: at 200 % text a few names that four lines broken at any letter held now need a sixth line; in all, fewer are cut off than before.
- **Counts**: host 298 tests; the browser suites of all four apps in CI's font.
- **Not verified by anyone**: a real phone, Firefox, Safari, a screen reader reading a title with soft hyphens.

## 2026-12-23: review of pull request 264 (Culina: the dish page's name and verdict, one name per food, issue 258)

- **Written by**: one agent (Claude Code): `src/screens/dish-name.ts`, `src/notebook/verdict-today.ts`, `step-names.mjs`, the step texts of 30 recipes, their tests, docs.
- **Reviewed by**: one agent (Claude Code) that wrote none of it: the diff against issue 258 and the rules, every changed recipe text, four of the eight new screenshots; a code review (one forked reviewer, 4 findings, all confirmed). The reviewer wrote the fixes; nobody else has checked those.
- **Findings, fixed**: an action tapped while a verdict was being written ran in between, so the toast could say "marked as cooked today" with no day kept; an Undo the store refused half way took back the verdict and left the day; a page drawn anew under the toast kept showing what its Undo had taken back; three files were not formatted, which made `culina-check` red. The two new cases of `test/verdict-today.test.ts` and the new checks of `e2e/dish-verdict-today.mjs` fail on 69112b85; its earlier cases pass before and after.
- **Counts**: Culina 1367 engine, 1970 app and 50 native tests (with `main` at d87c4086); 62 browser scenarios in four parallel parts.
- **Not verified by anyone**: a real phone, a screen reader, two real tabs, the Flatpak builds, second names of foods the table does not know.

## 2026-12-23: review of pull request 256 (Culina: a tap during a late answer, issue 255)

- **Written by**: one agent (Claude Code): `src/shell/press-hold.ts`, its use in "What I have" and "Cooking now", `e2e/tap-during-answer.mjs`, `test/press-hold.test.ts`, docs.
- **Reviewed by**: one agent (Claude Code) that wrote none of it: the diff against issue 255 and the rules; a code review (one forked reviewer, 1 finding); the new browser check with the fix and with the `cooking-now.ts` of 191f60e2; all 60 parts of Culina's e2e in three parallel groups. The commands run on the head are in the pull request's last comment.
- **Findings, fixed**: `e2e/tap-during-answer.mjs` could pass without the fix. On a busy machine the slices of "What it can become" outlasted its wait of 1.5 s, so the dishes came after the release ("What I have", mouse, passed once on the old code). All slices now run within the press: in four runs, two at a time beside two with the fix, the same five taps and the scroll fail on the old code.
- **Findings, left**: a click ends the hold also while a second finger is down. The tap that clicks redraws the rows itself, so holding on would save nothing, and a lost release would hold the answers back for good.
- **Not verified by anyone**: a real phone, a real slow connection, Firefox and WebKit; that the red `culina-e2e` on `main` of 2026-12-23 had this cause.

## 2026-12-23: review of pull request 252 (Culina: today's ideas are dinners, issue 229)

- **Written by**: one agent (Claude Code): which dishes can be an idea (`idea-dishes.ts`), the order of the walk and `spread.ts`, the idea card, tests, screenshots, docs.
- **Reviewed by**: one agent (Claude Code) that wrote none of it: the diff against issue 229 and the rules; a code review (one forked reviewer, 5 findings, each checked against the code or on the shipped dishes); the walk printed for the tenth of every month with Soup, for five days without a chip and under seven filters. The commands run on the merged head are in the pull request's last comment.
- **Findings, fixed**: `culina-check` was red (`walk.ts` not formatted). A filter that keeps only side dishes (cuisine Great Britain, character "crisp") hid the whole section with its chips. With Soup, a light soup in season led from June on (white flour soup on 10 June). A dish cooked last week came before new ones where it alone differed. A saved variation counted as the dish it came from (never an idea, or "A well-known classic"). Six cases of `test/idea-dishes.test.ts` and `test/cook-ideas.test.ts` fail on 4e95ccc4, the other 37 pass before and after. "Something else" did nothing where one idea is left (`e2e/cook-ideas.mjs`).
- **Not verified by anyone**: a phone, a screen reader, whether a cook would sort the three lists the same way.

## 2026-12-23: review of pull request 249 (Culina: "What I have", issue 228)

- **Written by**: one agent (Claude Code): the screen "What I have" on the web and in the native app, the common foods, the order of the search (`name-rank.ts`), the ranking of "What it can become", tests, screenshots, docs.
- **Reviewed by**: one agent (Claude Code) that wrote none of it: the diff against issue 228 and the rules, read by itself without further reviewers; some sixty common words typed into the search order by a throwaway script in both languages; Culina's checks, web e2e and native interaction check, with six of the screenshots looked at. The commands run on the merged head are in the pull request's last comment.
- **Findings, fixed**: `culina-check` was red (four files not formatted). Three words gave a wrong first row: "ham" Parsnips (German alias Hammelmöhre), "Paprika" the powder, "Eis" the eggs (three cases of `test/have-search.test.ts` fail on 3862ec76; the other search cases pass before and after).
- **Findings, left**: the search does not know "minced beef", which the screen offers as a button ([issue 251](https://github.com/nexumia-de/domus/issues/251)).
- **Not verified by anyone**: a phone and whether its keyboard stays open between two words, a screen reader, Firefox and WebKit, the Flatpak, whether the sixteen foods are the ones a cook has.

## 2026-12-23: review of pull request 235 (Shopping List: ticking offers Undo, issue 227)

- **Written by**: one agent (Claude Code): the toast of a tick, `onAct` of `createApp`, `createToasts` replacing the old toast, the raised toast of the native app, `tick-scenario.mjs`, step 3b of the native interaction check, docs.
- **Reviewed by**: one agent (Claude Code) that wrote none of it: the diff against issue 227 and the rules; a code review (one forked reviewer, 4 findings, each checked against the code); Emptio's e2e and native interaction check with its screenshots looked at. The commands run on the merged head are in the pull request's last comment.
- **Findings, fixed**: choosing another space in the web app's Settings kept the older Undo, which then worked on the other space (`switchStage`: the Settings check fails on 8e507bf3 in all three runs, the header's passes before and after). Native: the raised toast lay over the last row and the list could not be scrolled past it, against the design rule "a toast leaves room" (a new check in step 13c fails on 8e507bf3; the other 54 checks pass there).
- **Findings, left**: natively the Undo stays after switching the space ([issue 236](https://github.com/nexumia-de/domus/issues/236)); an action that says nothing, started while a tick is still being written, is followed by the tick's toast; an Undo that cannot be written says nothing, as every Undo of the app before this change.
- **Not verified by anyone**: a phone, a screen reader, the Flatpak's libadwaita (1.5 here), the room for the toast on the native pages other than the list.

## 2026-12-22: review of pull request 219 (errors at the field in the native apps, issue 217)

- **Written by**: one agent (Claude Code): `fieldMessage` and `dialogToasts` in `packages/gjs`, Join a Space and Create a Space on them, Emptio's KitchenOwl messages, the check `interact:messages`, docs.
- **Reviewed by**: one agent (Claude Code) that wrote none of it: the diff against issue 217 and the rules; a code review (one forked reviewer, no findings); `check:gjs` and the root's `npm run check`; `npm run smoke` of the three native apps; `interact:rows`; `interact:messages` with its screenshots looked at; `npm run interact`: Emptio 49 of 49, Mixtura 30 of 30, Culina 55 of 59 with the four failures of [issue 218](https://github.com/nexumia-de/domus/issues/218). By a throwaway script at 1000 × 700 in dark: an empty link, a wrong one, one already here, an empty name, a token applied with Enter.
- **Findings, fixed**: an error about a field was said nowhere when Create a Space was left while the storage was asked (a toast before this change); the message about a missing token stayed when another link was put in. Each has a step in `interact:messages` in both languages that fails on 0872226e; the other 22 steps pass there and after the fix (26 of 26).
- **Findings, left**: none.
- **Not verified by anyone**: a phone, the on-screen keyboard, a screen reader, the Flatpak's libadwaita (1.5 here), the WebDAV address error and the KitchenOwl messages on the screen, the change of storage during a creation.

## 2026-12-22: review of pull request 216 (the frame of the native apps, issue 192)

- **Written by**: one agent (Claude Code): `createToasts`, `installAppMenu`, `choiceRow`, `styleRow` and `joinGroup` in `packages/gjs`, `TOAST_MS` in the host package, the three native apps on them, a test, docs.
- **Reviewed by**: one agent (Claude Code) that wrote none of it: the diff against issue 192 and the rules, each removed copy compared with its replacement; a code review (one forked reviewer); `check:gjs`, `check:host`, `check:culina`, `check:emptio`, `check:mixtura`; `npm run smoke` of the three native apps; `npm run interact` with screenshots: Emptio 49 of 49, Mixtura 30 of 30, Culina 55 of 59 with the same four failures on `main` (2ed27af3). By a throwaway script in Broadway at 360 × 720, in all three apps: the choice Dark drawn and kept, a wrong link refused, a valid one joined against a fake GitHub (a space named "Tom & Ada", shown as written), the joined toast gone after 5.0 to 5.1 s; in Emptio the toast with Undo gone after about 8 s.
- **Findings, fixed**: none; no code was changed.
- **Findings, left**: the error for an invitation without access is cut off at 360 px, as before this change ([issue 217](https://github.com/nexumia-de/domus/issues/217)). With four interaction checks running at once Emptio's failed two steps of the category rename; with two at once it passed, on the branch and on `main`.
- **Not verified by anyone**: a phone, the pages under the Flatpak's libadwaita (1.5 here), the web frame's toast by hand (its defaults are the same numbers).

## 2026-12-22: review of pull request 213 (Culina: "Save as my variation", issue 70)

- **Written by**: one agent (Claude Code): `basedOn` in the dish record and export format 7, the form and "My variations" on the shipped page, "Based on" on the own dish, the second source of "New, but close", tests, e2e, screenshots and docs.
- **Reviewed by**: one agent (Claude Code) that wrote none of it, alone: the diff against issue 70 and the rules; the parts of `npm run check:culina`, `boundaries` and `words`; all 56 browser scripts (3164 checks, in three parallel parts against one build); a notebook written by the released culina-v0.3.0 in Chromium, then opened by this build on the same address: the stored rows are identical and open, its version 6 file imports, two presses of Enter save one variation, and v0.3.0 refuses the version 7 file and changes nothing; the committed screenshots looked at (four of six).
- **Findings, fixed**: `culina-check` was red on 614fefcc: `test/pan-dishes.test.ts` › "the steps give the list of one pass …" (from pull request 212) ran three pans in one test and passed the 5 s limit on the runner; one test per pan now, same assertions. The empty status line of the form was `display: none`, so a screen reader could miss its first message; no test pins this.
- **Findings, left**: a frame and a variation of it with the same filling can both stand in "What it can become" and in today's ideas, since a variation is a dish of its own; an ingredient the notebook holds under another id than the catalogue leaves its slot unknown, so no other option is offered from it.
- **Not verified by anyone**: a real phone, a screen reader, two tabs, the German texts by a native speaker.

## 2026-12-22: review of pull request 214 (an app's engine imports no host package, issue 191)

- **Written by**: one agent (Claude Code): `scripts/check-boundaries.mjs` with the engines as pure parts, its test, the ESLint rules of the three engines with their purity cases, docs.
- **Reviewed by**: one agent (Claude Code) that wrote none of it: the diff against issue 191 and the rules; nine probe imports appended to Emptio's `suggest.ts`, each run through the script and ESLint; `npm run check`.
- **Findings, fixed**: an engine could still name its app's native package (`@<app>/linux`), which imports the host packages; neither check saw it. The script now refuses every other package of the engine's own app (test 'the source of an engine names no other package of its own app' fails on 5362c2ea; the script's five other tests pass before and after).
- **Findings, left**: started by an absolute path through a symbolic link, the script takes itself for imported and passes without scanning, as `check-words.mjs` and `check-gtk-classes.mjs` do; `npm run boundaries` is not affected. ESLint's rule does not see a dynamic `import()`; the script does.
- **Not proven**: the script's tests call `problem` with paths and names; that a real file is scanned was only tried by hand with the probes.

## 2026-12-22: review of pull request 212 (Culina: "What it can become" on Cooking now, issue 38)

- **Written by**: one agent (Claude Code): `src/dishes/pan-dishes.ts` (the stock made in memory, the finder over own and shipped dishes and every other filling of a frame, the ranking), `src/dishes/fillings.ts` out of "Without shopping", the section on Cooking now, the removal of "This can become", tests, e2e, screenshots and docs.
- **Reviewed by**: one agent (Claude Code, Opus 5.5) that wrote none of it: the diff against issue 38 and the rules; a code review (one forked reviewer, each finding checked against the code); `npm run check:culina`; `npm run e2e -w culina` (3117 checks, then again after the fixes); the section driven in Chromium at 360 × 720 with the CPU slowed four times; the screenshots retaken with Inter and looked at (English light and dark, German).
- **Findings, fixed**: the finder ran in one pass inside the tap, so the tapped chip and every key waited for it: a 537 ms long task on this machine and the chip drawn 2.1 s after the tap at 4x slowdown; now in steps of eight dishes after the tap is drawn (46–68 ms to the chip at 4x), the list unchanged since the engine's ranking is a total order. The e2e checks "drawn while … still being worked out" and "no task … 250 ms or more" fail on bcf61849, and `test/pan-dishes.test.ts` › "worked out in steps" pins the same list. A failing step would have left the results busy for good. "uses: …" named the pan in tap order, not in the order of its chips (the e2e check fails on 2212f0a0). `docs/native-linux.md` still said "This can become".
- **Findings, left**: a pan that stays the same keeps its answer when the notebook changes meanwhile (a sync, a staple); the slices of a pan go on for up to about two seconds after leaving the screen; a dish lacking one or two lines that the row cannot name says "lacks 1 more"; a catalogue name with a comma ("Oil, coconut") reads as two in "uses: …" (the app's names, as on the chips).
- **Not verified by anyone**: a real phone and the time on one, a screen reader with `aria-busy`, a large own notebook (the own dishes are asked in one step), the German texts by a native speaker.

## 2026-12-22: review of pull request 211 (Culina native app: "Goes with" and "Cooking now", issue 25)

- **Written by**: one agent (Claude Code), continuing uncommitted work of an earlier, interrupted run: the native "Goes with" and "Cooking now" pages, the shared functions moved out of the web screens (`cooking/sections.ts`, `taste/words.ts`, `pairingLinesOf`), the pairing files compiled in, tests, interact checks, screenshots and docs.
- **Reviewed by**: one agent (Claude Code, Opus 5.5) that wrote none of it: the diff against issue 25 and the rules; a code review (one forked reviewer, each finding checked against the code); `npm run check:culina`; `npm run smoke -w @culina/linux`; `npm run interact -w @culina/linux` with screenshots; "Goes with" and a pan kept from before retaken at 360 × 720 and looked at.
- **Findings, fixed**: the cached ranking of "Cooking now" ignored the catalogue, which the session reads after start, so the page opened before that showed an empty list, and the search found nothing, until the pan changed (test 'a catalogue read after the page was first asked is ranked, not the empty one of before' fails on 08dfc1e6, passes after); a pan kept from before that showed only once the catalogue was read never read the flavour data ("loading" stayed); "Proven together" said "written by an AI model" on the closed row of the dish page, against Culina's rule that this stands one tap down, now inside the opened row; "Goes with" showed "Loading" and ranked again on every change of portions.
- **Findings, left**: each redraw of "Cooking now" compares the whole view as JSON (a few milliseconds); the review's note that the search's `quiet` guard does nothing is wrong (`GtkSearchEntry` sends `search-changed` at once when the text becomes empty).
- **Not verified by anyone**: a phone, swiping back, a screen reader, the German texts by a native speaker, the pages under the Flatpak's libadwaita.

## 2026-12-22: review of pull request 209 (Shopping List: recognised words, issues 163 and 202)

- **Written by**: one agent (Claude Code): the household's words in the list package (`categoryWordsOf`, `recognise`, rule 4), Emptio's Recognised words page on the web and natively, Culina's hand-over and KitchenOwl's items with the words, the native Categories page under libadwaita 1.5 (issue 202), tests, vectors, screenshots and docs.
- **Reviewed by**: one agent (Claude Code, Opus 5.5) that wrote none of it: the diff against both issues and the rules; a code review (one forked reviewer, each finding checked against the code); `npm run check:list`, `check:emptio`, the root format, boundary and word checks; `npm run e2e -w emptio` (423 checks); `npm run smoke` and `npm run interact -w @emptio/linux` (49 checks, libadwaita 1.5 in Broadway); the Words page retaken at 360 × 720 (English light, German dark) and looked at.
- **Findings, fixed**: the new CSS block had cut `.category-name .tag` in two (the Hidden tag lost its override); a rename or hide of a category that lost a word to another took the word back (the whole record's `updatedAt` decides); a word in a record that is no category counted but was listed nowhere; Undo of a removal took a word back from a category another device gave it meanwhile; natively a double tap on Add wrote twice and also closed Recognised words. Three tests in Emptio's `test/words.test.ts` fail on 152dc0a9 and pass after.
- **Findings, left**: `setWord` writes over a starting category's record that is no category value (`hidden: false`), as `changeCategory` already did before; such a record only comes from a foreign writer.
- **Not verified by anyone**: a phone, a screen reader, two real devices, the German texts by a native speaker, the pages under the Flatpak's libadwaita.

## 2026-12-22: review of pull request 199 (the date of an old sync, issue 193)

- **Written by**: one agent (Claude Code): hospes' `ago` with the local day in words and `locale` in `StatusWords`, `AgoWords`, the words of every app and of `@nexumia-de/gjs`, Household without its copy of `ago`, the tests and docs. A first review by another agent approved it with one nit.
- **Reviewed by**: one agent (Claude Code, Opus 5.5) that wrote none of it: the diff against issue 193 and the rules; a code review (one forked reviewer, each finding checked); `npm run check`; `npm run e2e -w @domus/app` with the screenshots; the new browser check run against the old `ago`.
- **Findings, fixed**: `docs/log.md` of hospes and gjs failed Prettier (no blank line before the next heading), so `npm run check` and CI's `host-check` and `gjs-check` were red although the pull request said green. The test's `afterEach` set `TZ` to the text "undefined" when it was unset. No browser check showed an old sync: added 'home: a sync three days ago says the day in words' to Household's e2e (fails in all four runs with the old `ago`, passes after). Log entries for Emptio, Culina and Mixtura, whose words changed.
- **Findings, left**: `ago` reads the device's time zone from `Intl`'s default instead of an option (hospes rule "no global is read where an option could carry it"); kept, because the device's zone is what every caller wants and the test pins it with `TZ`.
- **Not verified by anyone**: the ICU data of the GNOME runtime (native apps), a real device or time zone change, Culina's and Emptio's screens with an old sync, a run across midnight.
- **Second review, 2026-12-22** (another run of the firm, Claude Code, Opus 5.5, wrote none of it): `npm run check` green; `npm run e2e -w @domus/app` with screenshots (German, dark, 360 × 720, "Abgeglichen · 22. Dez. 2026", looked at); Mixtura's slow browser shard 2/3 twice locally (639 rows both times; CI's one failure, 120 rows after 6 s, was a slow runner, re-run). **Finding, fixed**: native Culina and Mixtura sync spaces too and show the same status, so the change is visible there, but only Emptio had a changelog fragment (and it named only KitchenOwl): fragments added for both, Emptio's now names spaces. **Not verified**: the native apps' screens.
- **Third review, 2026-12-22** (another run of the firm, Claude Code, Opus 5.5, wrote none of it): the diff again with every caller of `ago` and `statusText` (the type check makes each set `locale`); `main` (#197) merged in, conflicts only in two logs, both sides kept; `npm run check` green; `npm run e2e -w @domus/app` passes in all four runs, screenshot (German, dark, 360 × 720, "Abgeglichen · 22. Dez. 2026", no wrap) looked at. Nothing found. **Not verified**: the native apps' screens and the ICU data of the GNOME runtime.

## 2026-12-22: review of pull request 197 (leaving a space during a cycle leaves no row in the shared database, issue 190)

- **Written by**: one agent (Claude Code): the space guard in `createIdbStore`'s `writeCollection` and `changeRecords`, the two IndexedDB tests, the contract tests that put a space first, the `Store` contract comment and the docs. A first review (Claude Code) approved it.
- **Checked by**: a second reviewer agent (Claude Code, Opus 5.5) that wrote none of it: the diff against issue 190 and the rules; every caller of `writeCollection`, `changeRecords` and `localChange` for a write before `putSpace` and for a move that removes its source after the write; `main` merged in; `npm run check` (green); `npm run e2e` of Culina, Emptio, Mixtura and Household.
- **Findings, fixed**: the guard ran the put in the space lookup's callback, outside the `try` that hands a throw to the caller, so a refused put (`QuotaExceededError`) became an error of the page and a bare abort; this is the red `culina-e2e` (`e2e/hand-over.mjs`, "no console errors or foreign requests") and the new `store.test.ts` › 'a refused put rejects with its own error and writes nothing' fails without the `try`. A write dropped for a space left in another tab lost data where the caller removes the source afterwards: `movePersonalRecords` and Culina's `moveLegacyStock` now look up the target after the write and stop; `person-records.test.ts` › 'the household left in another tab during the move: the records stay on this device' and Culina's `stock-legacy.test.ts` › 'the space left in another tab during the move: the old items stay in Culina’s database' fail without the checks, the neighbouring tests pass before and after. `createMemoryStore` now drops a write for a space that is not there, like the IndexedDB store, so the apps' unit tests run against the same rule (only two host fixtures wrote without a space; they put one first). `packages/host/docs/log.md` failed `prettier --check` (the red `host-check`).
- **Findings, left**: a change made in a tab after the space was left in another tab is dropped without a word (the space and its data are gone; how each app shows that was not checked); every write now also holds `spaces` for its transaction.
- **Not verified by anyone**: a real browser's IndexedDB and a real second tab (`fake-indexeddb`, the leave injected into a wrapped store); a phone.
- **Third review** (Claude Code, Opus 5.5, wrote none of it): the diff again, every write caller in the apps (Household's create, join, connect and rename put the space first; Mixtura's pending stock notes already skip spaces that are gone); `main` merged in; `npm run check` green. Found: the memory store's new drop was pinned only through the two move tests. Added the matrix test `store.test.ts` › 'a write after removeSpace leaves no collection; put again, it is kept' for all three stores; it fails for the memory store on d38e13fc with the memory store of `main`, and passes for IndexedDB and files before and after. Nothing blocking.

## 2026-12-20: Culina "useful first" (a cook always knows what to cook), branch `ccr-b7873496-077ucu`

- **Written by**: five implementer agents (Claude Code, a smaller model family) one after another, each on one package: declutter and the navigation Today / Dishes / Mine (5a2d2b6); cooking mode with Get ready, timers and the rescue sheet (8ea1613); choosing - the seeded walk, the main idea, craving chips, "This can become", last note and next time (ecf4307); curated kitchen affinities and taste needs in Cooking now (e65edfb); the glossary fix, Goes with, dish time bands and the Skills path (4a525d4, 5b8f592, 6651d1f). A lead agent (Claude Code, Opus) wrote the briefs and looked at the screenshots only; it read no code.
- **Checked by**: one reviewer agent (Claude Code, Opus 5.5) that wrote none of the seven commits: the pure modules `cooking/timers.ts` and its screen (pause, resume, end time, several timers, the interval and listener after leaving), `dishes/walk.ts`, `cravings.ts`, `become.ts`, `next-time.ts`, `skills/*`; all of `cooking/rescue-data.ts` in English and German, all of `data/taste-needs.json`, 25 pairs of `data/affinities.json` and 30 bands of `data/dish-times.json` against their recipes, then every band against its steps for waits; every changed test and e2e script for dropped assertions (none: one file has fewer `expect` lines, its claims moved to the new need lists); files past 300 lines; provenance in primary UI; `behaviour.md`, `log.md`, `index.md`, `roadmap.md`.
- **Findings, fixed** (each its own commit naming the test that fails without it): "This can become" offered Sauerbraten for a pan of coconut oil, onions, carrots and mushrooms - a dish now needs half of its ingredients that the kitchen does not have anyway (staples, water) covered and ranks by coverage (`test/next-time-become.test.ts`, 2d7aa75); the skill line offered a dish marked "Not for me" and it and "This can become" ignored "Without meat and fish", and a marked own copy left its shipped dish in (`test/skills-path.test.ts`, `test/dishes-offered.test.ts`, 930707b); a page of Today crossing the walk's wrap could show one dish twice when a craving left two or three dishes (`test/cook-ideas.test.ts`, ccb72b6); eight dishes that wait for hours or a day were "medium" (`test/dish-times.test.ts`, 600810c); German rescue "Zu sauer" said fat takes the "Schärfe" (chili heat) instead of rounding off the acid (wording, no test, 72c20b9); the nine craving chips took three rows at 360 px - one row scrolling inside itself now, and the e2e overflow measure leaves out what such a row clips (`e2e/cook-ideas.mjs`, 47d9936); "settled by us" in the ingredient row became a quiet star explained under "About this recipe" (`e2e/classics.mjs`, be37600); the roadmap still listed the built packages as planned.
- **Findings, open**: timers tick only while the cooking screen is shown - a timer that ends while the cook is on another screen rings when they come back, not on time; the visibility listener of a left cooking screen is removed only at the next visibility change; `affinities.json` names a group and its member in one list in 18 places (wine and red wine for beef, mozzarella under tomatoes and basil); `screens/cook/cooking-now.ts` is 313 lines; mushrooms in the pan match no dish line in "This can become" (dishes name other mushroom ids); Bratkartoffeln is "long" because the potatoes must cool, which a cook with boiled potatoes from yesterday would not wait for.
- **Counts**: 8 review commits; tests after: app 1690, engine 638 and the other parts as `npm run check` reports, all green; Culina e2e green.
- **Not verified by anyone**: no cook has cooked with any of it; no real device or phone; the timers' sound and vibration; a screen reader on the new screens; the native Linux app is unchanged and now behind the web app (Today, cooking mode, Skills); every model-written table (rescue advice, taste needs, affinities, dish times, cravings, skill stages) is unreviewed by a cook - the reviewer sampled them, it did not check them all.
- **Fixed afterwards, unreviewed**: an implementer agent (Claude Code, Sonnet 5.5) fixed the open findings of this entry in five commits, each naming its test: timers run app-wide with the end banner on every screen (`test/timer-store.test.ts`, `e2e/cooking-tools.mjs`), the listener of a left cooking screen (`test/ticker.test.ts`), mushrooms in "This can become" (`test/become-data.test.ts`; the cause was parsley counting like a main ingredient, not the ids), the 15 affinity lists with a group and its member (`test/pairing-affinity.test.ts`; it changed two pinned results on purpose: ginger is the ninth strong fit of the owner's pan, 13 egg rows are "some"), and the split of `cooking-now.ts`. The Bratkartoffeln finding stays open.
- **These fixes are themselves unreviewed**: nobody other than the implementer read them; the e2e fix for ginger and the two changed test expectations in particular need a second reader.

## 2026-12-07: review of pull request 166 (one word for one thing: space and stock, issue 100)

- **Written by**: one agent (Claude Code): the glossary under [words](design.md#words), `scripts/check-words.mjs` in `npm run check` and CI's `root-checks`, German "Space" → "Raum" in Emptio, Culina, Mixtura's native app and `packages/gjs`, Culina's "What is there" → "Stock" and "Tick what you have", Mixtura's "Makeable" → "Can make" and "at hand" → "in stock", the e2e scripts, docs and screenshots.
- **Checked by**: a second agent (Claude Code, Opus 5.5) that wrote none of it: the diff against issue 100 and the rules; that the check lists 53 texts on `main` and none on the branch; how it sorts every string file into English and German (no German line read as English); a scan of all other source files, schemas and data for the replaced spellings (only code names, comments and shipped recipe prose); `npm run check:gjs`, `check:mixtura`, `check:culina`, `check:emptio`, `format:check`, `boundaries`, `words` (green); the Culina Stock and Mixtura Can make screenshots at 360 px.
- **Findings, fixed**: the check removed the `${…}` parts of a template literal before reading it, so the strings in them were never read, and that is where plurals are written (`${n === 1 ? 'Raum' : 'Räume'}`); a template nested in `${…}` (five in the string files) ended the outer one early. The scanner now reads `${…}` as code. Tests: `scripts/check-words.test.mjs`, run first by `npm run words`; its cases "the strings of a ternary inside ${…}" and "a template literal nested in ${…}" fail on 35b1932a, the three others pass before and after. The native apps had no changelog fragment for their changed words (the three red Changelog checks); added. Comments in Culina's native stock and Cook pages and three lines of Mixtura's stock docs still used the old words.
- **Not verified by anyone**: a phone, a screen reader, a German reader; spellings not in the table; Culina's native `interact` (issue 130).

## 2026-12-07: review of pull request 172 (Mixtura: acid figures for sours; one line where acid or amounts are missing, issue 101)

- **Written by**: one agent (Claude Code): `engine/data/mixtura/values.json` and the app's `seed-values.mjs` (acid of four citrus juices from Penniston 2008, acid 0 assumed for `spirits` and `simple-syrup`), the ingredient field `valueSources` (schema, type, data model), the engine's `measuredIds` with the vector flag `measured_ids`, `noLineHas`, the panel's "Acid is not known for these ingredients." (web and native, English and German), the empty New Drink panel with Method and Glass above it, the browser checks, the screenshots and the docs.
- **Checked by**: a second agent (Claude Code, Opus 5.5) that wrote none of it: the diff against issue 101 and the rules; the values against the curated classics (same numbers, same citation) and which seed ingredients inherit the two assumed zeros (54 spirits including sloe gin and flavoured rums, 8 syrups including orgeat and honey syrup; both marked `assumed`); that sugar to acid can only be unknown when sugar or acid is; `check:mixtura` (engine 1687, app 525, linux 13 tests); the full `npm run e2e -w mixtura` on the head 8229bca3 (2100 checks "ok"); the committed screenshots; the native drink page under Broadway at 360 × 720 in English and German (Adonis with the caption, a Daiquiri riff with its acid row, no defects in the log), own screenshots not committed.
- **Findings, fixed**: a swap or a version diff from a drink with an acid figure to one with no acid value on any line dropped the acid row and its "Was … → now No figure", and one to a drink without any amount dropped every figure change for the empty line. Now the panel keeps a figure the drink before the change had. Test "a change from a known acid to no acid on any line still shows the acid change (issue 101)" in `app/test/spec-view-model.test.ts`: fails on 8229bca3 (no acid row; with only the acid half of the fix, the empty line instead of the figures), passes after; the other 89 tests of the file pass before and after. `seed-values.mjs` refused nothing when `values.json` named one ingredient's property twice (the last won); now it throws, test "a value given twice for one ingredient is refused, not overwritten" (fails on 8229bca3). In `e2e/browse.mjs` the Adonis block sat between the no-template drink's screenshot and its overflow check, so that check ran on the Adonis.
- **Findings, left**: the empty panel says "Add ingredients and a method" also when a method is set and only the amounts are missing (the wording of the issue, kept); the native drink page says "No figure" without naming the lines (as before).
- **Not verified by anyone**: a real phone, a screen reader, browsers other than Chromium; whether the assumed acid 0 suits sloe gin, flavoured rums, orgeat and honey syrup (they carry a little acid).

## 2026-12-08: review of pull request 176 (Mixtura: template slot notes for people, and the page names its source, issue 158)

- **Written by**: one agent (Claude Code): the slot notes of the six templates and four variants, the template field `ratioSource` (schema, type, data model) shown as "Ratios from", the moved reasons in `apps/mixtura/docs/templates.md`, the engine test, the e2e checks in `template-page.mjs` and `browse.mjs`, the variant vectors, the screenshots and docs.
- **Checked by**: a second agent (Claude Code, Opus 5.5) that wrote none of it: the diff against issue 158 and the rules; every new nominal amount against its slot's band (2 oz of base = 2 parts) and against the nominal specs of the Evidence table; that every removed reason is in `templates.md`; `npm run check:mixtura`; `e2e/template-page.mjs` (30 pages) and `e2e/browse.mjs` at 360 × 720; the screenshots `app-template-detail-*` and `app-template-source-*` looked at.
- **Findings, fixed**: `low-stirred`'s optional modifier slot got a new note without "Band chosen here, not from a source.", although its band 0.5 – 2 is not the Martini's and has no source. New test "the note of an optional slot says that its band is chosen here" fails on a051afa4 and passes after (see the [Mixtura log](../apps/mixtura/docs/log.md)).
- **Findings, left**: a variant suggestion now quotes "2 oz (60 ml)" for the new base even when the drink's own base is another amount (named in the pull request).
- **Not verified by anyone**: a bartender reading the notes, a phone, a screen reader, German (the web app is English only).

## 2026-12-07: review of pull request 154 (Culina: what a frame says, issue 71)

- **Reviewed by**: one agent (Claude Code, Opus 5.5) that wrote none of the pull request: the diff against issue 71 and the rules; main merged in (conflicts only in the two logs); `check:culina`; `npm run e2e -w @culina/app`; the screenshots retaken and looked at (360 px light, dark and German, 1000 px); every frame's taste text, combinations and questions read against the recipe files they speak of (amounts, times, temperatures, the levers).
- **Findings, fixed**: two combinations that name different slots but give the same fillings (one names the shipped filling of a slot, the other leaves it out) passed the build and would both be pressed; test "two combinations that fill every slot the same" fails on ede7118e and passes after, the older "same choice twice" case passes before and after. The format allowed at most four levers, the build and the schema none; test in "a lever ... five". The pizza's levers named sour although its text adds sugar, and the tacos' named fat although its text adds none, which listed lard, oil, chicken and avocado under "Taste and adjust"; test "the levers are the ones the taste text turns" fails on ede7118e.
- **Findings, left**: none in the code; the German title "Getreidesalat" breaks inside the word at 360 px (issue 152, not this pull request).
- **Not verified by anyone**: as in the entry below; the reviewer cooked nothing either.

## 2026-12-07: what a frame says (Culina, issue 71)

- **Written by**: the lead (Claude Code, Opus 5.5) wrote the format, the build's checks (`frame-texts.mjs`), the schema, the views and the screen, the tests and the docs. A second agent (Claude Code, Sonnet 5.5) wrote the texts of the fourteen frames (`why`, `taste`, `combinations`, `questions` in `data/frames/*.json`) from the recipe files, in English and German, given the format and the wording rule.
- **Checked by**: a third agent (Claude Code, Sonnet 5.5) that wrote none of the texts, as their second reader (`decisions/own-recipes.md`): each text against the recipe files it speaks of, each technique against the recipes' steps and the technique's note, amounts and food safety, the combinations' names against what they choose, the German. The lead then read every taste text, combination and answer once more against the recipe files, and checked the build and the screen; nobody checked the code but the lead and the tests.
- **Findings, fixed by the second reader** (46 lines, about 40 edits): techniques that the parts' steps do not use (the chicken of burrito and tacos is simmered, not poached; pan-frying for the rice bowl's and the teishoku's mains, boiling rice for the chapati, knife cuts for the herbs, baking for the mozzarella, all removed); texts that said what the recipes do not (smoke in the barbecue sauce; the cucumber served up to an hour after mixing, where the recipe serves it at once; too few tinned chickpeas for 250 g dry; a grain amount per person that was not the frame's share); levers the text never turns; four combination names that did not fit what they choose; a lunchbox answer that left rice 4 hours at room temperature.
- **Findings, fixed by the lead** (6): the grain salad's answers said "with rice" where the salad offers none, "warm" against its own method (the grain cools first) and "any cooked grain in the amount listed" where the amounts are for the dry grain; the rice bowl offered "chicken for salmon", which it does not have; "scharf" (hot) stood for sharp in two German texts (burger sauce, teishoku), and the burger's salt line said "not more".
- **Findings, left**: köfte and the tomato egg name "sear" and "sauté" although their recipes' steps name no technique (they do brown at high heat); the native Linux app shows none of the texts (issue 153).
- **Counts**: `check:culina` passes (engine 1353 tests, app 1565, native 31); `npm run e2e -w @culina/app` passed with 2915 checks, among them `e2e/frame-texts.mjs` in English and German at 360 px; `npm run smoke -w @culina/linux` passes.
- **Not verified by anyone**: that any of it is good cooking (nobody cooked a frame); every number from general knowledge (core temperatures 71 and 74 °C, freezing times, 550 g drained for 250 g dry chickpeas, salt in a teaspoon of miso or soy sauce, a pinch as 0.5 g); the German by a native reader; a real phone; a screen reader.

## 2026-12-08: review of pull request 173 (Culina: Cook's list on the first screen, "Cook step by step" stays in view, issue 102)

- **Written by**: one agent (Claude Code): Cook's title row, the one-line staples offer, the search and Filter row with the sheet (`src/screens/filter-sheet.ts`) and the chips (`src/screens/filter-chips.ts`), the dish page's sticky "Cook step by step" bar with the cooked section after the method, `keepFocus` finding a button by its words, the e2e changes (`openSheet`, `closeSheet`, `inSheet`), the screenshots and the docs.
- **Checked by**: a second agent (Claude Code, Opus 5.5) that wrote none of it: the diff against issue 102 and the rules; a code review (one forked reviewer, each finding checked in the code); `check:culina`, `boundaries`; the whole Culina e2e with `TZ=UTC` (issue 147), 2885 ok, 0 failed after the fixes; the screenshots at 360 × 720 light, dark and German, and at 1000 × 700.
- **Findings, fixed**: (1) the cooked section was moved on every redraw of the dish page, so the focus on "Cooked today" or the verdict fell to the page when the catalogue arrived; it now has a place of its own. (2) With portions the engine cannot use, the "Cook step by step" bar stayed and the cooked section went; the bar now hides and the section stays. (3) `keepFocus` matched any icon button without words with any other; it now compares the aria-label too and does not look for a button with neither. (4) The sheet's "Show all" kept the search, so it could still say "Show 0 dishes"; it now clears the search like the list's "Show all". (5) With "Only with what I have" on and nothing ticked, the sheet said "Show 0 dishes" without a reason (the reason was behind the sheet); a quiet line says it now. (6) The first-screen check of `e2e/dish-browse.mjs` again also asks that the first dish ends above the navigation. (7) "Alle zeigen" wrapped to two lines in the German sheet; the button is now as wide as its words. Checks (1), (4) and (5) fail on 8fd612ef and pass after; (2), (3) and (7) have no check (2 needs an engine error the stepper does not let through).
- **Not verified by anyone**: a real phone, a screen reader on the sheet and the chips, touch on the backdrop, the system back gesture while the sheet is open.

## 2026-12-08: review of pull request 179 (Culina: measured tastes from the Wageningen taste database, issue 112)

- **Written by**: one agent (Claude Code): `tools/wageningen/` (matches and build), `data/taste-measured.json` with its schema and examples, the engine's `withMeasured` with its vector, the measured line in "What it may still need" (English and German), the tests, the e2e check, the screenshots and the docs.
- **Checked by**: a second agent (Claude Code, Opus 5.5) that wrote none of it: the diff against issue 112 and the rules; the dataset's table fetched again from `lifesciences.datastations.nl` (datafile 14137) and the build rerun (the committed file came out byte for byte); each of the 43 matched rows read in the table (description, brand, preparation, serving, means) against the catalogue's food and the matching rule, and the other rows of the same foods (a second raw tomato row: umami 14); what each matched group passes on to the children without an entry of their own; the hints before and after for the owner's pan and three other pans (tomatoes, onions and pasta now get a savoury hint; yogurt leaves the owner's sour hint for buttermilk, oranges and apples); `check:culina`; `npm run e2e -w culina`; the screenshots of the pull request.
- **Findings, fixed**: one. The shrimp row (food code 348, Dutch brown shrimp sold boiled in brine, salty 33) was matched to the catalogue's raw shrimp against the pull request's own rule "cooked with nothing added"; it is left out, so 42 foods are measured. The shrimp may not be offered and bring salty and savoury either way, so no hint changes; a pan with shrimp no longer names them as measured. Tests in `apps/culina/packages/app/test/taste-measured.test.ts`, which fail on f2f1f020 and pass after ([log](../apps/culina/docs/log.md)).
- **Findings, left for the owner**: the bound 13 removes umami from raw tomatoes (12; the other raw tomato row of the dataset is 14), a change a cook will notice; the attribution in the app names the dataset and licence but has no link, as the FlavorDB line.
- **Not verified by anyone**: a second reader of every match's food, that Dutch products of 2014 to 2015 taste as a German kitchen's, a phone, browsers other than Chromium; the licence reading is not legal advice.

## 2026-12-08: review of pull request 177 (Culina: Save no longer breaks inside the word at 360 px in German, issue 105)

- **Written by**: one agent (Claude Code): `overflow-wrap: break-word` on `.btn`, the check "the save bar's buttons show whole words" in `e2e/editor-pairing.mjs` (`brokenWords` in `e2e/editor-helpers.mjs`), the German "Goes with" screenshots and the docs.
- **Checked by**: a second agent (Claude Code, Opus 5.5) that wrote none of it: the diff against issue 105 and the rules; `check:culina`; `editorPairing` alone passes on the branch and, with `main`'s `editor.css`, fails only with "(de): the save bar's buttons show whole words (Speichern: Speichern)"; `dishSwap` alone passes; the German screenshots looked at in light and dark; the three-button bar (Delete) wraps by its own rule.
- **Findings**: one, fixed. `.btn` is `inline-flex`, so its label is an anonymous flex item whose least width became its longest word: a word wider than the button overflowed it and the page instead of breaking, against the pull request's own claim (a one-word name of 44 letters as a Swap `.slot-choice` at 360 px: page 396 px wide; it also silently overrode `.slot-choice`'s own `anywhere`, which loads earlier). The rule now applies to `.editor-bar .btn` only, whose labels are fixed words; the same probe gives 360 px again and the bar check still passes.
- **Not verified by anyone**: a phone, a browser other than Chromium, a larger text size (the bar's row does not wrap, so at a large enough text size its two whole words would overflow rather than break). The probe for long names is a script of the review, not an e2e check.

## 2026-12-08: review of pull request 175 (design polish in Mixtura, Emptio, Household and the native apps, issue 103)

- **Written by**: one agent (Claude Code): Mixtura's muted row status, Emptio's Categories (row tap renames, a switch, focus kept), sentence-case headings, the shorter "already on the list" toast, `list/day.ts` ("today", "1 Dec 2026"), one Household link in Settings, Household's card gap and empty-address sentence, the clamped native bottom bars, Culina's dish header and one amount column, the empty Cook page without its second button; the checks, screenshots and docs.
- **Checked by**: a second agent (Claude Code, Opus 5.5) that wrote none of it: the diff against issue 103 and the rules; `npm run check` (all parts); `npm run e2e` for `emptio` and `mixtura`; `npm run smoke` for the three native apps; `npm run interact -w @emptio/linux` (45 ok) and `-w @culina/linux` (the three FAILs of issue 130, as on `main`); every screenshot of the pull request looked at, and own ones of Emptio's Categories with an own category at 360 light and 1200 dark.
- **Findings, fixed**: (1) Emptio Categories: an own category's **Remove** (a word, about 100 px) pushed its pencil out of the column the switches make, so the rows were ragged again with an own category; one grid for all rows plus a bin as narrow as a switch (as the native page). (2) Mixtura: with **With a substitute** on, every row still repeated "With substitute". Each has a new check that fails on c660dc29 and passes after (see the [Emptio](../apps/emptio/docs/log.md) and [Mixtura](../apps/mixtura/docs/log.md) logs).
- **Findings, left**: the native dish header is checked by screenshots only (the interaction run cannot open a dish, issue 130); the docs screenshot `app-drinks-stock-*` shows the search field's focus ring, a style older than this pull request.
- **Not verified by anyone**: a phone, a screen reader, browsers other than Chromium, the ICU data of the GNOME runtime for "1. Dez. 2026".

## 2026-12-07: review of pull request 170 (native apps: a touch that stops a moving list no longer focuses a field, issue 164)

- **Written by**: one agent (Claude Code): `editOnTap` in `packages/gjs/src/rows.ts` (scroll steps watched per adjustment, a touch within 150 ms of one focuses nothing, the row's `focus-on-click` off for a touch), the check `npm run interact -w @nexumia-de/gjs` (`tooling/interact-rows.mjs`, `src/rows-check.ts`), `Session.touch`'s `restMs`, the tries on headless mutter, the docs and the changelog fragments.
- **Checked by**: a second agent (Claude Code, Opus 5.5) that wrote none of it: the diff against issue 164 and the rules; `check:gjs`; `npm run smoke` for Emptio, Mixtura and Culina; `npm run interact -w @emptio/linux` (45 ok); `npm run interact -w @nexumia-de/gjs` 9/9 on 081b64e1, and with main's `rows.ts` the step "a tap that stops a moving list focuses nothing" fails (field 21 focused) while the other 8 pass; with either half of the fix removed (the 150 ms rule, or the row's `focus-on-click` for a touch) that step fails too, so the check proves both; the call sites (every `editOnTap` row is made fresh, so `map` comes after the call).
- **Findings**: none blocking, no code changed. Not treated and now written in [platform.md](../packages/gjs/docs/platform.md#text-fields-in-a-scrolling-list): a tap right after a flick on a list already at its end still focuses the field (the value does not change; `edge-overshot` fires only once, tried and dropped).
- **Not verified by anyone**: a phone, Phosh and squeekboard, a real finger; that 150 ms is enough on a slow phone whose frames come late.

## 2026-12-07: review of pull request 165 (Shopping List native: a pencil edits a category, so the categories scroll, issue 162)

- **Written by**: one agent (Claude Code): `src/ui/edit-in-place.ts` (`editInPlace`, `keepScroll`), the categories page with a pencil per row and **Add Category**, the native texts, steps 13 and 13b of Emptio's interaction check, the screenshots and the docs.
- **Checked by**: a second agent (Claude Code, Opus 5.5) that wrote none of it: the diff against issue 162 and the rules; `check:emptio`, `check:gjs`, `boundaries`, `npm run smoke -w @emptio/linux`; `npm run interact -w @emptio/linux` (41 ok on aeb57cd4, 45 ok after the fixes); the screenshots at 360 × 720 and 1000 × 700; in GJS under Xvfb, that a window losing the active state emits `leave` on an `EventControllerFocus` while the window keeps its focus widget.
- **Findings, fixed**: (1) after **Add Category**, and after a remove button, the focus was lost with the removed row and the list jumped (274 px after an add); the focus now goes to **Add Category** or to the row that takes the removed one's place. (2) Another window in front closed an open field and dropped what was typed; such a leave now keeps it open. Four new checks in step 13b fail on aeb57cd4 and pass after.
- **Not verified by anyone**: a phone, Phosh and its on-screen keyboard (that the list now scrolls there), a real compositor's window switch, a screen reader; a sync that redraws the categories while a field is open still drops the field (as the text fields did before).

## 2026-12-07: review of pull request 161 (Household on the shared frame, issue 99)

- **Written by**: one agent (Claude Code): the frame's header, back and gear in `src/main.ts`, `ctx.head` in the screens, the Settings page `src/screens/settings.ts`, the Back buttons and the footer removed, the `framed` check and the 320 px Settings walk in `e2e/scenario.mjs`, the screenshots and the docs.
- **Checked by**: a second agent (Claude Code, Opus 5.5) that wrote none of it: the diff against issue 99, the shared-shell decision and the rules; that the header is used as in Emptio and Culina (gear with `aria-current` on Settings, the title focused after a route change); a header call from a page already left being ignored; the wizards' back (`goBack`, `leave` from the first step) and Connect's switch from the space's address to the step before; `check:domus` (75 tests), `boundaries`, format; the full `npm run e2e -w @domus/app` (1068, then 1072 checks "ok"). In Chromium, own screenshots looked at: Home at 360 light and scrolled (header kept on top), Settings at 360 German dark and 1200, Connect a storage and a bad invite at 320 German (two-line titles, no word broken), a space at 1200 German, Create a space at 1200 dark.
- **Findings, fixed**: the sticky header covered what the keyboard moved to: an element still in the window but under the header (Shift+Tab up a page) was not scrolled, so the focus was hidden. Now `scroll-padding-top` on `html`. Test: "space at 320: Shift+Tab up is not hidden under the header" in `apps/domus/e2e/scenario.mjs`, which fails on the head 2d13c61a (in all four browser runs, "top 20 under the header's 56") and passes after. The check "back on the first step of Create a space goes home" was `check(true, …)`; it now compares the address.
- **Findings, left**: a header redrawn while the keyboard is on its back arrow or gear (a space's name read within milliseconds of opening the page) drops the focus to the page; not reached by hand, no test.
- **Not verified by anyone**: a real phone, touch, a screen reader, browsers other than Chromium.

## 2026-12-07: review of pull request 160 (native apps: Emptio's green, no keyboard on pushed pages, Mixtura's bar in words, issue 98)

- **Written by**: one agent (Claude Code): `accentCss` and `keepFocusOff` in `packages/gjs` with `test/accent.test.ts`, their use in the three native apps, Emptio's Green, Mixtura's **Can make** and **Bottles**, `isNear` in the interaction tooling and Emptio's check "a key on the opened entry page goes into no field", the screenshots and the docs.
- **Checked by**: a second agent (Claude Code, Opus 5.5) that wrote none of it: the diff against issue 98 and the rules; that no app grabs the focus on a push (Culina's `grab_focus` calls follow a tap), so `keepFocusOff` undoes nothing wanted; `check:gjs`, `check:emptio`, `check:mixtura`, `check:culina`; the three smoke checks; `npm run interact -w @emptio/linux` (35 ok) and, with the `pushed` handler commented out, the new check fails (the name became "x"); `npm run interact -w @mixtura/linux` (30 ok); Mixtura's bar at 360 × 720 light, dark and German and at 1000 × 700, off and on.
- **Findings, fixed**: Mixtura's **Can make** toggle was drawn flat with its tick also while off (libadwaita's toolbar flattens icon and icon-with-label buttons but not text buttons), so off it read as on and on it looked like the resting **Bottles** button; now both are raised and the tick shows only while it is on. Screenshots only, no automated check.
- **Not verified by anyone**: a phone, the on-screen keyboard, Phosh, libadwaita 1.9, a screen reader (no widget has the focus after a push, so a screen reader may not announce the new page), Culina's `interact` (issue 130).

## 2026-12-07: review of pull request 159 (set up sync from Household's Home and every app's sync icon, issue 97)

- **Written by**: one agent (Claude Code): `householdHref` in the host package's main entry (replacing Emptio's, Mixtura's and Culina's copies), `setUp`/`syncNow`/`go` of `createSyncIndicator` with the pure `detailsAction`, `syncEn`/`syncDe`; Household's Home with `spaceToConnect`, the card's action and chevron, Connect “Home” first and Create a space outlined with a hint; the browser checks in all four web apps.
- **Checked by**: a second agent (Claude Code, Opus 5.5) that wrote none of it: the diff against issue 97 and the rules; `npm run check` (green); Household's Home at 360 px in English and German with a 60-character space name (the filled button and the hint wrap, no horizontal scroll) and with Join with a link open; Emptio's `syncStage` with the check below (360 px English and German, 1200 px English).
- **Findings, fixed**: no browser check pinned that a space with a storage keeps Sync now as the toast's one action (only the unit test of `detailsAction`); now `apps/emptio/packages/app/e2e/sync-scenario.mjs`, which fails when the frame passes no action (run with that line broken: all three runs failed). `packages/host/docs/frame.md` put the sentence on `worstStatus` under `householdHref`; Household's `screens.md` said the offered space is the first by name, it is the first in the stored list.
- **Not verified by anyone**: a real phone, a screen reader, browsers other than Chromium; which space is offered when two spaces on this device only exist (an app's `ensureSpace` makes only one).

## 2026-12-07: review of pull request 157 (Mixtura: template page slots readable at 360 px, issue 96)

- **Written by**: one agent (Claude Code): the slots as rows with a subgrid from a 480 px card, parts with an en dash and a digit kept below 0.01, the basis as one sentence from `slotEvidence` and `usual.evidence` without `source.note`, the four variant `notes` rewritten, `e2e/template-page.mjs`, the screenshots and the docs.
- **Checked by**: a second agent (Claude Code, Opus 5.5) that wrote none of it: the diff against issue 96 and the rules; that `strings.balance.evidence` and `unverified` are still used on the drink page, so no string was left dead; that the selectors of `template-page.mjs` reach the slots, ranges and notes cards (so the code check cannot pass empty); `check:mixtura` (1677 + 521 + 13 tests); `template-page.mjs` and `reflow.mjs` alone; CI's three `mixtura-e2e` and `mixtura-e2e-slow` jobs green on the head 85d0ddb5; the committed screenshots and own ones of Daiquiri at 320 px, at 620 px (the column layout), Non-alcoholic highball in dark at 360 px and Flip with the root font at 200 %, all looked at.
- **Findings, not fixed here**: slot notes still written for maintainers ("role texture … (ingredient tree)", "a counted line … adds no ratio", 15 times "; Band chosen here" with a capital), and the template page names no source for its ratios, which the removed research note half did. Data and design work, so issue 158.
- **Not verified by anyone**: a real phone, a screen reader; the full `npm run e2e -w mixtura` ran in CI only.

## 2026-12-07: review of pull request 156 (Culina: a prefill offers an unfinished new dish back with Undo, issue 139)

- **Written by**: one agent (Claude Code): `unfinishedDraft` in `src/editor/prefill.ts`, the toast with Undo in `src/screens/editor/replaced-draft.ts`, its use in the dish and component editors, the strings, `test/prefill-draft.test.ts`, the checks in `e2e/dish-swap.mjs` and `e2e/editor-more.mjs`, the docs.
- **Checked by**: a second agent (Claude Code, Opus 5.5) that wrote none of it: the diff against issue 139 and the rules; the draft session (`close` clears the pending autosave before the draft is put back) and the toast's lifetime; `check:culina` (1353 / 1552 / 31 passed); `editor-more.mjs` and `dish-swap.mjs` alone (0 failing). In a browser at 360 × 720, with a script outside the repository: the component editor's Undo after "Make a recipe from this ratio" (form and draft back, also after a reload); "Save as dish" of Cooking now over an unfinished new dish (toast, one prefilled slot), a name typed into the prefilled form and Undo at once (the draft stays the old dish 0.8 s later and after a reload); no toast when the kept draft is the empty form; no console errors. The toast looked at in English light (component) and German dark (dish): two lines above the navigation.
- **Findings**: none.
- **Not pinned by a test**: the component editor's Undo and "Save as dish" (checked by hand above). **Not verified by anyone**: a real phone, two tabs with the new dish editor open, Undo pressed after leaving the editor within 0.5 s of the toast (by reading `shell/toast.ts`, the toast then stays on the next screen).

## 2026-12-07: review of pull request 155 (Mixtura e2e: import through Import File, issue 85)

- **Written by**: one agent (Claude Code): `e2e/import-file.mjs` (`importFile`: Import File, then the file chooser), its use in `e2e/versions.mjs` and `e2e/editor.mjs` instead of the hidden input, and the docs.
- **Checked by**: a second agent (Claude Code, Opus 5.5) that wrote none of it: the diff against issue 85 and the rules; in the app that Import File is enabled only after `local` is set (`data.ts` sets the store before `storage: ready`), so the button path cannot hit the early return of `chooseFile`; the other uses of the hidden input (`exchange.mjs`, all after `openData`); `check:mixtura`; with `seed/seed.json` delayed 3 s in the fresh profile, `versions.mjs 360 720` and `editor.mjs 1200 800` time out waiting for `import-preview` on `main` (`66c8fbb5`) and pass on the head 9d59b455 (59 and 80 checks "ok"); the full `npm run e2e -w mixtura` run alone (2084 checks "ok", none failing).
- **Findings, fixed**: a capital letter after a semicolon in `apps/mixtura/docs/development.md`.
- **Not verified by anyone**: the CI runners under their own load; the delay is a stand-in for a busy machine.

## 2026-12-07: review of pull request 151 (shared navigation and settings pieces, issue 50)

- **Reviewed by**: one agent (Claude Code, Opus 5.5) that wrote none of the pull request: the diff against issue 50, the owner's answer (D2, D3) and the rules; `npm run check`; the full browser checks of Household, Culina, Emptio and Mixtura, one after another; the changed screens run and looked at: Culina at 320 and 720 px (German, bar and rail, the rail 101 px wide for "Verhältnisse"), Settings at 360 and 1000 px dark (the gear marked, no entry of the rail), Mixtura at 719, 720, 839 and 840 px dark (`e2e/breakpoint.mjs` shots: rail with one pane from 720 px), Emptio Settings at 320 px German and 360 px dark, Household's footer at 320 px German and 1000 px dark; the chosen theme kept after a reload in all four. The pressed button's accent on `--accent-soft` measured 5.2 to 7.6 : 1 in the four apps, light and dark.
- **Findings, fixed**: a tap on the pressed button of `segmented` called `pick` again, so a tap on the language already chosen reloaded the page (a select or radio fired no change there) and lost what was typed above it, such as Emptio's KitchenOwl token; it now does nothing. Test: "a tap on the chosen language does not reload the page" in `apps/domus/e2e/scenario.mjs`, which fails on ec7a51d0 (4 runs) and passes after. The docs called the rail 88 px; it is at least 88 px and wider where a word needs it. Emptio still set `--rail-w` (13rem, unused) and `--nav-h`, against "the frame sets `--rail-w`"; removed.
- **Findings, left**: Emptio's header title breaks inside a word at 320 px in German ("Einstellunge / n") from the frame's `overflow-wrap: anywhere`, which this pull request does not change (issue 152).
- **Not verified by anyone**: a real phone, touch, a screen reader, browsers other than Chromium.

## 2026-12-06: review of pull request 141 (Culina: frameworks, issue 68)

- **Reviewed by**: one agent (Claude Code, Opus 5.5) that wrote none of the pull request: the diff against issue 68 and the rules, `check:culina`, `boundaries`, format, the full `npm run e2e -w culina` (passed), `npm run smoke -w @culina/linux` (passed), `npm run interact -w @culina/linux` (the 4 failures of issue 130, as on `main`), the grain salad page on the web (360 px, English and German) and in the native app under Broadway (lines without a heading, "Choose what goes in", the source section).
- **Findings, fixed**: the required check "culina / Changelog" was red, no fragment; a slot with `options` and a plain `ingredient` or `amount` built without a word and dropped them (now refused, test in `test/frame-options.test.ts`, fails without the fix); the note said "pearled barley", the line "Pearl barley".
- **Findings, left**: "For the dish" repeats the parts' names on every frame (also the burrito on `main`), so on the grain salad four of its five lines repeat the plain lines above (issue 142).
- **Not verified by anyone**: the taste, a real phone, a screen reader.

## 2026-12-06: frameworks, a frame slot of ingredients with a share (Culina, issue 68)

- **Written by**: two sessions of one model (Claude Code, Opus 5.5). A first session (2026-12-04, stopped unfinished, its work left in a stash) wrote the format and build (`options`, `parts` as a share, `perPerson`, `gramsPerPerson`, `slotGrams`, the refusals), `meatFreeWithOptions`, the first grain salad and `test/frame-options.test.ts`. The lead (2026-12-06) took that over onto `main`, fixed two wrong expectations in that test, and wrote the rest: the framework's source text and `check.note`, the ingredient parts as lines without a heading (web and Linux), the 44 px select of "Choose what goes in", four kitchen names, the guard test of the frame's flag, `e2e/grain-salad.mjs`, the counts, the screenshots and the docs.
- **Checked by**: a third agent (Claude Code, Sonnet 5.5) that wrote none of it, as the second reader of the grain salad (`decisions/own-recipes.md`, point 4): proportions for every option, times, order, the catalogue ids, the English and German wording, nothing of Cook Well.
- **Findings, fixed by the lead**: 80 g of one herb and 800 g of one vegetable for 4 were too much for dill, chives, radishes or pepper (now 3 : 7 : 0.5 of 210 g per person: 40 g and 560 g); the salt read as the cooking water's (now the salad's; the water is salted by the step); the grain step did not drain, rinse or cool, gave no water for bulgur and couscous, and 10 minutes was short for coarse bulgur (now 10 to 15); "pick the leaves" did not fit chives or dill; fold once the grain is cool and pour off the water of cucumber or tomatoes. Found by the lead's checks: five options without a kitchen name, and a group (tomatoes) where the single food has the kitchen name; the old frame source text ("nobody read the combination") would have been wrong for a framework; the 19 px select.
- **Findings, left**: the vinaigrette's last step says to serve it over a green salad (its own recipe's text; a frame cannot hide a part's step); its mustard is "Yellow mustard" with the note that Dijon is usual; the folding step belongs to the salt slot until a frame has steps of its own (issue 71). The frame's flag "without meat and fish" follows its recipe parts only; a test pins that it agrees with the filter for every shipped frame and filling.
- **Counts**: `check:culina` passes (engine 1344 tests, app 1516, native 27); `npm run e2e -w @culina/app` passed with 2727 checks except four counts in `e2e/cook-groups.mjs`, which were then updated and that file run again alone (passes); `e2e/grain-salad.mjs` passes in English and German at 360 px.
- **Not verified by anyone**: the taste of the salad (nobody cooked it), a real phone, the native Linux dish page of the grain salad (its code was changed and typechecked, not run), a screen reader.

## 2026-12-06: review of pull request 138 (Culina: "Cooking now", issue 19)

- **Written by**: two agents (Claude Code). The first built the screen `#/cook/now` (the pan as a draft, `src/cooking/`, `src/screens/cook/cooking-*.ts`, the strings, `test/cooking-now.test.ts`, `e2e/cooking-now.mjs`, the docs); the second rebased it onto `main`, added the entry on Cook (owner's answer A), the stage order (issue 20) and "What it may still need" (issue 21), changed `e2e/dish-browse.mjs` to measure Cook with the staples offer answered, and took the screenshots.
- **Checked by**: a third agent (Claude Code, Opus 5.5) that wrote none of it. It read the diff against issue 19 and the owner's answers (6 of 2026-11-28, A of 2026-12-04), the rules and the merge rule for new screens, ran a code review (one forked reviewer) and checked each finding in the code, ran `check:culina`, `e2e/cooking-now.mjs` alone and the whole Culina e2e, and looked at the five `cooking-now-*` screenshots and `cook-ideas-360x720-light.png`.
- **Findings, fixed by the reviewer**: after "Start over" the list by name was folded to one row per flavour entity, without the line that says so, since the pairing data stays loaded; only a ranked list is folded now (the new check "after Start over the list holds every ingredient by name" of `e2e/cooking-now.mjs` fails on the head 05f40bce in English and German and passes now; the other 82 checks of the file pass on both). While the data loads or did not load, the members of a group in the pan (every kind of mushroom for "Mushrooms") were still offered; the exclusion of `fitView` is `outsidePan` now and used by both (the test "data that did not load leaves out what the pan holds as the ranking does" fails on 05f40bce). Undo of "Start over" put back the old pan and dropped what was ticked since (`withUndone`; its test fails on 05f40bce; the 23 other tests of `test/cooking-now.test.ts` pass on both). A second tap on "Save as dish" while the first still copied ran it again; it does nothing now (not pinned by a test: the timing of a double tap).
- **Findings, left**: a search for what is in the pan, or for what the filter leaves out, says "No ingredient has that name."; a new dish prefilled by "Save as dish" replaces an unfinished new dish, as the random pick's "Make it a dish" did before (issue 139); at 360 x 720 with the owner's pan "What it may still need" stands between the buttons and the search field, so after the first tick the search field and the list move about two screens down (asked of the owner on the pull request).
- **Counts**: `check:culina` passes (engine 1344 tests, app 1508, native 27); `e2e/cooking-now.mjs` alone 84 checks "ok"; `npm run e2e -w culina` passes (2789 checks "ok", none failing).
- **Second pass, the owner's answer b**: the same reviewer merged `main` (a conflict in `apps/culina/docs/log.md` only) and folded "What it may still need" behind one line that names what nothing brings yet (`tasteNeeds({ folded: true })` with `screens/fold.ts`; the dish editor keeps its open section). `e2e/cooking-now.mjs` now checks the closed line, its words, the search field on the first screen at 360 x 720 and a tap that opens it; with the fold switched off that check fails (timeout), with it the file and `e2e/editor-taste.mjs` pass, and `npm run e2e -w culina` passes again (2791 checks "ok", none failing). The `cooking-now-*` screenshots were taken again and one with the fold open was added; they were looked at, English and German, light and dark, 360 and 1000 px.
- **Not verified by anyone**: a real phone and its keyboard, a screen reader, that a pairing tastes right, the German wording read by a native speaker.

## 2026-12-06: review of pull request 121 (Culina: variety this year, issue 73)

- **Written by**: one agent (Claude Code): `varietyOf` and `monthsBefore` in Culina's engine (`src/variety/variety.ts`, nine vectors in `vectors/variety`), `varietyDishes` (`src/variety/dishes.ts`), the screen `#/variety` with its strings in English and German, `notebookTabs` and the wider-word tab row, `test/variety.test.ts`, `e2e/variety.mjs`, the screenshots and the docs.
- **Checked by**: a second agent (Claude Code, Opus 5.5) that wrote none of it. It read the diff against issue 73, the owner's answer (a) and the rules, merged `main` (the technique pages of pull request 120 were squash-merged under this branch; only `docs/log.md` conflicted), read the window and edge rules of the engine, the frame and filter path of `varietyDishes` and the screen, had a code review run on the diff, ran `check:culina`, `e2e/variety.mjs` with `e2e/navigation.mjs` and the whole Culina e2e, and looked at the screenshots taken again (360 x 720 English light, German, dark, empty; 1000 x 700; the Notebook lists).
- **Findings, fixed by the reviewer**: after the merge the page drew its own `h1` instead of saying its title through `pageHead` (the shared frame, pull request 136): the frame's header stayed empty and the page had two `h1`, and `e2e/variety.mjs` aborted. The screenshots showed the header from before the frame. The screens table did not name `#/variety` as a route; the log entry still said pull request 120 was not merged.
- **Findings, left**: a cuisine of "Not for a long time" sets the one filter on a click, so a middle click opens Cook in a new tab without it and a Ctrl click changes the filter of the tab left behind; the rows of "In the last 12 months" use the row style of the links but are no links (the issue asks for links only on "Not for a long time"); `#/variety/<anything>` shows the page; a cuisine code without a name shows as the code, as in Cook's filter.
- **Counts**: `check:culina` passes (engine 1353 tests, app 1488, native 31); `e2e/variety.mjs` and `e2e/navigation.mjs` pass (396 checks) and the first aborts on `2870ee6b`, the merge without the fix; `E2E_WIDE_FONT=1 npm run e2e -w @culina/app` passes (2761 checks "ok", none failing).
- **Not verified by anyone**: a real phone, a screen reader, an own dish on the page (the derivation is tested), a year of real use.

## 2026-12-07: review of pull request 145 (faster CI: Mixtura's browser scripts in three jobs, e2e with the checks)

- **Written by**: one agent (Claude Code, Fable 5.2): `apps/mixtura/packages/app/e2e/run.mjs` with `--shard=I/N`, the six matrix jobs `mixtura-e2e (1/3)` to `mixtura-e2e-slow (3/3)`, `culina-e2e`, `emptio-e2e` and `domus-e2e` on `needs: changes`, the workflow's `concurrency` and `timeout-minutes: 30` on every job without a limit, the docs.
- **Checked by**: a second agent (Claude Code, Opus 5.5) that wrote none of it. It read the diff and the rules, merged `main` (conflict in `docs/log.md`, both entries kept), compared the runner's commands with recorded `spawnSync` against the old `package.json` scripts of `main`, read the CI log of each shard of run 47705693522, ran one shard of the real runner through npm (`--shard=43/47`, `index-redirect`), and checked that the ruleset (`CI OK` and the three Changelogs) and `CI OK`'s `needs` keep the job ids.
- **Findings, fixed by the reviewer**: `--shard=1/3/9` ran shard 1 of 3 instead of refusing; the root [development](development.md#ci-run-time) did not describe the cancelling, the time limits or the split.
- **Findings, left**: the shards are uneven (`a11y.mjs` takes about 1.7 minutes per size and falls into shards 1 and 2: 4.1, 4.5 and 2.2 minutes); a browser job now runs while its app's check fails, which costs runner minutes; a skipped matrix job shows its name unexpanded (`mixtura-e2e (${{ matrix.shard }}/3)`), as the native Flatpak jobs already do; Culina's own `docs/development.md` still describes the CI of its former repository (an open point of the root development document).
- **Counts**: shards 1 to 3 together give the old 47 commands of `e2e` and the old 38 of `e2e:slow`, and without `--shard` the order is the old one; `check:mixtura`, `format:check` and `boundaries` pass; CI of the pull request's head `99e3ce34` passed, all six shards included.
- **Second pass (2026-12-07)**: the owner's merge of `main` (`e26b33ab`) dropped the blank line after Mixtura's faster-CI log entry and left it above the two 2026-12-07 entries, so `mixtura-check` failed at `prettier --check` (run 47745706872); the reviewer moved the entry below them, in date order. The runner's two lists still match `main`'s old scripts (`breakpoint.mjs` changed, not its place), the workflow and the runner are unchanged since the first pass, and all six shards passed on `e26b33ab`.
- **Not verified by anyone**: the shards' run time on `main` (only pull request runs were seen).

## 2026-12-06: review of pull request 137 (Culina: dish page - piece nouns, two keep actions, one column, issue 55)

- **Written by**: one agent (Claude Code, Sonnet 5.5): `roundPieces` in quarters below one piece and "a little" below an eighth (six vectors), `piecesFigure`/`piecesMany`/`countedLine`, the piece nouns `x-kitchen.piece` (30 entries, written by an AI model) with `merge-kitchen-names.mjs`, the star's hint and "Copy to my notebook to change it", the dish page at most `--content-w` beside Cook's list, `test/piece-names.test.ts`, `e2e/dish-page.mjs`, the docs.
- **Checked by**: a second agent (Claude Code, Opus 5.5) that wrote none of it. It read the diff against issue 55 and the owner's answers (1a, 2a, 3), the rules and the decision on model-written tables, merged `main` (the shared frame, pull request 136, which conflicted), read the rounding and the noun path in the code, read the 30 nouns in English and German, ran `check:culina` and the whole Culina e2e twice, and looked at the dish page at 360 x 720 and 1280 x 800 (English light, German dark) and at the refreshed screenshots.
- **Findings, fixed by the reviewer**: after the merge `e2e/dish-page.mjs` read the name and the way back where the frame no longer draws them (`.dish-title-row h1`, `.back-to-list`); it now reads the header, with the German label too (the German run failed on the English label). Cook's pane beside a dish showed a heading "Cook" under the header's dish name, where the Notebook's pane beside a dish has a name for assistive technology only; it has the same now. The docs said the star stands beside the name in the card and the hint under the name; both say header and quiet line now. A stale comment of `scaledWritten` ("pieces to the half").
- **Findings, left**: at 360 x 720 the first ingredient line of "Milanese saffron risotto" starts behind the bottom bar (the frame's header takes three lines for the long name); the browser check measures against the window, not the bar, so it passes; a range whose lower end is below an eighth reads "a little to ¼ Onion" (no shipped recipe has one); a shipped dish opened from the Notebook's Dishes stands beside Cook's list from 720 px, as an own dish opened from Cook stands beside the Notebook's.
- **Counts**: `check:culina` passes (engine 1344 tests, app 1482, native 27); `npm run e2e -w @culina/app` passes; `e2e/dish-page.mjs` alone passes in English and German at 360 and 1280 px.
- **Not verified by anyone**: that a cook reads each noun as meant (the owner's review of the table), the rounding steps (no source), a real phone or desktop window, a screen reader.

## 2026-12-04: review of pull request 127 (browser check waits, issue 89)

- **Written by**: one agent (Claude Code): `waitStock` in Culina's `e2e/stock-helpers.mjs` and its use in `stock.mjs`, `everyday-stock.mjs` and `staples.mjs`; `draftCount`/`waitNoDrafts` in Mixtura's `e2e/save-interrupt.mjs` and `storedSetting`/`settingStored` in `e2e/stock.mjs`; the log entries of both apps.
- **Checked by**: a second agent (Claude Code, Opus 5.5) that wrote none of it. It read the diff against issue 89 and the rules, checked again that the pinned Playwright returns from `waitForFunction(() => new Promise((d) => setTimeout(() => d(false), 50)))` after one try (76 ms, value `false`), and searched every `waitForFunction` of the repository with a parser for a predicate that is async or uses `then`, `new Promise`, IndexedDB or the caches.
- **Findings, fixed by the reviewer**: four more waits of the same kind that the issue did not name: Culina `e2e/store.mjs` (the moved stock record after a reload; the new cache after a service worker update, followed by `check(true, …)`), Mixtura `e2e/update.mjs` (the one cache after an update) and `scripts/site-e2e.mjs` (each app's cache in a fresh profile). On the pull request's head `916eda0b` the old cache wait in Culina's `store.mjs`, given a state that never comes, let "store: the service worker updated" pass. The pull request added a fifth and a sixth copy of the same loop; Culina now has one loop (`until` in `e2e/harness.mjs`, used by `waitStock`, `editor.mjs` and `staples-gone.mjs`) and Mixtura one (`e2e/until.mjs`, used by `save-interrupt.mjs`, `stock.mjs`, `store.mjs`, `update.mjs`).
- **Findings, left**: none.
- **Counts**: `npm run check` passes; `npm run e2e -w culina` passes alone with `TZ=UTC` (2609 checks "ok", none failing; a first run beside the Mixtura runs timed out in `exportImport`, which this change does not touch); Mixtura `store`, `stock` and `save-interrupt` pass at 360 x 720 and 1200 x 800 and at 360 x 720 with `--throttle=4`, `update.mjs` passes; `npm run e2e:site` passes (47 checks "ok"). The waits in Culina's `store.mjs` (both) and `stock.mjs`, in Mixtura's `update.mjs`, `stock.mjs` and `save-interrupt.mjs` and in the site check were made to wait for a state that never comes; each stopped its run with its sentence (the two in `everyday-stock.mjs` go through the same `waitStock` and were not).
- **Not verified by anyone**: that an old wait ever let a check fail on `main`; a real device (headless Chromium of the pinned Playwright); the whole Mixtura e2e and the Emptio and Household e2e (not changed).

## 2026-12-04: review of pull request 129 (Culina native: "In season now" on the dish page, issue 92)

- **Written by**: one agent (Claude Code): `monthOf`, `seasonNames` and `SEASONS` exported from `@culina/app/core`, `session.inSeason`, the two labels in `src/ui/dish-page.ts`, `CULINA_TODAY`, the session test, the section of `scripts/interact.mjs` and the docs.
- **Checked by**: a second agent (Claude Code, Opus 5.5) that wrote none of it. It read the diff against issue 92 and the rules, compared the native call with the web dish page (same lines, same `parentOf` and names for shipped dishes, the line follows a chosen filling), ran a code review (one forked reviewer) and checked each finding in the code, ran `check:culina`, the native tests, `smoke` and `interact`, and looked at the dish page at 360 x 720 (English and German, August and January) and at 1000 x 700 (August).
- **Findings, fixed**: `CULINA_TODAY` took any `dddd-dd-dd`, so a mistyped day (month 13) gave month 13 and an empty line with no sign; it now takes a real month and day only, read once at start, and falls back to the device's day. The new interact section clicked a bare `(180, 365)`; it is the named `BURGERS` beside the other coordinates.
- **Findings, left**: the interact check is a pixel difference between January and August, not a read of the label (the line is judged on the screenshots); the line is drawn with the page and not again at midnight, as on the web; four older checks of `interact.mjs` fail on stale coordinates, on `main` too (issue 130).
- **Counts**: `check:culina` passes (engine 1336 tests, app 1453, native 27); `smoke` passes; `interact` 43 "ok", 4 failing (the stale ones above).
- **Not verified by anyone**: a real device's clock, a screen reader, dark style, the line in Flatpak.

## 2026-12-04: review of pull request 128 (Culina: cherries, apricots, quinces, pumpkin, winter squash and salsify, issue 91)

- **Written by**: one agent (Claude Code, Sonnet 5.5): 11 named foods in `apps/culina/tools/catalogue/extras.json` and the rebuilt catalogue, the fresh Wikidata snapshot and 12 own German names, the rebuilt FlavorDB links, 7 season entries, 5 taste-effects entries, the moved test counts, the new season test and the docs.
- **Checked by**: a second agent (Claude Code, Opus 5.5) that wrote none of it. It read the diff against issue 91 and the rules, rebuilt the catalogue from SR Legacy 2018-04 and SR28 `FOOD_DES.txt` (identical bytes), compared the old and new catalogue entry by entry with the snapshot date masked (only the 13 new entries and the "Squash" group's row count differ), read every USDA portion of the 11 rows against the piece chosen, and read the 7 season entries and 5 taste effects against its own general knowledge (a second judgement, not a source).
- **Findings, fixed**: the new group "Cherries", which the picker offers ("Kirschen" beside the sweet cherry's "Kirsche"), had no season and no taste effects; the sweet cherries' season entry moved to the group (June to August, the sour ones keep July and August) and the group has a taste-effects entry (sweet high, sour low, colour high). Quinces had "bitter low" for astringency, which the table's bitter (chicory, arugula) is not; now sour low, sweet low. Both cherries got colour high, as currants, raspberries and strawberries have. The log named four Wikidata names, there are three (the fourth kept row, the sour cherry, is a taxon). The new checks in `test/season-table.test.ts` ("Cherries in 6") and `test/taste-effects.test.ts` (the produce of issue 91) fail on the pull request's head d3106b74 and pass now; the other tests of both files pass on both.
- **Findings, left**: salsify is USDA's Tragopogon ("Haferwurzel") while the season is that of the Schwarzwurzel sold in Germany (an alias, marked uncertain by the writer); apricots, like peaches, hold for central Europe more than for Germany; no month was changed.
- **Counts**: `check:culina` passes (engine 1336 tests, app 1453, native 26). The e2e was not run by the reviewer (no screen changed; CI runs it).
- **Not verified by anyone**: any month against a seasonal calendar or a grower; the own German names by a native speaker; the 11 FlavorDB links entity by entity; any new row in a dish.

## 2026-12-03: review of pull request 120 (Culina: technique pages, issue 72)

- **Written by**: one agent (Claude Code): the list `#/techniques` and the page `#/techniques/<id>`, the derivation in `src/techniques/`, the links from the technique note and the learning point, the unit tests, `e2e/technique-pages.mjs`, the screenshots and the docs.
- **Checked by**: a second agent (Claude Code, Opus 5.5) that wrote none of it. It read the diff against issue 72 and the rules, ran a code review (one forked reviewer) and checked each finding in the code or a browser, ran `check:culina`, `npm run e2e -w culina` on the head a2df8cf0 and the technique e2e alone after its changes, and looked at the screenshots.
- **Findings, fixed**: the filter line said "Your dish filter is on", a name the app uses nowhere, and did not say which choice hides dishes; it now names the choices under "What you feel like" (the check "with Without meat and fish …" fails on a2df8cf0, 2 of 2, English and German, and passes now; the other technique checks pass on both). The dishes of a page stood in the order of the data, now by name like the list; the aria label of "I know this" is a string of its own; the note's link builder no longer shares the name `techniquePage` with the screen; a CSS rule for a heading the list does not have is gone. New checks that pass on both heads (coverage, no fix): the "Learned" mark in the list, and the link on a cooking step to the page and back to the same step.
- **Findings, left**: handling rules also name a technique, but they fire by ingredient (butter for the warm emulsion), so they do not make a dish practise it; the page counts steps only, as the issue says. The note on a handling rule has no link to the page. The own dish is read through `dishParts`, which works out amounts it does not need.
- **Counts**: on a2df8cf0 `check:culina` passes (engine 1336 tests, app 1462, native 26) and `npm run e2e -w culina` passes (2667 checks "ok", none failing); after the changes see the pull request's last comment.

## 2026-12-03: review of pull request 117 (app icons as one family, issue 53)

- **Written by**: one agent (Claude Code): the new `icon.svg` and `icon-maskable.svg` of Culina and Emptio and their PNGs, Household's `src/icon.svg`, Culina's symbolic icon, Emptio's native icon, the changelog fragments, the icon rule in this file and the screenshots.
- **Checked by**: a second agent (Claude Code, Opus 5.5) that wrote none of it. It read the diff against issue 53 and the rules, compared each glyph with the app's interface icon (Culina's `cook`, Emptio's symbolic icon), made the PNGs again with both icon scripts (byte for byte the committed ones), ran `npm run format:check`, `boundaries`, `check:mixtura`, `check:culina`, `check:emptio`, `check:domus`, `npm run e2e -w @domus/app` and `npm run e2e:site`, and looked at the four icons at 160, 48 and 32 px and masked to a circle on light and dark, and at Household's start page at 360 x 720 light and dark (the app cards show the new icons at 40 px).
- **Findings, fixed**: the screenshots cut off the 48 px row after Culina (Emptio and Household not shown); taken again with every size and the maskable icons. Emptio's Flatpak installed a hand-kept copy `data/de.nexumia.Emptio.svg` while the rule says the native apps install the web app's `icon.svg`; the manifest now takes `../app/src/assets/icon.svg` as Culina's and Mixtura's do, and the copy is gone. Mixtura's maskable glass had a thinner stroke (24 x 0.8) than the family's other maskable glyphs (28 x 0.8); now 28, monochrome too, PNGs made again. The branch was behind `main` (pull request 116); `main` merged, the difference row of issue 52 stays removed.
- **Findings, left**: none.
- **Counts**: the checks above pass (tests: Mixtura 1677 + 514 + 13, Culina 1336 + 1450 + 26, Emptio 23 + 67 + 4, Household 73); both browser runs pass.
- **Not verified by anyone**: a real launcher or home screen, the Flatpak build with the new icon on a device (CI builds it), the look, which the owner decides (issue 53).

## 2026-12-03: review of pull request 118 (Culina: a dish keeps the destination it was opened from, issue 54)

- **Written by**: one agent (Claude Code): `isDishScreen` and `navEntryFor(route, param, openedFrom)` in `src/router.ts`, the note `navFrom` in the history state in `src/shell/shell.ts`, `setCurrent` in `src/shell/nav.ts`, the unit tests, the check `opened` in `e2e/navigation.mjs` and the docs.
- **Checked by**: a second agent (Claude Code, Opus 5.5) that wrote none of it. It read the diff against issue 54 and the rules, ran a code review (one forked reviewer) and checked each finding in the code or a browser, ran `check:culina`, the navigation e2e alone and `npm run e2e -w culina`.
- **Findings, fixed**: a dish opened by address (the first screen of a page) noted nothing in its history entry, so after a tap on another destination and the browser's back it took that destination (a shipped dish under Ratios). The destination is now noted for every dish screen, the default included; the new check "by address …, after the navigation and back" fails on the pull request's head 96b9f987 (4 of 4, English and German) and passes now, the other checks of `opened` pass on both. `#/classic` without a dish counted as a dish screen; the back from the cooking mode was checked before the hash had gone back; the note was written again when the entry held it.
- **Findings, left**: an address typed while the app is open (a hash change) takes the destination of the screen before it, not the default; `navFrom` sits beside list-return's `fromList`, so a dish reached from another dish may stand under Cook while its "Back to the list" leads to the Notebook; the checks in `parts` that open `#/classic/sauerbraten` follow a screen under Cook, so they do not prove the default (the checks in `opened` do).
- **Counts**: `check:culina` passes (engine 1336 tests, app 1451, native 26); `npm run e2e -w culina` passes (2609 checks "ok", none failing).
- **Not verified by anyone**: a real phone; a dish opened through a link inside another screen (a component, "goes with") in a browser; a screen reader.

## 2026-12-03: review of pull request 116 (frame: toast leaves room, sync icon, issue 52)

- **Written by**: one agent (Claude Code, Sonnet 5.5): `--toast-space` in the frame's toaster, the bottom padding in Emptio's `.app-main` and Mixtura's `.pane-scroll`, the icon `FRAME_ICONS.local` and the word beside it, the browser checks and the docs.
- **Checked by**: a second agent (Claude Code, Opus 5.5) that wrote none of it. It read the diff against issue 52 and the rules, ran a code review (one forked reviewer) and checked each finding in the code or a browser, ran `npm run check`, `npm run e2e -w emptio` and `npm run e2e -w mixtura`, and looked at screenshots of Emptio (720 x 800 German, the narrowest width with the word; 360 x 720 German dark; 1200 x 800 dark) and of Mixtura's frame check at both sizes, and Mixtura's header at 720 px (phone layout with the word, it fits).
- **Findings, fixed**: the check's clean-up ticked the 12 added entries through locators taken before the first tick; a ticked entry moves to the bought ones below, so the rows shifted and all 12 stayed open for the later stages (the Tea entries the same way). They are now ticked one at a time and "the entries added for the checks are only ticked" also asks that none is open; it fails with the old loop in all three runs. `docs/frame.md` says that `--toast-bottom` belongs on `:root` (the toaster's `var()` is resolved there).
- **Findings, left**: on Mixtura's phone layout the space is about 58 px larger than needed while a toast shows (`--toast-bottom` counts from below the nav, `.pane-scroll` ends above it); the list does not move when the room appears, so a person at the end of the list scrolls to see the last row (as in Culina); the room is measured in `say()` and again by the `ResizeObserver`.
- **Proved**: "the last row is not covered" (Emptio, three runs) and Mixtura's "the last row of the page is not covered by the toast" (360 x 720 and 1200 x 800) fail with `toaster.ts` and the two style sheets of `main` (c7c71d23) and pass on the pull request; "the room is given back" passes on both (nothing was set before).
- **Counts**: `npm run check` passes (host 275 tests); both e2e runs pass, Emptio with the fixed clean-up again in full.
- **Not verified by anyone**: another browser, a real phone or touch, a screen reader, the German word by a native reader, Mixtura's header in German at 720 to 839 px.

## 2026-12-02: review of pull request 110 (Household: rename, remove and merge persons, issue 29)

- **Written by**: one agent (Claude Code): `person-records.ts` and `person-move.ts` in hospes, `removePerson`, `mergePersons`, the stricter `renamePerson`, `test/person-records.test.ts`; in Household the panel Manage persons, the card for moving records on joining, the redraw after Sync now, both string files, the browser checks and docs.
- **Checked by**: a second agent (Claude Code, Opus 5.5) that wrote none of it. It read the diff against the issue and the rules; followed the order of writes of a move (copy, then tombstones only for unchanged stamps), the device person after remove and merge, the prefix match of person ids, and which collections are personal after merging `main`; ran the checks below and looked at the German 360 x 720 screenshots.
- **Findings**: two, fixed. (1) `main` had gained Mixtura's `tasting` collection (keyed `<person id>/<spec id>`, pull request 109) after the branch forked; it was not in `PERSONAL_COLLECTIONS`, so removing or merging a person left their notes as orphans and the move on joining left them behind. Added; the test "tasting notes follow a person like ratings" fails on the merge commit 91153788 and passes now. (2) The merge question read its target from the select again when answered, so a choice changed while it was open merged into a person the question did not name. The target is now fixed when the question opens and another choice closes it; the browser check for it fails on 91153788 in all four runs and passes now.
- **Counts**: `npm run check` passes (host 275 tests, Household 73); `npm run e2e -w @domus/app` passes at 360 x 720 and 1200 x 800, English and German.
- **Owner's decision** (comment on the pull request): (a), ship as is: Remove deletes the person's ratings and tasting notes; on a clash in a merge or move the kept person's entry wins.
- **Before the merge** (identical7, Claude Opus 5.5, another session): merged `main` (a conflict in this file only, both sides kept); `main` added no collection keyed by person id, so `PERSONAL_COLLECTIONS` stays `ratings` and `tasting`.
- **Not verified by anyone**: a real storage or device (memory store, fake GitHub), two devices removing and writing under one person at once (listed as not pinned), Mixtura reading moved ratings and notes in a browser, a screen reader.

## 2026-12-02: review of pull request 108 (Culina's ideas for today, issue 23)

- **Written by**: one agent (Claude Code): `src/dishes/ideas.ts`, `src/season/produce.ts`, `src/screens/cook/ideas.ts`, the strings, the style, the tests (`test/cook-ideas.test.ts`, `test/season-produce.test.ts`, `e2e/cook-ideas.mjs`), the screenshots and the docs.
- **Checked by**: a second agent (Claude Code, Opus 5.5) that wrote none of it. It read the diff against issue 23, its comment and the rules, had a code-review pass (one subagent) look for faults and checked each of its findings in the code, ran `check:culina` and `npm run e2e -w culina`, and looked at the four screenshots.
- **Findings, fixed by the reviewer**: a "Not for me" on a shipped dish was overwritten by a "Good" on its copy when the copy came later in the entries (a unit test, failing before the fix); under "Without shopping" the entries were read before the search gave frames their filling; a filter change before the catalogue was there drew ideas that changed again when it came; the season answer was asked once per round instead of once per draw.
- **Findings, left**: a favourite that was never cooked can be offered as "new, but close" (the issue defines new as "no cooked day"); an own dish's optional component slot does not count for "in season", while the dish page counts it (the test pins this on purpose); "Other ideas" recomputes the rounds before it, which costs little at the 130 dishes shipped.
- **Counts**: `check:culina` passes (engine 1320 tests, app 1387, native 26); e2e passes.
- **Not verified by anyone**: the reading order and the early filter change by a test; a real device's clock; a screen reader; whether 28 days and the reasons suit the cook.

## 2026-12-02: review of pull request 107 (Culina "Goes with" by role, issue 22, first part)

- **Written by**: one agent (Claude Code) of the firm: the section `offerRoles` of `apps/culina/packages/app/data/ingredient-roles.json` (13 categories, 25 rows), `src/pairing/roles.ts`, the grouping and the slot by role in the dish editor's "Goes with", the tests and the docs.
- **Checked by**: a second agent (Claude Code, Opus 5.5) that wrote none of it. It read the diff against the issue and the rules, computed the role and the slot of every catalogue ingredient, read every row of the table and every food in each group, ran the checks below and looked at screenshots at 360 x 720 (English and German light, English dark).
- **Findings**: two in the code, fixed. A group's row did not reach the foods below it that state the same USDA category as the group, which the row was written against: the four vinegars stood under "A spice or aromatic" (visible in the pull request's own screenshot), the four peanuts under "A protein", fresh spearmint under spice. A crunch above tahini and coconut milk would have sent them to the crunch slot once their rows say sauce. `test/pairing-roles.test.ts` ("a row of a group reaches the foods below it…", "the role of a dish an offer belongs to", "every ingredient goes to a slot that matches the group it is shown in") fails on the pull request's head (d2c04bd2) and passes with the fix; the other seven tests pass on both. In the table, nine rows added: tahini, sesame paste, almond, cashew and sunflower seed butter, coconut milk and cream for the sauce (as peanut butter already was), coconut water and sunflower seed flour something else, dried spearmint a spice; the basis of the peas row said every food below is a vegetable, which split peas are not.
- **Left to the owner**: fruit among the vegetables, garlic and onions as "Another vegetable" rather than "A spice or aromatic", cheese as a finish, fats as something for the sauce: judgements of the writer, not errors.
- **Counts**: 34 rows and 13 categories; 780 catalogue entries (foods and groups), each with a role and a slot that matches it; `check:culina` passes (engine 1320 tests, app 1377, native 26); `npm run e2e -w culina` passes (2393 lines "ok", none failing).
- **Owner's decision** (comment on the pull request): garlic, onions, shallots and fresh ginger move to "A spice or aromatic" (so to the sauce slot); fruit stays with the vegetables.
- **Second review before the merge** (identical7, Claude Opus 5.5, another session that wrote none of it): merged main (conflicts in Culina's `docs/log.md`, `e2e/run.mjs`, the dish editor, `classics.css` and this file, both sides kept), added the owner's four rows, ran a code review (one forked reviewer), `check:culina` and the Culina e2e. Findings, fixed: offers drawn before the catalogue was in were never drawn again, so on a draft opened again the proven offers stood under "Something else" with raw ids (a check in `e2e/editor-pairing-roles.mjs` fails without the fix); with its role taken an offer added a second garnish slot beside an empty one (`placeOffer`, a unit test fails on the old code); nothing checked that `order` names every role (a role left out would drop its offers; now tested). Findings, left: a slot filled from "Goes with" keeps an amount typed before; `chain` repeats the parent walk of `src/catalogue/tree.ts`; `groupByRole` copies each group's array per row.
- **Not verified by anyone**: any row against a cookbook or a cook (one model read by another); whether grouping helps a cook; a real phone; the German headings by a native speaker.

## 2026-12-02: Culina's taste effects and "What it may still need" in the dish editor (issue 21)

- **Written by**: the lead agent of the session (Claude Code, Sonnet 5.5), from its own general cooking knowledge, from no cookbook: `apps/culina/packages/app/data/taste-effects.json`, 326 entries (251 with effects at the level `low` or `high`, 75 with a reason why they bring none) in a first draft; the schema, the engine's rules (`apps/culina/packages/engine/src/taste/`) and their six vectors, the section in the dish editor, the English and German texts, the tests and the docs.
- **Second reading of the table**: a subagent of the same session (Claude Code) that wrote none of it, started with a brief of the format and the effects and nothing of the lead's reasoning, read all 326 entries against its own general knowledge and the catalogue's children of every group entry, and recorded its changes in the file's `review.changed`. This is one model's knowledge read by another run of the same kind of model, not a source: no cookbook and no cook was consulted.
- **Findings of the second reading**: 13 changes. `hot` is chili heat only, so ginger, wasabi, prepared mustard, ground mustard seed and pepper lost it; four dried herbs no longer bring `fresh` (they would have covered the effect and been offered for it); dark chocolate and the Seeds group went from `low` to `high` fat; the reason of the leavening agents was wrong. Left as doubts: the Cheese group covers ricotta and cream cheese, ham below pork has no `salty`, buttermilk below milk no `sour`, red cabbage below cabbage no `colour`, spirits below "Alcoholic beverage", the Sauce group for fish and oyster sauce, and whether lemon juice is "fresh" and yogurt as sour as `high` says.
- **Found by the lead while building** (not by the reader): the issue ranks suggestions by band, but with the band first the sour hint for the owner's pan named cottage cheese and tomato products (a little sour) before yogurt and passion fruit; the level now ranks first ([decided while building](../apps/culina/docs/taste-effects.md#decided-while-building)). A browser check found that the section drew nothing for an empty dish until the first change.
- **Checked by the lead**: every id in the catalogue and named by its name, the schema, no duplicate, coverage (all 682 ingredients the FlavorDB links reach and all ingredients of the shipped bases and frames stand for an entry), the second reader's 13 changes read as a diff for plausibility, none reverted; `npm run check:culina` and `npm run e2e -w culina`; the built app driven in Chromium at 360 x 720, English and German, light and dark, screenshots looked at.
- **Counts**: 326 entries; 6 engine vectors; 11 unit tests of the table and the view; 26 browser checks (`e2e/editor-taste.mjs`).
- **Review of the pull request** (identical7, Claude Opus 5.5, an agent of the firm that wrote none of it, 2026-12-02): found that `tasteHints` left out every candidate sharing a group with the pan, not only what is in it, above or below it (143 pairs in the shipped data; fixed, vector `hints-offer-kin-of-the-pan`); that the new schema had no valid and invalid example (added, with the cases it must refuse); and that five doubts of the second reading gave wrong hints (a pan with ham: "Nothing salty yet"; ricotta and cream cheese counted as salty; buttermilk not sour; red cabbage no colour), now five new entries, 331 in all, each in `review.changed`. Checked: the engine and app code against `docs/taste-effects.md`, the schema, the tests and e2e run, the screenshots looked at. Not checked by the review either: the other 321 entries against a cook or a cookbook.
- **Second review before the merge** (identical7, Claude Opus 5.5, another session that wrote none of it, after the owner's approval): merged main (conflicts in Culina's `docs/log.md` and this file only), ran a code review (one forked reviewer), `check:culina` and the Culina e2e. Findings, fixed: with the flavour data in before the catalogue the section named raw ids and missed the groups for good (now waits for both; a check in `e2e/editor-taste.mjs` fails without the fix); the English sentence where nothing fits did not follow from its "If it tastes …" (reworded in both languages). Findings, left: a failed load of the flavour data is not tried again until the editor opens anew (as in "Goes with"); `chainOf` repeats the engine's `ancestry`; the pan-kin rule is applied both in `fitView` and in `tasteHints`; the draft's lines and the pan's fit are worked out once for each of the two sections.
- **Not verified by anyone**: any effect or level against a cook, a cookbook or a kitchen; that a hint is useful or the offers are good (they follow the table and the data's fit); that a group's effects suit every food below it that nobody listed; the decisions of the lead ([list](../apps/culina/docs/taste-effects.md#decided-while-building)); the German wording by a native speaker; a phone; a screen reader; "Cooking now" (issue 19, not merged) and the native Linux app, which show no hint.

## 2026-12-02: review of pull request 115 (Culina one learning point per dish, issue 42)

- **Written by**: one agent (Claude Code, Sonnet 5.5): the choice, the dish-page block, the cook-screen line, mark and "Got it?", its tests, e2e, screenshots and docs.
- **Checked by**: a second agent (Claude Code, Opus 5.5) that wrote none of it. It read the diff against issue 42 and the rules, merged main (a conflict in Culina's `docs/log.md` only), ran a code review (one forked reviewer), ran `check:culina` and the Culina e2e, and looked at the new and changed screenshots at 360 px.
- **Findings, fixed**: answering "Got it?" redrew the whole end, so the day line ("Marked as cooked on …") went blank and a verdict line being typed was lost; "Yes" and "Not yet" stayed active while the skill was written, so a second tap wrote again or left the screen saying "Not marked" for a skill that was then stored; an answer that came in after a redraw went to a question no longer shown; the point was fixed at the first draw even if that draw had no steps. Four checks in `e2e/learning-point.mjs` ("Not yet" and "Yes", English and German) fail on the pull request's head and pass after.
- **Findings, left**: the dish-page block builds the note content itself instead of sharing it with the technique note; a redraw by the catalogue load at the end of cooking can still empty a verdict line being typed (older than this pull request); "Watch for it at step 1" is said on step 1 itself.
- **Counts**: `check:culina` passes; the Culina e2e passes.
- **Not pinned**: a store refusal of "Yes" and a redraw while it is written (no e2e can make the store refuse here). **Not verified by anyone**: a real phone, a screen reader, the German wording by a native reader.

## 2026-12-02: review of pull request 114 (Culina staple that is gone, issue 40)

- **Written by**: one agent (Claude Code): "It's gone" and back when bought, its tests, e2e, screenshots and docs.
- **Checked by**: a second agent (Claude Code, Opus 5.5) that wrote none of it. It read the diff against issue 40 and the rules, ran a code review (one forked reviewer), ran `check:culina` and the Culina e2e, and looked at the new and regenerated stock screenshots.
- **Findings, fixed**: a tick on Stock → Add of an out staple wrote `present: true` without `always`, so it silently stopped being a staple; a sync read that came in while another staple was written back was skipped until some later read; Undo of "It's gone" said the staple was restored when the entry could not be taken off the list; with every staple out, Cook offered to set the staples up and "Without shopping" asked for them. Each has a test in `test/staples-gone.test.ts` that fails on the pull request's head.
- **Findings, left**: an entry typed by hand without an ingredient is not matched (documented as not known); Undo of "It's there again" can be followed at once by a bring-back when a purchase after the old `goneAt` is on the list (that purchase is real); the category expression of `shared-list/gone.ts` repeats the engine's hand-over line; `listGoneStaples` is not memoised.
- **Counts**: `check:culina` passes; `staples-gone.test.ts` 34 tests (30 before).
- **Not verified by anyone**: two devices, a real storage, Emptio's own tick, a real phone, the German wording by a native reader.

## 2026-12-02: review of pull request 113 (Culina survey of free sources, issue 32)

- **Written by**: one agent (Claude Code, Sonnet 5.5): section 8 of [source-books.md](../apps/culina/docs/source-books.md#8-survey-of-free-sources-reachability-and-licence-2026-12-02-issue-32), its log entry and index line, and issue 112 for the owner.
- **Checked by**: a second agent (Claude Code, Opus 5.5) that wrote none of it. It read the diff against the issue and the rules, fetched the hosts again with `curl` (the eight blocked hosts answer 403, 503 or nothing as listed; BfR, BZfE, Wikibooks, Baldwin, NCHFP, FDA, DANS and archive.org answer) and read the licences again: the DANS dataset API (CC BY-SA 4.0, version 1, five unrestricted files), Crossref for Baldwin 2012 (CC BY-NC-ND 3.0 from 2013-07-22), the Wikibooks `rightsinfo`, the BfR imprint, the FDA website policies, the FSA page (OGL v3.0 and the five time-temperature pairs), the NCHFP footer, the Gutenberg-DE terms and the archive.org records of Escoffier and Rumohr. The anchors and the °F to °C figures were checked.
- **Findings, fixed**: the column "skill areas" named the gaps of the issue (food safety German, classic technique ...), not the rows of the matrix the issue asks for; it now names the matrix rows and marks "(no row)" where the matrix has none. The BZfE licence was cited from its licences page, which does not state it; the page footer does (linked to the CC BY-NC-ND 4.0 deed). Baldwin 2012 was given the level `studied`, which the data model allows only where a paper was read; the row now says so.
- **Counts**: `check:culina` passes. Docs only, no screen changed.
- **Not verified by anyone**: the FSIS figures on the live page, the BfR core temperature, the Baldwin paper's pages, the Wageningen codebook and explanation PDF.

## 2026-12-02: the German classics from Davidis 1849 (issue 31)

- **Written by**: the lead (Claude Code, Sonnet 5.5): the source-unit table and its vectors, the eleven dish files from the DTA text of 1849, the moved tests and browser checks, the docs.
- **Checked by**: a second agent session (Claude Code, general-purpose) that transcribed none of it. It read each of the eleven files against the text line by line (amounts, units, ingredients, steps in both languages, printed pages, the persons and the notes) and ran `validate:content` on each. It read them twice: after the second round nine files were clean.
- **Findings, fixed**: invented wording ("level spoonful", "thoroughly", "stiff") in four steps and notes; the beef of the potato soup and the parsley were choices without a `settled` entry; the soup's celeriac was taken out after the three hours, not during them; the rusk of the noodles was never browned in a step; two fold-in steps the book does not state; a "little water" in the hollandaise; the Napfkuchen note claimed the book says "Napfkuchen" and its page was 316-317, not 316; the juniper and the butter in two `uses` lists the step text did not name; the Sauerbraten's 3 hours counted twice; the German `wanted` text "Rote Johannisbeersaft". Left as reading choices and said in the files: "gleich" in Sauerbraten No. 7 read as "at once"; Zwieback as the catalogue's dry bread crumbs.
- **Counts**: `check:culina` passes (1,322 engine, 1,365 app and 26 native-app tests); `e2e -w culina` passes. Tests moved to new figures: nutrition (the Napfkuchen now shows 580 kcal a portion), the wanted allow-list (five names out, "Currant juice" in), step counts, pairing percentiles, groups, finder, kept copies.
- **Not verified by anyone**: the dishes against the page images (only the DTA text was read); the Prussian sizes against the ordinance itself (read through the Wikipedia article that quotes it); the German texts by a native reader; that anybody has cooked a dish.
- **Reviewed before the merge** by a third agent session (Claude Code, Opus 5.5) that wrote none of it: the diff, the rules, a code review with a forked reviewer, the Napfkuchen, Sauerbraten and herring recipes against the DTA text. Findings, fixed on the branch: the Napfkuchen's 3 Loth Hefen pointed at active dry yeast (now fresh yeast, a new named food, 570 kcal a portion instead of 580); the catalogue envelope kept a stale SHA-256 of the kitchen names (rebuilt from the dataset); `check.note` was "PENDING" in all eleven files; no test of the source-unit table; the herrings not said to be salted; two rows of `dependencies.md` without their use; stale schema texts and wanted-line counts in the docs. `check:culina` and `e2e -w culina` pass after the fixes.

## 2026-12-02: review of pull request 109 (Mixtura preferred version and tasting notes, issue 28)

- **Written by**: one agent (Claude Code): the collections `preferred` and `tasting`, `src/tasting/`, the cards Our version and Tasting notes, the spec screen opening with the preferred version, Restore and Riff from it, the notes in the history and the comparison, the move of the mark on restore, `test/tasting.test.ts`, `e2e/tasting.mjs`, Mixtura's docs.
- **Checked by**: a second agent (Claude Code, Opus 5.5) that wrote none of it. It read the diff against the issue and the rules; followed which version the spec screen, the riff and variant addresses, the editor (`?v=`), Restore and the history use; checked that seed drinks keep one version (an edit copies them), so the shown version's origin is right; that the mark is moved inside one `localChange` only when the restored version still holds it; that the new collections are synced and read again after a sync. It ran the checks below and looked at the screenshots, and took the 360 x 720 ones once more in dark (not committed).
- **Findings**: one, fixed. In the lists of notes the author and the note stood side by side without a separator ("You just right", "Anna too sour"), read as one sentence and so by a screen reader; the string `tasting.line` meant for it was unused. The author now ends with a colon. `e2e/tasting.mjs` asks for "You: <note>": it fails on the pull request's commit 0f3a5976 ("the note "too sour, less lime" is listed after its author") and passes with the change; the other checks of the file passed before and after.
- **Counts**: `check:mixtura` passes (1677, 514 and 13 tests); `e2e/tasting.mjs` and `e2e/versions.mjs` pass at 360 x 720 and 1200 x 800. The whole Mixtura e2e was not run by the reviewer.
- **Not verified by anyone**: two devices writing the mark or notes at once, a real storage (the tests use an in-memory shared database), a screen reader, a phone, German (the app has English strings only).

## 2026-11-30: review of pull request 94 (browser check waits, issue 76)

- **Written by**: one agent of the cloud sprint (Claude Code, Fable 5.2): `waitNoDrafts` in `apps/culina/packages/app/e2e/editor.mjs`, `waitSettings` and the new `spacesSetting` in `apps/mixtura/packages/app/e2e/store.mjs`, the log entries of both apps. A later run of the sprint merged `main` into the branch and stopped ("WIP" commit); nothing beyond the merge was in it.
- **Checked by**: a second agent (Claude Code, Opus 5.5) that wrote none of it. It read the diff against the issue and the rules, checked that the keys and values waited for (`theme` `dark`, `units` `us`, `spaces`) are the ones the app writes, and that the settings are read only once the database `mixtura` exists, so the check never creates it before the app does. It changed the wanted units to a value that never comes: `store.mjs` stopped after about 10 s with "the settings did not reach: the theme dark and the units us are stored".
- **Findings**: none in the code. The branch conflicted with `main` in Culina's `docs/log.md` (both entries kept) and this entry was missing; both are added by the reviewer.
- **Counts**: `check:culina` passes (engine 1320 tests, app 1367, native 26); `check:mixtura` passes (1677, 505 and 13 tests); `npm run e2e -w culina` passes (2371 lines "ok", none failing); Mixtura `e2e/store.mjs` passes at 360 x 720 and 1200 x 800 (36 checks each). The whole Mixtura e2e was not run by the reviewer.
- **Not verified by anyone**: that the old waits ever let a check fail (no run failed on `main` either); Culina's new wait failing when the drafts stay (seen by the writer only); a real device (run with the pinned Chromium 1255, headless); the same pattern in five more waits is issue [89](https://github.com/nexumia-de/domus/issues/89).

## 2026-12-02: Culina's add stages and "when to add" in the dish editor (issue 20)

- **Written by**: the lead agent of the session (Claude Code, Sonnet 5.5), from its own general cooking knowledge, from no cookbook: `apps/culina/packages/app/data/add-stages.json`, 321 entries (212 with one of seven stages, 109 with a reason why they have none) in a first draft; the schema, the engine's rules (`apps/culina/packages/engine/src/stage/`) and their three vectors, the stage line in the dish editor's "Goes with", the English and German texts, the tests and the docs.
- **Second reading of the table**: a subagent of the same session (Claude Code) that wrote none of it, started with a brief of the format and the stages and nothing of the lead's reasoning, read all 321 entries against its own general knowledge and the catalogue's children of every group entry, and recorded its changes in the file's `review.changed`. This is one model's knowledge read by another run of the same kind of model, not a source: no cookbook and no cook was consulted.
- **Findings of the second reading**: 26 changes, 5 entries added (326 in all). Stage: "Arrowroot" of the catalogue's vegetables from `finish` to `hard` (it is the root, not the starch); celtuce from "raw" to `medium`; sprouted navy, kidney and soy beans `soft` (they inherited the dried-bean stage `liquid`); lotus seeds `liquid` (not a topping); wheat germ oil `finish` (not a frying fat). Notes: lentils are not soaked; dried chillies are soaked briefly; cream does not split when boiled; arrowroot flour only until it thickens; the German wording of fifteen notes. Left as doubts: yambean `hard`; radicchio, endive and purslane as raw only; rhubarb without a pan moment; garlic and onion powder `aromatics`; cabbage's stew stage `hard` with savoy having none; the syrups group under one reason; chocolate and dry milk under "Milk" (`liquid`); the cottage cheese reason ("sweet or ready to eat").
- **Checked by the lead** (not its own part where marked): every id in the catalogue and named by its name, the schema, no duplicate, and coverage: all 682 ingredients the FlavorDB links reach and all ingredients of the shipped bases and frames stand for an entry (`test/add-stages.test.ts`); the second reader's 26 changes were read as a diff for plausibility, none reverted; `npm run check:culina` and `npm run e2e -w culina`; the built app driven in Chromium at 360 x 720 (English light and dark) and 1000 x 700, screenshots looked at.
- **Counts**: 326 entries (218 with a stage, 6 of them with a stew stage, 80 with a note; 108 without); 3 engine vectors; 8 unit tests of the table; the checks of `e2e/editor-pairing.mjs`.
- **Not verified by anyone**: any stage against a cook, a cookbook or a kitchen; that a group's stage suits every food below it that nobody listed; the decisions of the lead (meat, fish, egg, grains and fruit have no stage, [list](../apps/culina/docs/add-stages.md#decided-while-building)); the German wording by a native speaker; the German line in a browser (the German run of the pairing check stops before the offers); a phone; a screen reader; "Cooking now" (issue 19, not merged) and the native Linux app, which show no stage.
- **Review of the pull request** (Claude Code, Opus 5.5, an agent of the firm that wrote none of it): read the issue, the diff, the rules, the table entry by entry and what every group entry hands down to the catalogue's foods below it; ran `npm run check:culina`, `npm run e2e -w culina`, `npm run boundaries`, the screenshots, and drove the German offers at 360 px in Chromium (not part of the e2e). Findings, fixed on the branch: the stage line stood at the left under a centred first line; `addStageKey` was a copy of `seasonKey` (now one `nearestKey`); the app's table and the engine's stage list had the same name `ADD_STAGES`; the notes were shown text outside the wording check. Not changed, for the owner: the stages themselves (no source to check them against), "Onions: at the start, with the onions" and other stage words that repeat the note.
- **Second review of the pull request** (Claude Code, Opus 5.5, an agent of the firm that wrote none of it, 2026-12-05, after the owner's approval): merged `main`, which had grouped the offers by role (issue 22) and added taste effects (issue 21) in the same places; kept both, the stage line now sits in each role group's rows. The coverage test failed after the merge: the produce of issue 91 (apricots, sweet and sour cherries, pumpkin, quinces) had no entry. Added four entries (fruit without a stage; pumpkin `medium` like squash), recorded in `review.changed`; 330 entries (219 with a stage, 111 without). Not read by another agent: these four entries.

## 2026-11-30: Culina's season table and "In season now" (issue 41, pull request 93)

- **Written by**: one agent of the cloud sprint (Claude Code), from its own general knowledge, from no seasonal calendar: `apps/culina/packages/app/data/seasons.json`, 65 entries of fresh produce with the months of harvest (11 with months from store) and 3 entries without months, for Germany and central Europe; the engine's rules (`apps/culina/packages/engine/src/season/`) and their seven vectors, the line on the dish page, the tests and the docs. A second agent of the sprint (Claude Code) took the work over uncommitted, brought it up to `main`, wrote the [decision](../apps/culina/docs/decisions/season-table.md) and opened the pull request; it read the table for plausibility only.
- **Second reading of the table**: a third agent of the sprint (Claude Code, Fable 5.2) that wrote none of it read all 68 rows, month by month, against its own general knowledge of German seasonal calendars. This is one model's knowledge read against another run of the same kind of model, not a source: no calendar and no grower was consulted. It also listed from the catalogue every ingredient below an entry and every ingredient with a produce name and no entry.
- **Findings of the second reading**: no month was changed. Noted and left: peaches and nectarines (July, August) are grown in Germany only in the warmest places, the row holds for central Europe rather than for Germany; sweet corn and green beans in July and kale only from November are the cautious end of what calendars give; the catalogue's "Cabbage, common, stored" stands below "Cabbage" and so reads as harvested from June to November (no shipped dish uses it). Nothing with a clear local season that the catalogue has was found without an entry, beyond what [season table](../apps/culina/docs/season-table.md#decided-while-building) leaves out on purpose.
- **Checked by the same reviewer**: the whole diff against the issue and its comments; `npm run check:culina` and `npm run e2e -w culina` (Chromium by `PLAYWRIGHT_CHROMIUM_PATH`); the built app driven in Chromium on an injected clock over all 135 shipped dishes in January, May, August and November at 360 x 720 in English (light) and German (dark): the line is on 4, 27, 69 and 10 dishes, no page scrolls sideways; screenshots at 360 x 720 in both languages and at 1000 x 700 looked at.
- **Finding in the app, left**: the line joins names with commas and some catalogue names hold one ("Cucumber, peeled", "Squash, summer", "Gurke, geschält", "Dill, frisch"), so "Tomatoes, Cucumber, peeled, Peppers" reads as four things. Other lists of the app join the same names the same way; it is the catalogue's naming and was not changed here.
- **Counts**: 68 entries (65 with a season, 3 without months); 7 engine vectors; 7 unit tests of the table; 20 browser checks (`e2e/dish-season.mjs`); `check:culina` passes (engine 1320 tests, app 1367, native 26); e2e passes.
- **Not verified by anyone**: any month against a seasonal calendar or a grower; whether leaving out onions, garlic and shallots and naming only harvest months suits the cook (decisions of the writer); `seasonalDishes` in use (today's ideas, issue 23, are not merged); the German wording by a native speaker; a real device's clock (the tests inject it); a phone; a screen reader; the native Linux app, which has no such line (issue 92).

## 2026-11-30: review of pull request 88 (Emptio pull indicator, issue 35)

- **Written by**: one agent of the cloud sprint (Claude Code, Fable 5.2): the indicator in `apps/emptio/packages/app/src/pull.ts`, its styles, the unit test, two browser checks, Emptio's docs.
- **Checked by**: two runs of a second agent (Claude Code, Fable 5.2) that wrote none of it; the first was cut off by a usage limit and left one change uncommitted, the second read that change and the whole diff against the issue and its comments, and ran the checks below.
- **Findings**: one, fixed. Let go, the indicator eases to 40 px and the arrow's turn was set from that height (169°), so the arrow jumped back from 270° as its spin began. While the run lasts the turn is now left as the finger set it. The browser check "let go, the indicator spins while the run lasts and then goes" asks for 270° after letting go: without the change to `pull.ts` it fails in all three runs (360 × 720 English and German, 1200 × 800 English), with it it passes in all three. This entry was missing and is added by the reviewer.
- **Counts**: after the merge of `main` every part of `npm run check` passed, but not in one run: the machine was shared (load 9 to 11) and tests that wait on timers failed now and then, each passing again alone three times (Mixtura `stock-state.test.ts` and `stock-pending.test.ts`, issue 80; once Emptio `test/app.test.ts` "two devices share a list", 1 of 5 runs). None is touched by the pull request. `npm run e2e -w emptio` after the merge: 336 lines "ok", none failing; in the run before it "offline: after a reload the list is still there" failed once (issue 82).
- **Not verified by anyone**: the feel under a real finger and on a phone (the browser checks make touch events in the page, Chromium only); the indicator by eye, in dark mode and with reduced motion (the rule in `base.css` stops every animation and transition, no check asks for it); Safari and Firefox.

## 2026-11-30: Mixtura's drinks list (issue 60, pull request 86)

- **Written by**: two runs of one agent (Claude Code, Fable 5.2), one after the other. The first wrote the code (`screens/browse/drink-line.ts` with its unit test, the strings, the `outlined` option of the menu button, the new checks in `e2e/browse.mjs`) and was interrupted; the second kept that diff, fixed its format and lint failures, wrote the docs and opened the pull request. Nobody but the reviewer read the first run's code as a whole.
- **Reviewed by**: a third run (Fable 5.2) that wrote none of it: the diff against the issue and the rules; `npm run check:mixtura`; `npm run e2e -w mixtura`; the list at 360 x 720 and 1200 x 800 (light) looked at.
- **Findings, fixed on the branch**: the recorded screenshots `app-drinks-list-*` (also the install dialog's) and `app-drinks-filtered-*` still showed "No template" and the bare Sort icon; both pairs are taken again with `e2e/browse.mjs --docs`. This entry was missing.
- **Counts**: Mixtura app unit tests pass with the three new ones of `drink-line.test.ts`; the browser chain passed in two pieces, never in one run: `editor.mjs` timed out once at 360 or 1200 px waiting for the import preview and once more at 1200 x 800, then passed three times in a row alone; the rest of the chain from `versions.mjs` passed (475 checks). The same wait is issue [85](https://github.com/nexumia-de/domus/issues/85); no file of the import changed here.
- **Not verified by anyone**: that each of the four later new checks fails on the old source (the run there stops at the first, the hint that does not fit); dark mode by eye; a device; a screen reader reading the field's name; the pinned Chromium build (1243 was used, also for the four screenshots, the other recorded screenshots that show the list - sort menu, makeable, alcohol filters - are older and still show the old row line).

## 2026-11-30: review of pull request 87 (Culina "Without shopping", issue 69)

- **Written by**: one agent (Claude Code, cloud sprint): `apps/culina/packages/app/src/dishes/without-shopping.ts`, the choice in the one filter, its line about missing staples, the tests, the docs and the [decision](../apps/culina/docs/decisions/without-shopping.md) on frames.
- **Checked by**: a second agent (Claude Code, cloud sprint) that wrote none of it. It read the whole diff against the issue and its comments, traced every caller of `matchesFilter` (Cook's list and "Surprise me" pass the keys; the finder screen does not take the dish filter), and ran `npm run check:culina` and `npm run e2e -w culina` (Chromium by `PLAYWRIGHT_CHROMIUM_PATH`), and the new browser check once more with pictures at 360 px in English and German, which it looked at.
- **Findings**: none that needed a change to the code. This entry was missing and is added by the reviewer.
- **Counts**: `check:culina` passes; e2e 2519 lines "ok", none failing; the new browser check 2 languages, no failure.
- **Not verified by anyone**: a frame getting another filling in a browser (unit test only, no shipped frame is covered by the preselection); "Surprise me" under the choice in a browser check; a stock read from a synced storage; a real phone; the German wording by a native reader; the native Linux app (it does not offer the choice, issue 84).

## 2026-11-30: one look for a shown chip in Emptio (issue 57, pull request 83)

- **Written by**: one agent of the cloud sprint (Claude Code, Fable 5.2): the styles of the urgency chips, the heading not drawn with one urgency shown, three browser checks, Emptio's docs.
- **Reviewed by**: a second agent of the sprint (Claude Code, Fable 5.2) that wrote none of it: the diff, the issue, the rules; `npm run check:emptio`, `npm run e2e -w emptio` (330 checks pass), the three new checks run on `4c876dd` (all fail at each size, as the author said); the built app driven in Chromium at 360 x 720 (English, German) and 1200 x 800, light and dark, screenshots looked at: no horizontal scroll, chips 44 px high, the badge not cut off.
- **Finding, fixed on the branch**: the tick was part of the chips' names in the accessibility tree (`button "Now 0 ✓" [pressed]`, `radio "Soon ✓" [checked]`); it now has an empty spoken text, with a browser check that fails without it. See `apps/emptio/docs/log.md`.
- **Seen on the way**: the unit test "two devices share a list" of `@emptio/app` failed in 2 of 5 runs with the machine under load (load 10 on 4 CPUs) and passed otherwise; it does not touch this change. Noted on issue [82](https://github.com/nexumia-de/domus/issues/82).
- **Not verified by anyone**: a phone, a screen reader, another browser than Chromium (one without the `content: … / ''` form keeps the tick in the name), the measured contrast of the badge, a font without U+2713, the look of the dot for a reader who does not tell red from green (the word "Now" stays).

## 2026-11-28: Culina staples list (issue 39)

- **Written by**: the lead agent (Sonnet 5.5), from its own knowledge: `apps/culina/packages/app/src/stock/staples.ts`, 32 catalogue ids for what a central European home kitchen usually has. A judgement, no source; the screen says so.
- **Read by**: a separate conversation started through the local agent API (the launch tool of the session reported its two conversations only minutes later, and both ended at once with "LLM API key invalid or expired" on the haiku profile, so neither read anything). It was meant to run on claude-haiku-5-5 and read only; it ran on the default profile (opus 5.5) because the API start could not switch the model, and it was **paused by the lead after about 30 steps to save budget**, before it wrote a final report.
- **Findings** (read from its working steps, not from a report): `fdc-170459` (tomato paste) is a descendant of the listed `fdc-group-tomato-products-canned`, so the group already covers it. Fixed: the paste entry is dropped, 31 entries remain.
- **Counts**: 32 entries before, 31 after; every id exists (unit test); no duplicates (unit test).
- **Not verified by anyone**: whether each entry is plausible for a kitchen, whether common staples are missing, whether group picks ("Pasta", "Egg", "Stock (beef or chicken)", "Canned tomato products") surprise the cook; the German names. The owner reads the list on the screen.

## 2026-11-29: review of pull request 66 (Culina staples, issue 39)

- **Reviewed by**: a separate agent of the firm (Opus 5.5) that wrote none of the pull request: the diff, the issue, the rules; `npm run check:culina`, `npm run e2e -w culina`, the staples e2e three times in a row, screenshots at 360 px (English, German, light, dark) and 1000 px, looked at.
- **Findings, fixed on the branch**: (1) `e2e/staples.mjs` waited for the stored items with an async `waitForFunction` predicate, which Playwright does not await, so the next page load cut the save short: the flaky CI failure and the eggs and butter the dish page still asked for; (2) unticking a staple with an amount or date on "Your staples" lost that detail; (3) without the catalogue, Save wrote the 31 ids as records the stock cannot show; (4) catalogue ids shown while the catalogue loaded; (5) the staple chips drawn inside the `.rows` card with its dividers, and a radius token that does not exist. Each with its test or screenshot, see `apps/culina/docs/log.md`.
- **The list**: compared with the issue's suggestions: every one is there (tomato paste through the canned tomato group, chili flakes as cayenne); four added (nutmeg, ground ginger, curry powder, cornstarch). Plausibility for a kitchen and the German names remain the owner's reading.
- **Not verified**: a real phone, a synced storage, the wording by a native speaker.
- **Found on the way, not in this pull request**: the same `waitForFunction` pattern in two other e2e files, issue [76](https://github.com/nexumia-de/domus/issues/76).

## 2026-11-27: pairing fit in bands for Culina (issue 18)

Two runs of one agent (OpenHands), one after the other, no reviewer.
The first wrote the engine's `pairingFit`, `standOut` taken out of
`pairingsForDish`, the app's `fitView` and `provenWith`, the seven
vectors and the view test, and measured the distribution of the score
over the shipped dishes; it was stopped for budget before the docs and
left two scratch tests. The second, which had not written that part,
read it, recomputed the six `pairing_fit` vectors with a Python script
of its own (all agreed), removed the scratch tests, fixed one lint
error, added the data test with the control of the dish editor's eight
offers (values taken from a run on b07e7e6, the same after) and wrote
the docs.

| Part                                  | Done by    | Checked by                                  |
| ------------------------------------- | ---------- | ------------------------------------------- |
| `pairingFit`, `standOut`, the vectors | first run  | second run: own script, the vectors' values |
| Thresholds from the distribution      | first run  | second run: pinned against the shipped data |
| `fitView`, `provenWith`               | first run  | second run: read; the view and data tests   |
| Data test, control, docs              | second run | nobody but the checks                       |

Tests: engine 1292, app 1295, native 25, all passing. Nobody verified
that a band matches what a cook tastes, and nobody but the agent read
the change.

## 2026-11-24: a kept copy is judged, and shows the amounts, as its shipped dish

Two agents under one lead, both on the second-largest model. One made
the own-dish path derive a component slot's mass as the shipped path
does (a kept pizza was not "cheesy"), found on the way that keeping
stored a slot's amount for all portions where a dish reads it per
portion (a kept pizza for two showed 250 g of mozzarella against 125
g), and fixed that for copies kept from now on. The other, which wrote
none of it and was given the task and the staged diff, kept every
keepable file with a script of its own and compared copy and shipped
dish (548 copies, 2,192 comparisons: characters, the page's and the
cook screen's lines, steps and grams, nutrition), built own dishes by
hand, and read pages in a browser. It looked three times; each time the
builder fixed what was found. The last fixes (the note on the cook
screen, its wording) were read by nobody else.

| Part                                                    | Done by | Checked by                                                       |
| ------------------------------------------------------- | ------- | ---------------------------------------------------------------- |
| Characters of a copy equal the shipped dish's           | agent 1 | agent 2, own script: 0 of 2,192 comparisons differ (263 before)  |
| Keeping writes a slot's amount per portion              | agent 1 | agent 2 (every reader of the amount traced; the changed vectors) |
| Nested components shown on a copy's page                | agent 1 | agent 2, second pass, in a browser against the shipped dish      |
| One run weight for page, cook screen, totals, nutrition | agent 1 | agent 2, second and third pass, on thirteen hand-made dishes     |
| A run with a line that cannot be weighed is unknown     | agent 1 | agent 2, third pass (the old rule read in the documents)         |
| The note on the cook screen, its wording                | agent 1 | nobody but the checks                                            |

**What the checks found, and where it was fixed.**

- _First pass:_ the page of a hand-made dish with a nested component
  showed two amounts for one ingredient (500 g and 417 g of pasta); a
  dish without stored portions showed a whole pot as "per portion";
  five copies lacked a nested component altogether (the kept crème
  caramel had no caramel), which was so before and which the builder's
  test, comparing stored numbers and not the page, did not see.
- _Second pass:_ a component that is a slot and also nested under an
  earlier slot was counted once on the page and twice in the totals;
  and the run weight left out, without a word, lines it could not
  weigh, so the 417 g were about twice too much (201 g with the milk
  weighed). A run with such a line now has no known weight: the
  component is shown as written, for one run, with a sentence that
  says why, and is not added up. The kept green beans in butter, which
  asked for 36 g of beans beside the source's 500 grammes, are shown
  that way too.
- _Third pass:_ the cook screen showed those one-run amounts without
  the sentence; it carries it now and names the line.
- _A documented rule was narrowed, not only a defect fixed:_ "a run
  without a yield weighs what goes in" no longer holds when a line
  cannot be weighed. Three checks that pinned the old rule were changed
  with it and are named in Culina's log. The reviewer judged the
  narrowing sound (the old figures were too large without a word) and
  named its reach: an own batter with eggs by the piece is no longer
  scaled.
- _Too wide, left so and said:_ kitchen water in a component without a
  yield that a dish names by mass makes its run unknown. That is right
  for boiled beans and wrong for a bread dough, whose water stays in.
  It fails safe. The owner is asked.

**Test counts** (builder's run after the last fixes; the reviewer's
runs after the third round gave app 1287 and e2e 2195): `npm run
check:culina` passes with 1285 engine, 1287 app and 25 native tests;
Culina's e2e passes with 2205 checks, run alone. The invariants over
all 130 keepable files and 14 fillings fail on the code before for 51
files (characters) and four dishes (amounts).

**What nobody verified.** The last fixes by a second reader. An old
copy opened in a browser. German pages beyond the sentences read on
screenshots. A real device. Nothing was cooked. Known and listed first
in Culina's handover: old copies of the pizza, the miso ramen and the
soup with dumplings keep their doubled amounts and now show nutrition
figures from them; the recipe import writes a slot's amount per dish
where it is read per portion (traced in code, not run); 17 copies show
no nutrition where the shipped dish does; two copies show their parts
in another order than the shipped dish.

## 2026-11-24: a kept frame's place, two sauces said to be uncooked, the German review

Two agents under one lead, both on the second-largest model. One fixed
three small defects of Culina. The other, which wrote none of it and
was given the task and the staged diff, established from the documents
which place is the designed one, drove the kept frame through the
editor in a browser, read the changed steps on their pages and checked
the German review row by row. The builder fixed what was found; the
reviewer looked a second time; one last fix after that was read by
nobody else. The entry of this day on "Dishes like this" listed the
kept frame's place as not fixed; it is fixed here.

| Part                                               | Done by | Checked by                                                              |
| -------------------------------------------------- | ------- | ----------------------------------------------------------------------- |
| A kept frame under "Put together", in reading only | agent 1 | agent 2 (all 13 frames kept, both languages; a kept gratin as control)  |
| The editors carrying the fields they do not edit   | agent 1 | agent 2, second pass, in a browser (save, rename, swap, variation)      |
| The steps of the two sauces and of the peas        | agent 1 | agent 2 (the pages read in both languages; characters of all 147 files) |
| The German review brought up to date               | agent 1 | agent 2 (123 of 126 dish rows match, the three notes true)              |
| The dish page reading a lost origin like the lists | agent 1 | nobody but its test                                                     |

**What the checks found, and where it was fixed.**

- _The lead's brief had the defect the wrong way round_ (it said the
  kept frame should stand in its course). The builder found the
  designed place in the documents, the reviewer confirmed it.
- _The fix lasted until the first edit:_ keep the tacos, open Edit,
  save with nothing changed, and they moved to "Main course". The
  editor built the next version from its form fields and dropped the
  origin. The editors now carry a record's `x-…` fields; a family
  already stored without its origin is read from the version that was
  kept, in the lists and on the dish page.
- _A teaching note that contradicted its step:_ the first fix gave the
  sauce blanche the technique of thickening with starch, whose note
  ("stir the starch smooth in a little cool liquid") was then shown
  after "work the butter and the flour into a paste". The format says
  a technique is a promise to teach and, in doubt, the plain action.
  Both sauces now carry the plain heat action; the peas, cited as the
  precedent, had the same misfit and were treated alike.
- _The German review's record had been reworded_ in two places instead
  of annotated; the sentences of 2026-11-21 are back, the notes beside
  them.
- _Found and left open:_ a kept copy is not judged like its shipped
  dish for 36 of 103 dishes (the builder's count; the reviewer
  confirmed the cause on four that are no frames: a component slot
  without an amount). Now that copy and frame stand side by side it
  shows. It is the first item of what is left in Culina's handover.

**Test counts** (each agent's own run): `npm run check:culina` passes
with 1279 engine, 1266 app (1267 after the last fix) and 25 native
tests; Culina's e2e passes with 2191 checks, run alone. Each fix has a
check seen failing without it, named in Culina's log; the test that
"Dishes like this" shows nothing for a kept frame passes with and
without the fix and proves nothing about it.

**What nobody verified.** The last fix by a second reader. An import of
an exported notebook holding a kept frame. A real notebook on a device,
the native app, a cook's reading of the three steps; nothing was
cooked. The count of 36 was not recounted. For the owner: a kept frame
the cook rebuilt entirely still stands under "Put together".

## 2026-11-24: the offer on a dish's page to put what it lacks on the shopping list

Two agents under one lead, both on the second-largest model. One built
the screen of Culina's hand-over to Emptio (roadmap goal 11, second
step): the offer under the ingredients, the confirmation, the message
with Undo and the link, the second bundle loaded on demand, the site
check that goes through both apps. The other, which wrote none of it
and was given the task and the staged diff but not the builder's
reasoning, used it in the site build as a cook would, compared every
sentence with the store, and ran the suites. The builder fixed what was
found; the reviewer drove it a second time and found more; the fixes to
that second round were read by nobody else.

| Part                                             | Done by | Checked by                                                              |
| ------------------------------------------------ | ------- | ----------------------------------------------------------------------- |
| The offer, the confirmation, the message, Undo   | agent 1 | agent 2, in a browser at 360 px and wide, English and German, twice     |
| What each sentence says against what was written | agent 1 | agent 2, the store read after every step                                |
| Emptio showing what Culina wrote                 | agent 1 | agent 2 (names, amounts, categories, origin; tick, edit, remove, Undo)  |
| The second bundle, the build id                  | agent 1 | agent 2 (offline, a swapped module, a source change changes the id)     |
| The bundle check not weakened                    | agent 1 | agent 2 (the usual items put into the main bundle in a copy: both fail) |
| Emptio's native entry page naming the app        | agent 1 | agent 2 (its test fails on the old source); nobody on a screen          |
| The fixes to the second round                    | agent 1 | nobody but the checks                                                   |

**What the checks found, and where it was fixed.**

- _The first tap did nothing_ on a dish reached inside the app (another
  dish by a link, Back): the state of the hand-over was cleared by a
  listener that ran after the router had drawn the page. The builder's
  browser check missed it because it changed the sauce first, which
  redraws. The state now lives for one screen shown by the shell; the
  checks reach the dish by the app's own ways and tap once.
- _Undo said things that were not so:_ an entry removed in Emptio was
  "left on the list"; a line that had joined another dish's entry was
  "taken back" though the entry stays; after two hand-overs of one
  frame with different sauces "back as before" was said of an entry
  that was gone. Undo now tells four cases apart and says of each entry
  what finally became of it.
- _A second hand-over silently took the first one's Undo;_ one that
  writes nothing now keeps it, and Undo takes back all of the page's.
- _The message:_ "the list keeps the first amount" was false after an
  edit in Emptio; a singular verb stood with plural names ("Tomaten
  bleibt"); sixteen sentences were announced at once. Now one sentence,
  the differing lines in a plain list below, no verb that must agree.
- _The offer after a hand-over_ went on offering the same lines, then
  (first fix) counted lines as on the list that Undo had found removed
  or bought, and lost its button when all lines were handed, so other
  portions could not be handed. It now counts what this page handed at
  the amount needed now, less what Undo learned.
- _A module that cannot be loaded_ left a dead button; the cook is told.
  The two bundles carry one build id, and a mismatch after an update
  asks to reload.

**Test counts** (builder's run after the last fixes; the reviewer's own
runs after the first round gave the same parts with Culina's app at
1257 and e2e 2181): `npm run check` passes: Culina 1279 / 1259 / 25,
Emptio 23 / 66 / 4, list 45, host 259, the others unchanged. Culina's
e2e 2187, the site e2e 46; Emptio's e2e 318 (before the last fixes,
which touch no Emptio file).

**What nobody verified.** The fixes to the second round by a second
reader. A screen reader, a real phone, the link to Emptio from the
installed app, a real update of the service worker with a page open, a
full disk. The way from "Dishes like this" and a list beside the page
were not driven. The native apps on a screen. The offer counts only
what this page handed: a later visit offers again, and a tick in Emptio
while the page stays open is not seen (both documented, the first asked
of the owner). Own dishes get no offer; with an empty stock there is
none.

## 2026-11-24: the shopping list's format becomes a shared package, and Culina can write the list

Three agents under one lead, all on the second-largest model. One only
read and wrote the plan (roadmap goal 11 of Culina: hand the
ingredients a dish lacks to Emptio). One built its first step: the
list's record format and the rules two apps need moved from Emptio into
a new pure package (`packages/list`, the name provisional), and Culina
learned to work out what a dish lacks and to write it on the list, with
Undo, without a screen yet. The third, which wrote none of it and was
given the task and the staged diff but not the builder's reasoning,
checked it; the builder fixed what was found; the same reviewer read
the fixes a second time; three last small fixes after that were read by
nobody else.

| Part                                              | Done by | Checked by                                                                     |
| ------------------------------------------------- | ------- | ------------------------------------------------------------------------------ |
| The plan                                          | agent 1 | agent 2 against the code while building; the lead                              |
| The move into `packages/list`, Emptio unchanged   | agent 2 | agent 3 (moved files compared byte by byte, Emptio's e2e against the old code) |
| The package's purity, the boundaries check, CI    | agent 2 | agent 3 (forbidden imports tried in a copy)                                    |
| What a dish lacks, the amounts written            | agent 2 | agent 3, its own script over every shipped dish, English and German            |
| The hand-over and its Undo, Culina syncing `list` | agent 2 | agent 3 (traced; eight breaks of the code in a copy, seven caught by a test)   |
| The change to hospes (status per collection)      | agent 2 | agent 3, second pass (every caller traced)                                     |
| The optional `dish` key on a recipe origin        | agent 2 | agent 3, second pass (the old Emptio run on such an entry)                     |
| The last three small fixes                        | agent 2 | nobody but the checks                                                          |

**What the checks found, and where it was fixed.**

- _A false claim:_ code and documents said Culina writes the list
  "Emptio shows". Each app keeps its own choice of space; with two
  spaces they can differ. The claim is gone, the result names the
  space, the gap is a row in the orderings and a question to the owner.
- _The stock's status would have gone wrong on every device:_ once
  Culina synced `list` beside `stock`, a stock in step read "never
  synced" until the list had been synced once, and an unreadable list
  file made the stock read "failed". Traced by the reviewer, then
  reproduced by the builder in two tests. hospes now answers per
  collection when asked for one (without the argument as before, so
  Mixtura, Emptio and Household see what they saw); Culina's stock
  asks for the stock alone.
- _Amounts no shopper can use:_ "Salz 29.573529563 ml", "Zwiebeln
  0.6666666667 count". The amount is now written as the dish page
  shows it ("Salz: 3 TL", "Eier: 2 Stück"), pieces rounded up.
- _"Already on the list" hung on the dish's name_ in the cook's
  language: the same dish in English then German was handed twice, and
  two dishes of one name were taken for one, the second's lines
  skipped without a word. A recipe origin now carries an optional
  `dish` key; old readers keep it and ignore it.
- _Orderings missing or wrong:_ an Undo wins over a tick from another
  device that had not yet arrived (the tick is lost; pinned as it is);
  the row on a page closing right after a hand-over said the write is
  kept, the host's table says it can be lost (now: not handled).
- _Smaller:_ a guard no test pinned and that could never matter was
  removed; an empty name was reported as "already"; two wrong
  sentences in the rules; "1 pcs".

**Test counts** (builder and reviewer, each their own run, after the
fixes of the first pass): `npm run check` passes for every part: list
45, host 259, model 638, gjs 17, Culina 1278 / 1236 / 25 (app 1239
after the last fixes), Emptio 23 / 64 / 2 (15 engine tests moved to the
list package), Mixtura 1677 / 499 / 13, Household 72. E2e, one after
the other: Emptio 318 (the same 318 lines as on the code before),
Culina 2119, the site 39, Household 756, Mixtura 1988. Mixtura's slow
suite had one timeout in the reviewer's run (waiting for
`import-preview` in `editor.mjs`) that passed on two reruns; its cause
was not looked for.

**What nobody verified.** Anything in a browser by eye: there is no
screen yet, and Emptio was never seen showing an entry Culina wrote.
Real IndexedDB, two real tabs, a page closing mid-write. The native
apps (no gjs here): Culina's native app now syncs `list` too, by the
shared code alone. Not handled and said so in the package's
orderings: two spaces; Culina's and Emptio's cycles on `list` at once
in two tabs; a hand-over lost when the page closes; the same frame
handed again with another filling adds to the list rather than
replacing; the two weaknesses of rule 5 (equal amounts dropped on
join, a typed name never joins a catalogue entry), pinned as they are.

## 2026-11-24: the day a dish was cooked, and "Not cooked for long" in Culina

Two agents under one lead, both on the second-largest model. One built
the day an own dish was last cooked (a new store kind, the export
format 4, the order in Cook, the tests and documents). The other,
which wrote none of it and was given the task and the staged diff but
not the builder's reasoning, traced the store upgrade and the import,
drove the app in a browser with a set time zone, and ran the suites.
The builder fixed what was found, and the same reviewer read and drove
the fixes a second time.

| Part                                                     | Done by | Checked by                                                             |
| -------------------------------------------------------- | ------- | ---------------------------------------------------------------------- |
| The record, the store layout 5, export format 4          | agent 1 | agent 2 (traced; the tests on a fake IndexedDB)                        |
| Setting and clearing the day, the places that show it    | agent 1 | agent 2, in a browser at 360 and 1000 px, English and German           |
| The order "Not cooked for long"                          | agent 1 | agent 2, also with no dated dish                                       |
| The fixes (local day, the list beside the page, orphans) | agent 1 | agent 2, second pass: the import code traced, the browser driven again |
| The native app reading the kept order                    | agent 1 | agent 2, by the code and its test; nobody on a screen                  |

**What the checks found, and where it was fixed.**

- _The wrong calendar day:_ the day was the UTC day. In Berlin at 00:30
  on 25 November "Cooked today" kept and showed the 24th. The first
  version documented this as not changed; for a feature whose whole
  content is the day it is a defect. The cooked day is now the device's
  local day, pinned for Berlin after midnight and New York before it.
  The other dates of the notebook are still UTC days, listed as open.
- _The list beside the page went stale_ from 720 px: no day after
  "Cooked today", the old day after "Clear the date". The row now
  changes at once, the list does not move, the focus stays on the
  status line.
- _A day could outlive its dish:_ "replace everything" with an older
  file removed dishes and left their days, which the next export
  carried; a merge took a day for a dish nobody has; cooking a dish
  that another tab deleted wrote one. A day without a living dish is
  now left out of the export, not kept by a replace, not taken by a
  merge and not written; Undo brings days back. The second pass traced
  that the rule cannot drop the day of a living dish nor touch another
  kind.
- _Smaller:_ Back and Finish again wrote the same day anew; an import
  accepted 30 February; with no dated dish the order gave a flat list
  without a word (it now has one plain sentence); some new texts were
  stiff.
- _Not fixed, documented:_ the store row keeps the instant of the last
  write (`updatedAt`), which the store's rule on newer writes needs; it
  is neither exported nor shown, and the owner is asked. That the cook
  screen tells the cook when the store refuses the day is not pinned.
  An older leak of a blocked database connection is listed as open.

**Test counts** (each agent's own run, after the fixes): `npm run
check:culina` passes with 1266 engine, 1195 app and 25 native tests;
Culina's e2e passes with 2119 checks, run alone. The builder ran the
new tests on the version before the fixes: 8 unit tests and 4 browser
checks fail there; the reviewer confirmed three of them by reading the
old code, not by running.

**What nobody verified.** A real device's clock and time zone (both
injected), a real change of summer time, a real IndexedDB for the
upgrade (the tests use a fake), two real tabs, import and replace
driven in a browser, a screen reader, a real phone, the native app on a
screen. Whether the import summary counts a day that the merge then
drops. A merge file that brings a dish and its day together is not
tested, only traced. A dish whose first version is missing (only
possible in a hand-made file) cannot be given a day.

## 2026-11-24: three more cited recipes of Culina can be kept

Three agents under two leads, all on the second-largest model. A first
agent began naming catalogue foods for the `wanted` lines of the cited
recipes and was stopped with its lead's session, tests red (branch
`ccr-f78f311f-wn58vn-wip-catalogue`). A second continued from that
work, checked each of its mappings against the USDA description, took
two back, and wrote the tests and the documents. A third, which wrote
none of it and was given the task and the staged diff, checked it; the
second then fixed what was found. Those fixes, all in documents and the
order of keys in one file, were not read by another agent.

| Part                                                | Done by        | Checked by                                                              |
| --------------------------------------------------- | -------------- | ----------------------------------------------------------------------- |
| The mappings (salt pork, a spirit, the stock group) | agents 1 and 2 | agent 3, against the USDA descriptions and the recipes' source notes    |
| Recipe files: only `wanted` became a reference      | agents 1 and 2 | agent 3, with a script comparing every field before and after           |
| The catalogue and the FlavorDB links rebuilt        | agent 2        | agent 3, rebuilt byte for byte; entry by entry only what follows        |
| The names left `wanted`                             | agent 2        | agent 3, its own search of the USDA data for 14 of them                 |
| The tests and the pinned counts                     | agent 2        | agent 3 (the new test run on the content before; every count recounted) |
| The fixes to the documents                          | agent 2        | nobody but the checks and the lead's reading of the report              |

**What the checks found, and where it was fixed.**

- _Agent 2 on agent 1's work:_ cacio pointed at the cheese group, which
  holds cottage and cream cheese, and the chocolate of 1894 at a modern
  dark chocolate. Both were taken back and stay `wanted`, as earlier
  judgements said.
- _A section made false by the change:_ "What the catalogue does not
  have" still said no cured pork and no beverages. Recounted and
  rewritten.
- _A reversal argued with a wrong reason:_ the documents said the
  earlier judgement on meat broth was made when the catalogue had no
  stock; the record shows it knew both stock rows. The reversal stands
  on its real argument (a group of exactly the two meat stocks names no
  animal either, as the beef group names no cut) and is now said to be
  a reversal.
- _Smaller:_ the reason for leaving shelled fresh beans `wanted` named
  too few of the dataset's beans; why fresh pork belly was not taken
  for carnesecca (it is unsalted) was not said; keys of the own German
  names were out of order; the handover still listed the work as left.
- _Against its brief,_ agent 2 was told by the lead to commit in its
  worktree; the permission check refused that, and the lead committed
  after the review, as the way of working says.

**Test counts** (agents 2 and 3, each its own run): `npm run
check:culina` passes with 1254 engine, 1154 app and 24 native tests.
Culina's e2e passed with 2064 checks for agent 2, before the fixes to
the documents; agent 3 ran none, the change touches no code. The new
test that names the 18 recipes fails on the content before (114, not
117, can be kept); the test that keeping refuses exactly those passes
before and after and proves only that list and keeping agree. The
characters of all 135 dishes are unchanged (agents 2 and 3, each its
own comparison).

**What nobody verified.** The original texts of Artusi and Gouffé
(archive.org could not be reached; the source notes in the files were
relied on). That US salt pork, 80 % fat, is close enough to Artusi's
salted belly for the nutrition of the two dishes that count it. That a
cook agrees with a generic 40 % spirit for acquavite. Whether kidney
suet should join the catalogue is left to the owner. Nothing was
cooked.

## 2026-11-24: the browser check of "Dishes like this" read the page it left

Two agents under one lead, both on the second-largest model. Pull
request 11's `culina-e2e` failed in CI with one check in English and
German ("a row opens that dish, whose page names the gratin back") that
had passed where it was written. One agent reproduced it, found the
cause and changed the check. The other, which wrote none of it and was
given the task and the diff but not the first agent's reasoning,
reproduced the failure from the commit before, recorded what the page
shows after the tap, and judged whether an app defect was being covered.

| Part                                     | Done by | Checked by                                                |
| ---------------------------------------- | ------- | --------------------------------------------------------- |
| The cause, reproduced                    | agent 1 | agent 2, with its own recording of the page after the tap |
| The check waits for the new page's title | agent 1 | agent 2 (cannot pass on the page left, in both languages) |
| That the app needs no change             | agent 1 | agent 2, from its own measurement                         |

**What the checks found, and where it was fixed.**

- _The check, not the app:_ Chromium changes the address before it
  fires `hashchange`, on which the app routes; for one painted frame the
  page being left is still shown under the new address. The check
  waited for the address and for a "Dishes like this" section, which the
  page left has too, and read that one. Both agents found the new page
  drawn in one task with nothing stale after it, no jump and no swapped
  tap target. The check now waits for the heading of the dish it opened
  (and, for the kept copy, for its version line), as a reader would.
  This is the one case the rule "the app is fixed, never the check bent"
  allows: the check read a page nobody is shown as the new one.
- _The numbers differ:_ agent 1 saw the old check fail in 7 of 14 runs,
  agent 2 in 18 of 24 language runs; with the change 18 of 18 and 12 of
  12 passed. The guess of the handover (a slower machine) was wrong:
  under 4x CPU throttling agent 1 saw no failure in 12 runs.
- _The same wait elsewhere, not failing and not changed:_ agent 2 named
  `e2e/dish-swap.mjs` (a heading both pages have), `e2e/versions.mjs`
  (a link both pages have) and three checks that prove only the
  address. They are listed in Culina's log.

**Test counts** (each agent's own run): `npm run check:culina` passes
with 1254 engine, 1152 app and 24 native tests; Culina's e2e passes with
2064 checks, run alone.

**What nobody verified.** The CI runner itself, before the push. The
4x-throttling numbers by the second agent. That the kept-copy step ever
read the wrong page (there both pages show the same rows, so the old
check could not have told).

## 2026-11-24: "Dishes like this" in Culina, and the character "uncooked"

Two agents under one lead, both on the second-largest model. One built
the section and its measure and counted whether a dish's total time
could be shown honestly (it could not, and was not built). The other,
which wrote none of it, computed every pair the measure gives on the
real content and read them as a cook would, traced the page's code, and
counted the times again. The builder then fixed what was found; those
fixes were not read by a second agent.

| Part                                            | Done by | Checked by                                                         |
| ----------------------------------------------- | ------- | ------------------------------------------------------------------ |
| The measure, the section, the tests             | agent 1 | agent 2 (all 29 pairs, the code, a browser at 360 px)              |
| The count for a total time, and not building it | agent 1 | agent 2, with its own count (22 of 121 both times)                 |
| The fixes, among them the rule of "uncooked"    | agent 1 | nobody but the tests, the e2e and the lead's reading of the report |

**What the checks found, and where it was fixed.**

- _Weak matches shown, some first:_ the dal and the tacos shared only
  how they are seasoned (tomatoey, garlicky, lemony) and scored 1.00. A
  match now needs one shared character that is no seasoning.
- _A frame matched with the recipe it is made of_ (the curry and its
  plate): the same dish. A frame and any of its parts never match.
- _"Uncooked" said of 20 cooked dishes_ (pizza, tacos, köfte, the
  pancakes): the rule looked for heat among a step's techniques and did
  not see heat written as a plain action. The measure had worked around
  it; the rule itself is fixed (the facts carry the actions, the rule
  names the heat actions), seven dishes carry it rightly, and the
  measure counts it again. Two cited sauces whose heat is only in a
  step's words keep it wrongly and are named in the document.
- _An own dish with a course word the app does not know_ was compared
  with no dish; it takes the course the lists know.
- _Every dish page rebuilt all list entries_ because the names were
  loaded into a new map each time; the map keeps its identity.
- _A count pinned by hand_ ("27 of 121") became invariants over every
  dish plus named pairs.
- _The builder, against its brief,_ used `git stash` once to put an old
  file back for a test run; the tree was restored and nothing was lost.

**Test counts** (the agent's runs): `npm run check:culina` passes with
1254 engine, 1152 app and 24 native tests; Culina's e2e passes with 2064
checks, run alone. 21 of the 121 dishes show the section.

**What nobody verified.** What a cook thinks of the 21. The fixes by a
second reader. A notebook with real own dishes. The native app, whose
filter loses "uncooked" on the 20 dishes through the shared rule.

## 2026-11-24: Culina's list judges a frame by the chosen filling

Two agents under one lead, both on the second-largest model. One made
the lists and the finder follow the cook's choice of filling (web and
the native session); the other, which wrote none of it, read the code,
put the old files back to see the new tests fail, and looked at the
frames' names. The lead changed five names on its finding.

| Part                                        | Done by | Checked by                                                               |
| ------------------------------------------- | ------- | ------------------------------------------------------------------------ |
| The list, the finder and the native session | agent 1 | agent 2 (traced every cache and consumer, ran the tests on the old code) |
| Five frame names, the rule in the format    | lead    | nobody but `check:culina` and the e2e                                    |

**What the checks found, and where it was fixed.**

- _Nothing that had to be fixed in the code._ Every cache rebuilds on a
  change of language or catalogue, every place that must see each
  alternative (Keep, the Components list) still reads the full base,
  and the new tests fail with the old files.
- _A name that contradicts the list:_ with the omelette chosen, the
  "Japanese set meal with rice, salmon and cucumber salad" stood under
  "Without meat and fish". Five frames named a part of a slot with
  alternatives; their names now name only what stays, and the format
  has the rule.
- _Written down, not changed:_ on a dish page the bottom navigation
  marks the Notebook, not Cook, also for a dish opened from Cook (a
  decision of 2026-11-22 in the router, noticed again today); the
  native filter's list of characters is built once (no choice changes
  it on today's content); the random pick's "nothing found" stays until
  the next roll after a choice, as after a change of stock.

**Test counts**: `npm run check:culina` passes with 1253 engine, 1124
app and 24 native tests; Culina's e2e passes with 2037 checks, run by
the lead after the names changed.

**What nobody verified.** The native pages on a screen. A reload in a
browser after a choice. Firefox and Safari.

## 2026-11-24: the place on the way back in Culina

Two agents under one lead, both on the second-largest model. One built
the shell's rule (a screen reached again through the history stands
where it was left, with the focus on the link it was left by), having
written the browser check first and run it on the unchanged code. The
other, which wrote none of it, read the code and drove the built app at
360 and 1000 px. The builder then fixed what the review found. The
fixes were not read by a second agent.

| Part                                        | Done by | Checked by                                                         |
| ------------------------------------------- | ------- | ------------------------------------------------------------------ |
| The rule in the shell, the checks, the docs | agent 1 | agent 2 (read the code, probed back, forward, reload, two widths)  |
| The fixes after the review                  | agent 1 | nobody but the tests, the e2e and the lead's reading of the report |

**What the checks found, and where it was fixed.**

- _Forward after back restored the wrong places:_ the browser applied
  its own saved scroll before the app's route change, so the shell
  recorded a wrong place for the screen being left (the dish at the
  list's scroll, then the list at the dish's). No check covered forward.
  The shell now restores scroll itself (`history.scrollRestoration` is
  manual) and three new browser checks cover back, forward and back
  again; they failed on the first version.
- _A link that does not navigate counted as "the link it was left by"_
  (a source link opened in a new tab). Only a plain click on a route of
  the app counts now.
- _After leaving by the navigation, back focused a heading far above
  the screen._ The focus goes to what is in view.
- _A check that could not tell a restore from a centring:_ the row had
  been scrolled to the middle and the tolerance was 4 px, the distance
  between the two. The row is placed off the middle and the tolerance
  is 1 px.
- _The builder's own find:_ the dish screen and Cook's list draw again
  once the catalogue is read, which dropped the restored focus; the
  shell keeps it for a second or until the next key or tap.

**Test counts** (the agent's runs): `npm run check:culina` passes with
1253 engine, 1120 app and 23 native tests; Culina's e2e passes with 2032
checks, run alone.

**What nobody verified.** Safari and Firefox, touch scrolling, a screen
reader, a real phone. The fixes by a second reader, among them the
second for which the shell holds the focus against a redraw. The
layout from 720 px has no browser check; the reviewer looked at it.

## 2026-11-24: a rice bowl and a soup frame for Culina, six recipes for them

Two agents under one lead, both on the second-largest model. One built
the two frames and wrote the six recipes they needed; the other, which
wrote none of it, read the six recipes a second time and reviewed the
frames, the changed tests and the documents. The lead committed, made
the review's small changes and wrote this entry.

| Part                                                            | Done by       | Checked by                                                |
| --------------------------------------------------------------- | ------------- | --------------------------------------------------------- |
| Six recipes (tofu, spinach, edamame, broth, dumplings, custard) | agent 1       | agent 2, as second reader                                 |
| The two frame files, the tests brought to the content           | agent 1       | agent 2, by reading; agent 1 saw both frames in a browser |
| The reader's corrections, the note of the bowl                  | agent 2, lead | nobody but the validator and `check:culina`               |

**What the checks found, and where it was fixed.**

- _Recipes:_ the sesame dressing leaned salty (sugar 2 tsp to 1 tbsp);
  12 dumplings from 200 g of dough are shaped with tablespoons, not
  teaspoons; 600 g of tofu does not fit one pan with room between the
  slices (two batches).
- _A frame's note against its parts:_ the bowl poured teriyaki over the
  salt-grilled salmon and over a stir-fry that has its own sauce. The
  note puts the sauce on the tofu and on the table for the others.
- _Seen in a browser by the builder:_ line notes that named a quantity
  ("about two blocks") were wrong at two portions; the quantities left
  the notes.
- _A control that lost its ground:_ "one group left is one flat list"
  used the filter Soup, which now leaves two groups because the soup
  frame stands with the frames. The control uses Dessert, and a new
  assertion pins the two groups under Soup. The reviewer read this as
  the documented rule, not as a check bent.
- _Documents that said the recipes were unread_ after they had been
  read: brought up to date with the reading.
- _Left as they are, on the reviewer's doubt:_ the dumplings and the
  custard have the course "side" and stand among Cook's side dishes;
  the bowl's cuisine is "us".

**Test counts**: `npm run check` passes from the root after the
reading (Culina: 1253 engine, 1111 app, 23 native tests); Culina's e2e
passed with 2017 checks before the reading, which changed texts and
one amount and no count.

**What nobody verified.** Anything cooked. The bowl with each of its
choices on a plate. The e2e after the reader's changes. The native app
on a screen.

## 2026-11-24: Cook in groups, folded choices, the native app's choice of filling

Six agents under one lead, the implementers and reviewers on the
second-largest model. Each of three changes was built by one agent and
then read by another that had not written it and was given the diff
and the task, not the builder's conclusions; the builder fixed what
the reviewer found. The lead wrote the briefs, read the reports,
committed and wrote this entry; it changed one style rule itself.

| Part                                                   | Done by                 | Checked by                                                         |
| ------------------------------------------------------ | ----------------------- | ------------------------------------------------------------------ |
| Cook's list in groups (web)                            | agent 1                 | agent 2 (read the code, ran a subset of the e2e, looked at 360 px) |
| The random pick and the editor: choices in folds (web) | agent 3                 | agent 4 (read the code, drove the built app)                       |
| Native app: a frame as cooked, the choice, the groups  | agent 5                 | agent 6 (read the code; nobody could run GTK)                      |
| The fixes after each review                            | the builder of the part | the lead read the reports; the tests and the e2e                   |

**What the checks found, and where it was fixed.**

- _A narrowing the screen no longer named:_ after the choices were
  folded, the roll per role was still judged by the filter's character
  and "without meat and fish", which stood in the other section's closed
  fold; the roles' summary named only the roles. The summary and the
  note above "Roll" now name them. Found by reading the code, with the
  steps to see it.
- _A defect already on main:_ the native dish page and cook page read
  the full base, so a frame's alternative (the guacamole of the burrito)
  stood among its parts and steps. Found by the builder, who had been
  told to look; fixed in the page's source of the dish.
- _Focus lost in the native app_ after a choice and after the portions'
  buttons (the redraw unparents the focused widget); the widget takes it
  back. Inferred from GTK's rules, seen by nobody.
- _An invalid choice overwrote a valid one_ in `chooseFilling`, against
  its own comment; neither app could reach it yet. Fixed in the function.
- _The step reached while cooking_ pointed into another method after a
  change of filling; it is set to 0.
- _Two changelog fragments contradicted each other._
- _A browser check that passed by construction_ ("opening the filter
  does not move the result": the fold is below the result) was removed.
- _A third style of group heading_ beside two existing ones; the lead
  gave the new headings the existing size.
- _Not fixed, written down:_ the way back from a dish lands at the top
  of the list, not at the row (the shared shell scrolls every screen to
  the top); a frame kept in the notebook stands in its course, not under
  "Put together"; Cook's list judges a frame by its shipped filling;
  `scripts/interact.mjs` of the native app clicks coordinates of the
  flat list and must be set up again on a desktop
  ([native app](../apps/culina/docs/native-linux.md)).

**Test counts** (the agents' runs, the lead ran `check:culina` once
between): `npm run check:culina` passes with 1253 engine, 1097 app and
23 native tests; Culina's e2e passes with 2015 checks, run alone.

**What nobody verified.** Anything of the native app on a screen: no
display and no `gjs` in the container. A screen reader on the group
headings and the folds. A real phone. Whether the order of the groups
(main course, soup, starter, side, ...) suits a cook.

## 2026-11-24: a choice of filling in Culina's frames, five recipes for three more

Two agents under one lead. One agent on a smaller model wrote five
recipes for the new frames; a second, which wrote none of them, read
them. The lead built the choice of filling (two functions of the engine,
the choice on the dish screen), wrote the frame files and the tests.

| Part                                                       | Done by      | Checked by                                   |
| ---------------------------------------------------------- | ------------ | -------------------------------------------- |
| Five recipes (ramen broth, eggs, stir-fry, risotto, crema) | one agent    | a second agent, as second reader             |
| The reader's two corrections                               | second agent | nobody but the validator and the lead's runs |
| `chooseAlternative`, `withoutAlternatives`, the choice     | lead         | nobody but the tests and the e2e             |
| Eleven frame files, four more kitchen names                | lead         | nobody but the tests; the names by nobody    |

**What the checks found, and where it was fixed.**

- _Too salty:_ the risotto's added salt, with ready-made broth, salted
  butter and Parmesan; 0.5 to 0.25 tsp.
- _A stand-in that was not needed:_ the lime cream used reduced-fat sour
  cream because only that row had a kitchen name; the reader put the
  plain sour cream in, and the lead gave it its name.
- _Frames' ingredients without a kitchen name:_ the pizza's mozzarella
  and the ramen's noodles; the test read the recipes only and now reads
  the frames too.
- _The lead's own slip:_ the browser check of the source section asked
  for the chicken after the beans had been chosen. The section names the
  parts of the dish as chosen, which is right; the check follows it and
  a control asks that the chicken is gone.

**Test counts** (the lead's runs): `npm run check:culina` passes with
1253 engine, 1083 app and 19 native tests; Culina's e2e passes with 1974
checks, run alone.

**What nobody verified.** Any of the five recipes or eleven frames
cooked; the quick ramen broth and the egg noodles in place of ramen
noodles are the app's own compromises and say so. The choice with a
keyboard or a screen reader beyond the focus check. The native app.

## 2026-11-24: water, kitchen names and frames in Culina

Three agents under one lead. The lead (the largest model) made water a
catalogue ingredient, built the kitchen names' mechanism and the frames.
One agent on a smaller model wrote the 169 kitchen names; a second
brought the browser checks to the names the app now shows.

| Part                                              | Done by        | Checked by                                                         |
| ------------------------------------------------- | -------------- | ------------------------------------------------------------------ |
| Water in the catalogue, 74 recipe lines, the role | lead           | nobody but the tests (`test/water-line.test.ts` with its controls) |
| 169 kitchen names, English and German             | one agent      | the lead, every name against the catalogue's name; five changed    |
| The browser checks brought to the shown names     | a second agent | the lead read the diff; the full e2e run                           |
| Frames: composer, eight frame files, the views    | lead           | nobody but the tests, the e2e and one look at a frame in a browser |

**What the checks found, and where it was fixed.**

- _Counting water changed what the app says of 13 dishes_ (the cocido
  "light" for the water it boils in), found by an existing test of the
  characters; water is left out of the facts (the character table's
  `notCounted`), not the test changed.
- _Two browser checks waited for a sentence that no longer comes_ ("the
  notebook does not know Water"): they now open a component that lacks
  orange-flower water. The app's change was the intended one.
- _Kitchen names:_ "Blattspinat" for spinach, "Speck" for US bacon,
  "spearmint" where a cook says mint, "Fresh eggs" changed by the lead.
- _A check became stricter:_ "Instead of Salt" matched "Instead of
  Salted butter" by its beginning; it is exact now.
- _An alternative shown as a part of the dish:_ the lead's first tacos
  had the refried beans as an alternative of the chicken, and the dish
  screen in a browser listed the beans among the ingredients. The views
  of a shipped dish were not changed in this work; the frames name one
  recipe per slot, a test pins that, and the format says why.
- _The lead's own slip:_ a control in the new browser check asked that
  the tacos' source section not name the beans; the frame's note names
  them on purpose. The control asks for another recipe now.

**Test counts** (the lead's runs): `npm run check:culina` passes with
1253 engine, 1069 app and 19 native tests; Culina's e2e passes with 1970
checks, run alone.

**What nobody verified.** That a cook would write each kitchen name so.
That the parts of a frame go together on a plate, or its note's order of
work: nobody cooked one. A frame in the native app on a desktop. A real
phone.

## 2026-11-24: 56 own recipes for Culina, and 48 foods for its catalogue (pull request 5 of nexumia-de/domus)

Seventeen agents over two sessions, under two leads. The first session
(2026-11-23) had five writers write 40 recipes from their own knowledge
and one agent propose 48 foods; it stopped before anything was read
([handover](../apps/culina/docs/handover-2026-11-23.md)). The second
session's lead (the largest model) checked and built the catalogue,
and delegated to smaller models: five writers, by cuisine, repaired the
recipes bent by gaps of the catalogue and wrote 16 new ones (the first
three were cut off by a usage limit after their files were written; the
other two were started again), and six second readers, none of them a
writer of the files it read, read all 56.

| Part                                                         | Done by                            | Checked by                                                                            |
| ------------------------------------------------------------ | ---------------------------------- | ------------------------------------------------------------------------------------- |
| The list of 48 foods (ids, portion modifiers)                | one agent of the first session     | the second lead, each id, description and portion in the downloaded SR Legacy 2018-04 |
| 40 German names, 17 link corrections, the meat-and-fish list | second lead                        | nobody but the tests                                                                  |
| 40 recipes of the first session                              | five writers of the first session  | the six second readers                                                                |
| The repairs of the bent recipes, 16 new recipes              | five writers of the second session | the six second readers (another agent than the writer in every case)                  |
| The readers' corrections in 13 files                         | the second readers                 | nobody but the per-file validator and the lead's runs                                 |
| The pinned tests, the documents, the commits                 | second lead                        | nobody but `check:culina` and Culina's e2e                                            |

**What the checks found, and where it was fixed** (in the recipe files
unless said otherwise).

- _Too little or too much water:_ bulgur pilaf 600 to 750 ml, basmati
  500 to 450 ml, the chickpeas 750 to 1500 ml (soaked, then cooked in
  fresh water), pizza dough 300 to 325 ml.
- _Food safety:_ the dried pinto beans were simmered without a hard
  boil; they now boil hard for ten minutes first.
- _A false claim:_ the miso soup was marked vegetarian; dashi is made
  with dried bonito.
- _Proportions:_ three eggs in 400 ml of quiche filling, now four; the
  sweet chilli sauce too sour and thin (vinegar 120 to 80 ml, water 60
  to 100 ml, sugar 100 to 150 g); the stir-fry sauce too salty (soy
  sauce 3 to 2 tbsp, oyster sauce 2 to 1.5 tbsp).
- _Salt:_ ratatouille, basmati rice, the pulled chicken's sauce and the
  pasta water of the macaroni were under-salted.
- _Order:_ the oven for the pizza was switched on after a rest of 15
  minutes; it is heated first and the rest is 30 minutes.
- _Wording:_ "Ellenbogennudeln" became "Hörnchennudeln"; a note that
  Dijon is the usual mustard where the catalogue has yellow mustard
  only; a German note that said an ingredient "fehlt" tripped the test
  against judging words and was reworded by the lead.
- _The catalogue's own test caught the lead:_ the name scan for food of
  an animal found the fish sauce; the stocks, the oyster sauce and the
  Worcestershire sauce were not found by the old pattern and were added
  to the list and to the pattern by hand. The refreshed Wikidata
  snapshot names savoy cabbage, which the test against doubled names
  reported; the own name left the overlay.
- _A browser check that tested a name, not the thing:_ "no sauce base
  on Cook" looked for "Mayonnaise" anywhere in a row and failed on the
  coleslaw, "Krautsalat mit Mayonnaise", which is a dish. The check now
  asks whether a row's name begins with a sauce's name. The app was
  right; the check was wrong, and is said to be so here.

**Test counts** (the second lead's runs): `npm run check:culina` passes
with 1253 engine, 1045 app and 19 native tests. Culina's e2e passed on the
final content (1967 checks), run alone; a run beside `check:culina`
stopped in the navigation check with a timeout, as on 2026-11-23.

**What nobody verified.** Any recipe cooked: the second reading is one
model reading another model's recipe, and the readers' own doubts stand
unanswered (the quiche's pastry is not baked blind, the onion gravy is
thin, the teriyaki sauce is on the salty side, the patatas bravas use
red wine vinegar where sherry vinegar is usual). The German texts by a
native reader. The 40 German names of the new foods. Portion weights
against a scale. A real phone; the native app on a desktop.

## 2026-11-23: 20 shipped recipes for Culina's kit, and the research on pairing sources

Ten agents under one lead, all on the lead's model. Four writers, one
per country, each read the plain text of one scan and wrote six recipe
files. Four second readers, one per country and none of them a writer,
read each recipe again and corrected the file. One agent researched
sources of pairings and wrote nothing into the repository. The lead
chose what to drop, brought the pinned tests to the new content, wrote
the documents and committed.

| Part                                                                 | Done by            | Checked by                                                        |
| -------------------------------------------------------------------- | ------------------ | ----------------------------------------------------------------- |
| 24 recipe files (6 each: Davidis, Artusi, Gouffé, Muro)              | one writer each    | one second reader per country, in the printed page (the scan PDF) |
| The corrections in the 20 files that stayed                          | the second readers | nobody but the per-file validator and the lead's runs             |
| Dropping 4 files; the pinned tests, the documents                    | lead               | nobody but `check:culina` and Culina's e2e                        |
| [Sources of proven pairings](../apps/culina/docs/pairing-sources.md) | one research agent | nobody; the lead wrote the document from its report               |

**What the checks found, and where it was fixed** (all in the recipe
files).

- _Dropped on the second readers' verdict:_ koerniger-reis and
  sopas-de-ajo (no usable amounts in the source). _Dropped by the lead
  on the readers' stated weakness:_ patatas-guisadas (two readings put
  together, amounts ours) and zuppa-di-fagiuoli (no amount for the
  beans).
- _Steps too close to the source's sentences:_ four German (Davidis)
  steps, reworded.
- _A step the source does not have:_ the maître d'hôtel butter was put
  "on the hot food"; the source garnishes with it. Pasta "in salted
  water" in the Bolognese, where this recipe names no salt.
- _A technique whose note did not fit:_ `sweat` on leeks and on a
  soffritto that the sources let take colour; now the plain action.
- _Wrong words:_ "palmo" as a hand's breadth (a span); carnesecca as
  air-dried in German (the book's word list: salted pork belly); the
  10 g pincée called "Prise" in German, the book's word for 1 g;
  "Castilian" in a name where the verses mean something else.
- _Damaged print read right:_ every doubtful number (10 minutes, 15 g,
  125 g, 1 hecto, the recipe numbers 89 and 65, "Burro") was confirmed
  in the printed page; no amount was changed. The 30 g of salt in
  Gouffé's leek soup is what the book prints.
- _Found in print and entered:_ Artusi's glass ("un bicchiere ossia 3
  decilitri"), so the milk of the potato purée has an amount; a pan "of
  1 litre" in the sauce blanche that the machine text had lost.
- _A gap the second German reader closed after the lead's hint:_ its
  first pass saw no print (the image hosts were refused) and compared
  with a second machine-read edition; the French reader found the scan
  PDF reachable, and the German reader then read all five in print.
- _The lead's own slip:_ a test of the native app compared its list
  with a finder asked for every shipped file, sauces included; it had
  passed only because no sauce was makeable from that stock. Now both
  ask for dishes.

**Test counts** (the lead's runs): `npm run check:culina` passes with
1253 engine, 926 app and 19 native tests. Culina's e2e passed on the final
content (1963 checks); a first run stopped in the navigation check with
a timeout while the lead ran `check:culina` beside it, and that check
passed alone.

**What nobody verified.** Any recipe cooked. The German and English
texts by a native reader other than the agents. Whether the chosen
catalogue ingredients give sensible nutrition figures (the table was
pinned to what the app computes, not checked by hand). The four dropped
files against a second opinion. The research: no source was read by a
second agent, several hosts were refused, and the pairing lists were
judged by no cook.

## 2026-11-23: Culina's purpose and name, the new addresses, Mixtura's lost mark (pull request 3 of nexumia-de/domus)

Two sessions, one after the other; no agent read the other's part
against a source, so "checked by" names only the runs.

| Part                                                                                                                     | Done by        | Checked by                                                              |
| ------------------------------------------------------------------------------------------------------------------------ | -------------- | ----------------------------------------------------------------------- |
| The building kit decision, Culina's README, `AGENTS.md`, roadmap and index; the record of the begun move                 | first session  | nobody but its own `check:culina`; the second session did not review it |
| The addresses of this repository, the changelog fragments                                                                | second session | nobody but `npm run check` and CI                                       |
| The owner's answers in the decision, the name Cook's Workbench                                                           | second session | nobody but `npm run check`, Culina's e2e and CI                         |
| Mixtura's notes of stock changes (`src/stock/pending.ts`), their tests, the ordering row, three helper agents (CI reads) | second session | nobody but the runs below; the helpers only read CI and wrote nothing   |

**What the checks found, and where it was fixed.**

- _CI, Changelog:_ the address commit changed the three native packages
  without a fragment. Fragments added.
- _CI, `mixtura-e2e`, twice:_ `spec-stock.mjs` lost a mark on a reload.
  A defect of the app, not of the check: fixed in Mixtura with a note
  written with the change; the check was left as it was where it failed
  and got one more step.
- _A wrong first reading by the second session:_ it took the failure
  for the known ordering without reproducing it, and first wrote a
  browser step that passed on the old code too. Under CPU load the old
  code then failed in 2 of 12 runs and the fixed code in 0 of 16; the
  step's comment says what it does not prove.
- _The second session's own slip:_ it pushed the ordering table
  formatted from the root, which `host-check` refused; fixed in the
  next commit.

**Test counts** (second session's runs): `npm run check` from the root
passes; Mixtura's app has 499 tests (7 new). Culina's e2e passed once
in the session; of Mixtura's e2e only `spec-stock`, `subpath`,
`two-tabs`, `stock` and `csp` were run there.

**What nobody verified.** The first session's documents against the
owner's words. The native apps under the new name (not built in the
session). The name in app stores and trademark registers. The notes
with a real unload on a phone, and with two real tabs. Whether reports
from an app arrive in nexumia-de/domus.

## 2026-11-23: the classics that are bases become bases (issue 39, part 1)

A workflow ran one writer per file (17, high model) and, as each
finished, a different checker per file (17, mid model) that read the
change against the source text. The lead saved the five source texts
from archive.org once for all agents, read every checker's report,
fixed the data, merged and committed.

| Part                                                                    | Done by             | Checked by                                   |
| ----------------------------------------------------------------------- | ------------------- | -------------------------------------------- |
| `kind: "base"` and roles in 17 files; the milk of flan clásico (writer) | one writer per file | one different checker per file               |
| The fixes from the checks below; the dropped coffee alternative         | lead                | nobody but the validator and the lead's runs |
| The test naming the bases, the documents, this entry                    | lead                | nobody                                       |

**What the checks found, and where it was fixed.**

- _Defects in older data:_ the persons reason of `holl-sauce` named half
  a pound of butter, which the file rejects as unreadable; its
  teaspoon's `read` pointed at a removed unit; three Spanish files
  pointed at a file outside the repository. Fixed by the lead.
- _A transcription error, found by the writer:_ flan clásico had 0.5
  cuartillo of milk for the source's "un cuartillo"; now 1. The checker
  confirmed the source line.
- _Copied wording:_ one English step of the mayonnaise was the source's
  sentence; rewritten. Several English steps of the German classics
  follow the 1904 wording closely (doubts, not fixed: issue 33 writes
  them anew from Davidis 1849).
- _An alternative the rule does not allow yet:_ the coffee custard for
  crème caramel names coffee, which the catalogue lacks; dropped.
- _Open:_ the risotto keeps its judgements (water for broth) in the note,
  not in `settled`; the napfkuchen reads the source's "spices" as lemon
  and salt without saying so; the minestrone's check names an edition
  nobody could open here. All older than this step.

**Test counts** (lead's runs): `npm run check:culina` (engine 1239, app
864, native 19); browser checks 1910 ok. The new test "are marked as
bases" fails on the data before this step.

**What nobody verified.** The page images of the scans (the text is
machine-read; garbled fractions stay as the files record them). The
German texts by a native speaker.

## 2026-11-23: recipes from the user's own language model (issue 40)

One agent built it in its own worktree; a different agent (mid model)
reviewed it; the writer fixed the findings; the lead tried to confirm
the source of the German spoon sizes itself, merged, ran the checks and
committed.

| Part                                                                                                          | Done by | Checked by                                                                                 |
| ------------------------------------------------------------------------------------------------------------- | ------- | ------------------------------------------------------------------------------------------ |
| The import format (`recipe-import.schema.json`, `checkRecipes`), the prompt generated from it, paste and file | writer  | reviewer (strict; sloppy answers refused one sentence each; the prompt follows the schema) |
| Import into components and dishes, one transaction with Undo; reuse of the Cooklang step                      | writer  | reviewer (Cooklang import unchanged: its vectors, tests and browser checks pass)           |
| German unit words                                                                                             | writer  | reviewer and lead (the source could not be read: sizes dropped)                            |
| This entry                                                                                                    | lead    | nobody                                                                                     |

**What the checks found, and where it was fixed.**

- _A source nobody could read._ EL = 15 ml and TL = 5 ml rested on a
  sentence of a 1979 nursing textbook seen only as a search highlight of
  a lending item on archive.org. The reviewer could not open the text;
  the lead's search of archive.org found neither sentence. By the rule
  "nothing unread", the sizes were dropped: all six words (EL, TL, Prise,
  Msp., Becher, Päckchen) are kept as written and left open; the reasons
  and the blocked hosts are in `unit-words.json`. A size can be added
  later in that one file.
- _Unbounded input._ An error sentence carried a recipe title of any
  length, and a pasted answer had no size limit: names are cut at 40
  characters, an answer over 1,000,000 characters is refused before
  parsing; tests for both.
- _A fixture artefact._ "quince milk" in the screenshot came from the
  writer's own browser check, not the app's matching; the fixture now
  uses plain names.
- _Said nowhere._ The import screen says again that Cooklang can be
  pasted; behaviour.md says the recipe's source is kept only as text in
  version 1.

**Test counts** (lead's runs): `npm run check:culina` (engine 1239, app
863, native 19); browser checks under `LANG=C.UTF-8`: 1910 ok, none failed.

**What nobody verified.** What a real language model writes for the
prompt (no model was run). A readable source for the size of EL and TL.
The German by a native speaker. A phone.

## 2026-11-23: Cooklang sections become components of a dish (issue 41)

One agent built it in its own worktree; a different agent (mid model)
reviewed it; the writer fixed the findings; the lead merged and ran the
checks.

| Part                                                                                              | Done by | Checked by                                                                                                             |
| ------------------------------------------------------------------------------------------------- | ------- | ---------------------------------------------------------------------------------------------------------------------- |
| `cooklangParts`, `importDish`, `dishToCooklang` (engine, 9 new vectors); the import step per part | writer  | reviewer (no defect; four mutations of the engine, each caught by vectors or tests)                                    |
| Saving a dish of parts in one transaction with Undo; the export of an own dish                    | writer  | reviewer read it; the move of the catalogue adoption into the transaction by nobody but the writer and the lead's runs |
| This entry                                                                                        | lead    | nobody                                                                                                                 |

**What the checks found, and where it was fixed.**

- _Reviewer: a check that pinned a degraded value._ The download name
  check asserted "download" when the browser runs without a UTF-8
  locale (Chromium's naming, not the app's: the app sets the name).
  It now skips the name there with a printed note and asserts the real
  name under UTF-8.
- _Reviewer: unpinned or silent._ The component export now writes its
  structured steps (left out without a word before): pinned by a vector.
  Two sections with one name became two components with one name: they
  are named apart ("Teig (2)") with a test. The note a part becomes is
  now shown; the assembly count tells steps from notes.
- _Reviewer, pre-existing: a failed save left adopted catalogue entries
  behind._ The adoption moved into the save's transaction; the test "a
  save the store refuses leaves no catalogue entry behind" fails on the
  code before (3 entries left) and passes after.

**Test counts** (lead's runs): `npm run check:culina` (engine 1206, app
843, native 19); browser checks 1893 ok under `LANG=C.UTF-8` (the
writer: 1892 and the note line without it).

**What nobody verified.** A real `.cook` file with sections from the
Cook app or CookCLI; a phone; the German by a native speaker.

## 2026-11-23: one Cook page in Culina's native app (issue 44)

One agent built it in its own worktree on top of pull request 55; a
different agent (mid model) reviewed it; the writer added what the
review found untested; the lead looked at the 360 x 720 screenshot of
the page with "Use up first", merged, ran the checks and committed.

| Part                                                                                               | Done by | Checked by                                                                                               |
| -------------------------------------------------------------------------------------------------- | ------- | -------------------------------------------------------------------------------------------------------- |
| The Cook page (`cook-list-page.ts`), the session's `cookView`, the exports from `@culina/app/core` | writer  | reviewer (no defect; five mutations of `session.ts`, four caught by the tests, the fifth now pinned too) |
| The day guard test, two doc corrections                                                            | writer  | nobody but the writer and the lead's runs                                                                |
| This entry                                                                                         | lead    | nobody                                                                                                   |

**What the checks found.** The cache of the finder's answers is kept
per stock list and day; dropping the day from it passed every test. A
test now moves the injected day and fails without the guard. The page
does not redraw by itself at midnight, only on its next event: written
down in native-linux.md, not changed.

**Test counts** (lead's runs): `npm run check:culina` (engine 1195, app
837, native 19); `npm run check` passed; native build, smoke and
interaction in GJS 60 ok, none failed; web browser checks 1877 ok.

**What nobody verified.** Use-by dates written by the web app on another
device reaching the native app through a real synced space. A phone,
swipe back, a screen reader on the switch and the order.

## 2026-11-23: native apps: scrolling over text fields, creating and leaving a space

The owner reported three defects of the native Linux apps: lists with
editable rows (Emptio for example) do not scroll on Phosh; a space can
be neither left nor created. One agent built the fixes in its own
worktree; a different agent (mid model) reviewed them; the writer fixed
the findings; the lead merged main (pull request 52, Report a Problem,
had changed the same files), ran the checks and committed.

| Part                                                                                                 | Done by | Checked by                                                                                                     |
| ---------------------------------------------------------------------------------------------------- | ------- | -------------------------------------------------------------------------------------------------------------- |
| `editOnTap` (packages/gjs/src/rows.ts): a field takes the focus on the release of a tap, touch only  | writer  | reviewer (one defect in the check, see below); the touch-only change after the review by nobody but the writer |
| Create a space (host `createSpace` moved from the Household app to packages/host/src/space-setup.ts) | writer  | reviewer (behaviour of the Household app unchanged, its 72 tests pass)                                         |
| Leave a space; the file store drops writes for a space it removed                                    | writer  | reviewer read leaving; the store guard after the review by nobody but the writer                               |
| Merging main, the three native `main.ts` imports, this entry                                         | lead    | nobody                                                                                                         |

**What the checks found, and where it was fixed.**

- _Reviewer: a check that did not discriminate._ The interaction step
  "a touch drag scrolls the list" asked for 250 px and failed 2 of 3
  runs on the fix and passed on the old code too: Broadway scrolls over
  a field either way and has no Phosh keyboard. It is now a control
  (at least 100 px, more than one row); the proof of the fix is "the
  drag focused no field", which failed 3 of 3 runs on the old
  `categories-page.ts` and passed 3 of 3 with the fix (reviewer's runs).
- _Reviewer: mouse on the desktop._ The first version deferred the focus
  for every click, so a mouse click no longer placed the cursor and a
  press-drag no longer selected. Focus is now deferred for touch only;
  step 13b (a mouse click two letters into a name, then a key) fails
  when the deferral applies to every input.
- _Reviewer: leaving during a cycle._ A cycle in flight could write the
  left space's file again (sync orderings, not handled). The native file
  store now drops writes for a removed space; two tests fail without the
  guard. The web apps' IndexedDB store still has it (row now "partly").
- _Reviewer: not exercised._ Leaving the last space: now checked in all
  three apps (a new space on this device follows). A check that failed
  once ("Remove marks the record deleted") was not reproduced in 14
  runs; the cause was not found, and the check now says which step
  failed.
- _Found by the writer, not fixed:_ `apps/mixtura/packages/app/test/stock-state.test.ts`,
  first test, waits a fixed 20 ms and failed once in a full run, the
  same kind of wait as the host test fixed on 2026-11-22.

**Test counts** (lead's runs after merging main): `npm run check`
passed (host 257, gjs 17, domus 72, the rest as before); native smoke
and interaction: Emptio 49 ok, Mixtura 47, Culina 47, none failed.

**What nobody verified.** A phone with Phosh and its keyboard: the
defect as the owner saw it was not reproduced, only its cause. A real
GitHub or WebDAV storage for creating. The mouse in the narrow
preferences sheet on a real compositor. The writer's fixes after the
review, beyond its own runs and the lead's.

## 2026-11-22: one Cook screen and shipped components in Culina (issue 44, web app)

The owner decided issue 44; the lead split the web part in two and gave
each to an agent in its own worktree, then had a different agent review
each part. The lead combined the parts, ran the checks and committed.
The writers were the high model, the reviewers the mid model.

| Part                                                                                                                    | Done by                                        | Checked by                                                                                                         |
| ----------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| One Cook screen: the list, "only with what I have", "Use up first", the stock link, nav Cook/Notebook/Ratios, redirects | agent A                                        | reviewer A (no defect; six doubts, see below); A's fixes were checked by nobody but A and the lead's check runs    |
| Shipped components in the Notebook: list, read-only detail, Keep (`copyClassicComponent`)                               | agent B                                        | reviewer B (no defect; three doubts, fixed by B); B's fixes were checked by nobody but B and the lead's check runs |
| Notebook → Dishes as a plain list of own and shipped dishes (owner's point 3; agent A had left shipped dishes out)      | agent B, at the lead's request after combining | nobody but B and the lead's check runs                                                                             |
| The decision record `apps/culina/docs/decisions/cook-screen.md`                                                         | agent A, amended by agent B                    | reviewer A read it against the code                                                                                |
| Combining the parts, this entry                                                                                         | lead                                           | nobody                                                                                                             |

**What the checks found, and where it was fixed.**

- _Reviewer A._ "Use up first" placed a dish that lacks lines above a
  complete one and its row did not say so: the row now says what is
  missing ("· lacks 2"). When the finder fails, the list said "no
  use-by dates": it now says nothing. Two browser checks had gone with
  the old finder although their features remain (the character filter,
  the origin word); re-added on the Cook list, and the second **found a
  defect in the app**: the origin word followed all dishes, not the rows
  shown; fixed in `list-view.ts` with a unit test. The wording check
  was not run over the new rows; it is now. The first-screen check
  toggled the fold; it now asserts the fold is closed. `readyNowKeys`
  had no unit test; it has one.
- _A check that failed once, found to be an app defect._ The catalogue
  picker check ("the grams shown are the engine's") failed in a full
  run. Agent A found that keys typed into the amount field while a pick
  was being stored were lost, so a line was saved without its amount (4
  failures in 22 runs before; the new check "an amount typed while the
  pick lands keeps the focus and every key" fails every time on the old
  code and passed 25 of 25 after). Fixed in the editors
  (`form-bits.ts`), not in the check.
- _Reviewer B._ The write order of Keep was claimed but not pinned (a
  test now records it and fails on the swapped order); a store failure
  half way leaves records behind, as Keep of a dish always did (now said
  in behaviour.md); the search re-implemented `filterByName` (reused);
  the German "cannot be kept yet" text was never rendered in a check (it
  is now).
- _Combining._ Agent B had removed the generic list helper that agent
  A's Notebook Dishes used: typecheck failed; agent B rebuilt that list
  on the shared notebook list.

**Left for the owner** (in the decision record): `#/stock` stays its own
screen, not a redirect; the old `#/cook` sets no filter; the switch
counts only complete dishes; "Use up first" places incomplete dishes
too.

**Test counts** (lead's runs on the combined state): Culina engine 1195,
app 837, native 17; browser checks 1877 ok, none failed; `npm run check`
passed.

**What nobody verified.** The native app (unchanged here; it follows in
its own pull request). The 48 real shipped dishes against the switch and
the order beyond one screenshot. A real phone, a screen reader, the
German by a native speaker. The fixes of A and B after their reviews,
beyond their own tests and the lead's runs.

## 2026-11-22: the move to nexumia-de/domus, prepared

The lead wrote [the plan](move-to-nexumia-de.md) and searched the
repositories itself, in clones of every repository of nexumia-de it can
read. One helper agent was asked to read GitHub's page on transfers and
could not: docs.github.com is blocked, which the lead confirmed with
curl (403 from the proxy). Nobody checked the plan.

**What nobody verified.** What a transfer keeps; branches other than the
default ones of the other repositories; Cloudflare's settings.

## 2026-11-22: what marks a base in Culina, and the import pack (issue 39, step 1)

The owner asked the lead to do this step alone, without other agents.
The lead wrote the decision record, the engine and app code, the tests
and the documents. No other agent took part, so nobody reviewed the
step; this entry exists because the owner asked for one per pull request.

| Part                                                                                                                                                              | Done by | Checked by                                                                                     |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- | ---------------------------------------------------------------------------------------------- |
| [Decision: bases and the pack](../apps/culina/docs/decisions/bases-and-pack.md)                                                                                   | lead    | nobody                                                                                         |
| `kind` in the classic schema; `src/classics/base.ts` (in the dish, alternatives, used); the validator's `base-without-component`; the finder ignores alternatives | lead    | nobody; `test/classics-base.test.ts` (8 tests); its finder test fails without the change (run) |
| The pack folder, `dist/classics-pack.json`, `readPack` and `fetchPack`, the pack tests, the validator script                                                      | lead    | nobody                                                                                         |
| The documents                                                                                                                                                     | lead    | nobody                                                                                         |

**What the checks found.** `test/schemas.test.ts` failed until the
data model listed `kind`: the documents had not kept up, and were fixed.

**Test counts** (lead's run of `npm run check:culina`): engine 1191, app
802, native 17; the whole of `npm run check` passed; browser checks 1852 ok, none failed.

**What nobody verified.** No real base exists yet, so the rule was tried
only on invented files; the dish screen still lists an alternative as a
component of the dish, which matters once part 1 gives a base one. The
pack folder is empty, so the build, the reader and the tests ran on no
real pack dish. Nothing is shown to the user yet.

## 2026-11-21: one list of dishes in Culina, and what a tester found

The owner asked for the shipped classics and the notebook's dishes to
become one list with one filter, and for as many agents in parallel as
possible. The lead wrote the base (one entry, one filter, the controls)
and committed it; fifteen agents built one part each in their own
worktree, six reviewed or tested and built nothing; the lead merged and
ran the checks after each merge. All agents were the high model; the
lead changed model once during the work.

| Part                                                                               | Done by                                                                                | Checked by                                                                                                                                                  |
| ---------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The base: `src/browse/entry.ts`, `filter.ts`, `screens/dish-filter.ts`             | lead                                                                                   | reviewer 2 (wrote failing probes; found the meat-free holes and that "complete" kept no shipped dish)                                                       |
| Course and cuisine on a dish of the notebook                                       | agent A                                                                                | reviewer 4 (used the built app, English and German, 360 and 1280 px; no finding)                                                                            |
| The one list on Start and Dishes, the old country addresses                        | agent B                                                                                | reviewer 4 (five findings); B's fixes were checked by nobody but B and the lead's check runs                                                                |
| "What can I cook" as one list under the filter                                     | agent C                                                                                | reviewer 5 (seven findings); C's fixes were checked by nobody but C and the lead's check runs                                                               |
| The random pick under the filter                                                   | agent D                                                                                | reviewer 1 (four findings, the first reproduced in a unit test and in the browser); D's fixes were checked by nobody but D and the lead's check runs        |
| One dish screen and one cook screen                                                | agent E                                                                                | reviewer 5 (ticked the blocks of both old screens off in the browser; found a check that races the catalogue load, no defect of the screens)                |
| The native Linux app under the filter                                              | agent F, who could not run GTK                                                         | reviewer 2 installed gjs 1.80, GTK 4.14 and libadwaita 1.5 and ran smoke and the 21 Broadway checks: all passed, the estimated click coordinates were right |
| The decision record, the roadmap, the plan                                         | agent G                                                                                | reviewer 3 (every claim against the code, every link)                                                                                                       |
| The dish lines linked to the catalogue (one line)                                  | agent H                                                                                | reviewer 3 (recomputed the per-dish table: every cell matched; agreed on 31 of 32 lines left unlinked)                                                      |
| The character rules; "without meat and fish"                                       | agent I                                                                                | nobody but I: the reviewer's seven probes pass now, and I ran them itself                                                                                   |
| Three named foods in the catalogue, six lines linked                               | agent J                                                                                | nobody; J reports that the unchanged generator reproduced the shipped file byte for byte and that none of the 716 earlier rows changed                      |
| The stock covers recipes: group, part and water rules, staples, the picker's order | agent K                                                                                | nobody                                                                                                                                                      |
| The backup: format 3 with what was learned, what the file does not hold, erase     | agent L                                                                                | nobody                                                                                                                                                      |
| Amounts as a cook writes them: a line in pieces, unit names, household measures    | agent M                                                                                | nobody                                                                                                                                                      |
| The German of the interface and of 138 content texts                               | agent N, a language model                                                              | nobody; no native speaker read it                                                                                                                           |
| Nutrition: the usual member of a group, when a figure is shown                     | agent O, who computed the omelette and the crema by hand from the USDA figures         | nobody                                                                                                                                                      |
| A walk through the built app as a cook, German, 360 and 1280 px, real content      | the tester, at commit cc92c34, before the list, the finder and the screens were merged | this was a check                                                                                                                                            |
| The merges, the conflicts, this entry                                              | lead                                                                                   | nobody                                                                                                                                                      |

**What the checks found, and where it was fixed.**

- _Reviewer 2, the base._ A dish of tomato and lard counted as without
  meat (any food category counted as known); meat in a component nested
  in a component disappeared when the slot had an amount; a slot whose
  component was gone counted as nothing. Fixed in the app by agent I
  (`src/characters/meat-free.ts`, `dish.ts`), each with a test that
  fails on the commit before.
- _Reviewers 2 and 3._ No shipped dish was "complete": the base asked an
  amount of the slot that names a component. Fixed by the lead in
  `entryOfClassic`; `test/browse.test.ts` names the three dishes that
  are complete.
- _Reviewer 1, the random pick._ "Roll again" on one role could put a
  component into another role's row, and "Make it a dish" stored it
  there (picks were kept by position); every filter change lost the
  keyboard focus; picks went stale when the filter changed on another
  screen. Fixed by agent D; three unit tests and four browser checks
  fail on the code before.
- _Reviewer 4, the list._ The link back from a shipped dish replaced the
  user's filter and led to another screen; the origin select cut off its
  chosen text at 360 px; "No dish fits" and "Show all" flashed while the
  catalogue loaded; a choice did not reach the finder where storage
  throws. Fixed by agent B; the filter folds behind a summary line.
- _Reviewer 5, the finder._ The carry of an old country or meat choice
  into the shared filter came back after the user cleared it when the
  second write threw, and narrowed more than the old choice had: the
  carry was removed. The empty state had no way out; "What uses" an
  ingredient inherited a filter set elsewhere. Fixed by agent C.
- _A check that was wrong, corrected in the check._ `e2e/classics.mjs`
  counted a handling note before the catalogue had loaded (1 failure in
  20 runs); it waits now. The app drew as before.
- _A defect behind a check that looked flaky, fixed in the app._ "The
  catalogue picker element was not stable": a pick that was saved late
  closed a picker opened meanwhile. Fixed by agent C in the two editors,
  with a check that fails on the old files.
- _The tester._ Twelve everyday foods in stock found no dish (agent K);
  the backup held neither the stock nor what was learned, and nothing
  erased the data (agent L; the stock is still not in the file, and the
  screen says so); one line in pieces blanked a component and showed ids
  for names (agent M); an omelette of 5 kcal (agent O); English and
  clumsy German (agent N).
- _Found by the lead's check runs after merges._ Two checks of the list
  assumed that an example dish states no course, which agent A's example
  data now does: the checks were corrected to ask what they mean. The
  German review named a cuisine "Deutsche Küche", which agent B's new
  check found cut off in the select at 360 px: fixed in the app with a
  short form for the select. One entry of the parts table cited a book
  chapter that its author had quoted from memory: the citation was
  removed and the entry says it is a judgement.
- _Reviewer 3, the documents._ The dated notes in two decision records
  stated as done what was being built; they are true since the merges.
  One clove was linked to ground cloves and another left unlinked; agent
  J linked it. `classic-dishes.md` gave the wrong reason for "0 of 48
  complete" and named catalogue entries that do not exist: a dated
  correction stands there. Still open: the README's "Not a recipe box",
  which contradicts the recipe book decision and is the owner's wording.

**Test counts** (lead's last run of `npm run check` after the last
merge): Culina engine 1172, app 779, native 17; the other parts as
listed in the output of that run. The whole of Culina's browser checks
passed on the merged state after the last merge; agent C ran them three
times in a row on its branch, each passing with 1712 checks.

**What nobody verified.** The parts of agents I, J, K, L, M, N and O
beyond their own tests and the lead's check runs; the fixes of B, C and
D after their reviews. A real phone, a screen reader, a real private
window. The German by a native speaker with kitchen training. The web
app at desktop width beyond the 1000 px runs and two reviewers' walks.
The Linux app on libadwaita 1.9, which the Flatpak targets, and by
hand. The tester's walk was not repeated on the merged state, so that
its findings are gone is shown by the tests of each fix, not by a
second walk. No source of a dish was opened: the order of steps and
the amounts are as they were.

## 2026-11-21: unification of toasts, header titles and native texts; Mixtura's stock write race

| Part                                                                                                                                                                                                                         | Done by            | Checked by                                                                                                                                                                                |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mixtura's stock writes start at once (pull request 25)                                                                                                                                                                       | agent 1, mid model | lead read the diff of `state.ts` and `source.ts` and checked the ordering claim against `idb-store.ts` (`changeRecords` is one readwrite transaction) and `cycle.ts`, ran `npm run check` |
| One toast timing (5 s, 8 s with Undo, held while focused), one header title rule (four lines, then ellipsis), native Emptio and Mixtura on `@nexumia-de/gjs/texts`, remaining steps in `shared-shell.md` (this pull request) | agent 2, mid model | lead read the agent's report, merged `main` and ran `npm run check`; lead did not read the diffs line by line                                                                             |
| This entry                                                                                                                                                                                                                   | lead               | nobody                                                                                                                                                                                    |

**What the checks found, and where it was fixed.** Holding a toast while a pointer rests on it made a toast cover Mixtura's "Add Batch" for good in `e2e/stock.mjs`; the hold is on focus only. A two- and a three-line header title cut "Daiquiri: versions" at 320 px with 200 % text in `e2e/reflow.mjs`; the rule is four lines.

**Test counts** (lead's run of `npm run check`): model 638, host 226, gjs 11, Mixtura 1677 and 492, Mixtura native 13, Culina 1113 and 539, Culina native 10, Emptio 38 and 41, Emptio native 2, Household 72. Agent 2: Emptio browser checks 267 ok, Mixtura's all pass, native smoke and Broadway checks of Emptio and Mixtura pass in real GJS.

**What nobody verified.** A phone, a screen reader, the German wording by a native speaker, the toast's focus hold beyond one Emptio browser check (the host frame tests have no DOM).

## 2026-11-21: characters of a dish in Culina, and meat and fish in its catalogue

| Part                                                                                                                | Done by            | Checked by                                                                                                                                                                                                                                |
| ------------------------------------------------------------------------------------------------------------------- | ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 26 named foods of meat, poultry, fish and shellfish, German names, 8 classic lines linked, `catalogue-meat.test.ts` | agent, mid model   | lead read the report and the diff's file list, put `names-de-own.json` back into its one-line form (the agent had reformatted every entry) and ran the checks; lead did not compare the FDC ids with the dataset or read the German names |
| Engine `dishCharacters`, the character table, chips, the filter, their tests                                        | lead               | nobody but the lead's own tests                                                                                                                                                                                                           |
| Finding the failing line in the CI log of pull request 24                                                           | agent, small model | lead confirmed the cause in the code (both screens have the same heading)                                                                                                                                                                 |
| This entry                                                                                                          | lead               | nobody                                                                                                                                                                                                                                    |

**What the checks found, and where it was fixed.** Running the first table over the 48 classics showed four wrong characters (minestrone cheesy, gazpacho creamy, sauerbraten fried, a boiled dinner light); the rules were narrowed and the engine got a stricter coverage for fat and energy. CI found the swap check "back on the dish the swap is still there" failing: a race in the check (it waited for a heading both screens have), fixed in the check; the app was right. The build test "main.js does not carry the catalogue" failed on the character table naming garlic's id; the test now looks for a row's text, the table stays.

**Test counts** (lead's run of `npm run check:culina`): engine 1113, app 539, linux 10. Culina's browser checks end with "e2e passed".

**What nobody verified.** The 26 FDC ids against the dataset by a second reader, the German names by a native speaker of the trade, the thresholds of the table against any source (there is none), desktop width, a real phone, a screen reader on the chips, a notebook of a real user.

## 2026-11-21: the shared frame, Emptio and Mixtura (pull requests 19 and this one)

| Part                                                                                                      | Done by            | Checked by                                                                                                                                                                    |
| --------------------------------------------------------------------------------------------------------- | ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Emptio's frame, filter and sort, `packages/host/src/frame` (pull request 19)                              | agent 1, mid model | lead ran `npm run check` and Emptio's browser checks locally (pass) and read `toaster.ts` and `sync-indicator.ts`; lead did not read Emptio's screens line by line            |
| Mixtura on the frame, frame extensions (`worstStatus`, back handler, `[hidden]` fix), new `e2e/frame.mjs` | agent 2, mid model | lead read the agent's report, resolved the merge of `docs/decisions/shared-shell.md` and ran `npm run check`; lead did not read Mixtura's shell or its adapted browser checks |
| This entry                                                                                                | lead               | nobody                                                                                                                                                                        |

**What the checks found, and where it was fixed.** Mixtura's browser checks found the header left `inert` after a sheet closed (fixed in `render.ts`) and a hidden sync banner that showed in an app without a global `[hidden]` rule (fixed in the shared `frame.css`). The swap check "under 50 ms" failed once at 84 and 94 ms while about 13 browser runs went in parallel and passed alone at 18 ms; not changed.

**Test counts** (lead's run of `npm run check`): model 638, host 226, gjs 9, Mixtura 1677 and 490, Culina 1094 and 506, Emptio 38, 41 and 2, Household 72 (the agent's report called the model's 638 Mixtura's). Mixtura's browser suite at 360 x 720 and 1200 x 800 and Emptio's pass in the agent's runs.

**What nobody verified.** A real phone, a screen reader, a real storage failing (the banner check uses a space whose cycle fails before any request), the 4x-throttled `e2e:slow` script.

## 2026-11-21: Culina's native app

| Part                                                                                                                                           | Done by          | Checked by                                                                                                                                                                                                        |
| ---------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `apps/culina/packages/linux`, `@culina/app/core`, `shared-stock/items.ts`, `packages/gjs` (`language`, `texts`, licences moved), CI jobs, docs | agent, mid model | lead read the agent's report only and ran `npm run format:check` after merging `main`; lead did **not** read the code, the manifest or the CI jobs; CI on this pull request builds the Flatpak for the first time |
| Culina job in the release workflow, this entry                                                                                                 | lead             | nobody                                                                                                                                                                                                            |

**Test counts** (agent's run): Culina native 10, engine 1094, web app 506, gjs 11, Mixtura native 13, Emptio native 2; smoke in real GJS 13 checks per app; Culina's interaction check 20.

**Choices to confirm by the owner.** The native ingredient list keeps names in one column (an empty amount cell), unlike the web app. Four classics carry "rights reserved, to be checked by the owner" and the technique notes cite CC BY-NC-SA textbooks; publishing a Flatpak is a distribution to look at before the tag `culina-v0.1.0`.

**What nobody verified.** The Flatpak build before CI, an installed bundle, a phone, a real storage, the German texts by a native speaker, Mixtura's and Emptio's interaction checks after the licence move.

## 2026-11-21: Emptio and Mixtura into the shared Flatpak repository

Roadmap goal 11 (Emptio's releases, pull request 14; Mixtura's native app,
this pull request). The lead used a larger model, the agent a mid model.

| Part                                                                                                                                         | Done by            | Checked by                                                                                                                                                                                                                                            |
| -------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Emptio's release job, first release, `release.toml`; phosh-apps' per-app tags; the toolkit's `tag-prefix`                                    | lead               | CI of pull request 14 and the tag run of `emptio-v0.1.0` (release created with both bundles); nobody read the code a second time                                                                                                                      |
| Shared package `packages/gjs`, Mixtura's native app, `@mixtura/app/core`, status words in the host package, composite CI actions, their docs | agent 1, mid model | lead read the agent's report, the Mixtura manifest and the composite release action in full, the job graph of `ci.yml`, and ran `npm run check`; lead did **not** read the pages, `session.ts`, the gjs package or the interaction check line by line |
| This entry                                                                                                                                   | lead               | nobody                                                                                                                                                                                                                                                |

**What the checks found, and where it was fixed.**

- The lead's `npm run check` failed on the formatting of
  `apps/mixtura/docs/native-linux.md`, which the agent reported as
  passing; fixed with Prettier, the check then passes (all parts).
- The agent's report says the commit message counts 3 new host tests;
  there are 2 (host 223 tests).

**Test counts** (lead's run): model 638, host 223, gjs 9, the other parts
as on `main`; Mixtura native 13, Emptio native 2 (its other tests moved to
gjs).

**What nobody verified.** The Mixtura Flatpak build (CI on this pull
request builds it), the composite actions before CI runs them, an
installed bundle, a phone, sync against a real storage, libadwaita 1.9 of
the GNOME 51 runtime, the German texts by a native speaker.

## 2026-11-20: Emptio on spaces, its native app, Culina's stock on spaces

Roadmap goals 7, 8 and the first part of 11
([roadmap](roadmap.md)). The lead used a larger model; the agents were
given smaller ones, as the owner asked.

| Part                                                                                                                                  | Done by              | Checked by                                                                                                                                                                                                                  |
| ------------------------------------------------------------------------------------------------------------------------------------- | -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Host package (loops of an app, space choice, file store, service worker, moved test helpers), Emptio's engine, web app and unit tests | lead                 | Emptio's browser checks (agent 1) and the checks below; nobody read the code a second time                                                                                                                                  |
| Emptio's browser checks (`apps/emptio/packages/app/e2e/`, 183 checks)                                                                 | agent 1, small model | lead ran them after fixing what they found; lead did not read the scenarios line by line                                                                                                                                    |
| Native Emptio: platform pieces, pages, joining, smoke check                                                                           | lead                 | the smoke check in real GJS, screenshots at 360 × 720 read by the lead, the interaction check (agent 3)                                                                                                                     |
| Native packaging: desktop file, metainfo, icons, Flatpak manifest, CI jobs                                                            | agent 2, small model | `desktop-file-validate` and `appstreamcli validate` run by the agent; the lead read its report and did **not** read the manifest or the CI jobs line by line; no Flatpak was built                                          |
| Native interaction check (`scripts/interact*.mjs`, 17 checks)                                                                         | agent 3, small model | lead ran it, moved its click positions after a layout change, and looked at one of its screenshots                                                                                                                          |
| Culina's stock on spaces (`apps/culina`, design by the lead)                                                                          | agent 4, mid model   | lead read `shared-stock/value.ts`, `edits.ts` and `legacy.ts` in full, ran `npm run check` and Culina's browser checks; lead did not read `space.ts`, the screens, the engine's export change or the adapted browser checks |
| The documents of the root, the host package, Emptio; this entry                                                                       | lead                 | nobody                                                                                                                                                                                                                      |

**What the checks found, and where it was fixed.**

- Emptio's browser checks: the tick box took taps on 22 px only (a
  scaled check box), the page was 15 px too wide at 360 px (a hidden
  legend with a width), the link to the Household app was 20 px high.
  Fixed in `components.css` and `settings.ts`; the checks were not
  changed and pass.
- The agent fixed three faults of its own checks (a race with the first
  empty write, Playwright's `check()` on a list that redraws, a heading
  uppercased by CSS) and says so.
- The native interaction check: a GTK markup warning for a name with an
  ampersand, and controls of 26 to 42 px. Fixed in the pages; the
  check's coordinates then had to move with the layout. Its reading of
  the add button's height is taken at a stale position.
- The lead's own smoke script blocked Node while GJS waited for the fake
  storage in the same process; the script was fixed, not the app.
- The Household app's test of untranslated German texts listed the home
  page's links; the third app's link was added to its list.
- CI's `mixtura-e2e-slow` failed on the first push in `e2e/swap.mjs`: the
  check's snapshot was taken before the first start had finished its
  writes. The fault was in the check (its wait did not wait) and is fixed
  there; it also failed on main in 1 of 3 runs. The lead had run only
  three of Mixtura's browser checks before pushing, which is why CI found
  it first.
- Culina's agent found no defect in existing code and rewrote
  `test/stock-notebook.test.ts`, whose subject (stock rows in Culina's
  own database and in the export) no longer exists.

**Counts** after the change, all passing: model 638, host 221, Mixtura
1677 and 490, Culina 1094 and 506, Emptio 26, 36 and 9, Household 72;
browser checks: Emptio 183, Culina's run "e2e passed", Household and the
site "e2e passed", Mixtura's `spaces`, `stock` and `two-tabs` at
360 × 720 (the rest of Mixtura's browser checks were not run).

**What nobody verified.**

- The real GitHub or a WebDAV server, in any app.
- An install of the Flatpak bundles (CI built them for x86_64 and
  aarch64 on the first run; nobody started one) and a phone: the native
  app ran on a headless display only.
- Culina with a shared space in a browser (its checks use a space on
  this device only); two tabs at Culina's first start after the update,
  where the move of old items could run twice at once.
- The choices Culina's agent made beyond the brief (the ids of batches
  that shift when an earlier batch is removed, an untick that also
  clears `openedOn`, `bestBefore` and `note`, which Mixtura keeps). They
  are in its [decision record](../apps/culina/docs/decisions/stock-in-spaces.md)
  for the owner.
- That the Flatpak job's pinned `actions/download-artifact` commit is
  the release its comment names.

## 2026-11-20: swapping a filling and the random pick in Culina

A slot of a dish can be swapped for another component of its role, and
a dish can be put together at random, one component per role
([behaviour](../apps/culina/docs/behaviour.md#dishes)).

| Part                                                                                                                                                    | Done by                | Checked by                                                                                                                                                                                                          |
| ------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Candidates by role, the swap, the pick (pure, random numbers passed in), the session of swaps, the two screens, texts, 14 unit tests, 45 browser checks | agent, general purpose | lead read `alternatives.ts`, `pick.ts`, `session.ts` and the change to the dish editor; ran `npm run check:culina` and the browser checks on the commit brought onto main; looked at both screens at 360 px (below) |
| The dish editor: a slot added there takes the usual role of the component picked for it                                                                 | agent, general purpose | lead read the change and checked that the picker hands out the id the lookup uses; no unit test, the browser check asserts the roles                                                                                |
| The layout fix and the measurement below, this entry                                                                                                    | lead                   | the browser check, run without the fix (fails) and with it (passes); no second reader                                                                                                                               |

**Found by the checks and fixed in the app**

- By the agent's browser check: the dish editor gave a slot added with
  "Add a slot" the first open role whatever was picked for it, so a mash
  picked second was stored as a sauce and had no alternatives. Fixed in
  `dish-editor.ts`.
- By the lead looking at the screen: at 360 px the Swap button stood
  beside the name of the filling, not under it, and widened the first
  column until the amounts beside it broke between number and unit
  ("300" above "g"). No check of the agent saw it: `brokenWords` only
  sees a word that is split. Fixed in `notebook.css` (the button on a
  line of its own; an amount in a table cell does not wrap), and a new
  measurement `wrappedTexts` in `e2e/measure.mjs` is used by
  `e2e/dish-swap.mjs` ("every amount of a slot stays on one line").
  Run without the fix it fails with "300 g | 400 g" at both places it
  is used; with the fix it passes. In the run without the fix a third
  check failed too ("back on the dish the swap is still there") and
  passed with it; why the layout decides that one was not looked into.
- Two things the lead suspected in the agent's code and checked in the
  code, both fine: the candidates take the first record of a component
  family they meet (the notebook answers every version id with the
  current version), and the editor looks the role up by the family id
  (the picker hands out that id).

**Counts.** Culina's engine 1093 tests, its app 499. Browser checks
1587, ended with "e2e passed"; 45 are the agent's, 2 the lead's.

**Not verified.** That picks are even over many rolls: the checks assert
only what holds for any random number. The German texts in a browser,
desktop width, a real phone, a screen reader on the row of
alternatives. The agent's unit tests use a notebook built in memory and
a stock given as a list of ids.

## 2026-11-20: the steps of Culina's shipped dishes on the kit

Every step of the 48 shipped dishes names what is done, by a technique
or a plain action ([classic format](../apps/culina/docs/classic-format.md)).

| Part                                                                                                                      | Done by                | Checked by                                                                                                                                                                                                        |
| ------------------------------------------------------------------------------------------------------------------------- | ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A word for 324 steps (24 techniques, 300 plain actions), `uses` for 5 steps, 12 new plain actions                         | agent, general purpose | lead: a script compared every dish file with the one before and found no change but `action`, `technique` and `uses`, and no existing technique changed; lead read 81 of the 324 words against their step (below) |
| The word lists (`step-words.json`), the tool `propose-steps.mjs`, `validateClassic` refusing an unknown action, the tests | agent, general purpose | lead ran `npm run check:culina` and the browser checks on the agent's commits brought onto the current main; lead did not read the tool or the changed word lists line by line                                    |
| The brief, bringing the commits over (one overlap in the log), this entry                                                 | lead                   | nobody                                                                                                                                                                                                            |

**What the lead read.** All 24 techniques the agent gave to steps,
each against the note it shows: they fit; two sit loosely (chopping
meat, and ham with garlic and parsley, under "cut the pieces to one
size"). All 17 steps given the catch-all "Prepare", and every seventh of
the other plain actions (40 steps): none was out of place. The other 243
words were not read by a second reader.

**Found by the checks**

- The agent's own trial: the word list proposed the word the agent chose
  for about half the sentences (244 of 445 after its changes). It
  changed seven entries of the list and pinned them with tests.
- The agent found that `tools/content/validate-file.mjs` did not
  generate the substitutes index, so it could not bundle the engine in a
  fresh checkout, and fixed it. No test pins that.
- One browser check that the change does not touch failed once on the
  lead's machine and passed on the next run: `e2e/catalogue.mjs`, "the
  grams shown are the engine's from the catalogue rows", where the line
  of three eggs showed no amount. Four builds and browser runs were going
  at the same time. The lead suspected that an amount typed while a
  catalogue entry is still being taken into the notebook is dropped,
  tried exactly that with the store slowed down, and the amount stayed.
  **The cause is not found.** The check does not wait for the picker to
  close at that line, which is the next thing to look at if it returns.

**Counts.** Culina's engine 1093 tests, its app 485, on main with the
agent's commits. Steps: 447, with a technique 145 (before 121), with a
plain action 300 (before 0), with `uses` 359 (before 354), without a
word 2, both named in the test with the reason.

**Not verified.** That each word fits its step, beyond the 81 read. The
German sentences, which the agent read only where the English left a
doubt. Four existing techniques the agent found to fit loosely and left
(`bake` on a meat loaf, `fresh-pasta` on cutting and rolling, `boil` on
a three-hour boil, `saute` on flour): they are for the owner. No browser
check looks at a shipped dish with its new words.

## 2026-11-20: Culina's notes read against three books

The record of the research is
[four books read against the notes](../apps/culina/docs/book-findings.md).

| Part                                                                                              | Done by                | Checked by                                                                                                                                             |
| ------------------------------------------------------------------------------------------------- | ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| McGee read against the 64 notes: 105 findings                                                     | agent, general purpose | the lead's script found all 105 quoted sentences under the page named; the lead did not open the passages                                              |
| The Food Lab read against the 64 notes: 78 findings                                               | agent, general purpose | the script found all 78 sentences under the section named; the lead did not open the passages                                                          |
| Der junge Koch read against the 64 notes: 130 findings                                            | agent, general purpose | the script found 129 sentences and refused one, which was dropped; the lead did not open the passages                                                  |
| Texture Over Taste sampled                                                                        | lead                   | nobody                                                                                                                                                 |
| The brief, the script, the decision per note, the texts of 24 changed and 14 new notes, the tests | lead                   | `npm run check`; no second agent read the texts of the notes or the German                                                                             |
| A source may be a book and may carry its own level (schemas, type, note card)                     | lead                   | `test/content.test.ts`, `test/source-licences.test.ts`; one browser check on the shipped pot-au-feu (`e2e/classics.mjs`, "a note that rests on books") |

**Found by the checks and fixed**

- One quoted sentence of Der junge Koch did not stand under the page
  its finding named (the lead's script; the agent's own check had
  passed it). The finding was dropped and nothing rests on it.
- Two new texts said "too much" and "zu viel", which the wording rule
  of the app refuses in a note (`packages/app/test/strings.test.ts`,
  "no text of a technique, a handling rule or a classic judges a
  dish"). The texts were reworded; the rule was not touched.
- A new handling rule rests on a kitchen test alone and has the level
  `tested`, which `test/evidence-levels.test.ts` refused, because it
  held every shipped note to `textbook`. The test now names that one
  note with its level, fails when another note leaves `textbook`
  unnamed, and holds a `tested` note to a source that says so.
- Four page numbers in the hand-written tables of the research document
  differed from the findings; the lead compared the tables with the
  data and corrected them.

**Counts.** Culina's engine 1048 tests, its app 449, before and after
the notes changed (1045 and 449 before the work began; three tests are
new). Culina's browser checks passed once to the end, with the pre-installed Chromium
(`PLAYWRIGHT_CHROMIUM_PATH`); eight of them are new. 312 of 313 quoted sentences found by the script. 157 book entries
in 59 of the 64 earlier notes and in the 14 new ones.

**Not verified.** No printed book was seen: the pages are the scan
pages minus an offset checked on four pages per book. The books were
searched and read around the hits, not read through. The script proves
that a sentence stands where the finding says, not that the statement
of the note follows from it; nobody read a finding against its book a
second time. The agents' own counts of what they did not find were not
checked. The German texts were read by no native speaker. The text
copies came from a shadow library and a lending scan; whether the owner
holds the books was not established.

## 2026-11-20: Mixtura on spaces (roadmap goal 6, pull request 6)

| Part                                                                                                                                                                          | Done by                                  | Checked by                                                                                                                               |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Design ([decision](../apps/mixtura/docs/decisions/stock-in-spaces.md)), host `device.ts`, Mixtura's store, stock state, sync loops, screens, engine export format, unit tests | lead                                     | the browser checks (below); no second agent read this code                                                                               |
| Household: a space on this device only, Connect a storage                                                                                                                     | agent, general purpose                   | lead ran `check:domus`; the agent ran its own browser checks; lead did not read every file                                               |
| Shared packages: the earlier sync model and the passphrase cipher removed                                                                                                     | agent, general purpose                   | lead ran the root check; the removals were not read line by line                                                                         |
| Mixtura's browser checks moved to spaces                                                                                                                                      | agent, general purpose                   | lead ran the whole list once to the end (1839 checks)                                                                                    |
| The ordering table of sync                                                                                                                                                    | agent, general purpose (a smaller model) | a script checked that every cited test name exists (74 citations); the lead reproduced five rows with tests and did not check the others |
| Mixtura's documents brought in line                                                                                                                                           | agent, general purpose                   | a link check by that agent; lead read the parts it touched afterwards only where it changed them                                         |

**Found by the checks and fixed**

- Reading the spaces at the start rejected without a handler when
  IndexedDB is not available (`stock/sync.ts`, `refresh`). Found by
  `e2e/store.mjs`, scenario "No IndexedDB"; fixed in the app, and
  `test/stock-sync.test.ts` ("a shared database that cannot be opened is
  no error: nothing runs") pins it. Run on the code of commit `8fea785`,
  before the fix: that test fails and the six others of the file pass.
- The first stock mark no longer asked the browser to keep the storage,
  because stock is not written through Mixtura's repositories any more.
  Found by the documents agent reading the code; fixed in
  `stock/state.ts`. No test pins it.
- A blanket rename of "place" to "space" changed prose that meant a
  location ("in one place", "its place in the tree"). Found by the lead
  and by the browser-check agent; corrected by hand, not searched to the
  end in the browser checks' comments.

**Found by writing the ordering table and fixed**

[Sync orderings](../packages/host/docs/sync-orderings.md) was drafted by
an agent that read the code and the tests and tried the suspect
orderings with throw-away tests. The lead fixed the five that are
Mixtura's and wrote a test for each first. On the code before the fixes
(commit `525a6e1`) those five tests fail and the sixteen others of
`test/stock-sync.test.ts` and `test/stock-state.test.ts` pass; after the
fixes all pass.

- Two looks at the spaces at once started two loops for one space, and
  one of them could not be stopped.
- A stop while the spaces were being read left a loop running.
- A space joined or removed in the Household app in another tab did not
  show in Mixtura until a reload.
- A mark overwrote a field another app had written since the stock was
  read.
- A read asked for while a mark was being written could show the stock
  without the mark.

Left as rows marked "not handled" or "not pinned" in the table, among
them: a collection row written for a space that was just removed; an
edit made with the clock set behind the last sync that the stale device
rule drops; a failed connect seen by another tab; a poke during back-off.
These are the host package's and the model's and were not changed here.

**Counts** on the head of the pull request: model 638 tests, host 185,
Mixtura engine 1677 and app 499, Household 72, Culina and Emptio
unchanged; Mixtura browser checks 1839; Household browser checks 756.

**Open at the time of writing**

- The slow browser check `swap` failed once on the CI runner ("IndexedDB
  and local storage are untouched by swaps") and passes locally, also
  throttled. The cause is not known. The check now prints both
  snapshots.

**Not verified by anyone**

- Anything against the real GitHub or a real WebDAV server.
- Two real devices; the loop's timing on a phone.
- The removed code of the shared packages against uses outside this
  repository (there are none known).
- The German texts of the Household app's new screens by a reader.

## Where these rules come from

On 2026-11-20 the owner asked what to learn from
`TheMorpheus407/morphcook-refined`, a Flutter app built with agents. It
has no rule files for agents and no CI, but three habits this repository
lacked: a document per class of defect with a table of event orderings
and the test for each row; fixes that name the commit on which their
test fails and the cases that passed as controls; and a review record
that says which agent contributed what. Its tests were not run here, so
whether its documents are true was not checked; the habits are taken,
not its claims.
