import { useEffect, useState } from "react";
import { Lab } from "@/components/lab";
export default function App() {
  const [search, setSearch] = useState(window.location.search);
  useEffect(() => {
    const f = () => setSearch(window.location.search);
    window.addEventListener("popstate", f);
    return () => window.removeEventListener("popstate", f);
  }, []);
  const q = new URLSearchParams(search);
  return (
    <Lab
      w={q.get("w") ?? "none"}
      nosubmit={q.get("nosubmit") === "1"}
      onNav={() => {
        history.pushState({}, "", "/?w=none");
        setSearch("?w=none");
      }}
    />
  );
}
