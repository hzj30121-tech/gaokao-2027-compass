import type { ProvinceRuleConfig } from './provinceRules';
import type {
  MajorGroup,
  PolicyDiffField,
  PolicyNoticeItem,
  ProvinceCode,
  ProvinceRuleOverride,
  SubjectRequirement,
} from './types';

/**
 * 方案 B 核心确定性 Diff 引擎：
 * 把外部抓取或人工粘贴的 2027 政策/章程/计划变更，在写入正式库前生成逐字段可审计 Diff。
 */

export function computeProvinceRuleDiff(
  base: ProvinceRuleConfig,
  patch: ProvinceRuleOverride,
): PolicyDiffField[] {
  const diffs: PolicyDiffField[] = [];

  if (
    patch.maxParallelGroups !== undefined &&
    patch.maxParallelGroups !== base.maxParallelGroups
  ) {
    diffs.push({
      field: 'maxParallelGroups',
      label: '本科普通批平行志愿专业组上限',
      before: `${base.maxParallelGroups} 个专业组`,
      after: `${patch.maxParallelGroups} 个专业组`,
      riskLevel: 'high',
    });
  }

  if (
    patch.maxMajorsPerGroup !== undefined &&
    patch.maxMajorsPerGroup !== base.maxMajorsPerGroup
  ) {
    diffs.push({
      field: 'maxMajorsPerGroup',
      label: '单专业组内可填报专业数上限',
      before: `${base.maxMajorsPerGroup} 个专业`,
      after: `${patch.maxMajorsPerGroup} 个专业`,
      riskLevel: 'medium',
    });
  }

  if (
    patch.filingRatioPct !== undefined &&
    patch.filingRatioPct !== base.filingRatioPct
  ) {
    diffs.push({
      field: 'filingRatioPct',
      label: '平行志愿投档比例上限',
      before: `${base.filingRatioPct}%`,
      after: `${patch.filingRatioPct}%`,
      riskLevel: 'high',
    });
  }

  if (patch.specialNotes && patch.specialNotes.length > 0) {
    const beforeStr = base.specialNotes.join('；');
    const afterStr = patch.specialNotes.join('；');
    if (beforeStr !== afterStr) {
      diffs.push({
        field: 'specialNotes',
        label: '省级特殊规则与政策说明',
        before: `${base.specialNotes.length} 条（旧口径）`,
        after: `${patch.specialNotes.length} 条（含 ${patch.effectiveYear} 新政）`,
        riskLevel: 'medium',
      });
    }
  }

  return diffs;
}

const BROCHURE_SIGNAL_CHECKS: Array<{
  key: string;
  label: string;
  pattern: RegExp;
  riskLevel: 'high' | 'medium' | 'low';
}> = [
  {
    key: 'medical',
    label: '体检/色觉限报条款',
    pattern: /(?:色盲|色弱|单色识别不全|矫正视力|800度|肝功能)[^。；\n]{0,45}/g,
    riskLevel: 'high',
  },
  {
    key: 'singleSubject',
    label: '单科成绩门槛',
    pattern: /(?:英语|外语|数学|语文|物理)[^。；\n]{0,20}(?:不低于|达到|以上)[^。；\n]{0,20}/g,
    riskLevel: 'high',
  },
  {
    key: 'tuition',
    label: '高学费/中外合作条款',
    pattern: /(?:中外合作|每年学费|学费[为约]?)\s*[\d,]{4,6}\s*元[^。；\n]{0,30}/g,
    riskLevel: 'high',
  },
  {
    key: 'transfer',
    label: '转专业与大类分流政策',
    pattern: /(?:转专业|大类分流|不得转入)[^。；\n]{0,45}/g,
    riskLevel: 'medium',
  },
];

