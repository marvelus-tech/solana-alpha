"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

import { parseChromeMajorVersion } from "@/lib/browser";

type StudyTask = { id: string; title: string; instructions: string };

type Props = {
  studyId: string;
  submissionId: string;
  title: string;
  prototypeUrl: string;
  tasks: StudyTask[];
  minDurationSeconds: number;
  payoutUsdc: string;
};

type Step =
  | "brief"
  | "chrome"
  | "permissions"
  | "thinkaloud"
  | "tasks"
  | "upload"
  | "done";

async function uploadPartWithRetry(
  blob: Blob,
  submissionId: string,
  partIndex: number,
  maxAttempts = 4,
): Promise<number> {
  let lastError: Error | null = null;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      const sig = await fetch(`/api/submissions/${submissionId}/upload`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ partIndex }),
      });
      if (!sig.ok) {
        throw new Error("Could not get upload URL");
      }
      const { uploadUrl } = (await sig.json()) as { uploadUrl: string };
      const put = await fetch(uploadUrl, {
        method: "PUT",
        body: blob,
        headers: { "Content-Type": "video/webm" },
      });
      if (!put.ok) {
        throw new Error(`Upload failed (${put.status})`);
      }
      const result = (await put.json()) as { bytes?: number };
      return result.bytes ?? blob.size;
    } catch (e) {
      lastError = e instanceof Error ? e : new Error("Upload failed");
      await new Promise((r) => setTimeout(r, 500 * 2 ** attempt));
    }
  }
  throw lastError ?? new Error("Upload failed");
}

