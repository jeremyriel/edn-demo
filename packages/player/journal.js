/* EDN learner journal for the course player.
   Saves every answer locally right away. Inside Moodle it also saves to local_edn through the
   local_edn_save_reflection web service on the same origin, so work is kept in the database.
   Copyright 2026 the authors. All rights reserved. */
(function () {
  "use strict";
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const MAX = 10000;
  let code = "", title = "", entries = {}, moodle = null, timers = {};

  /* Find the Moodle page that hosts this SCORM package (same origin only). */
  function findMoodle() {
    let w = window;
    for (let i = 0; i < 6 && w; i++) {
      try {
        if (w.M && w.M.cfg && w.M.cfg.sesskey && w.M.cfg.wwwroot) {
          return { root: w.M.cfg.wwwroot, sesskey: w.M.cfg.sesskey, courseid: Number(w.M.cfg.courseId) || 0 };
        }
      } catch (e) { return null; }
      if (w.parent === w) break;
      w = w.parent;
    }
    return null;
  }
  const key = () => "edn.journal." + code;
  function persistLocal() { try { localStorage.setItem(key(), JSON.stringify(entries)); } catch (e) { /* storage full or blocked */ } }

  function call(method, args) {
    return fetch(`${moodle.root}/lib/ajax/service.php?sesskey=${encodeURIComponent(moodle.sesskey)}&info=${method}`, {
      method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" },
      body: JSON.stringify([{ index: 0, methodname: method, args }])
    }).then(r => r.json()).then(r => { if (!r[0] || r[0].error) throw new Error("save failed"); return r[0].data; });
  }

  function setStatus(id, msg) {
    const el = document.getElementById("js-" + id);
    if (el) el.textContent = msg;
  }

  const J = {
    init(courseCode, courseTitle) {
      code = String(courseCode || "course"); title = courseTitle || "";
      try { entries = JSON.parse(localStorage.getItem(key()) || "{}") || {}; } catch (e) { entries = {}; }
      moodle = findMoodle();
      if (moodle && moodle.courseid) {
        return call("local_edn_get_reflections", { courseid: moodle.courseid }).then(list => {
          (list || []).forEach(r => {
            const local = entries[r.promptid];
            if (!local || (local.t || 0) <= r.timemodified * 1000) {
              entries[r.promptid] = { label: r.prompt, context: r.context, text: r.response, t: r.timemodified * 1000 };
            }
          });
          persistLocal();
        }).catch(() => { /* offline: local copy still works */ });
      }
      return Promise.resolve();
    },
    inMoodle() { return !!(moodle && moodle.courseid); },
    all() { return entries; },
    count() { return Object.values(entries).filter(e => (e.text || "").trim()).length; },

    /* A box counts as answered once the learner adds words beyond the starter text. */
    answered(id, starterText) {
      const t = ((entries[id] && entries[id].text) || "").trim();
      return t.length > 0 && t !== String(starterText || "").trim();
    },
    missing(prompts) { return (prompts || []).filter(p => p.required !== false && !J.answered(p.id, p.starter)); },

    fieldHtml(p, context) {
      const id = String(p.id).replace(/[^A-Za-z0-9:._-]/g, "");
      const sid = id.replace(/[^A-Za-z0-9_-]/g, "_");
      const saved = entries[id] && typeof entries[id].text === "string" ? entries[id].text : null;
      const val = saved !== null && saved.trim() !== "" ? saved : (p.starter || "");
      const done = J.answered(id, p.starter);
      return `<div class="journal-box${done ? " done" : ""}" data-prompt="${esc(id)}" data-label="${esc(p.label)}" data-context="${esc(context || "")}" data-starter="${esc(p.starter || "")}">
        <label for="jf-${sid}"><span class="jicon" aria-hidden="true">&#9998;</span> ${esc(p.label)}</label>
        ${p.revisit ? '<p class="hint">You wrote this earlier. Read it again and add to it.</p>' : ""}
        <textarea id="jf-${sid}" rows="${p.multiline === false ? 2 : 4}" maxlength="${MAX}" aria-describedby="js-${sid}" ${p.required !== false ? 'aria-required="true"' : ""}>${esc(val)}</textarea>
        <p class="journal-status" id="js-${sid}" aria-live="polite">${done ? "Answered and saved" : "Not answered yet"}</p>
      </div>`;
    },

    wire(root) {
      root.querySelectorAll(".journal-box").forEach(box => {
        const id = box.dataset.prompt, sid = id.replace(/[^A-Za-z0-9_-]/g, "_");
        const ta = box.querySelector("textarea");
        ta.addEventListener("focus", () => {
          /* Put the cursor after the starter text. */
          if (ta.value === box.dataset.starter) { const n = ta.value.length; setTimeout(() => ta.setSelectionRange(n, n), 0); }
        });
        ta.addEventListener("input", () => {
          entries[id] = { label: box.dataset.label, context: box.dataset.context, text: ta.value.slice(0, MAX), t: Date.now() };
          persistLocal();
          const done = J.answered(id, box.dataset.starter);
          box.classList.toggle("done", done);
          root.dispatchEvent(new CustomEvent("journalchange"));
          setStatus(sid, done ? "Saving" : "Not answered yet");
          if (!done) return;
          clearTimeout(timers[id]);
          timers[id] = setTimeout(() => {
            if (!J.inMoodle()) { setStatus(sid, "Answered and saved on this device"); return; }
            call("local_edn_save_reflection", { courseid: moodle.courseid, promptid: id, prompt: box.dataset.label,
              context: box.dataset.context, response: ta.value.slice(0, MAX) })
              .then(() => setStatus(sid, "Answered and saved"))
              .catch(() => setStatus(sid, "Saved on this device. We will retry later."));
          }, 900);
        });
      });
    },

    /* Push any local answers that never reached Moodle (for example after working offline). */
    sync() {
      if (!J.inMoodle()) return;
      Object.entries(entries).forEach(([id, e]) => {
        if (e.text) call("local_edn_save_reflection", { courseid: moodle.courseid, promptid: id, prompt: e.label || "",
          context: e.context || "", response: e.text }).catch(() => {});
      });
    },

    reviewHtml(order) {
      const rows = order.map(([id, label, context, st]) => {
        const e = J.answered(id, st) ? entries[id] : {};
        return `<article class="journal-entry"><p class="hint">${esc(context)}</p><h3>${esc(label)}</h3>
          <p>${e.text ? esc(e.text).replace(/\n/g, "<br>") : "<em>No answer yet.</em>"}</p></article>`;
      }).join("");
      return rows || "<p>No journal prompts in this course.</p>";
    },

    download() {
      if (J.inMoodle()) {
        window.open(`${moodle.root}/local/edn/journal.php?id=${moodle.courseid}&download=1`, "_blank", "noopener");
        return;
      }
      if (window.parent !== window) window.parent.postMessage({ edn: "journal", code }, location.origin);
    }
  };
  window.EDNJournal = J;
})();
