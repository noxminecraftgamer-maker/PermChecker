import type { FileInspectionMeta, LocalFileFlag } from '../types';

const MAX_HASH_BYTES = 150 * 1024 * 1024; // 150 MB client-side cap
const MAX_TEXT_PREVIEW_BYTES = 20000;
const MAX_ZIP_ENTRIES_RETURNED = 80;

const DOCUMENT_OR_MEDIA_EXTENSIONS = new Set([
  'pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'txt', 'csv', 'rtf',
  'jpg', 'jpeg', 'png', 'gif', 'webp', 'svg', 'bmp', 'mp3', 'wav', 'mp4', 'mov', 'avi',
]);

const HIGH_RISK_EXTENSIONS = new Set([
  'exe', 'scr', 'pif', 'com', 'bat', 'cmd', 'vbs', 'vbe', 'js', 'jse', 'wsf',
  'wsh', 'ps1', 'hta', 'lnk', 'reg', 'inf', 'jar', 'msi', 'msp',
]);

const MACRO_OFFICE_EXTENSIONS = new Set(['docm', 'xlsm', 'pptm', 'dotm', 'xltm']);

const ARCHIVE_OR_PACKAGE_EXTENSIONS = new Set([
  'zip', 'apk', 'aab', 'xpi', 'crx', 'jar', 'docx', 'xlsx', 'pptx', 'docm', 'xlsm', 'pptm', 'odt', 'epub',
]);

const TEXT_EXTENSIONS = new Set([
  'xml', 'plist', 'json', 'txt', 'log', 'ini', 'cfg', 'conf', 'md', 'csv',
  'bat', 'cmd', 'sh', 'ps1', 'vbs', 'js', 'mjs', 'py', 'reg', 'manifest', 'gradle', 'info',
]);

interface MagicSignature {
  label: string;
  family: 'executable' | 'archive' | 'pdf' | 'image' | 'audio' | 'video' | 'gzip' | 'rar' | '7z' | 'sqlite' | 'script_or_text';
  match: (bytes: Uint8Array) => boolean;
}

const MAGIC_SIGNATURES: MagicSignature[] = [
  {
    label: 'Windows Executable (PE / EXE / DLL)',
    family: 'executable',
    match: (b) => b.length >= 2 && b[0] === 0x4d && b[1] === 0x5a,
  },
  {
    label: 'Linux Executable (ELF)',
    family: 'executable',
    match: (b) => b.length >= 4 && b[0] === 0x7f && b[1] === 0x45 && b[2] === 0x4c && b[3] === 0x46,
  },
  {
    label: 'macOS Binary (Mach-O)',
    family: 'executable',
    match: (b) =>
      b.length >= 4 &&
      ((b[0] === 0xfe && b[1] === 0xed && b[2] === 0xfa && (b[3] === 0xce || b[3] === 0xcf)) ||
        (b[0] === 0xcf && b[1] === 0xfa && b[2] === 0xed && b[3] === 0xfe) ||
        (b[0] === 0xce && b[1] === 0xfa && b[2] === 0xed && b[3] === 0xfe) ||
        (b[0] === 0xca && b[1] === 0xfe && b[2] === 0xba && b[3] === 0xbe)),
  },
  {
    label: 'PDF Document',
    family: 'pdf',
    match: (b) => b.length >= 5 && b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46 && b[4] === 0x2d,
  },
  {
    label: 'ZIP Archive / Package (ZIP, APK, DOCX, JAR)',
    family: 'archive',
    match: (b) =>
      b.length >= 4 &&
      b[0] === 0x50 &&
      b[1] === 0x4b &&
      ((b[2] === 0x03 && b[3] === 0x04) || (b[2] === 0x05 && b[3] === 0x06) || (b[2] === 0x07 && b[3] === 0x08)),
  },
  {
    label: 'RAR Archive',
    family: 'rar',
    match: (b) => b.length >= 4 && b[0] === 0x52 && b[1] === 0x61 && b[2] === 0x72 && b[3] === 0x21,
  },
  {
    label: '7-Zip Archive',
    family: '7z',
    match: (b) =>
      b.length >= 6 &&
      b[0] === 0x37 && b[1] === 0x7a && b[2] === 0xbc && b[3] === 0xaf && b[4] === 0x27 && b[5] === 0x1c,
  },
  {
    label: 'GZIP Compressed File',
    family: 'gzip',
    match: (b) => b.length >= 2 && b[0] === 0x1f && b[1] === 0x8b,
  },
  {
    label: 'PNG Image',
    family: 'image',
    match: (b) =>
      b.length >= 8 &&
      b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 &&
      b[4] === 0x0d && b[5] === 0x0a && b[6] === 0x1a && b[7] === 0x0a,
  },
  {
    label: 'JPEG Image',
    family: 'image',
    match: (b) => b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  },
  {
    label: 'GIF Image',
    family: 'image',
    match: (b) => b.length >= 4 && b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x38,
  },
  {
    label: 'SQLite Database',
    family: 'sqlite',
    match: (b) =>
      b.length >= 16 &&
      new TextDecoder('ascii').decode(b.slice(0, 15)) === 'SQLite format 3',
  },
  {
    label: 'Shell Script (shebang)',
    family: 'executable',
    match: (b) => b.length >= 2 && b[0] === 0x23 && b[1] === 0x21,
  },
];

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0').toUpperCase())
    .join(' ');
}

