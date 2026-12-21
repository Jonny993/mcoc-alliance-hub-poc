# Opposing defenders from a screen recording of the war map

Issue [#114](https://github.com/Jonny993/mcoc-alliance-hub-poc/issues/114). The officer records the in-game war map of one battlegroup while scrolling it with a finger, and the app fills the opposing defenders on the attack map. Everything runs in the browser; the video is never uploaded or stored.

## What the recording shows

- Zoom is fixed and the camera only pans, so no perspective correction is needed. The map is read node by node, not as a whole.
- Every defender is an upright card: the node number sits in a dark oval with a thin rim (orange when the node is still to fight, grey once it was fought), the portrait is a fixed distance above it, and its size scales with the oval, so the zoom of a recording is read from the oval's width.
- Once a node has been fought the card disappears and the game shows a small grey tile with a coloured death-count badge, up and to the right of the node.
- Things that get in the way: the interface panels (top bar, tabs, right bar, war progress box), the attackers' pins and path lines, and tooltips that appear when a node is tapped.

## How it is read (`@mcoc/war-video`)

1. **Zoom**: the oval width is found on six frames spread over the video (the ovals are found as dark blobs of the right shape with a bright outline, so nothing of the game's art is stored).
2. **Per frame** (one every half second): find the ovals, read the number inside with Tesseract (digits only), cut the portrait above it, check that a card is really there (metal frame, not a panel drawn over it), and compare the picture with every champion portrait. A fought node is read from its grey tile, compared in greyscale.
3. **Vote**: the same node appears in many frames. Each frame votes with its best ten candidates, weighted by how sure it was; frames with a covered card barely count.
4. **Speed**: the numbers are read by four Tesseract engines side by side; matching stops for a node once ten frames have been matched; the next frame is decoded while the current one is analysed. Reading fewer frames (one a second) or tracking ovals from frame to frame to skip the OCR were tried and rejected: they lose nodes or give wrong numbers.
5. **State** of each node: sure (green, seen in at least three frames with a clear winner), doubt (violet, a guess to check) or missing (red).

The review screen follows the roster import: red first, then violet, then the sure ones. Each node shows the picture from the video next to the guess, quick alternatives, and a search for any other champion. Nothing is saved until the officer confirms; saving only changes the defender of the nodes picked, never the attackers or notes.

## Results

Measured with `pnpm --filter @mcoc/war-video benchmark` on a 65 second recording of one battlegroup (1280x592, zoomed in), against the 371 portraits of mcoc.gg:

|                | Result                                                                                                                 |
| -------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Nodes found    | 50 of 50 seen at least once                                                                                            |
| Green (sure)   | about half, checked by eye: nearly all correct                                                                         |
| Violet (doubt) | a quarter, the right champion is usually among the first suggestions                                                   |
| Red (not read) | about a quarter: nodes covered by the interface in every frame, nodes at the edge of the screen and a few fought tiles |
| Time           | about 45 s in Chromium on a 65 s video                                                                                 |

The two nodes the maintainer confirmed (15 and 20) were right. There is no ground-truth file yet: the figures above come from looking at the picture beside the guess, so treat them as indicative.

## Recording tips

- Zoom in with a pinch: the portraits should be as large as possible (a first recording at the default zoom was too small to match).
- Scroll slowly and evenly over the whole map, and make every node pass through the middle of the screen at least once.
- Do not tap nodes (their panels cover the champions) and avoid the attackers' route overlays if possible.
- One video for each battlegroup. The Boss (node 50) has no oval and is not read: pick it by hand.

## Not covered yet

- The Boss and any node that is hidden in every frame.
- The battlegroup is chosen in the app; the highlighted tab in the video is not checked.
- Champion class from the card frame (it would shorten the suggestion list); the owner's name above the card (the opposing player).

Videos and the game's art are never committed. For tuning, keep recordings and frames under `.data/` (git-ignored).
