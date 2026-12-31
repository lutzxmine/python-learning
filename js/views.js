import { isDone, stats, getLast } from './progress.js';
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const lessonsOf = c => c.groups.flatMap(g => g.lessons);
const bar = s => `<div class="bar"><progress max="100" value="${s.percent}" aria-label="Progress"></progress>${s.percent}%</div>`;
const colors = ['--blue', '--purple', '--green'];

const lastOpened = courses => {
  const [, , courseId, lessonId] = (getLast() || '').split('/');
  const course = courses.find(c => c.id === courseId && !c.locked);
  const lesson = course && lessonsOf(course).find(l => l.id === lessonId);
  return lesson ? { course, lesson } : null;
};
const status = (course, last) => {
  const s = stats(lessonsOf(course));
  if (s.total && s.done === s.total) return 'Selesai';
  return s.done || last?.course === course ? 'Sedang dipelajari' : 'Belum dipelajari';
};

export function cards(courses, detailed = false) {
  const last = lastOpened(courses);
  const active = last?.course || courses[0];
  const items = courses.map((c, i) => {
    const s = stats(lessonsOf(c));
    if (c.locked) return `<div class="card locked"><span class="num" style="--c:var(${colors[i]})">${i + 1}</span><b>${c.title}</b><p>🔒 Terkunci sampai Python Dasar kamu kuat</p></div>`;
    return `<a class="card ${c === active ? 'on' : ''}" href="#/materi/${c.id}"><span class="num" style="--c:var(${colors[i]})">${i + 1}</span><span class="go" aria-hidden="true">›</span><b>${c.title}</b><p>${c.groups.length} materi • ${s.total} soal</p>${detailed ? `<p class="desc">${c.description}</p><p>Status: ${status(c, last)}</p>` : ''}${bar(s)}</a>`;
  }).join('');
  const aside = detailed ? '' : '<a class="more" href="#/roadmap">Ikuti urutan materi sesuai course dari Programmer Zaman Now →</a>';
  return `<div class="heading"><h2>📍 Roadmap Pembelajaran</h2>${aside}</div><div class="cards">${items}</div>`;
}

const seconds = time => time.split(':').reduce((total, part) => total * 60 + +part, 0);
const videoLink = (course, lesson) => `<a href="${course.video}?t=${seconds(lesson.time)}" target="_blank" rel="noopener"><u>Video ${lesson.time}</u></a>`;

export function coursePage(course) {
  const rows = lessonsOf(course).map((l, i) => {
    const s = stats([l]);
    const state = !s.total ? 'Belum ada soal' : s.done === s.total ? '✓ Selesai' : 'Belum selesai';
    return `<li class="card"><a href="#/materi/${course.id}/${l.id}"><b>${i + 1}. ${l.title}</b></a><p>${videoLink(course, l)} • ${s.total} soal • ${state}</p>${bar(s)}</li>`;
  }).join('');
  return `<h1>${course.title}</h1><p>${course.description}</p><ul class="lessons">${rows}</ul>`;
}

