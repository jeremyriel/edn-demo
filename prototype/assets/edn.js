/* Early Discovery Network prototype shell: header, footer, brand, accessibility, tour, language, surveys.
   Copyright 2026 the authors. All rights reserved. */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const store = {
    get: (k, d) => { try { const v = localStorage.getItem("edn." + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: (k, v) => localStorage.setItem("edn." + k, JSON.stringify(v))
  };
  const esc = v => String(v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  window.EDN = { store, $, $$, esc };
  const page = document.body.dataset.page || "";

  /* Brand: apply a combo from the brand browser. Default C01. */
  function applyBrand() {
    const qs = new URLSearchParams(location.search).get("combo");
    if (qs) store.set("combo", qs);
    const id = store.get("combo", "EDN");
    const C = window.EDN_COMBOS || [], P = window.EDN_PALETTES || [], F = window.EDN_FONTS || [], L = window.EDN_LOGOS || [];
    const c = C.find(x => x.id === id) || C[0];
    if (!c) return null;
    const p = P.find(x => x.id === c.palette), f = F.find(x => x.id === c.font), l = L.find(x => x.id === c.logo);
    const r = document.documentElement.style;
    ["ink", "primary", "secondary", "accent", "sky", "paper", "soft"].forEach(k => r.setProperty("--" + k, p[k]));
    const lum = h => { const v = [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16) / 255).map(x => x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4)); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
    const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
    const on = bg => ratio(bg, "#ffffff") >= ratio(bg, p.ink) ? "#ffffff" : p.ink;
    r.setProperty("--on-primary", on(p.primary)); r.setProperty("--on-secondary", on(p.secondary));
    r.setProperty("--hf", `"${f.head}"`); r.setProperty("--bf", `"${f.body}"`); r.setProperty("--hw", f.weight);
    const link = document.createElement("link"); link.rel = "stylesheet";
    // The chosen EDN pair (Poppins + Open Sans) is self-hosted. Other brand-browser pairs still load from Google Fonts.
    link.href = (f.head === "Poppins" && f.body === "Open Sans") ? "../packages/player/fonts/fonts.css"
      : "https://fonts.googleapis.com/css2?family=" + f.gf + "&display=swap";
    document.head.appendChild(link);
    return { c, p, f, l };
  }
  const brand = applyBrand();
  /* Hero tint option for review: ?hero=gray or ?hero=green. */
  const heroQ = new URLSearchParams(location.search).get("hero");
  if (heroQ) store.set("hero", heroQ);
  document.documentElement.style.setProperty("--hero", store.get("hero", "cream") === "gray" ? "#f1f2f0" : "#fdf8ec");
  const logoSvg = (label) => brand ? `<svg viewBox="0 0 120 120" role="img" aria-label="${label || ""}" ${label ? "" : 'aria-hidden="true"'}>${brand.l.svg(brand.p)}</svg>` : "";
  window.EDN.logoSvg = logoSvg;

  /* Language strings. Spanish covers the site shell in the prototype. */
  const I18N = {
    es: {
      "nav.home": "Inicio", "nav.courses": "Cursos", "nav.dashboard": "Mi aprendizaje", "nav.certs": "Certificados",
      "nav.help": "Ayuda", "nav.about": "Acerca de", "nav.faq": "Preguntas", "nav.contact": "Contacto",
      "tools.access": "Accesibilidad", "tools.tour": "Recorrido", "tools.signin": "Entrar", "tools.menu": "Menú",
      "hero.title": "Grandes ideas para pequeños científicos y matemáticos",
      "hero.lead": "Cursos alegres para maestros de primera infancia. Obtenga horas de Gateways e ISBE a su ritmo.",
      "hero.cta1": "Explorar cursos", "hero.cta2": "Hacer el recorrido",
      "foot.tag": "Aprendizaje profesional STEM para la primera infancia."
    }
  };
  const lang = store.get("lang", "en");
  function t(key, fallback) { return (I18N[lang] && I18N[lang][key]) || fallback; }

  /* Header */
  const user = store.get("user", null);
  const nav = [
    ["index.html", "nav.home", "Home", "home"], ["catalog.html", "nav.courses", "Courses", "catalog"],
    ["dashboard.html", "nav.dashboard", "My Learning", "dashboard"], ["certificates.html", "nav.certs", "Certificates", "certificates"],
    ["tutorials.html", "nav.help", "Help", "tutorials"], ["about.html", "nav.about", "About", "about"],
    ["faq.html", "nav.faq", "FAQ", "faq"], ["contact.html", "nav.contact", "Contact", "contact"]
  ];
  const header = document.createElement("header");
  header.className = "site-header";
  header.innerHTML = `
    <div class="notice-proto">Prototype preview with sample data. <a href="admin.html">Admin mock</a> &middot; <a href="research.html">Research mock</a> &middot; <a href="../branding/">Brand browser</a> <a class="review-btn" href="../review/group/" title="https://jeremyriel.github.io/edn-demo/review/group/">Course review: jeremyriel.github.io/edn-demo/review/group/</a></div>
    <div class="wrap">
      <a class="brand-lockup" href="index.html" id="tour-logo">${logoSvg("")}<span>Early Discovery<em>Network</em></span><span class="sr-only">Home</span></a>
      <nav class="main-nav" id="main-nav" aria-label="Main">
        <ul>${nav.map(([h, k, d, id]) => `<li><a href="${h}" ${page === id ? 'aria-current="page"' : ""} data-i18n="${k}">${t(k, d)}</a></li>`).join("")}</ul>
      </nav>
      <div class="head-tools">
        <button type="button" class="icon-btn hide-sm" id="tourBtn" data-i18n="tools.tour">${t("tools.tour", "Tour")}</button>
        <a class="btn btn-primary btn-sm" id="signinBtn" href="${user ? "dashboard.html" : "signup.html"}">${user ? esc(user.first) : t("tools.signin", "Sign in")}</a>
        <button type="button" class="nav-toggle" aria-expanded="false" aria-controls="main-nav" data-i18n="tools.menu">${t("tools.menu", "Menu")}</button>
      </div>
    </div>`;
  const skip = document.createElement("a");
  skip.className = "skip"; skip.href = "#main"; skip.textContent = "Skip to main content";
  document.body.prepend(header); document.body.prepend(skip);
  $(".nav-toggle").addEventListener("click", e => {
    const open = $("#main-nav").classList.toggle("open"); e.currentTarget.setAttribute("aria-expanded", open);
  });

  /* Footer */
  const footer = document.createElement("footer");
  footer.className = "site-footer";
  footer.innerHTML = `<div class="wrap"><div class="cols">
      <div><div class="brand-lockup" style="color:#fff">${logoSvg("")}<span>Early Discovery<em style="color:var(--accent)">Network</em></span></div>
      <p data-i18n="foot.tag">${t("foot.tag", "Early STEM professional learning for early childhood educators.")}</p>
      <p>Home of Early Science Matters and Early Math Counts.</p></div>
      <div><h2 class="hf" style="font-size:1rem">Learn</h2><ul><li><a href="catalog.html">All courses</a></li><li><a href="catalog.html?d=science">Science</a></li><li><a href="catalog.html?d=math">Math</a></li><li><a href="catalog.html#bundles">Bundles</a></li></ul></div>
      <div><h2 class="hf" style="font-size:1rem">Support</h2><ul><li><a href="tutorials.html">Tutorials</a></li><li><a href="faq.html">FAQ</a></li><li><a href="contact.html">Contact</a></li><li><a href="accessibility.html">Accessibility</a></li></ul></div>
      <div><h2 class="hf" style="font-size:1rem">Company</h2><ul><li><a href="about.html">About</a></li><li><a href="animations.html">Animation concepts</a></li><li><a href="privacy.html">Privacy</a></li><li><a href="terms.html">Terms</a></li></ul></div>
    </div>
    <div class="legal">Copyright 2026 Early Discovery Network LLC and the course authors. All rights reserved. Course content carries the copyright year shown on each course page.</div></div>`;
  document.body.appendChild(footer);

  /* Save a jsPDF document. Uses the Claude artifact downloads capability online, a normal download locally. */
  window.EDN.savePdf = async function (doc, filename) {
    try {
      if (window.claude && typeof window.claude.use === "function") {
        const dl = await window.claude.use("downloads");
        if (dl) { await dl.save({ filename, data: doc.output("blob") }); window.EDN.toast("Your PDF is ready."); return; }
      }
    } catch (e) { window.EDN.toast("The download was not saved."); return; }
    doc.save(filename);
  };

  /* Toast */
  window.EDN.toast = function (msg) {
    const el = document.createElement("div"); el.className = "toast"; el.setAttribute("role", "status"); el.textContent = msg;
    document.body.appendChild(el); setTimeout(() => el.remove(), 3200);
  };

  /* Accessibility and language panel */
  const prefs = Object.assign({ scale: 1, contrast: false, dyslexia: false, spacing: false, motion: false, links: false, guide: false, captions: true }, store.get("prefs", {}));
  function applyPrefs() {
    document.documentElement.style.setProperty("--scale", prefs.scale);
    document.body.classList.toggle("hi-contrast", prefs.contrast);
    document.body.classList.toggle("dyslexia", prefs.dyslexia);
    document.body.classList.toggle("spacing", prefs.spacing);
    document.body.classList.toggle("reduce-motion", prefs.motion);
    document.body.classList.toggle("readable-links", prefs.links);
    document.body.classList.toggle("guide", prefs.guide);
    store.set("prefs", prefs);
  }
  {
    // Self-hosted OpenDyslexic for the dyslexia-friendly font option.
    const l = document.createElement("link"); l.rel = "stylesheet"; l.href = "assets/fonts/opendyslexic.css"; document.head.appendChild(l);
  }
  const guide = document.createElement("div"); guide.className = "reading-guide"; guide.setAttribute("aria-hidden", "true"); document.body.appendChild(guide);
  document.addEventListener("mousemove", e => { if (prefs.guide) guide.style.top = (e.clientY - 18) + "px"; });
  applyPrefs();
  const fab = document.createElement("button");
  fab.type = "button"; fab.className = "btn btn-secondary a11y-fab"; fab.id = "a11yBtn";
  fab.setAttribute("aria-expanded", "false"); fab.setAttribute("aria-controls", "a11yPanel");
  fab.innerHTML = `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><circle cx="12" cy="4" r="2.2" fill="currentColor"/><path d="M4 8 L12 9.5 L20 8 M12 9.5 V15 M12 15 L8 22 M12 15 L16 22" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linecap="round"/></svg><span data-i18n="tools.access">${t("tools.access", "Accessibility")}</span>`;
  document.body.appendChild(fab);
  const panel = document.createElement("div");
  panel.className = "a11y-panel"; panel.id = "a11yPanel"; panel.hidden = true; panel.setAttribute("role", "dialog"); panel.setAttribute("aria-labelledby", "a11yTitle");
  const row = (id, label) => `<div class="row"><label for="${id}">${label}</label><input type="checkbox" id="${id}" ${prefs[id.replace("p-", "")] ? "checked" : ""}></div>`;
  panel.innerHTML = `<h2 id="a11yTitle">Accessibility and language</h2>
    <div class="row"><label for="p-scale">Text size</label><select id="p-scale">${[1, 1.15, 1.3, 1.5, 1.75].map(s => `<option value="${s}" ${prefs.scale == s ? "selected" : ""}>${Math.round(s * 100)}%</option>`).join("")}</select></div>
    ${row("p-contrast", "High contrast")}${row("p-dyslexia", "Dyslexia-friendly font")}${row("p-spacing", "Wider text spacing")}
    ${row("p-motion", "Stop animations")}${row("p-links", "Underline all links")}${row("p-guide", "Reading guide line")}${row("p-captions", "Captions on by default")}
    <div class="row"><label for="p-lang">Language</label><select id="p-lang"><option value="en">English</option><option value="es">Español</option></select></div>
    <div class="row"><span>Read this page aloud</span><button type="button" class="icon-btn" id="p-read">Play</button></div>
    <div class="row"><span>Translate the full page</span><button type="button" class="icon-btn" id="p-gt">Translate</button></div>
    <div id="google_translate_element"></div>
    <p class="hint">Your choices stay on this device. Moodle saves them to your profile on the live site.</p>
    <button type="button" class="btn btn-primary btn-sm" id="a11yClose">Close</button>`;
  document.body.appendChild(panel);
  function togglePanel(open) { panel.hidden = !open; fab.setAttribute("aria-expanded", String(open)); if (open) $("#p-scale").focus(); else fab.focus(); }
  fab.onclick = () => togglePanel(panel.hidden);
  $("#a11yClose").onclick = () => togglePanel(false);
  panel.addEventListener("keydown", e => { if (e.key === "Escape") togglePanel(false); });
  $("#p-scale").onchange = e => { prefs.scale = +e.target.value; applyPrefs(); };
  ["contrast", "dyslexia", "spacing", "motion", "links", "guide", "captions"].forEach(k => $("#p-" + k).onchange = e => { prefs[k] = e.target.checked; applyPrefs(); });
  $("#p-lang").value = lang;
  $("#p-lang").onchange = e => { store.set("lang", e.target.value); location.reload(); };
  $("#p-read").onclick = () => {
    if (!("speechSynthesis" in window)) return window.EDN.toast("Read aloud is not available in this browser.");
    if (speechSynthesis.speaking) { speechSynthesis.cancel(); $("#p-read").textContent = "Play"; return; }
    const u = new SpeechSynthesisUtterance($("#main").innerText.slice(0, 6000)); u.lang = lang === "es" ? "es-US" : "en-US";
    u.onend = () => $("#p-read").textContent = "Play"; speechSynthesis.speak(u); $("#p-read").textContent = "Stop";
  };
  if (["consent", "research", "signup", "profile"].includes(page)) { $("#p-gt").disabled = true; $("#p-gt").title = "Translation is off on pages with personal data."; }
  $("#p-gt").onclick = () => {
    window.googleTranslateElementInit = () => new google.translate.TranslateElement({ pageLanguage: "en", includedLanguages: "es,pl,zh-CN,ar,vi,ko,tl,ru,uk,fr", layout: 0 }, "google_translate_element");
    const s = document.createElement("script"); s.src = "https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit"; document.body.appendChild(s);
    $("#p-gt").disabled = true;
  };
  if (lang !== "en") $$("[data-i18n]").forEach(el => { const v = t(el.dataset.i18n, null); if (v) el.textContent = v; });
  document.documentElement.lang = lang;

  /* Guided tour. Steps span pages from sign up to certificate. */
  const TOUR = [
    { page: "home", sel: "#tour-logo", title: "Welcome to Early Discovery Network", body: "This quick tour shows how to find a course, learn and earn your certificate. Press Next to begin." },
    { page: "home", sel: "#main-nav", title: "Main menu", body: "Use this menu to reach courses, your learning page, certificates and help." },
    { page: "home", sel: "#a11yBtn", title: "Accessibility tools", body: "Change text size, contrast, language and more. Your settings follow you to every page." },
    { page: "home", sel: "#signinBtn", title: "Create your free account", body: "Sign up with your email. Add your Gateways number or IEIN to send hours to Illinois." },
    { page: "catalog", sel: "#search", title: "Search the catalog", body: "Type a topic like ramps or counting. Filters narrow results by subject, hours and price." },
    { page: "catalog", sel: "#results .course-card", title: "Pick a course", body: "Each card shows hours, price and format. Open a card to see details." },
    { page: "course", sel: "#enrollBox", title: "Enroll or buy", body: "Free courses open right away. Paid courses go to a secure Stripe checkout." },
    { page: "dashboard", sel: "#myCourses", title: "Your learning page", body: "Resume any course from here. Progress bars show how far you have come." },
    { page: "dashboard", sel: "#licensure", title: "Illinois credit", body: "Link your Gateways and ISBE accounts. Finished hours appear here with their status." },
    { page: "player", sel: "#playerBar", title: "Move through lessons", body: "Use Next and Back or the lesson list. Captions and transcripts sit under each slide." },
    { page: "certificates", sel: "#certList", title: "Your certificates", body: "Download a PDF anytime. Each certificate lists your name, course and hours earned." },
    { page: "certificates", sel: "#tourBtn", title: "Tour complete", body: "Restart this tour anytime with the Tour button. You can also turn it off in settings." }
  ];
  const pageFile = { home: "index.html", catalog: "catalog.html", course: "course.html?id=ESM05", dashboard: "dashboard.html", player: "player.html?id=ESM05", certificates: "certificates.html" };
  let scrim, card, step = -1;
  function endTour(done) {
    if (scrim) scrim.remove(); if (card) card.remove(); scrim = card = null; step = -1;
    store.set("tourStep", null); if (done) store.set("tourSeen", true);
  }
  function showStep(i) {
    const s = TOUR[i];
    if (!s) return endTour(true);
    if (s.page !== page) { store.set("tourStep", i); location.href = pageFile[s.page]; return; }
    step = i; store.set("tourStep", i);
    const target = $(s.sel);
    if (!scrim) { scrim = document.createElement("div"); scrim.className = "tour-scrim"; scrim.innerHTML = '<div class="tour-hole"></div>'; document.body.appendChild(scrim); }
    if (!card) {
      card = document.createElement("div"); card.className = "tour-card"; card.setAttribute("role", "dialog"); card.setAttribute("aria-modal", "false"); card.setAttribute("aria-labelledby", "tourTitle");
      document.body.appendChild(card);
    }
    const hole = $(".tour-hole", scrim);
    card.innerHTML = `<h2 id="tourTitle">${s.title}</h2><p>${s.body}</p>
      <div class="tour-actions"><span class="count">Step ${i + 1} of ${TOUR.length}</span>
      <span><button type="button" class="btn btn-ghost btn-sm" id="tourEnd">End tour</button>
      ${i > 0 ? '<button type="button" class="btn btn-ghost btn-sm" id="tourBack">Back</button>' : ""}
      <button type="button" class="btn btn-primary btn-sm" id="tourNext">${i === TOUR.length - 1 ? "Finish" : "Next"}</button></span></div>`;
    $("#tourNext").onclick = () => showStep(i + 1);
    $("#tourEnd").onclick = () => endTour(true);
    if ($("#tourBack")) $("#tourBack").onclick = () => showStep(i - 1);
    $("#tourNext").focus();
    const place = () => {
      if (!target) { hole.style.cssText = "left:50%;top:40%;width:0;height:0"; card.style.left = "50%"; card.style.top = "40%"; card.style.transform = "translate(-50%,-50%)"; return; }
      const r = target.getBoundingClientRect(), pad = 8;
      hole.style.left = (r.left - pad) + "px"; hole.style.top = (r.top - pad) + "px"; hole.style.width = (r.width + pad * 2) + "px"; hole.style.height = (r.height + pad * 2) + "px";
      card.style.transform = "none";
      const below = r.bottom + 16, w = card.offsetWidth, h = card.offsetHeight;
      card.style.left = Math.max(12, Math.min(innerWidth - w - 12, r.left)) + "px";
      card.style.top = (below + h < innerHeight ? below : Math.max(12, r.top - h - 16)) + "px";
    };
    if (target) target.scrollIntoView({ block: "center", behavior: prefs.motion ? "auto" : "smooth" });
    setTimeout(place, 350); window.onresize = place; window.onscroll = place;
  }
  document.addEventListener("keydown", e => { if (e.key === "Escape" && card) endTour(true); });
  window.EDN.startTour = () => showStep(0);
  $("#tourBtn").onclick = () => showStep(0);
  const tourEnabled = store.get("tourEnabled", true) && !new URLSearchParams(location.search).has("notour");
  const pending = store.get("tourStep", null);
  window.addEventListener("load", () => {
    if (pending !== null && TOUR[pending] && TOUR[pending].page === page) showStep(pending);
    else if (tourEnabled && !store.get("tourSeen", false) && page === "home") setTimeout(() => showStep(0), 600);
    if (!tourEnabled) $("#tourBtn").hidden = false;
  });

  /* Admin-togglable session pop-up survey. */
  const admin = Object.assign({ popupSurvey: true, consent: true, surveyEvery: 3 }, store.get("admin", {}));
  window.EDN.admin = admin;
  window.EDN.saveAdmin = a => store.set("admin", a);
  const visits = store.get("visits", 0) + 1; store.set("visits", visits);
  if (admin.popupSurvey && page === "dashboard" && visits % admin.surveyEvery === 0 && store.get("tourStep", null) === null) {
    setTimeout(() => {
      const back = document.createElement("div"); back.className = "modal-back";
      back.innerHTML = `<div class="modal" role="dialog" aria-modal="true" aria-labelledby="sv"><h2 id="sv">Quick check-in</h2>
        <p>This two-question survey takes 20 seconds. Your answers help us improve courses.</p>
        <fieldset><legend>How useful was today's session for your classroom?</legend><div class="likert">
        ${["Not useful", "A little", "Useful", "Very useful"].map((x, i) => `<label><input type="radio" name="q1" value="${i + 1}">${x}</label>`).join("")}</div></fieldset>
        <label for="q2">What idea will you try with children this week?</label><textarea id="q2"></textarea>
        <div style="display:flex;gap:10px;margin-top:14px"><button class="btn btn-primary" id="svSend" type="button">Send</button><button class="btn btn-ghost" id="svSkip" type="button">Skip</button></div></div>`;
      document.body.appendChild(back); $("#svSend").focus();
      const close = m => { back.remove(); window.EDN.toast(m); };
      $("#svSend").onclick = () => close("Thanks. Your answers were saved.");
      $("#svSkip").onclick = () => close("Survey skipped.");
    }, 1200);
  }

  /* Card renderer shared by pages. */
  window.EDN.price = c => c.price === 0 ? `<span>Free</span>` : c.sale ? `<span>$${c.sale}</span><s>$${c.price}</s>` : `<span>$${c.price}</span>`;
  window.EDN.card = function (c) {
    const d = c.d === "science" ? "esm" : "emc", dn = c.d === "science" ? "Early Science Matters" : "Early Math Counts";
    const cover = (window.EDN_COVERS || {})[c.id];
    return `<article class="course-card ${d}">${cover ? `<div class="cover" aria-hidden="true">${cover}</div>` : ""}<div class="band${cover ? " slim" : ""}">${cover ? "" : window.EDN_ART[c.d]}${dn}</div><div class="body">
      <h3><a href="course.html?id=${c.id}">${c.title}</a></h3><p style="margin:0">${c.desc}</p>
      <div class="tags"><span class="tag">${c.hours} PD ${c.hours === 1 ? "hour" : "hours"}</span><span class="tag">Self-paced</span>
      ${c.price === 0 ? '<span class="tag free">Free</span>' : ""}${c.sale ? '<span class="tag sale">Sale</span>' : ""}</div>
      <div class="price">${window.EDN.price(c)}</div></div></article>`;
  };
  window.EDN.bundleCard = function (b) {
    return `<article class="course-card bundle"><div class="band">${window.EDN_ART.bundle}Bundle</div><div class="body">
      <h3><a href="checkout.html?item=${b.id}">${b.title}</a></h3><p style="margin:0">${b.desc}</p>
      <div class="tags"><span class="tag">Up to ${b.hours} PD hours</span>${b.sale ? '<span class="tag sale">Sale</span>' : ""}</div>
      <div class="price">${window.EDN.price(b)}</div></div></article>`;
  };
})();
