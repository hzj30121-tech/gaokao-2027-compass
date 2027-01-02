/**
 * 零外部依赖的纯 TypeScript .xlsx (OOXML) 轻量编解码器
 * - 同时兼容浏览器（GitHub Pages 纯静态模式）与 Node.js 22+（Express / Vitest）
 * - 支持 Microsoft Excel / WPS / Google Sheets / LibreOffice 导出的标准 .xlsx 文件
 * - 自动识别并跳过中文 Excel 常见的首行合并大标题，按列字母（A..ZZ）精准对齐稀疏列
 */

export interface ParsedXlsxResult {
  sheetName: string;
  sheetNames: string[];
  rows: Record<string, string>[];
  skippedTitleRow?: string;
}

const textDecoder = new TextDecoder('utf-8');
const textEncoder = new TextEncoder();

function readUint16LE(view: Uint8Array, offset: number): number {
  return view[offset] | (view[offset + 1] << 8);
}

function readUint32LE(view: Uint8Array, offset: number): number {
  return (
    (view[offset] |
      (view[offset + 1] << 8) |
      (view[offset + 2] << 16) |
      (view[offset + 3] << 24)) >>>
    0
  );
}

function writeUint16LE(buf: Uint8Array, offset: number, val: number): void {
  buf[offset] = val & 0xff;
  buf[offset + 1] = (val >>> 8) & 0xff;
}

function writeUint32LE(buf: Uint8Array, offset: number, val: number): void {
  buf[offset] = val & 0xff;
  buf[offset + 1] = (val >>> 8) & 0xff;
  buf[offset + 2] = (val >>> 16) & 0xff;
  buf[offset + 3] = (val >>> 24) & 0xff;
}

// IEEE 802.3 CRC-32 表（用于生成合规 .xlsx ZIP 包）
const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(data: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < data.length; i++) {
    crc = CRC32_TABLE[(crc ^ data[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

async function inflateRaw(compressed: Uint8Array): Promise<Uint8Array> {
  if (typeof DecompressionStream !== 'undefined') {
    const stream = new DecompressionStream('deflate-raw');
    const writer = stream.writable.getWriter();
    // 拷贝成独立 ArrayBuffer 避免 SharedArrayBuffer / TS BufferSource 类型冲突
    const copy = new Uint8Array(compressed.byteLength);
    copy.set(compressed);
    writer.write(copy).catch(() => {});
    writer.close().catch(() => {});

    const reader = stream.readable.getReader();
    const chunks: Uint8Array[] = [];
    let totalLen = 0;
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      if (value) {
        chunks.push(value);
        totalLen += value.byteLength;
      }
    }
    const merged = new Uint8Array(totalLen);
    let offset = 0;
    for (const chunk of chunks) {
      merged.set(chunk, offset);
      offset += chunk.byteLength;
    }
    return merged;
  }
  throw new Error('当前运行环境不支持 deflate-raw 解压，请改用新版浏览器或将表格另存为 CSV 导入。');
}

async function unzipEntries(bytes: Uint8Array): Promise<Map<string, Uint8Array>> {
  // 检测旧版 BIFF8 .xls 二进制格式
  if (
    bytes.length >= 4 &&
    bytes[0] === 0xd0 &&
    bytes[1] === 0xcf &&
    bytes[2] === 0x11 &&
    bytes[3] === 0xe0
  ) {
    throw new Error(
      '检测到旧版 .xls 二进制格式，请在 Excel / WPS 中点击「另存为 .xlsx（Excel 工作簿）」或「CSV UTF-8」后重新上传。',
    );
  }

  // 查找 End of Central Directory (PK\x05\x06)
  const minEocd = Math.max(0, bytes.length - 65557);
  let eocdOffset = -1;
  for (let i = bytes.length - 22; i >= minEocd; i--) {
    if (
      bytes[i] === 0x50 &&
      bytes[i + 1] === 0x4b &&
      bytes[i + 2] === 0x05 &&
      bytes[i + 3] === 0x06
    ) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) {
    throw new Error('无法识别的 Excel 文件结构：请确认上传的是标准 .xlsx 文件（非加密或损坏文件）。');
  }

  const totalEntries = readUint16LE(bytes, eocdOffset + 10);
  const cdOffset = readUint32LE(bytes, eocdOffset + 16);
  const files = new Map<string, Uint8Array>();

  let pos = cdOffset;
  for (let idx = 0; idx < totalEntries; idx++) {
    if (
      pos + 46 > bytes.length ||
      bytes[pos] !== 0x50 ||
      bytes[pos + 1] !== 0x4b ||
      bytes[pos + 2] !== 0x01 ||
      bytes[pos + 3] !== 0x02
    ) {
      break;
    }
    const method = readUint16LE(bytes, pos + 10);
    const compSize = readUint32LE(bytes, pos + 20);
    const nameLen = readUint16LE(bytes, pos + 28);
    const extraLen = readUint16LE(bytes, pos + 30);
    const commentLen = readUint16LE(bytes, pos + 32);
    const localHeaderOffset = readUint32LE(bytes, pos + 42);

    const name = textDecoder.decode(bytes.subarray(pos + 46, pos + 46 + nameLen));
    pos += 46 + nameLen + extraLen + commentLen;

    if (name.endsWith('/')) continue;
    if (localHeaderOffset + 30 > bytes.length) continue;

    const localNameLen = readUint16LE(bytes, localHeaderOffset + 26);
    const localExtraLen = readUint16LE(bytes, localHeaderOffset + 28);
    const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
    const rawSlice = bytes.subarray(dataStart, dataStart + compSize);

    if (method === 0) {
      files.set(name, rawSlice);
    } else if (method === 8) {
      files.set(name, await inflateRaw(rawSlice));
    }
  }

  return files;
}

function decodeXmlEntities(input: string): string {
  return input
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10)))
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&');
}

