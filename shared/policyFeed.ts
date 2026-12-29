import {
  computeBrochureDiff,
  computeMajorGroupPatchDiff,
  computeProvinceRuleDiff,
} from './policyDiff';
import { resolveProvinceRules } from './provinceRules';
import type {
  PendingPolicyUpdate,
  PolicyFeedSnapshot,
  PolicySourceConfig,
  PolicySyncSummary,
  ProvinceCode,
  ProvinceRuleOverride,
  WorkspaceState,
} from './types';

export const CLOUD_POLICY_FEED_RAW_URL =
  'https://raw.githubusercontent.com/hzj30121-tech/gaokao-2027-compass/main/public/policy-feed.json';
export const LOCAL_STATIC_POLICY_FEED_URL = './policy-feed.json';
export const POLICY_FEED_ACTIONS_URL =
  'https://github.com/hzj30121-tech/gaokao-2027-compass/actions/workflows/policy-feed-sync.yml';

export function parsePolicyFeedJson(raw: unknown): { ok: true; feed: PolicyFeedSnapshot } | { ok: false; error: string } {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, error: '政策快照 JSON 不是合法对象' };
  }
  const obj = raw as Partial<PolicyFeedSnapshot>;
  if (typeof obj.schemaVersion !== 'number' || typeof obj.generatedAt !== 'string' || !Array.isArray(obj.sources)) {
    return { ok: false, error: '政策快照缺少必需字段（schemaVersion / generatedAt / sources）' };
  }
  return {
    ok: true,
    feed: {
      schemaVersion: obj.schemaVersion,
      generatedAt: obj.generatedAt,
      generator: typeof obj.generator === 'string' ? obj.generator : 'unknown',
      cycleYear: typeof obj.cycleYear === 'number' ? obj.cycleYear : 2027,
      summaryNote: typeof obj.summaryNote === 'string' ? obj.summaryNote : '',
      sources: obj.sources,
      curatedProposals: Array.isArray(obj.curatedProposals) ? obj.curatedProposals : [],
    },
  };
}

/**
 * 将云端/导入的 PolicyFeedSnapshot 安全合入 WorkspaceState：
 * 1. 更新所有匹配信源的最新状态、官网公告列表、指纹与时间戳；
 * 2. 发现指纹实质变更或 2027 规则变化或 curatedProposals 时，按 dedupeKey 去重写入 Staging 暂存区；
 * 3. 严守方案 B 铁律：绝不绕过人工签核直接修改正式规则或专业组库。
 */
