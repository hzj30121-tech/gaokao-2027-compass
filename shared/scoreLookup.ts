import { ALL_DISCIPLINE_BUCKETS, classifyMajorDiscipline } from './disciplineCatalog';
import { evaluateMajorGroup } from './purityAndFilter';
import { mapScoreAcrossYears, rankToScore } from './rankConverter';
import type {
  BenchmarkYear,
  CandidateProfile,
  CrossSchoolMajorOption,
  DisciplineBucket,
  GroupHistoricalMatch,
  GroupHistoryVerdict,
  MajorCrossSchoolSummary,
  MajorGroup,
  MajorHistoricalMatch,
  MajorHistoryVerdict,
  RankBandEntry,
  ScoreLookupResult,
} from './types';

function normalizeMajorTitle(name: string): string {
  return name.replace(/[（(].*?[）)]/g, '').trim();
}

function inferMajorHistoricalRanks(
  group: MajorGroup,
  groupMinRank2026: number | null,
  groupMinRank2025: number | null,
): Map<string, { rank2026: number | null; rank2025: number | null }> {
  const sortedByPopularity = [...group.majors].sort(
    (a, b) =>
      b.employmentScore * 0.7 +
      b.postgradFriendly * 0.3 -
      (a.employmentScore * 0.7 + a.postgradFriendly * 0.3),
  );
  const maxPop = Math.max(
    1,
    sortedByPopularity[0]
      ? sortedByPopularity[0].employmentScore * 0.7 + sortedByPopularity[0].postgradFriendly * 0.3
      : 80,
  );
  const minPop =
    sortedByPopularity[sortedByPopularity.length - 1]
      ? sortedByPopularity[sortedByPopularity.length - 1].employmentScore * 0.7 +
        sortedByPopularity[sortedByPopularity.length - 1].postgradFriendly * 0.3
      : maxPop;

  const map = new Map<string, { rank2026: number | null; rank2025: number | null }>();
  for (const m of group.majors) {
    const pop = m.employmentScore * 0.7 + m.postgradFriendly * 0.3;
    const rel = maxPop > minPop ? (pop - minPop) / (maxPop - minPop) : 0;
    const tightenFactor = 1 - rel * (group.majors.length > 1 ? 0.2 : 0);

    const rank2026 =
      m.history2026Rank ??
      (groupMinRank2026 !== null ? Math.max(10, Math.round(groupMinRank2026 * tightenFactor)) : null);
    // 防数据伪造：仅当专业本身或该专业组存在真实 2025 记录时才推导 2025 线，绝不把 2026 线伪造成 2025 线
    const rank2025 =
      m.history2025Rank ??
      (groupMinRank2025 !== null ? Math.max(10, Math.round(groupMinRank2025 * tightenFactor)) : null);

    map.set(m.majorCode, { rank2026, rank2025 });
  }
  return map;
}

/**
 * 结合 2025、2026 两年一分一段表，精确回测某分数在历史上可录取的具体院校、专业组与每一个具体专业
 */
