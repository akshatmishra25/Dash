"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Daily, {
  type DailyCall,
  type DailyEventObjectParticipantLeft,
  type DailyEventObjectTrack,
  type DailyParticipant,
} from "@daily-co/daily-js";

export type DailyStatus = "idle" | "joining" | "waiting" | "connected" | "left" | "error";

export function useDailyCall() {
  const [status, setStatus] = useState<DailyStatus>("idle");
  const [muted, setMuted] = useState(false);
  const [partnerOnline, setPartnerOnline] = useState(false);
  const [partnerMuted, setPartnerMuted] = useState(false);
  const [partnerName, setPartnerName] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const callRef = useRef<DailyCall | null>(null);
  const audioElementsRef = useRef<Map<string, HTMLAudioElement>>(new Map());

  const clearAudioElements = useCallback(() => {
    for (const audioEl of audioElementsRef.current.values()) {
      audioEl.srcObject = null;
      audioEl.remove();
    }
    audioElementsRef.current.clear();
  }, []);

  const syncParticipants = useCallback((call: DailyCall) => {
    const all = Object.values(call.participants()) as DailyParticipant[];
    const remote = all.find((p) => !p.local) ?? null;
    if (remote) {
      setPartnerOnline(true);
      setPartnerMuted(!remote.audio);
      setPartnerName(remote.user_name || null);
      setStatus("connected");
    } else {
      setPartnerOnline(false);
      setPartnerMuted(false);
      setPartnerName(null);
      setStatus((prev) => (prev === "connected" ? "waiting" : prev));
    }
  }, []);

  useEffect(() => {
    return () => {
      clearAudioElements();
      const existing = callRef.current;
      callRef.current = null;
      if (existing) {
        void existing.destroy();
      }
    };
  }, [clearAudioElements]);

  const joinRoom = useCallback(
    async ({ roomUrl, token }: { roomUrl: string; token: string }): Promise<boolean> => {
      setError(null);
      setStatus("joining");

      try {
        if (callRef.current) {
          await callRef.current.destroy();
          callRef.current = null;
        }
        clearAudioElements();

        const call = Daily.createCallObject({
          audioSource: true,
          videoSource: false,
        });
        callRef.current = call;

        const handleJoined = () => {
          setMuted(!call.localAudio());
          setStatus("waiting");
          syncParticipants(call);
        };

        const handleLeft = () => {
          clearAudioElements();
          setPartnerOnline(false);
          setStatus("left");
        };

        const handleParticipant = () => {
          syncParticipants(call);
        };

        const handleParticipantLeft = (event: DailyEventObjectParticipantLeft) => {
          if (event?.participant?.session_id) {
            const el = audioElementsRef.current.get(event.participant.session_id);
            if (el) {
              el.srcObject = null;
              el.remove();
              audioElementsRef.current.delete(event.participant.session_id);
            }
          }
          syncParticipants(call);
        };

        const handleTrackStarted = (event: DailyEventObjectTrack | undefined) => {
          if (!event?.participant || event.participant.local) return;
          if (event.track.kind !== "audio") return;

          const sessionId = event.participant.session_id;
          let audioEl = audioElementsRef.current.get(sessionId);
          if (!audioEl) {
            audioEl = document.createElement("audio");
            audioEl.autoplay = true;
            audioEl.setAttribute("playsinline", "true");
            document.body.appendChild(audioEl);
            audioElementsRef.current.set(sessionId, audioEl);
          }
          audioEl.srcObject = new MediaStream([event.track]);
          void audioEl.play().catch(() => {
            // Browser may block autoplay until user interacts; joining happens on click gesture.
          });
        };

        const handleTrackStopped = (event: DailyEventObjectTrack | undefined) => {
          if (!event?.participant || event.participant.local) return;
          if (event.track.kind !== "audio") return;

          const el = audioElementsRef.current.get(event.participant.session_id);
          if (el) {
            el.srcObject = null;
          }
        };

        const handleError = (event: { errorMsg?: string } | undefined) => {
          setError(event?.errorMsg ?? "Connection error in the date room.");
          setStatus("error");
        };

        call
          .on("joined-meeting", handleJoined)
          .on("left-meeting", handleLeft)
          .on("participant-joined", handleParticipant)
          .on("participant-updated", handleParticipant)
          .on("participant-left", handleParticipantLeft)
          .on("track-started", handleTrackStarted)
          .on("track-stopped", handleTrackStopped)
          .on("error", handleError);

        await call.join({ url: roomUrl, token });
        return true;
      } catch (caught: unknown) {
        const message =
          caught instanceof Error
            ? caught.message
            : "Could not join the audio room. Check microphone permissions and try again.";
        setError(message);
        setStatus("error");
        return false;
      }
    },
    [clearAudioElements, syncParticipants],
  );

  const leaveRoom = useCallback(async () => {
    const call = callRef.current;
    if (!call) {
      setStatus("left");
      return;
    }
    try {
      await call.leave();
    } finally {
      clearAudioElements();
      setPartnerOnline(false);
    }
  }, [clearAudioElements]);

  const toggleMute = useCallback(() => {
    const call = callRef.current;
    if (!call) return;
    const nextAudioEnabled = !call.localAudio();
    call.setLocalAudio(nextAudioEnabled);
    setMuted(!nextAudioEnabled);
  }, []);

  return {
    status,
    muted,
    partnerOnline,
    partnerMuted,
    partnerName,
    error,
    joinRoom,
    leaveRoom,
    toggleMute,
  };
}
