# Play & Learn 🎈

Learning games for children: spelling, typing, memory, maths, chess and coding.
The whole site is static HTML/CSS/JS in [`docs/`](docs/), so it can be served by GitHub Pages without a build step.

## Games

| Folder | Game | Modes |
|---|---|---|
| `docs/game1` | 🐍 Snake Words | Word Snake · Python Attack · Time Attack · Math Snake |
| `docs/game2` | 🎹 Piano Typing | Top / Home / Bottom row · All letters · Keyboard · My text |
| `docs/game3` | 🧠 Memory Table | Words (1–3 at once) · Sentences |
| `docs/game4` | 🧮 Brain Games | Brain Chain · Speed Math · Pattern Memory |
| `docs/game5` | 🧭 Word Maze | 5 levels · My sentence |
| `docs/game6` | ♟️ Chess | vs a friend · vs computer (3 levels), English/Hindi hints |
| `docs/programming` | 💻 Coding Lab | Python (8 levels) · Arduino (8 levels) |

## Run it locally

Open `docs/index.html` in a browser, or serve the folder:

```bash
cd docs
python -m http.server 8000
# then open http://localhost:8000
```

## Project layout

```
docs/
├── index.html              # home page (game hub)
├── assets/
│   ├── kit.css             # shared design system (colours, buttons, cards, modals)
│   └── kit.js              # shared helpers: top bar, modals, sounds, confetti, saving
├── common-words.js         # shared word lists and sentences
├── game1 … game6/          # one folder per game
└── programming/
    ├── common/code-lab.*   # shared Coding Lab engine
    ├── python/levels.js    # Python lessons
    └── arduino/levels.js   # Arduino lessons
```

## Saving and accounts

Scores, settings and lesson progress are saved through `Kit.store` / `Kit.progress` in
[`docs/assets/kit.js`](docs/assets/kit.js). Today these use `localStorage` (saved on this device),
under the profile picked from the player button in the top bar.

To add real accounts later, replace the `backend` object and `profile` in `kit.js` with calls to your
server. The games only use `Kit.store` and `Kit.progress`, so none of them need to change.

## Adding content

- **Words and sentences:** edit `docs/common-words.js`.
- **Coding lessons:** add a level to `docs/programming/<course>/levels.js` (`title`, `correctCode`, `wordBlocks`, `instructions.en/hi`).
