export function Hero() {
  return (
    <section className="mx-auto max-w-4xl px-6 py-24 text-center">
      <p className="text-sm font-semibold uppercase tracking-wide text-brand-600">Orbit 2.0</p>
      <h1 className="mt-4 text-5xl font-bold text-ink">Plan launches without the spreadsheet</h1>
      <p className="mt-6 text-lg text-muted">Timelines, owners and status in one place.</p>
      <div className="mt-10 flex justify-center gap-3">
        <a className="rounded-xl bg-brand-600 px-5 py-3 font-semibold text-white hover:bg-brand-700" href="#start">Start free</a>
        <a className="rounded-xl border border-slate-200 px-5 py-3 font-semibold text-ink" href="#demo">Book a demo</a>
      </div>
    </section>
  )
}
