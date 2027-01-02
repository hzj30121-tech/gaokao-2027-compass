import fs from 'node:fs';
import path from 'node:path';
import {
  extractPhysicsEntriesFromOfficialRows,
  isOrdinaryPhysicsGroupName,
  normalizeUniversityName,
  type ProvincialOfficialGroupEntry,
} from '../shared/officialCutoffCalibrator';
import { parseXlsxToRecords } from '../shared/xlsxCodec';
import { createInitialSeedState } from '../server/seedData';

export interface HunanOfficialSchoolRecord {
  /** 归一化后的院校名称 */
  universityKey: string;
  /** 2026 物理类普通批各专业组实录投档（按分数降序） */
  groups2026: Array<{
    code: string;
    name: string;
    score: number;
    tieBreaker?: string;
    remark?: string;
  }>;
  /** 2025 物理类普通批各专业组实录投档（按分数降序） */
  groups2025: Array<{
    code: string;
    name: string;
    score: number;
    tieBreaker?: string;
    remark?: string;
  }>;
  /** 中外合作办学物理组（若有） */
  coop2026?: Array<{ code: string; name: string; score: number; remark?: string }>;
  coop2025?: Array<{ code: string; name: string; score: number; remark?: string }>;
}

function simplify(entries: ProvincialOfficialGroupEntry[]) {
  return [...entries]
    .sort((a, b) => b.score - a.score)
    .map((e) => ({
      code: e.groupCode,
      name: e.groupName,
      score: e.score,
      ...(e.tieBreaker ? { tieBreaker: e.tieBreaker } : {}),
      ...(e.remark ? { remark: e.remark } : {}),
    }));
}

async function main() {
  const file2026 = process.argv[2];
  const file2025 = process.argv[3];
  if (!file2026 || !file2025) {
    console.error(
      '用法: npx tsx scripts/extract-hunan-official.ts <湖南2026投档表.xlsx> <湖南2025投档表.xlsx>',
    );
    process.exit(1);
  }

  const parsed26 = await parseXlsxToRecords(fs.readFileSync(file2026));
  const parsed25 = await parseXlsxToRecords(fs.readFileSync(file2025));

  const map26 = extractPhysicsEntriesFromOfficialRows(parsed26.rows);
  const map25 = extractPhysicsEntriesFromOfficialRows(parsed25.rows);

  const seed = createInitialSeedState();
  const hnTargetUniKeys = new Set(
    seed.majorGroups
      .filter((g) => g.province === 'HN')
      .map((g) => normalizeUniversityName(g.universityName)),
  );

  const output: Record<string, HunanOfficialSchoolRecord> = {};
  let bothYearsCount = 0;
  let onlyOneYearCount = 0;

  for (const key of Array.from(hnTargetUniKeys).sort()) {
    const raw26 = map26.get(key) ?? map26.get(key.replace(/\(北京\)$/, '')) ?? [];
    const raw25 = map25.get(key) ?? map25.get(key.replace(/\(北京\)$/, '')) ?? [];

    const ord26 = simplify(raw26.filter((e) => isOrdinaryPhysicsGroupName(e.groupName)));
    const ord25 = simplify(raw25.filter((e) => isOrdinaryPhysicsGroupName(e.groupName)));
    const coop26 = simplify(raw26.filter((e) => /(中外合作|国际项目)/.test(e.groupName))).map(
      ({ code, name, score, remark }) => ({ code, name, score, ...(remark ? { remark } : {}) }),
    );
    const coop25 = simplify(raw25.filter((e) => /(中外合作|国际项目)/.test(e.groupName))).map(
      ({ code, name, score, remark }) => ({ code, name, score, ...(remark ? { remark } : {}) }),
    );

    if (ord26.length === 0 && ord25.length === 0 && coop26.length === 0 && coop25.length === 0) {
      continue;
    }

    if (ord26.length > 0 && ord25.length > 0) bothYearsCount++;
    else onlyOneYearCount++;

    output[key] = {
      universityKey: key,
      groups2026: ord26,
      groups2025: ord25,
      ...(coop26.length > 0 ? { coop2026: coop26 } : {}),
      ...(coop25.length > 0 ? { coop2025: coop25 } : {}),
    };
  }

  const outPath = path.resolve(process.cwd(), 'server/hunanOfficial2526.ts');
  const content = `/**
 * 自动生成文件 — 严禁手改数值（防幻觉铁律）
 * 数据源：
 * - 湖南省教育考试院《湖南省2026年普通高校招生本科批(普通类)第一次投档分数线》（2026-07-19）
 * - 湖南省教育考试院《湖南省2025年普通高校招生本科批(普通类)第一次投档分数线》（2025-07-20）
 * 生成脚本：npx tsx scripts/extract-hunan-official.ts
 * 收录高校数：${Object.keys(output).length} 所（双年普通批实录 ${bothYearsCount} 所，单年/专项 ${onlyOneYearCount} 所）
 */

export interface HunanOfficialGroupSnapshot {
  code: string;
  name: string;
  score: number;
  tieBreaker?: string;
  remark?: string;
}

export interface HunanOfficialSchoolRecord {
  universityKey: string;
  groups2026: HunanOfficialGroupSnapshot[];
  groups2025: HunanOfficialGroupSnapshot[];
  coop2026?: Array<{ code: string; name: string; score: number; remark?: string }>;
  coop2025?: Array<{ code: string; name: string; score: number; remark?: string }>;
}

export const HUNAN_OFFICIAL_25_26: Record<string, HunanOfficialSchoolRecord> = ${JSON.stringify(output, null, 2)};
`;

  fs.writeFileSync(outPath, content, 'utf-8');
  console.log(
    `已生成 ${outPath}：共收录 ${Object.keys(output).length} 所湖南在招目标高校（25+26 双年普通批实录 ${bothYearsCount} 所，单年/合作 ${onlyOneYearCount} 所）。`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
