/**
 * 轻量 RFC-4180 兼容 CSV/TSV 解析器（支持 UTF-8 BOM、双引号转义、逗号/制表符自动识别）
 */
export function parseDelimitedTable(rawText: string): Record<string, string>[] {
  const cleaned = rawText.replace(/^\uFEFF/, '').trim();
  if (!cleaned) return [];

  const firstLine = cleaned.split(/\r?\n/, 1)[0] ?? '';
  const delimiter = firstLine.includes('\t') && !firstLine.includes(',') ? '\t' : ',';

  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = '';
  let inQuotes = false;

  for (let i = 0; i < cleaned.length; i++) {
    const ch = cleaned[i];
    const next = cleaned[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentField += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentField += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === delimiter) {
        currentRow.push(currentField.trim());
        currentField = '';
      } else if (ch === '\r' && next === '\n') {
        currentRow.push(currentField.trim());
        rows.push(currentRow);
        currentRow = [];
        currentField = '';
        i++;
      } else if (ch === '\n' || ch === '\r') {
        currentRow.push(currentField.trim());
        rows.push(currentRow);
        currentRow = [];
        currentField = '';
      } else {
        currentField += ch;
      }
    }
  }
  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField.trim());
    rows.push(currentRow);
  }

  if (rows.length < 2) return [];
  const headers = rows[0].map((h) => h.trim());
  const records: Record<string, string>[] = [];

  for (let r = 1; r < rows.length; r++) {
    const cols = rows[r];
    if (cols.every((c) => c === '')) continue;
    const obj: Record<string, string> = {};
    headers.forEach((h, idx) => {
      obj[h] = (cols[idx] ?? '').trim();
    });
    records.push(obj);
  }
  return records;
}

export const RANK_BAND_CSV_TEMPLATE =
  '\uFEFF' +
  [
    'province,year,score,count,cumulativeRank',
    'SN,2026,650,121,2889',
    'SN,2026,640,189,4447',
    'SN,2026,630,215,6305',
    'SN,2026,620,236,8456',
    'SN,2026,610,283,11106',
    'SN,2026,600,97,14174',
    'SN,2025,650,79,2629',
    'SN,2025,640,117,3788',
    'SN,2025,630,173,5221',
    'SN,2025,620,190,6979',
    'SN,2025,600,232,11374',
    'HN,2026,650,167,3131',
    'HN,2026,640,255,5091',
    'HN,2026,630,280,7526',
    'HN,2026,620,322,10621',
    'HN,2025,650,117,2208',
    'HN,2025,640,170,3787',
    'HN,2025,630,218,5842',
    'HN,2025,620,291,8598',
  ].join('\r\n');

export const MAJOR_GROUP_CSV_TEMPLATE =
  '\uFEFF' +
  [
    'province,batchType,universityCode,universityName,universityTiers,city,provinceLocation,cityTier,postgradRate,disciplineGrade,groupCode,groupName,subjectReq,currentYear,currentPlanCount,lastYear,lastMinScore,lastMinRank,lastPlanCount,lastMajors,currentMajors,tuition,oldGaokaoRefRank',
    'SN,本科普通批,10701,西安电子科技大学,211|双一流|行业特色,西安,陕西,新一线,24.5,A+,102组,电子信息与计算机核心组,物理+化学,2027,180,2026,627,5850,175,计算机科学与技术|电子信息工程|通信工程|人工智能,计算机科学与技术|电子信息工程|通信工程|人工智能|微电子科学与工程,6600,5800',
    'HN,本科普通批,10533,中南大学,985|211|双一流,长沙,湖南,新一线,27.0,A,107组,湘雅临床与口腔医学组,物理+化学+生物,2027,160,2026,637,5750,155,临床医学|口腔医学|基础医学,临床医学|口腔医学|临床医学（5+3一体化）,7800,',
  ].join('\r\n');

export const MAJOR_DETAIL_CSV_TEMPLATE =
  '\uFEFF' +
  [
    'province,batchType,universityCode,universityName,universityTiers,city,cityTier,postgradRate,groupCode,groupName,subjectReq,majorCode,majorName,category,planCount,tuition,minScore2026,minRank2026,minScore2025,minRank2025',
    'SN,本科普通批,10034,中央财经大学,211|双一流,北京,一线,24.0,101组,金融精算财税组,物理不限,020301K,金融学,金融学类,12,5000,644,3750,641,3600',
    'SN,本科普通批,10034,中央财经大学,211|双一流,北京,一线,24.0,101组,金融精算财税组,物理不限,020201K,财政学,财政学类,10,5000,641,4250,638,4050',
    'HN,本科普通批,10053,中国政法大学,211|双一流,北京,一线,25.6,102组,法学与知识产权组,物理不限,030101K,法学,法学类,20,5000,645,4050,639,3920',
  ].join('\r\n');
