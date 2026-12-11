import {parseSubtitles,serializeSubtitles,transcriptText} from './carbon-video-subtitles.mjs';
import {listUserMedia,saveUserMedia} from './user-media-store.mjs';
import {subtitleLanguage} from './subtitle-index.mjs';
export function topicAssetUrl(value,base=location.href){const url=new URL(value,base);if(url.origin!==location.origin||!url.pathname.startsWith('/assets/'))throw Error('Use a same-site topic asset.');return url.href;}
export async function savedTopicTranscript(topicId,language,sourceId){
 const records=(await listUserMedia(topicId)).filter(r=>r.kind==='stt'&&r.language===language&&r.sourceId===sourceId).sort((a,b)=>b.version-a.version);
 const record=records[0];if(!record)return null;return {text:record.text||record.cues?.map(c=>c.text).join('\n\n')||await record.blob.text(),cues:record.cues||[],language:record.language,timing:record.timing};
}
export async function loadTopicFolderSubtitles(point,language){
 const candidate=point?.subtitlesIndex || (point?.mediaFolder?point.mediaFolder.replace(/\/$/,'')+'/subtitles.json':`/assets/topics/${encodeURIComponent(point?.id||'')}/subtitles.json`);
 const url=topicAssetUrl(candidate);const response=await fetch(url);
 if(response.status===404){
  for(const lg of [...new Set([subtitleLanguage(language),'en'])])for(const name of [`srt-${lg}.srt`,`${lg}.srt`]){
   const subtitle=topicAssetUrl(name,url),file=await fetch(subtitle);if(file.status===404)continue;if(!file.ok)throw Error('Subtitle file could not load');const cues=parseSubtitles(await file.text());return {cues,text:transcriptText(cues),language:lg};
  }
  return null;
 }
 if(!response.ok)throw Error('Subtitle index could not load');
 const index=await response.json(),languages=index.languages||{},wanted=subtitleLanguage(language);
 const selected=languages[wanted]||languages.en||Object.values(languages)[0];if(!selected)return null;
 const source=topicAssetUrl(selected.srt||selected.src||selected.filename,url);if(!/\.(srt|vtt)$/i.test(new URL(source).pathname))throw Error('Invalid subtitle file');
 const file=await fetch(source);if(!file.ok)throw Error('Subtitle file could not load');const cues=parseSubtitles(await file.text());
 return {cues,text:transcriptText(cues),language:selected.language||Object.entries(languages).find(([,v])=>v===selected)?.[0]||wanted};
}
export async function saveTopicTranscription({topicId,language,sourceId,text,cues=[],provider}){
 const timing=cues.length?'provider-timestamps':'untimed';
 const document={version:1,topicId,language,sourceId,text,cues,timing,provider,savedAt:new Date().toISOString()};
 const blob=new Blob([JSON.stringify(document,null,2)],{type:'application/json'});
 const saved=await saveUserMedia({topicId,language,kind:'stt',blob,cues,sourceId,timing,text,filename:'transcription.json'});
 if(cues.length)await saveUserMedia({topicId,language,kind:'stt-srt',blob:new Blob([serializeSubtitles(cues)],{type:'text/plain'}),sourceId,timing,filename:'subtitles.srt',restore:false});
 return {...document,saved:Boolean(saved)};
}
