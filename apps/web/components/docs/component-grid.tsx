import { widgetEntries } from "@/lib/directory";
import { DirectoryCard } from "@/components/landing/directory-card";

export function ComponentGrid() {
  return (
    <ul className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,17.5rem),1fr))] gap-4">
      {widgetEntries.map((entry) => (
        <li key={entry.href} className="min-w-0">
          <DirectoryCard entry={entry} headingLevel={2} />
        </li>
      ))}
    </ul>
  );
}
