export const MAX_INTRO_SECONDS = 30;
export const MAX_INTRO_MB = 35;
export const MAX_INTRO_BYTES = MAX_INTRO_MB * 1024 * 1024;
export const INTRO_CHUNK_BYTES = 3 * 1024 * 1024;
export const MAX_INTRO_CHUNKS = Math.ceil(MAX_INTRO_BYTES / INTRO_CHUNK_BYTES);
export const INTRO_FORMAT_HINT = 'MP4 or MOV (H.264 or H.265), or WebM';
