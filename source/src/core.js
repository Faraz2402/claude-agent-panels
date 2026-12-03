/* Shared engine for the @fullstackmodiji Claude panels.
   Every agent is one call to Claude through the artifact `sample` capability,
   which runs on the VIEWER's own Claude account (free plan works). */
const Core = (() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  function h(tag, attrs = {}, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v === false || v == null) continue;
      if (k === "class") el.className = v;
      else if (k === "text") el.textContent = v;
      else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? "" : v);
    }
    for (const kid of kids) if (kid != null) el.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
    return el;
  }

  /* ---------------- Claude ---------------- */
  let samplePromise, downloadsPromise;
  const hasRuntime = () => !!(window.claude && typeof window.claude.use === "function");
  function sampler() {
    if (!samplePromise) samplePromise = hasRuntime() ? window.claude.use("sample").catch(() => null) : Promise.resolve(null);
    return samplePromise;
  }
  function downloader() {
    if (!downloadsPromise) downloadsPromise = hasRuntime() ? window.claude.use("downloads").catch(() => null) : Promise.resolve(null);
    return downloadsPromise;
  }

  const settings = { lang: "en", fast: false };

  function langNote(kind = "feedback") {
    if (settings.lang === "hi") {
      return `\n\nLANGUAGE: Write your ${kind} in Hinglish: Roman-script Hindi mixed with English, the way Indian engineering students text each other ("Bhai, yeh bullet weak hai kyunki..."). Keep technical terms in English. Keep the headings and the first-line fields EXACTLY in English as specified above.`;
    }
    return `\n\nLANGUAGE: Write in simple, direct English that an Indian college student understands on the first read.`;
  }

  /* ---------------- Your own AI provider key (used when the page is NOT on claude.ai) ----------------
     Keys live only in this browser's localStorage and are sent only to the provider you pick. */
  const PROVIDERS = {
    openrouter: { name: "OpenRouter", kind: "openai", base: "https://openrouter.ai/api/v1", model: "openrouter/free",
      keyUrl: "https://openrouter.ai/keys", hint: "“openrouter/free” picks a free model for you. Any model ending in “:free” costs nothing; others use your OpenRouter credits." },
    gemini: { name: "Google Gemini", kind: "gemini", model: "gemini-flash-latest", fast: "gemini-flash-lite-latest",
      keyUrl: "https://aistudio.google.com/apikey", hint: "Free tier, no card needed. Daily limits apply." },
    anthropic: { name: "Anthropic (Claude API)", kind: "anthropic", model: "claude-opus-5-5",
      keyUrl: "https://console.anthropic.com/settings/keys", hint: "Pay per use from your Anthropic Console balance. Separate from any claude.ai plan." },
    openai: { name: "OpenAI", kind: "openai", base: "https://api.openai.com/v1", model: "",
      keyUrl: "https://platform.openai.com/api-keys", hint: "Pay per use. Pick a model after pasting your key." },
    groq: { name: "Groq", kind: "openai", base: "https://api.groq.com/openai/v1", model: "",
      keyUrl: "https://console.groq.com/keys", hint: "Free tier with rate limits. Pick a model after pasting your key." },
    custom: { name: "Other (OpenAI-compatible)", kind: "openai", base: "", model: "", keyUrl: "",
      hint: "Any service with an OpenAI-style /chat/completions endpoint: Together, Mistral, DeepSeek, Fireworks, a local LM Studio or Ollama server…" },
  };
  const store = {
    get(k) { try { return localStorage.getItem(k) || ""; } catch (e) { return ""; } },
    set(k, v) { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch (e) {} },
  };
  const cfg = {
    provider() { const p = store.get("panel-ai-provider"); return PROVIDERS[p] ? p : store.get("panel-gemini-key") ? "gemini" : "openrouter"; },
    key(p) { return (store.get("panel-ai-key-" + p) || (p === "gemini" ? store.get("panel-gemini-key") : "")).trim(); },
    model(p) { return (store.get("panel-ai-model-" + p) || PROVIDERS[p].model).trim(); },
    base() { return store.get("panel-ai-base-custom").trim().replace(/\/+$/, ""); },
    ready() { const p = cfg.provider(); return !!cfg.model(p) && (p === "custom" ? !!cfg.base() : !!cfg.key(p)); },
  };
  const providerName = () => PROVIDERS[cfg.provider()].name;

  /* Strip <think>…</think> that some open models put inside their answer. */
  const clean = (t) => String(t || "").replace(/<think>[\s\S]*?(<\/think>|$)/g, "").replace(/^\s+/, "");
  function parseJSON(text) {
    const t = clean(text).trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
    try { return JSON.parse(t); } catch (e) {}
    const a = t.search(/[\[{]/), b = Math.max(t.lastIndexOf("]"), t.lastIndexOf("}"));
    if (a >= 0 && b > a) { try { return JSON.parse(t.slice(a, b + 1)); } catch (e) {} }
    throw { code: "invalid_json" };
  }
  function errMsg(j) {
    const e = Array.isArray(j) ? j[0] && j[0].error : j && j.error;
    if (!e) return "";
    if (typeof e === "string") return e;
    return e.message || (e.metadata && e.metadata.raw) || "";
  }
  async function post(url, headers, body, signal) {
    let res;
    try { res = await fetch(url, { method: "POST", headers: Object.assign({ "Content-Type": "application/json" }, headers), body: JSON.stringify(body), signal }); }
    catch (e) { throw { code: e && e.name === "AbortError" ? "cancelled" : "network" }; }
    if (res.ok) return res;
    let msg = ""; try { msg = errMsg(await res.json()); } catch (e) {}
    const s = res.status;
    if (s === 429) throw { code: "rate_limited", reason: "provider_quota", message: msg };
    if (s === 402) throw { code: "no_credits", message: msg };
    if (s === 401 || s === 403 || (s === 400 && /api.?key|auth/i.test(msg))) throw { code: "bad_key", message: msg };
    if (s === 404 || (s === 400 && /model/i.test(msg))) throw { code: "bad_model", message: msg };
    throw { code: "provider_error", message: msg || `HTTP ${s}` };
  }
  /* Read a server-sent-events stream; pick(obj) returns the new text in each event. */
  async function readSSE(res, onText, pick) {
    const reader = res.body.getReader(), dec = new TextDecoder();
    let buf = "", text = "";
    try {
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        let i;
        while ((i = buf.indexOf("\n")) >= 0) {
          const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
          if (!line.startsWith("data:")) continue;
          const data = line.slice(5).trim();
          if (!data || data === "[DONE]") continue;
          let o; try { o = JSON.parse(data); } catch (e) { continue; }
          const d = pick(o);
          if (d) { text += d; onText({ text: clean(text), delta: d }); }
        }
      }
    } catch (e) {
      if (e && e.code) throw e;
      throw { code: e && e.name === "AbortError" ? "cancelled" : "network" };
    }
    return clean(text);
  }
  const done = (text, json) => (json ? parseJSON(text) : { text: clean(text), truncated: false });

  async function providerAsk(prompt, { onText, json, signal }) {
    if (!cfg.ready()) throw { code: "no_key" };
    const p = cfg.provider(), P = PROVIDERS[p], key = cfg.key(p);
    let model = cfg.model(p);
    const stream = !!onText && !json;
    const text = String(prompt);

    if (P.kind === "gemini") {
      if (settings.fast && model === P.model) model = P.fast;
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:` +
        (stream ? "streamGenerateContent?alt=sse" : "generateContent");
      const body = { contents: [{ role: "user", parts: [{ text }] }] };
      if (json) body.generationConfig = { responseMimeType: "application/json" };
      const res = await post(url, { "x-goog-api-key": key }, body, signal);
      const pick = (o) => {
        if (o && o.promptFeedback && o.promptFeedback.blockReason) throw { code: "refused" };
        return ((o && o.candidates && o.candidates[0] && o.candidates[0].content && o.candidates[0].content.parts) || [])
          .filter((x) => !x.thought).map((x) => x.text || "").join("");
      };
      if (stream) return { text: await readSSE(res, onText, pick), truncated: false };
      return done(pick(await res.json()), json);
    }

    if (P.kind === "anthropic") {
      const headers = { "x-api-key": key, "anthropic-version": "2026-10-21", "anthropic-dangerous-direct-browser-access": "true" };
      const body = { model, max_tokens: stream ? 64000 : 16000, messages: [{ role: "user", content: text }], stream };
      const res = await post("https://api.anthropic.com/v1/messages", headers, body, signal);
      if (stream) {
        return { text: await readSSE(res, onText, (o) => {
          if (o.type === "error") throw { code: "provider_error", message: (o.error && o.error.message) || "stream error" };
          return o.type === "content_block_delta" && o.delta && o.delta.type === "text_delta" ? o.delta.text : "";
        }), truncated: false };
      }
      const o = await res.json();
      if (o.stop_reason === "refusal") throw { code: "refused" };
      return done((o.content || []).filter((b) => b.type === "text").map((b) => b.text).join(""), json);
    }

    /* OpenAI-compatible: OpenRouter, OpenAI, Groq, custom */
    const base = p === "custom" ? cfg.base() : P.base;
    const headers = {};
    if (key) headers.Authorization = "Bearer " + key;
    if (p === "openrouter") { headers["X-Title"] = "Agent Panels"; headers["HTTP-Referer"] = location.origin; }
    const res = await post(base + "/chat/completions", headers, { model, messages: [{ role: "user", content: text }], stream }, signal);
    if (stream) {
      return { text: await readSSE(res, onText, (o) => {
        if (o.error) throw { code: "provider_error", message: errMsg(o) || "stream error" };
        const c = o.choices && o.choices[0];
        return (c && c.delta && c.delta.content) || "";
      }), truncated: false };
    }
    const o = await res.json();
    if (o.error) throw { code: "provider_error", message: errMsg(o) };
    return done((o.choices && o.choices[0] && o.choices[0].message && o.choices[0].message.content) || "", json);
  }

  /* Model list for the picker. Returns [{id, label}] or [] when it can't be read. */
  async function listModels(p, key, base) {
    const P = PROVIDERS[p];
    try {
      if (P.kind === "gemini") {
        if (!key) return [];
        const r = await fetch("https://generativelanguage.googleapis.com/v1beta/models?pageSize=200", { headers: { "x-goog-api-key": key } });
        const j = await r.json();
        return (j.models || []).filter((m) => (m.supportedGenerationMethods || []).includes("generateContent"))
          .map((m) => ({ id: m.name.replace(/^models\//, ""), label: m.displayName || "" }));
      }
      if (P.kind === "anthropic") {
        if (!key) return [];
        const r = await fetch("https://api.anthropic.com/v1/models?limit=100", { headers: { "x-api-key": key, "anthropic-version": "2026-10-21", "anthropic-dangerous-direct-browser-access": "true" } });
        const j = await r.json();
        return (j.data || []).map((m) => ({ id: m.id, label: m.display_name || "" }));
      }
      const b = p === "custom" ? String(base || "").trim().replace(/\/+$/, "") : P.base;
      if (!b || (p !== "openrouter" && p !== "custom" && !key)) return [];
      const r = await fetch(b + "/models", { headers: key ? { Authorization: "Bearer " + key } : {} });
      const j = await r.json();
      const list = (j.data || []).map((m) => {
        const free = m.pricing && String(m.pricing.prompt) === "0" && String(m.pricing.completion) === "0";
        return { id: m.id, label: free ? "free" : (m.name || ""), free };
      });
      return list.sort((x, y) => (y.free === true) - (x.free === true));
    } catch (e) { return []; }
  }

  const live = new Set();
  function stopAll() { for (const c of live) c.abort(); live.clear(); }

  /* Claude (on claude.ai) when available, otherwise the viewer's own provider key (OpenRouter, Gemini, Anthropic, OpenAI, Groq, custom). */
  async function ask(prompt, { onText, json = false } = {}) {
    const s = await sampler();
    const ctl = new AbortController();
    live.add(ctl);
    try {
      if (!s) return await providerAsk(prompt, { onText, json, signal: ctl.signal });
      const opts = { signal: ctl.signal };
      if (onText) opts.onText = onText;
      if (settings.fast) opts.modelTier = "quick";
      return json ? await s.json(prompt, opts) : await s(prompt, opts);
    } finally { live.delete(ctl); }
  }

  const FATAL = new Set(["unavailable", "not_granted", "sampling_disabled", "not_declared", "capability_disabled",
    "capability_removed", "rate_limited", "session_expired", "cancelled", "no_key", "bad_key", "bad_model", "no_credits"]);
  function errorCopy(e) {
    const code = e && e.code;
    switch (code) {
      case "no_key": return "Add your AI key first: press “Add your AI key” above the Run button.";
      case "bad_key": return `${providerName()} rejected that key${e.message ? ` (${e.message})` : ""}. Press “Change provider or key” and paste it again.`;
      case "bad_model": return `${providerName()} doesn't offer that model${e.message ? ` (${e.message})` : ""}. Press “Change provider or key” and pick one from the Model list.`;
      case "no_credits": return `Your ${providerName()} account has no credits for this model. Pick a free model (on OpenRouter: “openrouter/free” or one ending in “:free”) or add credits.`;
      case "provider_error": return `${providerName()} returned an error: ${e.message || "unknown"}. Press Run again.`;
      case "unavailable": return "Open this page on claude.ai while signed in. The agents run on your own Claude account (the free plan works).";
      case "not_granted": return "This page wasn't allowed to use Claude. Reload the page and press Allow when Claude asks.";
      case "sampling_disabled": return "Claude isn't available on this account.";
      case "rate_limited": return e.reason === "provider_quota"
        ? `You've hit ${providerName()}'s rate limit. Wait a minute and press Run again; free models also have a daily cap.`
        : e.reason === "usage_limit"
        ? "You've reached your Claude usage limit for now. It resets after a few hours; try again then."
        : "Too many requests at once. Wait a minute, then press Run again.";
      case "session_expired": return "Your Claude session expired. Sign in again and reload this page.";
      case "refused": return "Claude declined this input. Check the text you pasted and try again.";
      case "cancelled": return "Stopped.";
      case "invalid_json": return "The answer came back in the wrong shape. Press the button again.";
      case "prompt_too_large": return "That's too much text. Paste a shorter version.";
      default: return "The connection dropped. Press Run again.";
    }
  }

  /* ---------------- tiny markdown (escapes first, so model text is never markup) ---------------- */
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const inline = (s) => s
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[^*\w])\*([^*\n]+)\*(?!\w)/g, "$1<em>$2</em>");
  function md(src) {
    const lines = esc(src || "").split("\n");
    let out = "", list = null, para = [], table = [], fence = null;
    const flushPara = () => { if (para.length) { out += `<p>${inline(para.join(" "))}</p>`; para = []; } };
    const flushList = () => { if (list) { out += `<${list.t}>${list.items.map((i) => `<li>${inline(i)}</li>`).join("")}</${list.t}>`; list = null; } };
    const flushTable = () => {
      if (!table.length) return;
      const rows = table.filter((r) => !/^\s*\|?[\s|:-]+\|?\s*$/.test(r)).map((r) => r.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim()));
      if (rows.length) {
        const [head, ...body] = rows;
        out += `<div class="tbl"><table><thead><tr>${head.map((c) => `<th>${inline(c)}</th>`).join("")}</tr></thead><tbody>${body.map((r) => `<tr>${r.map((c) => `<td>${inline(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
      }
      table = [];
    };
    const flushAll = () => { flushPara(); flushList(); flushTable(); };
    for (const line of lines) {
      if (fence !== null) {
        if (/^\s*```/.test(line)) { out += `<pre>${fence.join("\n")}</pre>`; fence = null; } else fence.push(line);
        continue;
      }
      if (/^\s*```/.test(line)) { flushAll(); fence = []; continue; }
      if (/^\s*\|.*\|\s*$/.test(line)) { flushPara(); flushList(); table.push(line); continue; }
      flushTable();
      let m;
      if ((m = line.match(/^\s*(#{1,4})\s+(.*)$/))) { flushAll(); out += m[1].length >= 3 ? `<h4>${inline(m[2])}</h4>` : `<h3>${inline(m[2])}</h3>`; continue; }
      if ((m = line.match(/^\s*[-*•]\s+(.*)$/))) { flushPara(); if (!list || list.t !== "ul") { flushList(); list = { t: "ul", items: [] }; } list.items.push(m[1]); continue; }
      if ((m = line.match(/^\s*\d+[.)]\s+(.*)$/))) { flushPara(); if (!list || list.t !== "ol") { flushList(); list = { t: "ol", items: [] }; } list.items.push(m[1]); continue; }
      if (!line.trim()) { flushAll(); continue; }
      if (list && /^\s{2,}\S/.test(line)) { list.items[list.items.length - 1] += " " + line.trim(); continue; }
      flushList(); para.push(line.trim());
    }
    if (fence !== null) out += `<pre>${fence.join("\n")}</pre>`;
    flushAll();
    return out;
  }

  /* Pull "KEY: value" header lines (VERDICT, SCORE...) out of an answer. */
  function parseHead(text, keys) {
    const fields = {}; const keep = [];
    for (const line of String(text || "").split("\n")) {
      const m = line.match(/^\s*[*_#>\s]*([A-Za-z][A-Za-z ]{1,24}?)[*_\s]*:\s*[*_\s]*(.+?)[*_\s]*$/);
      if (m) {
        const k = m[1].trim().toUpperCase();
        if (keys.includes(k) && !(k in fields)) { fields[k] = m[2].trim(); continue; }
      }
      keep.push(line);
    }
    return { fields, body: keep.join("\n").replace(/^\s+/, "") };
  }
  const num = (s) => { const m = String(s ?? "").match(/-?\d+(\.\d+)?/); return m ? parseFloat(m[0]) : null; };

  /* ---------------- concurrency pool ---------------- */
  function pool(n) {
    let active = 0; const q = [];
    const next = () => {
      if (active >= n || !q.length) return;
      active++;
      const { fn, res, rej } = q.shift();
      Promise.resolve().then(fn).then(res, rej).finally(() => { active--; next(); });
    };
    return (fn) => new Promise((res, rej) => { q.push({ fn, res, rej }); next(); });
  }

  /* ---------------- files ---------------- */
  const PDFJS = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";
  const PDFW = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
  const MAMMOTH = "https://cdn.jsdelivr.net/npm/mammoth@1.6.0/mammoth.browser.min.js";
  const loaded = {};
  function loadScript(src) {
    if (!loaded[src]) loaded[src] = new Promise((res, rej) => {
      const s = document.createElement("script"); s.src = src; s.onload = res; s.onerror = () => rej(new Error("Couldn't load the file reader."));
      document.head.append(s);
    });
    return loaded[src];
  }
  const tidy = (t) => t.replace(/\r/g, "").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").replace(/[ \t]{2,}/g, " ").trim();
  async function readFile(file) {
    const name = file.name.toLowerCase();
    if (name.endsWith(".pdf")) {
      if (!window.pdfjsLib) await loadScript(PDFJS);
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFW;
      const doc = await window.pdfjsLib.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
      const pages = [];
      for (let i = 1; i <= doc.numPages; i++) {
        const tc = await (await doc.getPage(i)).getTextContent();
        let s = "";
        for (const it of tc.items) s += it.str + (it.hasEOL ? "\n" : " ");
        pages.push(s);
      }
      return tidy(pages.join("\n"));
    }
    if (name.endsWith(".docx")) {
      if (!window.mammoth) await loadScript(MAMMOTH);
      const r = await window.mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
      return tidy(r.value);
    }
    if (/\.(txt|md|text)$/.test(name) || file.type.startsWith("text/")) return tidy(await file.text());
    throw new Error("Use a PDF, DOCX or TXT file, or paste the text.");
  }
  /* Wire a drop zone + file button to a textarea. */
  function fileInto(zone, textarea, onDone) {
    const input = h("input", { type: "file", accept: ".pdf,.docx,.txt,.md", hidden: true });
    const btn = h("button", { class: "ghost small", type: "button", text: "Upload PDF / DOCX" });
    const note = h("span", { text: "or drop the file here, or paste the text below" });
    zone.append(btn, note, input);
    btn.onclick = () => input.click();
    const take = async (file) => {
      if (!file) return;
      note.textContent = `Reading ${file.name}…`;
      try { textarea.value = await readFile(file); note.textContent = `Loaded ${file.name}`; onDone && onDone(); }
      catch (e) { note.textContent = e.message || "Couldn't read that file. Paste the text instead."; }
    };
    input.onchange = () => take(input.files[0]);
    zone.addEventListener("dragover", (e) => { e.preventDefault(); zone.classList.add("over"); });
    zone.addEventListener("dragleave", () => zone.classList.remove("over"));
    zone.addEventListener("drop", (e) => { e.preventDefault(); zone.classList.remove("over"); take(e.dataTransfer.files[0]); });
  }

  /* ---------------- copy + save ---------------- */
  function flash(btn, txt) { if (!btn) return; const old = btn.textContent; btn.textContent = txt; setTimeout(() => (btn.textContent = old), 1400); }
  function copy(text, btn) {
    let p;
    try { p = navigator.clipboard.writeText(text); } catch (e) { p = Promise.reject(e); }
    p.then(() => flash(btn, "Copied"), () => showText(text));
  }
  function showText(text) {
    const ta = h("textarea", { readonly: true }); ta.value = text;
    const close = h("button", { class: "ghost", type: "button", text: "Close" });
    const ov = h("div", { class: "overlay" }, h("div", { class: "sheet" }, h("b", { text: "Select all and copy" }), ta, h("div", { class: "row" }, close)));
    close.onclick = () => ov.remove();
    ov.addEventListener("click", (e) => { if (e.target === ov) ov.remove(); });
    document.body.append(ov); ta.focus(); ta.select();
  }
  /* Save a file: through claude.ai's downloads capability when on claude.ai, otherwise a normal browser download.
     Resolves true when saved (or handed to the browser), false when the viewer declined. */
  async function saveFile(filename, data) {
    const d = await downloader();
    if (d) {
      try { await d.save({ filename, data }); return true; }
      catch (e) { if (e && e.code === "declined") return false; throw e; }
    }
    const blob = data instanceof Blob ? data : new Blob([data], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = h("a", { href: url, download: filename, hidden: true });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    return true;
  }
  async function saveText(filename, text, btn) {
    if (hasRuntime() && !(await downloader())) { copy(text, btn); return; }
    try { await saveFile(filename, text); } catch (e) { copy(text, btn); }
  }
  async function pdfjs() {
    if (!window.pdfjsLib) await loadScript(PDFJS);
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFW;
    return window.pdfjsLib;
  }

  /* ---------------- smooth live writing ----------------
     Answers arrive in uneven bursts. Redrawing the whole answer on every burst makes the words flash, so:
     smooth() reveals the text evenly, at most once per screen frame, and paint() changes only what is new. */
  function sync(a, b) {
    const next = [...b.childNodes];
    next.forEach((n, i) => {
      const o = a.childNodes[i];
      if (!o) a.append(n);
      else if (o.nodeName !== n.nodeName || (o.className || "") !== (n.className || "")) a.replaceChild(n, o);
      else if (o.nodeType === 3) {
        if (o.data === n.data) return;
        if (n.data.startsWith(o.data)) o.appendData(n.data.slice(o.data.length)); else o.data = n.data;
      } else if (!o.isEqualNode(n)) sync(o, n);
    });
    while (a.childNodes.length > next.length) a.lastChild.remove();
  }
  function paint(el, html) { const t = document.createElement("template"); t.innerHTML = html; sync(el, t.content); }
  /* Half-written markdown at the end of a live answer: close open bold, hide a marker that has no words yet. */
  function settle(text) {
    let t = text.replace(/\n[ \t]*(#{1,4}|[-*•]|\d+[.)]?|=+[A-Z=]*)[ \t]*$/, "").replace(/(\*+|`)$/, "");
    const last = t.slice(t.lastIndexOf("\n") + 1);
    if ((last.split("**").length - 1) % 2) t += "**";
    return t;
  }
  function smooth(apply) {
    let target = "", shown = 0, frame = 0;
    const step = () => {
      frame = 0;
      shown = Math.min(target.length, shown + Math.max(2, Math.ceil((target.length - shown) / 12)));
      apply(settle(target.slice(0, shown)));
      if (shown < target.length) frame = requestAnimationFrame(step);
    };
    return {
      push({ text }) { target = text; if (!frame) frame = requestAnimationFrame(step); },
      /* Stop animating and show everything received so far. */
      end() { cancelAnimationFrame(frame); frame = 0; if (target && shown < target.length) { shown = target.length; apply(target); } target = ""; },
    };
  }
  /* Add live text to a textarea without rewriting it: only the new part is inserted, and it follows the writing
     unless the viewer has scrolled up. */
  function typeInto(ta, text) {
    const old = ta.value;
    if (text === old) return;
    const atEnd = ta.scrollHeight - ta.scrollTop - ta.clientHeight < 40;
    if (text.startsWith(old)) ta.setRangeText(text.slice(old.length), old.length, old.length, "preserve");
    else ta.value = text;
    if (atEnd) ta.scrollTop = ta.scrollHeight;
  }

  /* ---------------- agent card ---------------- */
  const LABELS = { idle: "Waiting", queued: "In queue", thinking: "Thinking…", writing: "Writing…", done: "Done", error: "Stopped" };
  function agentCard({ n, seat, name, role, blurb, wait }) {
    const pill = h("span", { class: "pill", text: LABELS.idle });
    const out = h("div", { class: "out md", "data-wait": wait || "Reading…" });
    const stamp = h("div", { class: "stamp", "aria-hidden": "true" });
    const score = h("span", { class: "score" });
    const copyBtn = h("button", { class: "ghost small", type: "button", text: "Copy this agent's prompt" });
    const el = h("article", { class: "agent", "data-state": "idle" },
      h("header", { class: "agent-head" }, h("div", { class: "seat", text: seat }),
        h("div", { class: "who" }, h("div", { class: "eyebrow", text: `Agent ${n} · ${role}` }), h("h3", { text: name })), pill, stamp),
      h("p", { class: "blurb", text: blurb }), out, h("footer", { class: "agent-foot" }, score, copyBtn));
    let prompt = "";
    copyBtn.onclick = () => (prompt ? copy(prompt, copyBtn) : flash(copyBtn, "Run the panel first"));
    const card = {
      el, out,
      setState(s) { if (el.dataset.state === s && pill.textContent === (LABELS[s] || s)) return; el.dataset.state = s; pill.textContent = LABELS[s] || s; },
      setPrompt(p) { prompt = p; },
      getPrompt() { return prompt; },
      render(t) { paint(out, md(t)); },
      setScore(t) { score.textContent = t; },
      setStamp(word, tone) { stamp.textContent = word; stamp.dataset.tone = tone; el.classList.remove("stamped"); void el.offsetWidth; el.classList.add("stamped"); },
      reset() { out.innerHTML = ""; stamp.textContent = ""; el.classList.remove("stamped"); score.textContent = ""; card.setState("idle"); },
      fail(e) { card.setState("error"); out.append(h("p", { class: "err-note", text: errorCopy(e) })); },
    };
    return card;
  }

  /* Run one agent into its card. Resolves {text, fields, body}. */
  async function runAgent(card, prompt, keys = []) {
    card.reset(); card.setPrompt(prompt); card.setState("thinking");
    const live = smooth((t) => { card.setState("writing"); card.render(parseHead(t, keys).body); });
    let text;
    try { ({ text } = await ask(prompt, { onText: live.push })); } finally { live.end(); }
    const parsed = parseHead(text, keys);
    card.render(parsed.body); card.setState("done");
    return { text, ...parsed };
  }

  /* ---------------- page helpers ---------------- */
  function timer(el) {
    let t0 = 0, id = 0, label = "";
    const paint = () => { const s = Math.floor((Date.now() - t0) / 1000); el.textContent = `${label} · ${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
    return {
      start(l) { label = l; t0 = Date.now(); clearInterval(id); id = setInterval(paint, 500); paint(); el.classList.remove("err"); },
      label(l) { label = l; paint(); },
      stop(final, isErr) { clearInterval(id); if (final != null) el.textContent = final; el.classList.toggle("err", !!isErr); },
      elapsed() { return Math.round((Date.now() - t0) / 1000); },
    };
  }
  function drafts(key, ids) {
    const k = "panel-draft-" + key;
    const save = () => { try { const o = {}; ids.forEach((id) => (o[id] = $("#" + id).value)); localStorage.setItem(k, JSON.stringify(o)); } catch (e) {} };
    const load = () => { try { const o = JSON.parse(localStorage.getItem(k) || "null"); if (!o) return false; ids.forEach((id) => { if (o[id] != null) $("#" + id).value = o[id]; }); return true; } catch (e) { return false; } };
    let tid = 0;
    ids.forEach((id) => $("#" + id).addEventListener("input", () => { clearTimeout(tid); tid = setTimeout(save, 400); }));
    return { load, save, clear() { try { localStorage.removeItem(k); } catch (e) {} } };
  }
  function bindOptions() {
    const lang = $("#opt-lang"), fast = $("#opt-fast");
    if (lang) lang.onchange = () => (settings.lang = lang.value);
    if (fast) fast.onchange = () => (settings.fast = fast.checked);
  }
  function bindTabs() {
    $$(".tab").forEach((t) => (t.onclick = () => {
      $$(".tab").forEach((x) => x.setAttribute("aria-selected", String(x === t)));
      $$("[data-panel]").forEach((p) => (p.hidden = p.dataset.panel !== t.dataset.tab));
    }));
  }
  /* Engine chip + "AI provider" sheet, added to the options row of every panel. */
  function engineSheet(onDone) {
    let p = cfg.provider();
    const sel = h("select", { id: "ai-provider" }, ...Object.entries(PROVIDERS).map(([id, P]) => h("option", { value: id, text: P.name })));
    sel.value = p;
    const getKey = h("a", { target: "_blank", rel: "noopener" });
    const hint = h("p", { class: "hint" });
    const baseLbl = h("label", { for: "ai-base", text: "API base URL (ends before /chat/completions)" });
    const base = h("input", { type: "text", id: "ai-base", spellcheck: "false", placeholder: "https://api.example.com/v1" });
    const key = h("input", { type: "password", id: "ai-key", autocomplete: "off", spellcheck: "false", placeholder: "Paste your API key" });
    const dl = h("datalist", { id: "ai-models" });
    const model = h("input", { type: "text", id: "ai-model", spellcheck: "false", list: "ai-models" });
    const mstat = h("span", { class: "hint" });
    const save = h("button", { class: "btn", type: "button", text: "Save", style: "padding:10px 16px;font-size:15px" });
    const remove = h("button", { class: "ghost", type: "button", text: "Remove this key" });
    const cancel = h("button", { class: "ghost", type: "button", text: "Cancel" });
    let tok = 0;
    const loadModels = async () => {
      const t = ++tok;
      mstat.textContent = "Loading models…";
      const list = await listModels(p, key.value.trim(), base.value);
      if (t !== tok) return;
      dl.replaceChildren(...list.slice(0, 400).map((m) => h("option", { value: m.id, label: m.label })));
      const free = list.filter((m) => m.free).length;
      mstat.textContent = list.length ? `${list.length} models loaded${free ? ` (${free} free, listed first)` : ""}. Click the box to pick one, or type a name.`
        : "Paste your key to load the model list, or type a model name.";
    };
    const fill = () => {
      const P = PROVIDERS[p];
      getKey.textContent = P.keyUrl ? `Get a key: ${P.keyUrl.replace(/^https:\/\//, "")}` : "";
      if (P.keyUrl) getKey.href = P.keyUrl; else getKey.removeAttribute("href");
      getKey.hidden = !P.keyUrl;
      hint.textContent = P.hint;
      baseLbl.hidden = base.hidden = p !== "custom";
      base.value = p === "custom" ? cfg.base() : "";
      key.value = cfg.key(p);
      key.placeholder = p === "custom" ? "API key (leave empty if your server needs none)" : `Paste your ${P.name} API key`;
      model.value = store.get("panel-ai-model-" + p);
      model.placeholder = P.model || "Model name, e.g. pick from the list";
      loadModels();
    };
    sel.onchange = () => { p = sel.value; fill(); };
    key.addEventListener("change", loadModels);
    base.addEventListener("change", loadModels);
    const ov = h("div", { class: "overlay" }, h("div", { class: "sheet" },
      h("b", { text: "Run the agents with your own AI key" }),
      h("p", { class: "hint", text: "The key is saved only in this browser and sent only to the provider you pick. All three panels on this site share it." }),
      h("label", { for: "ai-provider", text: "Provider" }), sel, getKey, hint,
      baseLbl, base,
      h("label", { for: "ai-key", text: "API key" }), key,
      h("label", { for: "ai-model", text: "Model" }), model, dl, mstat,
      h("div", { class: "row" }, save, remove, cancel)));
    const close = () => { ov.remove(); onDone(); };
    save.onclick = () => {
      store.set("panel-ai-provider", p);
      store.set("panel-ai-key-" + p, key.value.trim());
      store.set("panel-ai-model-" + p, model.value.trim());
      if (p === "custom") store.set("panel-ai-base-custom", base.value.trim());
      if (p === "gemini") store.set("panel-gemini-key", "");
      close();
    };
    remove.onclick = () => {
      store.set("panel-ai-key-" + p, ""); store.set("panel-ai-model-" + p, "");
      if (p === "gemini") store.set("panel-gemini-key", "");
      if (p === "custom") store.set("panel-ai-base-custom", "");
      close();
    };
    cancel.onclick = close;
    ov.addEventListener("click", (e) => { if (e.target === ov) close(); });
    document.body.append(ov);
    fill(); key.focus();
  }
  function checkRuntime(banner) {
    const opts = $(".options");
    const chip = h("span", { class: "engine", id: "engine" });
    const btn = h("button", { class: "ghost small", type: "button", id: "engine-btn" });
    if (opts) opts.prepend(h("span", { class: "engine-wrap" }, chip, btn));
    let onClaude = false;
    const paint = () => {
      if (onClaude) { chip.textContent = "AI engine: Claude (your claude.ai account)"; chip.dataset.ok = "1"; btn.hidden = true; banner.hidden = true; return; }
      const ok = cfg.ready(), p = cfg.provider();
      chip.textContent = ok ? `AI engine: ${PROVIDERS[p].name} · ${cfg.model(p)}` : "AI engine: add your AI key";
      chip.dataset.ok = ok ? "1" : "";
      btn.hidden = false; btn.textContent = ok ? "Change provider or key" : "Add your AI key";
      banner.hidden = ok;
    };
    btn.onclick = () => engineSheet(paint);
    paint();
    if (hasRuntime()) sampler().then((s) => { onClaude = !!s; paint(); });
  }
  function renderPrompts(listEl, items) {
    listEl.replaceChildren(...items.map(({ title, text }) => {
      const pre = h("pre", { text });
      const b = h("button", { class: "ghost small", type: "button", text: "Copy prompt" });
      b.onclick = () => copy(text, b);
      return h("div", { class: "prompt-item" }, h("div", { class: "field-head" }, h("b", { text: title }), b), pre);
    }));
  }

  return { $, $$, h, settings, langNote, ask, stopAll, FATAL, errorCopy, md, esc, parseHead, num, pool, fileInto, copy, saveText,
    saveFile, loadScript, pdfjs, hasRuntime, agentCard, runAgent, smooth, paint, typeInto, timer, drafts, bindOptions, bindTabs, checkRuntime, renderPrompts };
})();