function escapeXml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function colLettersToIndex(letters: string): number {
  let idx = 0;
  for (let i = 0; i < letters.length; i++) {
    idx = idx * 26 + (letters.charCodeAt(i) - 64);
  }
  return idx - 1;
}

function colIndexToLetters(index: number): string {
  let n = index + 1;
  let out = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    out = String.fromCharCode(65 + rem) + out;
    n = Math.floor((n - 1) / 26);
  }
  return out;
}

function parseSharedStrings(xml: string): string[] {
  const result: string[] = [];
  const siRegex = /<si\b[^>]*>([\s\S]*?)<\/si>/g;
  let siMatch: RegExpExecArray | null;
  while ((siMatch = siRegex.exec(xml)) !== null) {
    const siBody = siMatch[1];
    const tRegex = /<t\b[^>]*>([\s\S]*?)<\/t>/g;
    let tMatch: RegExpExecArray | null;
    let combined = '';
    while ((tMatch = tRegex.exec(siBody)) !== null) {
      combined += decodeXmlEntities(tMatch[1]);
    }
    result.push(combined);
  }
  return result;
}

function resolveSheetTargets(files: Map<string, Uint8Array>): Array<{ name: string; path: string }> {
  const wbBytes = files.get('xl/workbook.xml');
  const relsBytes = files.get('xl/_rels/workbook.xml.rels');
  if (!wbBytes) {
    return [{ name: 'Sheet1', path: 'xl/worksheets/sheet1.xml' }];
  }

  const wbXml = textDecoder.decode(wbBytes);
  const relMap = new Map<string, string>();
  if (relsBytes) {
    const relsXml = textDecoder.decode(relsBytes);
    const relRegex = /<Relationship\b[^>]*>/g;
    let m: RegExpExecArray | null;
    while ((m = relRegex.exec(relsXml)) !== null) {
      const tag = m[0];
      const id = /Id="([^"]+)"/.exec(tag)?.[1];
      const target = /Target="([^"]+)"/.exec(tag)?.[1];
      if (id && target) {
        const cleanTarget = target.replace(/^\/+/, '');
        relMap.set(id, cleanTarget.startsWith('xl/') ? cleanTarget : `xl/${cleanTarget}`);
      }
    }
  }

  const sheets: Array<{ name: string; path: string }> = [];
  const sheetRegex = /<sheet\b[^>]*>/g;
  let sm: RegExpExecArray | null;
  while ((sm = sheetRegex.exec(wbXml)) !== null) {
    const tag = sm[0];
    const name = decodeXmlEntities(/name="([^"]+)"/.exec(tag)?.[1] ?? `Sheet${sheets.length + 1}`);
    const rId = /r:id="([^"]+)"/.exec(tag)?.[1];
    const resolved = (rId && relMap.get(rId)) || `xl/worksheets/sheet${sheets.length + 1}.xml`;
    sheets.push({ name, path: resolved });
  }

  return sheets.length > 0 ? sheets : [{ name: 'Sheet1', path: 'xl/worksheets/sheet1.xml' }];
}

