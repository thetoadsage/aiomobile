import { ApiError, request, requestIfSupported } from './client';
import type { LibraryFilter, LibrarySnapshot, LibraryStatus } from './monitoringTypes';

export const libraryLabels = {
  available: 'Available', degraded: 'Degraded', failed: 'Failed',
  queued: 'Queued', inspecting: 'Inspecting', streaming: 'Streaming', active: 'Active',
} satisfies Record<LibraryFilter, string>;

const legacyFilters: LibraryStatus[] = ['available','degraded','failed','queued','inspecting','streaming'];
const engineFilters: LibraryFilter[] = ['available','degraded','failed','queued','active'];
export const libraryFilters = (engine: boolean) => engine ? engineFilters : legacyFilters;

function enginePath(legacyQuery: string) {
  const params = new URLSearchParams(legacyQuery);
  const status = params.get('statuses');
  params.delete('statuses');
  params.set('kind','usenet');
  if (status) params.set('states',status === 'available' ? 'ready' : ['inspecting','streaming'].includes(status) ? 'active' : status);
  return `/engine/library?${params}`;
}

export function createLibraryLoader() {
  let preferLegacy = false;
  return async (base: string, path: string, signal?: AbortSignal): Promise<LibrarySnapshot> => {
    const query = path.split('?')[1] ?? '';
    const params = new URLSearchParams(query);
    if (params.get('statuses') === 'active') params.set('statuses','inspecting,streaming');
    const legacyPath = `/usenet/library?${params}`;
    const candidates = preferLegacy ? [legacyPath,enginePath(query)] : [enginePath(query),legacyPath];
    for (const candidate of candidates) {
      const data = await requestIfSupported<LibrarySnapshot>(base,candidate,signal);
      if (data) {
        preferLegacy = !data.engine;
        return data;
      }
    }
    throw new ApiError('This AIOStreams version does not expose the Usenet library.',404);
  };
}

export async function loadLibraryCounts(base: string, path: string, signal?: AbortSignal) {
  const engine = path.endsWith('engine');
  const controller = new AbortController();
  const batchSignal = signal ? AbortSignal.any([signal,controller.signal]) : controller.signal;
  try {
    return await Promise.all(libraryFilters(engine).map(async status => {
      const query = `limit=1&statuses=${status}`;
      const { total, entries } = await request<LibrarySnapshot>(base,engine ? enginePath(query) : `/usenet/library?${query}`,batchSignal);
      const expected = status === 'active' ? ['inspecting','streaming'] : [status];
      if (!Number.isSafeInteger(total) || entries.some(entry => !expected.includes(entry.status))) {
        throw new ApiError('AIOStreams returned incompatible library status counts.');
      }
      return { status, total };
    }));
  } finally {
    controller.abort();
  }
}
