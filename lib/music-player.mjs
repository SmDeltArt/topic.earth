const STORAGE_KEY='topicEarthMusicV1';
const CATALOG='/assets/music/nina-maya/playlist.json';
// One audio element for every Settings/popup control. Music remains opt-in.
class MusicPlayer extends EventTarget{
  constructor(){
    super();this.index=0;this.style='soft-reggae';this.playing=false;this.pending=false;this.message='';this.generation=0;
    try{const saved=JSON.parse(localStorage.getItem(STORAGE_KEY)||'{}');if(typeof saved.style==='string')this.style=saved.style;}catch{}
  }
  load(){return this.catalogPromise ||= fetch(CATALOG).then(r=>{if(!r.ok)throw Error('Music playlist unavailable');return r.json();}).then(c=>{this.styles=c.styles;if(!this.styles.some(s=>s.id===this.style))this.style=this.styles[0].id;return c;}).catch(error=>{this.catalogPromise=null;this.message=error.message;this.emit();throw error;});}
  currentStyle(){return this.styles?.find(s=>s.id===this.style);}
  emit(){this.dispatchEvent(new Event('change'));}
  save(){try{localStorage.setItem(STORAGE_KEY,JSON.stringify({style:this.style}));}catch{}}
  ensureAudio(){
    if(this.audio)return this.audio;
    const audio=this.audio=new Audio();audio.preload='none';audio.volume=.2;
    audio.addEventListener('ended',()=>{if(!this.playing)return;this.index=(this.index+1)%this.currentStyle().tracks.length;void this.play();});
    audio.addEventListener('error',()=>{this.generation++;this.playing=false;this.pending=false;this.message='Music unavailable. Press Play to retry.';this.emit();});
    audio.addEventListener('pause',()=>{if(!audio.ended&&!this.pending){this.playing=false;this.emit();}});
    return audio;
  }
  async play(){
    const generation=++this.generation;this.pending=true;this.message='';this.emit();
    try{
      await this.load();if(generation!==this.generation)return;
      const audio=this.ensureAudio(),track=this.currentStyle().tracks[this.index];
      if(new URL(track.src,location.href).href!==audio.src)audio.src=track.src;
      await audio.play();if(generation!==this.generation)return;
      this.playing=true;
    }catch(error){if(generation!==this.generation)return;this.playing=false;this.message=error.name==='NotAllowedError'?'Press Play to enable music.':'Music unavailable. Press Play to retry.';}
    finally{if(generation===this.generation){this.pending=false;this.emit();}}
  }
  pause(){this.generation++;this.pending=false;this.playing=false;this.audio?.pause();this.emit();}
  toggle(){if(this.playing||this.pending)this.pause();else void this.play();}
  select(style){
    if(!this.styles?.some(s=>s.id===style)||style===this.style)return;
    const resume=this.playing||this.pending;this.pause();this.style=style;this.index=0;this.audio?.removeAttribute('src');this.audio?.load();this.save();this.emit();if(resume)void this.play();
  }
}
export const musicPlayer=new MusicPlayer();
export function renderMusicControls({compact=false}={}){return '<topic-music-controls'+(compact?' compact':'')+'></topic-music-controls>';}
class MusicControls extends HTMLElement{
  connectedCallback(){
    this.compact=this.hasAttribute('compact');
    this.innerHTML='<div class="music-controls" aria-label="Nina &amp; Maya music"><span title="Nina &amp; Maya · relaxing music" aria-label="Nina &amp; Maya">♫</span><select data-music-style aria-label="Music style" title="Nina &amp; Maya · playlist style" disabled><option>…</option></select><button type="button" class="btn-secondary" data-music-toggle aria-label="Play music" aria-pressed="false" title="Play music" disabled>▶</button></div>';
    if(this.compact){this.querySelector('span').remove();this.querySelector('select').remove();}
    this.select=this.querySelector('select');this.button=this.querySelector('button');
    this.onChange=()=>this.update();musicPlayer.addEventListener('change',this.onChange);
    this.select?.addEventListener('change',()=>musicPlayer.select(this.select.value));this.button.addEventListener('click',()=>musicPlayer.toggle());
    void musicPlayer.load().then(()=>{if(!this.isConnected)return;if(this.select){this.select.replaceChildren(...musicPlayer.styles.map(s=>new Option(s.name,s.id)));this.select.disabled=false;}this.button.disabled=false;this.update();}).catch(()=>{if(this.isConnected){if(this.select)this.select.options[0].text='Music unavailable';this.button.title=musicPlayer.message;}});
  }
  update(){
    if(this.select)this.select.value=musicPlayer.style;const active=musicPlayer.playing||musicPlayer.pending,track=musicPlayer.currentStyle()?.tracks[musicPlayer.index];
    this.button.textContent=this.compact?'🎵':active?'⏸':'▶';this.button.setAttribute('aria-pressed',String(active));this.button.setAttribute('aria-label',active?'Pause music':'Play music');
    this.button.title=musicPlayer.message||(active?'Pause music':'Play music')+' · Nina & Maya · '+(musicPlayer.currentStyle()?.name||'')+(track?' · '+track.id:'');
  }
  disconnectedCallback(){musicPlayer.removeEventListener('change',this.onChange);}
}
if(!customElements.get('topic-music-controls'))customElements.define('topic-music-controls',MusicControls);
