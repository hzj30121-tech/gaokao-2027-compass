import {
  computeBrochureDiff,
  computeMajorGroupPatchDiff,
  computeProvinceRuleDiff,
  extractPolicySignalsFromHtmlOrText,
  parseSmartPolicyAnnouncement,
} from '../shared/policyDiff';
import {
  resolveProvinceRules,
  validateProvinceRuleOverride,
} from '../shared/provinceRules';
import type {
  MajorGroup,
  PendingPolicyUpdate,
  PolicySourceConfig,
  ProvinceCode,
  ProvinceRuleOverride,
  SubjectRequirement,
  WorkspaceState,
} from '../shared/types';
import { runDeterministicBrochureAudit } from './brochureDueDiligence';

export function buildDefaultPolicySources(): PolicySourceConfig[] {
  return [
    {
      id: 'src-sn-sneea-policy',
      name: '陕西省教育考试院 · 普通高考招生政策公告',
      province: 'SN',
      kind: 'province_policy',
      url: 'https://www.sneea.cn/',
      expectedWindow: '2027 年 1–6 月（4月强基/6月新高考志愿实施细则）',
      checkFrequency: 'daily_peak',
      enabled: true,
      lastStatus: 'idle',
    },
    {
      id: 'src-sn-rank-band',
      name: '陕西招生考试信息网 · 2027 物理类一分一段与分数线',
      province: 'SN',
      kind: 'rank_band_notice',
      url: 'https://www.sneac.com/',
      expectedWindow: '2027 年 6 月 24 日中午发布',
      checkFrequency: 'daily_peak',
      enabled: true,
      lastStatus: 'idle',
    },
    {
      id: 'src-hn-hneao-main',
      name: '湖南省教育考试院官网 · 2027 普通高校招生通知',
      province: 'HN',
      kind: 'province_policy',
      url: 'https://www.hneao.edu.cn/',
      expectedWindow: '2027 年 1–6 月（4月综评/6月25日一分一段与实施办法）',
      checkFrequency: 'daily_peak',
      enabled: true,
      lastStatus: 'idle',
    },
    {
      id: 'src-hn-hneao-policy',
      name: '湖南省教育厅考试院专栏 · 政策解读与投档线',
      province: 'HN',
      kind: 'rank_band_notice',
      url: 'https://jyt.hunan.gov.cn/jyt/sjyt/hnsjyksy/',
      expectedWindow: '2027 年 1–6 月（6月25日一分一段与招生计划）',
      checkFrequency: 'daily_peak',
      enabled: true,
      lastStatus: 'idle',
    },
    {
      id: 'src-moe-gaokao-brochure',
      name: '教育部阳光高考 · 2027 全国高校本科招生章程公示',
      province: 'ALL',
      kind: 'brochure_2027',
      url: 'https://gaokao.chsi.com.cn/zsgs/zhangcheng/',
      expectedWindow: '2027 年 4 月下旬 – 5 月下旬集中核定公示',
      checkFrequency: 'weekly',
      enabled: true,
      lastStatus: 'idle',
    },
    {
      id: 'src-uni-xjtu',
      name: '西安交通大学本科招生网（2027 章程与分省计划）',
      province: 'SN',
      kind: 'brochure_2027',
      url: 'https://zs.xjtu.edu.cn/',
      expectedWindow: '2027 年 5 月章程 / 6 月中旬分省专业组计划',
      checkFrequency: 'weekly',
      enabled: true,
      lastStatus: 'idle',
      targetGroupId: 'SN-10698-101',
      targetUniversityName: '西安交通大学',
    },
    {
      id: 'src-uni-nwpu',
      name: '西北工业大学本科招生网（2027 强基/章程与分组）',
      province: 'SN',
      kind: 'brochure_2027',
      url: 'https://zsb.nwpu.edu.cn/',
      expectedWindow: '2027 年 4 月强基 / 5 月章程 / 6 月中旬分组计划',
      checkFrequency: 'weekly',
      enabled: true,
      lastStatus: 'idle',
      targetGroupId: 'SN-10699-102',
      targetUniversityName: '西北工业大学',
    },
    {
      id: 'src-uni-xidian',
      name: '西安电子科技大学本科招生网（2027 物理六组与中外合作）',
      province: 'SN',
      kind: 'admission_plan_2027',
      url: 'https://zsb.xidian.edu.cn/',
      expectedWindow: '2027 年 5 月章程 / 6 月中旬分省多专业组计划',
      checkFrequency: 'weekly',
      enabled: true,
      lastStatus: 'idle',
      targetGroupId: 'SN-10701-103',
      targetUniversityName: '西安电子科技大学',
    },
    {
      id: 'src-uni-nwu',
      name: '西北大学本科招生网（2027 分省计划与拆并动态）',
      province: 'SN',
      kind: 'admission_plan_2027',
      url: 'https://zsb.nwu.edu.cn/',
      expectedWindow: '2027 年 5 月章程 / 6 月中旬分省专业组计划',
      checkFrequency: 'weekly',
      enabled: true,
      lastStatus: 'idle',
      targetGroupId: 'SN-10697-105',
      targetUniversityName: '西北大学',
    },
    {
      id: 'src-uni-ncepu',
      name: '华北电力大学本科招生网（北京/保定 2027 计划与章程）',
      province: 'ALL',
      kind: 'admission_plan_2027',
      url: 'https://goto.ncepu.edu.cn/',
      expectedWindow: '2027 年 5 月章程 / 6 月中旬分省专业组计划',
      checkFrequency: 'weekly',
      enabled: true,
      lastStatus: 'idle',
      targetGroupId: 'SN-10054-102',
      targetUniversityName: '华北电力大学（北京）',
    },
    {
      id: 'src-uni-csu',
      name: '中南大学本科招生网（2027 湘雅与工科多组计划）',
      province: 'HN',
      kind: 'admission_plan_2027',
      url: 'https://zhaosheng.csu.edu.cn/',
      expectedWindow: '2027 年 4 月综评 / 5 月章程 / 6 月中旬专业组',
      checkFrequency: 'weekly',
      enabled: true,
      lastStatus: 'idle',
      targetGroupId: 'HN-10533-106',
      targetUniversityName: '中南大学',
    },
    {
      id: 'src-uni-hnu',
      name: '湖南大学本科招生网（2027 物理类分组与章程）',
      province: 'HN',
      kind: 'admission_plan_2027',
      url: 'https://admi.hnu.edu.cn/',
      expectedWindow: '2027 年 5 月章程 / 6 月中旬专业组计划',
      checkFrequency: 'weekly',
      enabled: true,
      lastStatus: 'idle',
      targetGroupId: 'HN-10532-106',
      targetUniversityName: '湖南大学',
    },
  ];
}

