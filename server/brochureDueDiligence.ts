import type {
  BrochureAuditReport,
  BrochureCategory,
  BrochureFinding,
  LlmSettings,
} from '../shared/types';

interface ClauseRule {
  category: BrochureCategory;
  severity: 'high' | 'medium' | 'low';
  pattern: RegExp;
  summarize: (sentence: string) => string;
  advice: string;
}

const CLAUSE_RULES: ClauseRule[] = [
  {
    category: '单科成绩限制',
    severity: 'high',
    pattern:
      /(外语|英语|数学|语文|物理|化学).{0,16}(不低于|达到|须达|及以上|以上|≥|>=|满分\d+%|及格).{0,14}/,
    summarize: (s) => `检测到单科成绩硬门槛：${s.slice(0, 46)}${s.length > 46 ? '…' : ''}`,
    advice: '请立即与考生高考/模考单科成绩逐一核对，未达标切勿填报对应专业或专业组，防止进档后退档。',
  },
  {
    category: '体检与身体条件',
    severity: 'high',
    pattern:
      /(色盲|色弱|单色识别|轻度色觉异常|视力|屈光|身高|嗅觉|听力|体检|受限|不予录取|不宜就读)/,
    summarize: (s) => `检测到体检/身体条件限制：${s.slice(0, 46)}${s.length > 46 ? '…' : ''}`,
    advice: '请对照高三体检表结论，若考生存在色弱/色盲/视力受限，务必避开含受限专业的整个专业组（防被调剂后退档）。',
  },
  {
    category: '学费与合作办学',
    severity: 'high',
    pattern:
      /(中外合作|联合培养|国际学院|学费.{0,12}([2-9]\d{4}|[1-9]\d{4}|[2-9]万|[一二三四五六七八九十]万)|每年.{0,8}[2-9]\d{4}元|不得转入非中外合作|仅限有志愿)/,
    summarize: (s) => `检测到高学费/中外合作条款：${s.slice(0, 46)}${s.length > 46 ? '…' : ''}`,
    advice: '确认家庭年度学费承受力，并注意多数中外合作办学入学后严禁转入普通低学费专业。',
  },
  {
    category: '外语语种限制',
    severity: 'medium',
    pattern: /(仅限英语|非英语语种|英语授课|双语教学|俄语|日语|语种限制|公共外语只开设英语)/,
    summarize: (s) => `检测到外语语种/授课限制：${s.slice(0, 46)}${s.length > 46 ? '…' : ''}`,
    advice: '非英语语种考生务必规避；英语语种考生如遇全英文授课专业也需评估英语听说读写基础。',
  },
  {
    category: '专业分流与转专业',
    severity: 'medium',
    pattern: /(大类分流|专业分流|转专业|零门槛|转出比例|前\d+%|绩点|不得转专业|二次选拔)/,
    summarize: (s) => `检测到分流/转专业规则：${s.slice(0, 46)}${s.length > 46 ? '…' : ''}`,
    advice: '大类招生与“先冲名校再转专业”策略高度依赖此条款，需重点关注是否限制转出比例及分流内卷程度。',
  },
  {
    category: '校区与培养模式',
    severity: 'low',
    pattern: /(校区|分校|异地|学院路|长安校区|太白校区|兴庆校区|湘雅|铁道校区|南校区|北校区|搬迁|住宿)/,
    summarize: (s) => `检测到校区/培养地点说明：${s.slice(0, 46)}${s.length > 46 ? '…' : ''}`,
    advice: '核实大一至大四实际就读校区位置及配套环境，避免“以为在主城、实际在偏远新校区/异地分校”。',
  },
  {
    category: '保研与升学信息',
    severity: 'low',
    pattern: /(保研|推免|本研贯通|拔尖班|实验班|强基|直博|本硕博|升学率)/,
    summarize: (s) => `检测到培养/保研政策信号：${s.slice(0, 46)}${s.length > 46 ? '…' : ''}`,
    advice: '结合学校整体保研率与专业所在学院历年推免细则综合评估升学收益。',
  },
];

