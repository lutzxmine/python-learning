const KEY = 'python-learning:v1';
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
let state = read();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {} };
export const isDone = id => Boolean(state.done?.[id]);
export function toggleDone(id) { state.done = { ...state.done, [id]: !isDone(id) }; save(); }
export const getLast = () => state.last;
export function setLast(path) { state.last = path; save(); }
export function reset() { state = {}; save(); }
export function stats(lessons) {
  const all = lessons.flatMap(l => l.exercises);
  const done = all.filter(e => isDone(e.id)).length;
  return { done, total: all.length, percent: all.length ? Math.round(done / all.length * 100) : 0 };
}