function getExtension(filename: string): string {
  const parts = filename.toLowerCase().split('.');
  if (parts.length < 2) return '';
  return parts[parts.length - 1] ?? '';
}

function detectDoubleExtension(filename: string): boolean {
  const parts = filename.toLowerCase().split('.');
  if (parts.length < 3) return false;
  const lastExt = parts[parts.length - 1];
  const prevExt = parts[parts.length - 2];
  return (
    DOCUMENT_OR_MEDIA_EXTENSIONS.has(prevExt) &&
    (HIGH_RISK_EXTENSIONS.has(lastExt) || lastExt === 'apk' || lastExt === 'dmg' || lastExt === 'iso' || lastExt === 'zip')
  );
}

function looksLikeText(bytes: Uint8Array): boolean {
  if (bytes.length === 0) return false;
  const sample = bytes.slice(0, 512);
  let nonPrintable = 0;
  for (let i = 0; i < sample.length; i++) {
    const c = sample[i];
    if (c === 0) return false;
    if (c < 9 || (c > 13 && c < 32)) nonPrintable++;
  }
  return nonPrintable / sample.length < 0.05;
}

function parseZipCentralDirectory(buffer: ArrayBuffer): { entries: string[]; totalEntries: number } {
  const view = new DataView(buffer);
  const length = view.byteLength;
  if (length < 22) return { entries: [], totalEntries: 0 };

  const searchStart = Math.max(0, length - 65557);
  let eocdOffset = -1;
  for (let i = length - 22; i >= searchStart; i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) return { entries: [], totalEntries: 0 };

  const totalEntries = view.getUint16(eocdOffset + 10, true);
  const centralDirOffset = view.getUint32(eocdOffset + 16, true);
  const decoder = new TextDecoder('utf-8', { fatal: false });
  const entries: string[] = [];

  let offset = centralDirOffset;
  let parsed = 0;
  while (offset + 46 <= length && parsed < totalEntries && parsed < 500) {
    if (view.getUint32(offset, true) !== 0x02014b50) break;
    const nameLen = view.getUint16(offset + 28, true);
    const extraLen = view.getUint16(offset + 30, true);
    const commentLen = view.getUint16(offset + 32, true);
    const nameStart = offset + 46;
    if (nameStart + nameLen > length) break;
    const name = decoder.decode(new Uint8Array(buffer, nameStart, nameLen));
    if (entries.length < MAX_ZIP_ENTRIES_RETURNED) {
      entries.push(name);
    }
    offset = nameStart + nameLen + extraLen + commentLen;
    parsed++;
  }

  return { entries, totalEntries };
}

