// The app used to be called Lutefisk, and kept the interface's small settings (zoom, panes,
// your template library and so on) under "lutefisk.*" names. Copy them to the new
// "mybookeditor.*" names once, before anything reads them. Imported first by app.js.
try {
  const OLD = 'lutefisk.', NEW = 'mybookeditor.';
  const keys = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k && k.startsWith(OLD)) keys.push(k);
  }
  for (const k of keys) {
    const to = NEW + k.slice(OLD.length);
    if (localStorage.getItem(to) == null) localStorage.setItem(to, localStorage.getItem(k));
    localStorage.removeItem(k);
  }
} catch { /* storage unavailable */ }
