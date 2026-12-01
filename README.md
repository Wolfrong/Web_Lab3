# Job Board — Laboratory Work 3

Responsive web pages for an IT startup job board (variant 9). This version builds on the semantic HTML pages from Laboratory Work 2 and adds SCSS styling based on the Figma design.

## Pages

- `index.html` — Home: job search layout, categories, featured jobs and companies.
- `jobs.html` — Jobs catalog with filter controls and job cards.
- `job-details.html` — details of the Senior Frontend Engineer role at FlowForge.
- `apply.html` — application form with CV upload field and hiring process information.

The filter controls and application form are prepared as an interface; API-driven behavior is reserved for Laboratory Work 4.

## Technologies

- Vite and Sass (SCSS)
- EJS partial templates for shared HTML components
- BEM class naming
- ESLint
- Responsive images using WebP and `srcset`

## SCSS architecture (7-1)

```text
src/styles/
  abstracts/    Variables, functions, mixins, custom grid system
  base/         Reset, typography, utilities, animations, print styles
  components/   Buttons, breadcrumbs, job cards
  layout/       Header, footer, layout grid
  pages/        Home, Jobs, Job Details, Apply
  themes/       Theme extension point
  vendors/      Third-party style extension point
  main.scss     Entry point for styles
```

The custom SCSS grid provides `container`, `row` and `col` mixins with configurable gutters. Layouts cover mobile widths of 360–390px, tablets from 768px and desktops from 1280px. Print styles and reduced-motion preferences are supported.

## Local setup

```powershell
npm.cmd install
npm.cmd run dev:vite
```

The local site runs at `http://localhost:5173/` by default.

Production build and lint check:

```powershell
npm.cmd run build:vite
```

The generated website is placed in `dist/`. The GitHub Pages deployment uses the `/Web_Lab3/` base path.

Repository: https://github.com/Wolfrong/Web_Lab3

Preview URL: https://wolfrong.github.io/Web_Lab3/
