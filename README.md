# Merry Puri ☆ — Christmas Photo Booth

A cute, Japanese purikura-style Christmas photo booth that runs in the browser on a laptop.

**Flow:** animated title → pick a layout (grid, vertical or horizontal film strip, 📱 9:16 phone lockscreen, 💻 16:9 laptop lockscreen), how many photos, and a frame (modern: Luxe Velvet, Editorial, Film Polaroid, Y2K Chrome; cute: Candy Cane, Snowy Night, Gingerbread, Cozy Plaid, Snowy Friends) → 3-second self-timer for each shot → decorate to upbeat rockabilly-style carols (pens, stamps, text in 5 font styles, or ✨ Magic: describe a look and it decorates for you, all offline) → send to phone (share sheet / AirDrop) or download.

## Run it
The webcam only works on an `https://` page (or `localhost`), so host it with GitHub Pages:
Settings → Pages → Source: **Deploy from a branch** → Branch: **main** / **(root)** → Save.
After a minute it's live at `https://<your-username>.github.io/<repo-name>/`.

To try it locally instead: `python3 -m http.server` in this folder, then open http://localhost:8000.

## Tips
- Best in **Safari on a Mac**: "Send to Phone" opens the share sheet with AirDrop for iPhones.
  Chrome works too, but its share sheet on Mac may not offer AirDrop. Use Download as a fallback.
- Press the ⛶ button (top right) for fullscreen. **Space** starts the shots.
- In Decorate: Ctrl/⌘+Z undoes, Delete removes the selected stamp. Tap a text on the photo, then pick a font to restyle it. 🎵 toggles the music.

No servers, no accounts. Photos never leave the laptop unless you share them.