export function computeBrochureDiff(
  oldText: string | undefined,
  newText: string,
): PolicyDiffField[] {
  const prev = (oldText || '').trim();
  const next = newText.trim();
  const diffs: PolicyDiffField[] = [];

  for (const rule of BROCHURE_SIGNAL_CHECKS) {
    const oldMatches = Array.from(new Set(prev.match(rule.pattern) ?? [])).join(' | ');
    const newMatches = Array.from(new Set(next.match(rule.pattern) ?? [])).join(' | ');
    if (oldMatches !== newMatches) {
      diffs.push({
        field: `brochure.${rule.key}`,
        label: rule.label,
        before: oldMatches || '（旧章程未提及）',
        after: newMatches || '（新章程未提及）',
        riskLevel: rule.riskLevel,
      });
    }
  }

  if (diffs.length === 0 && prev !== next) {
    diffs.push({
      field: 'brochure.text',
      label: '章程正文更新',
      before: `${prev.length} 字`,
      after: `${next.length} 字`,
      riskLevel: 'low',
    });
  }

  return diffs;
}

export function computeMajorGroupPatchDiff(
  existing: MajorGroup,
  patch: {
    currentPlanCount?: number;
    subjectReq?: SubjectRequirement;
    groupName?: string;
    addedMajors?: string[];
    removedMajors?: string[];
  },
): PolicyDiffField[] {
  const diffs: PolicyDiffField[] = [];

  if (
    patch.subjectReq !== undefined &&
    patch.subjectReq !== existing.subjectReq
  ) {
    diffs.push({
      field: 'subjectReq',
      label: '选科要求变动',
      before: existing.subjectReq,
      after: patch.subjectReq,
      riskLevel: 'high',
    });
  }

  if (
    patch.currentPlanCount !== undefined &&
    patch.currentPlanCount !== existing.currentPlanCount
  ) {
    const delta = patch.currentPlanCount - existing.currentPlanCount;
    const pct = existing.currentPlanCount
      ? Math.round((Math.abs(delta) / existing.currentPlanCount) * 100)
      : 100;
    diffs.push({
      field: 'currentPlanCount',
      label: '2027 计划招生人数',
      before: `${existing.currentPlanCount} 人`,
      after: `${patch.currentPlanCount} 人（${delta >= 0 ? '+' : ''}${delta} 人 / ${pct}%）`,
      riskLevel: pct >= 20 ? 'high' : 'medium',
    });
  }

  if (patch.addedMajors && patch.addedMajors.length > 0) {
    diffs.push({
      field: 'addedMajors',
      label: '2027 新增并入专业',
      before: `${existing.majors.length} 个专业`,
      after: `新增：${patch.addedMajors.join('、')}`,
      riskLevel: 'high',
    });
  }

  if (patch.removedMajors && patch.removedMajors.length > 0) {
    diffs.push({
      field: 'removedMajors',
      label: '2027 移出/拆出专业',
      before: `${existing.majors.length} 个专业`,
      after: `移出：${patch.removedMajors.join('、')}`,
      riskLevel: 'high',
    });
  }

  if (patch.groupName && patch.groupName !== existing.groupName) {
    diffs.push({
      field: 'groupName',
      label: '专业组名称更新',
      before: existing.groupName,
      after: patch.groupName,
      riskLevel: 'low',
    });
  }

  return diffs;
}

function decodeBasicHtmlEntities(input: string): string {
  return input
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&ldquo;|&rdquo;/gi, '"');
}

