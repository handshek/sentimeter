#!/usr/bin/env bash
# Scenario 4 on Next (npm). 4a: ghost + sm removed. 4b: older forwardRef Button (no xs/icon-sm/ghost?). 4c: Base UI dialog patterns.
. "$(dirname "$0")/../common/env.sh"; P="$(dirname "$0")"; CM="$P/../common"; E="$EVID/s4-customised-button"; mkdir -p "$E/s4a-next" "$E/s4b-next" "$E/s4c-next"
serve_and_probe() { # app port label outdir
  bash "$CM/serve.sh" "$1" "$2" "$3" >/dev/null; for i in $(seq 1 25); do curl -s -o /dev/null "http://127.0.0.1:$2/" && break; sleep 2; done
  node "$P/footer-probe.mjs" "http://127.0.0.1:$2/" "$4/probe.json" ; node "$P/browse.mjs" "http://127.0.0.1:$2/" "$4" "$3" 2>&1 | tail -1; bash "$CM/stop.sh" "$3"; }
echo "=== 4a-next"; A="$APPS/s4a-next"
node -e '
const fs=require("fs"); const f=process.argv[1]; let t=fs.readFileSync(f,"utf8");
t=t.replace(/        ghost:\n          "[^"]*",\n/, ""); t=t.replace(/        sm: "[^"]*",\n/, ""); fs.writeFileSync(f,t); console.log("ghost present:", /ghost:/.test(t), "sm present:", /\n        sm:/.test(t));' "$A/components/ui/button.tsx"
diff "$APPS/s3-next/components/ui/button.tsx" "$A/components/ui/button.tsx" > "$E/s4a-next/button.diff"
node "$P/demo.mjs" "$A" next @/components/ui/feedback - -
bash "$CM/check.sh" "$A" s4a-next.loud | tail -1; grep "error TS" "$LOGS/s4a-next.loud.tsc.log" | sort -u | head -6 | tee "$E/s4a-next/tsc-errors.txt"
echo "--- silent path: same app with typescript.ignoreBuildErrors (host bypasses types)"
sed -i '' 's/const nextConfig: NextConfig = {/const nextConfig: NextConfig = {\n  typescript: { ignoreBuildErrors: true },/' "$A/next.config.ts"; grep -n ignoreBuildErrors "$A/next.config.ts" | tee "$E/s4a-next/next-config-ignore.txt"
bash "$CM/check.sh" "$A" s4a-next.silent | tail -1; serve_and_probe "$A" $((VI_PORT_BASE+7)) s4a-next-silent "$E/s4a-next"
echo "=== 4b-next"; B="$APPS/s4b-next"; (cd "$B" && npm i @radix-ui/react-slot >/dev/null 2>&1; echo "radix-slot installed: $?")
cat > "$B/components/ui/button.tsx" <<'TSX'
import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

// Older forwardRef-style shadcn Button: default/destructive/outline/secondary/ghost/link and default/sm/lg/icon only.
const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground shadow hover:bg-primary/90",
        destructive: "bg-destructive text-destructive-foreground shadow-sm hover:bg-destructive/90",
        outline: "border border-input bg-background shadow-sm hover:bg-accent hover:text-accent-foreground",
        secondary: "bg-secondary text-secondary-foreground shadow-sm hover:bg-secondary/80",
        ghost: "hover:bg-accent hover:text-accent-foreground",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-9 px-4 py-2",
        sm: "h-8 rounded-md px-3 text-xs",
        lg: "h-10 rounded-md px-8",
        icon: "h-9 w-9",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button"
    return <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />
  }
)
Button.displayName = "Button"

export { Button, buttonVariants }
TSX
diff "$APPS/s3-next/components/ui/button.tsx" "$B/components/ui/button.tsx" > "$E/s4b-next/button.diff"
node "$P/demo.mjs" "$B" next @/components/ui/feedback - -
bash "$CM/check.sh" "$B" s4b-next.loud | tail -1; grep "error TS" "$LOGS/s4b-next.loud.tsc.log" | sort -u | head -6 | tee "$E/s4b-next/tsc-errors.txt"
echo "--- silent path (ignoreBuildErrors)"; sed -i '' 's/const nextConfig: NextConfig = {/const nextConfig: NextConfig = {\n  typescript: { ignoreBuildErrors: true },/' "$B/next.config.ts"
bash "$CM/check.sh" "$B" s4b-next.silent | tail -1; serve_and_probe "$B" $((VI_PORT_BASE+8)) s4b-next-silent "$E/s4b-next"
echo "=== 4c-next (Base UI dialogs)"; C="$APPS/s4c-next"
(cd "$C" && bash "$CM/pty-add.sh" "$C" s4c-next.report-problem add "$REG/report-problem.json" | tail -1; bash "$CM/pty-add.sh" "$C" s4c-next.cancel-flow add "$REG/cancel-flow-survey.json" | tail -1)
cat > "$C/app/page.tsx" <<'TSX'
"use client"
// Harness demo page (generated): feedback + the two dialog patterns.
import { Feedback, FeedbackTitle, FeedbackFaces, FeedbackNote, FeedbackError, FeedbackFooter, FeedbackCancel, FeedbackSend, FeedbackThanks } from "@/components/ui/feedback"
import { ReportProblem } from "@/components/sentimeter/blocks/report-problem"
import { CancelFlowSurvey } from "@/components/sentimeter/blocks/cancel-flow-survey"

const record = (v: unknown) => {
  const w = window as unknown as { __submitted?: unknown[] }
  w.__submitted = [...(w.__submitted ?? []), v]
}

export default function Page() {
  return (
    <main style={{ maxWidth: 360, margin: "24px auto", padding: 12, display: "grid", gap: 32 }}>
      <section data-demo="feedback">
        <Feedback onSubmit={(f) => record(f)}>
          <FeedbackTitle>Please leave feedback</FeedbackTitle>
          <FeedbackFaces />
          <FeedbackNote placeholder="Tell us more (optional)" />
          <FeedbackError />
          <FeedbackFooter><FeedbackCancel /><FeedbackSend /></FeedbackFooter>
          <FeedbackThanks />
        </Feedback>
      </section>
      <section data-demo="report-problem"><ReportProblem onSubmit={(f) => record(f)} /></section>
      <section data-demo="cancel-flow"><CancelFlowSurvey onSubmit={(f) => record(f)} cancelPlan={async () => {}} /></section>
    </main>
  )
}
TSX
bash "$CM/check.sh" "$C" s4c-next.build | tail -1; grep "error TS" "$LOGS/s4c-next.build.tsc.log" | sort -u | head -6 | tee "$E/s4c-next/tsc-errors.txt"
bash "$CM/serve.sh" "$C" $((VI_PORT_BASE+9)) s4c-next >/dev/null; for i in $(seq 1 25); do curl -s -o /dev/null http://127.0.0.1:$((VI_PORT_BASE+9))/ && break; sleep 2; done
node "$P/dialog-probe.mjs" http://127.0.0.1:$((VI_PORT_BASE+9))/ "$E/s4c-next/dialog-probe.json"; bash "$CM/stop.sh" s4c-next
echo DONE
