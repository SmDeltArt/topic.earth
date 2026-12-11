// Synchronizes the supplied recording to the video's timeline. No speech API.
export class CarbonRecordedNarration{
  constructor(video,url,{enabled=true}={}){
    this.video=video;this.audio=new Audio(url);this.audio.preload='metadata';this.enabled=enabled;this.listeners=[];
    const listen=(target,type,fn)=>{target.addEventListener(type,fn);this.listeners.push(()=>target.removeEventListener(type,fn));};
    for(const type of ['play','playing','pause','seeking','seeked','timeupdate','ratechange','volumechange','ended','waiting','emptied'])listen(video,type,()=>this.sync(type));
    listen(this.audio,'loadedmetadata',()=>this.sync(video.paused?'pause':'playing'));
    listen(this.audio,'error',()=>{if(!this.disposed&&this.enabled)video.dispatchEvent(new CustomEvent('carbon-narration-status',{detail:{blocked:true}}));});
    this.sync(video.paused?'pause':'playing');
  }
  setEnabled(enabled){this.enabled=enabled;this.sync(this.video.paused?'pause':'playing');}
  sync(type){
    if(this.disposed)return;const v=this.video,a=this.audio;
    a.volume=v.volume;a.muted=v.muted;a.playbackRate=v.playbackRate;
    if(!this.enabled){a.pause();return;}
    if(Number.isFinite(a.duration)&&v.currentTime>=a.duration){a.pause();return;}
    const target=Math.max(0,v.currentTime);
    if(Math.abs(a.currentTime-target)>.12)try{a.currentTime=target;}catch{}
    if(v.paused||v.ended||['pause','waiting','emptied','ended'].includes(type)){a.pause();return;}
    if(type==='seeking'){a.pause();return;}
    if(['play','playing','seeked','ratechange'].includes(type)){
      void a.play().then(()=>{if(this.disposed||!this.enabled||v.paused||v.ended)a.pause();else v.dispatchEvent(new CustomEvent('carbon-narration-status',{detail:{blocked:false}}));}).catch(error=>{
        if(!this.disposed&&this.enabled&&!v.paused&&error.name!=='AbortError')v.dispatchEvent(new CustomEvent('carbon-narration-status',{detail:{blocked:true}}));
      });
    }
  }
  destroy(){if(this.disposed)return;this.disposed=true;this.listeners.forEach(remove=>remove());this.audio.pause();this.audio.removeAttribute('src');this.audio.load();}
}
