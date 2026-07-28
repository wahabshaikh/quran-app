# Scholarly review packet

Prepared for a qualified reviewer (ideally with ijāzah). **Nothing in this
packet is signed off.** Rules marked `review` stay hidden in the default UI
(`DEFAULT_VISIBLE_RULES` in `apps/mobile/src/theme/tokens.ts`) until you say otherwise.

How to use: walk each section, tick Pass / Needs fix, note the fix inline.
Return this file (or a signed copy) before App Store release.

---

## 1. Tajweed curriculum lessons

Source: `apps/mobile/src/features/curriculum.ts`

### 1.1 `u1l1` — Madd

- **Rule:** `madd_2`
- **Title key:** `tajweed.madd_2`
- **File:** `apps/mobile/src/features/curriculum.ts`

**Body**

Some vowels are held longer than others. When alif follows a fatha, waw follows a damma, or ya follows a kasra, the sound stretches for two counts — about as long as it takes to say "one, two" quietly.

This is the most common rule in the Qur'an. You are almost certainly already doing it.

**Takeaway**

Alif after fatha, waw after damma, ya after kasra → hold for two counts.

- [ ] Pass
- [ ] Needs fix: ________________________________

### 1.2 `u1l2` — Ghunnah

- **Rule:** `ghunnah`
- **Title key:** `tajweed.ghunnah`
- **File:** `apps/mobile/src/features/curriculum.ts`

**Body**

When noon or meem carries a shadda, the sound resonates through the nose and is held for two counts before you move on.

Put a finger lightly on your nose and say "inna". You should feel it buzz. That buzz is the ghunnah.

**Takeaway**

Noon or meem with shadda → hold the nasal buzz for two counts.

- [ ] Pass
- [ ] Needs fix: ________________________________

### 1.3 `u1l3` — Qalqalah

- **Rule:** `qalqalah`
- **Title key:** `tajweed.qalqalah`
- **File:** `apps/mobile/src/features/curriculum.ts`

**Body**

Five letters — ق ط ب ج د — bounce slightly when they carry a sukun. The sound echoes without you adding a vowel to it.

The mistake to avoid is turning the echo into a full vowel: it is "ab", not "aba".

**Takeaway**

ق ط ب ج د with sukun → a light bounce, never a vowel.

- [ ] Pass
- [ ] Needs fix: ________________________________

### 1.4 `u2l1` — Hamzat al-Wasl

- **Rule:** `hamzat_wasl`
- **Title key:** `tajweed.hamzat_wasl`
- **File:** `apps/mobile/src/features/curriculum.ts`

**Body**

The alif with a small sad above it (ٱ) is a "connecting hamza". If you begin reciting from it, you pronounce it. If you arrive at it from the previous word, you skip straight past it to the next letter.

This is why "bismillah" is not "bism-illah" with a pause.

**Takeaway**

Starting fresh → pronounce it. Continuing → glide over it.

- [ ] Pass
- [ ] Needs fix: ________________________________

### 1.5 `u2l2` — Lam Shamsiyyah

- **Rule:** `lam_shamsiyyah`
- **Title key:** `tajweed.lam_shamsiyyah`
- **File:** `apps/mobile/src/features/curriculum.ts`

**Body**

The lam of "al-" is sometimes silent. When the letter after it is one of the fourteen "sun letters", the lam disappears and that letter doubles instead.

You can spot it without memorising the list: if the letter after the lam carries a shadda, the lam is silent.

**Takeaway**

Shadda on the letter after "al-" → the lam is silent.

- [ ] Pass
- [ ] Needs fix: ________________________________

### 1.6 `u3l1` — Idgham with Ghunnah

- **Rule:** `idghaam_ghunnah`
- **Title key:** `tajweed.idghaam_ghunnah`
- **File:** `apps/mobile/src/features/curriculum.ts`

**Body**

A silent noon or tanween followed by ي ن م و merges into that letter, carrying the nasal buzz with it. The noon is no longer heard as a separate sound.

**Takeaway**

Noon sakinah + ينمو → merge, with ghunnah.

- [ ] Pass
- [ ] Needs fix: ________________________________

### 1.7 `u3l2` — Idgham without Ghunnah

