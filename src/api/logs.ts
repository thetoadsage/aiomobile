import { ApiError, endpoint } from './client';
import type { LogQuery } from './logTypes';
import { logQuery, safeLogLine } from '../lib/logs';
export function logExportUrl(base: string, filters: LogQuery, format: 'log' | 'json') {
  return `${endpoint(base,'/logs/export')}?${logQuery(filters)}&format=${format}`;
}
// Use the upstream export payload, optionally masking its lines before downloading. Neither format is a JSON array.
export async function downloadLogs(base: string, filters: LogQuery, format: 'log' | 'json', signal: AbortSignal, redact = true) {
  const response=await fetch(logExportUrl(base,filters,format),{credentials:'include',cache:'no-store',signal:AbortSignal.any([signal,AbortSignal.timeout(60000)])});
  if([401,403].includes(response.status) || response.redirected && new URL(response.url).pathname==='/login') throw new ApiError('Sign in to AIOStreams to export logs.',response.status===403 ? 403 : 401);
  if(!response.ok || !response.headers.get('content-type')?.match(/text\/plain|application\/x-ndjson/)) throw new ApiError('Unable to export logs. Check the connection and API route.',response.status);
  const reader=response.body?.getReader(); if(!reader) throw new ApiError('The export response was empty.');
  const blob = await buildLogExport(reader, format, redact);
  const url=URL.createObjectURL(blob); const link=document.createElement('a');link.href=url;link.download=`aiostreams-${redact ? "redacted" : "raw"}-${new Date().toISOString().replace(/[:.]/g,'-')}.${format}`;link.click();setTimeout(()=>URL.revokeObjectURL(url),60000);
}

// Decode incrementally. Only the unfinished line crosses read boundaries,
// including when a multi-byte character or sensitive header spans chunks.
export async function buildLogExport(reader: ReadableStreamDefaultReader<Uint8Array>, format: 'log'|'json', redact = true) {
  const decoder = new TextDecoder();
  const parts: Blob[] = [];
  let output = '';
  let size = 0;
  let pending: string[] = [];
  function consume(text: string) {
    let start = 0;
    for (let end = text.indexOf('\n'); end !== -1; end = text.indexOf('\n', start)) {
      pending.push(text.slice(start,end));
      output += safeLogLine(pending.join('')) + '\n';
      pending = [];
      if (output.length >= 65536) {
        parts.push(new Blob([output]));
        output = '';
      }
      start = end + 1;
    }
    if (start < text.length) pending.push(text.slice(start));
  }
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 20 * 1024 * 1024) {
        await reader.cancel();
        throw new ApiError('Export exceeds the mobile 20 MB limit. Narrow the filters and try again.');
      }
      if (redact) consume(decoder.decode(value,{stream:true}));
      else parts.push(new Blob([new Uint8Array(value)]));
    }
    consume(decoder.decode());
    if (pending.length) output += safeLogLine(pending.join(''));
    return new Blob([...parts,output],{type:format==='json' ? 'application/x-ndjson' : 'text/plain'});
  } finally {
    reader.releaseLock();
  }
}
