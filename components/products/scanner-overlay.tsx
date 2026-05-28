import { Loader2, ScanLine } from "lucide-react";
import { cn } from "@/lib/utils";

interface ScannerOverlayProps {
  stateLabel: string;
  isLoading?: boolean;
  isSuccess?: boolean;
}

export function ScannerOverlay({
  stateLabel,
  isLoading = false,
  isSuccess = false,
}: ScannerOverlayProps) {
  return (
    <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-5 text-white">
      <div className="relative z-10 mx-auto rounded-full bg-black/45 px-4 py-2 text-sm backdrop-blur">
        {stateLabel}
      </div>

      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_0%,transparent_34%,rgba(0,0,0,0.62)_35%,rgba(0,0,0,0.72)_100%)]" />

      <div
        className={cn(
          "absolute left-1/2 top-1/2 h-36 w-[78%] max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-lg border-2 border-white shadow-[0_0_0_9999px_rgba(0,0,0,0.36)]",
          isSuccess && "border-success",
        )}
      >
        <div className="absolute left-4 right-4 top-1/2 h-0.5 -translate-y-1/2 bg-white/90" />
        <div className="-left-1 -top-1 h-8 w-8 rounded-tl-lg border-l-4 border-t-4 border-primary" />
        <div className="absolute -right-1 -top-1 h-8 w-8 rounded-tr-lg border-r-4 border-t-4 border-primary" />
        <div className="absolute -bottom-1 -left-1 h-8 w-8 rounded-bl-lg border-b-4 border-l-4 border-primary" />
        <div className="absolute -bottom-1 -right-1 h-8 w-8 rounded-br-lg border-b-4 border-r-4 border-primary" />
      </div>

      <div className="relative z-10 mx-auto mb-2 flex items-center gap-2 rounded-full bg-black/50 px-4 py-2 text-sm backdrop-blur">
        {isLoading ? (
          <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
        ) : (
          <ScanLine aria-hidden="true" className="h-4 w-4" />
        )}
        Align the barcode inside the frame
      </div>
    </div>
  );
}
