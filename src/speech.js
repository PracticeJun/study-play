const synth = window.speechSynthesis;

export function say(text) {
  if (!synth) return;
  synth.cancel();
  const line = new SpeechSynthesisUtterance(text);
  line.lang = 'ko-KR';
  line.rate = 0.8;
  const voice = synth.getVoices().find((v) => v.lang.replace('_', '-').startsWith('ko'));
  if (voice) line.voice = voice;
  synth.speak(line);
}

export const hush = () => synth?.cancel();

/** 한국어 소리가 없는 기기면 true. 목록이 늦게 오는 기기가 있어 잠깐 기다린다. */
export async function koreanVoiceMissing() {
  if (!synth) return true;
  if (!synth.getVoices().length) {
    await new Promise((done) => {
      synth.addEventListener('voiceschanged', done, { once: true });
      setTimeout(done, 1500);
    });
  }
  const voices = synth.getVoices();
  // 목록이 비어 있으면 소리가 있는지 알 수 없으니 없다고 단정하지 않는다
  return voices.length > 0 && !voices.some((v) => v.lang.startsWith('ko'));
}
