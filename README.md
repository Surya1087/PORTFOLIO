# Surya Pratap Singh

[Live portfolio](https://surya-pratap-singh-portfolio-woad.vercel.app/) · [GitHub Pages](https://surya1087.github.io/PORTFOLIO/)

The React and Three.js app uses a fully modeled, textured clay bust, pointer tracking and a scroll-driven timeline. The fallback uses the same PNG with CSS motion when WebGL 2 is unavailable.

Use Node 22. Run `npm ci`, then `npm run dev` in the application directory. Run `npm run lint` and `npm run build` before publishing.

- Edit the introduction in `src/App.tsx` and the timeline in `src/ui/Resume.tsx`.
- Project links live in `src/data/works.ts`. English and Chinese details live in `src/content/works/`.
- The 3D asset is in `public/Surya.glb`. The source portrait and non-WebGL fallback are in `public/avatar.png`. Eye tracking and depth are calibrated to its 1254 × 1254 framing in `src/scene/Scene.tsx`. Scroll poses live in `src/scene/cameraTrack.ts`.

Before the development server starts and before production builds, `tools/pack-portrait.mjs` makes a delivery copy in `src/generated/`. It checks that the WebP texture decodes to the exact PNG pixels and that meshoptimizer preserves every geometry buffer. Vite gives the result a content-based filename. Keep the original GLB available for browsers that cannot load the compressed version.

Vite renders the local project Markdown to HTML during the build. Only put trusted project files in `src/content/works/`.

To regenerate the sculpt, install NumPy and Pillow in a Python 3 environment and run `python3 tools/sculpt.py` from the app directory. The proportions and UV coordinates are specific to this portrait. The GLB contains 16 mesh parts with embedded materials. Scroll movement and eye tracking run in the website.

GitHub Pages serves the root of main. The repository stores source under app/. After a build, copy the contents of app/dist/ to the repository root, remove obsolete generated asset hashes, and commit both source and build.

Adapted from [Sen Zheng’s 3D résumé](https://github.com/dayinji/sen-3d-resume) under the included MIT license. The original personal model and artwork are excluded. Font licenses are included alongside the fonts.
