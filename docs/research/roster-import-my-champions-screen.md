# Roster import from the My Champions screen

Second in-game screen supported by `packages/roster-import` (issue #82), next to the Battle Deck ([#81](roster-import-from-screenshots.md)). Many players screenshot this screen because it lists the whole roster in a few shots.

## What the screen shows

A grid of 6 cards per row (phone in landscape). Per card:

| Field     | On the card                                | How it is read                                                                                                                                                        |
| --------- | ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Champion  | Name printed under the stars               | OCR of the name line, fuzzy match against our champion names, the class breaks ties                                                                                   |
| Rarity    | Number of stars                            | Star blobs, measured by the outermost star of the card                                                                                                                |
| Awakened  | Star colour: silver = awakened, gold = not | Colour majority inside the star row. Awakened is the same as a signature above 0                                                                                      |
| Class     | Icon next to the rating                    | Average hue of the icon, as on the Battle Deck                                                                                                                        |
| Ascension | Number on the winged badge, bottom right   | Gold wings = badge present; the digit is read with the Battle Deck reader (a thin "1" is recognised by its shape, other digits by OCR at several sizes). No badge = 0 |
| Rank      | Not shown                                  | -                                                                                                                                                                     |
| Signature | Not shown (only whether it is above 0)     | -                                                                                                                                                                     |

Ignored: the rating (it depends on rank, signature and unlocked domains, so it cannot be turned back into a rank), the relic icon, the awakening-materials indicator. The red icon at the top right means the champion is on war defence; it will be used by the war defence work, not here.

The bottom row of cards is usually cut off by the screen. Those cards are flagged `clipped`, and the same champion shown in two overlapping screenshots is merged (champion + star level is the key).

## Hybrid with the Battle Deck

Rank and signature are only on the Battle Deck, so the two screens are combined, with the Battle Deck as the authority (maintainer decision, 2026-12-19):

- **Battle Deck card**: rank and signature are read. They replace whatever was stored, estimates included, and clear the "to verify" flags.
- **My Champions card, new entry**: rank defaults to the maximum for the rarity (7★: R4), signature to the maximum (99 up to 4★, 200 from 5★); both are stored as **estimated** (`rank_estimated`, `signature_estimated`).
- **My Champions card, existing entry**: never replaces a rank or signature that was typed or read. Gold stars are a read signature 0. Silver stars on an entry stored as 0 mean the entry is out of date: the signature is estimated again.
- Ascension is read on both screens and replaces the stored value when it was read.
- A manual edit clears both flags.

The roster shows estimated numbers with a question mark (`R4?`, `Sig 200?`), has a "To verify" filter, and a "Verify" action that sets a rank and/or signature for all the champions in view whose numbers are guesses, or confirms them as they are.

## Layout detection

Stars are 20 px blobs about 37 px apart at 2556x1179 and touch the portrait, so some of them merge with bright art and are lost. The layout therefore:

1. finds rows of stars and the star pitch (measured over all neighbouring pairs, because the card pitch is a fixed multiple of it and a small error adds up across 6 columns);
2. finds the card grid by letting each cluster of stars vote for the card centres it could belong to, for 1 to 7 stars;
3. counts the stars of a card from the star farthest from its centre, since stars are centred on the card.

The two screens are told apart by the size of the stars. The Battle Deck layout goes first and only accepts its own star size, which it measures reliably (25 px, against 37 px here). The My Champions layout must not go first: on a Battle Deck screenshot that is slightly brighter or smaller, as a phone can deliver it, it may find a few cards that are not there ([#154](https://github.com/Jonny993/mcoc-alliance-hub-poc/issues/154)). A Battle Deck with stars of another size is the last thing tried.

## Accuracy

Measured by eye on one real screenshot (12 cards, all 7★): cards found 12/12, stars 12/12, class 12/12, ascension 12/12, awakened 12/12, names 12/12 (one with an OCR slip, `BARON ZeEMO`, still matched at 0.91). This is a single sample from a single phone; more screenshots (other phones, lower rarities, gold stars, cards without a badge) are needed before the numbers mean anything.

`pnpm --filter @mcoc/roster-import exec tsx scripts/benchmark-my-champions.ts` prints what is read on every card of the screenshots in `.data/roster-screenshots/` (git-ignored; game images are never committed).

## How it is wired

- `readScreenshot` tries the layouts in the order of `defaultLayouts` (see [Layout detection](#layout-detection)) and reads each My Champions card with `readMyChampionsCard`. The names to match come from the `champions` option.
- `mergeReadings` combines the sightings of one champion at one rarity: rank and signature come from the Battle Deck when it was seen, awakened and ascension from whichever screen showed them. Cards seen only on My Champions have `rank` and `signature` null.
- The review screen turns missing rank and signature into the usual values flagged "to verify". Changing a value in the review confirms it.
- On save, `resolveReviewedRow` keeps the numbers already in the roster when the review only guessed, so importing My Champions never overwrites a rank or signature that was typed or read.

## Not done yet

- Portrait matching as the main way to identify a card on this screen (today it is only the fallback when the name does not match well).
- Champion names printed on the card can differ from our names (suffixes in brackets are ignored); a name map may be needed after more samples.
- The war defence flag (red icon) is not stored.