/**
 * 确定性原文验真守卫：强制核验每一条引文是否真实逐字存在于原始章程文本中（杜绝 LLM 幻觉）
 */
export function verifyQuoteInSource(
  rawText: string,
  quote: string,
): { verified: boolean; startIndex: number; endIndex: number } {
  const cleanQuote = quote.trim();
  if (!cleanQuote) return { verified: false, startIndex: -1, endIndex: -1 };

  const exactIdx = rawText.indexOf(cleanQuote);
  if (exactIdx !== -1) {
    return { verified: true, startIndex: exactIdx, endIndex: exactIdx + cleanQuote.length };
  }

  // 允许去除多余换行与全角/半角空白后的弱归一化匹配
  const compactQuote = cleanQuote.replace(/\s+/g, '');
  if (compactQuote.length >= 6) {
    // 构造无空白索引映射
    let compactRaw = '';
    const mapToOrig: number[] = [];
    for (let i = 0; i < rawText.length; i++) {
      if (!/\s/.test(rawText[i])) {
        compactRaw += rawText[i];
        mapToOrig.push(i);
      }
    }
    const idx = compactRaw.indexOf(compactQuote);
    if (idx !== -1) {
      const startIndex = mapToOrig[idx];
      const endIndex = mapToOrig[idx + compactQuote.length - 1] + 1;
      return { verified: true, startIndex, endIndex };
    }
  }

  return { verified: false, startIndex: -1, endIndex: -1 };
}

/**
 * 轨道 1：高精度本地确定性招生章程条款提取引擎（零 API 依赖，100% 原文可溯源）
 */
export function runDeterministicBrochureAudit(
  universityName: string,
  rawText: string,
  groupId?: string,
): BrochureAuditReport {
  const findings: BrochureFinding[] = [];
  // 按中文句号、分号、换行拆句，保留精确字符偏移
  const sentenceRegex = /[^。\n；;]+[。\n；;]?/g;
  let match: RegExpExecArray | null;
  let seq = 1;

  while ((match = sentenceRegex.exec(rawText)) !== null) {
    const rawSentence = match[0];
    const trimmed = rawSentence.trim();
    if (trimmed.length < 6) continue;

    for (const rule of CLAUSE_RULES) {
      if (rule.pattern.test(trimmed)) {
        const leadingSpaces = rawSentence.indexOf(trimmed);
        const startIndex = match.index + Math.max(0, leadingSpaces);
        const endIndex = startIndex + trimmed.length;
        findings.push({
          id: `local-${seq++}`,
          category: rule.category,
          severity: rule.severity,
          summary: rule.summarize(trimmed),
          quote: trimmed,
          quoteVerified: true,
          startIndex,
          endIndex,
          actionAdvice: rule.advice,
        });
      }
    }
  }

  // 去重（同句同类别不重复）
  const deduped: BrochureFinding[] = [];
  const seen = new Set<string>();
  for (const f of findings) {
    const key = `${f.category}::${f.startIndex}`;
    if (!seen.has(key)) {
      seen.add(key);
      deduped.push(f);
    }
  }

  const sevOrder = { high: 0, medium: 1, low: 2 };
  deduped.sort((a, b) => sevOrder[a.severity] - sevOrder[b.severity]);

  return {
    groupId,
    universityName,
    engineMode: 'deterministic-local',
    analyzedAt: new Date().toISOString(),
    findings: deduped,
    unverifiedCount: 0,
    rawTextLength: rawText.length,
    disclaimer:
      '防幻觉铁律：本模块仅解析高校招生章程文本条款并强制逐字溯源，严禁参与任何分数线与位次计算。正式填报前请仍以阳光高考平台当年官方章程为准。',
  };
}

/**
 * 轨道 2：LLM 深度尽调 + 确定性原文验真守卫（OpenAI 兼容协议）
 * 若未启用 API 或调用失败，自动安全回退到本地确定性引擎。
 */
