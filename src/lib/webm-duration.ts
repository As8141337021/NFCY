type Element = { id: number; start: number; end: number; unknownLength: boolean };

function vint(file: Buffer, offset: number, end: number, keepMarker = false) {
  const first = file[offset];
  let marker = 0x80;
  let width = 1;
  while (marker && !(first & marker)) {
    marker >>= 1;
    width++;
  }
  if (!marker || offset + width > end || (keepMarker && width > 4)) throw new Error('Invalid EBML integer');
  let value = BigInt(keepMarker ? first : first & (marker - 1));
  for (let i = 1; i < width; i++) value = (value << 8n) | BigInt(file[offset + i]);
  return { width, value, unknownLength: !keepMarker && value === (1n << BigInt(width * 7)) - 1n };
}

function* elements(file: Buffer, offset: number, end: number): Generator<Element> {
  let count = 0;
  while (offset < end) {
    if (++count > 40000) throw new Error('Too many WebM elements');
    const id = vint(file, offset, end, true);
    const size = vint(file, offset + id.width, end);
    const start = offset + id.width + size.width;
    if (!size.unknownLength && size.value > BigInt(end - start)) throw new Error('Invalid EBML element length');
    offset = size.unknownLength ? end : start + Number(size.value);
    yield { id: Number(id.value), start, end: offset, unknownLength: size.unknownLength };
  }
}

function uint(file: Buffer, element: Element): number {
  const width = element.end - element.start;
  if (width < 1 || width > 6) throw new Error('Invalid WebM integer');
  return file.readUIntBE(element.start, width);
}

/** Reads the WebM segment duration and checks it against actual block timestamps. */
export function webmDuration(file: Buffer): number | null {
  if (file.length < 4 || file.readUInt32BE(0) !== 0x1a45dfa3) return null;
  try {
    const root = [...elements(file, 0, file.length)];
    const header = root[0];
    const docType = [...elements(file, header.start, header.end)].find((element) => element.id === 0x4282);
    const segments = root.filter((element) => element.id === 0x18538067);
    if (!docType || file.toString('ascii', docType.start, docType.end) !== 'webm' || segments.length !== 1) return null;

    const children = [...elements(file, segments[0].start, segments[0].end)];
    if (children.some((element) => element.unknownLength)) return null;
    const info = children.find((element) => element.id === 0x1549a966);
    const tracks = children.find((element) => element.id === 0x1654ae6b);
    if (!info || !tracks) return null;

    const timing = [...elements(file, info.start, info.end)];
    const scaleElement = timing.find((element) => element.id === 0x2ad7b1);
    const scale = scaleElement ? uint(file, scaleElement) : 1000000;
    const duration = timing.find((element) => element.id === 0x4489);
    const length = duration ? duration.end - duration.start : 0;
    const ticks = duration && (length === 4 ? file.readFloatBE(duration.start)
      : length === 8 ? file.readDoubleBE(duration.start) : NaN);
    if (!scale || !ticks || !Number.isFinite(ticks) || ticks <= 0) return null;

    const videoTracks = new Set<number>();
    for (const track of elements(file, tracks.start, tracks.end)) {
      if (track.id !== 0xae) continue;
      const fields = [...elements(file, track.start, track.end)];
      const type = fields.find((field) => field.id === 0x83);
      if (!type || uint(file, type) !== 1) continue;
      const number = fields.find((field) => field.id === 0xd7);
      const codec = fields.find((field) => field.id === 0x86);
      if (!number || !codec || !['V_VP8', 'V_VP9', 'V_AV1'].includes(file.toString('ascii', codec.start, codec.end))) return null;
      videoTracks.add(uint(file, number));
    }
    if (!videoTracks.size) return null;

    let lastTick = 0;
    let foundFrame = false;
    for (const cluster of children.filter((element) => element.id === 0x1f43b675)) {
      const fields = [...elements(file, cluster.start, cluster.end)];
      const timestamp = fields.find((field) => field.id === 0xe7);
      if (!timestamp) return null;
      const base = uint(file, timestamp);
      for (const field of fields) {
        const group = field.id === 0xa0 ? [...elements(file, field.start, field.end)] : [];
        const block = field.id === 0xa3 ? field : group.find((item) => item.id === 0xa1);
        if (!block) continue;
        const track = vint(file, block.start, block.end);
        const offset = block.start + track.width;
        if (offset + 3 >= block.end) return null;
        if (!videoTracks.has(Number(track.value))) continue;
        foundFrame = true;
        const blockDuration = group.find((item) => item.id === 0x9b);
        lastTick = Math.max(lastTick, base + file.readInt16BE(offset) + (blockDuration ? uint(file, blockDuration) : 0));
      }
    }
    return foundFrame ? Math.max(ticks, lastTick) * scale / 1e9 : null;
  } catch {
    return null;
  }
}
