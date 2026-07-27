# Brand

## The name: **Sanad** (سَنَد)

**Sanad** is the chain of transmission — the unbroken line of teachers, each of whom
heard the Qur'an from the one before, reaching back to the Prophet ﷺ. It is the reason
the Qur'an we read today is the Qur'an that was revealed. It is Islam's original
guarantee of authenticity.

It is the right name because it is exactly what the product promises:

- **Authenticity** — everything in the app is sourced, attributed, and reviewed. The
  chain is the opposite of a vibes-based religious app.
- **Continuity** — a chain is made of links, added one at a time. That is a daily
  practice, and it is the honest version of a "streak."
- **Connection** — the learner is the newest link. The chain reaches *you*.

**Tagline:** *The chain reaches you.*

### Pronunciation and reach

`SA-nad` — two open syllables, no sounds that are hard for English, Urdu, Malay,
Turkish, French, Hausa or Indonesian speakers. Five letters. Reads correctly at 11pt
under an app icon. A nine-year-old can say it; so can their grandfather.

### An important boundary

Sanad **does not claim to grant an ijāzah**, and must never imply it. A sanad is
conferred by a qualified human teacher, face to face. The app honours the chain — it
does not replace it. Wherever the product touches this (memorisation completion,
tajweed mastery), the copy points the user toward finding a real teacher.

This must be stated plainly in the About screen. Getting this wrong is the fastest way
to lose the trust of exactly the audience we need.

### Names considered and rejected

| Name | Why not |
|---|---|
| Tarteel, Rattil | Same root as the market leader (Tarteel AI). Brand confusion, and an App Store similarity flag. |
| Tibyan | Taken — an accredited Quran-teaching platform already on the App Store. |
| Mishkah | Taken — "Coran Verset Widget Mishkah" is live on the App Store. |
| Iqra, Noor, Ayah, Hidayah | Saturated to the point of invisibility. Dozens of apps each. |
| Wird | Means exactly the right thing (a daily portion of recitation) — but it is a homophone for "weird" in English. Fatal for a global product. Retained as the *in-app term* for the daily portion, where context makes it clear. |
| Rawdah | Refers to the sacred space in the Prophet's Mosque. Presumptuous as a product name. |
| Bustan | Warm, but says nothing about the Qur'an, and scans awkwardly in English. |

> **Swapping the name is a one-line change.** Everything user-facing reads from
> `apps/mobile/src/brand/brand.ts`. Nothing hardcodes the string.

---

## Visual identity

The brief: exceptional, Apple-HIG-native, usable by a child or a grandparent, and
inspired by Duolingo *without being a copy*. The visual answer is to take Duolingo's
**clarity** and reject its **candy**.

### Where the look comes from

Islamic manuscript illumination — specifically the margins of a hand-copied mushaf:
warm parchment, deep ink, restrained gold, and geometry that is precise rather than
decorative. This gives us a palette nobody else in the category owns. The market is
saturated with two looks: mosque-silhouette-at-sunset, and Islamic-green + gold gradient.
We do neither.

### Palette

Semantic tokens, not raw hex, everywhere in code. Defined in
`apps/mobile/src/theme/tokens.ts`.

**Light ("Parchment")**

| Token | Hex | Use |
|---|---|---|
| `bg` | `#FBF7F0` | Warm paper. Never pure white — pure white is fatiguing for long reading. |
| `surface` | `#FFFFFF` | Cards |
| `ink` | `#1C1A17` | Primary text / Arabic |
| `inkMuted` | `#6B6459` | Secondary |
| `accent` | `#0E6E5C` | Deep teal-green. Primary actions. Islamic without being *the* Islamic green. |
| `gold` | `#B0842B` | Achievement, illumination, ayah markers. Used sparingly. |
| `rule` | `#E7DFD2` | Hairlines |

**Dark ("Ink")**

| Token | Hex | Use |
|---|---|---|
| `bg` | `#141310` | Warm near-black, not blue-black |
| `surface` | `#1E1C18` | |
| `ink` | `#F2EDE3` | |
| `accent` | `#3FA98F` | Lifted for contrast on dark |
| `gold` | `#D8AC55` | |

Both themes are verified to **WCAG AA** for body text and **AAA** for the Arabic
reading surface. Non-negotiable: people read scripture in this app for long stretches,
often with older eyes.

### Tajweed rule colours

These are *semantic data*, not decoration, and must stay consistent across the reader,
the lessons, and the Studio. Chosen to remain distinguishable under the three most
common colour-vision deficiencies. Full table in `DESIGN.md`.

### Type

- **Arabic:** a Uthmani mushaf face (KFGQPC Uthmanic Script HAFS). Non-negotiable —
  the Qur'an must look like the mushaf people know. Ships with the app.
- **Latin/UI:** system font (SF Pro on iOS, Roboto on Android). This is deliberate.
  System fonts are what Apple's HIG asks for, they support Dynamic Type properly, and
  they already cover the scripts our localisation needs.
- **Never** set Arabic Qur'anic text in a UI font, and never let it be styled by a
  generic text component. It goes through `<Ayah>` only.

### Mascot

There is **no character mascot**. A cartoon animal cheering you through scripture is
the exact tonal failure we're avoiding. The recurring visual motif is instead the
**chain link / illuminated marker** — it grows as you progress, and it is the shape of
the app icon.

### Icon

An illuminated ayah marker (the rosette that separates verses in a mushaf), rendered
as an interlocking chain link, in gold on deep ink. Instantly legible at 60px, and
distinct in a folder full of green mosque icons.

---

## Voice

- **Calm and plain.** Short sentences. No exclamation marks in religious context.
- **Never gamified about the sacred.** We celebrate *the learner's effort*, never
  score the Qur'an. "You practised every day this week" — not "You crushed Surah Yasin!"
- **Never shaming.** No "You're about to lose your streak!" No guilt notifications.
  Missing a day is a human thing; the app's response is to make returning easy.
- **Reverent, not heavy.** Warm and encouraging. This should feel like a patient
  teacher, not a stern one — and not a slot machine.
- **Attribute everything.** Every translation, tafsir, and recitation names its source.

## Monetisation

Free, forever, for everyone. No ads. No subscription. No paywalled ayat — ever.
A single, quiet, optional link: **buymeacoffee.com/wahabshaikh**, placed in Settings
and once (dismissibly) after a genuine milestone. Never interrupting recitation.
