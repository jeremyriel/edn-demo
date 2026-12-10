/* EDN course review tool. One course per page. State lives in localStorage until exported.
   Export format "edn-review" v1 is read by tools/enrich/read_review.py and re-imported here. */
(function () {
  "use strict";
  const D = JSON.parse(document.getElementById("data").textContent);
  const CODE = D.code, KEY = "edn.review." + CODE + ".v1";
  const LABELS = {why_it_matters: "Why it matters", everyday_example: "Everyday example", try_it_tomorrow: "Try it tomorrow",
    key_term: "Key term", why_this_answer: "Why this answer"};
  const LIMIT = {content: 140, quiz: 40};
  let S = load();
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]));
  const words = s => String(s || "").trim().split(/\s+/).filter(Boolean).length;
  const byId = Object.fromEntries(D.pages.map(p => [p.id, p]));

  function load() {
    try { return JSON.parse(localStorage.getItem(KEY)) || fresh(); } catch (e) { return fresh(); }
  }
  function fresh() { return {pages: {}, meta: {reviewer: "", dirty: 0, lastExport: null, seenHelp: false}}; }
  function save() { localStorage.setItem(KEY, JSON.stringify(S)); }
  function ps(id) { return S.pages[id] || (S.pages[id] = {status: "todo", comment: "", edits: {}, decisions: {}, flags: {}, inter: {chosen: [], none: false, other: false, notes: ""}}); }
  function touch() { S.meta.dirty = (S.meta.dirty || 0) + 1; save(); topState(); }

  /* ---------- page model helpers ---------- */
  function fields(p) {  // every editable text field: [fid, kind, original, label]
    const f = [];
    p.text.forEach((t, i) => f.push(["x" + i, "existing_text", t, "On-screen text"]));
    p.layers.forEach((L, j) => L.text.forEach((t, i) => f.push([`l${j}-${i}`, "existing_text", t, "Layer: " + L.title])));
    p.images.forEach((im, i) => im.alt !== undefined && f.push(["a" + i, "alt", im.alt, "Image alt text"]));
    p.narration.forEach(n => f.push(["t-" + n.stem, "transcript", n.text, "Narration transcript"]));
    (p.newText || []).forEach(b => f.push([b.id, "new_text", b.text, LABELS[b.type] + (b.term ? ": " + b.term : "")]));
    return f;
  }
  function val(p, fid, orig) { const e = ps(p.id).edits[fid]; return e === undefined ? orig : e; }
  function openFlags(p) { return (p.flags || []).filter((_, i) => !(ps(p.id).flags[i] || {}).resolved).length; }
  function pending(p) { return (p.newText || []).filter(b => !ps(p.id).decisions[b.id]).length; }
  function needsAttention(p) { return openFlags(p) > 0 || pending(p) > 0 || (p.interactive && p.interactive !== "pending" && !ps(p.id).inter.none && !ps(p.id).inter.other && !ps(p.id).inter.chosen.length); }

  /* ---------- shell ---------- */
  const app = document.getElementById("app");
  app.innerHTML = `
  <header class="top">
    <h1>${esc(CODE)} review</h1>
    <select id="crs" aria-label="Switch course">${(D.courses || []).map(c => `<option value="${c.code}" ${c.code === CODE ? "selected" : ""}>${c.ready ? "✅" : "❌"} ${c.code} ${esc(c.title)}</option>`).join("")}</select>
    <button class="export" id="exp" type="button">Export review file</button>
    <label class="btn">Import<input id="imp" type="file" accept=".json,.md" hidden></label>
    <button id="help" type="button">Instructions</button>
    <a href="index.html" style="color:#fff;font-size:14px">All courses</a>
    <a href="../prototype/" style="color:#fbe3a1;font-size:14px;font-weight:700" title="https://jeremyriel.github.io/edn-demo/prototype/">Demo site</a>
    <select id="flt" aria-label="Show pages">
      <option value="all">All pages</option><option value="attn">Needs my attention</option>
      <option value="flags">Claude flags open</option><option value="todo">Not reviewed yet</option>
      <option value="content">Content pages</option><option value="quiz">Quiz pages</option></select>
    <button id="prev" type="button">Prev page</button><button id="next" type="button">Next page</button>
    <span id="dirty"></span><span class="prog" id="prog"></span>
  </header>
  <main class="wrap">
    <section class="howto" id="howto" ${S.meta.seenHelp ? "hidden" : ""}>${helpHtml()}</section>
    <div id="list"></div>
  </main>`;
  const $ = id => document.getElementById(id);

  function helpHtml() {
    return `<h2>How to review ${esc(CODE)}: ${esc(D.title)}</h2>
    <p class="warn">This test site does not save your work. Your edits live only in this browser, on this computer, until you export them.
    Private windows, clearing browser data or switching computers will lose them. Click <b>Export review file</b> at least every 30 minutes and before you close this page.</p>
    <p class="legend"><span class="k-black">Black text</span> is the existing course text. <span class="k-red">Dark red text</span> is new text Claude wrote.
    <span class="k-flag">Orange boxes</span> are Claude's notes asking you to check something.</p>
    <ol>
      <li>Open a page by clicking its title. Use <b>Next page</b> and <b>Prev page</b>, or the n and p keys, to move through the course in order.</li>
      <li>Read the orange <b>Claude flagged this</b> box first. Fix the problem in the text, add a reply, then tick <b>Resolved</b>.</li>
      <li>Edit any black text, image description or transcript right in its box. Changed boxes turn green. <b>Revert</b> puts back the original.</li>
      <li>For each dark red block, click <b>Accept</b> or <b>Reject</b>. Editing a red block counts as accepting your edited version. Keep new text under the word limit shown.</li>
      <li>Dashed gray boxes show where a new video or interactive object will go. You do not need to do anything with them.</li>
      <li>On content pages, tick <b>Have Claude build this</b> for any interactive idea you want. Use the notes box to ask for changes to it. Tick <b>None of these, but something different</b> and describe your own idea in the notes box. Tick <b>No object necessary</b> if the page does not need one.</li>
      <li>Write any other comments in <b>Page comment</b>, then click <b>Reviewed</b> or <b>Needs more work</b>.</li>
      <li>Click <b>Export review file</b>. Save the file somewhere safe and send it to the developer.</li>
    </ol>
    <h3>Continue later</h3>
    <p>Open this same course page and click <b>Import</b>. Choose your most recent exported file. Your edits, decisions and comments come back. Importing replaces what is in this browser for this course.</p>
    <h3>Tips</h3>
    <ul><li>Use <b>Needs my attention</b> in the menu to see pages with open flags, undecided red text or undecided interactive ideas.</li>
    <li>The header shows how many changes are not exported yet.</li>
    <li>One course is about one sitting. Each course has its own page and its own file. Use the course menu at the top to switch. ✅ means ready for review. ❌ means Claude is still preparing it.</li></ul>
    <p><button type="button" class="mini" id="hideHelp">Hide instructions</button></p>`;
  }

  /* ---------- list ---------- */
  let view = [], cur = -1;
  function filtered() {
    const f = $("flt").value;
    return D.pages.filter(p => f === "all" || (f === "attn" && needsAttention(p)) || (f === "flags" && openFlags(p) > 0) ||
      (f === "todo" && ps(p.id).status === "todo") || (f === "content" && p.kind === "content") || (f === "quiz" && p.kind === "quiz"));
  }
  function chips(p) {
    const st = ps(p.id).status, c = [];
    if (p.kind !== "content") c.push(`<span class="chip">${esc(p.kind)}</span>`);
    if (p.interactive && p.interactive !== "pending") c.push(`<span class="chip ${p.interactive.score >= 60 ? "score-high" : p.interactive.score >= 35 ? "score-mid" : ""}" title="Interactive priority">${p.interactive.score}</span>`);
    const of = openFlags(p); if (of) c.push(`<span class="chip flag">${of} Claude flag${of > 1 ? "s" : ""}</span>`);
    c.push(st === "reviewed" ? `<span class="chip done">Reviewed</span>` : st === "work" ? `<span class="chip work">Needs more work</span>` : `<span class="chip">Not reviewed</span>`);
    return c.join(" ");
  }
  function renderList() {
    view = filtered();
    $("list").innerHTML = view.length ? view.map((p, i) => `<details class="page" id="pg${i}" data-i="${i}">
      <summary><span class="pnum">Page ${p.n}</span><span class="ptitle">${esc(p.title)}</span><span id="ch${i}">${chips(p)}</span></summary>
      <div class="pbody"></div></details>`).join("") : `<p class="muted">No pages match this view.</p>`;
    $("list").querySelectorAll("details").forEach(d => d.addEventListener("toggle", () => {
      if (d.open) { cur = +d.dataset.i; const b = d.querySelector(".pbody"); if (!b.dataset.done) { b.innerHTML = body(view[cur]); b.dataset.done = 1; grow(b); } }
    }));
    topState();
  }
  function refresh(i) {
    const d = $("pg" + i); if (!d) return;
    const b = d.querySelector(".pbody"); const y = window.scrollY;
    b.innerHTML = body(view[i]); grow(b); $("ch" + i).innerHTML = chips(view[i]); window.scrollTo(0, y);
  }

  /* ---------- page body ---------- */
  function fieldBox(p, fid, kind, orig, label) {
    const v = val(p, fid, orig), changed = v !== orig, dec = ps(p.id).decisions[fid];
    const cls = kind === "new_text" ? "newtext" : "existing";
    const st = kind === "new_text" ? (dec === "reject" ? "rejected" : "") : "";
    let tools = "";
    if (kind === "new_text") {
      tools = `<button type="button" class="mini ${dec === "accept" ? "on" : ""}" data-dec="accept" data-f="${fid}">Accept</button>
        <button type="button" class="mini ${dec === "reject" ? "on" : ""}" data-dec="reject" data-f="${fid}">Reject</button>
        ${dec === "accept" ? `<span class="badge acc">${changed ? "Accepted with edits" : "Accepted"}</span>` : dec === "reject" ? `<span class="badge rej">Rejected</span>` : `<span class="badge pen">Undecided</span>`}`;
    } else if (changed) tools = `<span class="badge ed">Edited</span>`;
    if (changed) tools += ` <button type="button" class="mini" data-revert="${fid}">Revert</button>`;
    return `<div class="field"><div class="lab">${esc(label)} ${tools}</div>
      <textarea class="${cls} ${changed ? "edited" : ""} ${st}" data-f="${fid}" data-kind="${kind}" rows="2" aria-label="${esc(label)}">${esc(v)}</textarea>
      ${changed ? `<div class="orig">Original: ${esc(orig)}</div>` : ""}</div>`;
  }
  function flagsHtml(p) {
    if (!p.flags || !p.flags.length) return "";
    const st = ps(p.id).flags;
    return `<div class="flags" role="note"><h3>Claude flagged this for human review</h3>${p.flags.map((f, i) => {
      const s = st[i] || {};
      return `<div class="flagitem ${s.resolved ? "resolved" : ""}"><div class="about">About: ${esc(f.about.replace(/_/g, " "))}</div>
        <div>${esc(f.note)}</div>
        <label class="muted">Your reply <textarea data-flagreply="${i}" rows="1">${esc(s.reply || "")}</textarea></label>
        <label><input type="checkbox" data-flagres="${i}" ${s.resolved ? "checked" : ""}> Resolved</label></div>`;
    }).join("")}</div>`;
  }
  function body(p) {
    const st = ps(p.id), out = [flagsHtml(p)];
    const ex = fields(p).filter(f => f[1] === "existing_text");
    out.push(`<div class="sec"><h3>Existing text</h3>${ex.length ? ex.map(f => fieldBox(p, ...f)).join("") : `<p class="muted">No on-screen text.</p>`}</div>`);
    if (p.wantsText) {
      const blocks = p.newText;
      if (!blocks) out.push(`<div class="sec"><h3>New text from Claude</h3><p class="muted">Claude has not written new text for this page yet.</p></div>`);
      else {
        const lim = LIMIT[p.kind === "quiz" ? "quiz" : "content"];
        const total = blocks.filter(b => st.decisions[b.id] !== "reject").reduce((n, b) => n + words(val(p, b.id, b.text)) + words(b.term), 0);
        out.push(`<div class="sec"><h3>New text from Claude</h3><div class="wc ${total > lim ? "over" : ""}">${total} of ${lim} words</div>
          ${blocks.map(b => fieldBox(p, b.id, "new_text", b.text, LABELS[b.type] + (b.term ? ": " + b.term : ""))).join("")}</div>`);
      }
    }
    if (p.quiz) out.push(`<div class="sec"><h3>Quiz question (kept as is)</h3><div class="quiz"><p>${esc(p.quiz.prompt)}</p><ul>${p.quiz.choices.map(c =>
      `<li class="${c.correct ? "ok" : ""}">${esc(c.text)}${c.correct ? " (correct)" : ""}</li>`).join("")}</ul></div></div>`);
    if (p.kind === "content" && p.narration.length) out.push(`<div class="sec"><h3>New media</h3>${p.narration.map(n =>
      `<div class="ph">VIDEO PLACEHOLDER: animated scene voiced by this narration${n.seconds ? ` (${Math.floor(n.seconds / 60)}:${String(Math.round(n.seconds % 60)).padStart(2, "0")})` : ""}. Captions and transcript included.</div>`).join("")}
      ${st.inter.chosen.length ? `<div class="ph">INTERACTIVE PLACEHOLDER: ${st.inter.chosen.map(id => esc((p.interactive.concepts.find(c => c.id === id) || {}).title)).join(", ")}</div>` : ""}</div>`);
    if (p.narration.length) out.push(`<div class="sec"><h3>Narration transcripts</h3>${p.narration.map(n =>
      fieldBox(p, "t-" + n.stem, "transcript", n.text, `Transcript (${n.source})`)).join("")}<p class="muted">Fix any words the transcript got wrong. Captions are made from this text.</p></div>`);
    if (p.images.length) out.push(`<div class="sec"><h3>Images and descriptions</h3>${p.images.map((im, i) =>
      `<div class="imgrow"><img src="${esc(im.src)}" alt="" loading="lazy">${fieldBox(p, "a" + i, "alt", im.alt, "Image description for screen readers (leave empty for decoration)")}</div>`).join("")}</div>`);
    if (p.prompts.length) out.push(`<div class="sec"><h3>Journal prompts (kept as is)</h3><ul class="prompts">${p.prompts.map(pr => `<li>${esc(pr.label)}${pr.starter ? ` <span class="muted">Starter: ${esc(pr.starter)}</span>` : ""}</li>`).join("")}</ul></div>`);
    if (p.interactive === "pending") out.push(`<div class="sec"><h3>Interactive ideas</h3><p class="muted">Claude has not written interactive ideas for this page yet.</p></div>`);
    else if (p.interactive) {
      const I = p.interactive;
      out.push(`<div class="sec"><h3>Interactive ideas</h3><p class="muted"><b>Priority ${I.score}/100.</b> ${esc(I.reason)}
        (${Object.entries(I.rubric).map(([k, v]) => `${k.replace(/_/g, " ")} ${v}/5`).join(", ")})</p>
        <div class="cards">${I.concepts.map(c => `<div class="card ${st.inter.chosen.includes(c.id) ? "sel" : ""}">${c.svg}<h4>${esc(c.title)}</h4>
          <div class="wid">${esc(c.widget)}, effort ${esc(c.build_effort)}</div><p><b>Shows:</b> ${esc(c.concept_shown)}</p>
          <p><b>Everyday link:</b> ${esc(c.everyday_analogy)}</p><ol>${c.how_it_works.map(s => `<li>${esc(s)}</li>`).join("")}</ol>
          <p><b>Takeaway:</b> ${esc(c.learner_takeaway)}</p>
          <label><input type="checkbox" data-pick="${c.id}" ${st.inter.chosen.includes(c.id) ? "checked" : ""}> Have Claude build this</label></div>`).join("")}</div>
        <p><label><input type="checkbox" data-other="1" ${st.inter.other ? "checked" : ""}> None of these, but something different (see notes)</label><br>
        <label><input type="checkbox" data-none="1" ${st.inter.none ? "checked" : ""}> No object necessary for this page</label></p>
        <label class="muted">Give changes you want to your selection for Claude, or suggest a different interactive object here<textarea data-inotes="1" rows="2" ${st.inter.other && !st.inter.notes ? 'style="border:2px solid #b45309"' : ""}>${esc(st.inter.notes)}</textarea></label>
        ${st.inter.other && !st.inter.notes ? `<p class="k-flag">Describe the different object you want in the box above.</p>` : ""}</div>`);
    }
    out.push(`<div class="pagefoot"><label style="flex:1;min-width:260px" class="muted">Page comment<textarea data-comment="1" rows="1">${esc(st.comment)}</textarea></label>
      <button type="button" class="st ${st.status === "reviewed" ? "on" : ""}" data-status="reviewed">Reviewed</button>
      <button type="button" class="st ${st.status === "work" ? "on" : ""}" data-status="work">Needs more work</button></div>
      <div class="navrow"><button type="button" data-go="-1">Prev page</button><button type="button" data-go="1">Next page</button></div>`);
    return out.join("");
  }
  function grow(root) { root.querySelectorAll("textarea").forEach(t => { t.style.height = "auto"; t.style.height = t.scrollHeight + 2 + "px"; }); }

  /* ---------- events ---------- */
  const pageOf = el => { const d = el.closest("details"); return d ? [view[+d.dataset.i], +d.dataset.i] : [null, -1]; };
  $("list").addEventListener("input", e => {
    const t = e.target, [p] = pageOf(t); if (!p) return;
    const st = ps(p.id);
    if (t.dataset.f) {
      const f = fields(p).find(x => x[0] === t.dataset.f);
      if (t.value === f[2]) delete st.edits[f[0]]; else st.edits[f[0]] = t.value;
      if (f[1] === "new_text" && t.value !== f[2] && st.decisions[f[0]] !== "reject") st.decisions[f[0]] = "accept";
      t.classList.toggle("edited", t.value !== f[2]);
    } else if (t.dataset.flagreply !== undefined) (st.flags[t.dataset.flagreply] = st.flags[t.dataset.flagreply] || {}).reply = t.value;
    else if (t.dataset.inotes) st.inter.notes = t.value;
    else if (t.dataset.comment) st.comment = t.value;
    t.style.height = "auto"; t.style.height = t.scrollHeight + 2 + "px";
    touch();
  });
  $("list").addEventListener("change", e => {   // redraw the page after a field is finished, so badges update
    const t = e.target, [p, i] = pageOf(t); if (!p) return;
    const st = ps(p.id);
    if (t.dataset.f) { refresh(i); return; }
    if (t.dataset.flagres !== undefined) (st.flags[t.dataset.flagres] = st.flags[t.dataset.flagres] || {}).resolved = t.checked;
    else if (t.dataset.pick) { st.inter.chosen = t.checked ? [...new Set([...st.inter.chosen, t.dataset.pick])] : st.inter.chosen.filter(x => x !== t.dataset.pick); if (t.checked) { st.inter.none = false; st.inter.other = false; } }
    else if (t.dataset.none) { st.inter.none = t.checked; if (t.checked) { st.inter.chosen = []; st.inter.other = false; } }
    else if (t.dataset.other) { st.inter.other = t.checked; if (t.checked) { st.inter.chosen = []; st.inter.none = false; } }
    else return;
    touch(); refresh(i);
  });
  $("list").addEventListener("click", e => {
    const t = e.target, [p, i] = pageOf(t); if (!p) return;
    const st = ps(p.id);
    if (t.dataset.dec) { st.decisions[t.dataset.f] = st.decisions[t.dataset.f] === t.dataset.dec ? undefined : t.dataset.dec; if (!st.decisions[t.dataset.f]) delete st.decisions[t.dataset.f]; }
    else if (t.dataset.revert) delete st.edits[t.dataset.revert];
    else if (t.dataset.status) st.status = st.status === t.dataset.status ? "todo" : t.dataset.status;
    else if (t.dataset.go) { go(+t.dataset.go); return; }
    else return;
    touch(); refresh(i);
  });
  function go(step) {
    const open = $("list").querySelector("details[open]"); if (open) open.open = false;
    cur = Math.max(0, Math.min(view.length - 1, open ? cur + step : 0));
    const d = $("pg" + cur); if (!d) return;
    d.open = true; d.scrollIntoView({behavior: "smooth", block: "start"}); d.querySelector("summary").focus();
  }
  $("prev").onclick = () => go(-1); $("next").onclick = () => go(1);
  $("flt").onchange = renderList;
  $("crs").onchange = () => {
    if (S.meta.dirty && !confirm("You have changes that are not exported. They stay in this browser, but export first to be safe. Switch course anyway?")) { $("crs").value = CODE; return; }
    location.href = $("crs").value + ".html";
  };
  $("help").onclick = () => { $("howto").hidden = !$("howto").hidden; if (!$("howto").hidden) $("howto").scrollIntoView(); };
  document.addEventListener("click", e => { if (e.target.id === "hideHelp") { $("howto").hidden = true; S.meta.seenHelp = true; save(); } });
  document.addEventListener("keydown", e => {
    if (/TEXTAREA|INPUT|SELECT/.test(document.activeElement.tagName)) return;
    if (e.key === "n") go(1); if (e.key === "p") go(-1);
  });
  window.addEventListener("beforeunload", e => { if (S.meta.dirty) { e.preventDefault(); e.returnValue = ""; } });

  function topState() {
    const reviewed = D.pages.filter(p => ps(p.id).status === "reviewed").length;
    $("prog").textContent = `${reviewed} of ${D.pages.length} pages reviewed`;
    $("dirty").innerHTML = S.meta.dirty ? `<span class="dirty">${S.meta.dirty} change${S.meta.dirty > 1 ? "s" : ""} not exported</span>`
      : `<span class="clean">${S.meta.lastExport ? "Exported " + new Date(S.meta.lastExport).toLocaleString() : "Nothing to export yet"}</span>`;
  }

  /* ---------- export ---------- */
  function exportObj() {
    const now = new Date().toISOString();
    const pages = D.pages.map(p => {
      const st = ps(p.id), fl = fields(p);
      const edits = fl.filter(f => f[1] !== "new_text" && st.edits[f[0]] !== undefined)
        .map(f => ({field: f[0], kind: f[1], label: f[3], original: f[2], edited: st.edits[f[0]]}));
      const newText = (p.newText || []).map(b => {
        const d = st.decisions[b.id] || "pending", ed = st.edits[b.id];
        return {id: b.id, type: b.type, term: b.term, decision: d === "accept" && ed !== undefined ? "edit" : d, original: b.text,
          final: d === "reject" ? null : (ed !== undefined ? ed : b.text)};
      });
      const flags = (p.flags || []).map((f, i) => ({about: f.about, note: f.note, resolved: !!(st.flags[i] || {}).resolved, reply: (st.flags[i] || {}).reply || ""}));
      const out = {key: p.key, n: p.n, title: p.title, kind: p.kind, status: st.status, comment: st.comment, edits, new_text: newText, flags};
      if (p.interactive && p.interactive !== "pending") out.interactive = {chosen: st.inter.chosen, none: st.inter.none, something_different: !!st.inter.other, notes: st.inter.notes,
        chosen_titles: st.inter.chosen.map(id => (p.interactive.concepts.find(c => c.id === id) || {}).title)};
      return out;
    });
    const sum = {pages: pages.length, reviewed: pages.filter(p => p.status === "reviewed").length, needs_work: pages.filter(p => p.status === "work").length,
      edits_to_existing: pages.reduce((n, p) => n + p.edits.length, 0),
      new_text_accepted: pages.reduce((n, p) => n + p.new_text.filter(b => b.decision === "accept").length, 0),
      new_text_edited: pages.reduce((n, p) => n + p.new_text.filter(b => b.decision === "edit").length, 0),
      new_text_rejected: pages.reduce((n, p) => n + p.new_text.filter(b => b.decision === "reject").length, 0),
      new_text_pending: pages.reduce((n, p) => n + p.new_text.filter(b => b.decision === "pending").length, 0),
      flags_open: pages.reduce((n, p) => n + p.flags.filter(f => !f.resolved).length, 0),
      interactives_chosen: pages.reduce((n, p) => n + ((p.interactive || {}).chosen || []).length, 0),
      interactives_something_different: pages.filter(p => (p.interactive || {}).something_different).length};
    return {format: "edn-review", version: 1, course: CODE, title: D.title, exported: now, reviewer: S.meta.reviewer || "",
      for_claude: "Apply this review with: python3 tools/enrich/read_review.py <this file>. Pages are in course order. " +
        "edits change existing source text, alt text or transcripts (original vs edited). new_text decisions are accept, edit (use final), reject or pending. " +
        "flags are Claude's earlier notes with the reviewer's reply and resolved state. interactive.chosen lists concept ids to build. interactive.something_different means design a new object from the reviewer notes.",
      for_people: `Import this file in review/${CODE}.html to continue reviewing.`,
      summary: sum, pages, state: S.pages};
  }
  $("exp").onclick = () => {
    if (!S.meta.reviewer) { const r = prompt("Your name, so the developer knows who reviewed this (optional):", ""); if (r !== null) S.meta.reviewer = r.trim(); }
    const obj = exportObj(), stamp = obj.exported.slice(0, 16).replace(/[:T]/g, "-");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(obj, null, 1)], {type: "application/json"}));
    a.download = `EDN-${CODE}-review-${stamp}.json`; document.body.appendChild(a); a.click(); a.remove();
    S.meta.dirty = 0; S.meta.lastExport = obj.exported; save(); topState();
  };

  /* ---------- import ---------- */
  $("imp").onchange = async () => {
    const f = $("imp").files[0]; if (!f) return;
    const txt = await f.text(); let obj;
    try { const m = txt.match(/```json\s*([\s\S]*?)```/); obj = JSON.parse(m ? m[1] : txt); }
    catch (e) { alert("This file could not be read. Choose a review file exported from this page."); return; }
    if (obj.format === "edn-review") {
      if (obj.course !== CODE) { alert(`This file is for course ${obj.course}. Open review/${obj.course}.html to import it.`); return; }
      if (!confirm(`Replace the review in this browser with the file from ${new Date(obj.exported).toLocaleString()}?`)) return;
      S.pages = obj.state || {}; S.meta.reviewer = obj.reviewer || S.meta.reviewer; S.meta.dirty = 0; S.meta.lastExport = obj.exported;
    } else if (obj.selections) {   // selections exported from the earlier selector page
      let n = 0;
      for (const s of obj.selections) { const [c, id] = s.key.split("/"); if (c === CODE && byId[id]) { Object.assign(ps(id).inter, {chosen: s.chosen || [], none: !!s.none, notes: s.notes || ""}); n++; } }
      alert(`Imported interactive choices for ${n} pages.`); S.meta.dirty++;
    } else { alert("This is not an EDN review file."); return; }
    save(); renderList(); $("imp").value = "";
  };

  renderList();
})();
