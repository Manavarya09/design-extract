import { Hero } from './components/Hero.jsx'

const features = ['Shared timelines', 'Launch checklists', 'Status updates']

export default function App() {
  return (
    <main className="min-h-screen bg-surface">
      <Hero />
      <section className="mx-auto grid max-w-4xl gap-4 px-6 pb-24 md:grid-cols-3">
        {features.map((f) => (
          <div key={f} className="rounded-xl bg-white p-6 shadow-card">
            <h2 className="font-semibold text-ink">{f}</h2>
            <p className="mt-2 text-sm text-[#64748b]">Built for teams that launch every week.</p>
          </div>
        ))}
      </section>
    </main>
  )
}