/**
 * 平滑补齐新增的官方默认信源（保留用户自定义信源与历史巡检状态）
 */
export function ensureDefaultPolicySources(existing: PolicySourceConfig[] | undefined): PolicySourceConfig[] {
  const defaults = buildDefaultPolicySources();
  if (!Array.isArray(existing) || existing.length === 0) return defaults;
  const map = new Map(existing.map((s) => [s.id, s]));
  const merged: PolicySourceConfig[] = [];
  for (const d of defaults) {
    merged.push(map.get(d.id) ?? d);
  }
  for (const s of existing) {
    if (!defaults.some((d) => d.id === s.id)) {
      merged.push(s);
    }
  }
  return merged;
}

/**
 * 浏览器/Node 同构确定性 64-bit 双段 FNV-1a 内容指纹（16位十六进制，零 Node 内置模块依赖）
 */
export function sha256Text(text: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= c ^ (i & 0xff);
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
}

export interface FetchProbeResponse {
  ok: boolean;
  status: number;
  contentType: string;
  bodyText: string;
}

export type PolicyFetcher = (url: string) => Promise<FetchProbeResponse>;

function decodeResponseBytes(bytes: Uint8Array, contentType: string): string {
  const headerCharsetMatch = contentType.match(/charset\s*=\s*["']?([a-zA-Z0-9_-]+)/i);
  const headerCharset = headerCharsetMatch?.[1]?.toLowerCase() ?? '';
  if (/gbk|gb2312|gb18030/i.test(headerCharset)) {
    try {
      return new TextDecoder('gb18030').decode(bytes);
    } catch {
      // fallback to utf-8
    }
  }
  const utf8Preview = new TextDecoder('utf-8', { fatal: false }).decode(bytes.subarray(0, 4096));
  const metaCharsetMatch = utf8Preview.match(/charset\s*=\s*["']?([a-zA-Z0-9_-]+)/i);
  const metaCharset = metaCharsetMatch?.[1]?.toLowerCase() ?? '';
  if (/gbk|gb2312|gb18030/i.test(metaCharset)) {
    try {
      return new TextDecoder('gb18030').decode(bytes);
    } catch {
      // fallback to utf-8
    }
  }
  return new TextDecoder('utf-8', { fatal: false }).decode(bytes);
}

export async function defaultHttpFetcher(url: string): Promise<FetchProbeResponse> {
  const res = await fetch(url, {
    method: 'GET',
    redirect: 'follow',
    headers: {
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
      Accept: 'text/html,application/xhtml+xml,text/plain;q=0.9,*/*;q=0.8',
      'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.5',
    },
    signal: AbortSignal.timeout(10000),
  });
  const contentType = res.headers.get('content-type') || 'text/html';
  if (!res.ok) {
    return { ok: false, status: res.status, contentType, bodyText: '' };
  }
  if (/application\/pdf|application\/octet-stream|image\//i.test(contentType)) {
    return { ok: true, status: res.status, contentType, bodyText: '' };
  }
  const buffer = await res.arrayBuffer();
  const bodyText = decodeResponseBytes(new Uint8Array(buffer), contentType);
  return { ok: true, status: res.status, contentType, bodyText };
}

/**
 * 巡检单个官方信源（只读探测 + GBK/UTF-8 解码 + 公告列表提取 + 指纹比对 + 去重入 Staging，绝不直接覆盖正式库）
 */
export async function probePolicySource(
  source: PolicySourceConfig,
  state: WorkspaceState,
  fetcher: PolicyFetcher = defaultHttpFetcher,
): Promise<{
  updatedSource: PolicySourceConfig;
  stagedUpdate?: PendingPolicyUpdate;
}> {
  const now = new Date().toISOString();
  try {
    const res = await fetcher(source.url);

    if (!res.ok) {
      const isAntiBot =
        res.status === 403 || res.status === 401 || res.status === 412 || res.status === 429;
      const manualHint = isAntiBot
        ? `官网返回 HTTP ${res.status}（存在访问频控或反爬保护），已自动降级为人工查核模式：请用浏览器打开该官方页后，将 2027 正文粘贴至右侧「智能粘贴/人工送审区」。`
        : `请求返回 HTTP ${res.status}，请稍后重试或手动打开官网查核。`;
      return {
        updatedSource: {
          ...source,
          lastCheckedAt: now,
          lastStatus: isAntiBot ? 'manual_required' : 'error',
          lastError: manualHint,
        },
      };
    }

    if (/application\/pdf|application\/octet-stream|image\//i.test(res.contentType)) {
      return {
        updatedSource: {
          ...source,
          lastCheckedAt: now,
          lastStatus: 'manual_required',
          lastError: `该官方信源返回二进制文件（${res.contentType}），为防止 OCR 错位污染数据，请下载后手工核对并粘贴正文至暂存区签核。`,
        },
      };
    }

    const signals = extractPolicySignalsFromHtmlOrText(res.bodyText, source.url);
    const nextHash = sha256Text(signals.cleanText.slice(0, 12000));
    const isFirstBaseline = !source.lastHash;
    const hasChanged = Boolean(source.lastHash && source.lastHash !== nextHash);

    const existingDedupeKeys = new Set(
      state.pendingUpdates.map((u) => u.dedupeKey).filter((k): k is string => Boolean(k)),
    );

    let stagedUpdate: PendingPolicyUpdate | undefined;

    // 发现页面变更，或者首次建立基线就探测到明确的 2027 省规则/新政信号 -> 写入 Staging 暂存区
    if (hasChanged || (isFirstBaseline && signals.detectedYear2027 && Object.keys(signals.detectedRuleHints).length > 0)) {
      const targetProv: ProvinceCode | null =
        source.province === 'SN' || source.province === 'HN' ? source.province : null;
      const rules = resolveProvinceRules(state.provinceRulesOverrides);

      if (targetProv && Object.keys(signals.detectedRuleHints).length > 0) {
        const candidatePatch: ProvinceRuleOverride = {
          ...signals.detectedRuleHints,
          effectiveYear: 2027,
          updatedAt: now,
          sourceNote: `自动监测自「${source.name}」：${signals.headline}`,
        };
        const diffs = computeProvinceRuleDiff(rules[targetProv], candidatePatch);
        const dedupeKey = `live-rule:${source.id}:${nextHash}`;
        if (diffs.length > 0 && !existingDedupeKeys.has(dedupeKey)) {
          stagedUpdate = {
            id: `upd-rule-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            sourceId: source.id,
            sourceName: source.name,
            province: targetProv,
            kind: 'province_rule',
            title: `【自动探测】${rules[targetProv].name} 2027 投档/志愿规则疑似变更`,
            detectedAt: now,
            sourceUrl: signals.recentNotices[0]?.url || source.url,
            summary: `检测到官网页面更新（${signals.headline}），提取出 ${diffs.length} 项规则差异，需人工核对原文后签核生效。`,
            diffFields: diffs,
            payload: {
              provinceRulePatch: { ...candidatePatch, province: targetProv },
            },
            status: 'pending',
            dedupeKey,
          };
        }
      }

      if (!stagedUpdate && hasChanged) {
        const dedupeKey = `live-notice:${source.id}:${nextHash}`;
        if (!existingDedupeKeys.has(dedupeKey)) {
          const topNotice = signals.recentNotices[0];
          stagedUpdate = {
            id: `upd-notice-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            sourceId: source.id,
            sourceName: source.name,
            province: source.province,
            kind: 'policy_notice',
            title: `【信源变更】${source.name}`,
            detectedAt: now,
            sourceUrl: topNotice?.url || source.url,
            summary: `页面指纹由 ${source.lastHash ?? '首次建档'} 变为 ${nextHash}，命中关键词：${
              signals.matchedKeywords.join(' / ') || '常规公告更新'
            }。最新动态：${signals.headline}`,
            diffFields: [
              {
                field: 'pageHash',
                label: '官网正文指纹 / 最新动态',
                before: source.lastHeadline || source.lastHash || '无历史基线',
                after: `${signals.headline}（指纹 ${nextHash}）`,
                riskLevel: signals.detectedYear2027 ? 'high' : 'low',
              },
            ],
            payload: {
              noticeText:
                signals.recentNotices.length > 0
                  ? signals.recentNotices.map((n) => `${n.publishedDate || ''} ${n.title} (${n.url})`).join('\n')
                  : signals.cleanText.slice(0, 1000),
            },
            status: 'pending',
            dedupeKey,
          };
        }
      }
    }

    return {
      updatedSource: {
        ...source,
        lastCheckedAt: now,
        lastStatus: stagedUpdate ? 'changed' : 'unchanged',
        lastHash: nextHash,
        lastHeadline: signals.headline,
        recentNotices: signals.recentNotices.length > 0 ? signals.recentNotices : source.recentNotices,
        lastError: undefined,
      },
      stagedUpdate,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return {
      updatedSource: {
        ...source,
        lastCheckedAt: now,
        lastStatus: 'manual_required',
        lastError: `本机联网巡检未能直连该官网（${msg}），可点击「同步云端每日巡检快照」或点击官网链接人工查核。`,
      },
    };
  }
}

/**
 * 受控并发巡检多个信源（默认并发 4，大幅缩短多官网巡检等待时间）
 */
export async function probePolicySourcesBatch(
  targets: PolicySourceConfig[],
  state: WorkspaceState,
  fetcher: PolicyFetcher = defaultHttpFetcher,
  concurrency = 4,
): Promise<Array<{ updatedSource: PolicySourceConfig; stagedUpdate?: PendingPolicyUpdate }>> {
  const results: Array<{ updatedSource: PolicySourceConfig; stagedUpdate?: PendingPolicyUpdate }> = new Array(
    targets.length,
  );
  let cursor = 0;

  async function worker() {
    while (cursor < targets.length) {
      const idx = cursor++;
      results[idx] = await probePolicySource(targets[idx], state, fetcher);
    }
  }

  const workers = Array.from({ length: Math.min(concurrency, targets.length) }, () => worker());
  await Promise.all(workers);
  return results;
}

/**
 * 智能粘贴 2027 政策公告文本一键解析并送入 Staging 暂存区
 */
export function stageSmartAnnouncement(
  state: WorkspaceState,
  input: {
    rawText: string;
    defaultProvince: ProvinceCode;
    sourceUrl?: string;
    sourceNote?: string;
  },
): { ok: true; update: PendingPolicyUpdate } | { ok: false; error: string } {
  const raw = (input.rawText || '').trim();
  if (raw.length < 12) {
    return { ok: false, error: '请粘贴至少 12 个字符的官方政策公告或高校通知正文。' };
  }
  const parsed = parseSmartPolicyAnnouncement(raw, input.defaultProvince);
  const now = new Date().toISOString();

  if (parsed.detectedKind === 'province_rule' && (parsed.detectedProvince === 'SN' || parsed.detectedProvince === 'HN')) {
    const prov: ProvinceCode = parsed.detectedProvince;
    const currentRule = resolveProvinceRules(state.provinceRulesOverrides)[prov];
    const patch: ProvinceRuleOverride = {
      ...parsed.detectedRuleHints,
      effectiveYear: 2027,
      updatedAt: now,
      sourceNote: input.sourceNote?.trim() || `智能解析公告：${parsed.headline}`,
    };
    const diffs = computeProvinceRuleDiff(currentRule, patch);
    if (diffs.length > 0) {
      return {
        ok: true,
        update: {
          id: `upd-smart-rule-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          sourceId: 'smart-paste',
          sourceName: `智能解析 · ${currentRule.name} 2027 公告`,
          province: prov,
          kind: 'province_rule',
          title: `【智能解析】${currentRule.name} 2027 规则变动（检出 ${diffs.length} 项）`,
          detectedAt: now,
          sourceUrl: input.sourceUrl?.trim() || '',
          summary: `${patch.sourceNote}。命中关键词：${parsed.matchedKeywords.join(' / ') || '政策变动'}。`,
          diffFields: diffs,
          payload: {
            provinceRulePatch: { ...patch, province: prov },
          },
          status: 'pending',
        },
      };
    }
  }

  const diffFields: PendingPolicyUpdate['diffFields'] = [
    {
      field: 'smartAnnouncement',
      label: '公告主旨与关键信号',
      before: '库内尚无该条 2027 公告记录',
      after: `${parsed.headline}${parsed.detectedYear2027 ? '（含 2027 明确口径）' : ''}`,
      riskLevel: parsed.detectedYear2027 ? 'high' : 'medium',
    },
  ];

  if (parsed.highRiskBrochureSnippets.length > 0) {
    diffFields.push({
      field: 'riskTerms',
      label: '检出章程高危/限制条款',
      before: '待比对具体院校专业组',
      after: parsed.highRiskBrochureSnippets.join('；'),
      riskLevel: 'high',
    });
  }

  return {
    ok: true,
    update: {
      id: `upd-smart-notice-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      sourceId: 'smart-paste',
      sourceName: input.sourceNote?.trim() || '智能粘贴 2027 官方公告',
      province: parsed.detectedProvince,
      kind: 'policy_notice',
      title: `【智能解析】${parsed.headline}`,
      detectedAt: now,
      sourceUrl: input.sourceUrl?.trim() || '',
      summary: `自动识别归属：${parsed.detectedProvince === 'SN' ? '陕西' : parsed.detectedProvince === 'HN' ? '湖南' : '全国通用'}；命中关键词：${parsed.matchedKeywords.join(' / ') || '常规公告'}。未发现省规则数值变动（若需改动某所高校章程/专业组计划，可切至对应标签送审）。`,
      diffFields,
      payload: {
        noticeText: raw.slice(0, 1500),
      },
      status: 'pending',
    },
  };
}

/**
 * 人工或解析器提交：将 2027 省规则变更送入 Staging 暂存区
 */
export function stageProvinceRuleUpdate(
  state: WorkspaceState,
  input: {
    province: ProvinceCode;
    maxParallelGroups?: number;
    maxMajorsPerGroup?: number;
    filingRatioPct?: number;
    specialNotes?: string[];
    sourceNote: string;
    sourceUrl?: string;
  },
): { ok: true; update: PendingPolicyUpdate } | { ok: false; error: string } {
  const check = validateProvinceRuleOverride(input);
  if (!check.valid) {
    return { ok: false, error: check.errors.join('；') };
  }
  const now = new Date().toISOString();
  const currentRule = resolveProvinceRules(state.provinceRulesOverrides)[input.province];
  const patch: ProvinceRuleOverride = {
    maxParallelGroups: input.maxParallelGroups,
    maxMajorsPerGroup: input.maxMajorsPerGroup,
    filingRatioPct: input.filingRatioPct,
    specialNotes: input.specialNotes,
    effectiveYear: 2027,
    updatedAt: now,
    sourceNote: input.sourceNote.trim() || '2027 官方政策人工录入送审',
  };
  const diffs = computeProvinceRuleDiff(currentRule, patch);
  if (diffs.length === 0) {
    return { ok: false, error: '提议的 2027 省规则与当前生效规则完全一致，无需重复变更。' };
  }

  const update: PendingPolicyUpdate = {
    id: `upd-rule-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    sourceId: 'manual-stage',
    sourceName: `${currentRule.name} 2027 省规则变更提议`,
    province: input.province,
    kind: 'province_rule',
    title: `${currentRule.name} 2027 投档/志愿规则变更（${diffs.length} 项差异）`,
    detectedAt: now,
    sourceUrl: input.sourceUrl?.trim() || '',
    summary: patch.sourceNote,
    diffFields: diffs,
    payload: {
      provinceRulePatch: { ...patch, province: input.province },
    },
    status: 'pending',
  };
  return { ok: true, update };
}

/**
 * 将 2027 高校新招生章程送入 Staging 暂存区，自动比对旧章程体检/单科/学费/转专业条款差异
 */
export function stageBrochureUpdate(
  state: WorkspaceState,
  input: {
    groupId: string;
    newBrochureText: string;
    sourceUrl?: string;
    sourceNote?: string;
  },
): { ok: true; update: PendingPolicyUpdate } | { ok: false; error: string } {
  const group = state.majorGroups.find((g) => g.id === input.groupId);
  if (!group) {
    return { ok: false, error: `未找到专业组 ${input.groupId}` };
  }
  const cleanText = (input.newBrochureText || '').trim();
  if (cleanText.length < 15) {
    return { ok: false, error: '2027 招生章程正文过短（至少 15 个字符）' };
  }

  const diffs = computeBrochureDiff(group.brochureText, cleanText);
  if (diffs.length === 0) {
    return { ok: false, error: '新粘贴的章程正文与库内现存文本完全一致，无差异可提交。' };
  }

  const now = new Date().toISOString();
  const update: PendingPolicyUpdate = {
    id: `upd-brochure-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    sourceId: 'manual-stage',
    sourceName: `${group.universityName} ${group.groupCode} 2027 章程`,
    province: group.province,
    kind: 'brochure_text',
    title: `${group.universityName}（${group.groupCode}）2027 招生章程更新`,
    detectedAt: now,
    sourceUrl: input.sourceUrl?.trim() || '',
    summary:
      input.sourceNote?.trim() ||
      `检测到 ${diffs.length} 项关键条款差异，签核通过后将自动触发确定性原文溯源排雷并联动 Linter。`,
    diffFields: diffs,
    payload: {
      brochurePatch: {
        groupId: group.id,
        universityName: group.universityName,
        newBrochureText: cleanText,
      },
    },
    status: 'pending',
  };
  return { ok: true, update };
}

/**
 * 将 2027 专业组拆并/扩缩招/选科变动送入 Staging 暂存区
 */
export function stageMajorGroupPatch(
  state: WorkspaceState,
  input: {
    groupId: string;
    currentPlanCount?: number;
    subjectReq?: SubjectRequirement;
    groupName?: string;
    addedMajors?: string[];
    removedMajors?: string[];
    sourceUrl?: string;
    sourceNote?: string;
  },
): { ok: true; update: PendingPolicyUpdate } | { ok: false; error: string } {
  const group = state.majorGroups.find((g) => g.id === input.groupId);
  if (!group) {
    return { ok: false, error: `未找到专业组 ${input.groupId}` };
  }
  if (
    input.currentPlanCount !== undefined &&
    (!Number.isInteger(input.currentPlanCount) || input.currentPlanCount <= 0)
  ) {
    return { ok: false, error: '2027 计划人数必须为正整数' };
  }
  const diffs = computeMajorGroupPatchDiff(group, input);
  if (diffs.length === 0) {
    return { ok: false, error: '该专业组未检测到任何字段变动。' };
  }

  const now = new Date().toISOString();
  const update: PendingPolicyUpdate = {
    id: `upd-group-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    sourceId: 'manual-stage',
    sourceName: `${group.universityName} ${group.groupCode} 2027 计划变更`,
    province: group.province,
    kind: 'major_group_patch',
    title: `${group.universityName}（${group.groupCode}）2027 专业组结构/计划更新`,
    detectedAt: now,
    sourceUrl: input.sourceUrl?.trim() || '',
    summary:
      input.sourceNote?.trim() ||
      `涉及 ${diffs.length} 项变动（含计划/选科/专业拆并），签核后自动重新校准计划总和与专业组 Diff 置信度。`,
    diffFields: diffs,
    payload: {
      majorGroupPatch: {
        groupId: group.id,
        currentPlanCount: input.currentPlanCount,
        subjectReq: input.subjectReq,
        groupName: input.groupName,
        addedMajors: input.addedMajors,
        removedMajors: input.removedMajors,
      },
    },
    status: 'pending',
  };
  return { ok: true, update };
}

/**
 * 人工签核通过：保存审批前快照 -> 原子写入正式库 -> 联动更新章程排雷报告
 */
export function approvePendingUpdate(
  state: WorkspaceState,
  updateId: string,
  reviewNote?: string,
): { ok: true; update: PendingPolicyUpdate } | { ok: false; error: string } {
  const idx = state.pendingUpdates.findIndex((u) => u.id === updateId);
  if (idx === -1) return { ok: false, error: '未找到待审批条目' };
  const target = state.pendingUpdates[idx];
  if (target.status !== 'pending') {
    return { ok: false, error: `当前条目状态为 ${target.status}，无法重复签核` };
  }

  const now = new Date().toISOString();

  if (target.kind === 'province_rule' && target.payload.provinceRulePatch) {
    const { province, ...override } = target.payload.provinceRulePatch;
    const prevOverride = state.provinceRulesOverrides[province] ?? null;
    target.snapshotBefore = {
      provinceRuleOverride: prevOverride ? structuredClone(prevOverride) : null,
    };
    state.provinceRulesOverrides[province] = override;
  } else if (target.kind === 'brochure_text' && target.payload.brochurePatch) {
    const { groupId, newBrochureText } = target.payload.brochurePatch;
    const group = state.majorGroups.find((g) => g.id === groupId);
    if (!group) return { ok: false, error: `目标专业组 ${groupId} 不存在` };
    target.snapshotBefore = { brochureText: group.brochureText ?? null };
    group.brochureText = newBrochureText;
    // 同步跑确定性原文溯源排雷，自动刷新 Linter 闭环
    state.brochureReports[group.id] = runDeterministicBrochureAudit(
      group.universityName,
      newBrochureText,
      group.id,
    );
  } else if (target.kind === 'major_group_patch' && target.payload.majorGroupPatch) {
    const patch = target.payload.majorGroupPatch;
    const groupIdx = state.majorGroups.findIndex((g) => g.id === patch.groupId);
    if (groupIdx === -1) return { ok: false, error: `目标专业组 ${patch.groupId} 不存在` };
    const existing = state.majorGroups[groupIdx];
    target.snapshotBefore = { majorGroup: structuredClone(existing) };

    const nextGroup: MajorGroup = structuredClone(existing);
    if (patch.subjectReq) nextGroup.subjectReq = patch.subjectReq;
    if (patch.groupName) nextGroup.groupName = patch.groupName;

    if (patch.removedMajors && patch.removedMajors.length > 0) {
      const remSet = new Set(patch.removedMajors);
      const kept = nextGroup.majors.filter((m) => !remSet.has(m.name));
      if (kept.length > 0) {
        nextGroup.majors = kept;
      }
    }
    if (patch.addedMajors && patch.addedMajors.length > 0) {
      const existingNames = new Set(nextGroup.majors.map((m) => m.name));
      patch.addedMajors.forEach((name, i) => {
        if (!existingNames.has(name)) {
          nextGroup.majors.push({
            majorCode: `27ADD-${i + 1}-${Date.now().toString().slice(-3)}`,
            name,
            category: '2027新增专业',
            planCount: 10,
            tuition: nextGroup.majors[0]?.tuition ?? 5500,
            studyYears: /临床|口腔|建筑|动物医学/.test(name) ? 5 : 4,
            employmentScore: 86,
            postgradFriendly: 85,
            tags: ['2027新增'],
          });
        }
      });
    }

    // 严格维持 currentPlanCount === sum(majors.planCount) 数学恒等式
    const desiredTotal =
      patch.currentPlanCount ?? nextGroup.majors.reduce((s, m) => s + m.planCount, 0);
    const safeTotal = Math.max(nextGroup.majors.length, desiredTotal);
    const oldSum = nextGroup.majors.reduce((s, m) => s + m.planCount, 0) || nextGroup.majors.length;
    let allocated = 0;
    nextGroup.majors.forEach((m, i) => {
      if (i === nextGroup.majors.length - 1) {
        m.planCount = Math.max(1, safeTotal - allocated);
      } else {
        const scaled = Math.max(1, Math.round((m.planCount / oldSum) * safeTotal));
        const maxAllowed = safeTotal - allocated - (nextGroup.majors.length - 1 - i);
        m.planCount = Math.min(scaled, Math.max(1, maxAllowed));
        allocated += m.planCount;
      }
    });
    nextGroup.currentPlanCount = nextGroup.majors.reduce((s, m) => s + m.planCount, 0);
    nextGroup.isDemoData = false;
    state.majorGroups[groupIdx] = nextGroup;
  }

  target.status = 'approved';
  target.reviewedAt = now;
  target.reviewNote = reviewNote?.trim() || '人工核验通过并合入正式库';
  return { ok: true, update: target };
}

export function rejectPendingUpdate(
  state: WorkspaceState,
  updateId: string,
  reviewNote?: string,
): { ok: true; update: PendingPolicyUpdate } | { ok: false; error: string } {
  const target = state.pendingUpdates.find((u) => u.id === updateId);
  if (!target) return { ok: false, error: '未找到待审批条目' };
  if (target.status !== 'pending') {
    return { ok: false, error: `当前条目状态为 ${target.status}，无法驳回` };
  }
  target.status = 'rejected';
  target.reviewedAt = new Date().toISOString();
  target.reviewNote = reviewNote?.trim() || '人工驳回（保留原库数据不变）';
  return { ok: true, update: target };
}

/**
 * 一键回滚：基于 snapshotBefore 精确恢复正式库，零残留副作用
 */
export function rollbackPendingUpdate(
  state: WorkspaceState,
  updateId: string,
): { ok: true; update: PendingPolicyUpdate } | { ok: false; error: string } {
  const target = state.pendingUpdates.find((u) => u.id === updateId);
  if (!target) return { ok: false, error: '未找到目标审批记录' };
  if (target.status !== 'approved') {
    return { ok: false, error: '仅支持对已签核生效（approved）的记录执行回滚' };
  }

  if (target.kind === 'province_rule' && target.payload.provinceRulePatch) {
    const prov = target.payload.provinceRulePatch.province;
    const prev = target.snapshotBefore?.provinceRuleOverride ?? null;
    if (prev) {
      state.provinceRulesOverrides[prov] = structuredClone(prev);
    } else {
      delete state.provinceRulesOverrides[prov];
    }
  } else if (target.kind === 'brochure_text' && target.payload.brochurePatch) {
    const { groupId } = target.payload.brochurePatch;
    const group = state.majorGroups.find((g) => g.id === groupId);
    if (group) {
      const prevText = target.snapshotBefore?.brochureText ?? null;
      if (prevText !== null) {
        group.brochureText = prevText;
        state.brochureReports[group.id] = runDeterministicBrochureAudit(
          group.universityName,
          prevText,
          group.id,
        );
      } else {
        delete group.brochureText;
        delete state.brochureReports[group.id];
      }
    }
  } else if (target.kind === 'major_group_patch' && target.snapshotBefore?.majorGroup) {
    const prevGroup = target.snapshotBefore.majorGroup;
    const idx = state.majorGroups.findIndex((g) => g.id === prevGroup.id);
    if (idx !== -1) {
      state.majorGroups[idx] = structuredClone(prevGroup);
    }
  }

  target.status = 'rolled_back';
  target.reviewedAt = new Date().toISOString();
  target.reviewNote = '已执行一键回滚，恢复至签核前快照';
  return { ok: true, update: target };
}
