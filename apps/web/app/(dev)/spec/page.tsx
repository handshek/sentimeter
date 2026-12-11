import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SpecSheet } from "./spec-sheet";

export const metadata: Metadata = {
  title: "Widget spec sheet",
  robots: { index: false, follow: false },
};

// A working tool for local design review, never a public page: production
// builds return 404 unless SENTIMETER_SPEC=1 was set when building.
export default function SpecPage() {
  if (
    process.env.NODE_ENV !== "development" &&
    process.env.SENTIMETER_SPEC !== "1"
  ) {
    notFound();
  }
  return <SpecSheet />;
}
