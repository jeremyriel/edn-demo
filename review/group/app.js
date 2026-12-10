/* EDN group course review. Shared saving through the page's database (db + user capabilities).
   Collections, all filtered by course:
     fields  one doc per edited text box: current shared value (Google Docs style, last edit wins)
     revs    one doc per saved revision of a text box, with author and time (never deleted)
     decs    decision on each new-text block (accept/reject), with author
     flags   resolved state of each Claude flag, with author
     notes   comment threads (page, flag:i, inter), with author
     picks   each reviewer's interactive picks for a page (one doc per person per page)
     status  page status (todo/reviewed/work), with author
   Claude reads these with db_query. */
{
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
  const words = s => String(s || "").trim().split(/\s+/).filter(Boolean).length;
  const safe = s => String(s).replace(/[^A-Za-z0-9_-]/g, "-");
  const LABELS = {why_it_matters: "Why it matters", everyday_example: "Everyday example", try_it_tomorrow: "Try it tomorrow", key_term: "Key term", why_this_answer: "Why this answer"};
  const LIMIT = {content: 140, quiz: 40};
  const COLLS = ["fields", "revs", "decs", "flags", "notes", "picks", "status"];
  let IDX = null, D = null, CODE = null, db = null, user = null, me = null, names = {}, unsub = [], allStatus = {};
  let S = fresh(), view = [], cur = -1, pendingRefresh = false, timers = {}, queues = {};

  function fresh() { return {fields: {}, revs: [], decs: {}, flags: {}, notes: [], picks: {}, status: {}}; }
  const who = id => id === me ? "you" : (names[id] || ((window.EDN_GROUP || {}).endpoint ? id : "") || "Someone");
  const when = t => t ? new Date(t).toLocaleString([], {month: "short", day: "numeric", hour: "numeric", minute: "2-digit"}) : "";

  /* ---------- connect ---------- */
  /* Google Sheet store (github.io, no sign-in). Same calls as the claude.ai db: collection().where().onSnapshot, doc().set. */
  function sheetDb(url, key) {
    const cache = {}, subs = []; let since = 0, polling = false;
    const rowsFor = s => Object.entries(cache).filter(([p]) => p.startsWith(s.coll + "/")).map(([, d]) => d).filter(d => !s.where || d[s.where[0]] === s.where[1]);
    const emit = () => subs.forEach(s => s.cb({docs: rowsFor(s).map(d => ({data: () => d})), metadata: {fromCache: false}}));
    async function poll() {
      if (polling) return; polling = true;
      try {
        const r = await (await fetch(`${url}?key=${encodeURIComponent(key)}&since=${since}`)).json();
        if (r.error) throw new Error(r.error);
        r.rows.forEach(x => { cache[x.path] = x.data; });
        since = Math.max(0, r.now - 3000);
        if (r.rows.length) emit();
        $("banner") && $("banner").classList.contains("bad") && $("banner").textContent.startsWith("Lost") && banner("ok", "Connected again. Changes save for the whole team.");
      } catch (e) { subs.forEach(s => s.err && s.err(e)); banner("bad", "Lost the connection to the shared sheet. Keep this page open. It retries every few seconds."); }
      polling = false;
    }
    setInterval(poll, 4000); poll();
    const sub = (coll, where) => ({onSnapshot: (cb, err) => { const s = {coll, where, cb, err}; subs.push(s); setTimeout(() => cb({docs: rowsFor(s).map(d => ({data: () => d}))}), 0); return () => subs.splice(subs.indexOf(s), 1); }});
    return {
      collection: coll => Object.assign(sub(coll, null), {where: (f, op, v) => sub(coll, [f, v])}),
      doc: path => ({set: async data => {
        cache[path] = data; emit();
        const r = await (await fetch(url, {method: "POST", body: JSON.stringify({key, path, data})})).json();
        if (r.error) throw new Error(r.error);
        setTimeout(poll, 300);
      }})
    };
  }
  function pickName(G) {
    return new Promise(res => {
      let n = null; try { n = localStorage.getItem("edn.group.me"); } catch (e) { /* no storage */ }
      if (n && G.reviewers.includes(n)) return res(n);
      $("app").innerHTML = `<main class="wrap"><section class="howto"><h2>Who is reviewing?</h2><p>Pick your name. Your edits and comments are saved with it.</p>
        <p>${G.reviewers.map(r => `<button type="button" class="st" data-me="${esc(r)}" style="margin:6px">${esc(r)}</button>`).join("")}</p></section></main>`;
      $("app").addEventListener("click", e => { const m = e.target.dataset && e.target.dataset.me; if (!m) return; try { localStorage.setItem("edn.group.me", m); } catch (x) { /* session only */ } res(m); });
    });
  }

  async function connect() {
    const G = window.EDN_GROUP || {};
    if (G.endpoint) {
      db = sheetDb(G.endpoint, G.key); user = null;
      unsub.push(db.collection("status").onSnapshot(snap => {
        allStatus = {}; snap.docs.forEach(d => { const x = d.data(); (allStatus[x.course] = allStatus[x.course] || {})[x.sid] = x; });
        if (!CODE) renderIndex(); else topState();
      }));
      if (CODE) { const c = CODE; CODE = null; openCourse(c); } else renderIndex();
      return;
    }
    try {
      const t = new Promise(r => setTimeout(() => r(null), 20000));
      if (!window.claude) throw new Error("no claude");
      db = await Promise.race([claude.use("db"), t]);
      user = await Promise.race([claude.use("user"), t]);
      if (user) me = await user.id();
    } catch (e) { db = null; }
    if (db) {
      unsub.push(db.collection("status").onSnapshot(snap => {
        allStatus = {}; snap.docs.forEach(d => { const x = d.data(); (allStatus[x.course] = allStatus[x.course] || {})[x.sid] = x; });
        if (!CODE) renderIndex(); else topState();
      }, () => {}));
    }
    await resolveNames([me]);
    if (CODE) { const c = CODE; CODE = null; openCourse(c); } else renderIndex();
  }
  async function resolveNames(ids) {
    if (!user) return;
    const want = [...new Set(ids.filter(Boolean))].filter(i => !(i in names));
    if (!want.length) return;
    try { const ps = await user.profiles(want); for (const i of want) names[i] = (ps[i] && ps[i].name) || ""; } catch (e) { /* names stay "Someone" */ }
  }
  function subscribe(code) {
    unsub.slice(1).forEach(u => { try { u(); } catch (e) { /* already closed */ } });
    unsub = unsub.slice(0, 1); S = fresh();
    if (!db) return;
    for (const c of COLLS) {
      unsub.push(db.collection(c).where("course", "==", code).onSnapshot(snap => {
        const rows = snap.docs.map(d => d.data());
        if (c === "revs") S.revs = rows.sort((a, b) => b.at - a.at);
        else if (c === "notes") S.notes = rows.sort((a, b) => a.at - b.at);
        else if (c === "fields") { S.fields = {}; rows.forEach(r => S.fields[r.sid + "|" + r.fid] = r); }
        else if (c === "decs") { S.decs = {}; rows.forEach(r => S.decs[r.sid + "|" + r.bid] = r); }
        else if (c === "flags") { S.flags = {}; rows.forEach(r => S.flags[r.sid + "|" + r.i] = r); }
        else if (c === "picks") { S.picks = {}; rows.forEach(r => (S.picks[r.sid] = S.picks[r.sid] || {})[r.by] = r); }
        else if (c === "status") { S.status = {}; rows.forEach(r => S.status[r.sid] = r); }
        resolveNames(rows.map(r => r.by)).then(liveUpdate);
      }, () => banner("bad", "The shared review could not load. Reload the page to try again.")));
    }
  }

  /* ---------- writes (one at a time per doc) ---------- */
  function put(path, data) {
    if (!db) return Promise.resolve();
    const run = () => db.doc(path).set(data).catch(() => banner("bad", "A change could not be saved. You may not have edit access to this page. Ask the owner to share it with you as an editor."));
    queues[path] = (queues[path] || Promise.resolve()).then(run);
    return queues[path];
  }
  const base = sid => ({course: CODE, sid, by: me, at: Date.now()});
  function saveField(p, fid, value) { return put(`fields/${safe(CODE + "--" + p.id + "--" + fid)}`, {...base(p.id), fid, value}); }
  function saveRev(p, fid, value) {
    const last = S.revs.find(r => r.sid === p.id && r.fid === fid);
    if (last && last.value === value) return;
    return put(`revs/${safe(CODE + "--" + p.id + "--" + fid + "--" + Date.now())}`, {...base(p.id), fid, value});
  }

  /* ---------- page model ---------- */
  function fields(p) {
    const f = [];
    p.text.forEach((t, i) => f.push(["x" + i, "existing_text", t, "On-screen text"]));
    p.layers.forEach((L, j) => L.text.forEach((t, i) => f.push([`l${j}-${i}`, "existing_text", t, "Layer: " + L.title])));
    p.images.forEach((im, i) => f.push(["a" + i, "alt", im.alt, "Image description for screen readers (leave empty for decoration)"]));
    p.narration.forEach(n => f.push(["t-" + n.stem, "transcript", n.text, `Transcript (${n.source})`]));
    (p.newText || []).forEach(b => f.push([b.id, "new_text", b.text, LABELS[b.type] + (b.term ? ": " + b.term : "")]));
    return f;
  }
  const fieldRec = (p, fid) => S.fields[p.id + "|" + fid];
  const val = (p, fid, orig) => { const r = fieldRec(p, fid); return r ? r.value : orig; };
  const dec = (p, bid) => (S.decs[p.id + "|" + bid] || {}).decision;
  const flagRec = (p, i) => S.flags[p.id + "|" + i] || {};
  const status = p => (S.status[p.id] || {}).status || "todo";
  const myPick = p => ((S.picks[p.id] || {})[me]) || {chosen: [], none: false, other: false, notes: ""};
  const openFlags = p => (p.flags || []).filter((_, i) => !flagRec(p, i).resolved).length;
  const pending = p => (p.newText || []).filter(b => !dec(p, b.id)).length;
  const anyPick = p => Object.values(S.picks[p.id] || {}).some(x => x.chosen.length || x.none || x.other);
  const needsAttention = p => openFlags(p) > 0 || pending(p) > 0 || (p.interactive && p.interactive !== "pending" && !anyPick(p));

  /* ---------- shell ---------- */
  function banner(kind, msg) { const b = $("banner"); if (b) { b.className = "banner " + kind; b.textContent = msg; b.hidden = false; } }
  function shell(inner) {
    $("app").innerHTML = `<header class="top"><h1>EDN group review</h1>
      <select id="crs" aria-label="Choose a course"><option value="">All courses</option>${IDX.courses.map(c =>
        `<option value="${esc(c.code)}" ${c.code === CODE ? "selected" : ""}>${c.ready ? "✅" : "❌"} ${esc(c.code)} ${esc(c.title)}</option>`).join("")}</select>
      ${CODE ? `<select id="flt" aria-label="Show pages"><option value="all">All pages</option><option value="attn">Needs attention</option>
        <option value="flags">Claude flags open</option><option value="todo">Not reviewed yet</option><option value="content">Content pages</option><option value="quiz">Quiz pages</option></select>
        <button id="prev" type="button">Prev page</button><button id="next" type="button">Next page</button>` : ""}
      <button id="help" type="button">Instructions</button><button id="copy" type="button">Copy backup</button>
      <a href="https://jeremyriel.github.io/edn-demo/prototype/" style="color:#fbe3a1;font-weight:700;font-size:14px">Demo site: jeremyriel.github.io/edn-demo/prototype/</a>
      <span class="me">${me ? "Reviewing as " + esc(names[me] || "you") : "Not signed in"}${(window.EDN_GROUP || {}).endpoint ? ` <button type="button" class="mini" id="switchme">Switch reviewer</button>` : ""}</span><span class="prog" id="prog"></span></header>
      <main class="wrap"><p id="banner" class="banner" hidden></p><section class="howto" id="howto" hidden>${helpHtml()}</section>${inner}</main>`;
    $("crs").onchange = () => { location.hash = $("crs").value; };
    $("help").onclick = () => { $("howto").hidden = !$("howto").hidden; };
    $("copy").onclick = copyBackup;
    if ($("switchme")) $("switchme").onclick = () => { try { localStorage.removeItem("edn.group.me"); } catch (e) { /* none */ } location.reload(); };
    if (!db) banner("bad", (window.EDN_GROUP || {}).endpoint === "" && !window.claude ? "Saving is not set up yet. The shared sheet address is missing from config.js. You can read everything, but edits will not be kept." : "Saving is off. Open this page on claude.ai while signed in to an account it is shared with. You can read everything, but edits will not be kept.");
    else banner("ok", "Changes save for the whole team as you type. Every edit keeps the name and time of the person who made it.");
  }
  function helpHtml() {
    return `<h2>How group review works</h2>
    <p class="legend"><span class="k-black">Black text</span> is the existing course text. <span class="k-red">Dark red text</span> is new text Claude wrote. <span class="k-flag">Orange boxes</span> are Claude's notes asking you to check something.</p>
    <ol><li>Pick a course from the menu. ✅ means ready for review. ❌ means Claude is still preparing it. One course is about one sitting.</li>
    <li>Open a page by clicking its title. Use Next page and Prev page to go through the course in order.</li>
    <li>Read the orange box first. Fix the problem, add a comment in its thread, then tick Resolved.</li>
    <li>Edit any text right in its box. Your edit saves for everyone as you type. Anyone can edit over anyone, like a shared document.</li>
    <li>Under each changed box you see who edited it last. Open History to see every person's version. Restore puts an older version back.</li>
    <li>For each dark red block, choose Accept or Reject. Editing a red block counts as accepting it.</li>
    <li>Tick the interactive ideas you want built. Each reviewer's picks are kept separately, and the card shows who picked it. Use the notes box to ask for changes or to suggest something different.</li>
    <li>Add page comments in the thread, then mark the page Reviewed or Needs more work.</li></ol>
    <p>You do not need to export anything. Copy backup puts the course's review data on your clipboard as an extra safety copy.</p>`;
  }

  /* ---------- index ---------- */
  function renderIndex() {
    CODE = null;
    shell(`<h2>Courses</h2><table class="courses"><thead><tr><th>Ready</th><th>Course</th><th>Title</th><th>Pages</th><th>Reviewed</th></tr></thead><tbody>${
      IDX.courses.map(c => `<tr><td>${c.ready ? "✅" : "❌"}</td><td><a href="#${esc(c.code)}">${esc(c.code)}</a></td><td>${esc(c.title)}</td><td>${c.pages}</td>
        <td>${Object.values(allStatus[c.code] || {}).filter(s => s.status === "reviewed").length}</td></tr>`).join("")}</tbody></table>`);
    $("howto").hidden = false;
  }

  /* ---------- course ---------- */
  async function openCourse(code) {
    $("app").innerHTML = `<p style="padding:24px">Loading ${esc(code)}…</p>`;
    try { D = await (await fetch(`data/${code}.json`)).json(); } catch (e) { $("app").textContent = "This course could not load."; return; }
    CODE = code; subscribe(code);
    shell(`<div id="list"></div>`);
    $("flt").onchange = renderList; $("prev").onclick = () => go(-1); $("next").onclick = () => go(1);
    bindList(); renderList();
  }
  function chips(p) {
    const c = [], st = S.status[p.id];
    if (p.kind !== "content") c.push(`<span class="chip">${esc(p.kind)}</span>`);
    if (p.interactive && p.interactive !== "pending") c.push(`<span class="chip ${p.interactive.score >= 60 ? "score-high" : p.interactive.score >= 35 ? "score-mid" : ""}">${p.interactive.score}</span>`);
    const of = openFlags(p); if (of) c.push(`<span class="chip flag">${of} Claude flag${of > 1 ? "s" : ""}</span>`);
    c.push(!st || st.status === "todo" ? `<span class="chip">Not reviewed</span>` : `<span class="chip ${st.status === "reviewed" ? "done" : "work"}">${st.status === "reviewed" ? "Reviewed" : "Needs more work"} (${esc(who(st.by))})</span>`);
    return c.join(" ");
  }
  function renderList() {
    const f = $("flt").value;
    view = D.pages.filter(p => f === "all" || (f === "attn" && needsAttention(p)) || (f === "flags" && openFlags(p) > 0) ||
      (f === "todo" && status(p) === "todo") || (f === "content" && p.kind === "content") || (f === "quiz" && p.kind === "quiz"));
    $("list").innerHTML = view.length ? view.map((p, i) => `<details class="page" id="pg${i}" data-i="${i}"><summary><span class="pnum">Page ${p.n}</span>
      <span class="ptitle">${esc(p.title)}</span><span id="ch${i}">${chips(p)}</span></summary><div class="pbody"></div></details>`).join("") : `<p class="muted">No pages match this view.</p>`;
    $("list").querySelectorAll("details").forEach(d => d.addEventListener("toggle", () => { if (d.open) { cur = +d.dataset.i; refresh(cur); } }));
    topState();
  }
  function topState() {
    if (!CODE || !$("prog")) return;
    const n = D.pages.filter(p => status(p) === "reviewed").length;
    $("prog").textContent = `${n} of ${D.pages.length} pages reviewed`;
  }
  function refresh(i) {
    const d = $("pg" + i); if (!d || !d.open) return;
    const b = d.querySelector(".pbody"), y = window.scrollY;
    b.innerHTML = body(view[i]); grow(b); $("ch" + i).innerHTML = chips(view[i]); window.scrollTo(0, y);
  }
  function liveUpdate() {   // a snapshot arrived: redraw, keeping whatever the reviewer is typing
    if (!CODE || !$("list")) return;
    view.forEach((p, i) => { const c = $("ch" + i); if (c) c.innerHTML = chips(p); });
    topState();
    const d = $("list").querySelector("details[open]"); if (!d) return;
    const a = document.activeElement;
    if (a && d.contains(a) && /TEXTAREA|INPUT/.test(a.tagName)) {
      pendingRefresh = true;
      const p = view[+d.dataset.i];
      d.querySelectorAll("textarea[data-f]").forEach(t => {
        const f = fields(p).find(x => x[0] === t.dataset.f), r = fieldRec(p, f[0]);
        if (t !== a && r && t.value !== r.value) { t.value = r.value; grow(t.parentElement); }
        if (t === a && r && r.by !== me && r.value !== t.value) {
          const n = t.parentElement.querySelector(".notice") || t.insertAdjacentElement("afterend", Object.assign(document.createElement("div"), {className: "notice"}));
          n.textContent = `${who(r.by)} changed this box while you were typing. Your next keystroke saves your version. Their version stays in History.`;
        }
      });
      return;
    }
    refresh(+d.dataset.i);
  }

  /* ---------- page body ---------- */
  function history(p, fid) {
    const revs = S.revs.filter(r => r.sid === p.id && r.fid === fid);
    if (!revs.length) return "";
    return `<details class="hist"><summary>History (${revs.length})</summary><ol>${revs.map(r =>
      `<li><span class="by">${esc(who(r.by))}, ${esc(when(r.at))}</span><br>${esc(r.value)}<br><button type="button" class="mini" data-restore="${esc(fid)}" data-at="${r.at}">Restore this version</button></li>`).join("")}</ol></details>`;
  }
  function fieldBox(p, fid, kind, orig, label) {
    const v = val(p, fid, orig), r = fieldRec(p, fid), changed = v !== orig, d = kind === "new_text" ? S.decs[p.id + "|" + fid] : null;
    let tools = "";
    if (kind === "new_text") {
      tools = `<button type="button" class="mini ${d && d.decision === "accept" ? "on" : ""}" data-dec="accept" data-f="${esc(fid)}">Accept</button>
        <button type="button" class="mini ${d && d.decision === "reject" ? "on" : ""}" data-dec="reject" data-f="${esc(fid)}">Reject</button>
        ${d && d.decision ? `<span class="badge ${d.decision === "accept" ? "acc" : "rej"}">${d.decision === "accept" ? (changed ? "Accepted with edits" : "Accepted") : "Rejected"} by ${esc(who(d.by))}</span>` : `<span class="badge pen">Undecided</span>`}`;
    } else if (changed) tools = `<span class="badge ed">Edited</span>`;
    if (changed) tools += ` <button type="button" class="mini" data-revert="${esc(fid)}">Back to original</button>`;
    const cls = (kind === "new_text" ? "newtext" : "existing") + (changed ? " edited" : "") + (d && d.decision === "reject" ? " rejected" : "");
    return `<div class="field"><div class="lab">${esc(label)} ${tools}</div>
      <textarea class="${cls}" data-f="${esc(fid)}" rows="2" aria-label="${esc(label)}" ${db ? "" : "readonly"}>${esc(v)}</textarea>
      ${r ? `<div class="who">Last edited by <b>${esc(who(r.by))}</b>, ${esc(when(r.at))}</div>` : ""}
      ${changed ? `<div class="orig">Original: ${esc(orig)}</div>` : ""}${history(p, fid)}</div>`;
  }
  function thread(p, target, placeholder) {
    const ns = S.notes.filter(n => n.sid === p.id && n.target === target);
    return `<div class="thread">${ns.map(n => `<div class="note"><div class="by">${esc(who(n.by))}, ${esc(when(n.at))}</div>${esc(n.text)}</div>`).join("")}
      ${db ? `<div class="compose"><textarea rows="1" data-draft="${esc(target)}" aria-label="${esc(placeholder)}" placeholder="${esc(placeholder)}"></textarea><button type="button" class="mini" data-post="${esc(target)}">Post</button></div>` : ""}</div>`;
  }
  function body(p) {
    const out = [];
    if (p.flags && p.flags.length) out.push(`<div class="flags" role="note"><h3>Claude flagged this for human review</h3>${p.flags.map((f, i) => {
      const r = flagRec(p, i);
      return `<div class="flagitem ${r.resolved ? "resolved" : ""}"><div class="about">About: ${esc(f.about.replace(/_/g, " "))}</div><div>${esc(f.note)}</div>
        <label><input type="checkbox" data-flagres="${i}" ${r.resolved ? "checked" : ""} ${db ? "" : "disabled"}> Resolved</label>
        ${r.by ? `<span class="who"> ${r.resolved ? "Resolved" : "Reopened"} by ${esc(who(r.by))}, ${esc(when(r.at))}</span>` : ""}${thread(p, "flag:" + i, "Reply to this flag")}</div>`;
    }).join("")}</div>`);
    const ex = fields(p).filter(f => f[1] === "existing_text");
    out.push(`<div class="sec"><h3>Existing text</h3>${ex.length ? ex.map(f => fieldBox(p, ...f)).join("") : `<p class="muted">No on-screen text.</p>`}</div>`);
    if (p.wantsText) {
      if (!p.newText) out.push(`<div class="sec"><h3>New text from Claude</h3><p class="muted">Claude has not written new text for this page yet.</p></div>`);
      else {
        const lim = LIMIT[p.kind === "quiz" ? "quiz" : "content"];
        const total = p.newText.filter(b => dec(p, b.id) !== "reject").reduce((n, b) => n + words(val(p, b.id, b.text)) + words(b.term), 0);
        out.push(`<div class="sec"><h3>New text from Claude</h3><div class="wc ${total > lim ? "over" : ""}">${total} of ${lim} words</div>${p.newText.map(b => fieldBox(p, b.id, "new_text", b.text, LABELS[b.type] + (b.term ? ": " + b.term : ""))).join("")}</div>`);
      }
    }
    if (p.quiz) out.push(`<div class="sec"><h3>Quiz question (kept as is)</h3><div class="quiz"><p>${esc(p.quiz.prompt)}</p><ul>${p.quiz.choices.map(c => `<li class="${c.correct ? "ok" : ""}">${esc(c.text)}${c.correct ? " (correct)" : ""}</li>`).join("")}</ul></div></div>`);
    if (p.kind === "content" && p.narration.length) out.push(`<div class="sec"><h3>New media</h3>${p.narration.map(n => `<div class="ph">VIDEO PLACEHOLDER: animated scene voiced by this narration${n.seconds ? ` (${Math.floor(n.seconds / 60)}:${String(Math.round(n.seconds % 60)).padStart(2, "0")})` : ""}. Captions and transcript included.</div>`).join("")}</div>`);
    if (p.narration.length) out.push(`<div class="sec"><h3>Narration transcripts</h3>${p.narration.map(n => fieldBox(p, "t-" + n.stem, "transcript", n.text, `Transcript (${n.source})`)).join("")}<p class="muted">Fix any words the transcript got wrong. Captions are made from this text.</p></div>`);
    if (p.images.length) out.push(`<div class="sec"><h3>Images and descriptions</h3>${p.images.map((im, i) => `<div class="imgrow">${im.src ? `<img src="${esc(im.src)}" alt="">` : "<span></span>"}${fieldBox(p, "a" + i, "alt", im.alt, "Image description for screen readers (leave empty for decoration)")}</div>`).join("")}</div>`);
    if (p.prompts.length) out.push(`<div class="sec"><h3>Journal prompts (kept as is)</h3><ul class="prompts">${p.prompts.map(pr => `<li>${esc(pr.label)}${pr.starter ? ` <span class="muted">Starter: ${esc(pr.starter)}</span>` : ""}</li>`).join("")}</ul></div>`);
    if (p.interactive === "pending") out.push(`<div class="sec"><h3>Interactive ideas</h3><p class="muted">Claude has not written interactive ideas for this page yet.</p></div>`);
    else if (p.interactive) {
      const I = p.interactive, mine = myPick(p), all = S.picks[p.id] || {};
      const pickers = id => Object.values(all).filter(x => x.chosen.includes(id)).map(x => who(x.by));
      const others = Object.values(all).filter(x => x.by !== me && (x.notes || x.other || x.none));
      out.push(`<div class="sec"><h3>Interactive ideas</h3><p class="muted"><b>Priority ${I.score}/100.</b> ${esc(I.reason)}</p>
        <div class="cards">${I.concepts.map(c => { const pk = pickers(c.id); return `<div class="card ${mine.chosen.includes(c.id) ? "sel" : ""}">${c.svg}<h4>${esc(c.title)}</h4>
          <div class="wid">${esc(c.widget)}, effort ${esc(c.build_effort)}</div><p><b>Shows:</b> ${esc(c.concept_shown)}</p><p><b>Everyday link:</b> ${esc(c.everyday_analogy)}</p>
          <ol>${c.how_it_works.map(s => `<li>${esc(s)}</li>`).join("")}</ol><p><b>Takeaway:</b> ${esc(c.learner_takeaway)}</p>
          ${pk.length ? `<div class="pickers">Picked by ${esc(pk.join(", "))}</div>` : ""}
          <label><input type="checkbox" data-pick="${esc(c.id)}" ${mine.chosen.includes(c.id) ? "checked" : ""} ${db ? "" : "disabled"}> Have Claude build this</label></div>`; }).join("")}</div>
        <p><label><input type="checkbox" data-other="1" ${mine.other ? "checked" : ""} ${db ? "" : "disabled"}> None of these, but something different (see notes)</label><br>
        <label><input type="checkbox" data-none="1" ${mine.none ? "checked" : ""} ${db ? "" : "disabled"}> No object necessary for this page</label></p>
        <label class="muted">Give changes you want to your selection for Claude, or suggest a different interactive object here
        <textarea data-inotes="1" rows="2" ${db ? "" : "readonly"}>${esc(mine.notes)}</textarea></label>
        ${others.map(x => `<div class="note"><div class="by">${esc(who(x.by))}${x.other ? " wants something different" : x.none ? " says no object is needed" : ""}</div>${esc(x.notes || "")}</div>`).join("")}</div>`);
    }
    const st = S.status[p.id];
    out.push(`<div class="sec"><h3>Page comments</h3>${thread(p, "page", "Add a comment about this page")}</div>
      <div class="pagefoot"><button type="button" class="st ${st && st.status === "reviewed" ? "on" : ""}" data-status="reviewed" ${db ? "" : "disabled"}>Reviewed</button>
      <button type="button" class="st ${st && st.status === "work" ? "on" : ""}" data-status="work" ${db ? "" : "disabled"}>Needs more work</button>
      ${st && st.status !== "todo" ? `<span class="who">Set by ${esc(who(st.by))}, ${esc(when(st.at))}</span>` : ""}</div>
      <div class="navrow"><button type="button" data-go="-1">Prev page</button><button type="button" data-go="1">Next page</button></div>`);
    return out.join("");
  }
  function grow(root) { root.querySelectorAll("textarea").forEach(t => { t.style.height = "auto"; t.style.height = t.scrollHeight + 2 + "px"; }); }

  /* ---------- events ---------- */
  function bindList() {
    const list = $("list");
    const pageOf = el => { const d = el.closest("details.page"); return d ? [view[+d.dataset.i], +d.dataset.i] : [null, -1]; };
    list.addEventListener("input", e => {
      const t = e.target, [p] = pageOf(t); if (!p || !db) return;
      t.style.height = "auto"; t.style.height = t.scrollHeight + 2 + "px";
      if (t.dataset.f) {
        const fid = t.dataset.f, f = fields(p).find(x => x[0] === fid);
        clearTimeout(timers[fid]);
        timers[fid] = setTimeout(() => {
          saveField(p, fid, t.value);
          if (f[1] === "new_text" && !dec(p, fid)) put(`decs/${safe(CODE + "--" + p.id + "--" + fid)}`, {...base(p.id), bid: fid, decision: "accept"});
        }, 800);
        const n = t.parentElement.querySelector(".notice"); if (n) n.remove();
      } else if (t.dataset.inotes) {
        clearTimeout(timers.inotes);
        timers.inotes = setTimeout(() => { const m = myPick(p); put(`picks/${safe(CODE + "--" + p.id + "--" + me)}`, {...base(p.id), chosen: m.chosen, none: m.none, other: m.other, notes: t.value}); }, 800);
      }
    });
    list.addEventListener("focusout", e => {
      const t = e.target, [p] = pageOf(t); if (!p || !db) return;
      if (t.dataset.f) { clearTimeout(timers[t.dataset.f]); saveField(p, t.dataset.f, t.value); saveRev(p, t.dataset.f, t.value); }
      setTimeout(() => { if (pendingRefresh && !list.contains(document.activeElement)) { pendingRefresh = false; liveUpdate(); } }, 50);
    });
    list.addEventListener("change", e => {
      const t = e.target, [p, i] = pageOf(t); if (!p || !db) return;
      if (t.dataset.flagres !== undefined) put(`flags/${safe(CODE + "--" + p.id + "--" + t.dataset.flagres)}`, {...base(p.id), i: +t.dataset.flagres, resolved: t.checked});
      else if (t.dataset.pick || t.dataset.none || t.dataset.other) {
        const m = {...myPick(p)}; m.chosen = [...m.chosen];
        if (t.dataset.pick) { m.chosen = t.checked ? [...new Set([...m.chosen, t.dataset.pick])] : m.chosen.filter(x => x !== t.dataset.pick); if (t.checked) { m.none = false; m.other = false; } }
        if (t.dataset.none) { m.none = t.checked; if (t.checked) { m.chosen = []; m.other = false; } }
        if (t.dataset.other) { m.other = t.checked; if (t.checked) { m.chosen = []; m.none = false; } }
        put(`picks/${safe(CODE + "--" + p.id + "--" + me)}`, {...base(p.id), chosen: m.chosen, none: m.none, other: m.other, notes: m.notes || ""});
      }
    });
    list.addEventListener("click", e => {
      const t = e.target, [p] = pageOf(t); if (!p) return;
      if (t.dataset.go) { go(+t.dataset.go); return; }
      if (!db) return;
      if (t.dataset.dec) {
        const d = S.decs[p.id + "|" + t.dataset.f], next = d && d.decision === t.dataset.dec ? "pending" : t.dataset.dec;
        put(`decs/${safe(CODE + "--" + p.id + "--" + t.dataset.f)}`, {...base(p.id), bid: t.dataset.f, decision: next === "pending" ? null : next});
      } else if (t.dataset.revert) {
        const f = fields(p).find(x => x[0] === t.dataset.revert); saveField(p, f[0], f[2]); saveRev(p, f[0], f[2]);
      } else if (t.dataset.restore) {
        const r = S.revs.find(x => x.sid === p.id && x.fid === t.dataset.restore && String(x.at) === t.dataset.at);
        if (r) { saveField(p, r.fid, r.value); saveRev(p, r.fid, r.value); }
      } else if (t.dataset.status) {
        const st = S.status[p.id];
        put(`status/${safe(CODE + "--" + p.id)}`, {...base(p.id), status: st && st.status === t.dataset.status ? "todo" : t.dataset.status});
      } else if (t.dataset.post) {
        const box = t.parentElement.querySelector("textarea"), text = box.value.trim(); if (!text) return;
        box.value = "";
        put(`notes/${safe(CODE + "--" + p.id + "--" + Date.now() + "-" + Math.random().toString(36).slice(2, 7))}`, {...base(p.id), target: t.dataset.post, text});
      }
    });
    document.addEventListener("keydown", e => {
      if (/TEXTAREA|INPUT|SELECT/.test(document.activeElement.tagName)) return;
      if (e.key === "n") go(1); if (e.key === "p") go(-1);
    });
  }
  function go(step) {
    const open = $("list").querySelector("details[open]"); if (open) open.open = false;
    cur = Math.max(0, Math.min(view.length - 1, open ? cur + step : 0));
    const d = $("pg" + cur); if (!d) return;
    d.open = true; d.scrollIntoView({behavior: "smooth", block: "start"}); d.querySelector("summary").focus();
  }
  async function copyBackup() {
    const data = JSON.stringify({format: "edn-group-review", version: 1, course: CODE, copied: new Date().toISOString(), data: S}, null, 1);
    try { await navigator.clipboard.writeText(data); banner("ok", "Backup copied. Paste it into a text file and save it somewhere safe."); }
    catch (e) { banner("bad", "Copy was blocked by the browser. The review is still saved for the team."); }
  }

  /* ---------- routing ---------- */
  function route() {
    const h = location.hash.replace("#", "");
    if (h && IDX.courses.some(c => c.code === h)) { if (h !== CODE) openCourse(h); }
    else renderIndex();
  }
  window.addEventListener("hashchange", route);
  fetch("data/index.json").then(r => r.json()).then(async x => {
    IDX = x;
    const G = window.EDN_GROUP || {};
    if (G.endpoint) { me = await pickName(G); names[me] = me; }
    route(); connect();
  })
    .catch(() => { $("app").textContent = "The course list could not load. Reload the page."; });
}
