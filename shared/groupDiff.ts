import { PROVINCE_RULES } from './provinceRules';
import type { ConfidenceLevel, GroupDiffReport, MajorGroup } from './types';

function normalizeMajorName(name: string): string {
  return name.replace(/[（(].*?[）)]/g, '').trim();
}

/**
 * Git-Diff 思维：审计院校专业组历年专业集合变迁、计划增减与选科调整。
 * 重点破解陕西新高考仅 2025/2026 两年浅样本下的“拆组/并组失真陷阱”。
 */
export function analyzeGroupDiff(group: MajorGroup): GroupDiffReport {
  const rule = PROVINCE_RULES[group.province];
  const comparableHistory = [...group.history]
    .filter((h) => h.year >= rule.comparableStartYear)
    .sort((a, b) => b.year - a.year);

  const currentMajorNames = group.majors.map((m) => m.name);
  const currentNormSet = new Set(currentMajorNames.map(normalizeMajorName));
  const warnings: string[] = [];

  if (comparableHistory.length === 0) {
    warnings.push(
      `${group.province === 'SN' ? '陕西' : '湖南'}暂无 ${rule.comparableStartYear} 年后同口径专业组历史记录，属于新增/重构专业组，严禁直接套用老高考分数线。`,
    );
    return {
      groupId: group.id,
      fromYear: null,
      toYear: group.currentYear,
      addedMajors: currentMajorNames,
      removedMajors: [],
      retainedMajors: [],
      planDelta: group.currentPlanCount,
      planChangePct: 100,
      subjectReqChanged: false,
      rankVolatilityPct: 0,
      hasStructuralShift: true,
      confidence: '低',
      warnings,
    };
  }

  const latest = comparableHistory[0];
  const latestNormSet = new Set(latest.majors.map(normalizeMajorName));

  const addedMajors = currentMajorNames.filter(
    (name) => !latestNormSet.has(normalizeMajorName(name)),
  );
  const removedMajors = latest.majors.filter(
    (name) => !currentNormSet.has(normalizeMajorName(name)),
  );
  const retainedMajors = currentMajorNames.filter((name) =>
    latestNormSet.has(normalizeMajorName(name)),
  );

  const planDelta = group.currentPlanCount - latest.planCount;
  const planChangePct =
    latest.planCount > 0 ? Math.round((planDelta / latest.planCount) * 100) : 100;
  const subjectReqChanged = latest.subjectReq !== group.subjectReq;

  // 计算历年可比位次波动幅度
  let rankVolatilityPct = 0;
  if (comparableHistory.length >= 2) {
    const ranks = comparableHistory.map((h) => h.minRank);
    const maxR = Math.max(...ranks);
    const minR = Math.min(...ranks);
    const avgR = ranks.reduce((s, r) => s + r, 0) / ranks.length;
    rankVolatilityPct = avgR > 0 ? Math.round(((maxR - minR) / avgR) * 100) : 0;
  }

  const totalUnion = new Set([...currentNormSet, ...latestNormSet]).size;
  const changedCount = addedMajors.length + removedMajors.length;
  const majorChurnRatio = totalUnion > 0 ? changedCount / totalUnion : 0;

  let hasStructuralShift = false;

  if (majorChurnRatio >= 0.34) {
    hasStructuralShift = true;
    warnings.push(
      `专业组发生显著重构（变动占比 ${Math.round(majorChurnRatio * 100)}%）：新增 ${addedMajors.length} 个、移出 ${removedMajors.length} 个专业，去年投档位次可能严重失真。`,
    );
  }
  if (Math.abs(planChangePct) >= 30) {
    hasStructuralShift = true;
    warnings.push(
      `招生计划大幅变动（${latest.planCount} → ${group.currentPlanCount}人，${planChangePct > 0 ? '+' : ''}${planChangePct}%）：${planChangePct < 0 ? '大幅缩招易推高位次' : '大幅扩招可能拉低位次'}。`,
    );
  }
  if (subjectReqChanged) {
    hasStructuralShift = true;
    warnings.push(
      `选科要求变更（${latest.subjectReq} → ${group.subjectReq}）：竞争池发生变化，不可直接平移去年位次。`,
    );
  }
  if (rankVolatilityPct >= 22) {
    warnings.push(
      `近 ${comparableHistory.length} 年最低投档位次剧烈波动（极差振幅 ${rankVolatilityPct}%），存在明显“大小年”风险。`,
    );
  }
  if (group.province === 'SN' && comparableHistory.length < 2) {
    warnings.push('陕西可比新高考样本不足 2 年，建议结合老高考等效位次做交叉校准。');
  }
  if (group.oldGaokaoRefRank && comparableHistory.length <= 2) {
    const gapPct = Math.round(
      ((latest.minRank - group.oldGaokaoRefRank) / Math.max(1, group.oldGaokaoRefRank)) * 100,
    );
    if (Math.abs(gapPct) >= 25) {
      warnings.push(
        `新高考位次（${latest.minRank}）与老高考等效位次（${group.oldGaokaoRefRank}）偏离 ${gapPct > 0 ? '+' : ''}${gapPct}%，需核查是否因拆组导致。`,
      );
    }
  }

  let confidence: ConfidenceLevel = '高';
  if (
    hasStructuralShift ||
    comparableHistory.length < 2 ||
    rankVolatilityPct >= 28
  ) {
    confidence = '低';
  } else if (
    group.province === 'SN' ||
    rankVolatilityPct >= 14 ||
    Math.abs(planChangePct) >= 15 ||
    changedCount > 0
  ) {
    confidence = '中';
  }

  return {
    groupId: group.id,
    fromYear: latest.year,
    toYear: group.currentYear,
    addedMajors,
    removedMajors,
    retainedMajors,
    planDelta,
    planChangePct,
    subjectReqChanged,
    rankVolatilityPct,
    hasStructuralShift,
    confidence,
    warnings,
  };
}
