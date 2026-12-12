# Amer Karim - Ticker Tape and Free Fall

The free fall practical of the Thanawiya physics course as a working page: the velocity at each dot of a
ticker tape, the acceleration that comes out of it, whether that acceleration is constant, and the time,
landing speed and measured g from a height and a stopwatch reading.

Every number on the page comes from `lib.js`, the same file the test suite runs, so the page and the
tests cannot drift apart.

## What it does

- **The tape**: spacings between successive dots in millimetres and the timer frequency, with the timer
  interval `T = 1/f`. Each dot gets the average velocity of its two neighbours, `v = (s1 + s2) / 2T`, and
  the acceleration is the change in those velocities over one interval, `a = dv / T`. The spacings are
  also differenced: for constant acceleration every step grows by `a T^2`, so the page shows the step,
  the value it should have, and whether the tape is regular enough to call the acceleration constant.
- **Free fall**: `t = sqrt(2h/g)` and `v = sqrt(2gh)` from the height, with `g` taken as 10 unless another
  value is given, and the reverse practical calculation `g = 2h/t^2` from a measured time, together with
  how far that measured g sits from the value used, in per cent.
- Refusals: fewer than three spacings, a spacing or a frequency of zero, text that is not a number, a
  missing height, a zero height, a zero measured time and a zero g all raise a clear Arabic message
  instead of a made-up answer.

## Run the tests

```bash
npm test
```

Node 18, 20 and 22 are tested in CI (`.github/workflows/ci.yml`), which also checks that the page still
loads `lib.js` and does not take its own square roots.

## Files

- `lib.js` - the tape parser, the velocities and acceleration, the constancy check and the free fall, no
  DOM.
- `index.html` - the page, Arabic, right to left, calling `lib.js`.
- `test/ticker.test.mjs` - the suite.

## Live

https://amerkarim2.github.io/Amer-Karim-Ticker-Tape-and-Free-Fall/

## License

MIT, Amer Karim.
