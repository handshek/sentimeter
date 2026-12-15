"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { Lab } from "@/components/lab";
export default function Host() {
  const q = useSearchParams();
  const router = useRouter();
  return (
    <Lab
      w={q.get("w") ?? "none"}
      nosubmit={q.get("nosubmit") === "1"}
      onNav={() => router.push("/?w=none")}
    />
  );
}
