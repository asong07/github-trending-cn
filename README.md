<div align="center">

# 🔥 GitHub Trending 中文日报

每天自动抓取 GitHub Trending，用 AI 生成中文速览，帮你 3 分钟看完今天开源圈在火什么。

[📖 在线阅读](https://asong07.github.io/github-trending-cn/) · [🗂 历史归档](daily/) · [⚙️ 自己部署一份](#-自己部署)

</div>

## 📅 最新一期：2026-12-21

## 📈 今日上榜

| # | 项目 | 简介 | 语言 | ⭐ 总数 | 🔥 今日 |
|:-:|---|---|:-:|--:|--:|
| 1 | [**sickn33/agentic-awesome-skills**](https://github.com/sickn33/agentic-awesome-skills) | 3,882+ reusable AI agent skills for Claude Code, Codex, Cursor and Gemini CLI. AAS Core adds local catalog discovery, agent-owned selection and plan preview. CLI, MCP and plugins. | Python | 53.3k | +752 |
| 2 | [**Leonxlnx/cinetic**](https://github.com/Leonxlnx/cinetic) | Cinematic launch films and motion design from code, directed by your coding agent. | TypeScript | 8,069 | +1,919 |
| 3 | [**google/GNM**](https://github.com/google/GNM) | An open ecosystem of parametric human models and perception stacks, starting with GNM Head. | Python | 5,707 | +1,826 |
| 4 | [**openhackai/OpenHack**](https://github.com/openhackai/OpenHack) | The #1 Open Source Pentest Harness | TypeScript | 3,622 | +1,189 |
| 5 | [**debpalash/VoiceStudio**](https://github.com/debpalash/VoiceStudio) | VoiceStudio is the open-source, fully-local ElevenLabs alternative — voice cloning, voice design, video dubbing, dictation, transcription & audiobook creation in 646 languages. | Python | 132.5k | +1,738 |
| 6 | [**fastrepl/anarlog**](https://github.com/fastrepl/anarlog) | Open-source, local-first AI notepad for private meetings. Bot-free, local SQLite, BYOK & native Rust/GPUI alternative to Granola. | Rust | 12.2k | +791 |
| 7 | [**HKUDS/Vibe-Trading**](https://github.com/HKUDS/Vibe-Trading) | "Vibe-Trading: Your Personal Trading Agent" | Python | 41.3k | +302 |
| 8 | [**NVIDIA/garak**](https://github.com/NVIDIA/garak) | the LLM vulnerability scanner | Python | 11.3k | +647 |
| 9 | [**scenario-labs/skills**](https://github.com/scenario-labs/skills) | Get production-ready images, video, audio, and 3D from any AI agent: skills that pick the right model, price before spending, and keep characters and brands consistent through the Scenario MCP, plus expert teams that drive Blender, Maya, ZBrush, Unreal, and Unity. | Python | 5,421 | +102 |
| 10 | [**affaan-m/ECC**](https://github.com/affaan-m/ECC) | The agent harness performance optimization system. Skills, instincts, memory, security, and research-first development for Claude Code, Codex, Opencode, Cursor and beyond. | JavaScript | 326.0k | +630 |
| 11 | [**1jehuang/jcode**](https://github.com/1jehuang/jcode) | High performance coding agent harness written in Rust, built for heavy multi-agent dev workflows | Rust | 23.3k | +454 |
| 12 | [**HuskerMinion/techo5**](https://github.com/HuskerMinion/techo5) | Open firmware for the Echo Show 5, 1st and 2nd gen: Alpine Linux instead of Android, no Alexa. A local Home Assistant voice satellite with its own touch screen, on-device wake word, SSH and A/B over-the-air updates. | Go | 1,557 | +158 |
| 13 | [**HiveForensics-AI/knolo-core**](https://github.com/HiveForensics-AI/knolo-core) | The open framework AI agents use to share knowledge with one another. Pack knowledge into a portable, verifiable Knowledge Image, pin it by digest, mount it locally over MCP, and prove what was used. Local-first, deterministic, no vector DB required. | JavaScript | 1,076 | +471 |
| 14 | [**deepseek-ai/3FS**](https://github.com/deepseek-ai/3FS) | A high-performance distributed file system designed to address the challenges of AI training and inference workloads. | C++ | 11.4k | +86 |
| 15 | [**ZhuLinsen/daily_stock_analysis**](https://github.com/ZhuLinsen/daily_stock_analysis) | LLM 驱动的多市场股票智能分析系统：多源行情、实时新闻、决策看板与自动推送，支持零成本定时运行。 LLM-powered multi-market stock analysis system with multi-source market data, real-time news, decision dashboard, automated notifications, and cost-free scheduled runs. | Python | 77.9k | +110 |
| 16 | [**MengTo/Skills**](https://github.com/MengTo/Skills) | Agent skills for designers and builders using Codex, Claude, Cursor, and other AI coding agents. At DesignCode, I teach courses on using AI tools to build apps and games. | HTML | 12.0k | +462 |

---

<sub>数据来源：[GitHub Trending](https://github.com/trending) · 生成时间 2026-12-21 21:44 (UTC+8) · 未启用 AI 摘要</sub>

## 🗂 最近归档

[2026-12-21](daily/2026-12/2026-12-21.md)

## 🚀 自己部署

1. Fork 本仓库
2. 进入 **Settings → Actions → General**，把 *Workflow permissions* 设为 **Read and write**
3. （可选）进入 **Settings → Pages**，Source 选 `Deploy from a branch`，目录选 `/docs`
4. （可选，开启 AI 中文摘要）在 **Settings → Secrets and variables → Actions** 中配置：
   - Secret `OPENAI_API_KEY`：你的 API Key
   - Variable `OPENAI_BASE_URL` 和 `AI_MODEL`：见下表
5. 到 **Actions** 页面手动运行一次 `Daily Trending`，之后每天北京时间 08:00 自动更新

| 服务 | OPENAI_BASE_URL | AI_MODEL |
|---|---|---|
| DeepSeek | `https://api.deepseek.com/v1` | `deepseek-chat` |
| Google Gemini | `https://generativelanguage.googleapis.com/v1beta/openai` | `gemini-2.5-flash` |
| 通义千问 | `https://dashscope.aliyuncs.com/compatible-mode/v1` | `qwen-plus` |
| OpenAI | `https://api.openai.com/v1` | `gpt-4.1-mini` |

不配置 Key 也能正常运行，只是展示仓库原始英文描述。

## 🛠 本地运行

```bash
# 需要 Node.js 18+，零依赖
OPENAI_API_KEY=sk-xxx OPENAI_BASE_URL=https://api.deepseek.com/v1 AI_MODEL=deepseek-chat node src/index.mjs
```

## 📄 License

MIT