async function computeSha256(file: File): Promise<string> {
  if (file.size > MAX_HASH_BYTES || typeof crypto === 'undefined' || !crypto.subtle) {
    return '';
  }
  const buffer = await file.arrayBuffer();
  const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function inspectFileLocally(file: File): Promise<FileInspectionMeta> {
  const extension = getExtension(file.name);
  const headerSlice = new Uint8Array(await file.slice(0, 32).arrayBuffer());
  const magicHex = bytesToHex(headerSlice.slice(0, 12));
  const matched = MAGIC_SIGNATURES.find((sig) => sig.match(headerSlice));
  const isTextSample = !matched && looksLikeText(new Uint8Array(await file.slice(0, 1024).arrayBuffer()));

  const detectedFormat = matched
    ? matched.label
    : isTextSample
      ? 'Plain text / configuration / script'
      : 'Unrecognized binary format';

  const isDoubleExtension = detectDoubleExtension(file.name);

  let isExtensionMismatch = false;
  if (matched) {
    if (DOCUMENT_OR_MEDIA_EXTENSIONS.has(extension) && matched.family === 'executable') {
      isExtensionMismatch = true;
    } else if (extension === 'pdf' && matched.family !== 'pdf') {
      isExtensionMismatch = true;
    } else if (['jpg', 'jpeg', 'png', 'gif'].includes(extension) && matched.family !== 'image') {
      isExtensionMismatch = true;
    } else if (extension === 'zip' && matched.family !== 'archive') {
      isExtensionMismatch = true;
    } else if (['exe', 'dll', 'msi'].includes(extension) && matched.family !== 'executable') {
      // MSI uses OLE Compound File (D0 CF 11 E0), so skip MSI mismatch warning
      if (extension !== 'msi') {
        isExtensionMismatch = true;
      }
    }
  }

  let zipEntries: string[] = [];
  let totalZipEntries = 0;
  if (
    (matched?.family === 'archive' || ARCHIVE_OR_PACKAGE_EXTENSIONS.has(extension)) &&
    file.size <= 80 * 1024 * 1024
  ) {
    const buffer = await file.arrayBuffer();
    const parsed = parseZipCentralDirectory(buffer);
    zipEntries = parsed.entries;
    totalZipEntries = parsed.totalEntries;
  }

  let textPreview = '';
  if (TEXT_EXTENSIONS.has(extension) || isTextSample) {
    textPreview = (await file.slice(0, MAX_TEXT_PREVIEW_BYTES).text()).trim();
  }

  const sha256 = await computeSha256(file);

  const localFlags: LocalFileFlag[] = [];

  if (isDoubleExtension) {
    localFlags.push({
      id: 'double-ext',
      indicator: 'Disguised double extension',
      severity: 'high',
      plainExplanation: `The filename "${file.name}" looks like a harmless document or photo first, but actually ends in ".${extension}", which can run code or install an app.`,
      whatToCheck: 'Do not open this file unless you explicitly requested a program from a trusted publisher.',
    });
  }

  if (isExtensionMismatch) {
    localFlags.push({
      id: 'magic-mismatch',
      indicator: 'File contents do not match its extension',
      severity: 'high',
      plainExplanation: `The file is named ".${extension}", but its real opening bytes identify it as: ${detectedFormat}.`,
      whatToCheck: 'Treat renamed files as a strong red flag — confirm where it came from before opening.',
    });
  }

  if (HIGH_RISK_EXTENSIONS.has(extension)) {
    localFlags.push({
      id: 'exec-ext',
      indicator: `Runs code or scripts (.${extension})`,
      severity: 'high',
      plainExplanation: `Files ending in ".${extension}" execute instructions directly on your computer or alter system settings.`,
      whatToCheck: 'Verify the sender and publisher signature, and scan it with your built-in antivirus before opening.',
    });
  }

  if (extension === 'apk') {
    localFlags.push({
      id: 'sideload-apk',
      indicator: 'Sideloaded Android installer (.apk)',
      severity: 'medium',
      plainExplanation: 'APK files install apps directly outside the official app store, bypassing automatic store safety screening.',
      whatToCheck: 'Only install APKs downloaded directly from the developer’s official website and check its requested permissions first.',
    });
  }

  if (MACRO_OFFICE_EXTENSIONS.has(extension) || zipEntries.some((e) => e.toLowerCase().includes('vbaproject.bin'))) {
    localFlags.push({
      id: 'office-macro',
      indicator: 'Contains Office macros',
      severity: 'high',
      plainExplanation: 'This document can run embedded scripts when opened if you click "Enable Content" or "Enable Editing".',
      whatToCheck: 'Keep macros disabled unless you know the exact person who created this file and expected automation.',
    });
  }

  if (zipEntries.some((e) => e.includes('../') || e.includes('..\\'))) {
    localFlags.push({
      id: 'path-traversal',
      indicator: 'Suspicious archive folder paths',
      severity: 'high',
      plainExplanation: 'One or more archived filenames contain "../", which can attempt to write files outside the folder you extract to.',
      whatToCheck: 'Do not extract this archive without scanning it with up-to-date security software.',
    });
  }

  const nestedExecutables = zipEntries.filter((entry) => {
    const ext = getExtension(entry);
    return HIGH_RISK_EXTENSIONS.has(ext);
  });
  if (nestedExecutables.length > 0 && extension !== 'apk' && extension !== 'jar') {
    localFlags.push({
      id: 'nested-exec',
      indicator: 'Executable or script inside archive',
      severity: 'medium',
      plainExplanation: `Found ${nestedExecutables.length} runnable file(s) inside this archive (e.g. ${nestedExecutables.slice(0, 3).join(', ')}).`,
      whatToCheck: 'Make sure you expected a runnable program inside this download, not just documents or images.',
    });
  }

  if (extension === 'crx' || extension === 'xpi' || zipEntries.some((e) => e.toLowerCase() === 'manifest.json')) {
    localFlags.push({
      id: 'ext-manifest',
      indicator: 'Contains a browser extension manifest',
      severity: 'low',
      plainExplanation: 'This package includes a manifest.json file describing permissions a browser extension or web app wants.',
      whatToCheck: 'Review which websites it can read and modify before adding it to your browser.',
    });
  }

  if (localFlags.length === 0) {
    localFlags.push({
      id: 'header-consistent',
      indicator: 'Filename and header look consistent',
      severity: 'low',
      plainExplanation: `No obvious spoofing tricks or risky double extensions were found in the file header (${detectedFormat}).`,
      whatToCheck: 'Header checks cannot detect hidden malware inside normal-looking files — always trust the source too.',
    });
  }

  return {
    name: file.name,
    sizeBytes: file.size,
    mimeType: file.type || 'unknown',
    extension,
    sha256,
    magicHex,
    detectedFormat,
    isDoubleExtension,
    isExtensionMismatch,
    zipEntries,
    totalZipEntries,
    textPreview,
    localFlags,
  };
}
