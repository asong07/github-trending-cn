// 免 Key 中文化：
// 1) 描述本身含中文 → 直接提取中文部分
// 2) 否则调用 MyMemory 免费翻译接口（无需 Key；匿名每天约 5000 字符，配置 MYMEMORY_EMAIL 可提升到 50000）
// 3) 结果写入缓存，重复上榜的项目不再重复翻译
import { readFile, writeFile } from 'node:fs/promises';

const CJK = /[\u4e00-\u9fff]/;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const decode = (s = '') =>
  s
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .trim();

// "中文介绍。 English intro." → "中文介绍。"
export function chinesePart(s) {
  const segs = s.split(/(?<=[。！？.!?])\s+/).filter((x) => CJK.test(x));
  return (segs.length ? segs.join(' ') : s).trim();
}

// 机翻术语校正：更贴近中文开发者的习惯说法（只在原文确实提到对应词时替换）
export function polish(zh, en) {
  let s = zh;
  if (/agent/i.test(en) && !/proxy/i.test(en)) {
    s = s
      .replace(/编码代理|编程代理/g, '编程 Agent')
      .replace(/(AI|人工智能) ?代理/g, 'AI Agent')
      .replace(/智能体|代理程序|代理/g, 'Agent')
      .replace(/([\u4e00-\u9fff])Agent/g, '$1 Agent')
      .replace(/Agent([\u4e00-\u9fff])/g, 'Agent $1');
  }
  if (/\bAI\b/.test(en)) s = s.replace(/人工智能/g, 'AI');
  if (/\bLLM/.test(en)) s = s.replace(/大型语言模型|大语言模型/g, 'LLM');
  return s
    .replace(/您的/g, '你的')
    .replace(/您/g, '你')
    .replace(/([\u4e00-\u9fff])([A-Za-z][\w.+-]*)/g, '$1 $2') // 中英文之间加空格
    .replace(/([A-Za-z0-9][\w.+-]*)([\u4e00-\u9fff])/g, '$1 $2')
    .replace(/ {2,}/g, ' ')
    .trim();
}

// MyMemory 单次请求上限 500 字节，按句子切块
function chunks(text, max = 450) {
  if (Buffer.byteLength(text) <= max) return [text];
  const sentences = text.match(/[^.!?。！？]+[.!?。！？]*\s*/g) || [text];
  const out = [];
  let cur = '';
  for (const s of sentences) {
    if (cur && Buffer.byteLength(cur + s) > max) {
      out.push(cur.trim());
      cur = '';
    }
    cur += s;
  }
  if (cur.trim()) out.push(cur.trim());
  return out.map((c) => (Buffer.byteLength(c) > max ? c.slice(0, 400) : c));
}

class QuotaError extends Error {}

async function mymemory(text) {
  const params = new URLSearchParams({ q: text, langpair: 'en|zh-CN' });
  if (process.env.MYMEMORY_EMAIL) params.set('de', process.env.MYMEMORY_EMAIL);
  const res = await fetch(`https://api.mymemory.translated.net/get?${params}`, {
    signal: AbortSignal.timeout(20_000),
  });
  const data = await res.json();
  const out = data?.responseData?.translatedText || '';
  if (data.quotaFinished || /MYMEMORY WARNING|ALL AVAILABLE FREE/i.test(out)) {
    throw new QuotaError('MyMemory 今日免费额度已用完');
  }
  if (Number(data.responseStatus) !== 200 || !out) {
    throw new Error(`MyMemory 返回异常：${data.responseStatus} ${data.responseDetails || ''}`);
  }
  return decode(out);
}

async function readJson(file, fallback) {
  try {
    return JSON.parse(await readFile(file, 'utf8'));
  } catch {
    return fallback;
  }
}

export async function translateAll(repos, cacheFile) {
  const cache = await readJson(cacheFile, {});
  const stats = { native: 0, cached: 0, translated: 0, failed: 0 };
  let disabled = false;
  let consecutiveFail = 0;

  for (const r of repos) {
    const d = r.description;
    if (!d) continue;
    if (CJK.test(d)) {
      r.summary = chinesePart(d);
      r.summarySource = 'native';
      stats.native++;
      continue;
    }
    if (cache[d]) {
      r.summary = polish(cache[d], d);
      r.summarySource = 'mt';
      stats.cached++;
      continue;
    }
    if (disabled) {
      stats.failed++;
      continue;
    }
    try {
      const parts = [];
      for (const c of chunks(d)) {
        parts.push(await mymemory(c));
        await sleep(300);
      }
      cache[d] = parts.join('');
      r.summary = polish(cache[d], d);
      r.summarySource = 'mt';
      stats.translated++;
      consecutiveFail = 0;
    } catch (e) {
      stats.failed++;
      console.warn(`⚠️  翻译失败 ${r.fullName}：${e.message}`);
      if (e instanceof QuotaError || ++consecutiveFail >= 3) {
        console.warn('⚠️  停止翻译，剩余项目保留英文描述');
        disabled = true;
      }
    }
  }

  // 缓存只保留最近 3000 条
  const trimmed = Object.fromEntries(Object.entries(cache).slice(-3000));
  await writeFile(cacheFile, JSON.stringify(trimmed, null, 1));
  return stats;
}