- **Rule:** `idghaam_no_ghunnah`
- **Title key:** `tajweed.idghaam_no_ghunnah`
- **File:** `apps/mobile/src/features/curriculum.ts`

**Body**

Before lam and ra, the noon merges in the same way — but with no nasal buzz at all. The transition is clean.

**Takeaway**

Noon sakinah + ل ر → merge, no ghunnah.

- [ ] Pass
- [ ] Needs fix: ________________________________

### 1.8 `u3l3` — Iqlab

- **Rule:** `iqlab`
- **Title key:** `tajweed.iqlab`
- **File:** `apps/mobile/src/features/curriculum.ts`

**Body**

Before a single letter — ب — the noon turns into a meem sound, held with a light ghunnah. Your lips close where they otherwise would not.

This happens in only a small number of places in the whole Qur'an, which makes it easy to learn well.

**Takeaway**

Noon sakinah + ب → say meem, with ghunnah.

- [ ] Pass
- [ ] Needs fix: ________________________________

### 1.9 `u3l4` — Ikhfa

- **Rule:** `ikhfa`
- **Title key:** `tajweed.ikhfa`
- **File:** `apps/mobile/src/features/curriculum.ts`

**Body**

For the remaining fifteen letters, the noon is neither fully pronounced nor fully merged — it is hidden. The tongue prepares for the next letter while the sound hums through the nose.

Ikhfa is the most common of the four, so when in doubt, and the letter is not one of the special cases, it is usually this.

**Takeaway**

Noon sakinah + any of the other fifteen → hide it, with ghunnah.

- [ ] Pass
- [ ] Needs fix: ________________________________

---

## 2. Tajweed rule descriptions (UI copy)

Source: `apps/mobile/src/i18n/locales/en.json` — every `tajweed.*.desc`

### `tajweed.ghunnah.desc`

- **Name:** Ghunnah
- **Description:** Hold the nasal sound for two counts.

- [ ] Pass
- [ ] Needs fix: ________________________________

### `tajweed.hamzat_wasl.desc`

- **Name:** Hamzat al-Wasl
- **Description:** Not pronounced when you continue from the previous word.

- [ ] Pass
- [ ] Needs fix: ________________________________

### `tajweed.idghaam_ghunnah.desc`

- **Name:** Idgham with Ghunnah
- **Description:** Merge the noon into the next letter, with nasalisation.

- [ ] Pass
- [ ] Needs fix: ________________________________

### `tajweed.idghaam_no_ghunnah.desc`

- **Name:** Idgham without Ghunnah
- **Description:** Merge the noon into the next letter, with no nasalisation.

- [ ] Pass
- [ ] Needs fix: ________________________________

### `tajweed.idghaam_shafawi.desc`

- **Name:** Idgham Shafawi
- **Description:** Merge the meem into the following meem.

- [ ] Pass
- [ ] Needs fix: ________________________________

### `tajweed.ikhfa.desc`

- **Name:** Ikhfa
- **Description:** Hide the noon sound with light nasalisation.

- [ ] Pass
- [ ] Needs fix: ________________________________

### `tajweed.ikhfa_shafawi.desc`

- **Name:** Ikhfa Shafawi
- **Description:** Hide the meem sound before ba, with nasalisation.

- [ ] Pass
- [ ] Needs fix: ________________________________

### `tajweed.iqlab.desc`

- **Name:** Iqlab
- **Description:** Turn the noon into a meem sound before ba.

- [ ] Pass
- [ ] Needs fix: ________________________________

### `tajweed.lam_shamsiyyah.desc`

- **Name:** Lam Shamsiyyah
- **Description:** The lam is silent; the next letter is doubled.

- [ ] Pass
- [ ] Needs fix: ________________________________

### `tajweed.madd_2.desc`

- **Name:** Madd
- **Description:** Stretch this vowel for two counts.

- [ ] Pass
- [ ] Needs fix: ________________________________

### `tajweed.madd_6.desc`

- **Name:** Madd Laazim
- **Description:** Stretch for six counts.

- [ ] Pass
- [ ] Needs fix: ________________________________

### `tajweed.madd_munfasil.desc`

