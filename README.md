# The Christmas Photobooth ☆

A cute, Japanese purikura-style Christmas photo booth that runs in the browser on a laptop.

**Flow:** animated title → 60 seconds to choose, with music and a +15s button → pick a layout (grid, vertical or horizontal film strip, 📱 9:16 phone lockscreen, 💻 16:9 laptop lockscreen), how many photos, and a frame (modern: Luxe Velvet, Editorial, Film Polaroid, Y2K Chrome; cute: Candy Cane, Snowy Night, Gingerbread, Cozy Plaid, Snowy Friends) → 3-second self-timer for each shot → edit: Christmas filters (Evergreen, Mistletoe, Candy Cane, Red Velvet, Frosty, Silent Night and more), brightness / contrast / saturation / highlights / shadows / warmth, and crop → decorate to upbeat rockabilly-style carols (pens, kawaii and festive stamps, greetings and songs & pop stamps, text in 5 font styles with copy / recolour / pinch to resize, or ✨ Magic: describe a look and it builds a purikura-style layout, with hats and ears placed on faces it finds on the device) → send to phone (share sheet / AirDrop) or download the sheet, the single photos and an Instagram-ready 9:16 MP4 video (GIF on browsers that can't make video).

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


**Works on laptops and iPads** (landscape or portrait). Face finding uses Google's MediaPipe face detector (Apache 2.0, in `vendor/mediapipe`), the Instagram video (9:16 MP4) is packed with mp4-muxer (MIT, in `vendor/mp4-muxer`), and the GIF fallback uses gifenc (MIT, in `vendor/gifenc`), all running entirely in the browser; photos are never uploaded.
