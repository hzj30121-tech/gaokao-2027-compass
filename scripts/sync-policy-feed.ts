import fs from 'node:fs';
import path from 'node:path';
import { extractPolicySignalsFromHtmlOrText } from '../shared/policyDiff';
import type { PolicyFeedSnapshot, PolicyFeedSourceSnapshot } from '../shared/types';
import {
  buildDefaultPolicySources,
  defaultHttpFetcher,
  sha256Text,
} from '../server/policyWatcher';

const OUTPUT_PATH = path.resolve(process.cwd(), 'public', 'policy-feed.json');

function loadExistingFeed(): PolicyFeedSnapshot | null {
  try {
    if (!fs.existsSync(OUTPUT_PATH)) return null;
    const raw = fs.readFileSync(OUTPUT_PATH, 'utf-8');
    return JSON.parse(raw) as PolicyFeedSnapshot;
  } catch {
    return null;
  }
}

async function probeOneForFeed(
  source: ReturnType<typeof buildDefaultPolicySources>[number],
  previous?: PolicyFeedSourceSnapshot,
): Promise<PolicyFeedSourceSnapshot> {
  const checkedAt = new Date().toISOString();
  try {
    const res = await defaultHttpFetcher(source.url);
    if (!res.ok) {
      return {
        sourceId: source.id,
        name: source.name,
        province: source.province,
        kind: source.kind,
        url: source.url,
        expectedWindow: source.expectedWindow,
        checkedAt,
        status:
          res.status === 403 || res.status === 401 || res.status === 412 || res.status === 429
            ? 'manual_required'
            : 'error',
        hash: previous?.hash,
        headline: previous?.headline,
        recentNotices: previous?.recentNotices,
        error: `官网返回 HTTP ${res.status}（访问受限或反爬保护），请点击「打开官网」人工查看后使用右侧「智能粘贴」解析送审。`,
      };
    }

    if (/application\/pdf|application\/octet-stream|image\//i.test(res.contentType)) {
      return {
        sourceId: source.id,
        name: source.name,
        province: source.province,
        kind: source.kind,
        url: source.url,
        expectedWindow: source.expectedWindow,
        checkedAt,
        status: 'manual_required',
        hash: previous?.hash,
        headline: previous?.headline,
        recentNotices: previous?.recentNotices,
        error: `官网返回二进制附件（${res.contentType}），已跳过自动抓取以防误解析，请人工下载核对。`,
      };
    }

    const signals = extractPolicySignalsFromHtmlOrText(res.bodyText, source.url);
    const nextHash = sha256Text(signals.cleanText.slice(0, 12000));
    const hashChanged = Boolean(previous?.hash && previous.hash !== nextHash);

    return {
      sourceId: source.id,
      name: source.name,
      province: source.province,
      kind: source.kind,
      url: source.url,
      expectedWindow: source.expectedWindow,
      checkedAt,
      status: hashChanged ? 'changed' : 'unchanged',
      hash: nextHash,
      headline: signals.headline,
      matchedKeywords: signals.matchedKeywords,
      detectedYear2027: signals.detectedYear2027,
      detectedRuleHints:
        Object.keys(signals.detectedRuleHints).length > 0 ? signals.detectedRuleHints : undefined,
      recentNotices: signals.recentNotices,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return {
      sourceId: source.id,
      name: source.name,
      province: source.province,
      kind: source.kind,
      url: source.url,
      expectedWindow: source.expectedWindow,
      checkedAt,
      status: 'manual_required',
      hash: previous?.hash,
      headline: previous?.headline,
      recentNotices: previous?.recentNotices,
      error: `巡检节点连接该官网失败（${msg}），可点击官网直达查看或等待下次自动巡检。`,
    };
  }
}

async function main() {
  const existing = loadExistingFeed();
  const prevById = new Map((existing?.sources ?? []).map((s) => [s.sourceId, s]));
  const sources = buildDefaultPolicySources();

  const concurrency = 4;
  const results: PolicyFeedSourceSnapshot[] = new Array(sources.length);
  let cursor = 0;

  async function worker() {
    while (cursor < sources.length) {
      const idx = cursor++;
      results[idx] = await probeOneForFeed(sources[idx], prevById.get(sources[idx].id));
    }
  }

  await Promise.all(Array.from({ length: Math.min(concurrency, sources.length) }, () => worker()));

  const reachable = results.filter((r) => r.status === 'unchanged' || r.status === 'changed').length;
  const noticeCount = results.reduce((sum, r) => sum + (r.recentNotices?.length ?? 0), 0);
  const changed = results.filter((r) => r.status === 'changed').length;

  // 若本次全部不可达（如离线/沙箱），避免用空失败覆盖已有有效快照
  if (reachable === 0 && existing && existing.sources.some((s) => s.status === 'unchanged' || s.status === 'changed')) {
    console.warn('[policy:sync] All sources unreachable in current network; keeping previous valid snapshot intact.');
    process.exit(0);
  }

  const nextFeed: PolicyFeedSnapshot = {
    schemaVersion: 1,
    generatedAt: new Date().toISOString(),
    generator: process.env.GITHUB_ACTIONS === 'true' ? 'github-actions-daily-radar' : 'local-cli-radar',
    cycleYear: 2027,
    summaryNote: `最近巡检 ${results.length} 个官方信源：${reachable} 个直连成功、抽取 ${noticeCount} 条官方公告、检测到 ${changed} 个页面指纹变动。`,
    sources: results,
    curatedProposals: existing?.curatedProposals ?? [],
  };

  fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });
  fs.writeFileSync(OUTPUT_PATH, `${JSON.stringify(nextFeed, null, 2)}\n`, 'utf-8');
  console.log(
    `[policy:sync] Wrote ${OUTPUT_PATH}: total=${results.length}, reachable=${reachable}, notices=${noticeCount}, changed=${changed}`,
  );
}

main().catch((err) => {
  console.error('[policy:sync] Fatal error:', err);
  process.exit(1);
});