export function reconcilePolicyFeedIntoState(
  state: WorkspaceState,
  feed: PolicyFeedSnapshot,
  options?: {
    sourceId?: string;
    mode?: PolicySyncSummary['mode'];
    feedUrlUsed?: string;
  },
): PolicySyncSummary {
  const filterSourceId = options?.sourceId;
  const targetSnapshots = filterSourceId
    ? feed.sources.filter((s) => s.sourceId === filterSourceId)
    : feed.sources;

  const existingDedupeKeys = new Set(
    state.pendingUpdates
      .map((u) => u.dedupeKey)
      .filter((k): k is string => Boolean(k)),
  );

  const rules = resolveProvinceRules(state.provinceRulesOverrides);
  let checkedCount = 0;
  let reachableCount = 0;
  let changedCount = 0;
  let stagedNewCount = 0;
  let manualRequiredCount = 0;
  let noticesDiscoveredCount = 0;

  for (const snap of targetSnapshots) {
    checkedCount++;
    const notices = snap.recentNotices ?? [];
    noticesDiscoveredCount += notices.length;

    let idx = state.policySources.findIndex((s) => s.id === snap.sourceId);
    if (idx === -1) {
      const added: PolicySourceConfig = {
        id: snap.sourceId,
        name: snap.name,
        province: snap.province,
        kind: snap.kind,
        url: snap.url,
        expectedWindow: snap.expectedWindow || '2027 年 1–6 月官方发布窗口',
        checkFrequency: 'daily_peak',
        enabled: true,
        lastStatus: 'idle',
      };
      state.policySources.push(added);
      idx = state.policySources.length - 1;
    }

    const prev = state.policySources[idx];
    const isReachable = snap.status === 'unchanged' || snap.status === 'changed';
    if (isReachable) reachableCount++;
    if (snap.status === 'manual_required' || snap.status === 'error') manualRequiredCount++;

    const hashChanged = Boolean(prev.lastHash && snap.hash && prev.lastHash !== snap.hash);
    const prevNoticeTitles = new Set((prev.recentNotices ?? []).map((n) => n.title));
    const newlyFound2027Notices = notices.filter(
      (n) => n.has2027 && !prevNoticeTitles.has(n.title),
    );
    const hasRuleHint =
      (snap.province === 'SN' || snap.province === 'HN') &&
      Boolean(snap.detectedRuleHints && Object.keys(snap.detectedRuleHints).length > 0);

    let stagedThisSource = false;

    if (isReachable && (hashChanged || hasRuleHint || (!prev.lastHash && newlyFound2027Notices.length > 0))) {
      // 1) 优先探测是否存在 2027 省规则数值变动
      if (hasRuleHint && (snap.province === 'SN' || snap.province === 'HN')) {
        const targetProv: ProvinceCode = snap.province;
        const candidatePatch: ProvinceRuleOverride = {
          ...snap.detectedRuleHints,
          effectiveYear: 2027,
          updatedAt: snap.checkedAt,
          sourceNote: `云端政策雷达自动监测自「${snap.name}」：${snap.headline || '最新公告'}`,
        };
        const diffs = computeProvinceRuleDiff(rules[targetProv], candidatePatch);
        const dedupeKey = `feed-rule:${snap.sourceId}:${snap.hash || snap.checkedAt}:${diffs.map((d) => `${d.field}=${d.after}`).join('|')}`;
        if (diffs.length > 0 && !existingDedupeKeys.has(dedupeKey)) {
          state.pendingUpdates.unshift({
            id: `upd-feed-rule-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            sourceId: snap.sourceId,
            sourceName: snap.name,
            province: targetProv,
            kind: 'province_rule',
            title: `【云端雷达】${rules[targetProv].name} 2027 投档/志愿规则疑似变更`,
            detectedAt: snap.checkedAt,
            sourceUrl: notices[0]?.url || snap.url,
            summary: `云端定时巡检发现「${snap.name}」出现规则差异（${diffs.length} 项），请点开原文核实后签核生效。`,
            diffFields: diffs,
            payload: {
              provinceRulePatch: { ...candidatePatch, province: targetProv },
            },
            status: 'pending',
            dedupeKey,
          });
          existingDedupeKeys.add(dedupeKey);
          stagedThisSource = true;
          stagedNewCount++;
        }
      }

      // 2) 若无省规则变更但检测到指纹变化或新增 2027 官方公告 -> 生成政策公告提醒卡片
      if (!stagedThisSource && (hashChanged || newlyFound2027Notices.length > 0)) {
        const keySeed = snap.hash || newlyFound2027Notices.map((n) => n.title).join('|');
        const dedupeKey = `feed-notice:${snap.sourceId}:${keySeed}`;
        if (!existingDedupeKeys.has(dedupeKey)) {
          const highlightNotice = newlyFound2027Notices[0] || notices[0];
          state.pendingUpdates.unshift({
            id: `upd-feed-notice-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            sourceId: snap.sourceId,
            sourceName: snap.name,
            province: snap.province,
            kind: 'policy_notice',
            title: `【云端新公告】${snap.name}`,
            detectedAt: snap.checkedAt,
            sourceUrl: highlightNotice?.url || snap.url,
            summary: highlightNotice
              ? `发现最新官方动态：「${highlightNotice.title}」${highlightNotice.publishedDate ? `（${highlightNotice.publishedDate}）` : ''}。命中关键词：${(snap.matchedKeywords ?? []).join(' / ') || '官网更新'}。`
              : `云端巡检检测到页面指纹由 ${prev.lastHash ?? '基线'} 变为 ${snap.hash}，最新标题：${snap.headline || '无'}。`,
            diffFields: [
              {
                field: 'latestNotice',
                label: '最新监测公告 / 指纹',
                before: prev.lastHeadline || prev.lastHash || '首次接入云端雷达',
                after: `${highlightNotice?.title || snap.headline || '官网正文变更'}${snap.hash ? `（指纹 ${snap.hash}）` : ''}`,
                riskLevel: snap.detectedYear2027 ? 'high' : 'medium',
              },
            ],
            payload: {
              noticeText: notices.map((n) => `${n.publishedDate || ''} ${n.title} (${n.url})`).join('\n'),
            },
            status: 'pending',
            dedupeKey,
          });
          existingDedupeKeys.add(dedupeKey);
          stagedThisSource = true;
          stagedNewCount++;
        }
      }
    }

    if (stagedThisSource || snap.status === 'changed') {
      changedCount++;
    }

    state.policySources[idx] = {
      ...prev,
      name: snap.name || prev.name,
      url: snap.url || prev.url,
      lastCheckedAt: snap.checkedAt,
      lastStatus: stagedThisSource ? 'changed' : snap.status,
      lastHash: snap.hash ?? prev.lastHash,
      lastHeadline: snap.headline ?? prev.lastHeadline,
      lastError: isReachable ? undefined : snap.error,
      recentNotices: notices.length > 0 ? notices : prev.recentNotices,
    };
  }

  // 3) 合并云端官方核验的结构化政策更新包（curatedProposals，如 2027 省规则/章程/拆并补丁）
  if (!filterSourceId && Array.isArray(feed.curatedProposals)) {
    for (const prop of feed.curatedProposals) {
      const dedupeKey = `curated:${prop.proposalId}`;
      if (existingDedupeKeys.has(dedupeKey)) continue;

      let diffFields: PendingPolicyUpdate['diffFields'] = [];
      if (prop.kind === 'province_rule' && prop.payload.provinceRulePatch) {
        const { province, ...patch } = prop.payload.provinceRulePatch;
        diffFields = computeProvinceRuleDiff(rules[province], patch);
        if (diffFields.length === 0) continue; // 本地已与该政策一致则跳过
      } else if (prop.kind === 'brochure_text' && prop.payload.brochurePatch) {
        const group = state.majorGroups.find((g) => g.id === prop.payload.brochurePatch!.groupId);
        if (!group) continue;
        diffFields = computeBrochureDiff(group.brochureText, prop.payload.brochurePatch.newBrochureText);
        if (diffFields.length === 0) continue;
      } else if (prop.kind === 'major_group_patch' && prop.payload.majorGroupPatch) {
        const group = state.majorGroups.find((g) => g.id === prop.payload.majorGroupPatch!.groupId);
        if (!group) continue;
        diffFields = computeMajorGroupPatchDiff(group, prop.payload.majorGroupPatch);
        if (diffFields.length === 0) continue;
      } else {
        diffFields = [
          {
            field: 'curatedPolicy',
            label: '官方 2027 政策核验摘要',
            before: '上一期基线口径',
            after: prop.title,
            riskLevel: 'medium',
          },
        ];
      }

      state.pendingUpdates.unshift({
        id: `upd-curated-${prop.proposalId}`,
        sourceId: prop.sourceId,
        sourceName: prop.sourceName,
        province: prop.province,
        kind: prop.kind,
        title: prop.title,
        detectedAt: prop.detectedAt,
        sourceUrl: prop.sourceUrl,
        summary: prop.summary,
        diffFields,
        payload: prop.payload,
        status: 'pending',
        dedupeKey,
      });
      existingDedupeKeys.add(dedupeKey);
      stagedNewCount++;
      changedCount++;
    }
  }

  state.lastPolicyFeedSyncedAt = feed.generatedAt;
  state.lastPolicyFeedGenerator = feed.generator;

  return {
    mode: options?.mode ?? 'cloud-feed',
    feedGeneratedAt: feed.generatedAt,
    feedGenerator: feed.generator,
    feedUrlUsed: options?.feedUrlUsed,
    checkedCount,
    reachableCount,
    changedCount,
    stagedNewCount,
    manualRequiredCount,
    noticesDiscoveredCount,
    policySources: state.policySources,
    pendingUpdates: state.pendingUpdates,
  };
}
