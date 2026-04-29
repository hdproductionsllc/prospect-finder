export default function Home() {
  return (
    <div className="max-w-3xl">
      <h1 className="font-display text-5xl mb-4">Find prospects.<br />Skip the manual research.</h1>
      <p className="text-muted text-lg mb-12 max-w-xl">
        Paste a URL or name a city. Get back a fit-scored report, the right contact title, and three drafted outreach emails.
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <a href="/analyze" className="card p-6 hover:border-ink transition-colors">
          <div className="label mb-3">One company</div>
          <h2 className="font-display text-2xl mb-2">Analyze a URL</h2>
          <p className="text-muted">
            Paste a single company website. 20 seconds later: fit verdict, visual audit, contact target, three emails.
          </p>
        </a>

        <a href="/discover" className="card p-6 hover:border-ink transition-colors">
          <div className="label mb-3">A whole city</div>
          <h2 className="font-display text-2xl mb-2">Find prospects</h2>
          <p className="text-muted">
            Type a city, get 25 ICP-matched companies. Pick the ones worth analyzing in batch.
          </p>
        </a>
      </div>
    </div>
  );
}
