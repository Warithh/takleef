// Runs the page's own script against a stub DOM. Usage: node --test
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
const script = html.match(/<script>([\s\S]*)<\/script>/)[1];
const MONDAY = "2026-11-23";
const TUESDAY = "2026-11-24";
const FRIDAY = "2026-11-27";

function element() {
  return {
    value: "", textContent: "", innerHTML: "", hidden: false, options: [], style: {}, dataset: {},
    classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
    addEventListener() {}, setAttribute() {}, getAttribute: () => null, focus() {}, select() {},
    querySelector: () => element(), querySelectorAll: () => [], closest: () => null
  };
}

function boot(stored = {}) {
  const store = { ...stored };
  const elements = new Map();
  const byId = (id) => {
    if (!elements.has(id)) {
      const el = element();
      for (const name of ["person", "site", "name", "rest"]) el[name] = element();
      elements.set(id, el);
    }
    return elements.get(id);
  };
  const window = { addEventListener() {}, scrollTo() {} };
  vm.runInNewContext(script, {
    window, console, setTimeout, clearTimeout,
    localStorage: { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); } },
    document: {
      getElementById: byId, querySelector: () => element(), querySelectorAll: () => [],
      addEventListener() {}, documentElement: element(), body: element(), fonts: { ready: Promise.resolve() }
    },
    navigator: {}
  });
  return { app: window.takleef, store };
}

test("weekday follows the calendar", () => {
  const { app } = boot();
  assert.equal(app.weekdayId(MONDAY), "mon");
  assert.equal(app.weekdayId(FRIDAY), "fri");
});

test("Friday-only points open on Friday alone", () => {
  const { app } = boot();
  assert.equal(app.classify(MONDAY).openSites.some((s) => s.fridayOnly), false);
  assert.equal(app.classify(FRIDAY).openSites.some((s) => s.fridayOnly), true);
});

test("members on their rest day stay out of the schedule", () => {
  const { app } = boot();
  const view = app.classify(TUESDAY);
  const working = [...view.bySite.values()].flat().map((row) => row.person.id);
  assert.ok(view.rest.length > 0);
  assert.ok(view.rest.every((p) => p.rest === "tue" && !working.includes(p.id)));
});

test("a member with a fixed task keeps the same point when a day is redistributed", () => {
  const { app } = boot();
  app.redistributeDay(MONDAY);
  const fixed = app.seed().fixedPosts[0];
  assert.ok(app.classify(MONDAY).bySite.get(fixed.siteId).some((r) => r.person.id === fixed.personId));
});

test("the report carries the day and its members", () => {
  const { app } = boot();
  const report = app.buildReport(MONDAY);
  assert.match(report, /جدول العمل اليومي/);
  assert.match(report, /2026\/11\/23/);
  assert.match(report, /عضو 24/);
});

test("data saved by earlier releases is migrated, not lost", () => {
  const old = boot().app.seed();
  old.people[0].name = "Sample Member";
  old.people[1].name = "منتسب 2";
  old.daily = { [MONDAY]: { p1: { siteId: "s8", zoneId: "" } } };
  const { store } = boot({ "khadam-morning-unit-v4": JSON.stringify(old) });
  const saved = JSON.parse(store["takleef-v1"]);
  assert.equal(saved.people[0].name, "Sample Member");
  assert.equal(saved.people[1].name, "عضو 2");
  assert.equal(saved.daily[MONDAY].p1.siteId, "s8");
});

test("import accepts an exported file and rejects anything else", () => {
  const { app } = boot();
  assert.equal(app.importPlanObject({ version: 1, data: app.seed() }).people.length, 32);
  assert.throws(() => app.importPlanObject({ hello: 1 }));
});
