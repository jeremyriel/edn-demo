/* Minimal SCORM 1.2 runtime wrapper. Finds the LMS API in parent or opener windows.
   Falls back to a no-op store so the player also runs outside an LMS.
   Copyright 2026 the authors. All rights reserved. */
(function () {
  function find(win) {
    let tries = 0;
    while (win && !win.API && win.parent && win.parent !== win && tries < 10) { win = win.parent; tries++; }
    return win && win.API ? win.API : null;
  }
  let api = null;
  try { api = find(window) || (window.opener && find(window.opener)); } catch (e) { api = null; }
  const local = {};
  const S = {
    connected: false,
    init() { if (api) { const r = api.LMSInitialize(""); this.connected = r === "true" || r === true; } return this.connected; },
    get(k) { return api ? String(api.LMSGetValue(k) || "") : (local[k] || ""); },
    set(k, v) { if (api) api.LMSSetValue(k, String(v)); else local[k] = String(v); },
    commit() { if (api) api.LMSCommit(""); },
    finish() { if (api) api.LMSFinish(""); }
  };
  window.SCORM = S;
})();
