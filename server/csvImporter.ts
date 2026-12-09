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
    'SN,2026,650,185,1980',
    'SN,2026,640,240,4120',
    'SN,2026,630,310,6950',
    'SN,2026,620,380,10420',
    'SN,2026,610,450,14580',
    'SN,2026,600,520,19450',
    'HN,2026,640,260,3800',
    'HN,2026,620,410,9800',
    'HN,2026,600,580,18600',
  ].join('\r\n');

export const MAJOR_GROUP_CSV_TEMPLATE =
  '\uFEFF' +
  [
    'province,batchType,universityCode,universityName,universityTiers,city,provinceLocation,cityTier,postgradRate,disciplineGrade,groupCode,groupName,subjectReq,currentYear,currentPlanCount,lastYear,lastMinScore,lastMinRank,lastPlanCount,lastMajors,currentMajors,tuition,oldGaokaoRefRank',
    'SN,本科普通批,10701,西安电子科技大学,211|双一流|行业特色,西安,陕西,新一线,24.5,A+,102组,电子信息与计算机核心组,物理+化学,2027,180,2026,624,9100,175,计算机科学与技术|电子信息工程|通信工程|人工智能,计算机科学与技术|电子信息工程|通信工程|人工智能|微电子科学与工程,6600,8800',
    'HN,本科普通批,10533,中南大学,985|211|双一流,长沙,湖南,新一线,27.0,A,105组,湘雅临床与理工交叉组,物理+化学+生物,2027,120,2026,629,7600,115,临床医学|口腔医学|生物医学工程,临床医学|口腔医学|生物医学工程|基础医学,7800,',
  ].join('\r\n');