function resolveAbsoluteUrl(href: string, baseUrl?: string): string {
  const clean = href.trim();
  if (!clean || /^javascript:|^mailto:|^#|^tel:/i.test(clean)) return '';
  try {
    if (baseUrl) return new URL(clean, baseUrl).toString();
    return /^https?:\/\//i.test(clean) ? clean : '';
  } catch {
    return '';
  }
}

const NOTICE_RELEVANCE_RE =
  /2027|2026|高考|招生|章程|志愿|投档|一分一段|分数线|专业组|强基|综合评价|专项|选科|体检|录取|计划|公告|通知/;

/**
 * 从官网 HTML 中提取最新与高考招生政策相关的公告条目（含绝对链接、日期与 2027 标识）
 */
export function extractNoticesFromHtml(rawHtml: string, baseUrl?: string, limit = 6): PolicyNoticeItem[] {
  const notices: PolicyNoticeItem[] = [];
  const seenTitles = new Set<string>();

  const anchorRegex = /<a\b[^>]*href\s*=\s*["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let match: RegExpExecArray | null;

  while ((match = anchorRegex.exec(rawHtml)) !== null) {
    const rawHref = match[1] || '';
    const innerHtml = match[2] || '';
    const titleAttrMatch = match[0].match(/\btitle\s*=\s*["']([^"']+)["']/i);

    const innerText = decodeBasicHtmlEntities(innerHtml.replace(/<[^>]+>/g, ' '))
      .replace(/\s+/g, ' ')
      .trim();
    const attrTitle = titleAttrMatch ? decodeBasicHtmlEntities(titleAttrMatch[1]).replace(/\s+/g, ' ').trim() : '';

    // 优先取更完整且无省略号的标题
    const candidateTitle =
      attrTitle.length > innerText.length && attrTitle.length <= 100 ? attrTitle : innerText;

    if (candidateTitle.length < 7 || candidateTitle.length > 96) continue;
    if (!NOTICE_RELEVANCE_RE.test(candidateTitle)) continue;

    // 过滤明显导航词
    if (/^(首页|关于我们|联系我们|更多|查看更多|返回顶部|网站地图|登录|注册)$/.test(candidateTitle)) {
      continue;
    }

    const absUrl = resolveAbsoluteUrl(rawHref, baseUrl);
    if (!absUrl) continue;

    // 从链接前后 120 字符邻域内探测发布日期
    const sliceStart = Math.max(0, match.index - 80);
    const sliceEnd = Math.min(rawHtml.length, match.index + match[0].length + 120);
    const around = rawHtml.slice(sliceStart, sliceEnd);
    const dateMatch = around.match(/(202[5-7])[-/.年](0?[1-9]|1[0-2])[-/.月](0?[1-9]|[12]\d|3[01])/);
    const publishedDate = dateMatch
      ? `${dateMatch[1]}-${dateMatch[2].padStart(2, '0')}-${dateMatch[3].padStart(2, '0')}`
      : undefined;

    const cleanTitle = candidateTitle
      .replace(/^(?:TOP\s+|置顶\s+|招生政策\s+\d+\s+|招生快讯\s+\d+\s+|阳光公告\s+\d+\s+)/i, '')
      .replace(/^\d{1,2}\s*(?:\/\s*)?202[5-7]-\d{1,2}\s+/, '')
      .replace(/^\d{1,2}-\d{1,2}\s+/, '')
      .replace(/(202[5-7])[-/.年](0?[1-9]|1[0-2])[-/.月](0?[1-9]|[12]\d|3[01])日?/g, '')
      .replace(/\s+\d{1,2}$/, '')
      .replace(/\s+/g, ' ')
      .trim();

    if (cleanTitle.length < 6 || seenTitles.has(cleanTitle)) continue;
    if (/舞剧|研讨会|寒假母校回访|志愿者/.test(cleanTitle)) continue;
    seenTitles.add(cleanTitle);

    notices.push({
      title: cleanTitle,
      url: absUrl,
      publishedDate,
      has2027: /2027/.test(cleanTitle) || Boolean(publishedDate?.startsWith('2027')),
    });
  }

  // 优先排序：含 2027 > 有新日期 > 命中核心关键词
  notices.sort((a, b) => {
    const score = (n: PolicyNoticeItem) =>
      (n.has2027 ? 100 : 0) +
      (n.publishedDate ? Number(n.publishedDate.replace(/-/g, '')) / 1e6 : 0) +
      (/章程|平行志愿|专业组|一分一段|投档|强基|选科/.test(n.title) ? 15 : 0);
    return score(b) - score(a);
  });

  return notices.slice(0, limit);
}

/**
 * 从 HTML 页面或纯文本公告中提取清洗正文、最新公告列表与 2027 政策变更信号（纯提议，不自动改库）
 */
export function extractPolicySignalsFromHtmlOrText(
  raw: string,
  baseUrl?: string,
): {
  cleanText: string;
  headline: string;
  detectedYear2027: boolean;
  matchedKeywords: string[];
  detectedRuleHints: Partial<ProvinceRuleOverride>;
  recentNotices: PolicyNoticeItem[];
} {
  const titleMatch = raw.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const h1Match = raw.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
  const recentNotices = extractNoticesFromHtml(raw, baseUrl, 6);

  const stripped = decodeBasicHtmlEntities(
    raw
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' '),
  )
    .replace(/\s+/g, ' ')
    .trim();

  const pageTitle = decodeBasicHtmlEntities((h1Match?.[1] || titleMatch?.[1] || '').replace(/<[^>]+>/g, ''))
    .replace(/\s+/g, ' ')
    .trim();

  const headline = (
    recentNotices[0]?.title ||
    pageTitle ||
    stripped.slice(0, 60) ||
    '未命名政策公告'
  ).slice(0, 90);

  const keywordList = [
    '2027',
    '招生章程',
    '一分一段',
    '平行志愿',
    '专业组',
    '投档比例',
    '强基计划',
    '提前批',
    '选科要求',
    '招生计划',
    '国家专项',
    '综合评价',
  ];
  const matchedKeywords = keywordList.filter((kw) => stripped.includes(kw));
  const detectedYear2027 = /2027年?/.test(stripped) || recentNotices.some((n) => n.has2027);

  const detectedRuleHints: Partial<ProvinceRuleOverride> = {};
  const parallelMatch = stripped.match(/(?:设[置有]?|最多可填报|平行志愿(?:设|为)?)\s*(\d{2})\s*个(?:院校)?专业组/);
  if (parallelMatch) {
    const val = Number(parallelMatch[1]);
    if (val >= 5 && val <= 120) detectedRuleHints.maxParallelGroups = val;
  }
  const majorLimitMatch = stripped.match(/每[个组]?(?:院校专业组)?(?:可填报|最多可填报|设)\s*(\d{1,2})\s*个专业志愿/);
  if (majorLimitMatch) {
    const val = Number(majorLimitMatch[1]);
    if (val >= 1 && val <= 12) detectedRuleHints.maxMajorsPerGroup = val;
  }
  const ratioMatch = stripped.match(/(?:投档|调档)比例[^\d]{0,16}(10[0-9]|11[0-9]|120)%/);
  if (ratioMatch) {
    detectedRuleHints.filingRatioPct = Number(ratioMatch[1]);
  }

  return {
    cleanText: stripped,
    headline,
    detectedYear2027,
    matchedKeywords,
    detectedRuleHints,
    recentNotices,
  };
}

/**
 * 智能粘贴 2027 政策公告解析器：自动识别省份、规则参数变动、章程高危条款与摘要
 */
export function parseSmartPolicyAnnouncement(
  rawText: string,
  defaultProvince: ProvinceCode,
): {
  detectedProvince: ProvinceCode | 'ALL';
  detectedKind: 'province_rule' | 'policy_notice';
  headline: string;
  detectedYear2027: boolean;
  matchedKeywords: string[];
  detectedRuleHints: Partial<ProvinceRuleOverride>;
  highRiskBrochureSnippets: string[];
  cleanSummary: string;
} {
  const signals = extractPolicySignalsFromHtmlOrText(rawText);
  const text = signals.cleanText;

  const hasSN = /陕西|陕招办|sneea|sneac/.test(text);
  const hasHN = /湖南|湘教|hneao/.test(text);
  const detectedProvince: ProvinceCode | 'ALL' =
    hasSN && !hasHN ? 'SN' : hasHN && !hasSN ? 'HN' : hasSN && hasHN ? 'ALL' : defaultProvince;

  const highRiskBrochureSnippets: string[] = [];
  for (const check of BROCHURE_SIGNAL_CHECKS) {
    const found = Array.from(new Set(text.match(check.pattern) ?? []));
    for (const s of found.slice(0, 2)) {
      highRiskBrochureSnippets.push(`${check.label}：${s}`);
    }
  }

  const hasRuleChange =
    detectedProvince !== 'ALL' && Object.keys(signals.detectedRuleHints).length > 0;

  return {
    detectedProvince,
    detectedKind: hasRuleChange ? 'province_rule' : 'policy_notice',
    headline: signals.headline,
    detectedYear2027: signals.detectedYear2027,
    matchedKeywords: signals.matchedKeywords,
    detectedRuleHints: signals.detectedRuleHints,
    highRiskBrochureSnippets,
    cleanSummary: text.slice(0, 220),
  };
}
