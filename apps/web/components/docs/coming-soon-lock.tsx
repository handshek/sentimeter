import type { ReactNode } from "react";
import { Badge } from "@workspace/ui/components/badge";
import { cn } from "@workspace/ui/lib/utils";

// Covers placeholder text that must not read as a real command: the blurred
// copy is inert and hidden from assistive tech, and the badge names the state.
export function ComingSoonLock({
  label,
  className,
  children,
}: {
  label: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn("relative", className)}>
      <div inert aria-hidden="true" className="select-none blur-[3px]">
        {children}
      </div>
      <div className="absolute inset-0 flex items-center justify-center">
        <Badge variant="outline" className="h-6 bg-background">
          <span className="sr-only">{label} </span>Coming soon
        </Badge>
      </div>
    </div>
  );
}
