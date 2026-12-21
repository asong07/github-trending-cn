// 规则分类 + 标签（免 AI）
// 依据：仓库名、描述、GitHub topics

export const CATEGORIES = ['安全', 'AI / Agent', '数据 / 学习资源', '前端 / 设计', '后端 / 基础设施', '开发工具', '其他'];

// 顺序即优先级：先命中先归类
const RULES = [
  ['安全', /\b(security|pentest(ing)?|vulnerabilit(y|ies)|exploit|ctf|malware|forensics?|red[- ]?team(ing)?|cve|osint|reverse engineering|firewall|scanner)\b/i],
  ['AI / Agent', /\b(ai|llms?|agents?|agentic|gpt|claude|codex|gemini|cursor|mcp|rag|prompts?|diffusion|tts|asr|whisper|voice cloning|transformers?|inference|machine learning|deep learning|neural|copilot|openai|anthropic|chatbot|embeddings?|vector|ollama|vibe[- ]coding|models?)\b/i],
  ['数据 / 学习资源', /\b(awesome|tutorials?|courses?|guides?|roadmaps?|books?|learn(ing)?|interviews?|datasets?|resources|cheat ?sheets?|curated)\b/i],
  ['前端 / 设计', /\b(react|vue|svelte|angular|next\.?js|css|tailwind|frontend|front-end|ui|ux|design|motion|animations?|figma|components?|browser extension)\b/i],
  ['后端 / 基础设施', /\b(database|distributed|file ?system|kubernetes|k8s|docker|server|serverless|cloud|storage|infra(structure)?|backend|firmware|linux|kernel|operating system|networking|proxy|self-hosted|home assistant)\b/i],
  ['开发工具', /\b(cli|terminal|shell|editor|ide|vs ?code|neovim|vim|git|devtools?|debug(ger)?|lint(er)?|compiler|sdk|framework|library|testing|build tool|package manager)\b/i],
];

// 标签：命中即添加（最多 3 个）
const TAGS = [
  [/\b(mcp)\b/i, 'MCP'],
  [/\bskills?\b/i, 'Skills'],
  [/\bagents?|agentic\b/i, 'Agent'],
  [/\bllms?\b/i, 'LLM'],
  [/\blocal[- ]first|fully[- ]local|on-device|offline\b/i, '本地优先'],
  [/\bself-hosted\b/i, '自托管'],
  [/\bopen[- ]source\b/i, '开源'],
  [/\b(voice|tts|speech|audio)\b/i, '语音'],
  [/\b(video|film|motion)\b/i, '视频'],
  [/\b(trading|stock|finance)\b/i, '金融'],
  [/\bcli\b/i, 'CLI'],
  [/\b(pentest|vulnerabilit|security)\w*/i, '安全'],
];

export function classify(repo) {
  const text = [repo.name, repo.description, ...(repo.topics || [])].join(' ').replace(/[-_]/g, ' ');
  // 按命中次数打分，同分时按 RULES 顺序优先
  let best = ['其他', 0];
  for (const [cat, re] of RULES) {
    const n = (text.match(new RegExp(re.source, 'gi')) || []).length;
    if (n > best[1]) best = [cat, n];
  }
  const category = best[0];

  const tags = [];
  const alt = repo.description.match(/alternative to ([A-Z][\w+-]*(?:[ .][A-Z][\w+-]*)?)/i);
  if (alt) tags.push(`${alt[1]} 替代品`);
  for (const [re, label] of TAGS) {
    if (tags.length >= 3) break;
    if (re.test(text) && !tags.includes(label)) tags.push(label);
  }
  // 标签不够时用 topics 补
  for (const t of repo.topics || []) {
    if (tags.length >= 3) break;
    if (!tags.some((x) => x.toLowerCase() === t.toLowerCase())) tags.push(t);
  }
  return { category, tags };
}
