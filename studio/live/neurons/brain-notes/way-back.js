// The way back: every step into the brain is a step in the browser's history, so its back button and the back gesture work.
// steps[k] = { topic, path, at }: the island, and the notes one came through; the last one is open, at that heading.
/** quiet: the brain sleeps or is on its way in or out; a step of the browser then waits until it stands */
export function createWay({ apply, quiet = () => false }) {
  const same = (a, b) => a.topic === b.topic && a.at === b.at && a.path.length === b.path.length && a.path.every((v, i) => v === b.path[i])
  let steps = [{ topic: -1, path: [] }], at = 0, busy = 0, late = false; const line = [], wait = []
  try { history.replaceState({ brain: 0 }, "") } catch {}
  /** history.go answers later: whatever comes in between waits for its turn */
  const run = () => { while (!busy && line.length) line.shift()(); if (!busy) while (wait.length) wait.shift()() }, todo = (f) => { line.push(f); run() }
  addEventListener("popstate", (e) => { if (busy) { clearTimeout(busy); busy = 0; return run() } const k = e.state?.brain ?? 0; if (!steps[k] || k === at) return; at = k; if (quiet()) late = true; else apply(steps[k]) })
  return {
    /** once the brain stands: catches up with a step that came too early */
    settle() { if (late) { late = false; apply(steps[at]) } },
    /** when the browser has gone every step it was asked to */
    done: () => new Promise((ok) => (busy || line.length ? wait.push(ok) : ok())),
    get now() { return steps[at] }, get depth() { return at },
    /** one step in */
    into(v) { if (same(v, steps[at])) return; steps.length = ++at; steps.push(v); const k = at; todo(() => history.pushState({ brain: k }, "")) },
    /** one or more steps out: takes the entries back that led in */
    up(v) { if (same(v, steps[at])) return; let k = at - 1; while (k >= 0 && !same(steps[k], v)) k--; if (k < 0) { steps[at] = v; return } const n = k - at; at = k; todo(() => { busy = setTimeout(() => { busy = 0; run() }, 600); history.go(n) }) },
  }
}
