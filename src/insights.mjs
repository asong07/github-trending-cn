// 数据驱动的「今日看点」（免 AI）：涨星榜、新秀、连续上榜、首次上榜、大厂、语言分布
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

const fmt = (n) => (n >= 10000 ? (n / 1000).toFixed(1) + 'k' : n.toLocaleString('en-US'));
const short = (s = '', n = 28) => (s.length > n ? s.slice(0, n) + '…' : s);
const DAY = 86400_000;
const BIG_ORGS = new Set(
  ['google', 'google-deepmind', 'microsoft', 'meta', 'facebook', 'facebookresearch', 'openai', 'anthropics', 'nvidia', 'apple', 'aws', 'awslabs',
   'deepseek-ai', 'alibaba', 'qwenlm', 'tencent', 'bytedance', 'huggingface', 'vercel', 'cloudflare', 'moonshotai', 'thudm', 'zai-org', 'xai-org', 'mistralai']
);

const shiftDate = (date, days) => new Date(Date.parse(date + 'T00:00:00Z') + days * DAY).toISOString().slice(0, 10);

export async function loadHistory(dataDir, dates, today, max = 30) {
  const out = [];
  for (const d of dates.filter((x) => x < today).slice(0, max)) {
    try {
      const j = JSON.parse(await readFile(join(dataDir, `${d}.json`), 'utf8'));
      out.push({ date: d, names: new Set(j.repos.map((r) => r.fullName.toLowerCase())) });
    } catch {}
  }
  return out; // 按日期倒序
}

// 给每个仓库打上 streak（连续上榜天数）、appearances、isNew
export function annotate(repos, history, today) {
  const byDate = new Map(history.map((h) => [h.date, h.names]));
  for (const r of repos) {
    const key = r.fullName.toLowerCase();
    let streak = 1;
    while (byDate.get(shiftDate(today, -streak))?.has(key)) streak++;
    r.streak = streak;
    r.appearances = history.filter((h) => h.names.has(key)).length + 1;
    r.isNew = history.length > 0 && r.appearances === 1;
  }
}

export function buildInsights(repos, { hasHistory }) {
  const highlights = [];
  const used = new Set();
  const name = (r) => `**${r.name}**`;

  // 分类统计 → 标题
  const catCount = {};
  repos.forEach((r) => (catCount[r.category || '其他'] = (catCount[r.category || '其他'] || 0) + 1));
  const [topCat, topCatN] = Object.entries(catCount).sort((a, b) => b[1] - a[1])[0] || ['其他', 0];
  const top = [...repos].sort((a, b) => b.starsToday - a.starsToday)[0];
  const headline = top
    ? `${repos.length} 个上榜项目里 ${topCatN} 个属于「${topCat}」，${top.name} 以 +${fmt(top.starsToday)} star 领跑`
    : '';

  // 🚀 涨星最快
  if (top) {
    highlights.push(`🚀 涨星最快：${name(top)}（+${fmt(top.starsToday)}）— ${short(top.summary || top.description)}`);
    used.add(top.fullName);
  }

  // 🐣 新秀：创建 60 天内
  const now = Date.now();
  const young = repos
    .filter((r) => r.createdAt && now - Date.parse(r.createdAt) < 60 * DAY && !used.has(r.fullName))
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))[0];
  if (young) {
    const days = Math.max(1, Math.round((now - Date.parse(young.createdAt)) / DAY));
    highlights.push(`🐣 新秀：${name(young)} 创建才 ${days} 天，已经收获 ${fmt(young.stars)} star`);
    used.add(young.fullName);
  }

  // 💎 小而猛：今日涨幅占总 star 比例最高
  const ratio = repos
    .filter((r) => r.stars > 0 && !used.has(r.fullName))
    .map((r) => ({ r, k: r.starsToday / r.stars }))
    .sort((a, b) => b.k - a.k)[0];
  if (ratio && ratio.k >= 0.1) {
    highlights.push(`💎 爆发力最强：${name(ratio.r)} 今天一天的 star 占总数的 ${Math.round(ratio.k * 100)}%`);
    used.add(ratio.r.fullName);
  }

  // 🔁 连续上榜
  const streaker = [...repos].sort((a, b) => b.streak - a.streak)[0];
  if (streaker && streaker.streak >= 3) {
    highlights.push(`🔁 霸榜：${name(streaker)} 已连续 ${streaker.streak} 天上榜`);
  }

  // 🆕 首次上榜
  if (hasHistory) {
    const fresh = repos.filter((r) => r.isNew);
    if (fresh.length) {
      highlights.push(`🆕 新面孔 ${fresh.length} 个：${fresh.slice(0, 4).map((r) => r.name).join('、')}${fresh.length > 4 ? ' 等' : ''}`);
    }
  }

  // 🏢 大厂出品
  const big = repos.filter((r) => BIG_ORGS.has(r.owner.toLowerCase()));
  if (big.length) highlights.push(`🏢 大厂出品：${big.map((r) => r.fullName).join('、')}`);

  // 🧑‍💻 语言分布
  const langs = {};
  repos.forEach((r) => r.language && (langs[r.language] = (langs[r.language] || 0) + 1));
  const langStr = Object.entries(langs)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([l, n]) => `${l} ${n}`)
    .join(' · ');
  if (langStr) highlights.push(`🧑‍💻 语言分布：${langStr}`);

  return { headline, highlights };
}