export function RecordingSession({
  studyId,
  submissionId,
  title,
  prototypeUrl,
  tasks,
  minDurationSeconds,
  payoutUsdc,
}: Props) {
  const [step, setStep] = useState<Step>("brief");
  const [taskIndex, setTaskIndex] = useState(0);
  const [micLevel, setMicLevel] = useState(0);
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [chromeVersion, setChromeVersion] = useState<number | null>(null);

  const micStreamRef = useRef<MediaStream | null>(null);
  const displayStreamRef = useRef<MediaStream | null>(null);
  const combinedStreamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const partsRef = useRef<Blob[]>([]);
  const partCounterRef = useRef(0);
  const uploadedBytesRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startTimeRef = useRef<number | null>(null);

  useEffect(() => {
    setChromeVersion(parseChromeMajorVersion(navigator.userAgent));
    return () => {
      micStreamRef.current?.getTracks().forEach((t) => t.stop());
      displayStreamRef.current?.getTracks().forEach((t) => t.stop());
      combinedStreamRef.current?.getTracks().forEach((t) => t.stop());
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const stopTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const startTimer = useCallback(() => {
    startTimeRef.current = Date.now();
    timerRef.current = setInterval(() => {
      if (startTimeRef.current) {
        setElapsed(Math.floor((Date.now() - startTimeRef.current) / 1000));
      }
    }, 500);
  }, []);

  async function requestMic() {
    setError(null);
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: true,
      video: false,
    });
    micStreamRef.current = stream;
    const ctx = new AudioContext();
    const analyser = ctx.createAnalyser();
    const source = ctx.createMediaStreamSource(stream);
    source.connect(analyser);
    const data = new Uint8Array(analyser.frequencyBinCount);
    const tick = () => {
      analyser.getByteFrequencyData(data);
      const avg = data.reduce((a, b) => a + b, 0) / data.length;
      setMicLevel(Math.min(100, Math.round(avg)));
      if (micStreamRef.current) requestAnimationFrame(tick);
    };
    tick();
  }

  async function requestDisplay() {
    setError(null);
    const display = await navigator.mediaDevices.getDisplayMedia({
      video: { displaySurface: "monitor" },
      audio: false,
    });
    displayStreamRef.current = display;
    const mic = micStreamRef.current;
    if (!mic) throw new Error("Microphone not ready");
    const combined = new MediaStream([
      ...display.getVideoTracks(),
      ...mic.getAudioTracks(),
    ]);
    combinedStreamRef.current = combined;
  }

  function startRecorder() {
    const stream = combinedStreamRef.current;
    if (!stream) throw new Error("Streams not ready");
    const recorder = new MediaRecorder(stream, {
      mimeType: "video/webm;codecs=vp9,opus",
    });
    recorderRef.current = recorder;
    partsRef.current = [];
    partCounterRef.current = 0;
    recorder.ondataavailable = (ev) => {
      if (ev.data.size > 0) partsRef.current.push(ev.data);
    };
    recorder.start(10_000);
    setRecording(true);
    startTimer();
  }

  async function finishAndUpload() {
    setStep("upload");
    setError(null);
    stopTimer();
    const recorder = recorderRef.current;
    if (recorder && recorder.state !== "inactive") {
      await new Promise<void>((resolve) => {
        recorder.onstop = () => resolve();
        recorder.stop();
      });
    }
    setRecording(false);
    micStreamRef.current?.getTracks().forEach((t) => t.stop());
    displayStreamRef.current?.getTracks().forEach((t) => t.stop());

    const duration = elapsed;
    if (duration < minDurationSeconds) {
      setError(
        `Session must be at least ${minDurationSeconds} seconds (currently ${duration}s).`,
      );
      setStep("tasks");
      return;
    }

    const blob = new Blob(partsRef.current, { type: "video/webm" });
    const chunkSize = 5 * 1024 * 1024;
    const chunks: Blob[] = [];
    for (let offset = 0; offset < blob.size; offset += chunkSize) {
      chunks.push(blob.slice(offset, offset + chunkSize));
    }
    if (chunks.length === 0) {
      chunks.push(blob);
    }
    const totalParts = chunks.length;

    uploadedBytesRef.current = 0;
    for (let i = 0; i < chunks.length; i++) {
      const bytes = await uploadPartWithRetry(chunks[i], submissionId, i);
      uploadedBytesRef.current += bytes;
      setUploadProgress(Math.round(((i + 1) / totalParts) * 100));
    }

    const complete = await fetch(`/api/submissions/${submissionId}/complete`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        partCount: chunks.length,
        durationSeconds: duration,
        uploadedBytes: uploadedBytesRef.current,
      }),
    });
    const body = (await complete.json()) as { error?: string };
    if (!complete.ok) {
      throw new Error(body.error ?? "Finalize failed");
    }
    setStep("done");
  }

  const currentTask = tasks[taskIndex];

  return (
    <div className="space-y-6">
      <Link href={`/tester/studies/${studyId}`} className="text-sm text-tf-muted hover:text-tf-accent">
        ← Study details
      </Link>

      <div className="tf-card space-y-2">
        <h1 className="text-xl font-semibold">{title}</h1>
        <p className="text-sm text-tf-muted">
          Payout on approval: {payoutUsdc} USDC · Min duration: {minDurationSeconds}s
        </p>
      </div>

      {error ? <p className="text-sm text-tf-danger">{error}</p> : null}

      {step === "brief" ? (
        <TfCard title="Trust brief">
          <ul className="list-disc space-y-2 pl-5 text-sm text-tf-muted">
            <li>We record your screen and microphone while you complete tasks.</li>
            <li>We do not record other apps after you stop sharing your screen.</li>
            <li>Brands review recordings; USDC pays out only after approval.</li>
            <li>Your wallet is your tester id; brands see a pseudonym, not your legal name.</li>
          </ul>
          <button type="button" className="tf-btn-primary mt-4" onClick={() => setStep("chrome")}>
            Continue
          </button>
        </TfCard>
      ) : null}

      {step === "chrome" ? (
        <TfCard title="Chrome check">
          <p className="text-sm">
            Chrome version: {chromeVersion ?? "unknown"}
            {chromeVersion !== null && chromeVersion < 121 ? (
              <span className="text-tf-danger"> (upgrade to 121+ recommended)</span>
            ) : null}
          </p>
          <p className="text-sm text-tf-muted">
            Use a wired connection when possible; aim for 5 Mbps upload for long sessions.
          </p>
          <button type="button" className="tf-btn-primary mt-4" onClick={() => setStep("permissions")}>
            Check microphone
          </button>
        </TfCard>
      ) : null}

      {step === "permissions" ? (
        <TfCard title="Permissions">
          <p className="text-sm text-tf-muted">
            Step 1: microphone. Step 2: share your entire screen or browser tab when prompted.
          </p>
          <div className="mt-3 h-2 w-full overflow-hidden rounded bg-tf-border">
            <div
              className="h-full bg-tf-accent transition-all"
              style={{ width: `${micLevel}%` }}
            />
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              className="tf-btn-primary"
              onClick={() => void requestMic().catch((e) => setError(String(e)))}
            >
              Allow microphone
            </button>
            <button
              type="button"
              className="rounded-lg border border-tf-border px-4 py-2 text-sm hover:border-tf-accent"
              onClick={() =>
                void requestDisplay()
                  .then(() => setStep("thinkaloud"))
                  .catch((e) => setError(String(e)))
              }
            >
              Share screen
            </button>
          </div>
        </TfCard>
      ) : null}

      {step === "thinkaloud" ? (
        <TfCard title="Think aloud">
          <p className="text-sm">
            Read each task out loud and narrate confusion, hesitation, and wins. Silent sessions
            are often rejected.
          </p>
          <button
            type="button"
            className="tf-btn-primary mt-4"
            onClick={() => {
              try {
                startRecorder();
                setStep("tasks");
              } catch (e) {
                setError(e instanceof Error ? e.message : "Recorder failed");
              }
            }}
          >
            Start recording
          </button>
        </TfCard>
      ) : null}

      {step === "tasks" ? (
        <TfCard title={`Task ${taskIndex + 1} of ${tasks.length}`}>
          <p className="text-xs uppercase tracking-wide text-tf-muted">
            {recording ? `Recording · ${elapsed}s` : "Not recording"}
          </p>
          <h3 className="mt-2 font-medium">{currentTask.title}</h3>
          <p className="text-sm text-tf-muted">{currentTask.instructions}</p>
          <p className="mt-3 text-sm">
            Prototype:{" "}
            <a href={prototypeUrl} className="text-tf-accent hover:underline" target="_blank" rel="noreferrer">
              {prototypeUrl}
            </a>
          </p>
          {taskIndex < tasks.length - 1 ? (
            <button
              type="button"
              className="tf-btn-primary mt-4"
              onClick={() => setTaskIndex((i) => i + 1)}
            >
              Mark task complete
            </button>
          ) : (
            <button
              type="button"
              className="tf-btn-primary mt-4"
              onClick={() => void finishAndUpload().catch((e) => setError(String(e)))}
            >
              Finish and upload
            </button>
          )}
        </TfCard>
      ) : null}

      {step === "upload" ? (
        <TfCard title="Uploading">
          <p className="text-sm text-tf-muted">Keep this tab open until upload completes.</p>
          <div className="mt-3 h-2 w-full overflow-hidden rounded bg-tf-border">
            <div
              className="h-full bg-tf-success transition-all"
              style={{ width: `${uploadProgress}%` }}
            />
          </div>
          <p className="mt-2 text-sm">{uploadProgress}%</p>
        </TfCard>
      ) : null}

      {step === "done" ? (
        <TfCard title="Thank you">
          <p className="text-sm">
            Submission received. Payout status: <strong>pending review</strong> ({payoutUsdc} USDC if
            approved).
          </p>
          <Link href="/tester/submissions" className="tf-btn-primary mt-4 inline-block">
            My submissions
          </Link>
        </TfCard>
      ) : null}
    </div>
  );
}

function TfCard({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="tf-card space-y-2">
      <h2 className="font-semibold">{title}</h2>
      {children}
    </div>
  );
}