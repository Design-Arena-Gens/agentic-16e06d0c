"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

type RecorderState = "idle" | "recording" | "processing" | "done" | "error";

export default function ParkStudio() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [framesPerSecond, setFramesPerSecond] = useState<number>(30);
  const [durationSeconds, setDurationSeconds] = useState<number>(10);
  const [state, setState] = useState<RecorderState>("idle");
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Animation params
  const startTimeRef = useRef<number>(0);
  const rafRef = useRef<number | null>(null);

  const size = useMemo(() => ({ width: 1280, height: 720 }), []);

  const drawScene = useCallback((ctx: CanvasRenderingContext2D, t: number) => {
    const { width, height } = ctx.canvas;
    // sky
    const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
    skyGrad.addColorStop(0, "#93c5fd");
    skyGrad.addColorStop(1, "#bfdbfe");
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, width, height);

    // sun
    const sunX = width * 0.15 + Math.sin(t * 0.2) * 30;
    const sunY = height * 0.2 + Math.cos(t * 0.2) * 15;
    const sunR = 50;
    const sunGrad = ctx.createRadialGradient(sunX, sunY, sunR * 0.2, sunX, sunY, sunR);
    sunGrad.addColorStop(0, "#fde68a");
    sunGrad.addColorStop(1, "rgba(253, 230, 138, 0)");
    ctx.fillStyle = sunGrad;
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
    ctx.fill();

    // clouds
    const cloud = (x: number, y: number, s: number) => {
      ctx.fillStyle = "rgba(255,255,255,0.9)";
      ctx.beginPath();
      ctx.ellipse(x, y, 60 * s, 35 * s, 0, 0, Math.PI * 2);
      ctx.ellipse(x + 50 * s, y + 10 * s, 50 * s, 30 * s, 0, 0, Math.PI * 2);
      ctx.ellipse(x - 50 * s, y + 10 * s, 50 * s, 30 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    };
    cloud((t * 40) % (width + 200) - 100, height * 0.25, 1);
    cloud(((t * 30) % (width + 300)) - 150, height * 0.18, 0.8);

    // grass
    const grassGrad = ctx.createLinearGradient(0, height * 0.5, 0, height);
    grassGrad.addColorStop(0, "#86efac");
    grassGrad.addColorStop(1, "#22c55e");
    ctx.fillStyle = grassGrad;
    ctx.fillRect(0, height * 0.55, width, height * 0.45);

    // path
    ctx.fillStyle = "#eab308";
    ctx.fillRect(0, height * 0.75, width, height * 0.08);

    // trees
    const tree = (x: number, y: number, scale: number) => {
      // trunk
      ctx.fillStyle = "#92400e";
      ctx.fillRect(x - 10 * scale, y, 20 * scale, 60 * scale);
      // leaves
      ctx.fillStyle = "#16a34a";
      ctx.beginPath();
      ctx.arc(x, y, 35 * scale, 0, Math.PI * 2);
      ctx.arc(x - 25 * scale, y + 10 * scale, 30 * scale, 0, Math.PI * 2);
      ctx.arc(x + 25 * scale, y + 10 * scale, 30 * scale, 0, Math.PI * 2);
      ctx.fill();
    };
    for (let i = 0; i < 6; i++) {
      const tx = (i / 5) * width + Math.sin(t * 0.5 + i) * 8;
      tree(tx, height * 0.55 - 40, 1 + (i % 2) * 0.2);
    }

    // pond
    const pondY = height * 0.65 + Math.sin(t * 0.7) * 2;
    ctx.fillStyle = "#38bdf8";
    ctx.beginPath();
    ctx.ellipse(width * 0.75, pondY, 150, 35, 0, 0, Math.PI * 2);
    ctx.fill();

    // jogging person
    const runnerX = (t * 120) % (width + 100) - 50;
    const runnerY = height * 0.78 + Math.sin(t * 5) * 2;
    // body
    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.arc(runnerX, runnerY - 25, 10, 0, Math.PI * 2); // head
    ctx.fill();
    ctx.fillRect(runnerX - 5, runnerY - 20, 10, 20); // torso
    // legs
    ctx.save();
    ctx.translate(runnerX, runnerY);
    const step = Math.sin(t * 8);
    ctx.rotate(0.3 * step);
    ctx.fillRect(-2, 0, 4, 18);
    ctx.restore();
    ctx.save();
    ctx.translate(runnerX, runnerY);
    ctx.rotate(-0.3 * step);
    ctx.fillRect(-2, 0, 4, 18);
    ctx.restore();

    // benches
    const bench = (x: number, y: number) => {
      ctx.fillStyle = "#78350f";
      ctx.fillRect(x - 30, y, 60, 8);
      ctx.fillRect(x - 30, y - 16, 60, 8);
      ctx.fillRect(x - 26, y + 8, 6, 18);
      ctx.fillRect(x + 20, y + 8, 6, 18);
    };
    bench(width * 0.35, height * 0.72);
    bench(width * 0.55, height * 0.72);
  }, []);

  const animate = useCallback((timestamp: number) => {
    if (!canvasRef.current) return;
    const ctx = canvasRef.current.getContext("2d");
    if (!ctx) return;

    if (startTimeRef.current === 0) startTimeRef.current = timestamp;
    const elapsed = (timestamp - startTimeRef.current) / 1000; // seconds

    drawScene(ctx, elapsed);
    rafRef.current = requestAnimationFrame(animate);
  }, [drawScene]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    canvas.width = size.width;
    canvas.height = size.height;

    rafRef.current = requestAnimationFrame(animate);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [size, animate]);

  const record = useCallback(async () => {
    setError(null);
    setBlobUrl(null);

    const canvas = canvasRef.current;
    if (!canvas) return;

    const supports = typeof MediaRecorder !== "undefined" && typeof canvas.captureStream === "function";
    if (!supports) {
      setError("Browser tidak mendukung perekaman MediaRecorder/canvas.");
      return;
    }

    const stream = canvas.captureStream(framesPerSecond);
    let mime = "video/webm;codecs=vp9";
    if (!MediaRecorder.isTypeSupported(mime)) {
      mime = "video/webm;codecs=vp8";
    }
    if (!MediaRecorder.isTypeSupported(mime)) {
      mime = "video/webm";
    }

    const recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 6_000_000 });
    const chunks: Blob[] = [];

    return await new Promise<void>((resolve) => {
      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunks.push(e.data);
      };
      recorder.onerror = () => {
        setState("error");
        setError("Terjadi kesalahan saat merekam.");
        resolve();
      };
      recorder.onstop = () => {
        setState("processing");
        const blob = new Blob(chunks, { type: chunks[0]?.type || "video/webm" });
        const url = URL.createObjectURL(blob);
        setBlobUrl(url);

        // auto download
        const a = document.createElement("a");
        a.href = url;
        const timeStr = new Date().toISOString().replace(/[:.]/g, "-");
        a.download = `video-taman-${timeStr}.webm`;
        document.body.appendChild(a);
        a.click();
        a.remove();

        setState("done");
        resolve();
      };

      setState("recording");
      recorder.start();
      setTimeout(() => {
        if (recorder.state !== "inactive") recorder.stop();
      }, durationSeconds * 1000);
    });
  }, [framesPerSecond, durationSeconds]);

  return (
    <div>
      <div className="controls" style={{ marginBottom: 12 }}>
        <label>
          Frame rate:
          <input
            className="input"
            type="number"
            min={12}
            max={60}
            value={framesPerSecond}
            onChange={(e) => setFramesPerSecond(Number(e.target.value))}
            style={{ width: 80, marginLeft: 8 }}
          />
        </label>
        <label>
          Durasi (detik):
          <input
            className="input"
            type="number"
            min={3}
            max={60}
            value={durationSeconds}
            onChange={(e) => setDurationSeconds(Number(e.target.value))}
            style={{ width: 80, marginLeft: 8 }}
          />
        </label>
        <button className="button" disabled={state === "recording"} onClick={record}>
          {state === "recording" ? "Merekam..." : "Rekam Video"}
        </button>
        {blobUrl && (
          <a className="button secondary" href={blobUrl} download>
            Unduh Ulang
          </a>
        )}
      </div>

      <div className="canvasWrap">
        <canvas ref={canvasRef} />
      </div>

      {error && (
        <p style={{ color: "#b91c1c", marginTop: 12 }}>{error}</p>
      )}

      {blobUrl && (
        <div style={{ marginTop: 12 }}>
          <video className="videoPreview" src={blobUrl} controls />
        </div>
      )}
    </div>
  );
}
