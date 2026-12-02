import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ToastStage } from "@/components/docs/toast-stage";
import { getWidgetDoc } from "@/lib/widget-catalog";

export const metadata: Metadata = { robots: { index: false } };
export const dynamicParams = false;

const toast = getWidgetDoc("toast-feedback")!;

export function generateStaticParams() {
  return [
    { example: "preview" },
    ...toast.examples.map((example) => ({ example: example.id })),
  ];
}

export default async function ToastFrame({
  params,
}: {
  params: Promise<{ example: string }>;
}) {
  const { example } = await params;
  const options =
    example === "preview"
      ? {}
      : toast.examples.find((candidate) => candidate.id === example)?.props;
  if (!options) notFound();
  return (
    <main className="h-dvh overflow-y-auto bg-background text-foreground">
      <ToastStage options={options} />
    </main>
  );
}
