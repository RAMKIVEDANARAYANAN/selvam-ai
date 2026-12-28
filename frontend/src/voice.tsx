/** One tap to talk: recording stops by itself at a pause, the way people expect from a voice assistant. */
import { useEffect, useRef, useState } from "react";
import { Icon } from "./ds";

const PAUSE_MS = 1400;       // this much quiet after speech ends the turn
const NOTHING_MS = 7000;     // nothing said at all
const LONGEST_MS = 25000;

export function useVoice(onClip: (clip: Blob, name: string) => void, onProblem: (message: "denied" | "silent") => void) {
  const [listening, setListening] = useState(false);
  const [level, setLevel] = useState(0);
  const end = useRef<(send: boolean) => void>();
  const opening = useRef(false);
  const gone = useRef(false);
  // The newest handlers are used, though the recording began under older ones.
  const handlers = useRef({ onClip, onProblem });
  handlers.current = { onClip, onProblem };
  // Leaving the screen drops the recording and releases the microphone.
  useEffect(() => { gone.current = false; return () => { gone.current = true; end.current?.(false); }; }, []);

  async function start() {
    if (end.current || opening.current) return;
    opening.current = true;
    let stream: MediaStream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); }
    catch { handlers.current.onProblem("denied"); return; }
    finally { opening.current = false; }
    if (gone.current) { stream.getTracks().forEach((x) => x.stop()); return; }

    const chunks: Blob[] = [];
    const recorder = new MediaRecorder(stream);
    const audio = window.AudioContext ? new AudioContext() : undefined;
    const meter = audio?.createAnalyser();
    if (audio && meter) { meter.fftSize = 1024; audio.createMediaStreamSource(stream).connect(meter); audio.resume(); }
    const samples = new Float32Array(1024);
    const began = Date.now();
    let spoke = 0, quietest = 1, send = true;

    const watch = window.setInterval(() => {
      const now = Date.now();
      let loud = 0;
      if (meter) {
        meter.getFloatTimeDomainData(samples);
        loud = Math.sqrt(samples.reduce((n, v) => n + v * v, 0) / samples.length);
        quietest = Math.min(quietest, loud);
        setLevel(Math.min(1, loud * 8));
      }
      // Speech is what stands well above the quietest the room has been.
      if (loud > Math.min(0.06, Math.max(0.015, quietest * 3))) spoke = now;
      if (spoke && now - spoke > PAUSE_MS) stop(true);
      else if (meter && !spoke && now - began > NOTHING_MS) { stop(false); handlers.current.onProblem("silent"); }
      else if (now - began > LONGEST_MS) stop(true);
    }, 80);

    function stop(keep: boolean) {
      if (recorder.state !== "recording") return;
      send = keep;
      recorder.stop();
    }
    recorder.ondataavailable = (e) => chunks.push(e.data);
    recorder.onstop = () => {
      clearInterval(watch);
      stream.getTracks().forEach((x) => x.stop());
      audio?.close();
      end.current = undefined;
      setListening(false); setLevel(0);
      const clip = new Blob(chunks, { type: recorder.mimeType });
      if (send && clip.size) handlers.current.onClip(clip, recorder.mimeType.includes("mp4") ? "speech.mp4" : "speech.webm");
    };
    end.current = stop;
    recorder.start();
    setListening(true);
  }

  return { listening, level, start, done: () => end.current?.(true), cancel: () => end.current?.(false) };
}

/** Shows that Selvam is hearing you, with a way to finish early or drop it. */
export function Listening({ level, onDone, onCancel, words }: { level: number; onDone: () => void; onCancel: () => void; words: [string, string, string] }) {
  return (
    <div className="listening" onKeyDown={(e) => e.key === "Escape" && onCancel()}>
      <span className="wave" aria-hidden="true">{[0.5, 0.8, 1, 0.7, 0.9, 0.6, 0.4].map((w, i) => <i key={i} style={{ height: 6 + 26 * level * w }} />)}</span>
      <span role="status">{words[0]}</span>
      <button type="button" className="sv-btn sv-btn-quiet" onClick={onCancel}>{words[1]}</button>
      <button type="button" className="sv-btn sv-btn-primary" onClick={onDone} autoFocus><Icon name="square" size={16} />{words[2]}</button>
    </div>
  );
}
