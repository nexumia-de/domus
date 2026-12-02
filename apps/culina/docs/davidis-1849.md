---
type: Research
title: The German classics in Davidis 1849
description: Where the German classics stand in the German 4th edition of Davidis (Bielefeld 1849), the source that replaced the two Milwaukee editions (issue 31); the book's units and where their size was read, the licence of the Deutsches Textarchiv transcription, how to fetch the text, and the one dish the 1849 edition does not have.
tags: [research, classics, sources, germany]
generated: { by: claude-code/2.1.326, at: 2026-11-22 }
sources:
  - '[^dta]: Henriette Davidis, Praktisches Kochbuch für die gewöhnliche und feinere Küche, 4th, enlarged and improved edition, Bielefeld: Velhagen und Klasing, 1849; transcription of the Deutsches Textarchiv, https://www.deutschestextarchiv.de/book/show/davidis_kochbuch_1849, read 2026-11-22 and 2026-12-02'
  - '[^milwaukee]: the two editions used until 2026-12-02, see classic-dishes.md#germany'
  - '[^mgo]: Maaß- und Gewichtsordnung für die Preußischen Staaten, 16 May 1816, §§ 13, 18 and 21, as quoted in the German Wikipedia article "Alte Maße und Gewichte (Preußen)" (CC BY-SA 4.0), https://de.wikipedia.org/wiki/Alte_Ma%C3%9Fe_und_Gewichte_(Preu%C3%9Fen), read 2026-12-02'
---

# Why

The German classics follow Davidis, but both texts read first were
printed in Milwaukee for German Americans[^milwaukee]: the English
edition of 1904 as the source and the German-language American edition
as the second check. Their measures are American, and where the
machine-read fraktur lost a fraction the dish had no amount. The owner
asked on 2026-11-22 why German dishes rest on American books; the
answer was blocked German hosts and fraktur. Issue 31 moved the German
classics to an edition printed in Germany. **Done on 2026-12-02**: eleven
dish files are re-transcribed from 1849, one is dropped.

# The source

Davidis 1849[^dta], the 4th edition, from the copy of the
Staatsbibliothek zu Berlin, transcribed and corrected by the Deutsches
Textarchiv (DTA). The 1879 DTA text (`davidis_kochbuch_1879`) is again
the Milwaukee edition (_für die Deutschen in Amerika_, Georg Brumder)
and does not help.

- **Fractions survive.** 1,525 lines carry ¼, ½, ¾, ⅛ or a written
  fraction; the "%" of the old scans does not occur.
- **Units of the book.** Pfund, Loth, Maß, Quart, Obertasse,
  Untertasse, Suppenteller, Eßlöffel, Theelöffel, "ein halbes Ei dick".
  The only definition in the book is in the table of contents: "1 Maß
  gleich 1 Quart" (line 172).
- **Licence.** The work is in the public domain (Davidis died 1876).
  The DTA transcription is CC BY-SA 4.0 (book page, "Verfügbarkeit",
  read 2026-11-22). Culina takes amounts as facts and writes the method
  in its own words, so no text of the transcription is copied; the
  source line still names the DTA as transcriber.
- **The file.** The plain text is
  `https://www.deutschestextarchiv.de/book/download_txt/davidis_kochbuch_1849`.
  The server answers a page with a script that sets the cookie
  `verified=1` and reloads; a client without scripts sends the cookie
  itself (`curl -b verified=1 ...`) and gets 963 kB of plain text with
  the long s (ſ) and a page marker `[printed page/image]` before each page.
  The text is not committed; the dish files give the printed page and
  the link to the page image (`.../book/view/davidis_kochbuch_1849?p=<image>`).
- **Hosts.** `deutschestextarchiv.de` and `www.deutschestextarchiv.de`
  are reachable (read 2026-12-02); `de.wikipedia.org` for the Prussian
  units.

# The units

The book's units are Prussian, and the sizes are those of the 1816
ordinance[^mgo], in `packages/engine/data/source-units.json`
(`pr-pfund`, `pr-loth`, `pr-quart`; the table of old measures that
several classics can share, next to `units.json`):

| Word  | Size                                                     | Where read                                                                                   |
| ----- | -------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Pfund | 467.711310 g (1/66 of a Prussian cubic foot of water)    | 1816 ordinance § 18; also the shopkeepers' weight, § 21 (32 Loth)                            |
| Loth  | 14.6159784375 g (1/32 Pfund)                             | § 21: the pound is divided into 32 Loth, the Loth into 4 Quentchen; the article gives 14.616 |
| Quart | 1145.03744 ml (64 Prussian cubic inches of 0.01789121 l) | § 13: the Quart is a third of the Metze, 64 cubic inches; the article gives 1.145 l          |
| Maß   | one Quart                                                | the book's own line: "1 Maß gleich 1 Quart"                                                  |

