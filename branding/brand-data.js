/* Early Discovery Network brand concept data.
   Logos are drawn as SVG from palette tokens so every combo stays on-palette.
   Copyright 2026 the authors. All rights reserved. */

window.EDN_PALETTES = [
  { id: "prairie", name: "Prairie Morning", note: "Blends ESM green and EMC orange meet on a calm navy.",
    ink: "#1d2b4f", primary: "#2a7230", secondary: "#c2410c", accent: "#ffc94a", sky: "#4a90c9", paper: "#fffaf0", soft: "#f3eedf" },
  { id: "lagoon", name: "Lagoon Lab", note: "Cool teal science with a coral spark.",
    ink: "#0f2e3a", primary: "#00796b", secondary: "#c03d0b", accent: "#ffd166", sky: "#3a86ff", paper: "#f6fbfb", soft: "#dff3ef" },
  { id: "crayon", name: "Crayon Box", note: "Bright primaries for maximum playground energy.",
    ink: "#1b1f3b", primary: "#3a4cc0", secondary: "#d62839", accent: "#ffbe0b", sky: "#2a9d8f", paper: "#fffdf7", soft: "#e8ebff" },
  { id: "garden", name: "Garden Plot", note: "Earthy greens and plum drawn from the ESM leaf.",
    ink: "#2b2233", primary: "#6a3d9a", secondary: "#2f7a1f", accent: "#f4a259", sky: "#478bca", paper: "#fbf8f3", soft: "#f0e9f7" },
  { id: "sunrise", name: "Sunrise Blocks", note: "Warm EMC sunrise tones with a deep berry anchor.",
    ink: "#3a1030", primary: "#a4133c", secondary: "#c75100", accent: "#ffb703", sky: "#0077b6", paper: "#fff8f1", soft: "#ffe8d6" },
  { id: "nightsky", name: "Night Sky", note: "Deep indigo with star yellow for wonder and calm.",
    ink: "#14142b", primary: "#3d348b", secondary: "#e4572e", accent: "#f7b801", sky: "#1b998b", paper: "#f8f7ff", soft: "#e7e5fb" },
  { id: "meadow", name: "Meadow Kite", note: "Fresh leaf green with sky blue and a kite red.",
    ink: "#18323a", primary: "#1f7a4d", secondary: "#c1272d", accent: "#f9c74f", sky: "#277da1", paper: "#f7fcf7", soft: "#e3f2e8" },
  { id: "clay", name: "Clay Studio", note: "Terracotta and sage feel handmade and grounded.",
    ink: "#2d2a26", primary: "#a44a3f", secondary: "#4f772d", accent: "#f2c14e", sky: "#3c6e71", paper: "#fbf7f2", soft: "#f3e3dc" }
];

window.EDN_FONTS = [
  { id: "lexend", name: "Lexend + Lexend", head: "Lexend", body: "Lexend", weight: 700, gf: "Lexend:wght@400;600;700;800" },
  { id: "fredoka", name: "Fredoka + Lexend", head: "Fredoka", body: "Lexend", weight: 600, gf: "Fredoka:wght@500;600;700" },
  { id: "baloo", name: "Baloo 2 + Nunito Sans", head: "Baloo 2", body: "Nunito Sans", weight: 700, gf: "Baloo+2:wght@600;700;800&family=Nunito+Sans:wght@400;700" },
  { id: "nunito", name: "Nunito + Nunito Sans", head: "Nunito", body: "Nunito Sans", weight: 800, gf: "Nunito:wght@700;800;900&family=Nunito+Sans:wght@400;700" },
  { id: "quicksand", name: "Quicksand + Lexend", head: "Quicksand", body: "Lexend", weight: 700, gf: "Quicksand:wght@600;700" },
  { id: "outfit", name: "Outfit + Lexend", head: "Outfit", body: "Lexend", weight: 700, gf: "Outfit:wght@500;700;800" },
  { id: "poppins", name: "Poppins + Open Sans", head: "Poppins", body: "Open Sans", weight: 700, gf: "Poppins:wght@600;700;800&family=Open+Sans:wght@400;600" },
  { id: "grandstander", name: "Grandstander + Lexend", head: "Grandstander", body: "Lexend", weight: 700, gf: "Grandstander:wght@600;700;800" }
];

