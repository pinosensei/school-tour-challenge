# My Favorite Place: School Tour Challenge

A Pino Sensei English game for Grade 4, Unit 8 "This is my favorite place." Students play on one tablet in pairs, on a blueprint-style school floor plan with 15 places.

Play it: https://pinosensei.github.io/school-tour-challenge/

## Modes

- **Warm-up (pointing game):** the tablet says a place name aloud and students touch it. All 15 places come once in random order, then "All done!".
- **Pair Round:** the guide secretly taps their favorite place (with an optional clue like "I like books."), taps Hide & Pass, and the visitor guesses ("The library?"). A right guess shows "This is my favorite place." and Switch Roles starts a new round.

No login, scores, timer or student data. Everything is in `index.html`; the only sound is the browser's built-in English voice in the warm-up.

## Tests

`tests/test.js` checks the pair round (the answer and clue stay hidden after Hide & Pass, wrong guesses can retry, Switch Roles clears the old answer) and the warm-up. Run it with Node and jsdom:

```
npm install jsdom
node tests/test.js index.html
```
