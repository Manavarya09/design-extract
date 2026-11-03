'use client';

// The dashboard's getting-started card: progress, the three steps with the next
// one highlighted, and a way to hide it. Finished, it says so once and offers
// "Done". Renders nothing when there is nothing to show.

import useOnboarding, { changeOnboarding } from './useOnboarding';
import '../ui/ui.css';
import './onboarding.css';

function Check({ done }) {
  return (
    <span className={`onb-check${done ? ' onb-check-done' : ''}`} aria-hidden="true">
      {done ? (
        <svg viewBox="0 0 16 16" width="14" height="14"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
      ) : null}
    </span>
  );
}

export default function OnboardingChecklist() {
  const { view, enabled } = useOnboarding();
  if (!enabled || !view || !view.showChecklist) return null;
  const complete = view.status === 'complete';

  return (
    <section className={`vt-card onb-card${complete ? ' onb-card-done' : ''}`} aria-labelledby="onb-card-title">
      <div className="onb-head">
        <div>
          <h2 id="onb-card-title">{complete ? 'You are all set up' : 'Get started'}</h2>
          <p className="onb-sub">
            {complete ? 'Reading, saving and connecting are done. Everything else lives in the menu above.' : `${view.done} of ${view.total} done. It takes a few minutes.`}
          </p>
        </div>
        {complete
          ? <button type="button" className="vt-btn vt-btn-navy vt-btn-sm" onClick={() => changeOnboarding({ finish: true })}>Done</button>
          : <button type="button" className="onb-hide" onClick={() => changeOnboarding({ dismiss: true })}>Hide this</button>}
      </div>
      <div className="onb-bar" role="progressbar" aria-valuemin={0} aria-valuemax={view.total} aria-valuenow={view.done} aria-label={`${view.done} of ${view.total} steps done`}>
        <span style={{ width: `${Math.max(view.pct, 4)}%` }} />
      </div>
      <ol className="onb-list">
        {view.steps.map((s) => {
          const next = !complete && s.id === view.next;
          return (
            <li key={s.id} className={`${s.done ? 'is-done' : ''}${next ? ' is-next' : ''}`}>
              <Check done={s.done} />
              <div className="onb-text">
                <b>{s.title}<span className="ui-sr">{s.done ? ', done' : ''}</span></b>
                {!s.done && <span>{s.blurb}</span>}
              </div>
              {!s.done && (
                <div className="onb-acts">
                  <a className={`vt-btn vt-btn-sm${next ? '' : ' vt-btn-quiet'}`} href={s.href}>{s.cta}</a>
                  {s.alt && <a className="vt-link" href={s.alt.href}>{s.alt.cta}</a>}
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
