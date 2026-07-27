# Design & UX

The bar: a nine-year-old and a seventy-year-old should both be able to open this app
and know what to do, in any of our supported languages, without a tutorial.

---

## 1. Principles

1. **The Qur'an is the interface.** The Arabic text is the largest, calmest, most
   generously spaced thing on screen. UI chrome recedes. If a decoration competes with
   the ayah, the decoration is wrong.
2. **One obvious action per screen.** Duolingo's real lesson isn't gems — it's that
   you always know what the next tap is. We take that and nothing else.
3. **Never gate scripture.** No lives, no hearts, no "come back tomorrow to continue
   reading." Learning features can be paced; *reading the Qur'an is never blocked.*
4. **Progress is personal.** No public leaderboards ranking people by Qur'an. Comparison
   is corrosive here. Progress is shown against your own past only.
5. **Fail gently.** A wrong answer explains itself and moves on. No streaks of shame,
   no red X pile-ups, no losing-life animation.
6. **Offline is the default state**, not a degraded one. Nothing core says "no connection."
7. **Respect the reader's eyes.** Warm backgrounds, AAA contrast on Arabic, full Dynamic
   Type support, and a night mode that is genuinely dark.

---

## 2. Apple Human Interface Guidelines compliance

Concrete rules this codebase follows. Reviewers should treat violations as bugs.

| HIG area | What we do |
|---|---|
| **Layout** | Respect safe areas via `useSafeAreaInsets()`. Never hardcode notch/home-indicator offsets. |
| **Touch targets** | Minimum **44×44 pt**, always. Enforced by the `Pressable` wrapper in `ui/Pressable.tsx`. |
| **Typography** | System font for UI, with **Dynamic Type**. Text scales to accessibility sizes without clipping — layouts use flex + wrapping, never fixed heights around text. |
| **Navigation** | Standard tab bar (max 5 tabs), native push/pop, swipe-back preserved. A back button always says where it goes. |
| **Modality** | Sheets for focused sub-tasks (ayah actions, reciter picker) with a visible grabber. Full-screen modals only for lessons. |
| **Colour** | Semantic tokens; automatic light/dark. Never colour as the *only* signal — tajweed rules also carry a label and an underline pattern. |
| **Motion** | Purposeful, 150–300 ms, spring-based. **Honours `prefers-reduced-motion`** (`AccessibilityInfo.isReduceMotionEnabled`) — all lesson celebration animations degrade to a fade. |
| **Haptics** | Light impact for selection, success notification for lesson completion. Never on error — an error buzz while reciting scripture feels punitive. |
| **Controls** | Native `Switch`, native date/time, native share sheet. No reinvented pickers. |
| **Dark Mode** | First-class, not an inversion. Separately tuned palette. |
| **Accessibility** | Every interactive element has `accessibilityLabel` + `accessibilityRole`. Arabic text carries `accessibilityLanguage="ar"` so VoiceOver switches voice correctly. |
| **Onboarding** | Under 45 seconds, skippable, no account required. The app is usable before you sign up — because you never have to. |
| **Privacy** | No account, no analytics SDK, no tracking. Nothing leaves the device in v1. |

---

## 3. Gamification, done respectfully

This is the hardest design problem in the product. The mechanic must create a daily
habit without ever trivialising the text.

### What we take from Duolingo

- Short, finishable sessions (**3–7 minutes**) with a clear finish line.
- Immediate, specific feedback.
- A visible daily commitment the user chose themselves.
- Spaced repetition driving what you see next.

### What we deliberately reject

| Duolingo mechanic | Why it's wrong here | What we do instead |
|---|---|---|
| Hearts / lives | Gating Qur'an access behind a resource is indefensible. | Nothing gates reading. Lessons are always available. |
| Leaderboards / leagues | Competing over scripture breeds riyāʾ (showing off). | Personal history only. Optional private circles (v2) show *presence*, not ranking. |
| Streak-loss panic notifications | Manufactured guilt attached to worship. | Neutral reminder at a time the user picks. If a day is missed, the app says "welcome back" and offers a 2-minute return session. |
| Gems, shop, cosmetic currency | Turns the Qur'an into a token economy. | No currency. |
| Cartoon mascot reactions | Tonally wrong over revelation. | Quiet typographic celebration, gold illumination. |
| Aggressive push notifications | — | Max one per day, user-scheduled, silenceable in one tap. |

### The mechanics we do ship

- **Wird** — your daily portion. You choose it in onboarding (1 ayah → 1 page). It is
  a *commitment*, not a quota, and you can change it any time without penalty.
- **The Chain** — consecutive days of practice, shown as a growing illuminated chain.
  Milestones at 7 / 30 / 100 / 365.
- **Rukhsah (رخصة)** — a "concession." Everyone gets 2 per month, automatically applied
  to a missed day. Named after the genuine Islamic concept of dispensation, so the
  mechanic teaches something instead of just being a streak-freeze. Travelling, ill, or
  menstruating users can pause the chain entirely without breaking it — the app never
  asks why.
- **Light** — a quiet measure of practice done (ayat reviewed, rules learned). Shown on
  your own progress screen. Not spendable, not comparable to anyone.
- **Mastery per ayah** — 5 levels: *Seen → Read → Understood → Recited → Memorised*.
  This is the real progress model, and what SRS schedules against.

---

