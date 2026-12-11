import { mountScrollScene, createFrameSequence, createVideoScrubber } from '../../src/scroll-scenes.js';
import { CLIP_LENGTH, chapters, chapterAtProgress } from './timeline.js';

const field = document.querySelector('.field');
for (let i = 0; i < 110; i += 1) {
  const star = document.createElement('i');
  const size = `${0.8 + i % 4 * 0.6}px`;
  Object.assign(star.style, {
    left: `${i * 37.71 % 100}%`,
    top: `${i * 23.13 % 100}%`,
    width: size,
    height: size,
    opacity: 0.2 + i % 5 * 0.15,
    animationDelay: `-${i % 7}s`,
  });
  field.append(star);
}

const translations = {
  pt: {
    studyTag: "RB MOTION / SCROLL SCENES",
    studyTitle: "Como a cena responde à rolagem",
    studyText: "A posição da página escolhe o quadro do vídeo. Role para cima para voltar no tempo ou use as quatro etapas para ir direto a uma peça.",
    restart: "Voltar à montagem ↑",
    repository: "Código no GitHub ↗",
    index: "ESTUDO DE INTERFACE · 02",
    eyebrow: "RAFAEL BOURIM / RB MOTION",
    intro: "Um mini-PC visto de dentro. Role para separar as peças.",
    language: "Idioma",
    section: "Exploração do mini-PC",
    steps: "Etapas da demonstração",
    poster: "Mini-PC RB Core, em vista de produto",
    video: "Vista explodida animada do mini-PC",
    motion: "Vídeo guiado pela rolagem",
    stills: "Vistas do produto"
  },
  en: {
    studyTag: "RB MOTION / SCROLL SCENES",
    studyTitle: "How the scene follows your scroll",
    studyText: "Your scroll position selects the video frame. Scroll back up to rewind, or use the four chapters to jump straight to a part.",
    restart: "Back to the assembled view ↑",
    repository: "Source on GitHub ↗",
    index: "INTERFACE STUDY · 02",
    eyebrow: "RAFAEL BOURIM / RB MOTION",
    intro: "A mini PC, seen from the inside. Scroll to separate the parts.",
    language: "Language",
    section: "Mini PC exploration",
    steps: "Demo chapters",
    poster: "RB Core mini PC, product view",
    video: "Animated exploded view of the mini PC",
    motion: "Scroll-driven film",
    stills: "Product views"
  }
};
const select = selector => document.querySelector(selector);
const section = select('.scene');
const stage = select('.stage');
const image = select('#frame');
const video = select('#clip');
const buttons = [...document.querySelectorAll('.steps button')];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const languageKey = 'rb-core-language';
const stills = createFrameSequence({ image, frames: ["media/assembled.jpg", "media/rear.jpg", "media/cooling.jpg", "media/board.jpg"] });
let scrubber;
let clipUrl;
let loading = false;
let failed = false;
let lastProgress = 0;
let shownChapter = -1;
let chapterTransition;
let introTransition;
const chapterCopy = select('.chapter-row > div');
const introCopy = select('[data-label="intro"]');
function soften(node, previous, rise = 3) {
  previous?.cancel();
  return reduced.matches || !node.animate ? undefined : node.animate(
    [{ opacity: .66, transform: `translateY(${rise}px)` }, { opacity: 1, transform: 'translateY(0)' }],
    { duration: 175, easing: 'cubic-bezier(.2,.65,.3,1)' }
  );
}
let language = 'en';
const languageButtons = [...document.querySelectorAll('[data-language]')];
function changeLanguage(next) {
  if (next === language) return;
  language = next;
  document.documentElement.lang = next === 'pt' ? 'pt-BR' : 'en';
  document.title = next === 'pt' ? 'RB Core — Por dentro do mini-PC' : 'RB Core — Inside the mini PC';
  const labels = translations[next];
  document.querySelectorAll('[data-label]').forEach(node => { node.textContent = labels[node.dataset.label]; });
  select('.mast .language').setAttribute('aria-label', labels.language);
  section.setAttribute('aria-label', labels.section);
  select('.steps').setAttribute('aria-label', labels.steps);
  image.alt = labels.poster;
  video.setAttribute('aria-label', labels.video);
  select('#mode').textContent = scrubber && !reduced.matches ? labels.motion : labels.stills;
  languageButtons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.language === next)));
  buttons.forEach((button, i) => button.setAttribute('aria-label', next === 'pt' ? chapters[i].title : chapters[i].enTitle));
  const chapter = shownChapter;
  shownChapter = -1;
  update(lastProgress, Math.max(0, chapter));
  introTransition = soften(introCopy, introTransition, 1);
  chapterTransition = soften(chapterCopy, chapterTransition, 1);
}
languageButtons.forEach(button => button.addEventListener('click', () => {
  changeLanguage(button.dataset.language);
  try { localStorage.setItem(languageKey, language); } catch {}
}));

