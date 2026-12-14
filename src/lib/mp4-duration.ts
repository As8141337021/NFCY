type Box = { type: string; start: number; end: number };

function boxes(file: Buffer, start: number, end: number): Box[] {
  const result: Box[] = [];
  while (start < end) {
    if (end - start < 8 || result.length >= 4096) throw new Error('Invalid MP4 container');
    let size = file.readUInt32BE(start);
    const type = file.toString('ascii', start + 4, start + 8);
    let header = 8;
    if (size === 1) {
      if (end - start < 16) throw new Error('Invalid MP4 box header');
      size = Number(file.readBigUInt64BE(start + 8));
      header = 16;
    } else if (size === 0) {
      size = end - start;
    }
    if (!Number.isSafeInteger(size) || size < header || size > end - start) {
      throw new Error('Invalid MP4 box size');
    }
    result.push({ type, start: start + header, end: start + size });
    start += size;
  }
  return result;
}

function child(file: Buffer, parent: Box, type: string): Box | undefined {
  return boxes(file, parent.start, parent.end).find((box) => box.type === type);
}

function timing(file: Buffer, box: Box): { scale: number; duration: number } {
  const version = file[box.start];
  if ((version !== 0 && version !== 1) || box.end - box.start < (version === 1 ? 32 : 20)) {
    throw new Error('Invalid MP4 timing');
  }
  const offset = box.start + (version === 1 ? 20 : 12);
  const scale = file.readUInt32BE(offset);
  const duration = version === 1 ? Number(file.readBigUInt64BE(offset + 4)) : file.readUInt32BE(offset + 4);
  if (!scale || !Number.isSafeInteger(duration)) throw new Error('Invalid MP4 duration');
  return { scale, duration };
}

function sampleTime(file: Buffer, box: Box): number {
  if (box.end - box.start < 8) throw new Error('Invalid MP4 sample timing');
  const count = file.readUInt32BE(box.start + 4);
  if (!count || count > (box.end - box.start - 8) / 8) throw new Error('Invalid MP4 sample count');
  let duration = 0;
  for (let offset = box.start + 8; offset < box.start + 8 + count * 8; offset += 8) {
    duration += file.readUInt32BE(offset) * file.readUInt32BE(offset + 4);
    if (!Number.isSafeInteger(duration)) throw new Error('Invalid MP4 sample duration');
  }
  return duration;
}

/** Reads MP4 movie and track timings without running an external video process. */
export function inspectMp4(file: Buffer):
  | { seconds: number; hevc: boolean }
  | { issue: 'codec' | 'fragmented' }
  | null {
  try {
    const root = boxes(file, 0, file.length);
    const movie = root.find((box) => box.type === 'moov');
    if (root[0]?.type !== 'ftyp' || !movie || !root.some((box) => box.type === 'mdat')) return null;
    if (root.some((box) => box.type === 'moof') || child(file, movie, 'mvex')) return { issue: 'fragmented' };
    const header = child(file, movie, 'mvhd');
    if (!header) return null;
    const movieTime = timing(file, header);
    const tracks = boxes(file, movie.start, movie.end).filter((box) => box.type === 'trak');
    if (!tracks.length || tracks.length > 8) return null;
    const quickTime = root[0].end - root[0].start >= 8 && file.toString('ascii', root[0].start, root[0].start + 4) === 'qt  ';
    let hasVideo = false;
    let hevc = false;
    let seconds = movieTime.duration / movieTime.scale;
    for (const track of tracks) {
      const media = child(file, track, 'mdia');
      if (!media) return null;
      const handler = child(file, media, 'hdlr');
      if (!handler || handler.end - handler.start < 12) return null;
      const kind = file.toString('ascii', handler.start + 8, handler.start + 12);
      if (kind !== 'vide' && kind !== 'soun') continue;
      const mediaHeader = child(file, media, 'mdhd');
      const mediaInfo = child(file, media, 'minf');
      const table = mediaInfo && child(file, mediaInfo, 'stbl');
      const samples = table && child(file, table, 'stts');
      const formats = table && child(file, table, 'stsd');
      if (!mediaHeader || !samples || !formats || formats.end - formats.start < 8) return null;
      if (kind === 'vide') {
        const codecs = boxes(file, formats.start + 8, formats.end);
        if (!codecs.length) return null;
        if (codecs.some((codec) => !['avc1', 'avc3', 'hvc1', 'hev1'].includes(codec.type))) return { issue: 'codec' };
        hevc ||= codecs.some((codec) => codec.type === 'hvc1' || codec.type === 'hev1');
        hasVideo = true;
      }
      if (kind === 'soun' && quickTime) {
        const codecs = boxes(file, formats.start + 8, formats.end);
        if (!codecs.length || codecs.some((codec) => codec.type !== 'mp4a')) return { issue: 'codec' };
      }
      const trackTime = timing(file, mediaHeader);
      const rawSeconds = Math.max(trackTime.duration, sampleTime(file, samples)) / trackTime.scale;
      // AAC priming/padding can extend raw audio slightly beyond the movie timeline.
      seconds = Math.max(seconds, kind === 'soun' && rawSeconds <= seconds + 0.05 ? seconds : rawSeconds);
    }
    return hasVideo && seconds > 0 ? { seconds, hevc } : null;
  } catch {
    return null;
  }
}