/* Each logo is a function of palette p returning inner SVG for a 120x120 mark. */
window.EDN_LOGOS = [
  { id: "sprout", name: "Sprout Path", idea: "A seedling grows up between counting dots on a path.",
    svg: p => `<circle cx="30" cy="102" r="9" fill="${p.secondary}"/><circle cx="56" cy="102" r="9" fill="${p.accent}"/><circle cx="96" cy="102" r="9" fill="${p.sky}"/>
      <path d="M76 106 V46" stroke="${p.primary}" stroke-width="7" stroke-linecap="round"/>
      <path d="M76 62 C56 62 46 48 48 30 C66 30 76 44 76 62Z" fill="${p.primary}"/>
      <path d="M76 54 C96 54 106 40 104 22 C86 22 76 36 76 54Z" fill="${p.primary}" opacity=".75"/>` },
  { id: "lens", name: "Wonder Lens", idea: "A magnifier frames a star and a number block.",
    svg: p => `<circle cx="52" cy="52" r="34" fill="${p.soft}" stroke="${p.primary}" stroke-width="9"/>
      <path d="M77 77 L102 102" stroke="${p.ink}" stroke-width="12" stroke-linecap="round"/>
      <path d="M44 34 l5 10 11 1-8 8 2 11-10-5-10 5 2-11-8-8 11-1z" fill="${p.accent}"/>
      <rect x="50" y="52" width="16" height="16" rx="3" fill="${p.secondary}"/>` },
  { id: "blocks", name: "Discovery Blocks", idea: "Three stacked blocks show science, math and new fields.",
    svg: p => `<rect x="14" y="66" width="40" height="40" rx="8" fill="${p.primary}"/>
      <rect x="62" y="66" width="40" height="40" rx="8" fill="${p.secondary}"/>
      <rect x="38" y="20" width="40" height="40" rx="8" fill="${p.accent}" transform="rotate(8 58 40)"/>
      <circle cx="34" cy="86" r="7" fill="${p.paper}"/><path d="M72 86 h20 M82 76 v20" stroke="${p.paper}" stroke-width="6" stroke-linecap="round"/>` },
  { id: "spark", name: "Curious Spark", idea: "An atom orbit loops around a bright idea.",
    svg: p => `<ellipse cx="60" cy="60" rx="48" ry="18" fill="none" stroke="${p.primary}" stroke-width="7"/>
      <ellipse cx="60" cy="60" rx="48" ry="18" fill="none" stroke="${p.secondary}" stroke-width="7" transform="rotate(60 60 60)"/>
      <ellipse cx="60" cy="60" rx="48" ry="18" fill="none" stroke="${p.sky}" stroke-width="7" transform="rotate(-60 60 60)"/>
      <circle cx="60" cy="60" r="12" fill="${p.accent}"/>` },
  { id: "kite", name: "Kite Rise", idea: "A kite climbs on a string of numbered knots.",
    svg: p => `<path d="M70 10 L100 44 L70 78 L40 44Z" fill="${p.primary}"/><path d="M70 10 L70 78 M40 44 L100 44" stroke="${p.paper}" stroke-width="4"/>
      <path d="M70 10 L100 44 L70 44Z" fill="${p.accent}"/><path d="M40 44 L70 78 L70 44Z" fill="${p.secondary}"/>
      <path d="M70 78 C60 92 44 88 36 100 S20 112 14 108" fill="none" stroke="${p.ink}" stroke-width="4" stroke-linecap="round"/>
      <circle cx="48" cy="92" r="4" fill="${p.sky}"/><circle cx="28" cy="104" r="4" fill="${p.sky}"/>` },
  { id: "sunpin", name: "Sun Pinwheel", idea: "The ESM sun and the EMC pinwheel merge into one turning mark.",
    svg: p => [0, 90, 180, 270].map((r, i) => `<path d="M60 60 L60 14 A46 46 0 0 1 106 60Z" fill="${[p.primary, p.secondary, p.accent, p.sky][i]}" transform="rotate(${r} 60 60)"/>`).join("") +
      `<circle cx="60" cy="60" r="16" fill="${p.paper}"/><circle cx="60" cy="60" r="8" fill="${p.ink}"/>` },
  { id: "doorway", name: "Open Door", idea: "A house doorway opens onto a hill and rising sun.",
    svg: p => `<path d="M16 54 L60 16 L104 54 V106 H16Z" fill="${p.primary}"/>
      <rect x="40" y="56" width="40" height="50" rx="20" ry="20" fill="${p.soft}"/>
      <circle cx="60" cy="80" r="10" fill="${p.accent}"/><path d="M40 98 C52 86 68 86 80 98 V106 H40Z" fill="${p.secondary}"/>` },
  { id: "bubbles", name: "Bubble Count", idea: "Bubbles of growing size count up and float away.",
    svg: p => `<circle cx="26" cy="92" r="10" fill="${p.sky}"/><circle cx="50" cy="74" r="15" fill="${p.secondary}"/>
      <circle cx="82" cy="46" r="26" fill="${p.primary}"/><circle cx="74" cy="38" r="7" fill="${p.paper}" opacity=".6"/>
      <circle cx="104" cy="96" r="6" fill="${p.accent}"/>` },
  { id: "network", name: "Discovery Network", idea: "Linked nodes form a child figure reaching up.",
    svg: p => `<path d="M60 30 L60 70 M60 46 L30 28 M60 46 L92 22 M60 70 L38 104 M60 70 L84 104" stroke="${p.ink}" stroke-width="5" stroke-linecap="round"/>
      <circle cx="60" cy="22" r="12" fill="${p.accent}"/><circle cx="30" cy="28" r="9" fill="${p.primary}"/><circle cx="92" cy="22" r="9" fill="${p.secondary}"/>
      <circle cx="38" cy="104" r="9" fill="${p.sky}"/><circle cx="84" cy="104" r="9" fill="${p.primary}"/><circle cx="60" cy="58" r="8" fill="${p.secondary}"/>` },
  { id: "leafnum", name: "Leaf Seven", idea: "A leaf vein draws the numeral seven.",
    svg: p => `<path d="M18 100 C18 46 52 14 104 14 C104 68 72 100 18 100Z" fill="${p.primary}"/>
      <path d="M40 40 H82 L52 92" fill="none" stroke="${p.accent}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="98" cy="98" r="10" fill="${p.secondary}"/>` },
  { id: "rainbow", name: "Rainbow Ruler", idea: "A rainbow arc carries ruler ticks for measuring wonder.",
    svg: p => `<path d="M10 98 A50 50 0 0 1 110 98" fill="none" stroke="${p.secondary}" stroke-width="12"/>
      <path d="M26 98 A34 34 0 0 1 94 98" fill="none" stroke="${p.accent}" stroke-width="12"/>
      <path d="M42 98 A18 18 0 0 1 78 98" fill="none" stroke="${p.primary}" stroke-width="12"/>
      ${[0, 1, 2, 3, 4, 5, 6].map(i => `<path d="M${18 + i * 14} 108 v${i % 2 ? 6 : 10}" stroke="${p.ink}" stroke-width="3"/>`).join("")}` },
  { id: "compass", name: "Explorer Compass", idea: "A compass star points every child toward discovery.",
    svg: p => `<circle cx="60" cy="60" r="48" fill="${p.soft}" stroke="${p.ink}" stroke-width="5"/>
      <path d="M60 16 L70 60 L60 104 L50 60Z" fill="${p.primary}"/><path d="M16 60 L60 50 L104 60 L60 70Z" fill="${p.secondary}"/>
      <path d="M60 16 L70 60 L60 60Z" fill="${p.accent}"/><circle cx="60" cy="60" r="7" fill="${p.ink}"/>` }
];

/* Curated combos: [palette, font, logo, layout]. Layout: stack | inline | badge */
window.EDN_COMBOS = (function () {
  const P = window.EDN_PALETTES.map(p => p.id);
  const F = window.EDN_FONTS.map(f => f.id);
  const L = window.EDN_LOGOS.map(l => l.id);
  const layouts = ["inline", "stack", "badge"];
  const out = [];
  let n = 0;
  /* Walk the space with co-prime strides for an even, varied spread of 72 combos. */
  for (let i = 0; i < 72; i++) {
    out.push({
      id: "C" + String(++n).padStart(2, "0"),
      palette: P[i % P.length],
      font: F[(i * 3 + Math.floor(i / 8)) % F.length],
      logo: L[(i * 5 + Math.floor(i / 12)) % L.length],
      layout: layouts[(i + Math.floor(i / 3)) % layouts.length]
    });
  }
  /* Selected brand from client review on 2026-12-09. */
  out.unshift({ id: "EDN", palette: "prairie", font: "poppins", logo: "sprout", layout: "inline", chosen: true });
  return out;
})();
