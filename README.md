# Dominik Ziarno — portfolio

Astro static site. The project list, theme switch and clock use a small inline script. Images, font and the optional Grainient background are served locally. Google Analytics uses measurement ID `G-F2N80D141H` and loads after the page is ready.

## Local development

```sh
npm ci
npm run dev
```

`npm run build` writes the static site to `dist/`.

## GitHub Pages

The included GitHub Actions workflow builds and deploys `dist/` on pushes to `main`. Set **Settings → Pages → Build and deployment → Source** to **GitHub Actions** once. Keep the custom domain `dominikziarno.com`; Astro copies `public/CNAME` into the deployed site.

The old root `index.html` is retained as a snapshot of the former plain HTML version. Astro's source of truth is `src/pages/index.astro`.
