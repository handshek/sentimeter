"use client";
import { useState } from "react";
export default function Boom() {
  const [b, setB] = useState(false);
  if (b) throw new Error("boom");
  return (
    <main className="p-6">
      <button id="boom" className="border px-3 py-2" onClick={() => setB(true)}>
        Break the app
      </button>
    </main>
  );
}
