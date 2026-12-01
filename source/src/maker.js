/* Resume maker: puts the text from "Your fixed resume" into the layout of the viewer's own base resume.
   A Word file is edited in place (styles, fonts, numbering, spacing, links and page setup are kept exactly).
   A PDF is first rebuilt as a Word layout that copies its fonts, sizes, indents and spacing as closely as possible. */
const Maker = (() => {
  const { h } = Core;
  const W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
  const RNS = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
  const JSZIP = "https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js";
  const DOCXPREVIEW = "https://cdn.jsdelivr.net/npm/docx-preview@0.3.7/dist/docx-preview.min.js";
  const DOCX_MIME = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

  async function libs() {
    if (!window.JSZip) await Core.loadScript(JSZIP);
    if (!window.docx) await Core.loadScript(DOCXPREVIEW);
  }
  const kids = (el) => [...el.childNodes].filter((n) => n.nodeType === 1);
  const isW = (el, name) => el && el.namespaceURI === W && el.localName === name;
  const child = (el, name) => kids(el).find((k) => isW(k, name));

  /* ---------- read a .docx into a template ---------- */
  function runText(r) {
    let s = "";
    for (const k of kids(r)) {
      if (isW(k, "t")) s += k.textContent;
      else if (isW(k, "tab") || isW(k, "ptab")) s += "\t";
      else if (isW(k, "br") || isW(k, "cr")) s += "\n";
      else if (isW(k, "noBreakHyphen")) s += "-";
    }
    return s;
  }
  const rprKey = (rPr) => (rPr ? new XMLSerializer().serializeToString(rPr).replace(/\sw:rsid\w*="[^"]*"/g, "") : "");

  /* Pieces of text in a paragraph, merged where the formatting is the same. */
  function slotsOf(p) {
    const out = [];
    const walk = (el, wrap) => {
      for (const k of kids(el)) {
        if (isW(k, "r")) {
          const text = runText(k);
          if (!text) continue;
          const rPr = child(k, "rPr");
          const key = rprKey(rPr) + "|" + (wrap ? wrap.getAttribute("r:id") || wrap.getAttributeNS(RNS, "id") || wrap.getAttribute("w:anchor") || "link" : "");
          const last = out[out.length - 1];
          if (last && last.key === key && last.wrap === wrap) last.text += text;
          else out.push({ key, rPr, wrap, text });
        } else if (isW(k, "hyperlink")) walk(k, k);
        else if (isW(k, "smartTag") || isW(k, "ins") || isW(k, "fldSimple") || isW(k, "customXml")) walk(k, wrap);
        else if (isW(k, "sdt")) { const c = child(k, "sdtContent"); if (c) walk(c, wrap); }
      }
    };
    walk(p, null);
    return out;
  }
  function paraHints(p) {
    const pPr = child(p, "pPr"), hints = [];
    if (pPr) {
      const st = child(pPr, "pStyle"); if (st) hints.push("style=" + st.getAttributeNS(W, "val"));
      if (child(pPr, "numPr")) hints.push("bullet/list");
      const jc = child(pPr, "jc"); if (jc) hints.push("align=" + jc.getAttributeNS(W, "val"));
      if (child(pPr, "tabs")) hints.push("tab stops");
    }
    return hints;
  }
  async function loadTemplate(blob) {
    const zip = await JSZip.loadAsync(blob);
    const file = zip.file("word/document.xml");
    if (!file) throw new Error("That file isn't a Word .docx resume.");
    const doc = new DOMParser().parseFromString(await file.async("string"), "application/xml");
    const body = doc.getElementsByTagNameNS(W, "body")[0];
    if (!body) throw new Error("Couldn't read that Word file.");
    const paras = [...body.getElementsByTagNameNS(W, "p")].map((node) => {
      const slots = slotsOf(node);
      return { node, slots, hints: paraHints(node), text: slots.map((s) => s.text).join("") };
    });
    const tables = body.getElementsByTagNameNS(W, "tbl").length;
    const sectPr = kids(body).find((k) => isW(k, "sectPr"));
    return { zip, doc, body, paras, tables, sectPr };
  }

  function catalog(t) {
    return t.paras.map((p, i) => {
      const pieces = p.slots.map((s, j) => `r${j}${s.wrap ? "(link)" : ""}«${s.text.replace(/\n/g, "\\n").replace(/\t/g, "\\t").slice(0, 110)}»`).join(" ");
      return `p${i}${p.hints.length ? ` [${p.hints.join(", ")}]` : ""} ${pieces || "(blank line)"}`;
    }).join("\n");
  }

  /* ---------- write the new document ---------- */
  function makeRun(doc, slot, text) {
    const r = doc.createElementNS(W, "w:r");
    if (slot && slot.rPr) r.append(slot.rPr.cloneNode(true));
    String(text).split(/(\t|\n)/).forEach((part) => {
      if (part === "\t") r.append(doc.createElementNS(W, "w:tab"));
      else if (part === "\n") r.append(doc.createElementNS(W, "w:br"));
      else if (part) {
        const t = doc.createElementNS(W, "w:t");
        t.setAttributeNS("http://www.w3.org/XML/1998/namespace", "xml:space", "preserve");
        t.textContent = part;
        r.append(t);
      }
    });
    return r;
  }
  function buildPara(t, spec) {
    const doc = t.doc;
    if (spec.keep != null) {
      const src = t.paras[spec.keep];
      return src ? src.node.cloneNode(true) : null;
    }
    const tp = t.paras[spec.from];
    if (!tp) return null;
    const p = doc.createElementNS(W, "w:p");
    const pPr = child(tp.node, "pPr");
    if (pPr) p.append(pPr.cloneNode(true));
    let curWrap = null, curWrapEl = null;
    for (const run of spec.runs || []) {
      const text = run.t == null ? "" : String(run.t);
      if (!text) continue;
      const slot = tp.slots[run.r] || tp.slots[tp.slots.length - 1] || null;
      const r = makeRun(doc, slot, text);
      if (slot && slot.wrap) {
        if (curWrap !== slot.wrap) { curWrap = slot.wrap; curWrapEl = slot.wrap.cloneNode(false); p.append(curWrapEl); }
        curWrapEl.append(r);
      } else { curWrap = null; curWrapEl = null; p.append(r); }
    }
    return p;
  }
  async function writeDocx(t, specs) {
    const built = specs.map((s) => buildPara(t, s)).filter(Boolean);
    if (built.length < 3) throw new Error("The layout came back empty. Press Make again.");
    for (const k of kids(t.body)) if (k !== t.sectPr) k.remove();
    for (const p of built) t.body.insertBefore(p, t.sectPr || null);
    const xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' + new XMLSerializer().serializeToString(t.doc).replace(/^<\?xml[^>]*>\s*/, "");
    t.zip.file("word/document.xml", xml);
    return t.zip.generateAsync({ type: "blob", mimeType: DOCX_MIME });
  }

  /* ---------- PDF base resume → Word layout ---------- */
  const xmlEsc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const KNOWN = { times: "Times New Roman", timesroman: "Times New Roman", timesnewroman: "Times New Roman", timesnewromanps: "Times New Roman", arial: "Arial", arialmt: "Arial", calibri: "Calibri",
    cambria: "Cambria", georgia: "Georgia", garamond: "Garamond", helvetica: "Helvetica", verdana: "Verdana", tahoma: "Tahoma",
    trebuchetms: "Trebuchet MS", bookantiqua: "Book Antiqua", centurygothic: "Century Gothic", segoeui: "Segoe UI", aptos: "Aptos",
    palatinolinotype: "Palatino Linotype", lato: "Lato", roboto: "Roboto", opensans: "Open Sans", sourcesanspro: "Source Sans Pro" };
  function fontInfo(raw) {
    const name = String(raw || "").replace(/^[A-Z]{6}\+/, "");
    const bold = /bold|black|heavy|semibold|demi/i.test(name);
    const italic = /italic|oblique/i.test(name);
    let fam = name.split(/[-,]/)[0].replace(/(PSMT|MT|PS)$/, "");
    const key = fam.toLowerCase().replace(/[^a-z]/g, "");
    fam = KNOWN[key] || fam.replace(/([a-z])([A-Z])/g, "$1 $2").trim() || "Calibri";
    return { fam, bold, italic };
  }
  async function pdfToDocx(file) {
    const pdfjsLib = await Core.pdfjs();
    const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
    const lines = [], rels = [];
    let pageW = 612, pageH = 792;
    for (let pn = 1; pn <= pdf.numPages; pn++) {
      const page = await pdf.getPage(pn);
      const vp = page.getViewport({ scale: 1 });
      if (pn === 1) { pageW = vp.width; pageH = vp.height; }
      await page.getOperatorList();
      const tc = await page.getTextContent();
      const annots = (await page.getAnnotations()).filter((a) => a.subtype === "Link" && a.url);
      const items = tc.items.filter((it) => it.str && it.str.trim()).map((it) => {
        let fname = "";
        try { const f = page.commonObjs.get(it.fontName); fname = (f && (f.name || f.loadedName)) || ""; } catch (e) {}
        const size = Math.round(Math.hypot(it.transform[2], it.transform[3]) * 2) / 2 || 10;
        const x = it.transform[4], y = it.transform[5];
        const link = annots.find((a) => x >= a.rect[0] - 1 && x <= a.rect[2] + 1 && y >= a.rect[1] - 2 && y <= a.rect[3] + 2);
        return { str: it.str, x, y, w: it.width, size, font: fontInfo(fname || (tc.styles[it.fontName] || {}).fontFamily), url: link ? link.url : "" };
      });
      items.sort((a, b) => b.y - a.y || a.x - b.x);
      for (const it of items) {
        const line = lines.length && lines[lines.length - 1].page === pn ? lines[lines.length - 1] : null;
        if (line && Math.abs(line.y - it.y) <= Math.max(2, it.size * 0.45)) line.items.push(it);
        else lines.push({ page: pn, y: it.y, items: [it] });
      }
    }
    if (!lines.length) throw new Error("That PDF has no selectable text (it may be a scan). Upload the Word file instead.");
    for (const l of lines) l.items.sort((a, b) => a.x - b.x);
    const minX = Math.min(...lines.map((l) => l.items[0].x));
    const maxR = Math.max(...lines.map((l) => { const z = l.items[l.items.length - 1]; return z.x + z.w; }));
    const mL = Math.max(18, minX), mR = Math.max(18, pageW - maxR);
    const firstTop = lines[0].y + lines[0].items[0].size;
    const mT = Math.max(18, pageH - firstTop);
    const usable = pageW - mL - mR;
    const tw = (pt) => Math.round(pt * 20);
    const sizes = {};
    lines.forEach((l) => l.items.forEach((it) => { const k = it.font.fam + "|" + it.size; sizes[k] = (sizes[k] || 0) + it.str.length; }));
    const [bodyFam, bodySize] = Object.entries(sizes).sort((a, b) => b[1] - a[1])[0][0].split("|");
    let prev = null, out = "";
    for (const l of lines) {
      const sz = Math.max(...l.items.map((i) => i.size));
      let before = 0;
      if (prev && prev.page === l.page) before = Math.max(0, prev.y - l.y - sz * 1.18);
      const indent = Math.max(0, l.items[0].x - mL);
      let runs = "", hasTab = false, lastEnd = null;
      const groups = [];
      for (const it of l.items) {
        const gap = lastEnd == null ? 0 : it.x - lastEnd;
        const tab = lastEnd != null && gap > it.size * 2.5;
        const space = !tab && lastEnd != null && gap > it.size * 0.15 && !/^\s/.test(it.str) ? " " : "";
        const g = groups[groups.length - 1];
        const key = [it.font.fam, it.font.bold, it.font.italic, it.size, it.url].join("|");
        if (tab) hasTab = true;
        if (g && g.key === key && !tab) g.text += space + it.str;
        else groups.push({ key, it, text: (tab ? "\t" : space) + it.str });
        lastEnd = it.x + it.w;
      }
      for (const g of groups) {
        const f = g.it.font;
        const rPr = `<w:rPr><w:rFonts w:ascii="${xmlEsc(f.fam)}" w:hAnsi="${xmlEsc(f.fam)}" w:cs="${xmlEsc(f.fam)}"/>${f.bold ? "<w:b/>" : ""}${f.italic ? "<w:i/>" : ""}<w:sz w:val="${Math.round(g.it.size * 2)}"/><w:szCs w:val="${Math.round(g.it.size * 2)}"/></w:rPr>`;
        const body = g.text.split("\t").map((s, i) => (i ? "<w:tab/>" : "") + (s ? `<w:t xml:space="preserve">${xmlEsc(s)}</w:t>` : "")).join("");
        let run = `<w:r>${rPr}${body}</w:r>`;
        if (g.it.url) { rels.push(g.it.url); run = `<w:hyperlink r:id="rLink${rels.length}">${run}</w:hyperlink>`; }
        runs += run;
      }
      const center = Math.abs((l.items[0].x + (l.items[l.items.length - 1].x + l.items[l.items.length - 1].w)) / 2 - pageW / 2) < 6 && indent > 30;
      const pPr = `<w:pPr>${hasTab ? `<w:tabs><w:tab w:val="right" w:pos="${tw(usable)}"/></w:tabs>` : ""}<w:spacing w:before="${tw(before)}" w:after="0" w:line="${Math.round(sz * 1.15 * 20)}" w:lineRule="exact"/>${center ? '<w:jc w:val="center"/>' : indent > 1 ? `<w:ind w:left="${tw(indent)}"/>` : ""}</w:pPr>`;
      out += `<w:p>${pPr}${runs}</w:p>`;
      prev = l;
    }
    const docXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="${W}" xmlns:r="${RNS}"><w:body>${out}<w:sectPr><w:pgSz w:w="${tw(pageW)}" w:h="${tw(pageH)}"/><w:pgMar w:top="${tw(mT)}" w:right="${tw(mR)}" w:bottom="${tw(Math.max(36, mT))}" w:left="${tw(mL)}" w:header="720" w:footer="720" w:gutter="0"/></w:sectPr></w:body></w:document>`;
    const zip = new JSZip();
    zip.file("[Content_Types].xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>`);
    zip.file("_rels/.rels", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`);
    zip.file("word/_rels/document.xml.rels", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rStyles" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>${rels.map((u, i) => `<Relationship Id="rLink${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" Target="${xmlEsc(u)}" TargetMode="External"/>`).join("")}</Relationships>`);
    zip.file("word/styles.xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="${W}"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="${xmlEsc(bodyFam)}" w:hAnsi="${xmlEsc(bodyFam)}" w:cs="${xmlEsc(bodyFam)}"/><w:sz w:val="${Math.round(bodySize * 2)}"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="0" w:line="240" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style><w:style w:type="character" w:styleId="Hyperlink"><w:name w:val="Hyperlink"/><w:rPr><w:color w:val="0563C1"/><w:u w:val="single"/></w:rPr></w:style></w:styles>`);
    zip.file("word/document.xml", docXml);
    return zip.generateAsync({ type: "blob", mimeType: DOCX_MIME });
  }

  /* ---------- the AI layout step ---------- */
  function layoutPrompt(t, fixedText) {
    return `You are laying out a rewritten resume inside the candidate's own resume file, so the new resume keeps the original's exact look.

=== TEMPLATE PARAGRAPHS (the candidate's original resume, one line per paragraph) ===
Each line is p<number>, optional [format hints], then its text pieces r<number>«text». Each piece has its own font formatting (bold, italic, size, colour). (link) marks a clickable link. \\t is a tab (often used to push dates to the right edge). \\n is a line break.
${catalog(t)}

=== NEW RESUME TEXT (this is the content to use) ===
${fixedText}

Build the new resume as a list of paragraphs, each copying the formatting of one template paragraph.
Rules:
1. Content and order come from the NEW RESUME TEXT. Include every line of it, in its order. Don't add or drop sections or jobs.
2. For each new line, pick the template paragraph that plays the same role: name, contact line, section heading, summary text, job title line, company / client / location / dates line, bullet, skills line, education line, certification line. Prefer a template paragraph from the same section.
3. Split each line into pieces the same way that template paragraph is split, so bold, normal and italic parts and right-aligned dates land in the same places. Use "\\t" exactly where the template uses a tab between the parts. "r" is the template piece whose formatting a piece copies.
4. Fill gaps from the original: where the new text has a placeholder such as [Mon YYYY], or is missing a date, location, client, email, phone, link, certification year or degree year that the TEMPLATE has for the same item, use the template's value. Leave every other [placeholder] exactly as it is. Never invent anything.
5. Where a new line is identical to a template paragraph (often the name or the contact line with links), return {"keep": <template p number>} so it stays exactly as it was, links included.
6. Keep blank spacer paragraphs wherever the template has them (between sections, between jobs): return {"from": <a blank template p number>, "runs": []}.
7. Drop the bullet character itself ("•", "-", "▪") from the text when the template paragraph is a bullet/list paragraph or its first piece already holds the bullet; otherwise copy the template's bullet character.

Reply with only JSON, no other text:
{"paragraphs": [{"from": 12, "runs": [{"r": 0, "t": "Senior Consultant, Infosys"}, {"r": 1, "t": "\\t"}, {"r": 2, "t": "Jan 2021 – Dec 2022"}]}, {"keep": 1}],
 "filled": ["each gap you filled from the original, one short line each"],
 "open": ["each [placeholder] still left for the candidate to fill"]}`;
  }

  /* ---------- PDF output (browser print → Save as PDF) ---------- */
  function printPdf(previewEl, t) {
    const pgMar = t.sectPr && t.sectPr.getElementsByTagNameNS(W, "pgMar")[0];
    const m = (a) => (pgMar ? (parseInt(pgMar.getAttributeNS(W, a), 10) || 1440) / 20 : 72) + "pt";
    const styles = [...previewEl.querySelectorAll("style")].map((s) => s.outerHTML).join("");
    const pages = [...previewEl.querySelectorAll("section.docx")].map((s) => s.outerHTML).join("");
    const frame = h("iframe", { title: "Print", style: "position:fixed;right:0;bottom:0;width:0;height:0;border:0" });
    document.body.append(frame);
    const d = frame.contentDocument;
    d.open();
    d.write(`<!doctype html><html><head><title>Resume</title>${styles}<style>
      @page { size: auto; margin: ${m("top")} ${m("right")} ${m("bottom")} ${m("left")}; }
      html, body { margin: 0; padding: 0; background: #fff; }
      section.docx { box-shadow: none !important; margin: 0 !important; padding: 0 !important; width: auto !important; min-height: 0 !important; }
      section.docx + section.docx { break-before: page; }
    </style></head><body>${pages}</body></html>`);
    d.close();
    setTimeout(() => { frame.contentWindow.focus(); frame.contentWindow.print(); setTimeout(() => frame.remove(), 60000); }, 500);
  }

  /* ---------- UI ---------- */
  function init({ fixed, role }) {
    const root = document.getElementById("maker");
    if (!root) return;
    const $m = (s) => root.querySelector(s);
    const drop = $m("#maker-drop"), status = $m("#maker-status"), notes = $m("#maker-notes"), preview = $m("#maker-preview");
    const make = $m("#make"), dl = $m("#maker-dl"), docxBtn = $m("#maker-docx"), pdfBtn = $m("#maker-pdf"), pdfHint = $m("#maker-pdf-hint");
    const onClaude = Core.hasRuntime();
    pdfBtn.hidden = onClaude;
    pdfHint.hidden = !onClaude;
    let base = null, result = null, tpl = null, running = false;

    const input = h("input", { type: "file", accept: ".docx,.pdf", hidden: true });
    const pick = h("button", { class: "ghost small", type: "button", text: "Upload base resume (.docx or .pdf)" });
    const label = h("span", { text: "or drop it here. Word (.docx) gives an exact match." });
    drop.append(pick, label, input);
    pick.onclick = () => input.click();
    const take = (f) => {
      if (!f) return;
      if (!/\.(docx|pdf)$/i.test(f.name)) { label.textContent = "Use a .docx or .pdf file."; return; }
      base = f; label.textContent = `Base resume: ${f.name}${/\.pdf$/i.test(f.name) ? " (PDF: close match; a .docx matches exactly)" : ""}`;
      make.disabled = false;
    };
    input.onchange = () => take(input.files[0]);
    drop.addEventListener("dragover", (e) => { e.preventDefault(); drop.classList.add("over"); });
    drop.addEventListener("dragleave", () => drop.classList.remove("over"));
    drop.addEventListener("drop", (e) => { e.preventDefault(); drop.classList.remove("over"); take(e.dataTransfer.files[0]); });

    const say = (txt, err) => { status.textContent = txt; status.classList.toggle("err", !!err); };
    /* Shrink the rendered pages so a full page fits the preview box. */
    const fitPreview = () => {
      const wrap = preview.querySelector(".docx-wrapper"), page = preview.querySelector("section.docx");
      if (!wrap || !page) return;
      wrap.style.zoom = "";
      const scale = Math.min(1, (preview.clientWidth - 30) / page.offsetWidth);
      wrap.style.zoom = String(Math.max(0.3, scale));
    };
    window.addEventListener("resize", fitPreview);
    const fileName = () => {
      const stem = base ? base.name.replace(/\.(docx|pdf)$/i, "") : "resume";
      const r = (role() || "").replace(/[^\w\- ]+/g, " ").trim().split(/\s+/).slice(0, 4).join("-");
      return `${stem}${r ? "-" + r : "-new"}`;
    };

    make.onclick = async () => {
      if (running) return;
      const text = fixed.value.trim();
      if (text.length < 80) { say("Run the panel first, or paste your resume text into “Your fixed resume”.", true); return; }
      if (!base) { say("Upload your base resume first.", true); return; }
      running = true; make.disabled = true; dl.hidden = true; notes.innerHTML = ""; preview.replaceChildren();
      try {
        say("Loading the Word tools…"); await libs();
        let blob = base;
        if (/\.pdf$/i.test(base.name)) { say("Reading the layout of your PDF…"); blob = await pdfToDocx(base); }
        say("Reading your resume's format…");
        tpl = await loadTemplate(blob);
        if (tpl.paras.filter((p) => p.text.trim()).length < 3) throw new Error("Couldn't find text in that resume.");
        say("Placing the new text into your format (about 30–60 seconds)…");
        const res = await Core.ask(layoutPrompt(tpl, text), { json: true });
        const specs = (res && Array.isArray(res.paragraphs) ? res.paragraphs : []).filter((s) => s && (Number.isInteger(s.keep) || Number.isInteger(s.from)));
        if (specs.length < 3) throw { code: "invalid_json" };
        say("Building your Word file…");
        result = await writeDocx(tpl, specs);
        await window.docx.renderAsync(result, preview, null, { inWrapper: true, breakPages: true, ignoreLastRenderedPageBreak: true });
        fitPreview();
        const parts = [];
        if (Array.isArray(res.filled) && res.filled.length) parts.push("### Filled from your base resume\n" + res.filled.map((x) => "- " + x).join("\n"));
        if (Array.isArray(res.open) && res.open.length) parts.push("### Still to fill in (open the .docx and replace these)\n" + res.open.map((x) => "- " + x).join("\n"));
        if (tpl.tables) parts.push("### Note\n- Your base resume uses a table layout. Text inside tables was moved into normal lines; check the result in Word.");
        notes.innerHTML = Core.md(parts.join("\n\n"));
        dl.hidden = false;
        say("Done. Check the preview, then download.");
      } catch (e) {
        say(e && e.code ? Core.errorCopy(e) : (e && e.message) || "Something went wrong. Press Make again.", true);
      } finally { running = false; make.disabled = !base; }
    };
    docxBtn.onclick = async () => {
      if (!result) return;
      try { await Core.saveFile(fileName() + ".docx", result); } catch (e) { say("Couldn't save the file here. Try again, or open this page in a browser.", true); }
    };
    pdfBtn.onclick = () => { if (result && tpl) printPdf(preview, tpl); };
  }
  return { init };
})();
