import type { MajorGroup } from '../shared/types';

/**
 * 峰学蔚来实战高性价比「名校异地校区（独立代码 · 同源毕业证）」套利专库
 * 覆盖 3,000–10,000 位次最核心的 6 大独立代码异地校区（陕/湘双省共 12 组）：
 * 1. 哈尔滨工业大学（深圳）  2. 哈尔滨工业大学（威海）  3. 东北大学秦皇岛分校
 * 4. 山东大学（威海）        5. 大连理工大学（盘锦）    6. 合肥工业大学（宣城）
 * 说明：为严守教育部 39 所 985 / 116 所 211 主体精确统计口径不膨胀，
 * 异地校区层次统一标注为「985异地校区 / 211异地校区 · 同源毕业证」，在评估分与选调识别中享有同源平台权重。
 */
export function buildBranchCampusMajorGroups(): MajorGroup[] {
  const blueprints: Array<{
    code: string;
    name: string;
    tiers: string[];
    city: string;
    provinceLocation: string;
    cityTier: MajorGroup['cityTier'];
    postgradRate: number;
    disciplineGrade: string;
    groupCode: string;
    groupName: string;
    snRank26: number;
    snRank25: number;
    hnRank26: number;
    hnRank25: number;
    brochureText: string;
    majors: MajorGroup['majors'];
  }> = [
    {
      code: '18213',
      name: '哈尔滨工业大学（深圳）',
      tiers: ['985异地校区', '同源毕业证', '一线高薪套利'],
      city: '深圳',
      provinceLocation: '广东',
      cityTier: '一线',
      postgradRate: 34.0,
      disciplineGrade: 'A+',
      groupCode: 'S01组',
      groupName: '深圳校区计算机电子自动化顶尖工科组（独立代码·同源毕业证）',
      snRank26: 1950,
      snRank25: 1850,
      hnRank26: 1820,
      hnRank25: 1750,
      brochureText:
        '哈尔滨工业大学（深圳）2026-2027招生说明（预演参考）：一、与哈尔滨工业大学本部颁发完全一致的毕业证书和学位证书，不标注“深圳”字样，大湾区大厂就业与保研实力位居C9前列。二、在多数省份录取线高于或持平本部，适合3000名以内冲刺一线高科技大厂的物化生考生。',
      majors: [
        { majorCode: '080901', name: '计算机类', category: '计算机类', planCount: 16, tuition: 6230, studyYears: 4, employmentScore: 98, postgradFriendly: 96, tags: ['C9同源毕业证', '深圳大厂直通'] },
        { majorCode: '080701', name: '电子信息类', category: '电子信息类', planCount: 14, tuition: 6230, studyYears: 4, employmentScore: 97, postgradFriendly: 95, tags: ['芯片华为主力'] },
        { majorCode: '080801', name: '自动化类', category: '自动化类', planCount: 12, tuition: 6230, studyYears: 4, employmentScore: 95, postgradFriendly: 95, tags: ['机器人/AI'] },
      ],
    },
    {
      code: '19213',
      name: '哈尔滨工业大学（威海）',
      tiers: ['985异地校区', '同源毕业证', '高性价比套利'],
      city: '威海',
      provinceLocation: '山东',
      cityTier: '其他',
      postgradRate: 25.5,
      disciplineGrade: 'A',
      groupCode: 'W01组',
      groupName: '威海校区计算机车辆船海985捡漏组（独立代码·同源毕业证）',
      snRank26: 5400,
      snRank25: 5150,
      hnRank26: 5100,
      hnRank25: 4950,
      brochureText:
        '哈尔滨工业大学（威海）2026-2027招生说明（预演参考）：一、颁发哈尔滨工业大学统一毕业证和学位证（与本部同源，无“威海”字样），享有C9/985定向选调与高保研平台资格。二、投档位次通常较本部低1500~2500名，是5000位次前后冲击C9名校的高性价比路线。',
      majors: [
        { majorCode: '080901', name: '计算机科学与技术', category: '计算机类', planCount: 18, tuition: 6600, studyYears: 4, employmentScore: 94, postgradFriendly: 92, tags: ['C9同源毕业证', '高性价比'] },
        { majorCode: '080701', name: '电子信息工程', category: '电子信息类', planCount: 16, tuition: 6600, studyYears: 4, employmentScore: 93, postgradFriendly: 91, tags: ['硬核工科'] },
        { majorCode: '080207', name: '车辆工程', category: '机械类', planCount: 14, tuition: 6600, studyYears: 4, employmentScore: 90, postgradFriendly: 90, tags: ['新能源车企'] },
        { majorCode: '081901', name: '船舶与海洋工程', category: '海洋工程类', planCount: 12, tuition: 6600, studyYears: 4, employmentScore: 89, postgradFriendly: 91, tags: ['国防船海'] },
      ],
    },
    {
      code: '19145',
      name: '东北大学秦皇岛分校',
      tiers: ['985异地校区', '同源毕业证', '高性价比套利'],
      city: '秦皇岛',
      provinceLocation: '河北',
      cityTier: '其他',
      postgradRate: 21.8,
      disciplineGrade: 'A-',
      groupCode: 'Q01组',
      groupName: '东秦计算机自动化通信985同源组（独立代码·环京津）',
      snRank26: 8900,
      snRank25: 8650,
      hnRank26: 9100,
      hnRank25: 8800,
      brochureText:
        '东北大学秦皇岛分校2026-2027招生说明（预演参考）：一、毕业证书与学位证书均由东北大学统一颁发，与沈阳本部完全一致（无“秦皇岛分校”字样），享受985保研与定向选调资质。二、地处环京津区域，计算机/自动化/通信组专业结构纯净，是8000~10000位次拿985牌子的代表性套利选项。',
      majors: [
        { majorCode: '080901', name: '计算机类', category: '计算机类', planCount: 20, tuition: 5800, studyYears: 4, employmentScore: 92, postgradFriendly: 89, tags: ['985同源毕业证', 'A类计算机'] },
        { majorCode: '080801', name: '自动化类', category: '自动化类', planCount: 18, tuition: 5800, studyYears: 4, employmentScore: 90, postgradFriendly: 89, tags: ['A类控制'] },
        { majorCode: '080703', name: '通信工程', category: '电子信息类', planCount: 16, tuition: 5800, studyYears: 4, employmentScore: 90, postgradFriendly: 88, tags: ['信息核心'] },
      ],
    },
    {
      code: '19422',
      name: '山东大学（威海）',
      tiers: ['985异地校区', '同源毕业证', '高性价比套利'],
      city: '威海',
      provinceLocation: '山东',
      cityTier: '其他',
      postgradRate: 24.0,
      disciplineGrade: 'A-',
      groupCode: 'W02组',
      groupName: '山大威海计算机数学与机电985套利组（独立代码·同源毕业证）',
      snRank26: 7600,
      snRank25: 7350,
      hnRank26: 7850,
      hnRank25: 7600,
      brochureText:
        '山东大学（威海）2026-2027招生说明（预演参考）：一、与济南中心校区统一颁发山东大学毕业证和学位证，享有985高校定向选调生和保研资格。二、分数较济南本部友好，适合7000~9000位次兼顾985平台与纯理工/数理专业的考生。',
      majors: [
        { majorCode: '080901', name: '计算机科学与技术', category: '计算机类', planCount: 16, tuition: 6600, studyYears: 4, employmentScore: 91, postgradFriendly: 90, tags: ['985同源毕业证'] },
        { majorCode: '070101', name: '数学与应用数学', category: '数学类', planCount: 16, tuition: 6320, studyYears: 4, employmentScore: 89, postgradFriendly: 93, tags: ['A+山大数学系'] },
        { majorCode: '080701', name: '电子信息科学与技术', category: '电子信息类', planCount: 14, tuition: 6600, studyYears: 4, employmentScore: 90, postgradFriendly: 89, tags: ['硬核工科'] },
      ],
    },
    {
      code: '19141',
      name: '大连理工大学（盘锦校区）',
      tiers: ['985异地校区', '同源毕业证', '高性价比套利'],
      city: '盘锦',
      provinceLocation: '辽宁',
      cityTier: '其他',
      postgradRate: 22.0,
      disciplineGrade: 'A-',
      groupCode: 'P01组',
      groupName: '大工盘锦化工能源与数智985低分套利组（独立代码·同源毕业证）',
      snRank26: 10800,
      snRank25: 10500,
      hnRank26: 11200,
      hnRank25: 10900,
      brochureText:
        '大连理工大学（盘锦校区）2026-2027招生说明（预演参考）：一、颁发与大连本部完全相同的大连理工大学毕业证与学位证，享有985保研与定向选调资格。二、需注意盘锦校区偏化工/能源/生医/海洋方向，部分化工与生物类对色盲色弱受限，且地处地级市需评估就业地域预期。',
      majors: [
        { majorCode: '080501', name: '能源化学工程', category: '化工与制药类', planCount: 18, tuition: 6240, studyYears: 4, employmentScore: 85, postgradFriendly: 90, tags: ['985低门槛保研'], medicalRestrictions: ['色盲', '色弱'] },
        { majorCode: '080909T', name: '电子信息工程（数据智能方向）', category: '电子信息类', planCount: 16, tuition: 6240, studyYears: 4, employmentScore: 89, postgradFriendly: 89, tags: ['985同源毕业证'] },
        { majorCode: '082701', name: '食品科学与工程', category: '食品科学与工程类', planCount: 14, tuition: 6240, studyYears: 4, employmentScore: 80, postgradFriendly: 88, tags: ['985保研跳板'], medicalRestrictions: ['色盲', '色弱'] },
      ],
    },
    {
      code: '19359',
      name: '合肥工业大学（宣城校区）',
      tiers: ['211异地校区', '同源毕业证', '高性价比套利'],
      city: '宣城',
      provinceLocation: '安徽',
      cityTier: '其他',
      postgradRate: 17.8,
      disciplineGrade: 'B+',
      groupCode: 'X01组',
      groupName: '合工大宣城电气车辆计算机211保底套利组（独立代码·同源毕业证）',
      snRank26: 14200,
      snRank25: 13900,
      hnRank26: 15800,
      hnRank25: 15400,
      brochureText:
        '合肥工业大学（宣城校区）2026-2027招生说明（预演参考）：一、毕业证与学位证与合肥本部完全一致（不标“宣城”），面向长三角汽车、电网与制造业就业认可度高。二、投档位次比合肥本部友好3000~5000名，是9000~15000位次极佳的“纯热门工科211保底/兜底组”。',
      majors: [
        { majorCode: '080601', name: '电气工程及其自动化', category: '电气类', planCount: 20, tuition: 5500, studyYears: 4, employmentScore: 92, postgradFriendly: 85, tags: ['211同源毕业证', '电网强校'] },
        { majorCode: '080901', name: '计算机科学与技术', category: '计算机类', planCount: 18, tuition: 5500, studyYears: 4, employmentScore: 91, postgradFriendly: 84, tags: ['长三角就业'] },
        { majorCode: '080207', name: '车辆工程', category: '机械类', planCount: 18, tuition: 5500, studyYears: 4, employmentScore: 90, postgradFriendly: 84, tags: ['汽车老牌强校'] },
      ],
    },
  ];

  const out: MajorGroup[] = [];
  for (const bp of blueprints) {
    const totalPlan = bp.majors.reduce((s, m) => s + m.planCount, 0);
    const majorNames = bp.majors.map((m) => m.name);
    for (const prov of ['SN', 'HN'] as const) {
      const r26 = prov === 'SN' ? bp.snRank26 : bp.hnRank26;
      const r25 = prov === 'SN' ? bp.snRank25 : bp.hnRank25;
      out.push({
        id: `${prov}-${bp.code}-${bp.groupCode}`,
        province: prov,
        batchType: '本科普通批',
        universityCode: bp.code,
        universityName: bp.name,
        universityTiers: bp.tiers,
        city: bp.city,
        provinceLocation: bp.provinceLocation,
        cityTier: bp.cityTier,
        postgradRate: bp.postgradRate,
        disciplineGrade: bp.disciplineGrade,
        groupCode: bp.groupCode,
        groupName: bp.groupName,
        subjectReq: '物理+化学',
        currentYear: 2027,
        currentPlanCount: totalPlan,
        oldGaokaoRefRank: prov === 'SN' ? Math.round((r26 + r25) / 2) : undefined,
        isDemoData: true,
        brochureText: bp.brochureText,
        majors: bp.majors.map((m) => ({ ...m })),
        history: [
          { year: 2026, minScore: 630, minRank: r26, planCount: totalPlan, majors: majorNames, subjectReq: '物理+化学' },
          { year: 2025, minScore: 625, minRank: r25, planCount: Math.max(10, totalPlan - 2), majors: majorNames, subjectReq: '物理+化学' },
        ],
      });
    }
  }
  return out;
}
