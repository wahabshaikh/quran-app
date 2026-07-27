# App Store metadata — Sanad v1.0

Copy-paste into App Store Connect. Keep the privacy answers aligned with
`docs/PRIVACY.md` and the in-app Privacy screen.

## Listing

| Field | Value |
|---|---|
| **Name** | Sanad |
| **Subtitle** | Read and understand the Qur'an |
| **Bundle ID** | `com.wahabshaikh.sanad` |
| **SKU** | `sanad-ios` |
| **Primary category** | Education |
| **Secondary category** | Reference |
| **Content rights** | Does not contain third-party content that requires extra clearance beyond attributed open sources (see Sources screen) |
| **Age rating** | 4+ |
| **Price** | Free |

## Promotional text (170)

The chain reaches you. A calm, offline mushaf that teaches what you are reading — tajweed, word meaning, and a daily habit that never gates the Qur'an.

## Description

Sanad is a Qur'an app for reading every day, learning tajweed, and understanding the meaning — free forever, with no ads and no account.

**Read**
• Full Uthmani text, offline
• Tajweed colouring you can tap for an explanation
• Translation and transliteration toggles
• Continuous recitation audio, downloadable per surah

**Understand**
• Word-by-word English gloss, root, and grammar
• Classical tafsir as an optional download
• Every other place a root appears in the Qur'an

**Learn and remember**
• A short tajweed curriculum built on real ayat
• Spaced repetition for memorisation
• A daily wird and a chain that never shames you for a missed day

**Designed with care**
• Works fully offline once installed
• Nothing you do leaves your device — no analytics, no accounts
• Light and dark, Dynamic Type, VoiceOver labels
• Free forever. A quiet optional tip jar if you want to support it

Sanad honours the chain of teachers who carried the Qur'an to us. It does not replace a real teacher, and it will never pretend to.

## Keywords (100 chars)

quran,qur'an,tajweed,mushaf,ayah,surah,memorise,arabic,islam,offline,wird

## What's New (1.0.0)

First release. Read the Qur'an offline, study each word, learn tajweed, and keep a gentle daily chain.

## Privacy nutrition labels (App Store Connect)

| Data type | Collected? | Linked to identity? | Used for tracking? |
|---|---|---|---|
| Contact Info | No | — | — |
| Health & Fitness | No | — | — |
| Financial | No | — | — |
| Location | No | — | — |
| Sensitive Info | No | — | — |
| Contacts | No | — | — |
| User Content | No | — | — |
| Browsing History | No | — | — |
| Search History | No | — | — |
| Identifiers | No | — | — |
| Purchases | No | — | — |
| Usage Data | No | — | — |
| Diagnostics | No | — | — |
| Surroundings | No | — | — |
| Body | No | — | — |
| Other Data | No | — | — |

Privacy Policy URL: host `docs/PRIVACY.md` at a stable HTTPS URL before submission
(the product domain is not yet live — use a GitHub Pages / personal site interim URL
and update `BRAND.siteUrl` when `sanad.app` is acquired).

Support URL: same host, or `mailto:hey.wahabshaikh@gmail.com`

## Screenshot brief

Capture at iPhone 6.7" and 6.1". Largest Dynamic Type optional sixth frame.

1. **Today** — wird card + chain badge
2. **Reader** — Al-Fatihah with tajweed colour, translation on
3. **Word study** — word grid with English gloss under each word
4. **Learn** — a lesson mid-quiz
5. **You** — privacy one-liner visible

Inject an Arabic face before capture on headless web (see `docs/TODO.md` §D3).

## Review notes for Apple

- No account required. The app is fully usable offline after install.
- Optional network: audio (EveryAyah), translations, tafsir — user-initiated only.
- Religious educational content; no user-generated content, no social features.
- Export compliance: `ITSAppUsesNonExemptEncryption = false` (HTTPS only).
