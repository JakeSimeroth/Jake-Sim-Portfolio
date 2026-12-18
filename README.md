# jakesim.com

Personal portfolio of Jake Simeroth. Static site, no build step: push to `main` and it deploys.

## Stack
- Hand-written HTML, CSS and vanilla JavaScript
- [GSAP](https://gsap.com) + ScrollTrigger for scroll-driven motion, [Lenis](https://lenis.darkroom.engineering) for smooth scrolling (vendored in `assets/vendor/`)
- Self-hosted fonts (IM Fell English, EB Garamond) in `assets/fonts/`
- Look: minimal black, gray and white page in Renaissance type; the drawings keep Leonardo's parchment, iron-gall ink and red chalk
- All drawings are inline SVG, no image files needed
- Respects `prefers-reduced-motion`; works with JavaScript off

## Layout
```
index.html               home page
project-airfoil.html     archive study
project-ignition.html    archive study
404.html                 not-found page
assets/css/main.css      all styles (design tokens at the top)
assets/js/main.js        motion, nav, ink-drawing reveals, the machine-tending animation
assets/icons/            gear favicon set
assets/img/og-image.jpg  social share preview
```

## Hero animation
A six-axis arm tends the CNC Mill: open door, inspect and clean, load, check the clamped stock, close, cut, open, unload, inspect and clean, close. Joint angles come from a planar inverse-kinematics solve in `makeTending()`.
