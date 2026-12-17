import type { MediaFile, MediaPage } from '../api/monitoringTypes';

export const basename = (name: string) => name.split(/[\\/]/).pop() || '';
export function matchMedia(page: MediaPage<MediaFile>, name: string, size: number) {
  if (size <= 0 || !name || page.capped || page.total !== page.items.length) return;
  const matches = page.items.filter(row => basename(row.file) === name && row.size === size);
  return matches.length === 1 ? matches[0] : undefined;
}

const clean = (text: string) => text.replace(/[._]+/g,' ').replace(/^[\s[(\]-]+|[\s)\]-]+$/g,'').replace(/\s+/g,' ');
const resolution = /\b(4320|2160|1440|1080|720|576|480)[pi]\b/i;
const technical = /\b(?:4320p|2160p|1440p|1080[pi]|720p|576p|480p|UHD|Blu[ -]?Ray|BDRip|WEB[ -]?(?:DL|Rip)|HDTV|REMUX|HDR(?:10)?|DV|HEVC|AVC|[xh] ?26[45]|DTS|DDP|Atmos|AAC|EAC3|TrueHD|REPACK|PROPER|MULTI|AMZN|NF|DSNP)\b/i;
function parseRelease(raw: string) {
  const text = basename(raw).replace(/\.(mkv|mp4|m4v|avi|ts|mov|webm|nzb)$/i,'').replace(/[._]/g,' ');
  const episode = /\b(?:S(\d{1,2})[ -]*E(\d{1,3})|(\d{1,2})x(\d{1,3}))((?:-?E\d{1,3})*)\b/i.exec(text);
  if (episode) {
    const series = clean(text.slice(0,episode.index));
    const code = 'S'+(episode[1] || episode[3]).padStart(2,'0')+'E'+(episode[2] || episode[4]).padStart(2,'0')+episode[5].toUpperCase();
    const subtitle = clean(text.slice(episode.index+episode[0].length).split(technical)[0]);
    return {title:series, code, subtitle};
  }
  const prefix = text.split(technical)[0];
  const year = /\b(?:19|20)\d{2}\b(?!.*\b(?:19|20)\d{2}\b)/.exec(prefix);
  const title = year && clean(prefix.slice(0,year.index));
  if (title) return {title: title+' ('+year[0]+')'};
  if (prefix !== text) return {title:clean(prefix)};
}

const codecs: Record<string,string> = {h264:'H.264',h265:'HEVC',eac3:'E-AC-3',ac3:'AC-3',truehd:'TrueHD'};
function codec(value?:string) {
  const key = value?.toLowerCase();
  if (!key) return;
  return Object.hasOwn(codecs,key) ? codecs[key] : value?.toUpperCase();

}

export function describeStream(filename?: string, media?: MediaFile) {
  const file = basename(filename || '');
  const parsed = parseRelease(file);
  const release = media?.nzbName ? parseRelease(media.nzbName) : undefined;
  const embedded = media?.title?.trim();
  const tagged = embedded ? parseRelease(embedded) : undefined;
  const main = parsed?.code ? parsed : release?.code ? release : tagged?.code ? tagged : parsed || release || tagged;
  const title = main?.title || (main?.code ? release?.title : undefined) || embedded || file || 'Unnamed stream';
  const subtitle = main?.subtitle || [release, tagged].find(item => item?.code && item.code === main?.code && item.subtitle)?.subtitle;
  const episode = [main?.code,subtitle].filter(Boolean).join(' · ');
  const tracks = media?.info.tracks || [];
  const primary = (type:'video'|'audio') => tracks.find(t=>t.type===type && t.default) || tracks.find(t=>t.type===type && !t.commentary);
  const video = primary('video'), audio = primary('audio');
  const raw = [file,media?.nzbName].join(' ').replace(/_/g,' ');
  const source = /\bBlu[ .-]?Ray\b/i.test(raw) ? 'BluRay' : /\bWEB[ .-]?DL\b/i.test(raw) ? 'WEB-DL' : /\bWEBRip\b/i.test(raw) ? 'WEBRip' : '';
  const height = video?.height ? (video.width===3840 ? '2160p' : video.width===1920 ? '1080p' : video.height+'p') : raw.match(resolution)?.[0].toLowerCase();
  const videoCodec = codec(video?.codec) || (/\b(?:HEVC|[xh][ .]?265)\b/i.test(raw) ? 'HEVC' : /\b(?:AVC|[xh][ .]?264)\b/i.test(raw) ? 'H.264' : '');
  const hdr = video?.hdr?.join(' / ') || (video?.dvProfile != null ? 'Dolby Vision' : video?.hdr10Plus ? 'HDR10+' : video?.colorTransfer==='smpte2084' ? 'HDR10' : '');
  const audioCodec = audio?.profile?.match(/^DTS-HD (?:MA|HRA)$/i)?.[0] || codec(audio?.codec) || raw.match(/\b(?:DTS-HD[ .]MA|DTS|TrueHD|AAC|EAC3)\b/i)?.[0].replace('.',' ');
  const sound = [audioCodec,audio?.channelLayout || (audio?.channels ? audio.channels+'ch' : '')].filter(Boolean).join(' ');
  const specs = [height,source,/\bREMUX\b/i.test(raw) && 'REMUX',videoCodec,hdr,sound].filter(Boolean).join(' · ');
  return {title,episode,specs};
}
