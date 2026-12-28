import { githubSchema } from '@eg/shared';
import { createHmac } from 'node:crypto';
import express, { Router } from 'express';
import { z } from 'zod';
import { env } from '../env';
import { audit } from '../lib/audit';
import { cached, clearCache } from '../lib/cache';
import { decrypt, encrypt, safeEqual } from '../lib/crypto';
import { HttpError } from '../lib/errors';
import { logger } from '../lib/logger';
import { prisma } from '../lib/prisma';
import { can } from '../middleware/auth';

const DEFAULTS = { owner: 'IsaacNyamari', repo: 'shipping_site', branch: 'main', workflowFile: 'deploy.yml' };

async function config() {
  const row = await prisma.gitHubIntegration.findUnique({ where: { id: 'default' } });
  const token = row?.tokenEnc ? decrypt(row.tokenEnc) : env.GITHUB_TOKEN;
  const { owner, repo, branch, workflowFile } = row ?? DEFAULTS;
  return { owner, repo, branch, workflowFile, token };
}
type Config = Awaited<ReturnType<typeof config>>;

async function github(cfg: Config, path: string, init: RequestInit = {}) {
  if (!cfg.token) throw new HttpError(409, 'No GitHub token is configured');
  const res = await fetch(`https://api.github.com/repos/${cfg.owner}/${cfg.repo}${path}`, {
    ...init,
    headers: {
      accept: 'application/vnd.github+json',
      authorization: `Bearer ${cfg.token}`,
      'x-github-api-version': '2022-11-28',
      'user-agent': 'corporate-site-admin',
      ...init.headers,
    },
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) {
    logger.warn({ status: res.status, path }, 'GitHub API request failed');
    throw new HttpError(502, `GitHub responded with status ${res.status}. Check the token permissions and repository settings.`);
  }
  return res;
}

interface Run {
  id: number;
  name: string;
  display_title: string;
  status: string;
  conclusion: string | null;
  head_sha: string;
  head_branch: string;
  html_url: string;
  event: string;
  created_at: string;
  updated_at: string;
  path: string;
}

function toStatus(run: Pick<Run, 'status' | 'conclusion'>) {
  if (run.status !== 'completed') return run.status === 'queued' ? 'PENDING' : 'IN_PROGRESS';
  if (run.conclusion === 'success') return 'SUCCESS';
  return run.conclusion === 'cancelled' || run.conclusion === 'skipped' ? 'CANCELLED' : 'FAILED';
}

/** Mirrors deployment workflow runs into the database. A run succeeds only after its health check step. */
async function syncRuns(runs: Run[], workflowFile: string) {
  for (const run of runs.filter((r) => r.path.endsWith(`/${workflowFile}`))) {
    const status = toStatus(run);
    const data = {
      status,
      branch: run.head_branch,
      commitSha: run.head_sha,
      commitMessage: run.display_title.slice(0, 200),
      runUrl: run.html_url,
      finishedAt: run.status === 'completed' ? new Date(run.updated_at) : null,
      errorSummary: status === 'FAILED' ? `Workflow concluded: ${run.conclusion}` : '',
    } as const;
    const runId = String(run.id);
    /* Attach the run to the record created when it was triggered from the dashboard. */
    const waiting = await prisma.deployment.findFirst({
      where: { runId: null, branch: run.head_branch, createdAt: { lte: new Date(Date.parse(run.created_at) + 60_000) } },
      orderBy: { createdAt: 'desc' },
    });
    const existing = await prisma.deployment.findUnique({ where: { runId } });
    if (!existing && waiting && run.event === 'workflow_dispatch') {
      await prisma.deployment.update({ where: { id: waiting.id }, data: { ...data, runId } });
    } else {
      await prisma.deployment.upsert({
        where: { runId },
        create: { ...data, runId, createdAt: new Date(run.created_at) },
        update: data,
      });
    }
  }
}

export const githubRouter = Router();
githubRouter.use(['/github', '/deployments'], can('deploy.view'));

githubRouter.get('/github/config', async (_req, res) => {
  const cfg = await config();
  const { token, ...rest } = cfg;
  res.json({ ...rest, token: '', hasToken: Boolean(token) });
});

githubRouter.put('/github/config', can('integrations.manage'), async (req, res) => {
  const { token, ...input } = githubSchema.parse(req.body);
  const data = { ...input, ...(token && { tokenEnc: encrypt(token) }) };
  await prisma.gitHubIntegration.upsert({ where: { id: 'default' }, create: data, update: data });
  clearCache();
  await audit(req, 'github.config', 'integration', 'github', `${input.owner}/${input.repo}@${input.branch}`);
  res.json({ ok: true });
});

githubRouter.get('/github/overview', async (_req, res) => {
  const cfg = await config();
  if (!cfg.token) {
    res.json({ configured: false, repository: `${cfg.owner}/${cfg.repo}`, branch: cfg.branch });
    return;
  }
  const data = await cached(
    'github:overview',
    async () => {
      const [commits, runs] = await Promise.all([
        github(cfg, `/commits?sha=${encodeURIComponent(cfg.branch)}&per_page=1`)
          .then((r) => r.json() as Promise<{ sha: string; html_url: string; commit: { message: string; author: { name: string; date: string } } }[]>)
          .catch(() => []),
        github(cfg, '/actions/runs?per_page=20').then((r) => r.json() as Promise<{ workflow_runs: Run[] }>),
      ]);
      await syncRuns(runs.workflow_runs, cfg.workflowFile);
      const commit = commits[0];
      return {
        configured: true,
        repository: `${cfg.owner}/${cfg.repo}`,
        branch: cfg.branch,
        commit: commit
          ? {
              sha: commit.sha, url: commit.html_url, message: commit.commit.message.split('\n')[0],
              author: commit.commit.author.name, date: commit.commit.author.date,
            }
          : null,
        runs: runs.workflow_runs.map((r) => ({
          id: r.id, name: r.name, title: r.display_title, status: toStatus(r), branch: r.head_branch,
          url: r.html_url, createdAt: r.created_at,
        })),
      };
    },
    15_000,
  );
  res.json({ ...data, runningCommit: env.APP_COMMIT });
});

githubRouter.get('/github/runs/:runId/logs', async (req, res) => {
  const runId = z.coerce.number().int().positive().parse(req.params.runId);
  const cfg = await config();
  const { jobs } = (await (await github(cfg, `/actions/runs/${runId}/jobs`)).json()) as {
    jobs: { id: number; name: string; status: string; conclusion: string | null; steps?: { name: string; conclusion: string | null }[] }[];
  };
  res.json(
    await Promise.all(
      jobs.map(async (job) => ({
        name: job.name,
        status: toStatus(job),
        steps: job.steps ?? [],
        log:
          job.status === 'completed'
            ? await github(cfg, `/actions/jobs/${job.id}/logs`)
                .then(async (r) => (await r.text()).slice(-20_000))
                .catch(() => 'Logs are not available for this job.')
            : 'Logs become available when the job finishes.',
      })),
    ),
  );
});

githubRouter.post('/github/deploy', can('deploy.trigger'), async (req, res) => {
  z.object({ confirm: z.literal('DEPLOY') }).parse(req.body);
  const cfg = await config();
  const running = await prisma.deployment.count({
    where: { status: { in: ['PENDING', 'IN_PROGRESS'] }, createdAt: { gt: new Date(Date.now() - 30 * 60_000) } },
  });
  if (running) throw new HttpError(409, 'A deployment is already pending or in progress');
  await github(cfg, `/actions/workflows/${encodeURIComponent(cfg.workflowFile)}/dispatches`, {
    method: 'POST',
    body: JSON.stringify({ ref: cfg.branch }),
  });
  const row = await prisma.deployment.create({ data: { branch: cfg.branch, triggeredById: req.user!.id } });
  clearCache();
  await audit(req, 'deploy.trigger', 'deployment', row.id, cfg.branch);
  res.status(202).json(row);
});

githubRouter.get('/deployments', async (_req, res) => {
  res.json(
    await prisma.deployment.findMany({
      orderBy: { createdAt: 'desc' },
      take: 50,
      include: { triggeredBy: { select: { name: true } } },
    }),
  );
});

/* Called by the GitHub workflow. Authenticated with an HMAC of the raw body, not a session. */
export const deployReportRouter = Router();

deployReportRouter.post('/deployments/report', express.raw({ type: '*/*', limit: '10kb' }), async (req, res) => {
  if (!env.DEPLOY_REPORT_SECRET) throw new HttpError(404, 'Not found');
  const body = Buffer.isBuffer(req.body) ? req.body : Buffer.from('');
  const expected = `sha256=${createHmac('sha256', env.DEPLOY_REPORT_SECRET).update(body).digest('hex')}`;
  if (!safeEqual(req.get('x-signature-256') ?? '', expected)) throw new HttpError(401, 'Invalid signature');
  const input = z
    .object({
      runId: z.string().regex(/^\d+$/),
      conclusion: z.string().max(30),
      branch: z.string().max(120),
      commitSha: z.string().max(64),
      runUrl: z.string().url().max(300),
    })
    .parse(JSON.parse(body.toString('utf8')));
  const data = {
    status: toStatus({ status: 'completed', conclusion: input.conclusion }),
    branch: input.branch,
    commitSha: input.commitSha,
    runUrl: input.runUrl,
    finishedAt: new Date(),
  } as const;
  await prisma.deployment.upsert({ where: { runId: input.runId }, create: { ...data, runId: input.runId }, update: data });
  res.json({ ok: true });
});
