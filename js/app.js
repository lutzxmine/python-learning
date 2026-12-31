import * as view from './views.js';
import { toggleDone, setLast, reset } from './progress.js';

const app = document.querySelector('#app');
const root = document.documentElement;
try { root.dataset.theme = localStorage.getItem('python-learning:theme') || 'dark'; } catch {}

const load = name => fetch(`data/${name}.json`).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); });

try {
  const courses = await Promise.all(['python-basics', 'python-modules', 'python-oop'].map(load));
  const render = () => {
    const [, page = '', courseId, lessonId, index = 0] = location.hash.split('/');
    const course = courses.find(c => c.id === courseId && !c.locked);
    if (page === 'materi' && course && !lessonId) app.innerHTML = view.coursePage(course);
    else if (page === 'materi' && course) { setLast(location.hash); app.innerHTML = view.study(course, lessonId, +index || 0); }
    else if (page === 'roadmap') app.innerHTML = view.cards(courses, true);
    else if (page === 'progress') app.innerHTML = view.progressPage(courses);
    else if (page === 'pengaturan') app.innerHTML = view.settings();
    else app.innerHTML = view.home(courses);
    document.querySelectorAll('nav a').forEach(a => a.toggleAttribute('aria-current', a.hash === `#/${page}` || (page === 'materi' && a.hash === '#/roadmap')));
  };
  app.addEventListener('click', ev => {
    const done = ev.target.closest('[data-done]');
    if (done) {
      const open = [...app.querySelectorAll('details')].map(d => d.open);
      toggleDone(done.dataset.done); render();
      app.querySelectorAll('details').forEach((d, i) => { d.open = open[i]; });
      app.querySelector('[data-done]')?.focus();
    }
    if (ev.target.id === 'reset' && confirm('Hapus semua progress belajar?')) { reset(); render(); }
  });
  addEventListener('hashchange', () => { render(); scrollTo(0, 0); });
  render();
} catch (error) {
  app.textContent = 'Data gagal dimuat. Jalankan lewat local server: python -m http.server 8000';
  console.error(error);
}

document.querySelector('#theme').addEventListener('click', () => {
  root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light';
  try { localStorage.setItem('python-learning:theme', root.dataset.theme); } catch {}
});
