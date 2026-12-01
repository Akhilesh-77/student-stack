export const metadata = {
  title: "Terms & Conditions",
};

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 py-10 space-y-6">
      <h1 className="text-3xl font-extrabold tracking-tight">
        Terms &amp; Conditions
      </h1>
      <p className="text-sm text-muted-foreground">
        Community guidelines for Student Stack — RVCE Campus Resource Exchange
      </p>

      <div className="space-y-5 text-sm leading-relaxed text-muted-foreground">
        <section className="space-y-2">
          <h2 className="text-lg font-bold text-foreground">
            1. Eligible Academic Resources
          </h2>
          <p>
            Student Stack is exclusively for lawful, campus-safe academic tools, books, electronics, project kits, and student essentials. Prohibited, hazardous, plagiarized, or restricted items are strictly disallowed and will be removed by campus moderators.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold text-foreground">
            2. Peer-to-Peer Handover Responsibility
          </h2>
          <p>
            Student Stack coordinates discovery, requests, and campus messaging. Physical item inspection, payment settlement, and rental/borrow returns happen directly between verified students on campus. Neither party should mark an exchange completed before physical handover occurs.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold text-foreground">
            3. Moderation &amp; Account Conduct
          </h2>
          <p>
            Students must represent item condition accurately, respect agreed return dates for borrowed/rented resources, and communicate respectfully. Administrators may remove listings or suspend accounts that violate campus trust or safety policies.
          </p>
        </section>
      </div>
    </div>
  );
}
