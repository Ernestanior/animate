/**
 * Minimal ZIP file creation utility for Cloudflare Workers
 * Based on ZIP file format specification
 */

interface ZipEntry {
  filename: string;
  content: Uint8Array;
  timestamp: Date;
}

/**
 * Create a ZIP archive from multiple files
 * This is a minimal implementation that works in Cloudflare Workers
 */
export function createZipArchive(entries: ZipEntry[]): Uint8Array {
  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const centralDirectory: Uint8Array[] = [];
  let offset = 0;

  // Process each file entry
  for (const entry of entries) {
    const filenameBytes = encoder.encode(entry.filename);
    const content = entry.content;
    const crc32 = calculateCRC32(content);
    const timestamp = dosDateTime(entry.timestamp);

    // Local file header
    const localHeader = new Uint8Array(30 + filenameBytes.length);
    const localView = new DataView(localHeader.buffer);

    localView.setUint32(0, 0x04034b50, true); // Local file header signature
    localView.setUint16(4, 20, true); // Version needed to extract (2.0)
    localView.setUint16(6, 0, true); // General purpose bit flag
    localView.setUint16(8, 0, true); // Compression method (0 = no compression)
    localView.setUint32(10, timestamp, true); // Last mod file time and date
    localView.setUint32(14, crc32, true); // CRC-32
    localView.setUint32(18, content.length, true); // Compressed size
    localView.setUint32(22, content.length, true); // Uncompressed size
    localView.setUint16(26, filenameBytes.length, true); // File name length
    localView.setUint16(28, 0, true); // Extra field length

    localHeader.set(filenameBytes, 30);

    chunks.push(localHeader);
    chunks.push(content);

    // Central directory header
    const centralHeader = new Uint8Array(46 + filenameBytes.length);
    const centralView = new DataView(centralHeader.buffer);

    centralView.setUint32(0, 0x02014b50, true); // Central directory signature
    centralView.setUint16(4, 20, true); // Version made by
    centralView.setUint16(6, 20, true); // Version needed to extract
    centralView.setUint16(8, 0, true); // General purpose bit flag
    centralView.setUint16(10, 0, true); // Compression method
    centralView.setUint32(12, timestamp, true); // Last mod file time and date
    centralView.setUint32(16, crc32, true); // CRC-32
    centralView.setUint32(20, content.length, true); // Compressed size
    centralView.setUint32(24, content.length, true); // Uncompressed size
    centralView.setUint16(28, filenameBytes.length, true); // File name length
    centralView.setUint16(30, 0, true); // Extra field length
    centralView.setUint16(32, 0, true); // File comment length
    centralView.setUint16(34, 0, true); // Disk number start
    centralView.setUint16(36, 0, true); // Internal file attributes
    centralView.setUint32(38, 0, true); // External file attributes
    centralView.setUint32(42, offset, true); // Relative offset of local header

    centralHeader.set(filenameBytes, 46);

    centralDirectory.push(centralHeader);

    offset += localHeader.length + content.length;
  }

  // Calculate central directory size
  const centralDirSize = centralDirectory.reduce((sum, cd) => sum + cd.length, 0);

  // End of central directory record
  const endRecord = new Uint8Array(22);
  const endView = new DataView(endRecord.buffer);

  endView.setUint32(0, 0x06054b50, true); // End of central dir signature
  endView.setUint16(4, 0, true); // Number of this disk
  endView.setUint16(6, 0, true); // Disk where central directory starts
  endView.setUint16(8, entries.length, true); // Number of central directory records on this disk
  endView.setUint16(10, entries.length, true); // Total number of central directory records
  endView.setUint32(12, centralDirSize, true); // Size of central directory
  endView.setUint32(16, offset, true); // Offset of start of central directory
  endView.setUint16(20, 0, true); // ZIP file comment length

  // Combine all parts
  const totalSize = offset + centralDirSize + endRecord.length;
  const zipData = new Uint8Array(totalSize);
  let position = 0;

  // Copy local file headers and content
  for (const chunk of chunks) {
    zipData.set(chunk, position);
    position += chunk.length;
  }

  // Copy central directory
  for (const cd of centralDirectory) {
    zipData.set(cd, position);
    position += cd.length;
  }

  // Copy end record
  zipData.set(endRecord, position);

  return zipData;
}

/**
 * Calculate CRC32 checksum
 */
function calculateCRC32(data: Uint8Array): number {
  let crc = 0xffffffff;
  const table = makeCRC32Table();

  for (let i = 0; i < data.length; i++) {
    crc = (crc >>> 8) ^ table[(crc ^ data[i]) & 0xff];
  }

  return (crc ^ 0xffffffff) >>> 0;
}

/**
 * Generate CRC32 lookup table
 */
function makeCRC32Table(): Uint32Array {
  const table = new Uint32Array(256);

  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let j = 0; j < 8; j++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c;
  }

  return table;
}

/**
 * Convert JavaScript Date to DOS date/time format
 */
function dosDateTime(date: Date): number {
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const hours = date.getHours();
  const minutes = date.getMinutes();
  const seconds = Math.floor(date.getSeconds() / 2);

  const dosDate = ((year - 1980) << 9) | (month << 5) | day;
  const dosTime = (hours << 11) | (minutes << 5) | seconds;

  return (dosDate << 16) | dosTime;
}
