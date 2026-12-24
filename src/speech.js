const synth = window.speechSynthesis;
const CODE = { ko: 'ko-KR', en: 'en-US' };
const isLang = (voice, lang) => voice.lang.toLowerCase().startsWith(lang);

export function say(text, lang = 'ko') {
  if (!synth) return;
  synth.cancel();
  const line = new SpeechSynthesisUtterance(text);
  line.lang = CODE[lang];
  line.rate = 0.8;
  const voices = synth.getVoices().filter((v) => isLang(v, lang));
  const voice = voices.find((v) => v.lang.replace('_', '-') === CODE[lang]) ?? voices[0];
  if (voice) line.voice = voice;
  synth.speak(line);
}

export const hush = () => synth?.cancel();

/** 그 언어의 소리가 없는 기기면 true. 목록이 늦게 오는 기기가 있어 잠깐 기다린다. */
export async function voiceMissing(lang) {
  if (!synth) return true;
  if (!synth.getVoices().length) {
    await new Promise((done) => {
      synth.addEventListener('voiceschanged', done, { once: true });
      setTimeout(done, 1500);
    });
  }
  const voices = synth.getVoices();
  // 목록이 비어 있으면 소리가 있는지 알 수 없으니 없다고 단정하지 않는다
  return voices.length > 0 && !voices.some((v) => isLang(v, lang));
}
