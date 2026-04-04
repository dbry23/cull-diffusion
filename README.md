# Cull Diffusion

A mobile-friendly web app for batch-reviewing AI-generated images. Browse folders of images, tag each one as **Save**, **Redo**, or **Delete**, then apply all actions at once.

Built with Next.js 15, TypeScript, Tailwind CSS, and sharp.

![Directory Picker](./screenshots/directory-picker.png)
![Gallery View](./screenshots/gallery-view.png)
![Lightbox](./screenshots/lightbox.png)

## What it does

Point it at a source directory of image folders. Open a folder, swipe through images in a full-screen lightbox, and tag each one. When you're done, hit **Apply** to copy saves/redos to a destination folder and trash the deletes. Progress is saved to an `actions.txt` file in each folder so you can pick up where you left off.

**Actions:**
- **Save** (green) — copies to `DEST_DIR/{chosen-folder}/`
- **Redo** (amber) — copies to `DEST_DIR/{chosen-folder}/redo/`
- **Delete** (red) — moves to OS Trash/Recycle Bin (see "Platform trash locations" in [Requirements](#requirements))

**Lightbox gestures:**
- Swipe left/right to navigate (at 1× zoom)
- Pinch to zoom (1×–5×)
- Drag to pan when zoomed in
- Double-tap to reset zoom

## Requirements

- Node.js 18+
- macOS, Linux, or Windows

**Platform trash locations:**
- macOS — `~/.Trash/`
- Linux — `~/.local/share/Trash/` (XDG spec)
- Windows — Recycle Bin (via PowerShell)

## Setup

1. Clone the repo and install dependencies:

   ```bash
   git clone https://github.com/dbry23/cull-diffusion.git
   cd cull-diffusion
   npm install
   ```

2. Create a `.env.local` file in the project root:

   ```
   SOURCE_DIR=/path/to/your/image/folders
   DEST_DIR=/path/to/destination
   ```

   - `SOURCE_DIR` — a directory containing named subdirectories of images. Images should not be placed directly in the root.
   - `DEST_DIR` — where saved/redone images are copied to.

3. Start the dev server:

   ```bash
   npm run dev
   ```

4. Open [http://localhost:3000](http://localhost:3000) in a browser on the same machine.

## Accessing from a phone or tablet (LAN)

Since the app is designed for mobile use, you'll likely want to open it on your phone while the server runs on your computer. To do this:

1. Assign your phone a **static IP address** on your local network (e.g. via your router's DHCP reservation settings). This is necessary because `ALLOWED_DEV_ORIGINS` whitelists a specific IP — if your phone's IP changes, the connection will be blocked.

2. Add your phone's static IP to `.env.local`:

   ```
   ALLOWED_DEV_ORIGINS=192.168.x.x
   ```

3. Find your computer's local IP address and open `http://<computer-ip>:3000` on your phone. Both devices must be on the same network.

## Running in production

```bash
npm run build
npm start
```

## Image format

Source directories should contain JPEG or PNG files. Thumbnails are generated automatically and cached in the OS temp directory — no setup required.

## Companion App

[Batch Diffusion](https://github.com/dbry23/batch-diffusion) — a CLI tool for unattended batch image generation via AUTOMATIC1111 Stable Diffusion WebUI. Use it to generate the images you'll cull here.

## Featured On

[TinyToolTown](https://www.tinytooltown.com/tools/cull-diffusion/)

[![License: CC BY-NC 4.0](https://img.shields.io/badge/License-CC%20BY--NC%204.0-lightgrey.svg)](https://creativecommons.org/licenses/by-nc/4.0/)
