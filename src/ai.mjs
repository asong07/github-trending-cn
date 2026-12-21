// AI 中文摘要：优先 GitHub Models（Actions 内用 GITHUB_TOKEN 免费调用），
// 也支持任意 OpenAI 兼容接口（OPENAI_API_KEY + OPENAI_BASE_URL）。
// 没有可用凭据时返回 null，主流程会降级为仅展示原始描述。

export const CATEGORIES = ['AI / Agent', '开发工具', '前端 / 设计', '后端 / 基础设施', '数据 / 学习资源', '安全', '其他'];

function resolveProvider() {
  if (process.env.OPENAI_API_KEY) {
    return {
      name: 'openai-compatible',
      url: (process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, '') + '/chat/completions',
      key: process.env.OPENAI_API_KEY,
      model: process.env.AI_MODEL || 'gpt-4.1-mini',
    };
  }
  const gh = process.env.GITHUB_MODELS_TOKEN || process.env.GITHUB_TOKEN;
  if (gh) {
    return {
      name: 'github-models',
      url: 'https://models.github.ai/inference/chat/completions',
      key: gh,
      model: process.env.AI_MODEL || 'openai/gpt-4.1-mini',
    };
  }
  return null;
}

async function chat(provider, messages, timeoutMs = 90_000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(provider.url, {
      method: 'POST',
      signal: ctrl.signal,
      headers: { Authorization: `Bearer ${provider.key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: provider.model,
        temperature: 0.3,
        response_format: { type: 'json_object' },
        messages,
      }),
    });
    const text = await res.text();
    if (!res.ok) throw new Error(`AI 接口 HTTP ${res.status}: ${text.slice(0, 300)}`);
    const content = JSON.parse(text).choices?.[0]?.message?.content || '{}';
    return JSON.parse(content.replace(/^```(?:json)?|```$/g, '').trim());
  } finally {
    clearTimeout(t);
  }
}

const SYSTEM = `你是一名资深开源观察者，为中文开发者撰写「GitHub Trending 每日速览」。
要求：
- 语言：简体中文，专业但口语化，不要营销腔，不要编造仓库没有的信息。
- 专有名词（项目名、框架名、协议名）保持英文原样。
- 只输出 JSON。`;

export async function summarize(repos) {
  const provider = resolveProvider();
  if (!provider) {
    console.warn('⚠️  未找到 AI 凭据，跳过中文摘要（设置 GITHUB_TOKEN 或 OPENAI_API_KEY 即可启用）');
    return null;
  }
  const input = repos.map((r) => ({
    repo: r.fullName,
    description: r.description,
    language: r.language,
    stars: r.stars,
    starsToday: r.starsToday,
  }));
  const user = `下面是今天 GitHub Trending 上的仓库（JSON）：
${JSON.stringify(input)}

请返回如下结构的 JSON：
{
  "headline": "一句话概括今天的整体趋势（≤30字）",
  "highlights": ["今日看点1（≤50字，点名具体项目）", "今日看点2", "今日看点3"],
  "repos": [
    {
      "repo": "owner/name（与输入完全一致）",
      "summary": "一句话中文介绍：它是什么、解决什么问题（≤45字）",
      "category": "从以下选一个：${CATEGORIES.join(' | ')}",
      "tags": ["2-3个中文或英文短标签"]
    }
  ]
}
repos 必须覆盖输入中的每一个仓库。`;

  try {
    console.log(`🤖 调用 ${provider.name} (${provider.model}) 生成中文摘要…`);
    const out = await chat(provider, [
      { role: 'system', content: SYSTEM },
      { role: 'user', content: user },
    ]);
    const map = new Map((out.repos || []).map((x) => [String(x.repo).toLowerCase(), x]));
    return {
      provider: provider.name,
      model: provider.model,
      headline: out.headline || '',
      highlights: Array.isArray(out.highlights) ? out.highlights.slice(0, 5) : [],
      byRepo: map,
    };
  } catch (e) {
    console.warn('⚠️  AI 摘要失败，降级为原始描述：', e.message);
    return null;
  }
}
