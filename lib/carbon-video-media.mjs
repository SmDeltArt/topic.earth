import {parseSubtitles,serializeSubtitles,transcriptText} from './carbon-video-subtitles.mjs';
import {loadCarbonCatalog,selectCarbonMedia,preferredAsset} from './carbon-media-catalog.mjs';
import {Settings} from './settings.js?v=local-colour-picker-20261012';
import {filmChapter,filmSource,loadFilmManifest,CARBON_FILM_DURATION,filmTranscript} from './carbon-film.mjs';
import {loadTopicFolderSubtitles,savedTopicTranscript} from './topic-subtitles.mjs';
import {LanguageManager} from './language.js?v=topic-earth-meteo-draft-20260531';
import {CarbonRecordedNarration} from './carbon-recorded-narration.mjs';
export function renderCarbonVideoMedia(point){
  return '<button type="button" class="carbon-read-icon" data-carbon-read title="Read / Translate captions or topic" aria-label="Read / Translate captions or topic">▤</button>'+(filmChapter(point)?'<button type="button" class="carbon-read-icon" data-carbon-film-all title="Watch full film" aria-label="Watch full film" aria-pressed="false">▶</button>':'');
}
export class CarbonVideoMedia{
  constructor(container,video,options={}){
    this.video=video;this.options=options;this.root=container.querySelector('[data-carbon-read]');this.all=container.querySelector('[data-carbon-film-all]');this.voice=container.querySelector('[data-carbon-narration]');
    this.chapter=filmChapter(options.point);this.cues=[];this.language='en';this.listeners=[];this.captionToken=0;
    this.listen(this.root,'click',()=>{void this.openTranscript();});
    this.listen(this.voice,'change',()=>{Settings.set({carbonNarrationEnabled:this.voice.checked});this.narrator?.setEnabled(this.voice.checked);if(this.audioFallback)this.video.muted=!this.voice.checked;});
    this.listen(this.all,'click',()=>{this.watchAll=!this.watchAll;this.all.setAttribute('aria-pressed',String(this.watchAll));this.all.title=this.watchAll?'Return to chapter':'Watch full film';this.all.setAttribute('aria-label',this.all.title);this.setBounds();this.ready=this.loadFilmCaptions().then(()=>{if(!this.disposed){void video.play().catch(()=>{});queueMicrotask(()=>{void this.openTranscript(true);});}}).catch(()=>{});});
    this.listen(video,'loadedmetadata',()=>this.seekStart());
    this.listen(video,'play',()=>{globalThis.ttsManager?.stop?.();if(this.segmentEnded){this.segmentEnded=false;this.seekStart();}});
    this.listen(video,'timeupdate',()=>this.checkEnd());
    this.listen(video,'playing',()=>this.startFrames());this.listen(video,'pause',()=>this.stopFrames());
    this.listen(video,'seeking',()=>{if(this.chapter&&!this.watchAll&&this.start!==undefined){if(video.currentTime<this.start-.05)video.currentTime=this.start;if(video.currentTime>this.end+.05)video.currentTime=this.end;}});
    this.ready=this.initialize().catch(()=>{if(this.root)this.root.title='Read / Translate topic · captions unavailable';});
    void this.ready.then(()=>this.openTranscript(true));
  }
  async openTranscript(refresh=false){
    await this.ready;if(this.disposed)return;
    const popup=await filmTranscript(this.options.point,this.preferredLanguage(),{full:this.watchAll}).catch(()=>null);if(this.disposed)return;
    this.options.onReadTranscript?.({text:popup?.text||this.transcript||(this.cues.length?transcriptText(this.cues):this.topicText()),language:popup?.language||this.language,topic:this.options.point,cues:popup?.cues||this.cues,recordedAudio:popup?.recordedAudio||this.recordedAudio,sttAllowed:!this.cues.length&&!this.transcript,sttSource:this.sttSource,sourceId:this.sourceId,refresh});
  }
  listen(target,type,fn){target?.addEventListener(type,fn);this.listeners.push(()=>target?.removeEventListener(type,fn));}
  topicText(){const p=this.options.point||{};return new DOMParser().parseFromString([p.title,p.summary,p.insight].filter(Boolean).join('. '),'text/html').body.textContent||'';}
  uiLanguage(){const s=Settings.get();return LanguageManager.normalizeLanguageCode(s.autoDetectLanguage?(s.detectedBrowserLanguage||LanguageManager.detectBrowserLanguage()):(s.uiLanguage||LanguageManager.detectBrowserLanguage()));}
  preferredLanguage(){return LanguageManager.normalizeLanguageCode(Settings.get().translationLanguage||this.uiLanguage());}
  captionLanguage(){return Settings.get().videoCaptionsFollowUi!==false?this.uiLanguage():this.preferredLanguage();}
  setBounds(){
    if(!this.chapter)return;
    this.start=this.watchAll?0:this.chapter.start;this.end=this.watchAll?CARBON_FILM_DURATION:(this.chapter.playbackEnd ?? this.chapter.end);
    this.video.dataset.segmentStart=this.start;this.video.dataset.segmentEnd=this.end;this.video.dataset.filmMode=this.watchAll?'full':'chapter';
    this.segmentEnded=false;this.seekStart();
  }
  seekStart(){if(!this.disposed&&this.chapter&&this.video.readyState>=1&&this.start!==undefined)this.video.currentTime=this.start;}
  checkEnd(){
    if(!this.chapter||this.watchAll||this.segmentEnded||this.start===undefined)return;
    if(this.video.currentTime>=this.end-.025){this.segmentEnded=true;this.video.pause();this.video.currentTime=Math.max(this.start,this.end-1/30);this.video.dispatchEvent(new CustomEvent('carbon-segment-ended'));}
  }
  startFrames(){if(this.disposed||this.frame!==undefined||this.video.paused||!this.video.requestVideoFrameCallback)return;this.frame=this.video.requestVideoFrameCallback(()=>{this.frame=undefined;this.checkEnd();this.startFrames();});}
  stopFrames(){if(this.frame!==undefined)this.video.cancelVideoFrameCallback?.(this.frame);this.frame=undefined;}
  async initialize(){
    if(this.chapter){
      this.setBounds();
      this.film=await loadFilmManifest();if(this.disposed)return;
      const voiceLanguage=this.film.languages[this.uiLanguage()]?this.uiLanguage():'en';
      const voiceMeta=this.film.languages[voiceLanguage];
      if(voiceMeta?.audio){this.narrator=new CarbonRecordedNarration(this.video,'/'+voiceMeta.audio,{enabled:Settings.get().carbonNarrationEnabled!==false});if(this.voice){this.voice.disabled=false;this.voice.parentElement.title='Recorded narration · '+voiceLanguage.toUpperCase();}}
      else if(this.voice)this.voice.disabled=true;
      const src=filmSource(matchMedia('(max-width:768px)').matches);if(this.video.getAttribute('src')!==src){this.video.src=src;this.video.load();}
      this.setBounds();await this.loadFilmCaptions();return;
    }
    const subject=this.options.point?.id?.replace(/^carbon-history-/,'');
    this.assets=(await loadCarbonCatalog()).filter(a=>a.subject===subject).map(a=>({...a}));if(this.disposed)return;
    this.sourceId=this.options.point.id+':'+this.video.getAttribute('src');
    if(this.options.point.speechAudio)this.sttSource={url:this.options.point.speechAudio,hasSpeech:true,language:this.options.point.language||'en',sourceId:this.sourceId};
    const saved=await savedTopicTranscript(this.options.point.id,this.preferredLanguage(),this.sourceId);
    if(saved){this.cues=saved.cues;this.transcript=saved.text;this.language=saved.language;this.installTrack();return;}
    const indexed=await loadTopicFolderSubtitles(this.options.point,this.preferredLanguage());
    if(indexed){this.cues=indexed.cues;this.language=indexed.language;this.installTrack();return;}
    const selection=selectCarbonMedia(this.assets,{aspect:matchMedia('(max-width:768px)').matches?'9-16':'16-9',captionLanguage:this.preferredLanguage()});
    const media=selection.video||selection.audio;if(media){this.video.src=media.src;this.video.load();}
    const subtitles=preferredAsset(this.assets,'captions',{language:this.preferredLanguage()})||preferredAsset(this.assets,'captions',{language:selection.language});
    if(subtitles)try{const r=await fetch(subtitles.src);if(r.ok){this.language=subtitles.language;this.cues=parseSubtitles(await r.text());this.installTrack();}}catch{}
  }
  async loadFilmCaptions(){
    const token=++this.captionToken;let language=this.captionLanguage();
    this.sourceId=this.film.masters['16-9'].sha256+':'+(this.watchAll?'all':this.chapter.id);
    const available=lg=>this.watchAll?this.film.languages[lg]:this.film.languages[lg]?.chapters[this.options.point.id];
    if(!available(language))language='en';
    const meta=this.film.languages[language],record=available(language);
    this.recordedAudio=null;this.cues=[];this.language=language;
    this.transcript=null;this.sttSource={url:record?.audio?'/'+(this.watchAll?meta.audio:record.audio):null,language,hasSpeech:Boolean(record?.audio),sourceId:this.sourceId,offset:this.watchAll?0:record?.audioStart??this.chapter.start};
    const saved=await savedTopicTranscript(this.options.point.id,this.preferredLanguage(),this.sourceId);
    if(this.disposed||token!==this.captionToken)return;
    if(saved){this.cues=saved.cues;this.transcript=saved.text;this.language=saved.language;this.installTrack();return;}
    if(!record){this.removeTrack();return;}
    const response=await fetch('/'+(this.watchAll?meta.cuesJson:record.cues));if(!response.ok)throw Error('Film captions unavailable');
    const cues=await response.json();if(this.disposed||token!==this.captionToken)return;
    this.cues=this.watchAll?cues:cues.map(c=>({...c,start:c.start+this.chapter.start,end:c.end+this.chapter.start}));
    this.recordedAudio={id:'carbon-film-'+(this.watchAll?'all':this.chapter.id)+'-'+language,format:'mp3',url:'/'+(this.watchAll?meta.audio:record.audio),language,sourceText:transcriptText(this.cues)};
    this.installTrack();
  }
  removeTrack(){this.track?.remove();if(this.trackURL)URL.revokeObjectURL(this.trackURL);this.trackURL=null;}
  installTrack(){
    if(this.disposed)return;this.removeTrack();if(!this.cues.length)return;
    this.trackURL=URL.createObjectURL(new Blob([serializeSubtitles(this.cues,true)],{type:'text/vtt'}));
    this.track=document.createElement('track');this.track.kind='subtitles';this.track.srclang=this.language;this.track.label=this.language.toUpperCase();this.track.src=this.trackURL;this.track.default=true;this.video.append(this.track);this.track.track.mode='showing';
    if(this.root)this.root.title='Read / Translate captions';
  }
  applyAudioPolicy(){this.video.muted=false;}
  playNarration(){this.narrator?.sync('playing');}
  tryFallback(){
    if(this.chapter&&this.recordedAudio&&!this.audioFallback){this.audioFallback=true;this.narrator?.destroy();this.narrator=null;this.video.src=this.recordedAudio.url;this.video.muted=this.voice?.checked===false;this.start=0;this.end=this.chapter.duration;this.video.dataset.segmentStart=0;this.video.dataset.segmentEnd=this.end;this.video.style.height='72px';this.video.load();void this.video.play().catch(()=>{});return true;}
    this.video.pause();this.video.style.display='none';return Boolean(this.chapter);
  }
  destroy(){this.disposed=true;this.captionToken++;this.stopFrames();this.narrator?.destroy();this.listeners.forEach(remove=>remove());this.removeTrack();}
}
