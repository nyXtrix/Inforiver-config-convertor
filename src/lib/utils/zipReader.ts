const endOfCentralDirectorySignature = 0x06054b50;
const centralDirectorySignature = 0x02014b50;
const localFileHeaderSignature = 0x04034b50;
const endOfCentralDirectoryMinSize = 22;
const maxCommentSize = 0xffff;

export class ZipFormatError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ZipFormatError';
  }
}

export interface ZipEntry {
  name: string;
  method: number;
  compressedSize: number;
  localHeaderOffset: number;
}

async function readRange(file: Blob, start: number, end: number) {
  return new DataView(await file.slice(start, end).arrayBuffer());
}

/** Lists entries from the central directory without reading the whole archive into memory. */
export async function listZipEntries(file: Blob): Promise<ZipEntry[]> {
  const tailStart = Math.max(0, file.size - endOfCentralDirectoryMinSize - maxCommentSize);
  const tail = await readRange(file, tailStart, file.size);

  let eocd = -1;
  for (let i = tail.byteLength - endOfCentralDirectoryMinSize; i >= 0; i--) {
    if (tail.getUint32(i, true) === endOfCentralDirectorySignature) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new ZipFormatError('End of central directory not found.');

  const entryCount = tail.getUint16(eocd + 10, true);
  const directorySize = tail.getUint32(eocd + 12, true);
  const directoryOffset = tail.getUint32(eocd + 16, true);
  if (entryCount === 0xffff || directoryOffset === 0xffffffff) throw new ZipFormatError('ZIP64 archives are not supported.');

  const directory = await readRange(file, directoryOffset, directoryOffset + directorySize);
  const decoder = new TextDecoder();
  const entries: ZipEntry[] = [];
  let offset = 0;

  for (let i = 0; i < entryCount; i++) {
    if (directory.getUint32(offset, true) !== centralDirectorySignature) throw new ZipFormatError('Invalid central directory entry.');
    const nameLength = directory.getUint16(offset + 28, true);
    const extraLength = directory.getUint16(offset + 30, true);
    const commentLength = directory.getUint16(offset + 32, true);
    const nameBytes = new Uint8Array(directory.buffer, directory.byteOffset + offset + 46, nameLength);
    entries.push({
      name: decoder.decode(nameBytes),
      method: directory.getUint16(offset + 10, true),
      compressedSize: directory.getUint32(offset + 20, true),
      localHeaderOffset: directory.getUint32(offset + 42, true),
    });
    offset += 46 + nameLength + extraLength + commentLength;
  }

  return entries;
}

/** Reads one entry as bytes. Supports stored (0) and deflate (8) entries. */
export async function readZipEntry(file: Blob, entry: ZipEntry): Promise<Uint8Array> {
  const header = await readRange(file, entry.localHeaderOffset, entry.localHeaderOffset + 30);
  if (header.getUint32(0, true) !== localFileHeaderSignature) throw new ZipFormatError(`Invalid local header for ${entry.name}.`);
  const dataStart = entry.localHeaderOffset + 30 + header.getUint16(26, true) + header.getUint16(28, true);
  const data = file.slice(dataStart, dataStart + entry.compressedSize);

  if (entry.method === 0) return new Uint8Array(await data.arrayBuffer());
  if (entry.method !== 8) throw new ZipFormatError(`Unsupported compression method ${entry.method} for ${entry.name}.`);

  const stream = data.stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}