- **Name:** Madd Munfasil
- **Description:** Stretch for four to five counts — the hamza begins the next word.

- [ ] Pass
- [ ] Needs fix: ________________________________

### `tajweed.madd_muttasil.desc`

- **Name:** Madd Muttasil
- **Description:** Stretch for four to five counts — the hamza is in the same word.

- [ ] Pass
- [ ] Needs fix: ________________________________

### `tajweed.qalqalah.desc`

- **Name:** Qalqalah
- **Description:** A light echo on the letter, without adding a vowel.

- [ ] Pass
- [ ] Needs fix: ________________________________

---

## 3. Grammar glosses (plain English)

Source: `apps/mobile/src/features/grammar.ts`

These labels present Quranic Arabic Corpus morphology codes. They describe
grammar, not rulings, but still need a reviewer's eye (AGENTS.md #2).

### Coarse POS

- `N` → noun
- `V` → verb
- `P` → particle

### Fine category labels

- `ACT_PCPL` → active participle
- `PASS_PCPL` → passive participle
- `VN` → verbal noun
- `ADJ` → adjective
- `PN` → proper noun
- `DEM` → demonstrative
- `REL` → relative pronoun
- `PRON` → pronoun
- `NEG` → negative particle
- `INTG` → question particle
- `COND` → conditional particle
- `CONJ` → conjunction
- `SUB` → subordinating conjunction
- `EMPH` → emphasis particle
- `PRP` → purpose particle
- `VOC` → vocative particle
- `RES` → restriction particle
- `EXP` → exceptive particle
- `CERT` → certainty particle
- `PRO` → prohibition particle
- `ACC` → accusative particle
- `INC` → inceptive particle
- `AMD` → amendment particle
- `SUR` → surprise particle
- `RET` → retraction particle
- `AVR` → aversion particle
- `ANS` → answer particle
- `EQ` → equalisation particle
- `EXH` → exhortation particle
- `SUP` → supplemental particle
- `INL` → disconnected letters
- `T` → time adverb
- `LOC` → place adverb
- `IMPV` → command

### Feature glosses

- `NOM` → nominative (the doer)
- `ACC` → accusative (the object)
- `GEN` → genitive (after a preposition or possessive)
- `MS` → masculine singular
- `FS` → feminine singular
- `MD` → masculine dual
- `FD` → feminine dual
- `MP` → masculine plural
- `FP` → feminine plural
- `M` → masculine
- `F` → feminine
- `S` → singular
- `D` → dual
- `P` → plural
- `1S` → I
- `2MS` → you (m. sg.)
- `2MP` → you (m. pl.)
- `3MS` → he / it
- `3MP` → they (m.)
- `PERF` → past tense
- `IMPF` → present/future tense
- `IMPV` → command
- `ACT` → active
- `PASS` → passive
- `DET` → definite
- `INDEF` → indefinite
- `DIST` → distant ("that")
- `ADDR` → addressed to you

- [ ] Pass
- [ ] Needs fix: ________________________________

---

## 4. Tajweed engine confidence gates

Source: `packages/quran-data/scripts/tajweed-engine.mjs`

### Currently visible (`certain`) — coloured by default

- `ghunnah`
- `hamzat_wasl`
- `lam_shamsiyyah`
- `madd_2`
- `qalqalah`

### Computed but hidden (`review`) — do NOT widen `DEFAULT_VISIBLE_RULES` until signed off

- `idghaam_ghunnah`
- `idghaam_no_ghunnah`
- `idghaam_shafawi`
- `ikhfa`
- `ikhfa_shafawi`
- `iqlab`
- `madd_6`
- `madd_munfasil`
- `madd_muttasil`

Known caveats already flagged in the engine comments: noon/meem rules have
orthographic edge cases; longer madds need word-boundary judgement.

- [ ] Certain set confirmed
- [ ] Review set approved for display (list which): ________________
- [ ] Review set must stay hidden

---

## Sign-off

| Field | |
|---|---|
| Reviewer name | |
| Qualification / ijāzah | |
| Date | |
| Verdict | ☐ Ship as-is · ☐ Ship with listed fixes · ☐ Do not ship |
| Notes | |
