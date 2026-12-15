import { Suspense } from "react";
import Host from "@/components/host";
export default function Page() {
  return (
    <Suspense>
      <Host />
    </Suspense>
  );
}
