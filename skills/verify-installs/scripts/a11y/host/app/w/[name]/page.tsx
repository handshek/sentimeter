import { Lab } from "./lab";
export function generateStaticParams() {
  return [
    "emoji",
    "emoji-inline",
    "thumbs",
    "stars",
    "nps",
    "survey",
    "feedback-form",
    "response",
    "toast",
    "selection",
    "floating",
    "report",
    "error-page",
    "helpful",
    "after-task",
    "cancel",
  ].map((name) => ({ name }));
}
export default async function Page({
  params,
}: {
  params: Promise<{ name: string }>;
}) {
  const { name } = await params;
  return <Lab name={name} />;
}