function parseWorksheetMatrix(sheetXml: string, sharedStrings: string[]): string[][] {
  const matrix: string[][] = [];
  const rowRegex = /<row\b[^>]*>([\s\S]*?)<\/row>/g;
  let rowMatch: RegExpExecArray | null;

  while ((rowMatch = rowRegex.exec(sheetXml)) !== null) {
    const rowBody = rowMatch[1];
    const cells: string[] = [];
    const cellRegex = /<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g;
    let cellMatch: RegExpExecArray | null;
    let fallbackCol = 0;

    while ((cellMatch = cellRegex.exec(rowBody)) !== null) {
      const attrs = cellMatch[1] ?? '';
      const inner = cellMatch[2] ?? '';
      const refAttr = /\br="([A-Z]+)\d+"/.exec(attrs)?.[1];
      const colIdx = refAttr ? colLettersToIndex(refAttr) : fallbackCol;
      fallbackCol = colIdx + 1;

      const cellType = /\bt="([^"]+)"/.exec(attrs)?.[1] ?? 'n';
      let value = '';

      if (cellType === 'inlineStr') {
        const tRegex = /<t\b[^>]*>([\s\S]*?)<\/t>/g;
        let tm: RegExpExecArray | null;
        while ((tm = tRegex.exec(inner)) !== null) {
          value += decodeXmlEntities(tm[1]);
        }
      } else {
        const vRaw = /<v\b[^>]*>([\s\S]*?)<\/v>/.exec(inner)?.[1] ?? '';
        if (cellType === 's') {
          const sIdx = Number(vRaw);
          value = Number.isInteger(sIdx) ? (sharedStrings[sIdx] ?? '') : '';
        } else if (cellType === 'b') {
          value = vRaw === '1' ? 'TRUE' : 'FALSE';
        } else {
          value = decodeXmlEntities(vRaw);
        }
      }

      cells[colIdx] = value.trim();
    }

    if (cells.some((c) => (c ?? '').trim() !== '')) {
      matrix.push(cells.map((c) => c ?? ''));
    }
  }

  return matrix;
}

/**
 * 解析 .xlsx 二进制内容为 Record<string, string>[]，与 parseDelimitedTable 输出格式 100% 一致
 */
export async function parseXlsxToRecords(
  input: ArrayBuffer | Uint8Array,
  preferredSheetIndex = 0,
): Promise<ParsedXlsxResult> {
  const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
  const files = await unzipEntries(bytes);
  const sheets = resolveSheetTargets(files);
  const targetIdx = Math.min(Math.max(0, preferredSheetIndex), sheets.length - 1);
  const targetSheet = sheets[targetIdx];

  const sheetBytes =
    files.get(targetSheet.path) ??
    files.get('xl/worksheets/sheet1.xml') ??
    Array.from(files.entries()).find(([k]) => /^xl\/worksheets\/sheet\d+\.xml$/i.test(k))?.[1];

  if (!sheetBytes) {
    throw new Error('Excel 工作簿中未找到有效的工作表数据。');
  }

  const ssBytes = files.get('xl/sharedStrings.xml');
  const sharedStrings = ssBytes ? parseSharedStrings(textDecoder.decode(ssBytes)) : [];
  const matrix = parseWorksheetMatrix(textDecoder.decode(sheetBytes), sharedStrings);

  if (matrix.length < 2) {
    return {
      sheetName: targetSheet.name,
      sheetNames: sheets.map((s) => s.name),
      rows: [],
    };
  }

  // 自动识别并跳过政务/考试院 Excel 常见的多行合并大标题与填报说明（如第1行标题、第2行长段说明、第3行才是真表头）
  let headerRowIdx = 0;
  let skippedTitleRow: string | undefined;
  const maxProbe = Math.min(matrix.length - 1, 10);
  for (let i = 0; i < maxProbe; i++) {
    const nonEmpty = matrix[i].filter((c) => c.trim() !== '');
    if (nonEmpty.length >= 3) {
      headerRowIdx = i;
      break;
    }
    if (!skippedTitleRow && nonEmpty.length > 0) {
      skippedTitleRow = nonEmpty[0];
    }
  }

  const headers = matrix[headerRowIdx].map((h) => h.replace(/^\uFEFF/, '').trim());
  const rows: Record<string, string>[] = [];

  for (let r = headerRowIdx + 1; r < matrix.length; r++) {
    const cols = matrix[r];
    if (cols.every((c) => (c ?? '').trim() === '')) continue;
    const obj: Record<string, string> = {};
    headers.forEach((h, idx) => {
      if (!h) return;
      obj[h] = (cols[idx] ?? '').trim();
    });
    rows.push(obj);
  }

  return {
    sheetName: targetSheet.name,
    sheetNames: sheets.map((s) => s.name),
    rows,
    skippedTitleRow,
  };
}

/**
 * 将多个文件打包为无压缩标准 ZIP（Store 模式 + IEEE CRC-32），供生成浏览器可直下的 .xlsx 模板
 */
