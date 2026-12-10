/* Course cover art in the EDN brand. Each cover is a 400x240 SVG drawn from brand tokens.
   Used by the prototype cards and exported to SVG/PNG for Moodle course images (tools/art/export_covers.js).
   Copyright 2026 the authors. All rights reserved. */
(function (root) {
  const C = { ink: "#1d2b4f", green: "#2a7230", leaf: "#5aa346", orange: "#c2410c", sun: "#ffc94a", sky: "#4a90c9", paper: "#fffaf0", mint: "#fdf6e3", soft: "#dcebc2", berry: "#a4133c", clay: "#e9a36b" };
  const hills = (a, b) => `<path d="M0 190 C80 160 160 175 220 190 S340 210 400 180 V240 H0Z" fill="${a}"/><path d="M0 214 C110 196 220 208 300 220 S380 228 400 216 V240 H0Z" fill="${b}" opacity=".9"/>`;
  const sunAt = (x, y, r = 22) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${C.sun}"/>`;
  const dots = (x, y) => `<circle cx="${x}" cy="${y}" r="6" fill="${C.orange}"/><circle cx="${x + 18}" cy="${y}" r="6" fill="${C.sun}"/><circle cx="${x + 46}" cy="${y}" r="6" fill="${C.sky}"/>`;
  const sprout = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0 V-46" stroke="${C.green}" stroke-width="6" stroke-linecap="round"/><path d="M0 -26 C-18 -26 -26 -38 -24 -54 C-8 -54 0 -42 0 -26Z" fill="${C.green}"/><path d="M0 -34 C18 -34 26 -46 24 -62 C8 -62 0 -50 0 -34Z" fill="${C.leaf}"/></g>`;
  const frame = (bg, inner) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 240" role="img"><rect width="400" height="240" fill="${bg}"/>${inner}</svg>`;

  const art = {
    ESM01: frame(C.mint, hills(C.soft, C.leaf) + sunAt(330, 56) +
      `<circle cx="170" cy="110" r="46" fill="#fff" stroke="${C.ink}" stroke-width="10"/><path d="M204 144 L244 184" stroke="${C.ink}" stroke-width="14" stroke-linecap="round"/>` + sprout(170, 140, .9)),
    ESM02: frame(C.mint, hills(C.soft, C.leaf) +
      `<path d="M90 60 h120 a18 18 0 0 1 18 18 v40 a18 18 0 0 1 -18 18 h-70 l-24 22 v-22 h-26 a18 18 0 0 1 -18 -18 v-40 a18 18 0 0 1 18 -18Z" fill="#fff" stroke="${C.ink}" stroke-width="5"/>
       <text x="150" y="114" text-anchor="middle" font-family="Poppins, sans-serif" font-weight="800" font-size="44" fill="${C.orange}">?</text>
       <path d="M300 40 l7 15 16 2 -12 11 3 16 -14 -8 -14 8 3 -16 -12 -11 16 -2z" fill="${C.sun}"/><path d="M262 92 l4 9 10 1 -7 7 2 10 -9 -5 -9 5 2 -10 -7 -7 10 -1z" fill="${C.sky}"/>`),
    ESM03: frame(C.mint, hills(C.soft, C.leaf) + sunAt(340, 50) +
      `<rect x="96" y="140" width="40" height="40" rx="6" fill="${C.orange}"/><rect x="264" y="140" width="40" height="40" rx="6" fill="${C.sky}"/>
       <rect x="90" y="122" width="220" height="18" rx="6" fill="${C.sun}"/><rect x="170" y="86" width="60" height="36" rx="6" fill="${C.green}"/>
       <path d="M200 50 l12 36 h-24z" fill="${C.berry}"/>`),
    ESM04: frame(C.mint, hills(C.soft, C.leaf) +
      `<rect x="80" y="70" width="90" height="116" rx="10" fill="#fff" stroke="${C.ink}" stroke-width="5"/><rect x="104" y="60" width="42" height="18" rx="6" fill="${C.ink}"/>
       <path d="M96 104 h58 M96 124 h58 M96 144 h40" stroke="${C.sky}" stroke-width="6" stroke-linecap="round"/>
       <rect x="200" y="150" width="140" height="26" rx="5" fill="${C.sun}"/>${[0, 1, 2, 3, 4, 5, 6].map(i => `<path d="M${212 + i * 18} 150 v${i % 2 ? 9 : 15}" stroke="${C.ink}" stroke-width="3"/>`).join("")}
       <circle cx="270" cy="96" r="28" fill="#fff" stroke="${C.green}" stroke-width="8"/><path d="M290 116 L312 138" stroke="${C.green}" stroke-width="10" stroke-linecap="round"/>`),
    ESM05: frame(C.mint, sunAt(340, 50) + `<path d="M40 200 L300 200 L300 196 L40 110Z" fill="${C.orange}"/><path d="M40 200 H380" stroke="${C.ink}" stroke-width="6"/>
       <circle cx="110" cy="118" r="18" fill="${C.sky}"/><path d="M140 140 q20 -6 34 4 M150 156 q20 -6 34 4" stroke="${C.ink}" stroke-width="4" fill="none" stroke-linecap="round"/>
       <rect x="320" y="166" width="34" height="34" rx="5" fill="${C.green}"/>`),
    ESM06: frame(C.mint, hills(C.soft, C.leaf) +
      `<path d="M70 160 C70 110 120 100 140 120 C160 90 210 110 200 160Z" fill="#8c8c8c"/><path d="M230 70 C280 70 320 120 300 170 C276 150 240 110 230 70Z" fill="${C.sky}" opacity=".8"/>
       <path d="M236 76 L294 164" stroke="#fff" stroke-width="3"/><rect x="120" y="60" width="54" height="40" rx="20" fill="${C.sun}"/><circle cx="330" cy="70" r="18" fill="${C.berry}"/>`),
    ESM07: frame(C.mint, hills(C.soft, C.leaf) + sunAt(338, 50) +
      `<path d="M60 186 h40 l-6 -26 h-28z" fill="${C.clay}"/>${sprout(80, 160, .45)}<path d="M160 186 h44 l-6 -30 h-32z" fill="${C.clay}"/>${sprout(182, 156, .8)}
       <path d="M262 186 h50 l-7 -34 h-36z" fill="${C.clay}"/>${sprout(287, 152, 1.25)}<circle cx="287" cy="66" r="10" fill="${C.berry}"/>`),
    ESM08: frame(C.mint, `<circle cx="200" cy="120" r="70" fill="${C.sky}"/><path d="M150 90 c20 -10 30 10 50 0 s30 20 20 40 -40 10 -50 30 -30 -10 -30 -30 0 -30 10 -40z" fill="${C.leaf}"/>
       <path d="M60 70 q30 -18 60 0 t60 0" stroke="${C.ink}" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M40 98 q30 -18 60 0" stroke="${C.ink}" stroke-width="5" fill="none" stroke-linecap="round"/>
       <path d="M320 70 c0 0 -24 30 -24 46 a24 24 0 0 0 48 0 c0 -16 -24 -46 -24 -46z" fill="${C.sky}" stroke="${C.ink}" stroke-width="4"/>`),
    ESM09: frame(C.mint, hills(C.soft, C.leaf) + sunAt(110, 76, 34) +
      `<path d="M190 120 a30 30 0 0 1 56 -16 a26 26 0 0 1 46 20 a20 20 0 0 1 -4 40 h-92 a22 22 0 0 1 -6 -44z" fill="#fff" stroke="${C.ink}" stroke-width="4"/>
       <path d="M230 176 l-8 18 M256 176 l-8 18 M282 176 l-8 18" stroke="${C.sky}" stroke-width="5" stroke-linecap="round"/>
       <g stroke="${C.sky}" stroke-width="4" stroke-linecap="round"><path d="M340 50 v34 M323 67 h34 M328 55 l24 24 M352 55 l-24 24"/></g>`),
    EMC01: frame(C.mint, hills(C.soft, C.leaf) + sunAt(336, 52) + dots(120, 186) + sprout(176, 186, 1.2) +
      `<text x="80" y="90" font-family="Poppins, sans-serif" font-weight="800" font-size="44" fill="${C.orange}">1 2 3</text>`),
    EMC02: frame(C.mint, hills(C.soft, C.leaf) + `${[["1", C.orange, 80], ["2", C.sky, 160], ["3", C.green, 240]].map(([n, c, x], i) =>
      `<rect x="${x}" y="${150 - i * 30}" width="66" height="${40 + i * 30}" rx="10" fill="${c}"/><text x="${x + 33}" y="${140 - i * 30}" text-anchor="middle" font-family="Poppins, sans-serif" font-weight="800" font-size="34" fill="${C.ink}">${n}</text>`).join("")}` + sunAt(340, 56)),
    EMC03: frame(C.mint, `<path d="M30 70 C120 40 280 40 370 70" stroke="${C.ink}" stroke-width="4" fill="none"/>${[C.orange, C.sky, C.orange, C.sky, C.orange, C.sky, C.orange].map((c, i) =>
      `<circle cx="${60 + i * 46}" cy="${62 - Math.sin(i / 6 * Math.PI) * 18}" r="16" fill="${c}"/>`).join("")}
      ${[0, 1, 2, 3, 4, 5].map(i => i % 2 ? `<rect x="${52 + i * 50}" y="130" width="40" height="40" rx="6" fill="${C.green}"/>` : `<path d="M${72 + i * 50} 128 l22 42 h-44z" fill="${C.sun}"/>`).join("")}` + `<path d="M0 206 H400 V240 H0Z" fill="${C.leaf}"/>`),
    EMC04: frame(C.mint, hills(C.soft, C.leaf) + `<circle cx="100" cy="110" r="40" fill="${C.sky}"/><rect x="164" y="74" width="72" height="72" rx="8" fill="${C.orange}"/>
      <path d="M300 70 L346 150 H254Z" fill="${C.sun}"/><path d="M180 186 l20 -20 l20 20 l-20 20z" fill="${C.green}"/>`),
    EMC05: frame(C.mint, hills(C.soft, C.leaf) + `<path d="M200 60 V170 M140 170 H260" stroke="${C.ink}" stroke-width="7" stroke-linecap="round"/><path d="M110 86 L290 74" stroke="${C.ink}" stroke-width="7" stroke-linecap="round"/>
      <path d="M90 90 h44 l-8 30 h-28z" fill="${C.orange}"/><path d="M268 78 h44 l-8 24 h-28z" fill="${C.sky}"/><rect x="40" y="196" width="160" height="20" rx="4" fill="${C.sun}"/>${[0, 1, 2, 3, 4, 5, 6, 7].map(i => `<path d="M${50 + i * 20} 196 v${i % 2 ? 7 : 12}" stroke="${C.ink}" stroke-width="3"/>`).join("")}`),
    EMC06: frame(C.mint, `<path d="M70 196 H350 M70 196 V50" stroke="${C.ink}" stroke-width="6" stroke-linecap="round"/>${[[C.orange, 70], [C.sky, 120], [C.green, 50], [C.sun, 100]].map(([c, h], i) =>
      `<rect x="${96 + i * 62}" y="${190 - h}" width="40" height="${h}" rx="6" fill="${c}"/>`).join("")}<circle cx="330" cy="70" r="16" fill="${C.berry}"/>`),
    EMC07: frame(C.mint, hills(C.soft, C.leaf) + `<path d="M120 70 h60 a14 14 0 1 1 28 0 h60 v60 a14 14 0 1 0 0 28 v40 h-148z" fill="${C.sky}" stroke="${C.ink}" stroke-width="5"/>
      <text x="196" y="150" text-anchor="middle" font-family="Poppins, sans-serif" font-weight="800" font-size="54" fill="#fff">?</text>` + sunAt(340, 52)),
    EMC08: frame(C.mint, `<path d="M60 100 L200 36 L340 100 V200 H60Z" fill="#fff" stroke="${C.ink}" stroke-width="6"/>
      <path d="M90 140 H310 M90 176 H310" stroke="${C.clay}" stroke-width="8"/><rect x="110" y="114" width="24" height="26" rx="3" fill="${C.orange}"/><circle cx="170" cy="128" r="12" fill="${C.sky}"/>
      <path d="M220 140 l14 -26 l14 26z" fill="${C.sun}"/><rect x="262" y="150" width="30" height="26" rx="3" fill="${C.green}"/>${dots(130, 166).replace(/r="6"/g, 'r="7"')}`)
  };
  root.EDN_COVERS = art;
})(typeof window !== "undefined" ? window : globalThis);
