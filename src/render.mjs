// 生成 Markdown 日报 / README

const fmt = (n) => (n >= 10000 ? (n / 1000).toFixed(1) + 'k' : n.toLocaleString('en-US'));
const esc = (s = '') => String(s).replace(/\|/g, '\\|').replace(/\n/g, ' ');

const badges = (r) => (r.isNew ? ' 🆕' : '') + (r.streak >= 2 ? ` 🔥${r.streak}天` : '');

export function renderDaily(report) {
  const { date, headline, highlights, repos } = report;
  const lines = [];
  lines.push(`# 🔥 GitHub Trending 中文日报 · ${date}`, '');
  if (headline) lines.push(`> **${headline}**`, '');
  if (highlights?.length) {
    lines.push('## 💡 今日看点', '');
    highlights.forEach((h) => lines.push(`- ${h}`));
    lines.push('');
  }

  // 按分类分组（分类顺序按项目数量）
  const groups = new Map();
  for (const r of repos) {
    const c = r.category || '其他';
    if (!groups.has(c)) groups.set(c, []);
    groups.get(c).push(r);
  }
  const sorted = [...groups].sort((a, b) => b[1].length - a[1].length);

  lines.push('## 📈 今日上榜', '');
  for (const [cat, list] of sorted) {
    lines.push(`### ${cat}（${list.length}）`, '');
    lines.push('| # | 项目 | 简介 | 语言 | ⭐ 总数 | 🔥 今日 |', '|:-:|---|---|:-:|--:|--:|');
    for (const r of list) {
      const intro = r.summary || r.description || '—';
      const tags = r.tags?.length ? ' ' + r.tags.map((t) => `\`${esc(t)}\``).join(' ') : '';
      lines.push(
        `| ${r.rank} | [**${esc(r.fullName)}**](${r.url})${badges(r)} | ${esc(intro)}${tags} | ${esc(r.language || '—')} | ${fmt(r.stars)} | +${fmt(r.starsToday)} |`
      );
    }
    lines.push('');
  }

  lines.push('---', '');
  lines.push(
    `<sub>数据来源：[GitHub Trending](https://github.com/trending) · 生成时间 ${report.generatedAt}` +
      (report.note ? ` · ${report.note}` : '') +
      '</sub>',
    ''
  );
  return lines.join('\n');
}

export function renderReadme(latest, history) {
  const body = renderDaily(latest).replace(/^# .*\n/, '');
  const archive = history
    .slice(0, 30)
    .map((d) => `[${d}](daily/${d.slice(0, 7)}/${d}.md)`)
    .join(' · ');
  return `<div align="center">

# 🔥 GitHub Trending 中文日报

每天自动抓取 GitHub Trending，生成中文速览，帮你 3 分钟看完今天开源圈在火什么。

**零配置 · 免 API Key · 纯 GitHub Actions 运行**

[📖 在线阅读](https://asong07.github.io/github-trending-cn/) · [🗂 历史归档](daily/) · [⚙️ 自己部署一份](#-自己部署)

</div>

## 📅 最新一期：${latest.date}
${body}
## 🗂 最近归档

${archive || '暂无'}

## ✨ 工作原理

| 环节 | 做法 | 需要 Key？ |
|---|---|:-:|
| 抓取 | 解析 [github.com/trending](https://github.com/trending) 页面 | ❌ |
| 详情 | GitHub GraphQL 补充创建时间、topics（Actions 自带 \`GITHUB_TOKEN\`） | ❌ |
| 中文简介 | 原生中文直接用；英文走 [MyMemory](https://mymemory.translated.net/) 免费翻译，并缓存结果 | ❌ |
| 分类 / 标签 | 关键词 + topics 规则匹配 | ❌ |
| 今日看点 | 基于历史数据计算：涨星榜、新秀、爆发力、连续上榜、新面孔、大厂、语言分布 | ❌ |
| AI 摘要 | 可选增强，配置任意 OpenAI 兼容接口后自动启用 | 可选 |

## 🚀 自己部署

1. Fork 本仓库
2. 进入 **Settings → Actions → General**，把 *Workflow permissions* 设为 **Read and write**
3. （可选）进入 **Settings → Pages**，Source 选 \`Deploy from a branch\`，目录选 \`/docs\`
4. 到 **Actions** 页面手动运行一次 \`Daily Trending\`，之后每天北京时间 08:00 自动更新

**可选配置**（Settings → Secrets and variables → Actions）：

| 名称 | 类型 | 作用 |
|---|---|---|
| \`MYMEMORY_EMAIL\` | Variable | 填一个邮箱，MyMemory 免费翻译额度从每天约 5000 字符提升到 50000 |
| \`OPENAI_API_KEY\` | Secret | 启用 AI 摘要 |
| \`OPENAI_BASE_URL\` / \`AI_MODEL\` | Variable | 例如 DeepSeek：\`https://api.deepseek.com/v1\` / \`deepseek-chat\` |

## 🛠 本地运行

\`\`\`bash
# 需要 Node.js 18+，零依赖
GITHUB_TOKEN=$(gh auth token) node src/index.mjs
\`\`\`

## 📄 License

MIT
`;
}