export async function runBrochureDueDiligence(
  universityName: string,
  rawText: string,
  llmSettings: LlmSettings,
  groupId?: string,
): Promise<BrochureAuditReport> {
  if (!llmSettings.enabled || !llmSettings.apiKey.trim() || !llmSettings.baseUrl.trim()) {
    return runDeterministicBrochureAudit(universityName, rawText, groupId);
  }

  const systemPrompt = [
    '你是一名极其严谨的中国高考招生章程尽调审计员。',
    '绝对铁律：',
    '1. 只能从用户提供的【招生章程原文】中提取信息，严禁编造任何原文未出现的数字、分数线、位次或政策。',
    '2. 重点排查 7 类暗坑：单科成绩限制、体检与身体条件、学费与合作办学、专业分流与转专业、校区与培养模式、外语语种限制、保研与升学信息。',
    '3. 每一条 finding 的 quote 字段必须是从原文中【一字不差直接复制】的连续子串。',
    '4. 只返回严格 JSON 对象，格式为：{"findings":[{"category":"...","severity":"high|medium|low","summary":"...","quote":"原文逐字引用","actionAdvice":"..."}]}',
  ].join('\n');

  const endpoint = `${llmSettings.baseUrl.replace(/\/+$/, '')}/chat/completions`;

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${llmSettings.apiKey.trim()}`,
      },
      body: JSON.stringify({
        model: llmSettings.model || 'gpt-4o-mini',
        temperature: 0.1,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: systemPrompt },
          {
            role: 'user',
            content: `高校名称：${universityName}\n\n【招生章程原文】\n${rawText}`,
          },
        ],
      }),
    });

    if (!response.ok) {
      throw new Error(`LLM API HTTP ${response.status}`);
    }

    const payload = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const content = payload.choices?.[0]?.message?.content ?? '';
    const parsed = JSON.parse(content) as {
      findings?: Array<{
        category?: BrochureCategory;
        severity?: 'high' | 'medium' | 'low';
        summary?: string;
        quote?: string;
        actionAdvice?: string;
      }>;
    };

    const validCategories = new Set<BrochureCategory>([
      '单科成绩限制',
      '体检与身体条件',
      '学费与合作办学',
      '专业分流与转专业',
      '校区与培养模式',
      '外语语种限制',
      '保研与升学信息',
    ]);

    const verifiedFindings: BrochureFinding[] = (parsed.findings ?? []).map((item, idx) => {
      const quote = (item.quote ?? '').trim();
      const check = verifyQuoteInSource(rawText, quote);
      return {
        id: `llm-${idx + 1}`,
        category: validCategories.has(item.category as BrochureCategory)
          ? (item.category as BrochureCategory)
          : '专业分流与转专业',
        severity:
          item.severity === 'high' || item.severity === 'medium' || item.severity === 'low'
            ? item.severity
            : 'medium',
        summary: (item.summary ?? '章程风险条款').trim(),
        quote,
        quoteVerified: check.verified,
        startIndex: check.startIndex,
        endIndex: check.endIndex,
        actionAdvice: (item.actionAdvice ?? '请结合原文核实该条款对报考的影响。').trim(),
      };
    });

    const unverifiedCount = verifiedFindings.filter((f) => !f.quoteVerified).length;
    const sevOrder = { high: 0, medium: 1, low: 2 };
    verifiedFindings.sort((a, b) => sevOrder[a.severity] - sevOrder[b.severity]);

    return {
      groupId,
      universityName,
      engineMode: 'llm-verified',
      modelUsed: llmSettings.model || 'custom-llm',
      analyzedAt: new Date().toISOString(),
      findings: verifiedFindings,
      unverifiedCount,
      rawTextLength: rawText.length,
      disclaimer:
        '防幻觉铁律：LLM 仅做非结构化条款提取，每条结论均经过本地确定性原文验真；凡标红“引文未核验”的条目请务必忽略或人工核对原文。',
    };
  } catch {
    // 任何网络/配额/解析异常都优雅回退到本地确定性引擎，绝不中断决策流程
    const fallback = runDeterministicBrochureAudit(universityName, rawText, groupId);
    fallback.disclaimer =
      'LLM 接口调用未成功，已自动安全降级为本地确定性条款解析引擎（100% 原文可溯源）。';
    return fallback;
  }
}
