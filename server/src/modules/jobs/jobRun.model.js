import mongoose from 'mongoose';

// Unique (job, period) means running the same job twice for the same period does nothing extra.
const jobRunSchema = new mongoose.Schema(
  {
    job: { type: String, required: true },
    period: { type: String, required: true }, // e.g. "2026-12-16" for a daily job
    status: { type: String, enum: ['running', 'done', 'failed'], default: 'running' },
    lastRunAt: { type: Date, default: Date.now },
    result: mongoose.Schema.Types.Mixed,
  },
  { timestamps: true },
);

jobRunSchema.index({ job: 1, period: 1 }, { unique: true });

export const JobRun = mongoose.model('JobRun', jobRunSchema, 'jobRuns');
