#!/usr/bin/env node
// 入口：抓取 → AI 摘要 → 写入 docs/data/*.json、daily/*.md、README.md
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fetchTrending } from './trending.mjs';
import { summarize } from './ai.mjs';
import { renderDaily, renderReadme } from './render.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DATA_DIR = join(ROOT, 'docs', 'data');

// 以北京时间为准的日期
const today = () => new Date(Date.now() + 8 * 3600_000).toISOString().slice(0, 10);

async function readJson(file, fallback) {
  try {
    return JSON.parse(await readFile(file, 'utf8'));
  } catch {
    return fallback;
  }
}

async function main() {
  const date = process.env.REPORT_DATE || today();
  console.log(`📅 生成 ${date} 的日报`);

  const list = await fetchTrending({ since: 'daily' });
  console.log(`✅ 抓取到 ${list.length} 个仓库`);

  const ai = await summarize(list);
  const repos = list.map((r, i) => {
    const s = ai?.byRepo.get(r.fullName.toLowerCase());
    return {
      rank: i + 1,
      ...r,
      summary: s?.summary || '',
      category: s?.category || '',
      tags: Array.isArray(s?.tags) ? s.tags.slice(0, 3) : [],
    };
  });

  const report = {
    date,
    generatedAt: new Date(Date.now() + 8 * 3600_000).toISOString().replace('T', ' ').slice(0, 16) + ' (UTC+8)',
    headline: ai?.headline || '',
    highlights: ai?.highlights || [],
    ai: ai ? { provider: ai.provider, model: ai.model } : null,
    repos,
  };

  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(join(DATA_DIR, `${date}.json`), JSON.stringify(report, null, 2));

  const index = await readJson(join(DATA_DIR, 'index.json'), { dates: [] });
  index.dates = [...new Set([date, ...index.dates])].sort().reverse();
  index.latest = index.dates[0];
  await writeFile(join(DATA_DIR, 'index.json'), JSON.stringify(index, null, 2));

  const dailyDir = join(ROOT, 'daily', date.slice(0, 7));
  await mkdir(dailyDir, { recursive: true });
  await writeFile(join(dailyDir, `${date}.md`), renderDaily(report));

  const latest = index.latest === date ? report : await readJson(join(DATA_DIR, `${index.latest}.json`), report);
  await writeFile(join(ROOT, 'README.md'), renderReadme(latest, index.dates));

  console.log(`🎉 完成：daily/${date.slice(0, 7)}/${date}.md`);
}

main().catch((e) => {
  console.error('❌', e);
  process.exit(1);
});