function buildStoredZip(entries: Array<{ name: string; data: Uint8Array }>): Uint8Array {
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBytes = textEncoder.encode(entry.name);
    const data = entry.data;
    const crc = crc32(data);

    const localHeader = new Uint8Array(30 + nameBytes.length);
    writeUint32LE(localHeader, 0, 0x04034b50);
    writeUint16LE(localHeader, 4, 20);
    writeUint16LE(localHeader, 6, 0x0800); // UTF-8 filename flag
    writeUint16LE(localHeader, 8, 0); // Store
    writeUint16LE(localHeader, 10, 0);
    writeUint16LE(localHeader, 12, 0);
    writeUint32LE(localHeader, 14, crc);
    writeUint32LE(localHeader, 18, data.length);
    writeUint32LE(localHeader, 22, data.length);
    writeUint16LE(localHeader, 26, nameBytes.length);
    writeUint16LE(localHeader, 28, 0);
    localHeader.set(nameBytes, 30);

    localParts.push(localHeader, data);

    const cdHeader = new Uint8Array(46 + nameBytes.length);
    writeUint32LE(cdHeader, 0, 0x02014b50);
    writeUint16LE(cdHeader, 4, 20);
    writeUint16LE(cdHeader, 6, 20);
    writeUint16LE(cdHeader, 8, 0x0800);
    writeUint16LE(cdHeader, 10, 0);
    writeUint16LE(cdHeader, 12, 0);
    writeUint16LE(cdHeader, 14, 0);
    writeUint32LE(cdHeader, 16, crc);
    writeUint32LE(cdHeader, 20, data.length);
    writeUint32LE(cdHeader, 24, data.length);
    writeUint16LE(cdHeader, 28, nameBytes.length);
    writeUint16LE(cdHeader, 30, 0);
    writeUint16LE(cdHeader, 32, 0);
    writeUint16LE(cdHeader, 34, 0);
    writeUint16LE(cdHeader, 36, 0);
    writeUint32LE(cdHeader, 38, 0);
    writeUint32LE(cdHeader, 42, offset);
    cdHeader.set(nameBytes, 46);

    centralParts.push(cdHeader);
    offset += localHeader.length + data.length;
  }

  const cdSize = centralParts.reduce((acc, p) => acc + p.length, 0);
  const eocd = new Uint8Array(22);
  writeUint32LE(eocd, 0, 0x06054b50);
  writeUint16LE(eocd, 4, 0);
  writeUint16LE(eocd, 6, 0);
  writeUint16LE(eocd, 8, entries.length);
  writeUint16LE(eocd, 10, entries.length);
  writeUint32LE(eocd, 12, cdSize);
  writeUint32LE(eocd, 16, offset);
  writeUint16LE(eocd, 20, 0);

  const totalSize = offset + cdSize + eocd.length;
  const out = new Uint8Array(totalSize);
  let cursor = 0;
  for (const p of localParts) {
    out.set(p, cursor);
    cursor += p.length;
  }
  for (const p of centralParts) {
    out.set(p, cursor);
    cursor += p.length;
  }
  out.set(eocd, cursor);
  return out;
}

/**
 * 生成标准 .xlsx 文件字节流（Windows Excel / WPS 直接双击无乱码打开）
 */
export function buildXlsxUint8Array(
  sheetName: string,
  headers: string[],
  rows: Array<Array<string | number>>,
): Uint8Array {
  const safeSheetName = escapeXml(sheetName.replace(/[\\/?*[\]:]/g, '').slice(0, 31) || 'Sheet1');
  const allRows: Array<Array<string | number>> = [headers, ...rows];

  const sheetRowsXml = allRows
    .map((cells, rIdx) => {
      const rowNum = rIdx + 1;
      const cellsXml = cells
        .map((val, cIdx) => {
          const ref = `${colIndexToLetters(cIdx)}${rowNum}`;
          if (typeof val === 'number' && Number.isFinite(val)) {
            return `<c r="${ref}" t="n"><v>${val}</v></c>`;
          }
          const str = String(val ?? '');
          return `<c r="${ref}" t="inlineStr"><is><t>${escapeXml(str)}</t></is></c>`;
        })
        .join('');
      return `<row r="${rowNum}">${cellsXml}</row>`;
    })
    .join('');

  const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
</Types>`;

  const rootRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`;

  const workbookXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>
    <sheet name="${safeSheetName}" sheetId="1" r:id="rId1"/>
  </sheets>
</workbook>`;

  const workbookRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
</Relationships>`;

  const sheetXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <sheetData>${sheetRowsXml}</sheetData>
</worksheet>`;

  return buildStoredZip([
    { name: '[Content_Types].xml', data: textEncoder.encode(contentTypesXml) },
    { name: '_rels/.rels', data: textEncoder.encode(rootRelsXml) },
    { name: 'xl/workbook.xml', data: textEncoder.encode(workbookXml) },
    { name: 'xl/_rels/workbook.xml.rels', data: textEncoder.encode(workbookRelsXml) },
    { name: 'xl/worksheets/sheet1.xml', data: textEncoder.encode(sheetXml) },
  ]);
}
