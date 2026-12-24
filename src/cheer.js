import { h } from './dom.js';

export const effects = { sound: true };
const PRAISE = ['잘했어요!', '멋져요!', '최고예요!', '대단해요!', '해냈어요!'];
let audio = null;
let layer = null;

function speaker() {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!effects.sound || !Audio) return null;
  if (!audio) audio = new Audio();
  if (audio.state === 'suspended') audio.resume();
  return audio;
}

/** 별 하나에 "딩" 한 번 */
function ding(times) {
  const a = speaker();
  if (!a) return;
  for (let i = 0; i < times; i++) {
    const at = a.currentTime + i * 0.13;
    const tone = a.createOscillator(), volume = a.createGain();
    tone.frequency.value = [880, 1174.7][i % 2];
    volume.gain.setValueAtTime(0.18, at);
    volume.gain.exponentialRampToValueAtTime(0.001, at + 0.35);
    tone.connect(volume).connect(a.destination);
    tone.start(at); tone.stop(at + 0.36);
  }
}

/** 보스가 맞을 때 나는 낮은 "쿵" */
function thud() {
  const a = speaker();
  if (!a) return;
  const tone = a.createOscillator(), volume = a.createGain(), at = a.currentTime;
  tone.type = 'triangle';
  tone.frequency.setValueAtTime(210, at);
  tone.frequency.exponentialRampToValueAtTime(55, at + 0.22);
  volume.gain.setValueAtTime(0.5, at);
  volume.gain.exponentialRampToValueAtTime(0.001, at + 0.3);
  tone.connect(volume).connect(a.destination);
  tone.start(at); tone.stop(at + 0.31);
}

/** 짧은 잡음을 겹쳐 만든 손뼉 소리. 소리 파일이 필요 없다. */
function claps(count, seconds) {
  const a = speaker();
  if (!a) return;
  const noise = a.createBuffer(1, Math.round(a.sampleRate * 0.04), a.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (data.length / 6));
  for (let i = 0; i < count; i++) {
    const hand = a.createBufferSource(), tone = a.createBiquadFilter(), volume = a.createGain();
    const when = Math.random();
    hand.buffer = noise;
    tone.type = 'bandpass';
    tone.frequency.value = 900 + Math.random() * 1300;
    volume.gain.value = (0.25 + Math.random() * 0.35) * (1 - when * 0.6);
    hand.connect(tone).connect(volume).connect(a.destination);
    hand.start(a.currentTime + when * seconds);
  }
}

function burst(count, pics) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  for (let i = 0; i < count; i++) {
    const bit = h('span', { class: 'emoji bit' }, pics[i % pics.length]);
    const angle = Math.PI * (1.1 + 0.8 * Math.random()); // 위쪽으로 퍼진다
    const far = Math.min(innerWidth, innerHeight) * (0.25 + Math.random() * 0.4);
    const dx = Math.cos(angle) * far, dy = Math.sin(angle) * far, turn = Math.random() * 240 - 120;
    layer.append(bit);
    bit.animate([
      { transform: 'translate(-50%, -50%) scale(.4)', opacity: 1 },
      { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) rotate(${turn}deg) scale(1.1)`, opacity: 1, offset: 0.55, easing: 'ease-in' },
      { transform: `translate(calc(-50% + ${dx * 1.15}px), calc(-50% + ${dy + far}px)) rotate(${turn * 2}deg) scale(1)`, opacity: 0 },
    ], { duration: 1100 + Math.random() * 600, easing: 'ease-out', fill: 'forwards' });
    // 화면이 가려져 움직임이 멈춰도 쌓이지 않도록 시간으로 치운다
    setTimeout(() => bit.remove(), 1800);
  }
}

function praise() {
  const text = PRAISE[Math.floor(Math.random() * PRAISE.length)];
  const el = h('p', { class: 'praise pop' }, h('span', { class: 'emoji' }, '👏'), ' ' + text);
  layer.querySelector('.praise')?.remove();
  layer.append(el);
  setTimeout(() => el.remove(), 1300);
}

/** size: small 한 단계, hit 보스 한 방, pop 놀이에서 하나, big 낱말 하나, finale 한 판 */
export function cheer(size, stars = 1) {
  if (!layer) document.body.append(layer = h('div', { class: 'cheer', role: 'status' }));
  if (size === 'small') { ding(stars); burst(stars * 3, ['⭐']); return; }
  if (size === 'hit') { thud(); ding(stars); burst(stars * 4, ['⭐', '💥']); return; }
  if (size === 'pop') { claps(1, 0); ding(1); burst(5, ['⭐']); return; }
  if (size === 'big') { ding(stars); claps(14, 0.8); burst(14, ['⭐', '👏', '🎉']); praise(); return; }
  claps(90, 2.4); burst(34, ['👏', '⭐', '🎉', '🎈']);
}
