# A Little World of Proma ♡

A 10-page birthday surprise made by **Arnob**, for **Proma**.
Pure HTML, CSS and vanilla JavaScript. No frameworks, no build step.

**Secret word:** `proma`

---

## HOW TO RUN IT

Easiest: open `index.html` in Chrome, Edge, Firefox or Safari.

Better (recommended): in VS Code install the **Live Server** extension, right-click `index.html` → *Open with Live Server*. Copying quotes and remembering music settings work most reliably this way (or once the site is hosted online).

---

## HOW TO ADD PROMA'S PHOTOGRAPHS

The website is already complete and beautiful without photographs: every photo spot shows a placeholder with a camera icon and the file name it is waiting for. As soon as the real file exists, it replaces the placeholder automatically. **You never need to edit HTML, CSS or JavaScript.**

**STEP 1:** Open the project folder (`proma-birthday`) in VS Code.

**STEP 2:** Open the `images` folder.

**STEP 3:** Put Proma's six photographs inside that folder.

**STEP 4:** Rename the photographs exactly:

```
proma-01.jpg
proma-02.jpg
proma-03.jpg
proma-04.jpg
proma-05.jpg
proma-06.jpg
```

**STEP 5:** Make sure the file extensions match the actual files. If an image is PNG or WebP, either convert it to JPG, **or** update its path in the one configuration block described below. (As a convenience, the site also quietly tries `.jpeg`, `.png` and `.webp` for each name before giving up.)

**STEP 6:** Save the files and refresh the website (hard refresh with `Ctrl+Shift+R` / `Cmd+Shift+R` if you still see a placeholder).

**STEP 7:** Verify that all six photographs appear correctly on desktop **and** mobile (see the checklist at the end of this section).

### Visual photo placement guide

| File | Where it appears | Placeholder class name |
|---|---|---|
| `images/proma-01.jpg` | **birthday.html** — large framed hero portrait<br>**gallery.html** — card No. 01<br>**forever.html** — arch-shaped final portrait | `birthday-hero-image`, `gallery-image-01`, `forever-featured-image` |
| `images/proma-02.jpg` | **gallery.html** — card No. 02 | `gallery-image-02` |
| `images/proma-03.jpg` | **gallery.html** — card No. 03 | `gallery-image-03` |
| `images/proma-04.jpg` | **gallery.html** — card No. 04 | `gallery-image-04` |
| `images/proma-05.jpg` | **gallery.html** — card No. 05 | `gallery-image-05` |
| `images/proma-06.jpg` | **gallery.html** — card No. 06 | `gallery-image-06` |

```
birthday.html                    gallery.html (desktop)              forever.html
┌───────────────────────┐        ┌─────────┬─────────┬─────────┐     ┌──────────────────────┐
│  Happy Birthday...    │ ┌────┐ │   01    │   03    │   05    │     │   ╭────╮             │
│  (text)               │ │ 01 │ ├─────────┼─────────┼─────────┤     │   │ 01 │  And if you │
│  [button]             │ │    │ │   02    │   04    │   06    │     │   ╰────╯  ever wonder│
└───────────────────────┘ └────┘ └─────────┴─────────┴─────────┘     └──────────────────────┘
                                 (2 columns on tablet, 1 on phones)
```

Photos are shown **in full, never cropped** in the gallery: each card adapts to the photo's own shape. The birthday hero and the forever page use a fixed portrait frame (4:5); the focus point there is set to keep faces in view.

### Where the photo settings live (only if you need them)

Open `js/main.js` and find `PHOTO_CONFIG` near the top:

```js
'01': { file: 'proma-01.jpg', position: '50% 25%', alt: 'Proma — the featured portrait' },
```

- `file`: change this if a photo has a different name/extension (e.g. `proma-03.png`).
- `position`: which part of the photo stays visible in fixed frames (`'50% 25%'` = centred, a bit toward the top).
- `alt`: the description read aloud by screen readers. Feel free to make it personal.

### Photo checklist

- [ ] All six photos appear on **gallery.html**
- [ ] Photo 01 appears on **birthday.html** and **forever.html**
- [ ] Clicking a gallery photo opens the full-screen viewer, and ← / → / Esc work
- [ ] Looks good on a phone (open it on your phone, or use browser DevTools → device toolbar)
- [ ] No placeholders remain

