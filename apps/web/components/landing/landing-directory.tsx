import { landingSections } from "@/lib/directory";
import { DirectoryCard } from "./directory-card";

// Each group states its title above a full-width row, so every card keeps the
// same roomy preview well as on the Components page.
export function LandingDirectory() {
  return (
    <div className="flex flex-col gap-24 sm:gap-28">
      {landingSections.map(({ id, title, lead, groups }) => (
        <section key={id} id={id} aria-labelledby={`${id}-title`}>
          <div className="mb-10 space-y-3">
            <h2 id={`${id}-title`} className="ds-section-title">
              {title}
            </h2>
            <p className="ds-lead max-w-2xl text-muted-foreground">{lead}</p>
          </div>
          {groups.map((group) => (
            <div key={group.title} className="border-t py-10 last:pb-0">
              <div className="mb-6 space-y-1.5">
                <h3 className="ds-title">{group.title}</h3>
                <p className="ds-body max-w-2xl text-muted-foreground">
                  {group.lead}
                </p>
              </div>
              <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {group.entries.map((entry) => (
                  <li key={entry.href} className="min-w-0">
                    <DirectoryCard entry={entry} headingLevel={4} />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      ))}
    </div>
  );
}