function update(progress, chapter = chapterAtProgress(progress)) {
  lastProgress = progress;
  if (chapter !== shownChapter) {
    if (shownChapter !== -1) chapterTransition = soften(chapterCopy, chapterTransition);
    shownChapter = chapter;
    select('#count').textContent = `0${chapter + 1} / 04`;
    select('#chapter').textContent = language === 'pt' ? chapters[chapter].title : chapters[chapter].enTitle;
    select('#copy').textContent = language === 'pt' ? chapters[chapter].copy : chapters[chapter].enCopy;
    buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === chapter)));
  }
  if (scrubber && !reduced.matches) scrubber.render(progress);
  else stills.render(chapter / (chapters.length - 1));
}

const scene = mountScrollScene({ section, stage, renderer: { render: update, reset: () => update(0) } });
buttons.forEach((button, index) => button.addEventListener('click', () => {
  const progress = chapters[index].focus / CLIP_LENGTH;
  if (reduced.matches) { update(progress, index); return; }
  const distance = section.offsetHeight - stage.offsetHeight;
  window.scrollTo({ top: Math.round(section.getBoundingClientRect().top + scrollY + progress * distance), behavior: 'smooth' });
}));

function displayMedia() {
  const playing = Boolean(scrubber && !reduced.matches);
  video.hidden = !playing;
  image.hidden = playing;
  select('#mode').textContent = playing ? translations[language].motion : translations[language].stills;
  update(lastProgress);
}

function useStills() {
  failed = true;
  scrubber?.destroy();
  scrubber = undefined;
  displayMedia();
}

async function loadClip() {
  if (reduced.matches || loading || scrubber || failed) return;
  loading = true;
  const sources = [
    { type: 'video/mp4; codecs="avc1.64001f"', url: "media/rb-core.mp4" },
    { type: 'video/webm; codecs="vp9"', url: "media/rb-core.webm" },
  ];
  const source = sources.find(({ type }) => video.canPlayType(type));
  if (!source) { useStills(); return; }
  try {
    let videoUrl = source.url;
    // Bundled media uses a Blob URL so browsers can seek when opened from disk.
    if (videoUrl.startsWith('data:')) {
      const response = await fetch(videoUrl);
      if (!response.ok) throw new Error('Media file unavailable');
      clipUrl = URL.createObjectURL(await response.blob());
      videoUrl = clipUrl;
    }
    video.addEventListener('loadeddata', () => {
      scrubber = createVideoScrubber({ video, onError: useStills });
      displayMedia();
      scene.refresh();
    }, { once: true });
    video.addEventListener('error', useStills, { once: true });
    video.src = videoUrl;
    video.load();
  } catch {
    useStills();
  }
}

reduced.addEventListener('change', () => { displayMedia(); loadClip(); });
window.addEventListener('pagehide', event => { if (!event.persisted && clipUrl) URL.revokeObjectURL(clipUrl); });
try {
  if (localStorage.getItem(languageKey) === 'pt') changeLanguage('pt');
} catch {}
loadClip();

select('#restart').addEventListener('click', event => {
  event.preventDefault();
  const main = select('#main');
  main.tabIndex = -1;
  main.focus({ preventScroll: true });
  if (reduced.matches) update(0, 0);
  window.scrollTo({ top: section.getBoundingClientRect().top + scrollY, behavior: reduced.matches ? 'instant' : 'smooth' });
});
