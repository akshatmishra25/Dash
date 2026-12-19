"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  BolnaWebCall,
  type CallEndInfo,
  type CallError,
  type CallState,
  type TranscriptLine,
} from "@bolna/web-call";

export type BolnaAvailability = "checking" | "ready" | "unconfigured";

const ERROR_MESSAGES: Record<CallError["code"], string> = {
  mint_failed: "Couldn’t start a voice session with Mira right now. Check the server setup or try demo mode.",
  at_capacity: "Mira’s lines are all busy for a moment. Give it a few seconds and try again.",
  microphone_denied: "Microphone access was blocked. Allow the mic in your browser settings and try again.",
  connect_failed: "Couldn’t connect to the call. Check your connection and try again.",
  call_rejected: "The call couldn’t go through. Double-check the Bolna agent settings and try again.",
  autoplay_blocked: "Your browser blocked audio playback. Tap Answer call again to start the sound.",
  already_active: "A call with Mira is already running in this tab.",
};

export function describeBolnaError(error: CallError): string {
  return ERROR_MESSAGES[error.code] ?? error.message ?? "Something went wrong starting the call.";
}

export function useBolnaCall(sessionUrl = "/api/bolna-session") {
  const [availability, setAvailability] = useState<BolnaAvailability>("checking");
  const [state, setState] = useState<CallState>("idle");
  const [transcript, setTranscript] = useState<TranscriptLine[]>([]);
  const [volumeLevel, setVolumeLevel] = useState(0);
  const [muted, setMuted] = useState(false);
  const [runId, setRunId] = useState<string | null>(null);
  const [connectedAt, setConnectedAt] = useState<number | null>(null);
  const [error, setError] = useState<CallError | null>(null);
  const [endReason, setEndReason] = useState<string | null>(null);

  const callRef = useRef<BolnaWebCall | null>(null);
  const activeSessionUrlRef = useRef(sessionUrl);

  useEffect(() => {
    activeSessionUrlRef.current = sessionUrl;
  }, [sessionUrl]);

  // Check whether the server has Bolna credentials configured.
  useEffect(() => {
    const controller = new AbortController();
    fetch(sessionUrl, { method: "GET", cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) return { configured: false };
        const data = (await response.json()) as { configured?: boolean };
        return { configured: Boolean(data.configured) };
      })
      .then(({ configured }) => {
        setAvailability(configured ? "ready" : "unconfigured");
      })
      .catch((fetchError: unknown) => {
        if (fetchError instanceof DOMException && fetchError.name === "AbortError") return;
        setAvailability("unconfigured");
      });

    return () => controller.abort();
  }, [sessionUrl]);

  // Always release the microphone and WebRTC session on unmount.
  useEffect(() => {
    return () => {
      const existing = callRef.current;
      callRef.current = null;
      if (existing) {
        void existing.stop();
      }
    };
  }, []);

  const ensureClient = useCallback(() => {
    if (callRef.current) return callRef.current;

    const client = new BolnaWebCall({
      sessionUrl: activeSessionUrlRef.current,
      transcript: "interim",
    });

    client.on("state-change", (nextState: CallState) => {
      setState(nextState);
      if (nextState === "active") {
        setRunId(client.getRunId());
      }
      if (nextState === "ended" || nextState === "idle") {
        setVolumeLevel(0);
      }
    });

    client.on("call-start", () => {
      setRunId(client.getRunId());
      setConnectedAt(Date.now());
      setError(null);
      setEndReason(null);
    });

    client.on("call-end", (info: CallEndInfo) => {
      setEndReason(info.reason);
      setVolumeLevel(0);
      setMuted(false);
    });

    client.on("error", (callError: CallError) => {
      setError(callError);
    });

    client.on("volume-level", (level: number) => {
      setVolumeLevel(level);
    });

    client.on("transcript", () => {
      setTranscript([...client.getTranscript()]);
    });

    callRef.current = client;
    return client;
  }, []);

  const startCall = useCallback(
    async (userData?: Record<string, unknown>): Promise<boolean> => {
      const client = ensureClient();
      setError(null);
      setEndReason(null);
      setTranscript([]);
      setMuted(false);
      setRunId(null);
      setConnectedAt(null);

      try {
        await client.start(userData ? { userData } : undefined);
        setRunId(client.getRunId());
        return true;
      } catch (caught: unknown) {
        // The SDK also emits "error" before rejecting; keep a fallback just in case.
        if (caught && typeof caught === "object" && "code" in caught && "message" in caught) {
          setError(caught as CallError);
        }
        return false;
      }
    },
    [ensureClient],
  );

  const endCall = useCallback(async () => {
    const client = callRef.current;
    if (!client) return;
    await client.stop();
    setMuted(false);
    setVolumeLevel(0);
  }, []);

  const toggleMute = useCallback(() => {
    const client = callRef.current;
    if (!client) return;
    const next = !client.isMuted();
    client.setMuted(next);
    setMuted(next);
  }, []);

  const resetCall = useCallback(() => {
    setError(null);
    setEndReason(null);
    setTranscript([]);
    setVolumeLevel(0);
    setMuted(false);
    setRunId(null);
    setConnectedAt(null);
    setState("idle");
  }, []);

  return {
    availability,
    state,
    transcript,
    volumeLevel,
    muted,
    runId,
    connectedAt,
    error,
    endReason,
    startCall,
    endCall,
    toggleMute,
    resetCall,
  };
}
