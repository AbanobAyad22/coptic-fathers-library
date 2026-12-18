import { useCallback, useEffect, useRef, useState } from "react";

import { supabase } from "@/integrations/supabase/client";

const ICE: RTCConfiguration = { iceServers: [{ urls: "stun:stun.l.google.com:19302" }] };

type Signal = {
  from: string;
  to: string;
  kind: "offer" | "answer" | "ice";
  data: RTCSessionDescriptionInit | RTCIceCandidateInit;
};

type Peer = { pc: RTCPeerConnection; audio: HTMLAudioElement; queued: RTCIceCandidateInit[] };

export type CallStatus = "idle" | "connecting" | "in-call";

/**
 * Audio call for a reading group: a WebRTC mesh signalled through a Supabase Realtime channel.
 * Presence on the channel tells who is in the call; the peer with the larger user id sends the offer.
 */
export function useGroupCall(groupId: string, userId: string) {
  const [status, setStatus] = useState<CallStatus>("idle");
  const [participants, setParticipants] = useState<string[]>([]);
  const [muted, setMuted] = useState(false);
  const [error, setError] = useState("");

  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const peers = useRef(new Map<string, Peer>());
  const joined = useRef(false);

  const closePeer = useCallback((id: string) => {
    const peer = peers.current.get(id);
    if (!peer) return;
    peer.pc.close();
    peer.audio.srcObject = null;
    peer.audio.remove();
    peers.current.delete(id);
  }, []);

  const send = useCallback((signal: Signal) => {
    void channelRef.current?.send({ type: "broadcast", event: "signal", payload: signal });
  }, []);

  const ensurePeer = useCallback(
    (id: string): Peer | null => {
      const existing = peers.current.get(id);
      if (existing) return existing;
      const stream = streamRef.current;
      if (!stream) return null;
      const pc = new RTCPeerConnection(ICE);
      const audio = document.createElement("audio");
      audio.autoplay = true;
      audio.hidden = true;
      document.body.appendChild(audio);
      stream.getTracks().forEach((t) => pc.addTrack(t, stream));
      pc.onicecandidate = (e) => {
        if (e.candidate) send({ from: userId, to: id, kind: "ice", data: e.candidate.toJSON() });
      };
      pc.ontrack = (e) => {
        audio.srcObject = e.streams[0] ?? null;
        void audio.play().catch(() => undefined);
      };
      pc.onconnectionstatechange = () => {
        if (pc.connectionState === "failed" || pc.connectionState === "closed") closePeer(id);
      };
      const peer = { pc, audio, queued: [] };
      peers.current.set(id, peer);
      return peer;
    },
    [closePeer, send, userId],
  );

  const offerTo = useCallback(
    async (id: string) => {
      const peer = ensurePeer(id);
      if (!peer) return;
      const offer = await peer.pc.createOffer();
      await peer.pc.setLocalDescription(offer);
      send({ from: userId, to: id, kind: "offer", data: offer });
    },
    [ensurePeer, send, userId],
  );

  const onSignal = useCallback(
    async (s: Signal) => {
      if (s.to !== userId || !joined.current) return;
      const peer = ensurePeer(s.from);
      if (!peer) return;
      const { pc } = peer;
      if (s.kind === "offer") {
        await pc.setRemoteDescription(s.data as RTCSessionDescriptionInit);
        for (const c of peer.queued.splice(0)) await pc.addIceCandidate(c);
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        send({ from: userId, to: s.from, kind: "answer", data: answer });
      } else if (s.kind === "answer") {
        if (pc.signalingState === "have-local-offer") {
          await pc.setRemoteDescription(s.data as RTCSessionDescriptionInit);
          for (const c of peer.queued.splice(0)) await pc.addIceCandidate(c);
          setStatus("in-call");
        }
      } else if (pc.remoteDescription) {
        await pc.addIceCandidate(s.data as RTCIceCandidateInit);
      } else {
        peer.queued.push(s.data as RTCIceCandidateInit);
      }
    },
    [ensurePeer, send, userId],
  );

  useEffect(() => {
    const channel = supabase.channel(`call-${groupId}`, {
      config: { presence: { key: userId }, broadcast: { self: false } },
    });
    channelRef.current = channel;
    channel
      .on("presence", { event: "sync" }, () => {
        const ids = Object.keys(channel.presenceState());
        setParticipants(ids);
        if (!joined.current) return;
        for (const id of ids) {
          if (id !== userId && userId > id && !peers.current.has(id)) void offerTo(id);
        }
        for (const id of [...peers.current.keys()]) if (!ids.includes(id)) closePeer(id);
        if (ids.length <= 1) setStatus("connecting");
      })
      .on("broadcast", { event: "signal" }, ({ payload }: { payload: Signal }) => {
        void onSignal(payload).catch(() => undefined);
      })
      .subscribe();

    const currentPeers = peers.current;
    return () => {
      joined.current = false;
      for (const id of [...currentPeers.keys()]) closePeer(id);
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      channelRef.current = null;
      void supabase.removeChannel(channel);
    };
  }, [groupId, userId, offerTo, onSignal, closePeer]);

  const join = useCallback(async () => {
    if (joined.current) return;
    setError("");
    if (!navigator.mediaDevices?.getUserMedia) {
      setError("المتصفح لا يدعم المكالمات الصوتية.");
      return;
    }
    try {
      streamRef.current = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true },
      });
    } catch {
      setError("لم يُسمح باستخدام الميكروفون. فعّل الإذن من إعدادات المتصفح.");
      return;
    }
    joined.current = true;
    setMuted(false);
    setStatus("connecting");
    await channelRef.current?.track({ userId });
  }, [userId]);

  const leave = useCallback(async () => {
    joined.current = false;
    await channelRef.current?.untrack();
    for (const id of [...peers.current.keys()]) closePeer(id);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setStatus("idle");
  }, [closePeer]);

  const toggleMute = useCallback(() => {
    const next = !muted;
    streamRef.current?.getAudioTracks().forEach((t) => (t.enabled = !next));
    setMuted(next);
  }, [muted]);

  return { status, participants, muted, error, join, leave, toggleMute };
}
