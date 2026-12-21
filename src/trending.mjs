// 抓取并解析 GitHub Trending 页面（零依赖）

const decode = (s = '') =>
  s
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();

const num = (s = '') => Number(String(s).replace(/[^\d]/g, '')) || 0;

export function parseTrending(html) {
  const blocks = html.split('<article class="Box-row">').slice(1);
  return blocks
    .map((raw) => {
      const b = raw.split('</article>')[0];
      const h2 = b.match(/<h2[\s\S]*?<a[^>]*href="\/([^"]+)"/);
      if (!h2) return null;
      const fullName = h2[1].trim();
      const [owner, name] = fullName.split('/');
      const desc = b.match(/<p class="[^"]*color-fg-muted[^"]*">([\s\S]*?)<\/p>/);
      const lang = b.match(/itemprop="programmingLanguage">([^<]+)</);
      const langColor = b.match(/repo-language-color" style="background-color: ([^"]+)"/);
      const stars = b.match(new RegExp(`href="/${fullName}/stargazers"[^>]*>([\\s\\S]*?)</a>`));
      const forks = b.match(new RegExp(`href="/${fullName}/forks"[^>]*>([\\s\\S]*?)</a>`));
      const today = b.match(/([\d,]+) stars? (today|this week|this month)/);
      return {
        fullName,
        owner,
        name,
        url: `https://github.com/${fullName}`,
        description: desc ? decode(desc[1]) : '',
        language: lang ? decode(lang[1]) : '',
        languageColor: langColor ? langColor[1] : '',
        stars: stars ? num(decode(stars[1])) : 0,
        forks: forks ? num(decode(forks[1])) : 0,
        starsToday: today ? num(today[1]) : 0,
      };
    })
    .filter(Boolean);
}

export async function fetchTrending({ language = '', since = 'daily' } = {}) {
  const path = language ? `/${encodeURIComponent(language)}` : '';
  const url = `https://github.com/trending${path}?since=${since}`;
  let lastErr;
  for (let i = 0; i < 3; i++) {
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': 'github-trending-cn (+https://github.com)', Accept: 'text/html' },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status} ${url}`);
      const list = parseTrending(await res.text());
      if (!list.length) throw new Error(`解析结果为空：${url}（页面结构可能变了）`);
      return list;
    } catch (e) {
      lastErr = e;
      await new Promise((r) => setTimeout(r, 2000 * (i + 1)));
    }
  }
  throw lastErr;
}