Tip: export photos around 1600px on the long edge and under ~500 KB each so the site loads fast on phones.

---

## BACKGROUND MUSIC (optional)

Put an MP3 at `audio/background-music.mp3`. A small player (play/pause + volume) appears bottom-left on every page. Music never autoplays; it starts only when Proma taps play, and the site remembers her choice and volume. If the file is missing, the site works normally and the play button shows a friendly note.

---

## CHANGING THE WORDS

All text is plain HTML, so just open the page in VS Code and edit it.

- **Our Story (`our-story.html`)** contains *placeholders on purpose*, because only you know the real dates and memories. Replace the bracketed text inside the elements marked `class="ph"` (and delete the dashed underline by removing the `ph` class). Search the file for `EDIT BELOW`.
- **The letter** (`letter.html`) and the final message (`forever.html`) are written warmly but without specific memories. Add your own details; they will make it far more personal.
- **Secret word / delay / hint:** top of `js/auth.js` (`CONFIG`).

---

## ⚠ ABOUT THE PASSWORD (please read)

The secret word is checked **in the browser**, and it is written in `js/auth.js`. Anyone who opens developer tools (or "View Source") can find it. Client-side passwords are **not secure authentication**; real protection needs a server that checks the password and only then sends the pages.

Here it works as a sweet "secret door", which is perfect for a surprise, but do **not** reuse this approach for anything private. Also note that the photos in `/images` can be opened directly by anyone who knows the file URL if you publish the site publicly. If that matters, host it with a service that has real access control (e.g. password-protected hosting, Cloudflare Access, Netlify password protection).

How it works: entering the word stores a flag in `sessionStorage` (it clears when the tab closes). Every other page loads `auth.js` first and bounces visitors back to `index.html` without the flag. "Lock the door" in the footer clears it.

---

## PROJECT STRUCTURE

```
proma-birthday/
├── index.html          The secret door (password)
├── birthday.html       Happy Birthday, Proma!
├── letter.html         Interactive envelope + letter
├── gallery.html        Six-photo editorial gallery + lightbox
├── little-things.html  16 little things I love about you
├── our-story.html      Scrapbook timeline (editable placeholders)
├── wishes.html         10 wishes
├── reasons.html        100 reasons (filter + ♡ favourites)
├── quotes.html         28 quotes, random generator, copy
├── forever.html        The final message
├── css/style.css       Complete design system (CSS variables)
├── js/
│   ├── auth.js         Password + page protection
│   ├── animations.js   Particles, confetti, scroll reveal
│   └── main.js         Photos, nav, lightbox, music, letter, quotes, reasons…
├── images/             ← put proma-01.jpg … proma-06.jpg here
├── audio/              ← optional background-music.mp3
└── README.md
```

## DESIGN SYSTEM

Colours (`:root` in `css/style.css`): background `#FFF9F6`, secondary `#FCEEF1`, primary pink `#E8A1B3`, soft pink `#F5DCE3`, champagne gold `#D8B77A`, text `#49383D`, secondary text `#927C82`. Two slightly deeper tints (`--ink-soft`, `--rose`) are used for small text so it stays readable (WCAG AA).
Fonts (Google Fonts): Playfair Display, Cormorant Garamond, Poppins, Great Vibes.

## ACCESSIBILITY & PERFORMANCE

Semantic HTML, skip link, visible focus states, ARIA on menu / envelope / lightbox / filters, keyboard support (Esc, arrows, Tab trapping in menu and lightbox), 44px+ touch targets. `prefers-reduced-motion` turns off animations, particles and confetti. Particles pause when the tab is hidden and run at ~30fps on phones. Images are lazy-loaded below the fold.

## TESTED

Automated checks at 320, 360, 390, 430, 768, 1024, 1280, 1366, 1440 and 1920px across all 10 pages: no horizontal overflow, no JavaScript errors. Interaction tests passed for: password (wrong/right, hint), direct-access protection, lock, mobile menu, envelope, lightbox (click, arrows, Esc), quote generator + copy, 100 reasons + filters, and missing-music handling.

**About the browser console:** until you add the photographs and music, the browser's network log will show "404 not found" lines for `images/proma-0X.*` and (after pressing play) the mp3. That is expected and harmless. They disappear once the files are in place.
