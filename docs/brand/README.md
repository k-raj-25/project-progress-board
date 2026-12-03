# Progress Board: logo usage

**Idea:** five stage pills (Backlog, Ready, Building, In review, Done) trace a check mark, so the mark reads as work moving through the pipeline until it ships. It grows out of the bar logo already on the sign-in screen.

## Files
| File | Use |
|---|---|
| `pb-symbol.svg` | Full-colour mark, transparent. The main master. |
| `pb-symbol-black.svg` / `pb-symbol-white.svg` | One-colour versions for print, embossing and photos. |
| `pb-symbol-small.svg` | Small-size cut (3 pills: Ready, Building, Done). Use it at 24 px and below. |
| `pb-app-icon.svg` | Rounded dark tile for app icons, avatars and the sidebar. |
| `pb-favicon.svg` | Tile with the small cut, for browser tabs. |
| `pb-horizontal-on-dark.svg` / `-on-light.svg` | Mark and name side by side. The default lockup. |
| `pb-stacked-on-dark.svg` / `-on-light.svg` | Mark above name, for square spaces and the sign-in card. |
| the web icons (in `src/app/` and `public/brand/`) | `favicon.ico`, `favicon.svg`, PNG favicons, `apple-touch-icon.png`, `icon-192/512.png`, `maskable-512.png`, `site.webmanifest`, `head-snippet.html`. |

## Colours
These are the board's stage colours from `globals.css`, so the logo and the UI stay in sync.

| Name | HEX |
|---|---|
| Backlog | `#8b93b8` |
| Ready | `#38c8ff` |
| Building | `#ff8a3d` |
| In review | `#b18cff` |
| Done | `#9cf05a` |
| Ink (background) | `#07080c` |
| Paper (text on dark) | `#eceef5` |

Keep the pills in stage order, left to right. When you can't use colour, use the black or white versions. Don't make your own single-colour tint.

## Type
The name is set in **Space Grotesk SemiBold** (the app's UI font, SIL Open Font License) and converted to outlines, so the files don't need the font.

## Clear space and sizes
- Leave at least one pill width (about 13% of the mark's width) of empty space around the mark or lockup.
- Full five-pill mark: 24 px tall at minimum. Below that, use `pb-symbol-small.svg` or `pb-favicon.svg`.
- Horizontal lockup: 120 px wide at minimum. Below that, use the mark alone.

## Don't
- Reorder, recolour, add, or remove pills in the full mark.
- Add glows, gradients, or shadows to the master. The glow on the sign-in screen is fine as a UI effect, but keep it out of the logo files.
- Stretch, rotate, or tilt the mark, or reset the name in another font.
- Put the colour mark on busy photos or mid-tone backgrounds. Use the dark tile or the white version instead.

## Notes
- I can't guarantee trademark clearance. Run a search before you register the mark.
- To use these in the app: put `web/favicon.svg` in `src/app/icon.svg`, `web/apple-touch-icon.png` in `src/app/apple-icon.png`, and use `pb-symbol.svg` for the sidebar and sign-in logos.
