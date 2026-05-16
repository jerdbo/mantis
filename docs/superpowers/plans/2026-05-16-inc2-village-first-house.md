# Increment 2 — 村庄首站 · 实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:subagent-driven-development.

**Goal:** Add a knowledge spot near the existing Tent that triggers a "森林营地" info card on ladybug walk-by, per [docs/superpowers/specs/2026-05-16-inc2-village-first-house-design.md](../specs/2026-05-16-inc2-village-first-house-design.md).

**Architecture:** Two data/config edits. Reuse Inc 1.5 KnowledgeSpot + InsectInfoCard mechanism. No new files, no new dependencies.

---

## Task 1: Add forest-camp entry to insects.json + new building category

**Files:**
- Modify: `docs/insects.json`

- [ ] **Step 1: Insert the new entry**

Read `docs/insects.json` first. Add the new entry as the LAST entry in the `insects` array (after the ladybug entry that was added in Inc 1.5). Use `}` → `},` after the previous entry's close brace.

The new entry:

```json
    {
      "id": "forest-camp",
      "name": "森林营地",
      "nameScientific": "Forest Camp",
      "category": "建筑",
      "image": "https://upload.wikimedia.org/wikipedia/commons/thumb/3/3a/Camping_tent_at_dusk.jpg/440px-Camping_tent_at_dusk.jpg",
      "description": "搭在森林边缘的小型营地，用于昆虫观察者临时驻扎。帐篷选址在水源附近，方便夜间观测被光源吸引的飞行昆虫。",
      "habitat": "温带森林边缘，临近水源",
      "funFact": "野外营地选址有讲究：远离蚁巢避免入侵，但又要靠近开花植物以便观察传粉者，距离水源 30-50 米最理想。"
    }
```

- [ ] **Step 2: Add new category**

In the `categories` array, append a new entry as the last item (after the existing `mantis` category):

```json
    {
      "id": "building",
      "name": "建筑",
      "count": 1
    }
```

Don't forget the `,` after the previous category's `}`.

- [ ] **Step 3: Smoke check**

```bash
node -e "const d = require('./docs/insects.json'); const e = d.insects.find(i => i.id === 'forest-camp'); console.log(e ? 'OK: ' + e.name : 'MISSING'); console.log('building category:', d.categories.find(c => c.id === 'building')?.count);"
```

Expected:
```
OK: 森林营地
building category: 1
```

- [ ] **Step 4: Commit**

```bash
git add docs/insects.json
git commit -m "data: add forest-camp entry + building category

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>"
```

---

## Task 2: Add 4th spot in KnowledgeSpotManager

**Files:**
- Modify: `src/Game/World/Components/KnowledgeSpot/KnowledgeSpotManager.class.js`

- [ ] **Step 1: Add the spot**

Read the file first. Find the `SPOT_DEFS` array:

```javascript
const SPOT_DEFS = [
  { position: new THREE.Vector3(-5, 0, 4), color: 0xff6b35, insectId: 'monarch-butterfly' },
  { position: new THREE.Vector3(3, 0, -3), color: 0x00d4aa, insectId: 'jewel-beetle' },
  { position: new THREE.Vector3(-3, 0, -7), color: 0xff85b8, insectId: 'orchid-mantis' },
];
```

Add a 4th entry as the last item (with leading `,` after the orchid-mantis line):

```javascript
  { position: new THREE.Vector3(2.5, 0, -7.5), color: 0xffc857, insectId: 'forest-camp' },
```

- [ ] **Step 2: Smoke check**

The dev server should be running on port 5175 (or wherever Vite picked). HMR will reload.

Open the page, enter the scene. Visually confirm:
- 4 colored glowing rings now visible: orange near (-5, 4), teal near (3, -3), pink near (-3, -7), and **yellow near (2.5, -7.5)** — the new one in the area near the Tent

The Tent should be visible behind/around the yellow ring (Tent is at (2.5, 0.6, -9), spot is at (2.5, 0, -7.5)).

- [ ] **Step 3: Commit**

```bash
git add src/Game/World/Components/KnowledgeSpot/KnowledgeSpotManager.class.js
git commit -m "feat(world): add forest-camp knowledge spot near Tent

Reuses Inc 1.5 mechanism for non-insect content (building POI).

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>"
```

---

## Task 3: Final verification + tag

**Files:** None (verification only)

- [ ] **Step 1: Walk the spec §5 verification checklist**

Open the dev server URL. Click Explore → Click ladybug → WASD walk toward the Tent.

- [ ] Yellow ring visible around the Tent area
- [ ] Walk into yellow ring → 森林营地 card appears with image + description + funFact
- [ ] Card close (ESC or button) → resume walking
- [ ] The 3 original insect spots still work (orange, teal, pink)
- [ ] Possession exit (ESC outside card) still works
- [ ] No console errors

- [ ] **Step 2: Tag**

```bash
git tag -a inc2-village-first-house -m "Increment 2: forest camp knowledge spot (village starter)"
git log --oneline -10
```

---

## Self-Review

- §1 Goal (4th spot near Tent triggering 森林营地 card) → Tasks 1, 2
- §2 Decisions (no new house, reuse all components) → enforced
- §3 File changes (2 files) → Tasks 1, 2 cover both
- §4 Data shape → Task 1 verbatim
- §5 Verification → Task 3
- §6 Out-of-scope → enforced by NOT being in any task

No new types, methods, or files needed. Pure data + config changes.
