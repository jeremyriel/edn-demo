/* EDN accessible course player (SCORM 1.2).
   Loads course.json, renders lessons, knowledge checks and a scored final quiz.
   Copyright 2026 the authors. All rights reserved. */
(function () {
  "use strict";
  const $ = s => document.querySelector(s);
  const qs = new URLSearchParams(location.search);
  /* Only same-origin relative folders. Packaged builds keep course.json beside index.html. */
  const rawBase = qs.get("course") || "";
  const base = /^[a-z][\w+.-]*:|^\/\/|\\|(^|\/)\.\.(\/|$)/i.test(rawBase) && !/^(\.\.\/)+content\/[A-Z]{3}\d{2}\/$/.test(rawBase) ? "" : rawBase;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const DROP = /^(question \d+ of \d+|results slide|answer key|untitled slide|title page|sponsors)/i;
  const FINAL_DRAW = +(qs.get("draw") || 10);
  let course, pages = [], state = { i: 0, seen: [], ans: {}, draw: null, best: 0 }, started = Date.now();
  let prefs = { cc: true, rate: 1, hc: false };
  try { Object.assign(prefs, JSON.parse(localStorage.getItem("edn.player") || "{}")); } catch (e) { /* ignore */ }

  function savePrefs() { try { localStorage.setItem("edn.player", JSON.stringify(prefs)); } catch (e) { /* ignore */ } }

  function seededShuffle(arr, seed) {
    const a = arr.slice(); let s = seed;
    for (let i = a.length - 1; i > 0; i--) { s = (s * 9301 + 49297) % 233280; const j = Math.floor(s / 233280 * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  function build() {
    const qById = Object.fromEntries(course.quiz.map(q => [q.id, q]));
    const finals = course.quiz.filter(q => q.section === "final" && !q.survey);
    for (const s of course.slides) {
      const q = s.question && qById[s.question];
      if (q && q.section === "final") continue;
      if (DROP.test(s.title) && !(s.text || []).length) continue;
      if (/^final quiz$/i.test(s.title)) continue;
      pages.push({ kind: "slide", slide: s, q: q && q.section === "check" ? q : null, title: s.title || "Lesson" });
    }
    if (course.journal && (course.journal.closing || []).length) pages.push({ kind: "plan", title: "My classroom plan" });
    if (finals.length) {
      if (!state.draw) state.draw = seededShuffle(finals.map(q => q.id), Date.now() % 233280).slice(0, Math.min(FINAL_DRAW, finals.length));
      pages.push({ kind: "final", title: "Final quiz", qs: state.draw.map(id => qById[id]).filter(Boolean) });
    }
    if (journalOrder().length) pages.push({ kind: "journal", title: "My journal" });
    pages.push({ kind: "end", title: "Finish" });
  }

  function paragraphs(text) {
    return text.split("\n").map(l => l.trim()).filter(Boolean);
  }
  function renderText(list) {
    return (list || []).map(t => {
      const lines = paragraphs(t);
      if (lines.length > 2 && lines.slice(1).every(l => l.length < 160)) return `<p>${esc(lines[0])}</p><ul>${lines.slice(1).map(l => `<li>${esc(l)}</li>`).join("")}</ul>`;
      return lines.map(l => `<p>${esc(l)}</p>`).join("");
    }).join("");
  }
  function vttBlob(cues) {
    const ts = t => new Date(t * 1000).toISOString().substr(11, 12);
    const body = "WEBVTT\n\n" + cues.map(c => `${ts(c.start)} --> ${ts(c.end)}\n${c.text}`).join("\n\n");
    return URL.createObjectURL(new Blob([body], { type: "text/vtt" }));
  }
  function mediaBlock(m, kind, idx, transcriptFallback) {
    const id = `${kind}${idx}`, cues = m.captions || [];
    const track = cues.length ? `<track kind="captions" srclang="en" label="English" src="${vttBlob(cues)}">` : "";
    const transcript = cues.length ? cues.map(c => c.text).join(" ") : (transcriptFallback || "");
    const tag = kind === "video"
      ? `<video id="${id}" controls playsinline preload="metadata" src="${esc(base + m.src)}">${track}</video>`
      : `<audio id="${id}" controls preload="metadata" src="${esc(base + m.src)}">${track}</audio>`;
    return `<div class="media">${kind === "audio" ? '<p style="margin:0 0 6px;font-weight:700">Narration</p>' : ""}${tag}
      <div class="cc" id="${id}cc" aria-hidden="true" ${prefs.cc && cues.length ? "" : "hidden"}></div>
      ${transcript ? `<details class="transcript"><summary>Read the transcript</summary><p>${esc(transcript)}</p></details>` : ""}</div>`;
  }
  function wireMedia() {
    document.querySelectorAll("audio,video").forEach(el => {
      el.playbackRate = prefs.rate;
      const cc = document.getElementById(el.id + "cc");
      const tr = el.textTracks && el.textTracks[0];
      if (tr) {
        tr.mode = "hidden";
        tr.oncuechange = () => { const c = tr.activeCues && tr.activeCues[0]; if (cc) cc.textContent = c ? c.text : ""; };
      }
    });
  }
  function questionHtml(q, name, locked) {
    const multi = q.choices.filter(c => c.correct).length > 1 || /multiResp/i.test(q.type);
    const prev = state.ans[q.id] || [];
    return `<div class="q"><fieldset><legend>${esc(q.prompt)}</legend>${multi ? '<p style="margin:0 0 6px">Select all that apply.</p>' : ""}
      ${q.choices.map(c => `<label><input type="${multi ? "checkbox" : "radio"}" name="${name}" value="${esc(c.id)}" ${prev.includes(c.id) ? "checked" : ""} ${locked ? "disabled" : ""}>${esc(c.text)}</label>`).join("")}
      </fieldset><div class="fb" id="fb-${name}" role="status"></div></div>`;
  }
  function chosen(name) { return [...document.querySelectorAll(`input[name="${name}"]:checked`)].map(i => i.value); }
  function isRight(q, ids) {
    const right = q.choices.filter(c => c.correct).map(c => c.id).sort();
    return right.length && right.join("|") === ids.slice().sort().join("|");
  }

  /* Every prompt in course order, once each: [id, label, context]. */
  function journalOrder() {
    const seen = new Set(), out = [];
    for (const s of course.slides) for (const pr of s.prompts || []) if (!seen.has(pr.id)) { seen.add(pr.id); out.push([pr.id, pr.label, s.title || "", pr.starter]); }
    for (const pr of (course.journal && course.journal.closing) || []) if (!seen.has(pr.id)) { seen.add(pr.id); out.push([pr.id, pr.label, "My classroom plan", pr.starter]); }
    return out;
  }

  const cleanLine = t => String(t).replace(/[\r\n]+/g, " ").replace(/\s+/g, " ").trim();
  /* Lesson text with each journal box placed right under the line it answers. */
  function textWithPrompts(s) {
    const prompts = (s.prompts || []).slice(), used = new Set();
    const lines = (s.text || []).flatMap(t => String(t).split("\n")).map(l => l.trim()).filter(Boolean);
    let html = "";
    lines.forEach(l => {
      const here = prompts.filter(pr => pr.anchor && !used.has(pr.id) && cleanLine(l) === pr.anchor);
      const cl = cleanLine(l);
      const norm = t => t.replace(/&/g, "and").toLowerCase();
      const fragment = cl.length > 0 && prompts.some(pr => pr.anchor && pr.anchor !== cl && norm(pr.anchor).includes(norm(cl)));
      if (!here.length && !fragment && !prompts.some(pr => pr.anchor && used.has(pr.id) && cl === pr.anchor)) html += `<p>${esc(l)}</p>`;
      here.forEach(pr => { used.add(pr.id); html += EDNJournal.fieldHtml(pr, s.title); });
    });
    const rest = prompts.filter(pr => !used.has(pr.id));
    if (rest.length) html += rest.map(pr => EDNJournal.fieldHtml(pr, s.title)).join("");
    return html;
  }
  function journalCounter(prompts) {
    const req = prompts.filter(p => p.required !== false);
    if (!req.length) return "";
    const done = req.length - EDNJournal.missing(req).length;
    return `<p class="journal-counter" id="jcount" role="status">${done} of ${req.length} journal ${req.length === 1 ? "box" : "boxes"} answered</p>`;
  }
  function pagePrompts(p) {
    if (p.kind === "slide") return p.slide.prompts || [];
    if (p.kind === "plan") return course.journal.closing || [];
    return [];
  }
  function refreshCounter() {
    const c = document.getElementById("jcount"); if (!c) return;
    const req = pagePrompts(pages[state.i]).filter(p => p.required !== false);
    c.textContent = `${req.length - EDNJournal.missing(req).length} of ${req.length} journal ${req.length === 1 ? "box" : "boxes"} answered`;
    const w = document.getElementById("jwarn"); if (w && !EDNJournal.missing(req).length) w.remove();
  }

  function render() {
    const p = pages[state.i];
    if (!state.seen.includes(state.i)) state.seen.push(state.i);
    const st = $("#stage");
    if (p.kind === "slide") {
      const s = p.slide;
      const transcript = (s.notes || []).join(" ");
      st.innerHTML = `<h2>${esc(p.title)}</h2>${(s.prompts || []).length ? journalCounter(s.prompts) + `<div class="journal-inline">${textWithPrompts(s)}</div>` : renderText(s.text)}
        ${(s.images || []).length && !p.q ? `<div class="imgs">${s.images.map(im => `<img src="${esc(base + im.src)}" ${im.srcset ? `srcset="${esc(im.srcset.split(", ").map(x => base + x).join(", "))}"` : ""} ${im.width ? `width="${Number(im.width) | 0}" height="${Number(im.height) | 0}"` : ""} sizes="(max-width: 820px) 100vw, 440px" alt="${esc(im.alt || "")}" loading="lazy" decoding="async">`).join("")}</div>` : ""}
        ${(s.video || []).map((m, k) => mediaBlock(m, "video", k)).join("")}
        ${(s.audio || []).map((m, k) => mediaBlock(m, "audio", k, transcript)).join("")}
        ${!(s.audio || []).length && transcript ? `<details class="transcript"><summary>Read the narration script</summary><p>${esc(transcript)}</p></details>` : ""}
        ${p.q ? questionHtml(p.q, "kc") + '<button type="button" class="btn primary" id="checkBtn">Check my answer</button>' : ""}
`;
      EDNJournal.wire(st);
      if (p.q) $("#checkBtn").onclick = () => {
        const ids = chosen("kc"); state.ans[p.q.id] = ids;
        const ok = isRight(p.q, ids), fb = $("#fb-kc");
        fb.className = "fb " + (ok ? "ok" : "no");
        fb.textContent = ids.length ? (ok ? (p.q.feedback.correct || "That is correct.") : (p.q.feedback.incorrect || "Not quite. Try again.")) : "Choose an answer first.";
        save();
      };
    } else if (p.kind === "plan") {
      st.innerHTML = `<h2>My classroom plan</h2><p>Turn what you learned into a plan for your children. Your answers save as you type and go into your journal.</p>
        ${journalCounter(course.journal.closing)}<section class="journal-inline" aria-label="Your classroom plan">${course.journal.closing.map(pr => EDNJournal.fieldHtml(pr, "My classroom plan")).join("")}</section>`;
      EDNJournal.wire(st);
    } else if (p.kind === "journal") {
      st.innerHTML = `<h2>My journal</h2><p>Here is everything you wrote in this course. Download it as a PDF for your records or a coaching conversation.</p>
        <p><button type="button" class="btn primary" id="jdl">Download my journal (PDF)</button></p>
        ${EDNJournal.reviewHtml(journalOrder())}`;
      $("#jdl").onclick = () => EDNJournal.download();
    } else if (p.kind === "final") {
      st.innerHTML = `<h2>Final quiz</h2><p>Answer ${p.qs.length} questions. You need ${passPct()} percent to pass. You can retake the quiz.</p>
        ${p.qs.map((q, k) => questionHtml(q, "f" + k)).join("")}
        <button type="button" class="btn primary" id="submitQuiz">Submit quiz</button><div id="quizResult" role="status"></div>`;
      $("#submitQuiz").onclick = () => grade(p);
    } else {
      const complete = status();
      st.innerHTML = `<div class="result"><h2>${complete === "passed" || complete === "completed" ? "You finished the course" : "Almost there"}</h2>
        ${state.best ? `<div class="score">${state.best}%</div><p>Best final quiz score</p>` : ""}
        <p>${complete === "passed" || complete === "completed" ? "Your certificate is ready on your Certificates page." : "Visit every lesson and pass the final quiz to finish."}</p>
        ${journalOrder().length ? `<p>You wrote ${EDNJournal.count()} journal ${EDNJournal.count() === 1 ? "entry" : "entries"}.</p><button type="button" class="btn" id="jdl2">Download my journal (PDF)</button>` : ""}</div>`;
      if ($("#jdl2")) $("#jdl2").onclick = () => EDNJournal.download();
    }
    $("#outlineList").querySelectorAll("button").forEach((b, k) => {
      b.setAttribute("aria-current", k === state.i ? "step" : "false"); b.classList.toggle("done", state.seen.includes(k));
    });
    $("#prev").disabled = state.i === 0; $("#next").disabled = state.i === pages.length - 1;
    $("#pos").textContent = `Page ${state.i + 1} of ${pages.length}`;
    const pct = Math.round(state.seen.length / pages.length * 100);
    $("#meterFill").style.width = pct + "%"; $("#meter").setAttribute("aria-valuenow", pct);
    wireMedia(); st.focus({ preventScroll: true }); window.scrollTo(0, 0);
    save();
  }

  function passPct() { return Math.min(100, Math.max(0, Number(course.passPercent) || 80)); }

  function grade(p) {
    let right = 0;
    p.qs.forEach((q, k) => {
      const ids = chosen("f" + k), ok = isRight(q, ids); state.ans[q.id] = ids; if (ok) right++;
      const fb = $("#fb-f" + k); fb.className = "fb " + (ok ? "ok" : "no"); fb.textContent = ok ? "Correct." : "Not correct.";
      const n = k;
      SCORM.set(`cmi.interactions.${n}.id`, q.id); SCORM.set(`cmi.interactions.${n}.type`, "choice");
      SCORM.set(`cmi.interactions.${n}.student_response`, ids.join(",")); SCORM.set(`cmi.interactions.${n}.result`, ok ? "correct" : "wrong");
      SCORM.set(`cmi.interactions.${n}.correct_responses.0.pattern`, q.choices.filter(c => c.correct).map(c => c.id).join(","));
    });
    const score = Math.round(right / p.qs.length * 100);
    state.best = Math.max(state.best, score);
    SCORM.set("cmi.core.score.min", 0); SCORM.set("cmi.core.score.max", 100); SCORM.set("cmi.core.score.raw", state.best);
    const pass = score >= passPct();
    $("#quizResult").innerHTML = `<p class="fb ${pass ? "ok" : "no"}">You scored ${score} percent. ${pass ? "You passed." : "Review the lessons and try again."}</p>
      ${pass ? "" : '<button type="button" class="btn" id="retake">Retake with new questions</button>'}`;
    if (!pass) $("#retake").onclick = () => { state.draw = null; pages = []; build(); outline(); state.i = pages.findIndex(x => x.kind === "final"); render(); };
    save();
  }

  function status() {
    const contentPages = pages.map((p, k) => [p, k]).filter(([p]) => p.kind === "slide").map(([, k]) => k);
    const allSeen = contentPages.every(k => state.seen.includes(k));
    const hasFinal = pages.some(p => p.kind === "final");
    if (!allSeen) return "incomplete";
    if (!hasFinal) return "completed";
    if (state.best >= passPct()) return "passed";
    return state.best ? "failed" : "incomplete";
  }

  function save() {
    const compact = { i: state.i, s: state.seen, a: state.ans, d: state.draw, b: state.best };
    let data = JSON.stringify(compact);
    if (data.length > 4000) { compact.a = {}; data = JSON.stringify(compact); }
    SCORM.set("cmi.suspend_data", data);
    SCORM.set("cmi.core.lesson_location", state.i);
    SCORM.set("cmi.core.lesson_status", status());
    SCORM.commit();
    try { if (window.parent !== window) window.parent.postMessage({ edn: "progress", code: course.code, pct: Math.round(state.seen.length / pages.length * 100), status: status(), score: state.best }, location.origin); } catch (e) { /* ignore */ }
  }

  function sessionTime() {
    const s = Math.floor((Date.now() - started) / 1000);
    const pad = n => String(n).padStart(2, "0");
    return `${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`;
  }

  function outline() {
    $("#outlineList").innerHTML = pages.map((p, k) => `<li><button type="button" data-k="${k}">${esc(p.title)}</button></li>`).join("");
    $("#outlineList").querySelectorAll("button").forEach(b => b.onclick = () => { state.i = +b.dataset.k; render(); });
  }

  function start(json) {
    course = json;
    const title = qs.get("title") || course.title;
    document.title = title + " | Early Discovery Network";
    $("#courseTitle").textContent = title;
    document.documentElement.style.setProperty("--brand", course.discipline === "math" ? "#a64200" : "#2a7230");
    if (course.notice) { const n = document.createElement("p"); n.className = "fb no"; n.style.margin = "10px 16px"; n.textContent = course.notice; document.querySelector(".layout").before(n); }
    $("#copy").textContent = `${course.brand}. Copyright ${course.copyrightYear} the authors. All rights reserved.`;
    SCORM.init();
    try {
      const sd = SCORM.get("cmi.suspend_data");
      if (sd) { const o = JSON.parse(sd); state = { i: Number(o.i) | 0, seen: Array.isArray(o.s) ? o.s.map(Number) : [], ans: o.a && typeof o.a === "object" ? o.a : {},
          draw: Array.isArray(o.d) ? o.d.map(String) : null, best: Math.min(100, Math.max(0, Number(o.b) || 0)) }; }
    } catch (e) { /* fresh start */ }
    build(); outline();
    EDNJournal.init(course.code, title).then(() => { EDNJournal.sync(); if (["slide", "plan", "journal"].includes(pages[state.i].kind)) render(); });
    if (state.i >= pages.length) state.i = 0;
    render();
  }

  $("#prev").onclick = () => { if (state.i > 0) { state.i--; render(); } };
  $("#stage").addEventListener("journalchange", refreshCounter);
  $("#next").onclick = () => {
    if (state.i >= pages.length - 1) return;
    const need = course.journal && course.journal.requireAnswers === false ? [] : EDNJournal.missing(pagePrompts(pages[state.i]));
    if (need.length) {
      let w = document.getElementById("jwarn");
      if (!w) { w = document.createElement("div"); w.id = "jwarn"; w.className = "fb no"; w.setAttribute("role", "alert"); $("#stage").prepend(w); }
      w.textContent = `Please answer ${need.length === 1 ? "the journal box" : "all " + need.length + " journal boxes"} before you move on. Next empty box: ${need[0].label}`;
      const box = document.querySelector(`.journal-box[data-prompt="${CSS.escape(need[0].id)}"] textarea`);
      if (box) { box.focus(); box.scrollIntoView({ block: "center" }); }
      return;
    }
    state.i++; render();
  };
  document.addEventListener("keydown", e => {
    if (/INPUT|SELECT|TEXTAREA|AUDIO|VIDEO/.test(e.target.tagName)) return;
    if (e.altKey && e.key === "ArrowRight") $("#next").click();
    if (e.altKey && e.key === "ArrowLeft") $("#prev").click();
  });
  $("#toggleOutline").onclick = e => { const o = $("#outline").classList.toggle("open"); e.currentTarget.setAttribute("aria-expanded", o); };
  $("#rate").value = String(prefs.rate);
  $("#rate").onchange = e => { prefs.rate = +e.target.value; savePrefs(); document.querySelectorAll("audio,video").forEach(m => m.playbackRate = prefs.rate); };
  const ccLabel = () => { $("#ccBtn").textContent = prefs.cc ? "Captions on" : "Captions off"; $("#ccBtn").setAttribute("aria-pressed", prefs.cc); };
  ccLabel();
  $("#ccBtn").onclick = () => { prefs.cc = !prefs.cc; savePrefs(); ccLabel(); document.querySelectorAll(".cc").forEach(c => c.hidden = !prefs.cc); };
  const hc = () => { document.body.classList.toggle("hc", prefs.hc); $("#hcBtn").setAttribute("aria-pressed", prefs.hc); };
  hc(); $("#hcBtn").onclick = () => { prefs.hc = !prefs.hc; savePrefs(); hc(); };
  window.addEventListener("pagehide", () => { SCORM.set("cmi.core.session_time", sessionTime()); save(); SCORM.finish(); });

  fetch(base + "course.json").then(r => r.json()).then(start).catch(() => {
    $("#stage").innerHTML = "<h2>This course could not load</h2><p>Check your connection and reload the page.</p>";
  });
})();
