'use client';

import { useEffect, useMemo, useState } from 'react';

/**
 * Reads text aloud with the browser's own speech engine (Web Speech API). No
 * server, no key, and it works offline once the voice is installed on the device.
 * The browser does not hand back an audio file, so there is no download here and
 * the page says so instead of pretending otherwise.
 */
export default function TextToSpeech() {
  const [text, setText] = useState('Namaste. Ye NaukriQ ka text to speech tool hai. Yahan likha hua aapka browser khud padh kar sunata hai.');
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [voiceName, setVoiceName] = useState('');
  const [rate, setRate] = useState(1);
  const [pitch, setPitch] = useState(1);
  const [speaking, setSpeaking] = useState(false);
  const [supported, setSupported] = useState(true);

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setSupported(false);
      return;
    }
    const load = () => {
      const v = window.speechSynthesis.getVoices();
      if (v.length) {
        setVoices(v);
        setVoiceName((cur) => cur || v.find((x) => x.lang.startsWith('hi'))?.name || v[0].name);
      }
    };
    load();
    window.speechSynthesis.onvoiceschanged = load;
    return () => {
      window.speechSynthesis.onvoiceschanged = null;
      window.speechSynthesis.cancel();
    };
  }, []);

  const grouped = useMemo(() => {
    const indian = voices.filter((v) => v.lang === 'hi-IN' || v.lang === 'en-IN');
    const rest = voices.filter((v) => !indian.includes(v));
    return { indian, rest };
  }, [voices]);

  const speak = () => {
    if (!supported) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    const v = voices.find((x) => x.name === voiceName);
    if (v) u.voice = v;
    u.rate = rate;
    u.pitch = pitch;
    u.onend = () => setSpeaking(false);
    u.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(u);
  };

  const stop = () => {
    window.speechSynthesis.cancel();
    setSpeaking(false);
  };

  return (
    <div className="mt-4">
      <div className="rounded-[16px] border border-line bg-surf p-4 sm:p-5">
        {!supported ? (
          <p className="text-[13px] text-errfg">Is browser me speech engine nahi hai. Chrome, Edge ya Safari me try karein.</p>
        ) : null}

        <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-dim" htmlFor="tts-text">
          Text
        </label>
        <textarea
          id="tts-text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={6}
          maxLength={5000}
          className="mt-2 w-full resize-y rounded-[12px] border border-line bg-surf2 px-3 py-2.5 text-[14px] leading-relaxed text-txt outline-none focus-visible:ring-2 focus-visible:ring-accent"
        />
        <p className="mt-1 text-[11px] text-dim">{text.length} / 5000 characters</p>

        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <label className="block text-[12px] text-mut">
            Voice
            <select
              value={voiceName}
              onChange={(e) => setVoiceName(e.target.value)}
              className="mt-1.5 min-h-[44px] w-full rounded-[12px] border border-line bg-surf2 px-2 text-[12.5px] text-txt"
            >
              {grouped.indian.length ? (
                <optgroup label="Hindi and Indian English">
                  {grouped.indian.map((v) => (
                    <option key={v.name} value={v.name}>{v.name} ({v.lang})</option>
                  ))}
                </optgroup>
              ) : null}
              <optgroup label="Other voices on this device">
                {grouped.rest.map((v) => (
                  <option key={v.name} value={v.name}>{v.name} ({v.lang})</option>
                ))}
              </optgroup>
            </select>
          </label>
          <label className="block text-[12px] text-mut">
            Speed: {rate.toFixed(1)}×
            <input type="range" min={0.6} max={1.6} step={0.1} value={rate} onChange={(e) => setRate(Number(e.target.value))} className="mt-2 w-full accent-[#4F6A16]" />
          </label>
          <label className="block text-[12px] text-mut">
            Pitch: {pitch.toFixed(1)}
            <input type="range" min={0.6} max={1.6} step={0.1} value={pitch} onChange={(e) => setPitch(Number(e.target.value))} className="mt-2 w-full accent-[#4F6A16]" />
          </label>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={speak}
            disabled={!supported || !text.trim()}
            className="inline-flex min-h-[44px] items-center rounded-full bg-ink px-5 text-[12.5px] font-semibold text-onink transition-transform hover:-translate-y-px disabled:opacity-50"
          >
            {speaking ? 'Bol raha hai…' : 'Sunao'}
          </button>
          <button
            type="button"
            onClick={stop}
            className="inline-flex min-h-[44px] items-center rounded-full border border-line bg-surf px-4 text-[12.5px] text-mut hover:border-line2 hover:text-txt"
          >
            Stop
          </button>
          <button
            type="button"
            onClick={() => setText('')}
            className="inline-flex min-h-[44px] items-center rounded-full border border-line bg-surf px-4 text-[12.5px] text-mut hover:border-line2 hover:text-txt"
          >
            Clear
          </button>
        </div>

        <p className="mt-4 max-w-[70ch] text-[11.5px] leading-relaxed text-dim">
          Awaaz aapke browser ke apne speech engine se aati hai, isliye kuch bhi internet par nahi jaata aur koi key
          nahi lagti. Isi wajah se audio file download nahi hoti: browser speech ko file me save karne ka rasta nahi
          deta. Jo voice list dikh rahi hai wo aapke device pe installed voices hain - nayi voice OS ki settings se
          add hoti hai.
        </p>
      </div>
    </div>
  );
}
