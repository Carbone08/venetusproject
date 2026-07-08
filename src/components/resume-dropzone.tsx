import { useRef, useState } from "react";
import { toast } from "sonner";
import { CheckCircle2, Loader2, UploadCloud, XCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/field";

export interface ResumeFile {
  path: string;
  fileName: string;
}

interface ResumeDropzoneProps {
  userId: string;
  value: ResumeFile | null;
  onChange: (file: ResumeFile | null) => void;
  resumeText: string;
  onResumeTextChange: (text: string) => void;
}

const MAX_SIZE_BYTES = 8 * 1024 * 1024;

function sanitizeFileName(name: string) {
  return name.replace(/[^a-zA-Z0-9.\-_]/g, "_");
}

export function ResumeDropzone({
  userId,
  value,
  onChange,
  resumeText,
  onResumeTextChange,
}: ResumeDropzoneProps) {
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleFile(file: File) {
    if (file.type !== "application/pdf") {
      toast.error("Envie o currículo em PDF.");
      return;
    }
    if (file.size > MAX_SIZE_BYTES) {
      toast.error("O arquivo deve ter até 8MB.");
      return;
    }

    setUploading(true);
    const path = `${userId}/${Date.now()}-${sanitizeFileName(file.name)}`;
    const { error } = await supabase.storage.from("resumes").upload(path, file, {
      contentType: "application/pdf",
      upsert: false,
    });
    setUploading(false);

    if (error) {
      toast.error(`Não foi possível enviar o currículo: ${error.message}`);
      return;
    }

    onChange({ path, fileName: file.name });
    toast.success(`Currículo "${file.name}" enviado`);
  }

  return (
    <div className="space-y-5">
      {value ? (
        <div className="flex items-center justify-between rounded-xl border border-success/30 bg-success/5 p-4">
          <div className="flex items-center gap-2 text-sm font-medium text-foreground">
            <CheckCircle2 className="size-5 text-success" aria-hidden />
            {value.fileName}
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              onChange(null);
              if (inputRef.current) inputRef.current.value = "";
            }}
          >
            <XCircle className="mr-1 size-4" aria-hidden /> Trocar arquivo
          </Button>
        </div>
      ) : (
        <label
          htmlFor="resume-file"
          className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border/80 bg-muted/30 p-8 text-center transition-colors hover:border-primary/50 hover:bg-primary/5"
        >
          {uploading ? (
            <Loader2 className="size-8 animate-spin text-primary" aria-hidden />
          ) : (
            <UploadCloud className="size-8 text-primary" aria-hidden />
          )}
          <span className="text-sm font-medium text-foreground">
            {uploading
              ? "Enviando currículo..."
              : "Arraste seu currículo (PDF) ou clique para enviar"}
          </span>
          <span className="text-xs text-muted-foreground">
            Extraímos automaticamente competências, formação e certificações
          </span>
          <input
            ref={inputRef}
            id="resume-file"
            type="file"
            accept="application/pdf"
            className="sr-only"
            disabled={uploading}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void handleFile(f);
            }}
          />
        </label>
      )}

      <div className="relative text-center text-xs uppercase tracking-wider text-muted-foreground">
        <span className="relative bg-card px-3">ou cole o texto abaixo</span>
        <div className="absolute inset-x-0 top-1/2 -z-10 h-px bg-border" />
      </div>
      <Field label="Currículo (texto)">
        <Textarea
          rows={7}
          value={resumeText}
          onChange={(e) => onResumeTextChange(e.target.value)}
          placeholder="Resumo profissional, competências, formação..."
        />
      </Field>
    </div>
  );
}
