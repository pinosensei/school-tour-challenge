# My Favorite Place: School Tour Challenge

A Pino Sensei English game for Grade 4, Unit 8 "This is my favorite place." Students play on one tablet in pairs, on blueprint-style floor plans: a school with 15 places, a community center with 18 places, and "Build a School" with 22 empty rooms.

Play it: https://pinosensei.github.io/school-tour-challenge/

## Maps

- **School:** the U-shaped school around a playground.
- **Community Center:** a floor plan with a pool, gym, library and more.
- **Build a School:** the rooms have no names. In Make a place, students drag place names from the right panel onto the rooms (or tap a name, then tap a room). Warm-up and Pair Round start once at least 2 names are on the map.

## Modes

- **Warm-up (pointing game):** the tablet says a place name aloud and students touch it. All 15 places come once in random order, then "All done!".
- **Pair Round:** the guide secretly taps their favorite place (with an optional clue like "I like books."), taps Hide & Pass, and the visitor guesses ("The library?"). A right guess shows "This is my favorite place." and Switch Roles starts a new round.
- **Make a place:** students add up to 3 places of their own (name, clue, picture, color). Saved on this tablet only.

## Walking character

Pick one of 10 characters (from Direction Adventure). It walks along the hallways to each right answer. The arrow buttons work like Direction Adventure: tap an arrow to turn, hold it to walk, let go to stop. Keyboard arrow keys work too.

No login, scores, timer or student data. Everything is in `index.html`; the only sound is the browser's built-in English voice in the warm-up.

## Tests

`tests/test.js` checks the pair round (the answer and clue stay hidden after Hide & Pass, wrong guesses can retry, Switch Roles clears the old answer), the warm-up, own places, map tabs and the walker. `tests/testbuild.js` checks the Build a School map, and `tests/testpad.js` checks the arrow buttons. Run them with Node and jsdom:

```
npm install jsdom
node tests/test.js index.html
node tests/testbuild.js index.html
node tests/testpad.js index.html
```
