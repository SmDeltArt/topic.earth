const aliases={ch:'zh',chi:'zh',zho:'zh',sp:'es',gr:'el',ge:'de',eng:'en',fra:'fr',fre:'fr',deu:'de',ger:'de',nld:'nl',dut:'nl',ara:'ar',rus:'ru',hin:'hi'};
export const subtitleLanguage=value=>aliases[String(value||'').toLowerCase()]||String(value||'').toLowerCase();
export function subtitleFileInfo(filename){
 const name=String(filename).split(/[\\/]/).pop();if(!/\.(srt|vtt)$/i.test(name))return null;
 const stem=name.replace(/\.(srt|vtt)$/i,'').replace(/[-_]v\d+$/i,'');
 const code=stem.match(/(?:^|[-_])(?:srt|str|captions?|subtitles?)[-_]([a-z]{2,3})(?:$|[-_])/i)?.[1]||stem.match(/(?:^|[-_])([a-z]{2,3})$/i)?.[1];
 if(!code)return null;return {filename:name,language:subtitleLanguage(code),format:name.split('.').pop().toLowerCase(),version:+(name.match(/[-_]v(\d+)/i)?.[1]||1)};
}
export function indexSubtitleFiles(files){
 const map={};for(const file of files){const item=subtitleFileInfo(file);if(!item)continue;const previous=map[item.language];if(!previous||item.version>previous.version||item.version===previous.version&&item.format==='srt'&&previous.format!=='srt')map[item.language]=item;}
 return map;
}
