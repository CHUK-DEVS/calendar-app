# Calendar

A small, dependency-free calendar with events: plain HTML, CSS and JavaScript.

- Month view (weeks start on Monday) with today highlighted and dots on days that have events
- Click a day to see its events; add events with a name and an optional time; delete them
- Move between months with the arrows or the **Today** button
- Events are saved in your browser (`localStorage`) and stay in sync across tabs
- Keyboard accessible: arrow keys move between days, Page Up / Page Down change month, Home / End jump to the start / end of the week
- Screen-reader labels, responsive down to phone width, respects reduced motion

## Run it

Open `index.html` in a browser, or serve the folder:

```bash
npx serve .
```

No build step. It deploys as-is to any static host (GitHub Pages, Vercel, Netlify).

## Good to know

- Events live only in the browser you add them in. They aren't sent anywhere.
- Dates use your device's clock and locale.
