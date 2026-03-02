# image-picker

A Next.js 15 App Router web app for browsing images on a local server, selecting them, and copying them to a destination directory. Primarily used on mobile.

## Commands

```bash
npm run dev      # development server
npm run build    # production build (run this to verify TypeScript before finishing a task)
npm start        # production server
```

## Architecture

**Stack:** Next.js 15, App Router, TypeScript, Tailwind CSS v3, sharp

**Source/destination directories** are configured via `.env.local`:
```
SOURCE_DIR=/absolute/path/to/source
DEST_DIR=/absolute/path/to/dest
```
`SOURCE_DIR` contains named subdirectories, each holding JPEG/PNG images. The root never has images directly. `DEST_DIR` is where selected images are copied.

## Key files

| Path | Purpose |
|------|---------|
| `src/lib/env.ts` | Reads `SOURCE_DIR` / `DEST_DIR` env vars — used by all API routes |
| `src/lib/fs.ts` | Filesystem helpers: `listSubdirs`, `listImages`, `isSafeSegment`, `safeJoin` |
| `src/lib/thumbnail.ts` | Generates 400px JPEG thumbnails via sharp; caches to `os.tmpdir()/image-picker-thumbs/` keyed by SHA-256(path + mtime) |
| `src/app/page.tsx` | Home page — server component listing subdirs as cards |
| `src/app/gallery/[subdir]/page.tsx` | Gallery page — server component, passes images to `GalleryClientShell` |
| `src/components/GalleryClientShell.tsx` | Client component owning all interactive state (selections, lightbox, save modal, toast) |
| `src/components/Lightbox.tsx` | Full-screen image viewer with pinch-to-zoom, pan, swipe navigation, and per-image checkbox |

## API routes

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/dirs` | List subdirectories of `SOURCE_DIR` |
| GET | `/api/images/[subdir]` | List images (filename + mtime) in a subdir |
| GET | `/api/thumbnail?path=subdir/file` | Serve cached sharp-resized JPEG thumbnail |
| GET | `/api/image?path=subdir/file` | Stream full-size original image |
| GET | `/api/dest-dirs` | List subdirectories of `DEST_DIR` |
| POST | `/api/save` | Copy selected images to a folder in `DEST_DIR` |

## Important patterns

**Path safety:** Every API route that accepts user input validates with `isSafeSegment()` (rejects `..`, `/`, `\`) and then double-checks with `safeJoin()` which asserts the resolved path starts with the expected base directory.

**No plain `<img>` optimization:** `next.config.ts` sets `images: { unoptimized: true }` because thumbnails are served through the custom `/api/thumbnail` route using sharp directly.

**Next.js 15 params:** Dynamic route params are a Promise — always `await params` before use.

**Thumbnail cache:** Stored in the OS temp directory, never committed. Orphaned cache files (from replaced source images) are cleaned up by the OS on reboot. No manual cache management needed.

**Subdirectory sort order:** Reverse-alphabetical (handled in `listSubdirs` in `src/lib/fs.ts`).

## Lightbox gesture model

| Gesture | Action |
|---------|--------|
| 1-finger swipe (at 1× zoom) | Navigate prev/next |
| 1-finger drag (zoomed in) | Pan the image |
| 2-finger pinch | Zoom in/out (1×–5×) |
| Double-tap | Reset zoom to 1× |

Transform is applied directly to the DOM via `imgRef` (not React state) for smooth 60fps gesture response. `touch-action: none` on the container prevents browser-native pinch-zoom from interfering.
