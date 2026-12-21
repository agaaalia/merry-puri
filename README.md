# Merry Puri ☆ — Christmas Photo Booth

A cute, Japanese purikura-style Christmas photo booth that runs in the browser on a laptop.

**Flow:** animated title → pick 1 / 2 / 4 / 6 photos and a frame → 5-second self-timer for each shot → decorate (pens, stamps, text) → send to phone (share sheet / AirDrop) or download.

## Run it
The webcam only works on an `https://` page (or `localhost`), so host it with GitHub Pages:
Settings → Pages → Source: **Deploy from a branch** → Branch: **main** / **(root)** → Save.
After a minute it's live at `https://<your-username>.github.io/<repo-name>/`.

To try it locally instead: `python3 -m http.server` in this folder, then open http://localhost:8000.

## Tips
- Best in **Safari on a Mac**: "Send to Phone" opens the share sheet with AirDrop for iPhones.
  Chrome works too, but its share sheet on Mac may not offer AirDrop. Use Download as a fallback.
- Press the ⛶ button (top right) for fullscreen. **Space** starts the shots.
- In Decorate: Ctrl/⌘+Z undoes, Delete removes the selected stamp. Click the ⏰ timer to turn it off.

No servers, no accounts. Photos never leave the laptop unless you share them.
