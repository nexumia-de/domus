---
type: Specification
title: Behaviour as built
description: What the shopping list does since 2026-11-20 - the list at home with the add field, suggestions, ticking and clearing with Undo, the entry screen, categories, settings, which space's list is shown, how a shared list is kept in step (at the start, at the front, two seconds after a change, by pulling or Sync now; a switch), offline, what the tests and browser checks prove and what they do not, and what is not built.
tags: [behaviour, screens, list, sync, spaces, offline, tests]
generated: { by: claude-code, at: 2026-11-20 }
sources:
  - id: host
    title: 'Spaces on the host: the store, the cycle, the loops of an app'
    url: ../../../packages/host/docs/spaces.md
  - id: decision
    title: 'Decision: one address, spaces, and the storages on offer (Freshness: 15 to 30 seconds)'
    url: ../../../docs/decisions/one-origin-spaces-storages.md
---

# Behaviour as built

Goals 1 and 2 of the [roadmap](roadmap.md), built on 2026-11-20 as goal 7
of the [repository](../../../docs/roadmap.md). The rules are in
[engine rules](engine-rules.md), the records in the
[data model](data-model.md). The web app is `packages/app`; the native
Linux app shows the same list ([native Linux app](native-linux.md)).

# The frame

The app fills the window and is fixed to its edges
(`styles/frame.css`). Principle: **header = place and actions, body =
the list, bottom = the input.**

- **Header** (the shared one of the host package,
  [frame](../../../packages/host/docs/frame.md)): the title of the page
  (Shopping list, Categories, Settings, the name of an entry), a back
  arrow on the left of every subpage, and on the right the small sync
  icon and the gear for Settings. Categories is no icon: it is a section of Settings with a link (its back arrow leads back to Settings, and the gear stays marked as the current page there). There is
  no bottom navigation. The body starts with content and never repeats
  the title. With several spaces (or a shared one) the list's header says
  which space it shows, under the title; several can be switched there.
- **Sync icon**: one icon for the state (on this device only, not
  synced yet, syncing, synced, error, offline) with the status in words
  as its accessible name and tooltip; a tap says the details in a toast
  ("Synced 2 min ago") with **Sync now**; on this device only the toast
  offers **Set up sync** instead, which opens Household's Connect a
  storage for the space (issue 97;
  [screenshot](screenshots/sync-toast-device-only-360x720.png)). Only on an error a slim banner under the header
  says "Sync failed" with Retry. Offline is not an error.
