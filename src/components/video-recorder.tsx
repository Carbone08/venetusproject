import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { CheckCircle2, Circle, Loader2, RotateCcw, Square, Video, VideoOff } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

export interface RecordedVideo {
  path: string;
}

interface VideoRecorderProps {
  userId: string;
  value: RecordedVideo | null;
  onChange: (video: RecordedVideo | null) => void;
  transcript: string;
  onTranscriptChange: (text: string) => void;
  skipped: boolean;
  onSkip: () => void;
}

const MAX_SECONDS = 90;
const PROMPT_TEXT =
  "Em até 90 segundos, conte por que você quer trabalhar na Azul e destaque sua principal qualificação para a vaga.";

function pickMimeType() {
  const candidates = [
    "video/webm;codecs=vp9,opus",
    "video/webm;codecs=vp8,opus",
    "video/webm",
    "video/mp4",
  ];
  for (const type of candidates) {
    if (typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported?.(type)) return type;
  }
  return "";
}

export function VideoRecorder({
  userId,
  value,
  onChange,
  transcript,
  onTranscriptChange,
  skipped,
  onSkip,
}: VideoRecorderProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const recognitionRef = useRef<any>(null);
  const transcriptRef = useRef("");

  const [supported, setSupported] = useState(true);
  const [cameraReady, setCameraReady] = useState(false);
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [uploading, setUploading] = useState(false);
  const [confirmSkip, setConfirmSkip] = useState(false);

  useEffect(() => {
    setSupported(!!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== "undefined");
    return () => {
      stopStream();
      stopTimer();
      recognitionRef.current?.stop?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function stopStream() {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }

  function stopTimer() {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = null;
  }

  async function activateCamera() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
      setCameraReady(true);
    } catch (err) {
      toast.error(
        "Não foi possível acessar sua câmera/microfone. Verifique as permissões do navegador.",
      );
    }
  }

  function startRecognition() {
    const Ctor = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!Ctor) return;
    const recognition = new Ctor();
    recognition.lang = "pt-BR";
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.onresult = (event: any) => {
      let finalText = transcriptRef.current;
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        if (result.isFinal) finalText += `${result[0].transcript} `;
      }
      transcriptRef.current = finalText;
      onTranscriptChange(finalText.trim());
    };
    recognition.onerror = () => {};
    try {
      recognition.start();
      recognitionRef.current = recognition;
    } catch {
      // já iniciado ou indisponível — segue sem transcrição ao vivo
    }
  }

  function startRecording() {
    if (!streamRef.current) return;
    chunksRef.current = [];
    transcriptRef.current = "";
    onTranscriptChange("");
    const mimeType = pickMimeType();
    const recorder = new MediaRecorder(streamRef.current, mimeType ? { mimeType } : undefined);
    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunksRef.current.push(e.data);
    };
    recorder.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: mimeType || "video/webm" });
      setRecordedBlob(blob);
      setPreviewUrl(URL.createObjectURL(blob));
      stopStream();
      setCameraReady(false);
    };
    recorder.start();
    recorderRef.current = recorder;
    setRecording(true);
    setElapsed(0);
    startRecognition();

    timerRef.current = setInterval(() => {
      setElapsed((s) => {
        if (s + 1 >= MAX_SECONDS) {
          stopRecording();
          return MAX_SECONDS;
        }
        return s + 1;
      });
    }, 1000);
  }

  function stopRecording() {
    stopTimer();
    recognitionRef.current?.stop?.();
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      recorderRef.current.stop();
    }
    setRecording(false);
  }

  function reset() {
    setRecordedBlob(null);
    setPreviewUrl(null);
    setElapsed(0);
    onChange(null);
    onTranscriptChange("");
  }

  async function useThisVideo() {
    if (!recordedBlob) return;
    setUploading(true);
    const extension = recordedBlob.type.includes("mp4") ? "mp4" : "webm";
    const path = `${userId}/${Date.now()}.${extension}`;
    const { error } = await supabase.storage.from("candidate-videos").upload(path, recordedBlob, {
      contentType: recordedBlob.type || "video/webm",
      upsert: false,
    });
    setUploading(false);
    if (error) {
      toast.error(`Não foi possível enviar o vídeo: ${error.message}`);
      return;
    }
    onChange({ path });
    toast.success("Vídeo enviado com sucesso");
  }

  if (skipped) {
    return (
      <div className="rounded-xl border border-border/70 bg-muted/30 p-6 text-center">
        <VideoOff className="mx-auto size-8 text-muted-foreground" aria-hidden />
        <p className="mt-2 text-sm text-muted-foreground">
          Você optou por não gravar um vídeo de apresentação. Sua candidatura seguirá apenas com o
          currículo.
        </p>
        <Button type="button" variant="ghost" size="sm" className="mt-3" onClick={() => onSkip()}>
          Gravar vídeo agora
        </Button>
      </div>
    );
  }

  if (!supported) {
    return (
      <div className="rounded-xl border border-border/70 bg-muted/30 p-6 text-center">
        <VideoOff className="mx-auto size-8 text-muted-foreground" aria-hidden />
        <p className="mt-2 text-sm text-muted-foreground">
          Seu navegador não suporta gravação de vídeo pela câmera. Você pode prosseguir sem vídeo.
        </p>
        <Button type="button" variant="outline" size="sm" className="mt-3" onClick={onSkip}>
          Prosseguir sem vídeo
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <p className="rounded-lg bg-muted/40 p-3 text-sm text-muted-foreground">{PROMPT_TEXT}</p>

      <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-border/70 bg-black">
        {previewUrl ? (
          <video src={previewUrl} controls className="size-full object-cover" />
        ) : (
          <video ref={videoRef} muted playsInline className="size-full scale-x-[-1] object-cover" />
        )}
        {recording && (
          <div className="absolute left-3 top-3 flex items-center gap-1.5 rounded-full bg-destructive/90 px-2.5 py-1 text-xs font-medium text-white">
            <Circle className="size-2 animate-pulse fill-white" aria-hidden />
            {elapsed}s / {MAX_SECONDS}s
          </div>
        )}
        {!cameraReady && !previewUrl && (
          <div className="absolute inset-0 flex items-center justify-center">
            <Button type="button" onClick={activateCamera} className="shadow-soft">
              <Video className="mr-1.5 size-4" aria-hidden /> Ativar câmera
            </Button>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-2">
          {cameraReady && !recording && !previewUrl && (
            <Button type="button" onClick={startRecording}>
              <Circle className="mr-1.5 size-3 fill-current" aria-hidden /> Iniciar gravação
            </Button>
          )}
          {recording && (
            <Button type="button" variant="destructive" onClick={stopRecording}>
              <Square className="mr-1.5 size-4" aria-hidden /> Parar gravação
            </Button>
          )}
          {previewUrl && !value && (
            <>
              <Button type="button" variant="outline" onClick={reset}>
                <RotateCcw className="mr-1.5 size-4" aria-hidden /> Regravar
              </Button>
              <Button type="button" onClick={useThisVideo} disabled={uploading}>
                {uploading ? (
                  <Loader2 className="mr-1.5 size-4 animate-spin" aria-hidden />
                ) : (
                  <CheckCircle2 className="mr-1.5 size-4" aria-hidden />
                )}
                Usar este vídeo
              </Button>
            </>
          )}
          {value && (
            <div className="flex items-center gap-2 text-sm font-medium text-success">
              <CheckCircle2 className="size-4" aria-hidden /> Vídeo anexado
              <Button type="button" variant="ghost" size="sm" onClick={reset}>
                Regravar
              </Button>
            </div>
          )}
        </div>

        {!value && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-muted-foreground"
            onClick={() => {
              if (!confirmSkip) {
                setConfirmSkip(true);
                return;
              }
              stopStream();
              stopTimer();
              onSkip();
            }}
          >
            {confirmSkip ? "Confirmar: pular gravação de vídeo" : "Pular gravação de vídeo"}
          </Button>
        )}
      </div>

      {transcript && (
        <div className="rounded-lg border border-border/60 bg-muted/30 p-3 text-xs text-muted-foreground">
          <span className="font-medium text-foreground">Transcrição ao vivo: </span>
          {transcript}
        </div>
      )}
    </div>
  );
}
