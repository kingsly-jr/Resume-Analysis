"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  Clock,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  Volume2,
  VolumeX,
} from "lucide-react";
import { CircularBars } from "@/components/ui/CircularBars";
import { MagneticLiquidButton } from "@/components/ui/MagneticLiquidButton";
import { useInterviewSession } from "@/context/InterviewSessionContext";
import { requestInterviewTurn } from "@/services/client/interview-client";
import type { ExtractedCandidateData } from "@/types/candidate";
import type { InterviewConfig } from "@/types/interview";

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getSpeechRecognitionConstructor(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") {
    return null;
  }
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

function formatTimer(seconds: number): string {
  const clamped = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

interface VoiceInterviewStageProps {
  candidateId: string;
  profile: ExtractedCandidateData;
  config: InterviewConfig;
  onViewReport: () => void;
}

const DEFAULT_AUDIO_BARS = [16, 22, 18, 26, 20, 24, 18, 22];

export function VoiceInterviewStage({
  candidateId,
  profile,
  config,
  onViewReport,
}: VoiceInterviewStageProps) {
  const {
    getInterviewSession,
    appendInterviewMessage,
    setInterviewStatus,
  } = useInterviewSession();
  const session = getInterviewSession(candidateId);
  const totalDurationSeconds = config.durationMinutes * 60;

  const [remainingSeconds, setRemainingSeconds] = useState(
    Math.max(0, totalDurationSeconds - session.elapsedSeconds)
  );
  const [isAiThinking, setIsAiThinking] = useState(false);
  const [isAiSpeaking, setIsAiSpeaking] = useState(false);
  const [isVoiceMuted, setIsVoiceMuted] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [micLevels, setMicLevels] = useState<number[]>(DEFAULT_AUDIO_BARS);
  const [finalDraft, setFinalDraft] = useState("");
  const [interimDraft, setInterimDraft] = useState("");
  const [speechSupported] = useState(() =>
    Boolean(getSpeechRecognitionConstructor())
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const meterFrameRef = useRef<number | null>(null);
  const initRequestedRef = useRef(false);
  const remainingRef = useRef(remainingSeconds);

  useEffect(() => {
    remainingRef.current = remainingSeconds;
  }, [remainingSeconds]);

  const stopSpeechOutput = useCallback(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setIsAiSpeaking(false);
  }, []);

  const stopMicrophone = useCallback(() => {
    if (meterFrameRef.current !== null) {
      window.cancelAnimationFrame(meterFrameRef.current);
      meterFrameRef.current = null;
    }

    if (recognitionRef.current) {
      try {
        recognitionRef.current.onend = null;
        recognitionRef.current.stop();
      } catch {
        // Ignore already-stopped recognition errors cleanly.
      }
      recognitionRef.current = null;
    }

    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }

    if (audioContextRef.current) {
      void audioContextRef.current.close().catch(() => undefined);
      audioContextRef.current = null;
    }

    setMicLevels(DEFAULT_AUDIO_BARS);
    setIsListening(false);
  }, []);

  const speakText = useCallback(
    (text: string) => {
      if (
        isVoiceMuted ||
        typeof window === "undefined" ||
        !("speechSynthesis" in window)
      ) {
        return;
      }

      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1;
      utterance.pitch = 1;
      utterance.onstart = () => setIsAiSpeaking(true);
      utterance.onend = () => setIsAiSpeaking(false);
      utterance.onerror = () => setIsAiSpeaking(false);
      window.speechSynthesis.speak(utterance);
    },
    [isVoiceMuted]
  );

  useEffect(() => {
    return () => {
      stopMicrophone();
      stopSpeechOutput();
    };
  }, [stopMicrophone, stopSpeechOutput]);

  useEffect(() => {
    if (session.messages.length > 0 || initRequestedRef.current) {
      return;
    }

    initRequestedRef.current = true;
    let active = true;

    const loadOpeningQuestion = async () => {
      setIsAiThinking(true);
      setErrorMessage(null);

      const response = await requestInterviewTurn({
        candidateProfile: profile,
        config,
        messages: [],
        remainingSeconds: totalDurationSeconds,
      });

      if (!active) {
        return;
      }

      setIsAiThinking(false);

      if (!response.ok) {
        setErrorMessage(response.error.message);
        initRequestedRef.current = false;
        return;
      }

      appendInterviewMessage(
        candidateId,
        {
          id: crypto.randomUUID(),
          speaker: "AI",
          text: response.reply,
          createdAt: new Date().toISOString(),
        },
        response.topic
      );
      setInterviewStatus(candidateId, "ACTIVE", 0);
      speakText(response.reply);
    };

    void loadOpeningQuestion();

    return () => {
      active = false;
    };
  }, [
    appendInterviewMessage,
    candidateId,
    config,
    profile,
    session.messages.length,
    setInterviewStatus,
    speakText,
    totalDurationSeconds,
  ]);

  const isCompleted = session.status === "COMPLETED" || remainingSeconds <= 0;

  useEffect(() => {
    if (
      session.status !== "ACTIVE" ||
      isCompleted ||
      session.messages.length === 0
    ) {
      return;
    }

    const interval = window.setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          stopMicrophone();
          stopSpeechOutput();
          setInterviewStatus(candidateId, "COMPLETED", totalDurationSeconds);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [
    candidateId,
    isCompleted,
    session.messages.length,
    session.status,
    setInterviewStatus,
    stopMicrophone,
    stopSpeechOutput,
    totalDurationSeconds,
  ]);

  const startMicrophone = async () => {
    if (isCompleted || isAiThinking || isListening) {
      return;
    }

    setErrorMessage(null);
    stopSpeechOutput();

    const RecognitionCtor = getSpeechRecognitionConstructor();
    if (!RecognitionCtor) {
      setErrorMessage(
        "Live browser voice recognition is unavailable in this browser. Type your reply below and click Send Answer."
      );
      return;
    }

    if (navigator.mediaDevices?.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
        });
        mediaStreamRef.current = stream;

        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext })
            .webkitAudioContext;

        if (AudioCtx) {
          const ctx = new AudioCtx();
          audioContextRef.current = ctx;
          const source = ctx.createMediaStreamSource(stream);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 32;
          source.connect(analyser);
          const dataArray = new Uint8Array(analyser.frequencyBinCount);

          const updateMeter = () => {
            analyser.getByteFrequencyData(dataArray);
            const bars = Array.from({ length: 8 }, (_, idx) => {
              const raw = dataArray[idx] ?? 0;
              return Math.max(14, Math.min(100, Math.round((raw / 255) * 100)));
            });
            setMicLevels(bars);
            meterFrameRef.current = window.requestAnimationFrame(updateMeter);
          };

          meterFrameRef.current = window.requestAnimationFrame(updateMeter);
        }
      } catch {
        setErrorMessage(
          "Microphone permission was denied. Allow mic access to speak or type your answer below."
        );
        return;
      }
    }

    const recognition = new RecognitionCtor();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";

    recognition.onresult = (event) => {
      let finalized = "";
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const res = event.results[i];
        const phrase = res[0]?.transcript ?? "";
        if (res.isFinal) {
          finalized += `${phrase} `;
        } else {
          interim += phrase;
        }
      }
      if (finalized.trim()) {
        setFinalDraft((prev) => `${prev} ${finalized}`.trim());
      }
      setInterimDraft(interim.trim());
    };

    recognition.onerror = (event) => {
      if (event.error !== "no-speech" && event.error !== "aborted") {
        setErrorMessage(
          `Microphone input interrupted (${event.error}). You can retry the mic or type your answer.`
        );
      }
      stopMicrophone();
    };

    recognition.onend = () => {
      stopMicrophone();
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
      setIsListening(true);
    } catch {
      stopMicrophone();
      setErrorMessage("Could not start microphone recognition cleanly.");
    }
  };

  const submitAnswer = async () => {
    if (isAiThinking || isCompleted) {
      return;
    }

    stopMicrophone();
    const combinedReply = `${finalDraft} ${interimDraft}`.trim();
    if (!combinedReply) {
      setErrorMessage("Speak into your microphone or type your reply first.");
      return;
    }

    setFinalDraft("");
    setInterimDraft("");
    setErrorMessage(null);

    const candidateMsg = {
      id: crypto.randomUUID(),
      speaker: "CANDIDATE" as const,
      text: combinedReply,
      createdAt: new Date().toISOString(),
    };
    appendInterviewMessage(candidateId, candidateMsg);

    const historyForApi = [
      ...session.messages.map((m) => ({ speaker: m.speaker, text: m.text })),
      { speaker: "CANDIDATE" as const, text: combinedReply },
    ];

    setIsAiThinking(true);
    const response = await requestInterviewTurn({
      candidateProfile: profile,
      config,
      messages: historyForApi,
      remainingSeconds: remainingRef.current,
    });
    setIsAiThinking(false);

    if (!response.ok) {
      setErrorMessage(response.error.message);
      return;
    }

    appendInterviewMessage(
      candidateId,
      {
        id: crypto.randomUUID(),
        speaker: "AI",
        text: response.reply,
        createdAt: new Date().toISOString(),
      },
      response.topic
    );

    if (response.shouldConclude) {
      setInterviewStatus(
        candidateId,
        "COMPLETED",
        Math.max(1, totalDurationSeconds - remainingRef.current)
      );
    }

    speakText(response.reply);
  };

  const handleFinishEarly = () => {
    stopMicrophone();
    stopSpeechOutput();
    setInterviewStatus(
      candidateId,
      "COMPLETED",
      Math.max(1, totalDurationSeconds - remainingRef.current)
    );
  };

  const latestAiMessage = [...session.messages]
    .reverse()
    .find((m) => m.speaker === "AI");
  const candidateReplyCount = session.messages.filter(
    (m) => m.speaker === "CANDIDATE"
  ).length;
  const displayedDraft = `${finalDraft}${interimDraft ? ` ${interimDraft}` : ""}`;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-neutral-800 bg-neutral-950 p-4 sm:p-5">
        <div className="space-y-1">
          <p className="text-xs font-medium uppercase tracking-wider text-neutral-400">
            {config.role} • {config.difficulty}
          </p>
          <h1 className="text-lg font-semibold text-white sm:text-xl">
            Step 4: Live AI Voice Interview
          </h1>
          {session.currentTopic ? (
            <p className="text-xs text-neutral-400">
              Current Topic:{" "}
              <span className="text-neutral-200">{session.currentTopic}</span>
            </p>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div
            aria-label="Remaining interview time"
            className="inline-flex items-center gap-2 rounded-full border border-neutral-700 bg-black px-3.5 py-1.5 text-sm font-semibold tabular-nums text-white"
          >
            <Clock className="h-4 w-4 text-neutral-300" aria-hidden="true" />
            {formatTimer(remainingSeconds)}
          </div>

          <button
            type="button"
            onClick={() => {
              if (!isVoiceMuted) {
                stopSpeechOutput();
              }
              setIsVoiceMuted((prev) => !prev);
            }}
            className="inline-flex items-center gap-1.5 rounded-full border border-neutral-700 bg-black px-3 py-1.5 text-xs font-medium text-neutral-200 hover:border-neutral-500 hover:text-white"
          >
            {isVoiceMuted ? (
              <>
                <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
                Muted
              </>
            ) : (
              <>
                <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                AI Voice On
              </>
            )}
          </button>

          {latestAiMessage && !isVoiceMuted ? (
            <button
              type="button"
              onClick={() => speakText(latestAiMessage.text)}
              className="inline-flex items-center gap-1.5 rounded-full border border-neutral-700 bg-black px-3 py-1.5 text-xs font-medium text-neutral-200 hover:border-neutral-500 hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Replay
            </button>
          ) : null}
        </div>
      </div>

      {isCompleted ? (
        <div className="flex flex-col items-center justify-between gap-4 rounded-xl border border-white/40 bg-neutral-950 p-5 text-center sm:flex-row sm:text-left">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-white">
              Interview Complete
            </h2>
            <p className="text-sm text-neutral-300">
              Your interview session has ended. View your detailed scores,
              feedback, and personalized improvement roadmap.
            </p>
          </div>
          <MagneticLiquidButton onClick={onViewReport} variant="primary">
            View Result: Performance Report
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </MagneticLiquidButton>
        </div>
      ) : null}

      <div className="grid gap-5 lg:grid-cols-12">
        <section
          aria-label="Conversation transcript"
          className="space-y-3 rounded-xl border border-neutral-800 bg-neutral-950 p-4 sm:p-5 lg:col-span-7"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
              Live Interview Transcript
            </h2>
            {isAiSpeaking ? (
              <span className="text-xs font-medium text-white">
                AI Speaking...
              </span>
            ) : null}
          </div>

          <div className="max-h-[380px] space-y-3 overflow-y-auto pr-1">
            {session.messages.map((message) => (
              <div
                key={message.id}
                className={`rounded-lg border p-3.5 text-sm leading-relaxed ${
                  message.speaker === "AI"
                    ? "border-neutral-800 bg-black text-white"
                    : "border-neutral-700 bg-neutral-900 text-neutral-100"
                }`}
              >
                <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                  {message.speaker === "AI" ? "AI Interviewer" : "Your Reply"}
                </p>
                <p>{message.text}</p>
              </div>
            ))}

            {isAiThinking ? (
              <div className="rounded-lg border border-neutral-800 bg-black p-3.5">
                <CircularBars
                  size="sm"
                  label="AI Interviewer is evaluating your response..."
                />
              </div>
            ) : null}
          </div>
        </section>

        <section
          aria-label="Voice response controls"
          className="flex flex-col justify-between space-y-4 rounded-xl border border-neutral-800 bg-neutral-950 p-4 sm:p-5 lg:col-span-5"
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
                Microphone Input
              </h2>
              <span className="text-xs text-neutral-400">
                {isListening ? "Listening..." : "Ready"}
              </span>
            </div>

            <div className="flex items-center justify-between gap-4 rounded-xl border border-neutral-800 bg-black p-4">
              <button
                type="button"
                disabled={isCompleted || isAiThinking || !speechSupported}
                onClick={
                  isListening ? stopMicrophone : () => void startMicrophone()
                }
                aria-label={
                  isListening ? "Stop microphone" : "Start microphone"
                }
                className={`inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full border transition-colors disabled:opacity-50 ${
                  isListening
                    ? "border-white bg-white text-black"
                    : "border-neutral-700 bg-neutral-950 text-white hover:border-white"
                }`}
              >
                {isListening ? (
                  <MicOff className="h-5 w-5" aria-hidden="true" />
                ) : (
                  <Mic className="h-5 w-5" aria-hidden="true" />
                )}
              </button>

              <div
                aria-hidden="true"
                className="flex h-10 flex-1 items-end justify-center gap-1.5"
              >
                {micLevels.map((level, index) => (
                  <span
                    key={index}
                    style={{ height: `${isListening ? level : 18}%` }}
                    className={`w-1.5 rounded-full transition-all duration-75 ${
                      isListening ? "bg-white" : "bg-neutral-700"
                    }`}
                  />
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="candidate-voice-draft"
                className="text-xs font-medium text-neutral-400"
              >
                Spoken Transcript (editable before sending)
              </label>
              <textarea
                id="candidate-voice-draft"
                rows={4}
                disabled={isCompleted || isAiThinking}
                value={displayedDraft}
                onChange={(e) => {
                  setInterimDraft("");
                  setFinalDraft(e.target.value);
                }}
                placeholder={
                  speechSupported
                    ? "Click the microphone above and speak your answer, or type directly..."
                    : "Type your interview response here..."
                }
                className="w-full rounded-lg border border-neutral-800 bg-black p-3 text-sm text-white placeholder:text-neutral-500 focus:border-white focus:outline-none disabled:opacity-50"
              />
            </div>

            {errorMessage ? (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-red-900 bg-red-950/60 px-3 py-2 text-xs text-red-200"
              >
                <AlertCircle
                  className="mt-0.5 h-3.5 w-3.5 shrink-0"
                  aria-hidden="true"
                />
                <span>{errorMessage}</span>
              </div>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-neutral-800 pt-4">
            {candidateReplyCount > 0 && !isCompleted ? (
              <button
                type="button"
                onClick={handleFinishEarly}
                className="text-xs font-medium text-neutral-400 underline underline-offset-4 hover:text-white"
              >
                End Interview &amp; View Result
              </button>
            ) : (
              <span className="text-xs text-neutral-500">
                Submit an answer to continue
              </span>
            )}

            {!isCompleted ? (
              <MagneticLiquidButton
                type="button"
                variant="primary"
                size="sm"
                disabled={isAiThinking || !displayedDraft.trim()}
                onClick={() => void submitAnswer()}
              >
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
                Send Answer
              </MagneticLiquidButton>
            ) : null}
          </div>
        </section>
      </div>
    </div>
  );
}
