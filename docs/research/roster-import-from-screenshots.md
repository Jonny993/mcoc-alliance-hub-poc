# Roster import from screenshots

Research spike for issue [#54](https://github.com/Jonny993/mcoc-alliance-hub-poc/issues/54), carried out on 2026-12-18. Desk research only: no code was written and no game screenshot was analysed yet, so every accuracy statement below is an **estimate to be confirmed by the benchmark** proposed at the end.

## Question

Can a member fill in their roster (M5) by uploading screenshots of the in-game roster, using only free and open-source tools, as a reusable module?

## Constraints

- Free and open-source only. No paid OCR or vision API, no paid library (maintainer requirement).
- Next.js on Vercel Hobby, Neon Postgres ([ADR 0004](../adr/0004-postgresql-on-neon-with-drizzle.md), [ADR 0009](../adr/0009-hosting-on-vercel-hobby.md)).
- No extraction from game files, and no Kabam image committed to the public repository ([ADR 0011](../adr/0011-game-data-from-the-mcoc-wiki.md)). Test screenshots therefore stay local in the git-ignored `.data/`.
- Mobile first: members will use a phone, often over mobile data.
- Reusable: the recognition logic must not depend on the app (pure TypeScript package, image in, structured result out).

## What we need to read

| Field     | Where it is on the screenshot                          | Difficulty                                                      |
| --------- | ------------------------------------------------------ | --------------------------------------------------------------- |
| Champion  | Portrait on the roster card (name plate where present) | Main problem: ~340 classes, stylised art, same art across tiers |
| Stars     | Row of star icons on the card (colour tells 1–7★)      | Easy: count and colour of small icons                           |
| Rank      | Rank badge or number on the card                       | Easy to medium: small digits                                    |
| Signature | Number, shown only on some screens or after tapping    | Medium: may not be on the roster grid at all                    |
| Ascension | Visual marker on the card                              | Unknown until real screenshots are checked                      |

Which of these fields really appear on the grid, and which need the champion detail screen, **must be verified on real screenshots** before the design is final. The recommendation assumes the grid shows portrait, stars and rank, and that signature level may need a second screenshot type.

## Options

### A. Text OCR only (Tesseract.js)

[Tesseract.js](https://www.npmjs.com/package/tesseract.js) (Apache-2.0, WebAssembly, runs in the browser or Node) reads text.

- Good for: champion names on name plates, rank and signature digits (with a digit whitelist and a cropped, upscaled region).
- Weak for: stylised game fonts and text over busy art, so raw accuracy on full screenshots is poor. It reads **text, not pictures**, so it cannot identify a champion that has no name label.
- Cost: free; the language data is a download of a few MB, cached by the browser.

### B. Portrait matching against the wiki portraits

Cut each card out of the screenshot and find the nearest champion portrait from the ones the wiki already gives us ([ADR 0011](../adr/0011-game-data-from-the-mcoc-wiki.md)).

1. **Perceptual hash** (pHash/dHash): tiny, fast, no model. Fragile when the in-game card crop, frame, lighting and size differ from the wiki portrait. Fine as a first filter, not as the decision.
2. **Classic features** (ORB/SIFT with [OpenCV.js](https://www.npmjs.com/package/@techstark/opencv-js), Apache-2.0, ~15 MB unpacked): more robust to scale, heavier, fiddly to tune per card.
3. **Embeddings** from a small vision model (CLIP or DINOv2 style) run with [Transformers.js](https://www.npmjs.com/package/@huggingface/transformers) (Apache-2.0) or [ONNX Runtime Web](https://www.npmjs.com/package/onnxruntime-web) (MIT) on WebAssembly or WebGPU. Compare the card's vector with precomputed vectors of the ~340 wiki portraits by cosine similarity. Most robust to crop and colour changes, and "nearest of 340" is a small, closed-set problem, which is much easier than open recognition.

Closed set is the key insight: we never need to recognise "any image", only to pick one of the known champions, and we can show the top 3 candidates for the user to confirm.

Risk: the in-game card art may differ from the wiki portrait (crop, frame, background, per-tier art). If so, matching degrades and we would need extra reference crops. Only a test on real screenshots answers this.

### C. Hybrid (recommended)

Use each tool where it is strong:

1. **Find the cards**: the roster screen is a regular grid with a fixed card aspect ratio, so detect it with simple geometry (edge projections, no ML), tolerant of different phone resolutions.
2. **Identify the champion**: embedding or hash match of the portrait crop (option B), narrowed by OCR of the name plate when present (option A) matched fuzzily against the 340 known names.
3. **Read stars and rank**: count and classify the star icons by colour/template, and OCR the rank digits with Tesseract.js restricted to digits.
4. **Confirm**: every row has a confidence. Low-confidence rows are shown with the top 3 candidates and the user fixes them with one tap. Nothing is saved without the review screen.

### D. Server-side processing on Vercel

Possible but a poor fit:

- Request bodies are limited to 4.5 MB by default and the 20 MiB beta needs a Pro plan; several screenshots per upload would hit the limit. Direct upload to Vercel Blob avoids that but adds a service.
- Functions on Hobby have 2 GB / 1 vCPU, up to 300 s, and a 250 MB uncompressed bundle ([Vercel limits](https://vercel.com/docs/functions/limitations)). `sharp` and a small model fit; a heavy runtime such as `onnxruntime-node` eats most of the bundle budget.
- Uploads cost mobile data, store or transit copyrighted screenshots on our infrastructure, and add per-request compute and failure modes.

### E. Paid or hosted AI (rejected)

Google Vision, Azure, AWS Textract and LLM vision APIs read these screenshots well but are paid or rate-limited. They violate the "no paid software" requirement. They are not considered further, except as a possible future opt-in outside this project's scope.

## Client-side vs server-side

| Aspect              | Client-side (browser)                                    | Server-side (Vercel function)            |
| ------------------- | -------------------------------------------------------- | ---------------------------------------- |
| Cost                | Zero: runs on the member's phone                         | Function time on Hobby limits            |
| Privacy / copyright | Screenshot never leaves the device                       | Screenshot is uploaded and handled by us |
| Upload limits       | None                                                     | 4.5 MB body on Hobby                     |
| Model delivery      | One-time download (cached), a few MB to a few tens of MB | Bundled in the function (250 MB cap)     |
| Speed               | Depends on the phone; WASM is the safe baseline          | Predictable, plus cold starts            |
| Reuse               | Same package can also run in Node for tests and batches  | Same                                     |

Client-side wins on cost, privacy and limits. The recognition package must still run in Node (for the benchmark and for tests), so it should be pure TypeScript over a plain pixel buffer, with no DOM dependency in the core.

## Data and storage

- Reference vectors/hashes for the ~340 champions are **derived data**, computed by a script from the wiki portraits (same source as the app already uses). They are generated at build or import time and kept out of git, like the portrait backup. Whether a derived vector counts as redistribution of the artwork should be reviewed in the ADR; hashes are the safer choice, embeddings are numeric and not reversible to the image in practice.
- Neon stores only the confirmed roster entries (champion, stars, rank, signature, ascension). Screenshots are never stored.

## Estimated accuracy

Without a benchmark these are expectations, not measurements:

| Field     | Expected with the hybrid                             | Main failure mode                        |
| --------- | ---------------------------------------------------- | ---------------------------------------- |
| Champion  | High on first guess, near-complete with top-3 choice | Similar costume variants and look-alikes |
| Stars     | Very high                                            | Odd highlights or overlays on the card   |
| Rank      | High                                                 | Small digits on bright art               |
| Signature | Medium, if shown at all                              | Screen variant, small font               |

The human confirmation step is what makes the feature reliable. The target of the benchmark is: **at least 95% of cards correct after the top-3 suggestion, and at least 85% correct on the first guess**.

## Recommendation

1. Build a **client-side hybrid** recognizer as a standalone workspace package (`packages/roster-import`, pure TypeScript, no React, no database), per option C.
2. Start with the cheapest working version: grid detection, star/rank reading, and **pHash + fuzzy name OCR**. Add embeddings only if the benchmark shows it is needed. This keeps the download small.
3. Always ship the **review screen** (top-3 candidates, one-tap correction), and keep **fast manual bulk entry** (M5) as the baseline. Import is an accelerator, not a replacement.
4. No server-side image processing, no paid API, no screenshot storage.

Known limits: needs real-screenshot validation, Hobby plan cannot do server-side heavy work, signature level and ascension may require extra screen types, game UI changes may break the layout detection (so the detector must be configurable and tested against fixtures).

## Proposed next step

1. Maintainer provides 5–10 of their own roster screenshots (different phones and resolutions, different star tiers) and keeps them local in `.data/roster-screenshots/` (git-ignored). Nothing from the game is committed.
2. Spike issue (after the M5 roster model exists): a Node benchmark script in the new package that runs the pipeline on those files and prints per-field accuracy against a hand-written ground truth file (also kept in `.data/`).
3. Go/no-go and the final choice (hash vs embeddings) recorded as an ADR, then the production feature gets its own issue.

## Open questions

- Which fields does the roster grid actually show on the maintainer's device? (rank, signature, ascension)
- Is the grid's card art the same as the wiki portrait, or a different crop?
- Do members play on a mix of iOS and Android layouts and aspect ratios?
- Legal review of storing derived vectors, before the ADR is accepted.
