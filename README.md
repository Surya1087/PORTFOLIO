# Surya Pratap Singh

[Live portfolio](https://surya1087.github.io/PORTFOLIO/)

The React and Three.js app uses a clay-style portrait projected onto a depth mesh, pointer tracking and a scroll-driven timeline. The fallback uses the same PNG with CSS motion when WebGL 2 is unavailable.

Use Node 22. Run `npm ci`, then `npm run dev` in the application directory. Run `npm run lint` and `npm run build` before publishing.

- Edit the introduction in `src/App.tsx` and the timeline in `src/ui/Resume.tsx`.
- Project links live in `src/data/works.ts`. English and Chinese details live in `src/content/works/`.
- The uploaded portrait is in `public/avatar.png`. Eye tracking and depth are calibrated to its 1254 × 1254 framing in `src/scene/Scene.tsx`. Scroll poses live in `src/scene/cameraTrack.ts`.

GitHub Pages serves the root of main. The repository stores source under app/. After a build, copy the contents of app/dist/ to the repository root, remove obsolete generated asset hashes, and commit both source and build.

Adapted from [Sen Zheng’s 3D résumé](https://github.com/dayinji/sen-3d-resume) under the included MIT license. The original personal model and artwork are excluded. Font licenses are included alongside the fonts.
