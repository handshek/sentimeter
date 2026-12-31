export function WhySection() {
  return (
    <section
      aria-labelledby="why-title"
      className="ds-container pb-24 sm:pb-28"
    >
      <div className="space-y-3">
        <h2 id="why-title" className="ds-section-title">
          Your app will break. Let users tell you.
        </h2>
        <p className="ds-lead max-w-2xl text-pretty text-muted-foreground">
          When a save fails, users can open the feedback form in one tap. You
          get their note and the page where it happened.
        </p>
      </div>
    </section>
  );
}
