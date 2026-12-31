# Adding a new adventure

Every published adventure offers the same experience. The checklist below is enforced. `npm test` (and CI)
fails for a published adventure that misses any **required** item, with a message saying what to add. The
admin page **/admin/content** shows the same report. While an adventure is a `draft`, the missing pieces are
only warnings, so you can build it up step by step.

Look at an existing story while you work: `src/content/adventures/het-duivelshuis.ts` (Arnhem) uses every
feature.

## Required

| Feature | Where | Notes |
| --- | --- | --- |
| Eight chapters with a puzzle each, 3 hints (the last is the solution), and journal clues | `content/adventures/<slug>.ts` | Use several puzzle types. Chapter ids are short slugs. |
| An answer key for every chapter | `content/answers.server.ts` | Never in the story file. Accept the answer in every language. |
| **An intro cutscene for every chapter**, and success cutscenes for the key moments | `content/adventures/scenes.ts`, attached in `content/adventures/index.ts` with `withScenes` | Reuse the sets and the positions that existing scenes use, so props stand where the set expects them. A shot can carry its own `fov` (42 unless given; wider for a whole building). Check the frames with `node .shots/capture-arnhem.mjs` (copy it for your slug). |
| **An evidence board** with at least 3 questions | `board` in the story file, plus `board:<id>` keys in `answers.server.ts` | Answer format: `person\|card+card` (built with `board()`). The person must have been met, and both cards must be held, when the question opens; a unit test proves it. Don't give away the finale's answer. |
| **At least one story choice** that changes the story | `choice` on a chapter | Every option must change the final scene (`ending.revealIf`) **and every ending** (`epilogueIf`). Journal notes (`Person.notes[].when`) are a good extra. |
| A 3D artifact for the finale, and a 3D model for every item | `ending.artifact`, `items[].model` | Models are built in code (`ModelSpec`); nothing is downloaded. |
| **The phone**: at least 6 messages, including a voice message, a message the team can reply to, and one from a withheld number | `phone` in the story file | Messages arrive on triggers: `start`, a chapter id, `board:<id>`, `lead:<id>`, `choice:<chapter>:<option>`. Voice messages use the acted device voice until real recordings exist. |
| **Documents** (at least 2) and a **fictional website** page | `documents`, `pages` | Websites live on `.example` addresses and are marked as fiction. A document row can hide a secret (`secret`). |
| **One lead of each kind**: `confront`, `timeline`, `echo`, `listen` | `leads`, with `lead:<id>` keys in `answers.server.ts` | Answers: confront `documentId:row`, timeline the event ids in order (shown scrambled), echo and listen the word or number. The echo view is drawn from a `Facade` and can take a photo of a **public place** (`src`). The imagined view is always labelled "from the author's imagination", never presented as history. |
| **At least 2 secrets** | `secrets` | Hidden in a document row or the echo view; every hiding place must name a real secret. |
| If there is a pursuer: **the catch** | `pursuit.caught`, plus the `recover` key in `answers.server.ts` | What he takes, the puzzle to win it back, and the lost ending. |
| **A case report** of at least 5 questions (each with 3+ options) | `report`, plus the `report` key (`slot=option;…`) in `answers.server.ts` | Nothing is confirmed until 3 answers are right together. Base every answer on something the team can find. |
| **Walk narration** for every chapter after the first | `chapters[].walk` | A line or two heard on the way to the checkpoint. |
| **Trust**: a reply that changes trust, and a message that only trust brings | `replies[].trust`, `phone[].trust` | Warm `+1`, cold `-1`. |
| **Seasons**: a Halloween and a winter message | `phone[].season` | Halloween 25 Oct–2 Nov, winter 1 Dec–6 Jan. |
| **Junior mode**: a kid-friendly line for every puzzle | `puzzle.junior` | Explain the idea, never the answer. |
| **A letter** a week after the case is solved | `ending.letter` | From a character; true for every ending. |
| **A lantern sign** for the meta-mystery | `token` (`order`, `fragment`) | The fragments of all stories form one sentence (see `content/meta.ts`); a new story extends it. |
| **A dossier brief** for the printable case file | `dossier` | Nothing the team should not know before the first message. |
| **A second truth** for replays | `variants`, plus `<last chapter>@<id>` and/or `report@<id>` keys | Another culprit, built on the existing clues, with at least one new phone clue. Add the culprit to the final deduction's choices. |
| Every text in German, English and Arabic | the story and scene files | Arabic is written out, not machine-transliterated. |
| Every English text translated into Dutch | `content/translations/nl.ts`, keyed by the exact English text | `missingTranslations.nl` must stay empty. If you edit an English sentence, edit its Dutch key too. |
| Simulated checkpoints until the route is walked | `checkpoint.simulated: true` | Never present an unvalidated route as tested. |

