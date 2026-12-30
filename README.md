
# My Year in Stripes

**Climate stripes show the story of a place. This shows the story of your year.**

Say where you live and where you travelled. You get one line for every day, coloured by how warm or cold it was in the city you were in.

### [Make yours →](https://eceozen.github.io/my-year-in-stripes/)

![Coloured stripes for each day of 2026 in Istanbul, from blue winter days to red summer days](preview.png)

## How it works

1. Pick a year (back to 1950) and your home city.
2. Add your trips. Days away from home reach further to the right.
3. Download the picture and share it.

It also finds your coldest and warmest day, and tells you if a trip was warmer than anything home had all year.

It is free, and there is no sign-up.

## Your privacy

Your trips are saved only in your own browser. To look up the weather, the page sends city searches, coordinates and dates to [Open-Meteo](https://open-meteo.com/), and nowhere else.

## What the colours mean

- Each line is the **daily mean temperature**, nights included, so it is lower than the afternoon high you may remember.
- The colours stretch from the coldest to the warmest day of *your* year. Two people's pictures are not on the same scale.
- The data comes from weather models and reanalysis on a grid, so it can differ from your local weather station.
- This is **weather, not climate change**. One person's year cannot show a trend. For that, see the original [climate stripes](https://showyourstripes.info/).

## Run it yourself

You need [Node.js](https://nodejs.org/) 22.

```bash
npm install
npm run dev
```

Built with TypeScript and Vite, with no server and no API key. `npm test` runs the tests. The [code tour](docs/code-tour.md) walks through the files.

Found a bug or have an idea? Open an issue.

## Credits

Made by [Ece Özen İldem](https://codebeyondtheearth.substack.com).

Inspired by Ed Hawkins' climate stripes. Weather data by [Open-Meteo.com](https://open-meteo.com/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), used here non-commercially. Font: Inter, SIL Open Font License 1.1.
