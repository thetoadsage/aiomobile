import { describe,expect,it } from 'vitest';
import { describeStream,matchMedia } from '../src/lib/streamMedia';
import { mediaFiles } from './monitoring-fixtures';

describe('stream media',()=>{
  it('keeps the release episode number and separates the episode name from tags',()=>{
    expect(describeStream('The.Simpsons.S01E01.Dude.Wheres.My.Ranch.2160p.BluRay.REMUX.HEVC.DTS-HD.MA.mkv')).toEqual({
      title:'The Simpsons',episode:'S01E01 · Dude Wheres My Ranch',specs:'2160p · BluRay · REMUX · HEVC · DTS-HD MA'
    });
    expect(describeStream('Show_Name.2x03.WEB-DL.mkv').episode).toBe('S02E03');
    expect(describeStream('Show.S01E02E03.1080p.mkv').episode).toBe('S01E02E03');
  });
  it('preserves ambiguous filenames and distinguishes a movie year from a numeric title',()=>{
    expect(describeStream('1917.2019.1080p.mkv').title).toBe('1917 (2019)');
    expect(describeStream('Episode.25.mkv').title).toBe('Episode.25.mkv');
    expect(describeStream().title).toBe('Unnamed stream');
  });
  it('rejects mismatches, duplicate records and incomplete pages',()=>{
    const file=mediaFiles.items[0];
    const size=file.size!;
    expect(matchMedia(mediaFiles,file.file,size)).toBe(file);
    expect(matchMedia(mediaFiles,file.file,size+1)).toBeUndefined();
    expect(matchMedia(mediaFiles,'other.mkv',size)).toBeUndefined();
    for(const page of [{...mediaFiles,total:2},{...mediaFiles,capped:true},{total:2,capped:false,items:[file,file]}])
      expect(matchMedia(page,file.file,size)).toBeUndefined();
  });
  it('uses probe tracks ahead of filename guesses and ignores incompatible episode titles',()=>{
    const metadata={...mediaFiles.items[0],nzbName:'Series.S02E01.Pilot.1080p'};
    const result=describeStream('Series.S02E02.1080p.x264.mkv',metadata);
    expect(result.episode).toBe('S02E02');
    expect(result.specs).toBe('2160p · HEVC · DV / HDR10 · TrueHD 5.1');
    expect(describeStream('abc123.mkv',metadata).episode).toBe('S02E01 · Pilot');
    expect(describeStream('abc123.mkv',{...metadata,nzbName:null,title:'Embedded title'}).title).toBe('Embedded title');
  });
});