## Optional (a matter of tone)

- **A pursuer** (`pursuit`): hints bring someone closer. It suits tense stories; the family story has none on purpose.
- **Interrogations, Morse, the cipher wheel, mirrored writing**: use whatever fits the story.

## Route data gate

Run `npm run check:routes` from the repository root after `npm ci`. It reads the registered
adventures (including drafts), not a copy of the routes. No account, GPS, camera or network is
needed. The same check runs before `npm run build`, including in CI. A direct `next build`
bypasses npm lifecycle scripts: run the check explicitly if using that entry point.

- Each issue gives the adventure and field. Chapter indexes start at zero. Published data errors
  exit with status 1 before Next builds; draft findings are warnings. Published stories take priority
  when a draft copies one of their QR codes. The read-only admin content check shares the story checks.
- Every GPS-enabled or non-simulated checkpoint needs coordinates. Any supplied pair must be finite,
  with latitude in [-90, 90] and longitude in [-180, 180]. A simulated manual-only stop needs neither
  a pin nor a QR code. A stop with `qr` enabled needs a non-blank code without surrounding whitespace,
  unique across active stops. QR matching is case sensitive; the report never prints the payload.
- Text checks include missing language keys, empty strings, blank lines in lists and Dutch lookups
  that fell back to English, including in walk narration and scenes. The CLI also checks city,
  route-presentation and Marktbel texts. Marktbel has no physical stops. This is not a language-quality review.

A passing report is **not outdoor clearance**. Simulated stops are counted separately. Walk each route,
check safety and accessibility, test real GPS and the printed codes on site and record the results
before changing its status. For Arnhem see [the pilot checklist](ARNHEM-PILOT.md).

## Player-facing route status

Use `routeStatus` in `src/content/route-status.ts` for every view. New stories default to **Digital demo**.
Marktbel is a **Play at home** case, not a walk. Price, access, play mode, GPS, QR and a green
`npm run check:routes` never grant field approval.

1. Prepare the final candidate on a private branch without `fieldReview`. After walking the
   **entire** route, checking safety, accessibility, GPS and printed QR codes, update the exact
   meeting point, directions, translations and reviewed stops (`simulated: false`). Test the final
   candidate on site. Do not mark an unvisited stop as real.
2. Run `npm run check:routes` or expand **Route version** in the admin content check. Record the
   complete `route-v1:…` value and ordered checkpoint IDs with the field notes for that candidate.
   Both checks are read-only. The version is a change detector, **not** evidence of a walk.
3. Only after explicit human approval, add `fieldReview` in the adventure source with `approved: true`,
   `stops` (the recorded IDs in order) and `version` (the exact recorded string). Use literal values,
   never a function of live data. Keep evidence and personal details outside the public story.
   Recheck the version, mobile views, all languages, signage and route-specific tests before release.

The server checks the recorded SHA-256 against the route in the current build. It covers the story
and city identifiers, distance, meeting area and website start directions, accessibility, instructions,
ordered chapters and stops, GPS and map positions, simulation flags, verification methods, exact QR
values, stop names and walking narration in every language. Price, artwork, puzzle and story prose
are not directions and do not invalidate a review. Keep navigational text in the reviewed fields.
Changing the fingerprint schema requires a new version prefix and renewed review.

A draft, simulated stop, missing approval or mismatch cannot display **Tested on site**. A stale
or incomplete approval blocks publication. Remove `fieldReview` to return to a digital demo; never
just replace the version to silence a mismatch. Review again after any material change, including
street closures or a QR sign moved in the real world. Software cannot detect those changes or
revoke a badge on an older offline copy until the device receives updated content.

## Checks before you open a pull request

```
npm run typecheck
npm test
npm run test:e2e
```

Then add a walkthrough to `tests/e2e/` that plays the adventure to the end, including its story choice
(see `duivelshuis.spec.ts`).
