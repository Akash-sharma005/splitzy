import { JobRun } from './jobRun.model.js';

/**
 * Run `fn` at most once per (job, period). A second call for the same period is a no-op,
 * so a double-fired cron or a second server instance never sends duplicate emails.
 */
export async function runOnce(job, period, fn) {
  try {
    await JobRun.create({ job, period, status: 'running' });
  } catch (err) {
    if (err?.code === 11000) return { skipped: true, reason: 'already ran for this period' };
    throw err;
  }
  try {
    const result = await fn();
    await JobRun.updateOne({ job, period }, { status: 'done', lastRunAt: new Date(), result });
    return { skipped: false, result };
  } catch (err) {
    // Remove the marker so the next scheduled call can retry.
    await JobRun.deleteOne({ job, period });
    throw err;
  }
}