export function study(course, lessonId, index) {
  const lessons = lessonsOf(course);
  const lesson = lessons.find(l => l.id === lessonId) || lessons[0];
  const n = Math.min(Math.max(index, 0), Math.max(lesson.exercises.length - 1, 0));
  const e = lesson.exercises[n];
  const link = l => {
    const s = stats([l]);
    const icon = s.total && s.done === s.total ? '✓' : l === lesson ? '▶' : '○';
    return `<a href="#/materi/${course.id}/${l.id}" ${l === lesson ? 'aria-current="page"' : ''}>${icon} ${lessons.indexOf(l) + 1}. ${l.title} <small>${l.time}</small></a>`;
  };
  const list = course.groups.map((g, i) => `<details class="group" ${g.lessons.includes(lesson) ? 'open' : ''}><summary>${i + 1}. ${g.title}</summary>${g.lessons.map(link).join('')}</details>`).join('');
  const base = `#/materi/${course.id}`;
  const i = lessons.indexOf(lesson);
  const withWork = lessons.filter(l => l.exercises.length);
  const before = withWork.filter(l => lessons.indexOf(l) < i).at(-1);
  const after = withWork.find(l => lessons.indexOf(l) > i);
  const prev = n > 0 ? `${base}/${lesson.id}/${n - 1}` : before && `${base}/${before.id}/${before.exercises.length - 1}`;
  const next = n < lesson.exercises.length - 1 ? `${base}/${lesson.id}/${n + 1}` : after && `${base}/${after.id}/0`;
  const nav = (href, label, text, rel) => href ? `<a class="arrow" rel="${rel}" href="${href}" aria-label="${label}">${text}</a>` : '';
  const pills = lesson.exercises.map((x, k) => `<a class="arrow" href="${base}/${lesson.id}/${k}" ${k === n ? 'aria-current="true"' : ''} aria-label="Soal ${k + 1}${isDone(x.id) ? ', selesai' : ''}">${isDone(x.id) ? '✓' : k + 1}</a>`).join('');
  const body = e ? `<div class="exercise"><article><div class="pills">${pills}</div><span class="badge">${e.difficulty}</span><h3>${esc(e.title)}</h3><p>${esc(e.description)}</p>
<h4>Tujuan latihan</h4><p>${esc(e.goal)} Konsep: ${e.concepts.map(x => `<code>${esc(x)}</code>`).join(' ')}</p>
<h4>Instruksi</h4><ol>${e.steps.map(x => `<li>${esc(x)}</li>`).join('')}</ol>
<h4>Nama File</h4><code>${e.file}</code><h4>Contoh Input</h4><pre>${esc(e.input)}</pre><h4>Contoh Output</h4><pre>${esc(e.output)}</pre></article>
<aside><details class="panel"><summary>💡 Petunjuk<small>Lihat petunjuk jika mengalami kesulitan.</small></summary><p>${esc(e.hint)}</p></details>
<details class="panel"><summary>&lt;/&gt; Solusi<small>Lihat solusi setelah mencoba sendiri.</small></summary><pre>${esc(e.solution)}</pre><p>${esc(e.explanation)}</p></details>
<button class="btn done" data-done="${e.id}" aria-pressed="${isDone(e.id)}">${isDone(e.id) ? '✓ Selesai (batalkan)' : 'Tandai Selesai'}</button></aside></div>`
    : `<div class="exercise"><p>Belum ada soal untuk materi ini. ${videoLink(course, lesson)} </p></div>`;
  return `<div class="study"><section class="panel list"><h2>Daftar Materi</h2>${list}</section><section class="panel"><div class="crumb"><span><a href="#/">⌂</a> <a href="${base}">${course.title}</a> › ${lesson.title} ${videoLink(course, lesson)}</span><span>${e ? `Soal ${n + 1} dari ${lesson.exercises.length}` : ''}${nav(prev, 'Soal sebelumnya', '‹', 'prev')}${nav(next, 'Soal berikutnya', '›', 'next')}</span></div>${body}</section></div>`;
}

export function home(courses) {
  const last = lastOpened(courses);
  const all = courses.filter(c => !c.locked).flatMap(lessonsOf);
  const s = stats(all);
  const course = last?.course || courses[0];
  const lessonId = last?.lesson.id || 'hello';
  const facts = [['Total materi', all.length], ['Total latihan tersedia', s.total], ['Progress belajar', `${s.percent}%`], ['Terakhir dipelajari', last ? last.lesson.title : 'Belum ada']];
  return `<section class="panel hero"><small>SELAMAT DATANG DI</small><h1>Python <span>Learning</span></h1><p>Tempat belajar Python dari dasar sampai mahir, dengan latihan yang terstruktur.</p><a class="btn" href="${last ? getLast() : '#/materi/dasar/hello'}">▶ ${last ? 'Lanjutkan' : 'Mulai'} Belajar</a></section>
<dl class="facts">${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>${cards(courses)}${study(course, lessonId, 0)}`;
}

export const progressPage = courses => `<h1>Progress</h1>${courses.filter(c => !c.locked).map(c => {
  const s = stats(lessonsOf(c));
  return `<section class="card"><h2>${c.title}</h2><p>${s.done} selesai, ${s.total - s.done} belum</p>${bar(s)}${lessonsOf(c).filter(l => l.exercises.length).map(l => `<p>${l.title}</p>${bar(stats([l]))}`).join('')}</section>`;
}).join('')}`;

export const settings = () => `<h1>Pengaturan</h1><p>Python Learning: latihan pribadi mengikuti course Programmer Zaman Now. Tema diganti lewat tombol bulan.</p><button class="btn" id="reset">Reset progress</button>`;
