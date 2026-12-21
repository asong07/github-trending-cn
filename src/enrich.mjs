// 用 GitHub GraphQL 补充仓库详情（创建时间、topics、license）
// Actions 内用自带的 GITHUB_TOKEN 即可，本地用 `gh auth token`；没有 token 时跳过
export async function enrich(repos) {
  const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
  if (!token) {
    console.warn('⚠️  未设置 GITHUB_TOKEN，跳过仓库详情补充');
    return false;
  }
  const fields = 'createdAt homepageUrl licenseInfo { spdxId } repositoryTopics(first: 8) { nodes { topic { name } } }';
  const query =
    'query {\n' +
    repos
      .map((r, i) => `r${i}: repository(owner: ${JSON.stringify(r.owner)}, name: ${JSON.stringify(r.name)}) { ${fields} }`)
      .join('\n') +
    '\n}';
  try {
    const res = await fetch('https://api.github.com/graphql', {
      method: 'POST',
      signal: AbortSignal.timeout(30_000),
      headers: { Authorization: `bearer ${token}`, 'Content-Type': 'application/json', 'User-Agent': 'github-trending-cn' },
      body: JSON.stringify({ query }),
    });
    const json = await res.json();
    const data = json.data || {};
    repos.forEach((r, i) => {
      const d = data[`r${i}`];
      if (!d) return;
      r.createdAt = d.createdAt;
      r.homepage = d.homepageUrl || '';
      r.license = d.licenseInfo?.spdxId || '';
      r.topics = (d.repositoryTopics?.nodes || []).map((n) => n.topic.name);
    });
    console.log(`✅ 补充了 ${repos.filter((r) => r.createdAt).length} 个仓库的详情`);
    return true;
  } catch (e) {
    console.warn('⚠️  仓库详情补充失败：', e.message);
    return false;
  }
}
