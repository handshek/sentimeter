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
          A server goes down, a payment fails, a page confuses someone. That
          part is normal. What matters is whether the user can tell you in one
          tap, or has to go find your support email.
        </p>
      </div>
    </section>
  );
}