- **Toast**: what was done last is a short message at the lower edge of
  the content, above the add field, in the theme's tokens (`--surface-2`,
  `--text`, accent for Undo), gone after 5 s (8 s with Undo, held while focus is on it). Adding an
  entry offers Undo (removes it); raising one that was there, clearing
  and removing offer Undo as before. [Ticking](#the-list) offers it too.
  **Undo always means the last thing done**: a new toast replaces the one
  before, and an action that says nothing itself (Save on an entry, a
  category renamed) takes the older one away as soon as it starts, as
  does showing another space's list (in the header or in Settings); Add
  with an empty field is no action. A toast is a live region.
- **Dock**: the add field is the only permanent element at the bottom.

Only the content scrolls, so header and add field are always there; the
page itself never scrolls and no height in viewport units is used, which
is not the visible height in every browser and installed app. From 720 px
the content stays centred and header and add field span the window.

# The list

- **Add field** in the dock at the bottom, in reach of the thumb: a
  name, Enter or the button adds it. Once there is a name, how pressing
  (Now, Soon, Sometime; Soon unless chosen) and an optional amount as
  free text show above it. After adding, the field is empty again and
  keeps the focus.
- **An amount typed before the name** ("2 kg potatoes", "500g Mehl",
  "3x lemons", "2 Packungen Butter", "6 eggs") goes into the amount field
  while it is typed, so it is seen before Add
  ([rule](engine-rules.md#an-amount-typed-before-the-name),
  [screenshot](screenshots/web-amount-360x720-light.png),
  [dark, German](screenshots/web-amount-360x720-dark-de.png)); the entry
  is "potatoes" with 2 kg and joins "Potatoes" when that is open. The
  text in the add field is not changed under the person's fingers. An
  amount written there wins over the one read; one cleared there was
  none, and the name stays as typed. The native app does the same (issue 232).
- **Suggestions** appear above the field while typing, in one row that
  scrolls sideways: the household's earlier entries whose name matches
  ([rule](engine-rules.md#what-the-add-field-offers)), at most six; one
  that is open says "on the list". A tap adds it.
- **Twice the same** ([rule 5](engine-rules.md#5-twice-the-same)): adding
  what is already open raises that entry and says so.
- **Category** of a new entry: the one of the household's own
  [word](#recognised-words) in its name; otherwise the one it last gave the same
  thing; otherwise the one of the usual item the name means ("Milch",
  "Bio-Tomaten", "Vollkornbrot", "toilet paper"), from a
  [list of the project](categories.md#usual-items); otherwise Other
  ([rule 4](engine-rules.md#4-category-of-a-new-entry)). The guess can
  be wrong; changing the category on the entry is remembered for the
  next time.
- **Open entries** by priority, under each priority by category, then by
  name ([rule 1](engine-rules.md#1-order-at-home)), as chosen under
  [filter and sort](#filter-and-sort). A tick box of 44 px marks an
  entry as bought; the rest of the row opens it. Ticking says "Bread
  bought" with Undo, which opens the entry again at its place
  ([screenshot](screenshots/web-list-ticked-360x720-light.png)); taking a
  tick away says "Bread is back on the list", without Undo (one more tap
  ticks it). Of several ticks in a row the message, and Undo, is about
  the last.
- **Bought** entries stand below, the latest first, with their count.
  "Clear bought" removes them and offers Undo.
- What was done last is a [toast](#the-frame).

# Filter and sort

One slim row above the list: a chip for each urgency (Now, Soon,
Sometime) with the count of open entries, and a sort button (native
picker). Both are a choice of this device (`emptio.shown`,
`emptio.sort` in its prefs); they only change what is shown, never an
entry, the shared order or any other device.

- **Show by urgency**: by default Now and Soon; Sometime is hidden but
  counted (chip count, and "Show 3 more for Sometime" below the list,
  one tap shows them). Each chip toggles. Nothing selected says so.
  Bought entries are always listed.
- **A shown chip has one look**, whatever it means: the accent's border
  and ground, bold, and a tick badge at its corner, so it is told apart
  without colour (the badge takes no room: the three German words stay
  on one row at 360 px). The urgency chips of the add field and the
  entry screen look the same. "Now" carries its meaning as a dot
  beside the word, shown or not, never as the chip's fill
  ([design](../../../docs/design.md#controls)). The tick is drawn only:
  it is not part of the chip's name (CSS `content` with an empty spoken
  text), since pressed or checked already says it.
- **A heading that only repeats the chip is not drawn**: with one
  urgency shown, its section heading stays in the outline for a screen
  reader but is not drawn.
- **Sort**: _Store order_ (default, rule 1: urgency, then category with
  its heading, then name); _Urgency_ (sections by urgency, by name, no
  category headings); _Name_ (one flat list A to Z, the urgency on each
  row); _Recently added_ (one flat list, newest first, urgency on each
  row).

The arrangement is `list/view.ts` (pure, `test/view.test.ts`); it is a
display choice and not an engine rule, so it has no vector. A new
entry of a hidden urgency is added all the same and counted.

# An entry

Name, amount, note, how pressing and category; Save returns to the
list. An entry whose category was removed reads as Other and keeps its
category until another is chosen. "Remove from the list" acts at once
and offers Undo. Below the form: why the entry is on the list and when
it was bought, the day in words: "today", otherwise "1 Dec 2026" ("1. Dez.
2026"), the device's local day (`list/day.ts`; was the ISO date). A change that arrives by sync while the form is open does
not replace what is typed; an entry that went away is said.

# Categories

The starting categories ([categories](categories.md)) in their order,
the household's own before Other, hidden ones last. A starting category
can be renamed and hidden (Other cannot be hidden), an own one renamed
and removed. On the web a tap on the row (its name and a pencil) renames,
a switch at the end shows or hides a starting category ("Fruit &
vegetables shown" to a screen reader), an own one has **Remove** there
instead, a bin as narrow as a switch (named "Remove Corner shop", tooltip
Remove): one control column (one grid for all rows), so long and short
names give rows of one height and every pencil stands in one column (as
the native page, which keeps its pencil button and has the same bin). A starting category that is as shipped again has no record.
Entries of a hidden or removed category are listed under Other.
Above the list a link leads to [Recognised words](#recognised-words).
The rows are drawn again on every change of the app's state (a change
here, a cycle, its status); the control that had the keyboard focus gets
it back (the same part of the same category). When that category is gone
(removed here or on another device), the row that takes its place gets
the focus, the add field when no row is left (issue 125).

# Recognised words

Which words in a name give a new entry its category (`#/words`, reached
from Categories, whose back arrow it has; issue 163, 2026-12-22;
[rule 4](../../../packages/list/docs/rules.md#words-of-the-household)).
Natively the same as a page of its own
([native app](native-linux.md)).

- **New word**: a word (or several) and a category. While it is typed the
  page says where a new entry of that name goes now, by the same rule as
  the add field, and the category follows that until one is chosen. Add
  gives the word to the category; one that had another moves there. One
  without a letter or digit is refused with a toast.
- **Your words**: each with its category, in the order of the
  categories, and a bin that acts at once with Undo. Undo puts the word
  back only while no category has it (another device may have given it
  one meanwhile). A word in a record that is no category shown here
  (another app or version wrote it) sends entries to Other and is listed
  there, so it can be taken away. Natively, Add writes once and goes
  back only from the new word's page.
- **Built-in words**: the usual items of each category, folded, in the
  language of the page (the ones of both languages are recognised), to be
  read. One the household gave a category itself is not listed there.
- What is on the list keeps its category: a word counts for what is added
  from then on. A word of a hidden category still counts; the entry is
  listed under Other, as for every hidden category.
- Words are the space's: every device of the household has them, Culina's
  hand-over and KitchenOwl's items use them too.

One page for all words instead of a list inside every category (the
first plan on the issue): a person knows the word that went wrong, not
the category it is in, and the rows of Categories stay as they are.

# Settings

Which space's list is shown (the title of the page is in the header, the back arrow leads to the list), with the sync status of each space and a
link to it in the Household app ("Home in Household"; the plain "Open
Household" only when no space is listed, so one app is not linked twice); under Display the language (Follow device,
English, Deutsch; a change reloads the page) and the theme (Follow device,
Light, Dark), the frame's segmented buttons with the words every app uses
(`displaySettings`); what the app is; Categories (a link to the page below). Radio buttons and check boxes take the app's accent (`accent-color`). A choice that cannot be kept (no storage in the browser) is said.

# Spaces

The list belongs to a **space** ([data model](data-model.md#records)).
A device without a space gets one on this device only, named Home, at
the first start; nothing is sent for it. Connecting a storage in the
Household app keeps its id and data, so setting up sync moves nothing.

A person can be in several spaces; each has its own list and one is
shown. Which one (`pickSpace` of the host package): the one chosen in
Settings or in the select above the list while it still exists;
otherwise the first shared space, unless only a space on this device
holds entries (a list begun before the household was joined is not
hidden behind an empty one); otherwise the first. The choice is a device
setting (`emptio.space` in localStorage).

# Sync

The app syncs when it is opened and when a person acts, not on a timer
(owner's decision of 2026-11-22, instead of every 15 seconds). One
**run** goes through every space of the device, one after the other:

1. the space with its storage (`syncSpace` of the host package's
   `createCollectionSync`[^host] in manual mode, on the collections
   `list`, `list-categories` and `kitchenowl`);
2. the [KitchenOwl](kitchenowl.md) cycle, if the space is connected; it
   is skipped when step 1 failed, so it never works on an old list;
3. the storage again, if the KitchenOwl cycle changed the space.

One run at a time; a request during a run gives one more run after it.

**Sync automatically** (Settings on the web, Preferences on Linux; on
unless this device turned it off, key `emptio.autoSync`): a run at the
start, when the page or window comes to the front, when the connection
is back, and two seconds after a change (several changes make one run).
Off: nothing is sent until the person asks; changes stay on the device.

Asking for a run, whatever the switch says:

- pull the list down from its top (web: a touch gesture on the list, with
  an indicator that follows the finger, see below; Linux: the list's
  `edge-overshot` at the top, with a toast);
- **Sync now**: in Settings and in the details of the header's sync icon
  (web), in the main menu with Ctrl+R (Linux), and in the KitchenOwl group.

The web indicator (`pull.ts`) comes out from under the header half as
far as the finger moves, up to 88 px: a round arrow that turns with the
finger (270° at 64 px) beside the words "Pull to sync". From 64 px on
letting go syncs: the words say "Release to sync" and the arrow takes
the accent. Let go, it eases to one row, the arrow spins and the words
say "Syncing …" until the run has ended, then it eases away; let go
earlier, it eases away without a run. With reduced motion nothing eases
or spins; the arrow still turns under the finger and the words say the
state. The native app keeps its toast.

The gesture is for touch only; the buttons serve a mouse, a keyboard and
a screen reader, and the indicator is hidden from readers. Reading uses the storage's cheap conditional read (GitHub:
`If-None-Match`). The status of the shown space is the header's sync
icon; fixing a failure (a new token, another storage) is the Household
app's. The decided freshness of 15 to 30 seconds[^decision] does not
hold for Emptio any more: what another device changed is seen when the
app comes to the front or the person pulls.

Every action works out its change inside one atomic step from the
records as stored at that moment (`localChange`), never from what a
screen read earlier, and changes a copy of the stored value: a sync
cycle or another tab in between is not overwritten and fields this app
does not know are kept. The orderings are in
[list orderings](list-orderings.md).

A space connected to KitchenOwl keeps its list in step with the
KitchenOwl list in step 2 of every run ([KitchenOwl sync](kitchenowl.md)).

# Offline and installing

A manifest and a service worker (the host package's
[service worker](../../../packages/host/docs/service-worker.md), cache
prefix `emptio-`) make the app installable from `/emptio/` and start it
without a connection. The page's policy loads only its own files and
connects to itself, to GitHub's API and to `https:` hosts (a WebDAV
storage is a server of the household's choosing); without a space that
has a storage no request leaves the address.

# What is checked

- **Engine**: 18 vectors for rules 1, 4, 5, the order of categories and
  the suggestions, run through the public entry
  (`packages/engine/test/vectors.test.ts`).
- **App logic** (`packages/app/test/`): the actions, the first start, a
  database that cannot be opened, a write that fails, and two devices
  sharing a list through a storage in memory. These use the memory
  store, an injected clock that only moves forward and a fake storage:
  they prove the logic, not IndexedDB, a real storage or real clocks.
- **Browser** (`npm run e2e -w @emptio/app`, 264 checks on 2026-11-21):
  every screen at 360 × 720 in English and German and at 1200 × 800,
  tap targets of 44 px, no horizontal overflow, Tab reaches every
  control, real IndexedDB across a reload, offline with the service
  worker, and two browser contexts sharing a space against a fake of
  GitHub's API (sealed files, no read without a request, a tick arriving
  without a reload after the list is pulled down by dispatched touch
  events, the pull indicator following them, turning, spinning while the
  run lasts and going after it, the token going to that host only), and the switch _Sync
  automatically_ (44 px, kept on the device).
  The frame is checked in a low Chromium window only (header and
  add field stay, only the content scrolls). Also checked: the header
  per page with back arrow, the sync icon and its error banner with
  Retry (against the fake storage forced to fail), the toast in both
  colour schemes, above the add field, with Undo and its timing, each
  filter and sort and their survival of a reload, and in both colour
  schemes that the shown chips share one look with a tick and that the
  others have neither (computed styles; a greyscale screenshot was
  looked at once by an agent, 2026-11-30), and that the tick is not in
  the chips' names (Chromium's accessibility tree, no screen reader).
  Not proven: the real GitHub, a phone with its keyboard up, an
  installed app, two real devices, another browser than
  Chromium, contrast, a screen reader, real touch.

# Not built

- **Adding from the food catalogue**: there is no shared catalogue yet
  (decision 2 of [how Emptio is built](architecture.md#decisions)); every
  entry is a free name.
- **History**: clearing removes the records ([data model](data-model.md#entry)),
  so what was cleared is no longer suggested and no longer gives its
  category. Staples and proposals from history are goal 7.
- **Joining two entries** that two people added offline for the same
  thing: both stand on the list.
- **Export and import**; a backup of a space is the Household app's and
  not built.
- Stores (goal 3), hand-over (goal 4), offers (goal 6).
