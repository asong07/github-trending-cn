#!/usr/bin/env node
// 入口：抓取 → 补充详情 → 中文化 → 分类 → (可选 AI) → 数据看点 → 输出
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fetchTrending } from './trending.mjs';
import { enrich } from './enrich.mjs';
import { translateAll } from './translate.mjs';
import { classify } from './classify.mjs';
import { summarize } from './ai.mjs';
import { loadHistory, annotate, buildInsights } from './insights.mjs';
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
  await mkdir(DATA_DIR, { recursive: true });

  const list = await fetchTrending({ since: 'daily' });
  console.log(`✅ 抓取到 ${list.length} 个仓库`);
  const repos = list.map((r, i) => ({ rank: i + 1, ...r, summary: '', summarySource: '', topics: [] }));

  await enrich(repos);

  const tr = await translateAll(repos, join(DATA_DIR, 'translations.json'));
  console.log(`🌐 中文化：原生中文 ${tr.native}，缓存 ${tr.cached}，新翻译 ${tr.translated}，失败 ${tr.failed}`);

  for (const r of repos) Object.assign(r, classify(r));

  // 可选：配置了 AI Key 时用 AI 覆盖摘要与分类
  const ai = await summarize(repos);
  if (ai) {
    for (const r of repos) {
      const s = ai.byRepo.get(r.fullName.toLowerCase());
      if (!s) continue;
      if (s.summary) Object.assign(r, { summary: s.summary, summarySource: 'ai' });
      if (s.category) r.category = s.category;
      if (Array.isArray(s.tags) && s.tags.length) r.tags = s.tags.slice(0, 3);
    }
  }

  const index = await readJson(join(DATA_DIR, 'index.json'), { dates: [] });
  const history = await loadHistory(DATA_DIR, index.dates, date);
  annotate(repos, history, date);
  const insights = buildInsights(repos, { hasHistory: history.length > 0 });

  const report = {
    date,
    generatedAt: new Date(Date.now() + 8 * 3600_000).toISOString().replace('T', ' ').slice(0, 16) + ' (UTC+8)',
    headline: ai?.headline || insights.headline,
    highlights: [...(ai?.highlights || []), ...insights.highlights].slice(0, 7),
    ai: ai ? { provider: ai.provider, model: ai.model } : null,
    note: ai ? `摘要由 ${ai.model} 生成，仅供参考` : '中文简介为机器翻译（MyMemory），分类与看点由规则自动生成',
    repos,
  };

  await writeFile(join(DATA_DIR, `${date}.json`), JSON.stringify(report, null, 2));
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
