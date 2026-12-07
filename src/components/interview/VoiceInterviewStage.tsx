"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  LogOut,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  UserCheck,
  Volume2,
  VolumeX,
} from "lucide-react";
import { CircularBars } from "@/components/ui/CircularBars";
import { MagneticLiquidButton } from "@/components/ui/MagneticLiquidButton";
import { useInterviewSession } from "@/context/InterviewSessionContext";
import {
  fetchInterviewSpeechAudio,
  requestInterviewTurn,
  startInterviewSession,
} from "@/services/client/interview-client";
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
  onExitDiscard: () => void;
}

const DEFAULT_AUDIO_BARS = [16, 22, 18, 26, 20, 24, 18, 22];

export function VoiceInterviewStage({
  candidateId,
  profile,
  config,
  onViewReport,
  onExitDiscard,
}: VoiceInterviewStageProps) {
  const {
    getInterviewSession,
    beginActiveSession,
    appendCandidateReply,
    applyAiTurnUpdate,
    completeInterviewSession,
    resetInterviewSession,
  } = useInterviewSession();
  const session = getInterviewSession(candidateId);
  const totalDurationSeconds = config.durationMinutes * 60;

  const [remainingSeconds, setRemainingSeconds] = useState(
    totalDurationSeconds
  );
  const [isStarting, setIsStarting] = useState(false);
  const [isEvaluatingReply, setIsEvaluatingReply] = useState(false);
  const [nextQuestionNotice, setNextQuestionNotice] = useState(false);
  const [isAiSpeaking, setIsAiSpeaking] = useState(false);
  const [isVoiceMuted, setIsVoiceMuted] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [micLevels, setMicLevels] = useState<number[]>(DEFAULT_AUDIO_BARS);
  const [finalDraft, setFinalDraft] = useState("");
  const [interimDraft, setInterimDraft] = useState("");
  const [confirmExitOpen, setConfirmExitOpen] = useState(false);
  const [speechSupported] = useState(() =>
    Boolean(getSpeechRecognitionConstructor())
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const meterFrameRef = useRef<number | null>(null);
  const activeSubmissionIdRef = useRef<string | null>(null);
  const noticeTimerRef = useRef<number | null>(null);
  const audioElementRef = useRef<HTMLAudioElement | null>(null);
  const audioObjectUrlRef = useRef<string | null>(null);
  const audioCacheRef = useRef<Map<string, Blob>>(new Map());
  const speechRequestSeqRef = useRef(0);

  const selectedVoice = config.voiceName ?? "Kore";

  const revokeActiveAudioUrl = useCallback(() => {
    if (audioElementRef.current) {
      audioElementRef.current.pause();
      audioElementRef.current.onended = null;
      audioElementRef.current.onerror = null;
      audioElementRef.current = null;
    }
    if (audioObjectUrlRef.current) {
      URL.revokeObjectURL(audioObjectUrlRef.current);
      audioObjectUrlRef.current = null;
    }
  }, []);

  const stopSpeechOutput = useCallback(() => {
    speechRequestSeqRef.current += 1;
    revokeActiveAudioUrl();
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setIsAiSpeaking(false);
  }, [revokeActiveAudioUrl]);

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

  const speakWithFemaleBrowserFallback = useCallback((text: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const voices = window.speechSynthesis.getVoices();
    const femaleMatch = voices.find((v) =>
      /female|aria|jenny|zira|samantha|victoria|karen|moira|tessa|hazel|susan|libby|sonia/i.test(
        v.name
      )
    );
    if (femaleMatch) {
      utterance.voice = femaleMatch;
    }
    utterance.rate = 1;
    utterance.pitch = 1.05;
    utterance.onstart = () => setIsAiSpeaking(true);
    utterance.onend = () => setIsAiSpeaking(false);
    utterance.onerror = () => setIsAiSpeaking(false);
    window.speechSynthesis.speak(utterance);
  }, []);

  const speakText = useCallback(
    async (
      text: string,
      options?: { messageId?: string; tokenOverride?: string }
    ) => {
      if (isVoiceMuted || typeof window === "undefined") {
        return;
      }

      stopSpeechOutput();
      const requestSeq = speechRequestSeqRef.current;
      const token = options?.tokenOverride ?? session.interviewToken;

      let audioBlob: Blob | null =
        options?.messageId
          ? audioCacheRef.current.get(options.messageId) ?? null
          : null;

      if (!audioBlob && token) {
        const ttsResult = await fetchInterviewSpeechAudio({
          interviewToken: token,
          text,
          voiceName: selectedVoice,
        });

        if (requestSeq !== speechRequestSeqRef.current) {
          return;
        }

        if (ttsResult.ok) {
          audioBlob = ttsResult.audioBlob;
          if (options?.messageId) {
            audioCacheRef.current.set(options.messageId, audioBlob);
          }
        }
      }

      if (requestSeq !== speechRequestSeqRef.current) {
        return;
      }

      if (!audioBlob) {
        speakWithFemaleBrowserFallback(text);
        return;
      }

      const objectUrl = URL.createObjectURL(audioBlob);
      const audio = new Audio(objectUrl);
      audioObjectUrlRef.current = objectUrl;
      audioElementRef.current = audio;

      audio.onended = () => {
        revokeActiveAudioUrl();
        setIsAiSpeaking(false);
      };
      audio.onerror = () => {
        revokeActiveAudioUrl();
        setIsAiSpeaking(false);
      };

      setIsAiSpeaking(true);
      try {
        await audio.play();
      } catch {
        revokeActiveAudioUrl();
        setIsAiSpeaking(false);
      }
    },
    [
      isVoiceMuted,
      revokeActiveAudioUrl,
      selectedVoice,
      session.interviewToken,
      speakWithFemaleBrowserFallback,
      stopSpeechOutput,
    ]
  );

  const triggerNextQuestionReadyBanner = useCallback(() => {
    if (noticeTimerRef.current !== null) {
      window.clearTimeout(noticeTimerRef.current);
    }
    setNextQuestionNotice(true);
    noticeTimerRef.current = window.setTimeout(() => {
      setNextQuestionNotice(false);
    }, 3500);
  }, []);

  useEffect(() => {
    const cache = audioCacheRef.current;
    return () => {
      if (noticeTimerRef.current !== null) {
        window.clearTimeout(noticeTimerRef.current);
      }
      stopMicrophone();
      stopSpeechOutput();
      cache.clear();
    };
  }, [stopMicrophone, stopSpeechOutput]);

  const isCompleted = session.status === "COMPLETED";
  const isActive = session.status === "ACTIVE" && Boolean(session.interviewToken);

  useEffect(() => {
    if (!isActive || !session.expiresAtMs || isCompleted) {
      return;
    }

    const syncRemaining = () => {
      const secsLeft = Math.max(
        0,
        Math.ceil(((session.expiresAtMs ?? 0) - Date.now()) / 1000)
      );
      setRemainingSeconds(secsLeft);
      if (secsLeft <= 0) {
        stopMicrophone();
        stopSpeechOutput();
        completeInterviewSession(candidateId);
      }
    };

    const frame = window.requestAnimationFrame(syncRemaining);
    const interval = window.setInterval(syncRemaining, 1000);

    return () => {
      window.cancelAnimationFrame(frame);
      window.clearInterval(interval);
    };
  }, [
    candidateId,
    completeInterviewSession,
    isActive,
    isCompleted,
    session.expiresAtMs,
    stopMicrophone,
    stopSpeechOutput,
  ]);

  const handleStartReadyInterview = async () => {
    if (isStarting || isActive) {
      return;
    }

    setIsStarting(true);
    setErrorMessage(null);

    const response = await startInterviewSession({
      candidateProfile: profile,
      config,
    });

    setIsStarting(false);

    if (!response.ok) {
      setErrorMessage(response.error.message);
      return;
    }

    const openingId = crypto.randomUUID();
    beginActiveSession(candidateId, {
      sessionId: response.sessionId,
      interviewToken: response.interviewToken,
      startedAtMs: response.startedAtMs,
      expiresAtMs: response.expiresAtMs,
      openingMessage: {
        id: openingId,
        speaker: "AI",
        text: response.reply,
        questionNumber: response.questionNumber,
        topic: response.topic,
        createdAt: new Date().toISOString(),
      },
      topic: response.topic,
      questionNumber: response.questionNumber,
    });

    setRemainingSeconds(
      Math.max(0, Math.ceil((response.expiresAtMs - Date.now()) / 1000))
    );
    triggerNextQuestionReadyBanner();
    void speakText(response.reply, {
      messageId: openingId,
      tokenOverride: response.interviewToken,
    });
  };

  const startMicrophone = async () => {
    if (!isActive || isCompleted || isEvaluatingReply || isListening) {
      return;
    }

    setErrorMessage(null);
    stopSpeechOutput();

    const RecognitionCtor = getSpeechRecognitionConstructor();
    if (!RecognitionCtor) {
      setErrorMessage(
        "Voice recognition is unavailable in this browser. Please type your response in the answer box."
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
          "Microphone access was denied. You can continue answering with the multiline text box."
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
          `Microphone input interrupted (${event.error}). Retry mic or type your answer.`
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
    if (
      !isActive ||
      isEvaluatingReply ||
      isCompleted ||
      !session.interviewToken ||
      activeSubmissionIdRef.current !== null
    ) {
      return;
    }

    stopMicrophone();
    const combinedReply = `${finalDraft} ${interimDraft}`.trim();
    if (!combinedReply) {
      setErrorMessage("Please enter your answer or speak into the microphone.");
      return;
    }

    // Commit interim speech into the editable box cleanly while keeping the draft intact on failure.
    setFinalDraft(combinedReply);
    setInterimDraft("");

    const submissionId = crypto.randomUUID();
    activeSubmissionIdRef.current = submissionId;
    setIsEvaluatingReply(true);
    setErrorMessage(null);
    setNextQuestionNotice(false);

    const messagesForApi = [
      ...session.messages.map((m) => ({ speaker: m.speaker, text: m.text })),
      { speaker: "CANDIDATE" as const, text: combinedReply },
    ];

    const response = await requestInterviewTurn({
      interviewToken: session.interviewToken,
      submissionId,
      latestAnswer: combinedReply,
      messages: messagesForApi,
    });

    activeSubmissionIdRef.current = null;
    setIsEvaluatingReply(false);

    if (!response.ok) {
      if (
        response.error.code === "SESSION_EXPIRED" ||
        (response.error.code === "TIMEOUT" && !response.error.retryable)
      ) {
        completeInterviewSession(candidateId);
      }
      setErrorMessage(response.error.message);
      return;
    }

    const candidateMessage = {
      id: crypto.randomUUID(),
      speaker: "CANDIDATE" as const,
      text: combinedReply,
      createdAt: new Date().toISOString(),
    };
    appendCandidateReply(candidateId, candidateMessage);
    setFinalDraft("");
    setInterimDraft("");

    const aiMessageId = crypto.randomUUID();
    applyAiTurnUpdate(candidateId, {
      interviewToken: response.interviewToken,
      aiMessage: {
        id: aiMessageId,
        speaker: "AI",
        text: response.reply,
        questionNumber: response.questionNumber,
        topic: response.topic,
        createdAt: new Date().toISOString(),
      },
      topic: response.topic,
      questionNumber: response.questionNumber,
      shouldConclude: response.shouldConclude,
    });

    if (response.shouldConclude) {
      stopMicrophone();
      stopSpeechOutput();
    } else {
      triggerNextQuestionReadyBanner();
      void speakText(response.reply, {
        messageId: aiMessageId,
        tokenOverride: response.interviewToken,
      });
    }
  };

  const handleFinishAndEvaluate = () => {
    stopMicrophone();
    stopSpeechOutput();
    completeInterviewSession(candidateId);
    onViewReport();
  };

  const handleDiscardAndExit = () => {
    stopMicrophone();
    stopSpeechOutput();
    resetInterviewSession(candidateId);
    onExitDiscard();
  };

  const candidateName = profile.personalInfo.fullName ?? "Candidate";
  const candidateReplyCount = session.messages.filter(
    (m) => m.speaker === "CANDIDATE"
  ).length;
  const latestAiMessage = [...session.messages]
    .reverse()
    .find((m) => m.speaker === "AI");
  const displayedDraft = `${finalDraft}${interimDraft ? ` ${interimDraft}` : ""}`;

  // PRE-INTERVIEW READY LOBBY (before interview begins)
  if (!isActive && !isCompleted && session.messages.length === 0) {
    return (
      <div className="mx-auto max-w-3xl space-y-6 rounded-xl border border-neutral-800 bg-neutral-950 p-6 sm:p-8">
        <div className="flex items-start gap-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-neutral-700 bg-black text-white">
            <UserCheck className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
              AI Technical Interviewer Ready
            </p>
            <h1 className="text-xl font-semibold text-white sm:text-2xl">
              Are you ready to start your interview, {candidateName}?
            </h1>
            <p className="text-sm leading-relaxed text-neutral-300">
              Your interviewer Maya (Gemini voice:{" "}
              <strong className="text-white">{selectedVoice}</strong>) will
              welcome you and begin a structured{" "}
              <strong className="text-white">{config.durationMinutes}-minute</strong>{" "}
              session tailored to your resume, projects, and selected focus
              areas. The countdown timer only starts once you click ready below.
            </p>
          </div>
        </div>

        <div className="grid gap-3 rounded-lg border border-neutral-800 bg-black p-4 sm:grid-cols-3">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-neutral-500">
              Role
            </p>
            <p className="mt-0.5 text-sm font-medium text-white">
              {config.role}
            </p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wider text-neutral-500">
              Difficulty
            </p>
            <p className="mt-0.5 text-sm font-medium text-white">
              {config.difficulty}
            </p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wider text-neutral-500">
              Duration
            </p>
            <p className="mt-0.5 text-sm font-medium text-white">
              {config.durationMinutes} minutes
            </p>
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-medium text-neutral-400">
            Selected Focus Technologies
          </p>
          <div className="flex flex-wrap gap-2">
            {config.selectedTechnologies.map((tech) => (
              <span
                key={tech}
                className="rounded-full border border-neutral-800 bg-black px-3 py-1 text-xs text-neutral-200"
              >
                {tech}
              </span>
            ))}
          </div>
        </div>

        {isStarting ? (
          <div className="rounded-lg border border-neutral-800 bg-black p-4">
            <CircularBars
              size="sm"
              label="Preparing your personalized opening question..."
            />
          </div>
        ) : null}

        {errorMessage ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-red-900 bg-red-950/60 p-3 text-xs text-red-200"
          >
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0"
              aria-hidden="true"
            />
            <span>{errorMessage}</span>
          </div>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-800 pt-5">
          <button
            type="button"
            onClick={() => window.history.back()}
            className="text-xs font-medium text-neutral-400 underline underline-offset-4 hover:text-white"
          >
            Change Configuration
          </button>

          <MagneticLiquidButton
            type="button"
            variant="primary"
            disabled={isStarting}
            onClick={() => void handleStartReadyInterview()}
          >
            {isStarting ? "Starting Interview..." : "I'm Ready — Start Interview"}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </MagneticLiquidButton>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-neutral-800 bg-neutral-950 p-4 sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-neutral-700 bg-black px-2.5 py-0.5 text-[11px] font-medium text-white">
                {isCompleted ? "Completed" : "In Progress"}
              </span>
              <span className="text-xs font-medium text-neutral-400">
                {config.role} • {config.difficulty} • {config.durationMinutes}{" "}
                min
              </span>
            </div>
            <h1 className="text-lg font-semibold text-white sm:text-xl">
              Step 4: AI Technical Interview
            </h1>
            {session.currentTopic ? (
              <p className="text-xs text-neutral-400">
                Current Focus:{" "}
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
                  Voice Off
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
                onClick={() =>
                  void speakText(latestAiMessage.text, {
                    messageId: latestAiMessage.id,
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-full border border-neutral-700 bg-black px-3 py-1.5 text-xs font-medium text-neutral-200 hover:border-neutral-500 hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Replay
              </button>
            ) : null}

            {!isCompleted ? (
              <button
                type="button"
                onClick={() => setConfirmExitOpen((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-full border border-neutral-800 bg-black px-3 py-1.5 text-xs font-medium text-neutral-300 hover:border-red-700 hover:text-red-300"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                Exit Interview
              </button>
            ) : null}
          </div>
        </div>

        {confirmExitOpen && !isCompleted ? (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-neutral-800 bg-black px-4 py-3">
            <p className="text-xs text-neutral-300">
              {candidateReplyCount > 0
                ? "Finish now to generate your performance report from completed responses, or discard this interview?"
                : "Discard this interview session and return to Step 1?"}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              {candidateReplyCount > 0 ? (
                <button
                  type="button"
                  onClick={handleFinishAndEvaluate}
                  className="rounded-full bg-white px-3.5 py-1.5 text-xs font-medium text-black hover:bg-neutral-200"
                >
                  End &amp; View Report
                </button>
              ) : null}
              <button
                type="button"
                onClick={handleDiscardAndExit}
                className="rounded-full border border-red-800 bg-red-950/60 px-3.5 py-1.5 text-xs font-medium text-red-200 hover:bg-red-900/60"
              >
                Discard Session
              </button>
              <button
                type="button"
                onClick={() => setConfirmExitOpen(false)}
                className="rounded-full border border-neutral-700 px-3 py-1.5 text-xs font-medium text-neutral-300 hover:text-white"
              >
                Continue Interview
              </button>
            </div>
          </div>
        ) : null}
      </div>

      {isCompleted ? (
        <div className="flex flex-col items-center justify-between gap-4 rounded-xl border border-white/40 bg-neutral-950 p-5 text-center sm:flex-row sm:text-left">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-white">
              Interview Complete — Ready for Final Evaluation
            </h2>
            <p className="text-sm text-neutral-300">
              All submitted answers are recorded. Click below to generate your
              structured performance report and improvement roadmap.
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
          aria-label="AI interviewer conversation"
          className="space-y-4 rounded-xl border border-neutral-800 bg-neutral-950 p-4 sm:p-5 lg:col-span-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-800 pb-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-full border border-neutral-700 bg-black text-xs font-semibold text-white">
                AI
              </span>
              <div>
                <p className="text-xs font-semibold text-white">
                  Maya — Technical Interviewer ({selectedVoice})
                </p>
                <p className="text-[11px] text-neutral-400">
                  Question {Math.max(1, session.currentQuestionNumber)}
                  {isAiSpeaking ? " • Speaking" : ""}
                </p>
              </div>
            </div>

            {nextQuestionNotice ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-neutral-700 bg-black px-2.5 py-0.5 text-[11px] font-medium text-white">
                <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                Next question ready
              </span>
            ) : null}
          </div>

          {latestAiMessage ? (
            <div className="rounded-xl border border-neutral-700 bg-black p-4">
              <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                Current Question #{latestAiMessage.questionNumber ?? 1}
              </p>
              <p className="text-sm leading-relaxed text-white sm:text-base">
                {latestAiMessage.text}
              </p>
            </div>
          ) : null}

          <div className="max-h-[280px] space-y-2.5 overflow-y-auto pr-1">
            {session.messages.map((message) => (
              <div
                key={message.id}
                className={`rounded-lg border p-3 text-xs leading-relaxed sm:text-sm ${
                  message.speaker === "AI"
                    ? "border-neutral-800 bg-black/70 text-neutral-200"
                    : "border-neutral-700 bg-neutral-900 text-white"
                }`}
              >
                <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
                  {message.speaker === "AI"
                    ? `Maya (Q${message.questionNumber ?? ""})`
                    : candidateName}
                </p>
                <p>{message.text}</p>
              </div>
            ))}

            {isEvaluatingReply ? (
              <div className="rounded-lg border border-neutral-800 bg-black p-3.5">
                <CircularBars
                  size="sm"
                  label="Evaluating your answer and preparing the next question..."
                />
              </div>
            ) : null}
          </div>
        </section>

        <section
          aria-label="Candidate response area"
          className="flex flex-col justify-between space-y-4 rounded-xl border border-neutral-800 bg-neutral-950 p-4 sm:p-5 lg:col-span-5"
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
                Your Response (Text or Voice)
              </h2>
              {isListening ? (
                <span className="text-xs font-medium text-white">
                  Mic Listening...
                </span>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="candidate-answer-input"
                className="text-xs font-medium text-neutral-400"
              >
                Answer Box
              </label>
              <textarea
                id="candidate-answer-input"
                rows={6}
                disabled={isCompleted || isEvaluatingReply}
                value={displayedDraft}
                onChange={(e) => {
                  setInterimDraft("");
                  setFinalDraft(e.target.value);
                }}
                placeholder="Type your detailed technical explanation here, or use the microphone button below to dictate live..."
                className="w-full rounded-lg border border-neutral-800 bg-black p-3.5 text-sm leading-relaxed text-white placeholder:text-neutral-500 focus:border-white focus:outline-none disabled:opacity-50"
              />
            </div>

            <div className="flex items-center justify-between gap-3 rounded-xl border border-neutral-800 bg-black px-3.5 py-2.5">
              <button
                type="button"
                disabled={isCompleted || isEvaluatingReply || !speechSupported}
                onClick={
                  isListening ? stopMicrophone : () => void startMicrophone()
                }
                aria-label={
                  isListening ? "Stop microphone" : "Start voice microphone"
                }
                className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border transition-colors disabled:opacity-50 ${
                  isListening
                    ? "border-white bg-white text-black"
                    : "border-neutral-700 bg-neutral-950 text-white hover:border-white"
                }`}
              >
                {isListening ? (
                  <MicOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Mic className="h-4 w-4" aria-hidden="true" />
                )}
              </button>

              <div
                aria-hidden="true"
                className="flex h-8 flex-1 items-end justify-center gap-1"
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

              <span className="text-[11px] text-neutral-400">
                {speechSupported ? "Optional Mic" : "Text Mode"}
              </span>
            </div>

            {errorMessage ? (
              <div
                role="alert"
                className="flex flex-wrap items-start justify-between gap-2 rounded-lg border border-red-900 bg-red-950/60 px-3 py-2 text-xs text-red-200"
              >
                <div className="flex items-start gap-2">
                  <AlertCircle
                    className="mt-0.5 h-3.5 w-3.5 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{errorMessage}</span>
                </div>
                {!isCompleted && !isEvaluatingReply && displayedDraft.trim() ? (
                  <button
                    type="button"
                    onClick={() => void submitAnswer()}
                    className="rounded border border-red-700 bg-red-900/60 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-red-800/70"
                  >
                    Retry Send
                  </button>
                ) : null}
              </div>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-neutral-800 pt-4">
            {candidateReplyCount > 0 && !isCompleted ? (
              <button
                type="button"
                onClick={handleFinishAndEvaluate}
                className="text-xs font-medium text-neutral-400 underline underline-offset-4 hover:text-white"
              >
                Finish &amp; View Report
              </button>
            ) : (
              <span className="text-xs text-neutral-500">
                {candidateReplyCount} answer(s) submitted
              </span>
            )}

            {!isCompleted ? (
              <MagneticLiquidButton
                type="button"
                variant="primary"
                size="sm"
                disabled={isEvaluatingReply || !displayedDraft.trim()}
                onClick={() => void submitAnswer()}
              >
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
                Submit Answer
              </MagneticLiquidButton>
            ) : null}
          </div>
        </section>
      </div>
    </div>
  );
}