## 4. Design system

Source of truth: `apps/mobile/src/theme/`.

### Spacing — 4pt grid

`xs 4 · sm 8 · md 12 · lg 16 · xl 24 · xxl 32 · xxxl 48`
Screen gutter is `lg` (16). Cards use `lg` internal padding.

### Radii

`sm 8 · md 12 · lg 16 · xl 24 · full 999`
Cards `lg`. Buttons `full`. This soft, fully-rounded button shape is a big part of the
friendly feel — it is the one Duolingo-adjacent cue we keep, because it reads as
approachable to a child without being childish.

### Elevation

Two levels only. `card` (subtle, y2 blur8 at 6% ink) and `sheet` (y-8 blur 24 at 12%).
On dark, elevation is expressed with surface lightness, not shadow.

### Type scale

| Token | Size / line height | Weight | Use |
|---|---|---|---|
| `display` | 34 / 41 | 700 | Screen titles |
| `title` | 28 / 34 | 700 | Section heads |
| `headline` | 20 / 25 | 600 | Card titles |
| `body` | 17 / 22 | 400 | Default |
| `callout` | 16 / 21 | 400 | Translations |
| `footnote` | 13 / 18 | 400 | Attribution |
| `caption` | 12 / 16 | 500 | Labels |
| `arabic` | 32 / 64 | — | **Ayah text. Line height is 2× on purpose** — Arabic diacritics need the vertical room, and cramped tashkeel is the #1 legibility failure in Quran apps. |
| `arabicLg` | 40 / 80 | — | Focus / memorisation mode |

All Latin sizes multiply by the Dynamic Type scale. Arabic size is controlled by its
**own** user setting (a slider in the reader), independent of system text size — readers
want big Arabic with small UI, and no other app gets this right.

### Tajweed colour semantics

| Rule | Light | Dark | Meaning shown on tap |
|---|---|---|---|
| `ghunnah` | `#7C3AED` | `#A78BFA` | Nasalisation, 2 counts |
| `idgham` (all) | `#0891B2` | `#22D3EE` | Merging |
| `ikhfa` | `#DB2777` | `#F472B6` | Concealment |
| `iqlab` | `#EA580C` | `#FB923C` | Conversion to *m* |
| `qalqalah` | `#CA8A04` | `#FACC15` | Echo/bounce |
| `madd_2` | `#16A34A` | `#4ADE80` | Prolong 2 counts |
| `madd_246` | `#15803D` | `#22C55E` | 2, 4 or 6 counts |
| `madd_6` | `#166534` | `#16A34A` | Prolong 6 counts |
| `hamzat_wasl` | `#94A3B8` | `#64748B` | Not pronounced when continuing |
| `silent` | `#94A3B8` | `#64748B` | Not pronounced |
| `lam_shamsiyyah` | `#94A3B8` | `#64748B` | Assimilated *lām* |

Colour is never the only channel — tapping any coloured span opens a plain-language
explanation, and a "labels" accessibility mode adds a rule abbreviation above the span.

---

## 5. Information architecture

Five tabs, matching HIG guidance:

```
Today      the daily loop — wird, lesson, review. The default tab.
Read       mushaf: surah/juz/page browsing, full reader, search
Learn      the tajweed & grammar curriculum, in units
Review     memorisation (SRS queue) and your mastery map
You        progress, settings, downloads, about, donate
```

**Today** is the home screen and carries the entire habit loop, so a returning user's
first tap is always correct:

```
┌─────────────────────────────────┐
│  Assalamu alaikum, Wahab        │
│  Chain · 12 days     [ ⛓ gold ] │
├─────────────────────────────────┤
│  TODAY'S WIRD                   │
│  Al-Mulk 1–5                    │
│  ████████░░░░  3 of 5 ayat      │
│  [        Continue        ]     │  ← single primary action
├─────────────────────────────────┤
│  REVIEW  · 8 ayat due           │
│  LESSON  · Ikhfa, part 2        │
└─────────────────────────────────┘
```

---

## 6. Localisation & RTL

Full detail in `LOCALIZATION.md`. Design-level rules:

- **Every** string comes from the i18n catalogue. A literal user-facing string in a
  component is a bug.
- Layouts are RTL-safe: `start`/`end`, never `left`/`right`. Verified in Arabic and Urdu.
- The Qur'anic Arabic is **always RTL and always the mushaf font**, regardless of UI
  direction — it is content, not interface.
- Numerals follow the UI locale (Arabic-Indic ٤٥٦ where appropriate), but ayah numbers
  inside the mushaf always use the traditional Arabic-Indic marker.
- Launch languages: English, Arabic, Urdu, Indonesian, Turkish, French, Bengali,
  Malay, Hausa, Spanish. Chosen by Muslim population, not by GDP.
- Never concatenate translated fragments. Use ICU plurals and named interpolation.

---

## 7. Accessibility beyond HIG minimums

- **Dyslexia-friendly option** for Latin text.
- **Tajweed-colourblind mode** — patterns and labels instead of hue.
- **VoiceOver** reads Arabic with the correct voice via `accessibilityLanguage`.
- **Reduced motion** removes all celebration animation.
- **Large-text audit**: every screen must be usable at the largest accessibility size.
  This is a release checklist item, not a nice-to-have.
- **One-handed reach**: primary actions sit in the bottom third of the screen.
