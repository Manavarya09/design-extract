'use client';

// The top of the dashboard: the three jobs at a glance. Each card shows the
// job's latest result (re-theme pull request, brand score, this week's brief)
// or, before it is set up, says what it does and links to its setup. The job
// picked in the first-run question comes first.

import useOnboarding from '../components/onboarding/useOnboarding';
import { JobGlyph } from '../components/onboarding/JobGlyph';
import { JOBS, JOB_ORDER } from '../../lib/marketing/jobs.js';
import { jobsSummary } from '../../lib/dashboard/jobs.js';
import { timeAgo } from '../../lib/dashboard/summary.js';
import '../components/onboarding/onboarding.css';

const PR_STATE = { open: 'Open', merged: 'Merged', closed: 'Closed', draft: 'Draft', running: 'Opening', failed: 'Failed' };

function Head({ job, chosen }) {
  const j = JOBS[job];
  return (
    <div className="dbj-head">
      <JobGlyph job={job} />
      <div>
        <h2 id={`dbj-${job}`}>{j.title}</h2>
        {chosen && <span className="dbj-chosen">Your first pick</span>}
      </div>
    </div>
  );
}

function Empty({ job, children }) {
  const j = JOBS[job];
  return (
    <>
      <p className="dbj-empty">{children}</p>
      <a className="dbj-cta" href={j.setup}>{j.cta}</a>
    </>
  );
}

function Retheme({ s }) {
  if (s.state !== 'ready') {
    return <Empty job="retheme">Paste a site you like and connect a repo. Your first pull request lands here, with a brand-match score.</Empty>;
  }
  const pr = s.latest;
  return (
    <>
      <div className="dbj-value">
        <span className="dbj-big">{pr.score ?? '–'}</span>
        <span className="dbj-unit">brand match</span>
      </div>
      <p className="dbj-line">
        <span className={`dbj-pill dbj-pill-${pr.status}`}>{PR_STATE[pr.status]}</span>
        <b className="vt-clip">{pr.title}</b>
      </p>
      <p className="dbj-meta">{[pr.repo && `${pr.repo}${pr.number ? ` #${pr.number}` : ''}`, pr.createdAt && timeAgo(pr.createdAt)].filter(Boolean).join(', ')}</p>
      <div className="dbj-foot">
        {pr.url && <a className="vt-link" href={pr.url} target="_blank" rel="noreferrer">Open the pull request</a>}
        <a className="vt-link" href={JOBS.retheme.href}>New re-theme</a>
      </div>
    </>
  );
}

function Guard({ s }) {
  if (s.state !== 'ready') {
    return <Empty job="guard">Connect your editor and a repo. Your brand score and every flagged pull request show up here.</Empty>;
  }
  return (
    <>
      <div className="dbj-value">
        <span className="dbj-big">{s.score}</span>
        <span className="dbj-unit">{s.source === 'guard' ? 'brand score' : 'Design Debt score'}</span>
      </div>
      <p className="dbj-line"><b className="vt-clip">{s.target || 'Your site'}</b></p>
      <p className="dbj-meta">
        {s.source === 'guard'
          ? `${s.flagged} off-brand ${s.flagged === 1 ? 'value' : 'values'} in the last check${s.checkedAt ? `, ${timeAgo(s.checkedAt)}` : ''}`
          : 'From your newest Design Debt scan. Guard a repo to score every pull request.'}
      </p>
      <div className="dbj-foot"><a className="vt-link" href={JOBS.guard.href}>{s.source === 'guard' ? 'Open Brand Guard' : 'Guard a repo'}</a></div>
    </>
  );
}

function Intel({ s }) {
  if (s.state === 'empty') {
    return <Empty job="intel">Add a few competitors’ key pages. Changes arrive as alerts, and the brief arrives every Monday.</Empty>;
  }
  if (s.state === 'watching') {
    return (
      <>
        <div className="dbj-value">
          <span className="dbj-big">{s.watching}</span>
          <span className="dbj-unit">{s.watching === 1 ? 'group watched' : 'groups watched'}</span>
        </div>
        <p className="dbj-meta">{s.lastDigestAt ? `Last digest ${timeAgo(s.lastDigestAt)}.` : 'Your first brief arrives next Monday.'}</p>
        <div className="dbj-foot"><a className="vt-link" href={JOBS.intel.href}>Open competitor intel</a></div>
      </>
    );
  }
  const b = s.brief;
  return (
    <>
      <div className="dbj-value">
        <span className="dbj-big">{b.changes}</span>
        <span className="dbj-unit">{b.changes === 1 ? 'change' : 'changes'} {b.current ? 'this week' : 'in the last brief'}</span>
      </div>
      <p className="dbj-line"><b className="vt-clip">{b.title}</b></p>
      <p className="dbj-meta">{b.createdAt ? timeAgo(b.createdAt) : ''}</p>
      <div className="dbj-foot">
        {b.url && <a className="vt-link" href={b.url}>Read the brief</a>}
        <a className="vt-link" href={JOBS.intel.href}>Competitors</a>
      </div>
    </>
  );
}

const BODY = { retheme: Retheme, guard: Guard, intel: Intel };

export default function JobsStrip({ jobs }) {
  const { view } = useOnboarding();
  const status = jobs || jobsSummary();
  const goal = view?.goal || null;
  const order = goal ? [goal, ...JOB_ORDER.filter((k) => k !== goal)] : JOB_ORDER;
  return (
    <div className="dbj">
      {order.map((key) => {
        const Body = BODY[key];
        return (
          <section key={key} className={`dbj-card dbj-${key}${status[key].state === 'empty' ? ' is-empty' : ''}`} aria-labelledby={`dbj-${key}`}>
            <Head job={key} chosen={key === goal} />
            <Body s={status[key]} />
          </section>
        );
      })}
    </div>
  );
}
