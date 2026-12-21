// 生成 Markdown 日报 / README / 数据索引

const fmt = (n) => (n >= 10000 ? (n / 1000).toFixed(1) + 'k' : n.toLocaleString('en-US'));
const esc = (s = '') => String(s).replace(/\|/g, '\\|').replace(/\n/g, ' ');

export function renderDaily(report) {
  const { date, headline, highlights, repos, ai } = report;
  const lines = [];
  lines.push(`# 🔥 GitHub Trending 中文日报 · ${date}`, '');
  if (headline) lines.push(`> **${headline}**`, '');
  if (highlights?.length) {
    lines.push('## 💡 今日看点', '');
    highlights.forEach((h) => lines.push(`- ${h}`));
    lines.push('');
  }

  // 按分类分组
  const groups = new Map();
  for (const r of repos) {
    const c = r.category || '全部';
    if (!groups.has(c)) groups.set(c, []);
    groups.get(c).push(r);
  }

  lines.push('## 📈 今日上榜', '');
  for (const [cat, list] of groups) {
    if (groups.size > 1) lines.push(`### ${cat}`, '');
    lines.push('| # | 项目 | 简介 | 语言 | ⭐ 总数 | 🔥 今日 |', '|:-:|---|---|:-:|--:|--:|');
    for (const r of list) {
      const intro = r.summary || r.description || '—';
      lines.push(
        `| ${r.rank} | [**${esc(r.fullName)}**](${r.url}) | ${esc(intro)} | ${esc(r.language || '—')} | ${fmt(r.stars)} | +${fmt(r.starsToday)} |`
      );
    }
    lines.push('');
  }

  lines.push('---', '');
  lines.push(
    `<sub>数据来源：[GitHub Trending](https://github.com/trending) · 生成时间 ${report.generatedAt}` +
      (ai ? ` · 摘要由 ${ai.model} 生成，仅供参考` : ' · 未启用 AI 摘要') +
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

每天自动抓取 GitHub Trending，用 AI 生成中文速览，帮你 3 分钟看完今天开源圈在火什么。

[📖 在线阅读](https://asong07.github.io/github-trending-cn/) · [🗂 历史归档](daily/) · [⚙️ 自己部署一份](#-自己部署)

</div>

## 📅 最新一期：${latest.date}
${body}
## 🗂 最近归档

${archive || '暂无'}

## 🚀 自己部署

1. Fork 本仓库
2. 进入 **Settings → Actions → General**，把 *Workflow permissions* 设为 **Read and write**
3. （可选）进入 **Settings → Pages**，Source 选 \`Deploy from a branch\`，目录选 \`/docs\`
4. （可选，开启 AI 中文摘要）在 **Settings → Secrets and variables → Actions** 中配置：
   - Secret \`OPENAI_API_KEY\`：你的 API Key
   - Variable \`OPENAI_BASE_URL\` 和 \`AI_MODEL\`：见下表
5. 到 **Actions** 页面手动运行一次 \`Daily Trending\`，之后每天北京时间 08:00 自动更新

| 服务 | OPENAI_BASE_URL | AI_MODEL |
|---|---|---|
| DeepSeek | \`https://api.deepseek.com/v1\` | \`deepseek-chat\` |
| Google Gemini | \`https://generativelanguage.googleapis.com/v1beta/openai\` | \`gemini-2.5-flash\` |
| 通义千问 | \`https://dashscope.aliyuncs.com/compatible-mode/v1\` | \`qwen-plus\` |
| OpenAI | \`https://api.openai.com/v1\` | \`gpt-4.1-mini\` |

不配置 Key 也能正常运行，只是展示仓库原始英文描述。

## 🛠 本地运行

\`\`\`bash
# 需要 Node.js 18+，零依赖
OPENAI_API_KEY=sk-xxx OPENAI_BASE_URL=https://api.deepseek.com/v1 AI_MODEL=deepseek-chat node src/index.mjs
\`\`\`

## 📄 License

MIT
`;
}