export function lookupHistoricalAdmissionsByScore(params: {
  inputScore: number;
  baseYear: BenchmarkYear;
  candidate: CandidateProfile;
  groups: MajorGroup[];
  rankBands: RankBandEntry[];
}): ScoreLookupResult {
  const { inputScore, baseYear, candidate, groups, rankBands } = params;
  const province = candidate.province;
  const mapping = mapScoreAcrossYears(inputScore, province, baseYear, rankBands);
  const targetRank = mapping.targetRank;

  // 构造以当前查询位次为准的临时考生画像，复用确定性排雷评估器
  const probeCandidate: CandidateProfile = {
    ...candidate,
    activeScenario: 'normal',
    scenarios: {
      ...candidate.scenarios,
      normal: {
        label: `实时查询（${baseYear}口径 ${inputScore}分）`,
        score: inputScore,
        rank: targetRank,
      },
    },
  };

  const provGroups = groups.filter((g) => g.province === province);
  const matches: GroupHistoricalMatch[] = [];

  for (const group of provGroups) {
    const evaluation = evaluateMajorGroup(group, probeCandidate);
    if (!evaluation.eligibleBySubjects) continue;

    const h26 = group.history.find((h) => h.year === 2026) ?? null;
    const h25 = group.history.find((h) => h.year === 2025) ?? null;

    const groupMinRank2026 = h26 ? h26.minRank : null;
    const groupMinScore2026 = h26
      ? h26.minScore || rankToScore(h26.minRank, province, rankBands, 2026)
      : null;
    const groupMinRank2025 = h25 ? h25.minRank : null;
    const groupMinScore2025 = h25
      ? h25.minScore || rankToScore(h25.minRank, province, rankBands, 2025)
      : null;

    // 位次数值越小越靠前：targetRank <= minRank 即历史过线可录
    const rankMargin2026 = groupMinRank2026 !== null ? groupMinRank2026 - targetRank : null;
    const scoreMargin2026 =
      groupMinScore2026 !== null
        ? Math.round((mapping.equivScore2026 - groupMinScore2026) * 10) / 10
        : null;
    const admittedGroup2026 = rankMargin2026 !== null && rankMargin2026 >= 0;

    const rankMargin2025 = groupMinRank2025 !== null ? groupMinRank2025 - targetRank : null;
    const scoreMargin2025 =
      groupMinScore2025 !== null
        ? Math.round((mapping.equivScore2025 - groupMinScore2025) * 10) / 10
        : null;
    const admittedGroup2025 = rankMargin2025 !== null && rankMargin2025 >= 0;

    // 判定专业组 25+26 综合历史可录结论
    const safeBuffer = Math.max(250, Math.round(targetRank * 0.08));
    let verdict: GroupHistoryVerdict;
    if (
      admittedGroup2026 &&
      admittedGroup2025 &&
      (rankMargin2026 ?? 0) >= safeBuffer &&
      (rankMargin2025 ?? 0) >= safeBuffer
    ) {
      verdict = '25+26两年历史稳录';
    } else if (admittedGroup2026 && admittedGroup2025) {
      verdict = '25+26两年历史可录（含压线）';
    } else if (
      admittedGroup2026 ||
      admittedGroup2025 ||
      ((rankMargin2026 ?? -999999) >= -Math.max(400, Math.round(targetRank * 0.14)))
    ) {
      verdict = '单年历史可录·可冲刺';
    } else {
      verdict = '历史线偏高（需超常发挥）';
    }

    // 逐专业回测 25 & 26 历史可录情况（缺失某年数据时诚实保留 null，严禁伪造）
    const majorRanks = inferMajorHistoricalRanks(group, groupMinRank2026, groupMinRank2025);
    const majorMatches: MajorHistoricalMatch[] = group.majors.map((major) => {
      const r = majorRanks.get(major.majorCode)!;
      const score2026 =
        major.history2026Score ??
        (r.rank2026 !== null ? rankToScore(r.rank2026, province, rankBands, 2026) : null);
      const score2025 =
        major.history2025Score ??
        (r.rank2025 !== null ? rankToScore(r.rank2025, province, rankBands, 2025) : null);
      const mMargin26 = r.rank2026 !== null ? r.rank2026 - targetRank : null;
      const mMargin25 = r.rank2025 !== null ? r.rank2025 - targetRank : null;
      const admitted2026 = mMargin26 !== null ? mMargin26 >= 0 : null;
      const admitted2025 = mMargin25 !== null ? mMargin25 >= 0 : null;

      let mVerdict: MajorHistoryVerdict;
      if (admitted2026 === true && admitted2025 === true) {
        mVerdict = '两年稳录该专业';
      } else if (admitted2026 === true || admitted2025 === true) {
        mVerdict = '单年/压线可录该专业';
      } else if (admittedGroup2026 || admittedGroup2025) {
        mVerdict = '过组线·该热门专业易被调剂';
      } else {
        mVerdict = '两年均未达线';
      }

      const isBlacklisted = evaluation.blacklistedMajorsInGroup.includes(major.name);
      const isPreferred = evaluation.preferredMajorsInGroup.includes(major.name);
      const hasMedicalConflict = evaluation.medicalConflicts.some((c) => c.startsWith(major.name));
      const hasSingleSubjectConflict = evaluation.singleSubjectConflicts.some((c) =>
        c.startsWith(major.name),
      );

      const discipline = classifyMajorDiscipline(major.name, major.category);

      return {
        major,
        discipline,
        rank2026: r.rank2026,
        score2026,
        rank2025: r.rank2025,
        score2025,
        admitted2026,
        admitted2025,
        rankMargin2026: mMargin26,
        rankMargin2025: mMargin25,
        verdict: mVerdict,
        isBlacklisted,
        isPreferred,
        hasMedicalConflict,
        hasSingleSubjectConflict,
      };
    });

    // 组内专业按“可录性 -> 非黑名单 -> 就业分”排序
    const mOrder: Record<MajorHistoryVerdict, number> = {
      两年稳录该专业: 0,
      '单年/压线可录该专业': 1,
      '过组线·该热门专业易被调剂': 2,
      两年均未达线: 3,
    };
    majorMatches.sort(
      (a, b) =>
        mOrder[a.verdict] - mOrder[b.verdict] ||
        Number(a.isBlacklisted) - Number(b.isBlacklisted) ||
        b.major.employmentScore - a.major.employmentScore,
    );

    const admissibleMajorsCount = majorMatches.filter(
      (m) => m.verdict === '两年稳录该专业' || m.verdict === '单年/压线可录该专业',
    ).length;
    const safeNonBlacklistMajorsCount = majorMatches.filter(
      (m) =>
        (m.verdict === '两年稳录该专业' || m.verdict === '单年/压线可录该专业') &&
        !m.isBlacklisted &&
        !m.hasMedicalConflict &&
        !m.hasSingleSubjectConflict,
    ).length;

    matches.push({
      group,
      evaluation,
      groupMinRank2026,
      groupMinScore2026,
      admittedGroup2026,
      rankMargin2026,
      scoreMargin2026,
      groupMinRank2025,
      groupMinScore2025,
      admittedGroup2025,
      rankMargin2025,
      scoreMargin2025,
      verdict,
      majorMatches,
      admissibleMajorsCount,
      safeNonBlacklistMajorsCount,
    });
  }

  // 排序：按最贴合考生的档次（两年稳录 / 两年可录 / 单年冲刺 / 偏高）与院校位次紧贴度
  const gOrder: Record<GroupHistoryVerdict, number> = {
    '25+26两年历史可录（含压线）': 0,
    '25+26两年历史稳录': 1,
    '单年历史可录·可冲刺': 2,
    '历史线偏高（需超常发挥）': 3,
  };
  matches.sort((a, b) => {
    if (gOrder[a.verdict] !== gOrder[b.verdict]) return gOrder[a.verdict] - gOrder[b.verdict];
    return a.evaluation.projectedMinRank - b.evaluation.projectedMinRank;
  });

  // 聚合：物理类全 12 大学科门类统计 & 跨校具体专业横向索引
  const disciplineMap = new Map<
    DisciplineBucket,
    { totalMajors: number; admissibleMajors: number; bothYearsSafeMajors: number }
  >();
  for (const b of ALL_DISCIPLINE_BUCKETS) {
    disciplineMap.set(b, { totalMajors: 0, admissibleMajors: 0, bothYearsSafeMajors: 0 });
  }

  const majorBucketMap = new Map<string, { discipline: DisciplineBucket; options: CrossSchoolMajorOption[] }>();

  for (const gm of matches) {
    for (const mm of gm.majorMatches) {
      const stat = disciplineMap.get(mm.discipline)!;
      stat.totalMajors++;
      const isAdmissible =
        mm.verdict === '两年稳录该专业' || mm.verdict === '单年/压线可录该专业';
      if (isAdmissible) stat.admissibleMajors++;
      if (mm.verdict === '两年稳录该专业') stat.bothYearsSafeMajors++;

      const normName = normalizeMajorTitle(mm.major.name);
      const entry = majorBucketMap.get(normName) ?? {
        discipline: mm.discipline,
        options: [],
      };
      entry.options.push({
        groupId: gm.group.id,
        universityName: gm.group.universityName,
        universityTiers: gm.group.universityTiers,
        city: gm.group.city,
        batchType: gm.group.batchType,
        groupCode: gm.group.groupCode,
        subjectReq: gm.group.subjectReq,
        postgradRate: gm.group.postgradRate,
        majorMatch: mm,
        evaluation: gm.evaluation,
      });
      majorBucketMap.set(normName, entry);
    }
  }

  const mVerdictOrder: Record<MajorHistoryVerdict, number> = {
    两年稳录该专业: 0,
    '单年/压线可录该专业': 1,
    '过组线·该热门专业易被调剂': 2,
    两年均未达线: 3,
  };

  const byMajorIndex: MajorCrossSchoolSummary[] = Array.from(majorBucketMap.entries())
    .map(([normalizedMajorName, { discipline, options }]) => {
      options.sort(
        (a, b) =>
          mVerdictOrder[a.majorMatch.verdict] - mVerdictOrder[b.majorMatch.verdict] ||
          (a.majorMatch.rank2026 ?? a.majorMatch.rank2025 ?? 999999) -
            (b.majorMatch.rank2026 ?? b.majorMatch.rank2025 ?? 999999),
      );
      const bothYearsSafeSchools = options.filter(
        (o) => o.majorMatch.verdict === '两年稳录该专业',
      ).length;
      const admissibleSchools = options.filter(
        (o) =>
          o.majorMatch.verdict === '两年稳录该专业' ||
          o.majorMatch.verdict === '单年/压线可录该专业',
      ).length;
      return {
        normalizedMajorName,
        discipline,
        totalSchools: options.length,
        bothYearsSafeSchools,
        admissibleSchools,
        options,
      };
    })
    .sort(
      (a, b) =>
        b.admissibleSchools - a.admissibleSchools ||
        b.bothYearsSafeSchools - a.bothYearsSafeSchools ||
        a.normalizedMajorName.localeCompare(b.normalizedMajorName, 'zh-CN'),
    );

  const disciplineStats = ALL_DISCIPLINE_BUCKETS.map((discipline) => ({
    discipline,
    ...disciplineMap.get(discipline)!,
  }));

  return {
    mapping,
    summary: {
      totalCheckedGroups: matches.length,
      bothYearsSafeCount: matches.filter((m) => m.verdict === '25+26两年历史稳录').length,
      bothYearsAdmitCount: matches.filter(
        (m) =>
          m.verdict === '25+26两年历史稳录' || m.verdict === '25+26两年历史可录（含压线）',
      ).length,
      singleYearRushCount: matches.filter((m) => m.verdict === '单年历史可录·可冲刺').length,
      tooHighCount: matches.filter((m) => m.verdict === '历史线偏高（需超常发挥）').length,
      totalAdmissibleMajors: matches.reduce((s, m) => s + m.admissibleMajorsCount, 0),
      totalSafeNonBlacklistMajors: matches.reduce((s, m) => s + m.safeNonBlacklistMajorsCount, 0),
      coveredDisciplinesCount: disciplineStats.filter((d) => d.totalMajors > 0).length,
      uniqueMajorNamesCount: byMajorIndex.length,
    },
    disciplineStats,
    matches,
    byMajorIndex,
  };
}
