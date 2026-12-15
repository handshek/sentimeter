import { landingSections, type DirectoryEntry } from "@/lib/directory";
import { DirectoryCard } from "./directory-card";

function CardRow({
  entries,
  headingLevel,
}: {
  entries: DirectoryEntry[];
  headingLevel: 3 | 4;
}) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {entries.map((entry) => (
        <li key={entry.href} className="min-w-0">
          <DirectoryCard entry={entry} headingLevel={headingLevel} />
        </li>
      ))}
    </ul>
  );
}

// Each section states its title above full-width rows, so every card keeps
// the same roomy preview well as on the Components page.
export function LandingDirectory() {
  return (
    <div className="flex flex-col gap-24 sm:gap-28">
      {landingSections.map(({ id, title, lead, entries, groups }) => (
        <section key={id} id={id} aria-labelledby={`${id}-title`}>
          <div className="mb-10 space-y-3">
            <h2 id={`${id}-title`} className="ds-section-title">
              {title}
            </h2>
            <p className="ds-lead max-w-2xl text-muted-foreground">{lead}</p>
          </div>
          {entries ? <CardRow entries={entries} headingLevel={3} /> : null}
          {groups?.map((group) => (
            <div key={group.title} className="border-t py-10 last:pb-0">
              <div className="mb-6 space-y-1.5">
                <h3 className="ds-title">{group.title}</h3>
                <p className="ds-body max-w-2xl text-muted-foreground">
                  {group.lead}
                </p>
              </div>
              <CardRow entries={group.entries} headingLevel={4} />
            </div>
          ))}
        </section>
      ))}
    </div>
  );
}
