import fs from "fs";
import vm from "vm";
import path from "path";
import { fileURLToPath } from "url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const script = html.match(/<script>([\s\S]*)<\/script>/)[1];

const store = {};
const els = new Map();
function el(id) {
  if (!els.has(id)) {
    els.set(id, {
      id,
      value: "",
      textContent: "",
      innerHTML: "",
      hidden: true,
      className: "",
      classList: {
        _c: new Set(),
        toggle(n, on) {
          if (on) this._c.add(n); else this._c.delete(n);
          this.host.className = [...this._c].join(" ");
        },
        add(n) { this._c.add(n); },
        remove(n) { this._c.delete(n); },
        contains(n) { return this._c.has(n); }
      },
      style: {},
      dataset: {},
      options: [],
      checked: false,
      selectionStart: 0,
      focus() {},
      select() {},
      setAttribute() {},
      getAttribute() { return null; },
      querySelector() { return null; },
      querySelectorAll() { return []; },
      addEventListener() {},
      reset() {},
      closest() { return null; }
    });
    els.get(id).classList.host = els.get(id);
  }
  return els.get(id);
}

const listeners = [];
const sandbox = {
  console,
  localStorage: {
    getItem(k) { return store[k] ?? null; },
    setItem(k, v) { store[k] = String(v); },
    removeItem(k) { delete store[k]; }
  },
  document: {
    getElementById: (id) => el(id),
    querySelectorAll: () => [],
    querySelector: () => null,
    fonts: { ready: Promise.resolve() },
    addEventListener(type, fn) { listeners.push([type, fn]); }
  },
  window: {
    addEventListener() {},
    scrollTo() {},
    __khadam: null,
    showTab: null
  },
  navigator: { clipboard: { writeText: async () => {} } },
  setTimeout,
  clearTimeout,
  JSON,
  Date,
  Math,
  String,
  Number,
  Array,
  Object,
  Map,
  Set,
  Promise,
  Error
};
sandbox.window = Object.assign(sandbox.window, { localStorage: sandbox.localStorage });
sandbox.self = sandbox.window;

el("work-date").value = "2026-11-23"; // Monday
el("panel-plan").classList.add("on");
["panel-people", "panel-sites", "panel-settings"].forEach((id) => el(id));
["report", "report-note", "copy-msg", "day-label", "stats", "board", "people-list", "sites-list", "fixed-list", "add-error", "site-error", "fixed-error", "fixed-ok", "people-filter", "nav", "add-person", "add-site", "add-fixed", "copy-report", "rebuild-report", "reset-data"].forEach((id) => el(id));

let threw = null;
try {
  vm.runInNewContext(script, sandbox, { timeout: 5000 });
} catch (err) {
  threw = err;
}

const api = sandbox.window.__khadam;
const findings = [];

findings.push({ k: "script_throws", v: threw ? String(threw) : null });
findings.push({ k: "api", v: !!api });
findings.push({ k: "size_kb", v: Math.round(Buffer.byteLength(html) / 1024) });
findings.push({ k: "lines", v: html.split(/\n/).length });

if (api) {
  const seed = api.seed();
  findings.push({ k: "seed_people", v: seed.people.length });
  findings.push({ k: "seed_sites", v: seed.sites.length });
  findings.push({ k: "seed_fixed", v: seed.fixedPosts.length });

  // inject seed into localStorage-less path by using classify via weekday
  const mon = api.classify("2026-11-23"); // needs live state from page load=seed
  findings.push({ k: "mon_day", v: mon.day });
  findings.push({ k: "mon_working_sites", v: [...mon.bySite.values()].filter((r) => r.length).length });
  findings.push({ k: "mon_rest", v: mon.rest.length });
  findings.push({ k: "mon_waiting", v: mon.waiting.length });
  findings.push({ k: "fri_sites_open", v: api.classify("2026-11-27").openSites.length });
  findings.push({ k: "thu_sites_open", v: api.classify("2026-11-26").openSites.length });

  const washer = seed.people.find((p) => p.name === "منتسب 24");
  findings.push({ k: "washer_fixed_seed", v: !!seed.fixedPosts.find((f) => f.personId === washer?.id) });

  const report = api.buildReport("2026-11-23");
  findings.push({ k: "report_has_bismillah", v: report.includes("بسم الله") });
  findings.push({ k: "report_has_fixed", v: report.includes("منتسب 24") });
  findings.push({ k: "weekday_mon", v: api.weekdayId("2026-11-23") });
  findings.push({ k: "weekday_fri", v: api.weekdayId("2026-11-27") });

  // friday-only closed midweek
  const thu = api.classify("2026-11-26");
  const friOnlyIds = seed.sites.filter((s) => s.fridayOnly).map((s) => s.id);
  const openThu = new Set(thu.openSites.map((s) => s.id));
  findings.push({ k: "fri_only_closed_thu", v: friOnlyIds.every((id) => !openThu.has(id)) });
}

// CSS / structure smells
findings.push({ k: "fixed_layers", v: (html.match(/position:\s*fixed/g) || []).length });
findings.push({ k: "uses_has", v: html.includes(":has(") });
findings.push({ k: "no_tests_in_repo", v: !fs.existsSync(path.join(root, "test")) && !fs.existsSync(path.join(root, "tests")) });
findings.push({ k: "single_file", v: fs.readdirSync(root).filter((f) => f.endsWith(".html")).length === 1 });

console.log(JSON.stringify(findings, null, 2));
