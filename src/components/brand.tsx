import { ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";

export function Brand({ inverse = false, compact = false }: { inverse?: boolean; compact?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-elegant">
        <ShieldCheck className="size-5" strokeWidth={2.2} />
      </div>
      {!compact && (
        <div className="min-w-0 leading-none">
          <div className={cn("font-display text-[17px] font-bold tracking-tight", inverse ? "text-navy-foreground" : "text-foreground")}>
            CyberExam <span className="text-primary">Academy</span>
          </div>
          <div className={cn("mt-1.5 text-[9px] font-semibold uppercase tracking-[0.22em]", inverse ? "text-navy-muted" : "text-muted-foreground")}>
            Officer & Practitioner
          </div>
        </div>
      )}
    </div>
  );
}
