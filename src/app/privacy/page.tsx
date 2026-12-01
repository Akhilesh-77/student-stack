export const metadata = {
  title: "Privacy Policy",
};

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 py-10 space-y-6">
      <h1 className="text-3xl font-extrabold tracking-tight">Privacy Policy</h1>
      <p className="text-sm text-muted-foreground">
        Effective for RVCE Student Stack Campus Resource Exchange
      </p>

      <div className="space-y-5 text-sm leading-relaxed text-muted-foreground">
        <section className="space-y-2">
          <h2 className="text-lg font-bold text-foreground">
            1. Campus Email Verification
          </h2>
          <p>
            Access to Student Stack is restricted strictly to verified RVCE students holding an active <code className="font-mono">@rvc.edu.in</code> email address. Non-college email accounts are rejected on the server and are not provisioned profiles.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold text-foreground">
            2. Information Collected &amp; Visibility
          </h2>
          <p>
            We store your full name, verified college email, profile avatar, department, academic year, semester, bio, listings, exchange requests, and in-app chat messages. Your college email is kept private and is not displayed publicly on marketplace listings or public profiles.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold text-foreground">
            3. Messaging &amp; Data Security
          </h2>
          <p>
            Conversations, requests, saved items, and notifications are protected by PostgreSQL Row Level Security (RLS) so only authorized participants can view or modify their own records. Offline service worker caching excludes authenticated API responses and private user data.
          </p>
        </section>
      </div>
    </div>
  );
}
