# jakesim.com

Personal portfolio of Jake Simeroth. Static site, no build step: push to `main` and it deploys.

## Stack
- Hand-written HTML, CSS and vanilla JavaScript
- [GSAP](https://gsap.com) + ScrollTrigger for scroll-driven motion, [Lenis](https://lenis.darkroom.engineering) for smooth scrolling (vendored in `assets/vendor/`)
- Self-hosted fonts (IM Fell English, Source Serif 4, JetBrains Mono, Architects Daughter) in `assets/fonts/`
- All drawings are inline SVG, no image files needed
- Respects `prefers-reduced-motion`; works with JavaScript off

## Layout
```
index.html               home page
project-airfoil.html     archive study
project-ignition.html    archive study
404.html                 not-found page
assets/css/main.css      all styles (design tokens at the top)
assets/js/main.js        motion, nav, gear train, depth gauge
assets/icons/            gear favicon set
assets/img/og-image.jpg  social share preview
```

## Easter egg
Click the big gear five times quickly.
