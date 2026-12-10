'use strict';
const config = window.CARD_CONFIG;
const $ = (id) => document.getElementById(id);
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const music = $('music');
// Небольшой наклон каждой буквы создаёт ощущение надписи, вылепленной вручную.
function clayLetters(element) {
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  for (const node of nodes) {
    const fragment = document.createDocumentFragment();
    for (const character of node.textContent) {
      if (/\s/.test(character)) { fragment.append(character); continue; }
      const letter = document.createElement('span');
      letter.className = 'clay-letter';
      letter.textContent = character;
      fragment.append(letter);
    }
    node.replaceWith(fragment);
  }
}
clayLetters(document.querySelector('h1'));
let current = 0;
let opened = false;
let paused = reducedMotion;
let timer;
let soundBusy = false;
const photos = config.slides.map((slide, index) => {
  const img = new Image();
  img.alt = slide.imageAlt;
  img.addEventListener('error', () => { img.hidden = true; });
  img.src = slide.image;
  $('photos').append(img);
  const dot = document.createElement('button');
  dot.type = 'button';
  dot.setAttribute('aria-label', `Страница ${index + 1}: ${slide.title}`);
  dot.addEventListener('click', () => showSlide(index));
  $('dots').append(dot);
  return img;
});
function schedule() {
  clearTimeout(timer);
  if (opened && !paused && !document.hidden && current < config.slides.length - 1) {
    timer = setTimeout(() => showSlide(current + 1), config.slideDuration);
  }
}
function showSlide(index) {
  current = Math.max(0, Math.min(index, config.slides.length - 1));
  const slide = config.slides[current];
  $('chapter').textContent = slide.chapter;
  $('title').textContent = slide.title;
  $('message').textContent = slide.text;
  $('signature').textContent = slide.signature;
  photos.forEach((img, i) => {
    img.classList.toggle('active', i === current);
    img.setAttribute('aria-hidden', String(i !== current));
  });
  Array.from($('dots').children).forEach((dot, i) => dot.setAttribute('aria-current', String(i === current)));
  $('previous').disabled = current === 0;
  $('next').disabled = current === config.slides.length - 1;
  $('pause').disabled = current === config.slides.length - 1;
  $('pause').textContent = paused ? 'Продолжить' : 'Пауза';
  $('pause').setAttribute('aria-pressed', String(paused));
  $('replay').hidden = current !== config.slides.length - 1;
  schedule();
}
function updateSound() {
  const playing = !music.paused;
  $('sound').textContent = playing ? 'Выключить музыку' : 'Включить музыку';
  $('sound').setAttribute('aria-pressed', String(playing));
}
async function playMusic() {
  if (soundBusy) return;
  soundBusy = true;
  try {
    if (!music.getAttribute('src')) music.src = config.music;
    await music.play();
    $('audio-status').textContent = '';
  } catch (error) {
    $('audio-status').textContent = error.name === 'NotAllowedError'
      ? 'Нажми «Включить музыку», чтобы добавить немного волшебства.'
      : 'Музыка пока недоступна, но поздравление можно читать без неё.';
  } finally {
    soundBusy = false;
    updateSound();
  }
}
music.volume = Math.max(0, Math.min(1, config.volume));
music.addEventListener('play', updateSound);
music.addEventListener('pause', updateSound);
music.addEventListener('error', () => {
  $('audio-status').textContent = 'Музыка пока недоступна, но поздравление можно читать без неё.';
  updateSound();
});
$('open').addEventListener('click', () => {
  opened = true;
  $('welcome').hidden = true;
  $('card').hidden = false;
  $('sound').hidden = false;
  showSlide(0);
  $('title').focus({ preventScroll: true });
  // Запускаем звук непосредственно в обработчике нажатия: это важно для телефонов.
  playMusic();
});
$('sound').addEventListener('click', () => music.paused ? playMusic() : music.pause());
$('previous').addEventListener('click', () => showSlide(current - 1));
$('next').addEventListener('click', () => showSlide(current + 1));
$('pause').addEventListener('click', () => { paused = !paused; showSlide(current); });
$('replay').addEventListener('click', () => { showSlide(0); $('title').focus({ preventScroll: true }); });
document.addEventListener('visibilitychange', schedule);
if (!reducedMotion) {
  for (let i = 0; i < 45; i++) {
    const flake = document.createElement('i');
    flake.className = 'flake';
    flake.style.left = `${Math.random() * 100}%`;
    flake.style.animationDuration = `${9 + Math.random() * 15}s`;
    flake.style.animationDelay = `${-Math.random() * 24}s`;
    flake.style.opacity = String(.15 + Math.random() * .5);
    $('open').ownerDocument.querySelector('.snow').append(flake);
  }
}
