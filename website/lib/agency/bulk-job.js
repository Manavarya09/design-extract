// One bulk job, start to finish. Every side effect goes through `deps`, so the
// test runs the whole flow against fakes (the real deps are worker/bulk-deps.mjs).
// Never throws: the outcome is written on the job row.

const truncate = (s, n = 300) => String(s ?? '').slice(0, n);

export async function runBulkJob(job, deps) {
  const finish = (patch) => deps.finishJob(job.id, { finished_at: new Date().toISOString(), ...patch });
  let runId = null;
  try {
    // 1. Still public now, not only when it was queued.
    const safe = await deps.assertPublicUrl(job.url);
    if (!safe.ok) { await finish({ status: 'failed', error: truncate(safe.reason || 'Address is not public.'), error_code: 'blocked' }); return 'blocked'; }

    // 2. One credit. Nothing runs without it.
    const claim = await deps.claimCredit(job.user_id, safe.url || job.url, job);
    if (claim.error) { await finish({ status: 'failed', error: truncate(claim.error), error_code: claim.code || 'quota' }); return claim.code || 'quota'; }
    runId = claim.runId;
    await deps.setRun(job.id, runId);

    // 3. The project to save into, and its stored login if the plan has one.
    const project = await deps.projectFor(job);
    if (project.error) { await deps.releaseCredit(runId); await finish({ status: 'failed', error: truncate(project.error), error_code: project.code || 'project' }); return 'project'; }
    const record = (await deps.hasAuthCrawl(job.user_id)) ? await deps.loadAuth(project.id) : null;

    // 4. The read. Its errors are already scrubbed of the credential.
    const res = await deps.read({ url: safe.url || job.url, record });
    if (res.error) { await deps.releaseCredit(runId); await finish({ status: 'failed', error: truncate(res.error), error_code: res.code || 'read_failed' }); return 'failed'; }

    // 5. Save. A save that fails after a good read still counts as a failed job, credit back.
    const saved = await deps.save({ job, project, url: res.url || job.url, design: res.design, runId });
    if (saved.error) { await deps.releaseCredit(runId); await finish({ status: 'failed', error: truncate(saved.error), error_code: saved.code || 'save_failed' }); return 'failed'; }
    await finish({ status: 'done', snapshot_id: saved.snapshotId, project_id: project.id, error: null, error_code: null });
    return 'done';
  } catch (err) {
    if (runId != null) await deps.releaseCredit(runId).catch(() => {});
    await finish({ status: 'failed', error: truncate(err?.message || 'Unexpected failure.'), error_code: 'internal' }).catch(() => {});
    return 'failed';
  }
}