Not sized, so written without an amount (the project's rule for a
household measure no source sizes, as for the "EL" of
`unit-words.json`): Eßlöffel, Theelöffel, Obertasse, Tasse, Messerspitze,
Suppenteller, Rührlöffel, Flasche. The dish says so in a `sourceNote`
and quotes the book's words. Only the Prussian units of the ordinance
are sized from a source; nothing was read from memory.

# The dishes

"Page" is the printed page of 1849; the dish file links the page image.
Every file follows one recipe; the amounts are the book's, in its units.

| Dish file             | 1849 place (chapter, number, page)                            | What changed against the Milwaukee text                                                                                                                             |
| --------------------- | ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| eierkuchen            | Eier-, Milch- und Mehl-Speisen, 55, p. 150 (batter of 52)     | 8 eggs and ¼ Maß milk with the book's units; flour is one spoonful of no size; no cinnamon, no fat named (butter settled)                                           |
| rote-gruetze          | same chapter, 20, p. 140                                      | not a berry pudding but ground rice and currant juice; every measure is a household measure, so no amounts; the liquid for the rice is settled (water)              |
| egg-noodles           | same chapter, 29, p. 143                                      | 8 to 10 persons now stated by the book (8 entered); finished in milk and butter and covered with browned rusk crumbs                                                |
| milchsuppe            | Suppen, IV, 45, p. 44                                         | 1 Maß milk, 2 yolks; potato flour settled for "Stärke oder Kartoffelmehl"; persons now settled (the book names none)                                                |
| potato-soup-fine      | Suppen, 24, p. 36                                             | the nearest dish: a plain soup on meat or bones, no "very fine" potato soup in 1849; no amounts at all, not vegetarian; the file keeps its id                       |
| kartoffelkloesse      | Klöße, 19, p. 238                                             | 6 eggs; the potatoes, flour and butter are sized in plates, spoons and cups, so no amounts                                                                          |
| holl-sauce            | Saucen, 30, p. 272                                            | 4 to 5 yolks, ¼ Pfund butter (the fraction the Milwaukee texts lost), sugar added                                                                                   |
| napfkuchen            | Backwerk, 102 (No. 1), p. 316                                 | the Rodon cake: ¾ Pfund butter, 20 yolks and 15 whites, ¼ Pfund each of almonds and sugar, 1 Pfund flour, ⅛ Maß milk, 3 Loth yeast (the amounts that were left out) |
| frikandelle           | Fleischspeisen aller Art, 29, p. 182                          | 1½ Pfund beef, 8 Loth suet, 4 eggs, 1½ Loth salt, 5 Loth crumbs (the fractions that were left out); the cream of the 1904 text is not in 1849                       |
| sauerbraten           | same chapter, 7, p. 175, method of 6 (Beef à la Mode), p. 174 | 8 to 10 Pfund of beef, 8 days in beer vinegar, ¼ Pfund fat; onions, carrots and bay leaves as the book says                                                         |
| marinierte-heringe    | Fische, 66, p. 75                                             | herring soaked in milk, layered with shallots, capers, cloves, pepper, lemon and bay, boiled vinegar; the book gives no number of herrings (8 settled)              |
| baked-potatoes-cheese | not found                                                     | **dropped** (below)                                                                                                                                                 |

# The dish that is not in 1849

No baked potatoes with cheese stand among the potato dishes (Nos. 73 to
95, lines 8532-8816 of the text) or the Aufläufe. The closest dish with
cheese is "Macroni oder Nudeln mit Parmesankäse" (Eier-, Milch- und
Mehl-Speisen, 32, p. 144) and the Parmesan soufflé of No. 26, and the
shipped list already has a Parmesan soufflé. The dish was itself a
replacement in 2026-11 for a dish with too few amounts, so it is
**dropped**, not replaced by a dish that merely keeps the number at 12:
the German classics are now 11 ([selection](classic-selection.md#davidis-1849-issue-31)).
Copies a person kept in the notebook are copies and stay.

# Checked

Each dish was transcribed from the text file and compared with it line
by line by a second agent session
([review](../../../docs/reviews.md)). Not verified by anyone: the
transcription against the page images; the Prussian sizes against the
ordinance itself (read through the Wikipedia article that quotes it).
