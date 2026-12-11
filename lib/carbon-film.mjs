import {CARBON_FILM_CHAPTERS,CARBON_FILM_DURATION} from '../data/carbon-film-chapters.mjs';
export {CARBON_FILM_CHAPTERS,CARBON_FILM_DURATION};
export const CARBON_FILM_ROOT='assets/topics/carbon-history/film-v002/';
export const filmChapter=topic=>CARBON_FILM_CHAPTERS.find(c=>c.topicId===(typeof topic==='string'?topic:topic?.id));
export const filmChapterAt=time=>CARBON_FILM_CHAPTERS.find(c=>time>=c.start&&time<c.end);
export const filmSource=(portrait=false)=>CARBON_FILM_ROOT+'carbon-history-film-'+(portrait?'9-16':'16-9')+'-no-tts-V002.mp4';
let manifest;
export function loadFilmManifest(){return manifest ||= fetch('/'+CARBON_FILM_ROOT+'manifest.json').then(r=>{if(!r.ok)throw Error('Film manifest unavailable');return r.json();});}
export function cropFilmCues(cues,start,end){return cues.filter(c=>Math.min(c.end,end)-Math.max(c.start,start)>.05).map(c=>({...c,start:Math.max(c.start,start),end:Math.min(c.end,end)}));}
export async function filmTranscript(topic,language,{full=false}={}){
  const chapter=filmChapter(topic);if(!chapter)return null;
  const film=await loadFilmManifest(),meta=film.languages[language],record=full?meta:meta?.chapters[topic.id];
  if(!record)return null;
  const response=await fetch('/'+(full?meta.cuesJson:record.cues));if(!response.ok)throw Error('Film captions unavailable');
  const source=await response.json(),cues=full?source:source.map(c=>({...c,start:c.start+chapter.start,end:c.end+chapter.start}));
  const text=cues.map(c=>c.text).join('\n\n');
  return {cues,text,language,recordedAudio:{id:'carbon-film-'+(full?'all':chapter.id)+'-'+language,format:'mp3',url:'/'+(full?meta.audio:record.audio),language,sourceText:text}};
}
