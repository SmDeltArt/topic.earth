import {topicAssetUrl} from './topic-subtitles.mjs';
import {subtitleLanguage} from './subtitle-index.mjs';
const MAX_BYTES=3_750_000;
export function transcriptionResult(data,language='en'){
 const text=String(data?.text||'').trim();if(!text)throw Error('No speech transcript was returned.');
 const segments=Array.isArray(data.segments)?data.segments:[];
 let cues=segments.map((s,i)=>({id:String(i+1),start:+s.start,end:+s.end,text:String(s.text||'').trim()})).filter(c=>Number.isFinite(c.start)&&Number.isFinite(c.end)&&c.start>=0&&c.end>c.start&&c.text);
 if(!cues.length&&Array.isArray(data.words)){
  let group=[];const flush=()=>{if(!group.length)return;cues.push({id:String(cues.length+1),start:+group[0].start,end:+group.at(-1).end,text:group.map(w=>w.text||w.word).join(' ').replace(/\s+/g,' ').trim()});group=[];};
  for(const word of data.words){if(word.type&&word.type!=='word')continue;if(!Number.isFinite(+word.start)||!Number.isFinite(+word.end)||+word.end<=+word.start)continue;group.push(word);if(group.map(w=>w.text||w.word).join(' ').length>=42||/[.!?。！？]$/.test(word.text||word.word))flush();}flush();
 }
 const detected=subtitleLanguage(data.language_code||data.language||language);
 cues=cues.filter(c=>c.text).sort((a,b)=>a.start-b.start);
 return {text,cues,language:/^[a-z]{2,3}$/.test(detected)?detected:language,timing:cues.length?'provider-timestamps':'untimed'};
}
async function uploadAudio(blob){
 if(blob.size<=MAX_BYTES&&/^audio\//.test(blob.type))return blob;
 if(blob.size>90_000_000)throw Error('Use compressed narration or a chapter audio file for transcription.');
 const Context=globalThis.OfflineAudioContext||globalThis.webkitOfflineAudioContext;if(!Context)throw Error('Choose an MP3/audio file smaller than 3.75 MB.');
 const context=new Context(1,1,16000),audio=await context.decodeAudioData(await blob.arrayBuffer());
 const count=audio.length;if(count*2+44>MAX_BYTES)throw Error('Speech audio is too long for this endpoint. Use compressed MP3 narration or a chapter clip.');
 const bytes=new ArrayBuffer(44+count*2),view=new DataView(bytes);const str=(offset,value)=>{for(let i=0;i<value.length;i++)view.setUint8(offset+i,value.charCodeAt(i));};
 str(0,'RIFF');view.setUint32(4,36+count*2,true);str(8,'WAVE');str(12,'fmt ');view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,1,true);view.setUint32(24,audio.sampleRate,true);view.setUint32(28,audio.sampleRate*2,true);view.setUint16(32,2,true);view.setUint16(34,16,true);str(36,'data');view.setUint32(40,count*2,true);
 const channels=Array.from({length:audio.numberOfChannels},(_,i)=>audio.getChannelData(i));for(let i=0;i<count;i++){const sample=channels.reduce((sum,c)=>sum+c[i],0)/channels.length;view.setInt16(44+i*2,Math.max(-1,Math.min(1,sample))*32767,true);}
 return new Blob([bytes],{type:'audio/wav'});
}
export async function transcribeSpeech({blob,source,language='en',bridge=globalThis.ourEarthAI,signal}){
 if(source?.hasSpeech===false)throw Error('This track is music/SFX only. Choose a narration or speech recording.');
 if(!bridge?.getSttConfig)throw Error('Configure speech-to-text in the existing API settings first.');
 const config=bridge.getSttConfig(),session=bridge.proxySession;
 const proxy=Boolean(session?.smrtProxyToken&&['','browser','browser-speech','openai-whisper'].includes(config.provider||''));
 let endpoint,headers={},model=config.model||'whisper-1',provider=config.provider;
 if(proxy){if(!bridge.validProxyBase(session.proxyBaseUrl))throw Error('The speech proxy is not trusted.');endpoint=session.proxyBaseUrl.replace(/\/$/,'')+'/api/openai-stt';headers['x-smrt-token']=session.smrtProxyToken;provider='openai-proxy';if(!['gpt-4o-mini-transcribe','gpt-4o-transcribe','whisper-1'].includes(model))model='gpt-4o-mini-transcribe';}
 else if(config.provider==='openai-whisper'&&config.apiKey){endpoint='https://api.openai.com/v1/audio/transcriptions';headers.Authorization='Bearer '+config.apiKey;}
 else if(config.provider==='elevenlabs-scribe'&&config.apiKey){endpoint='https://api.elevenlabs.io/v1/speech-to-text';headers['xi-api-key']=config.apiKey;model=config.model||'scribe_v2';}
 else throw Error('File transcription needs configured OpenAI/ElevenLabs STT or an authenticated speech proxy. Browser STT only handles microphone input.');
 if(!blob){if(!source?.url)throw Error('Choose a speech or narration file.');const response=await fetch(topicAssetUrl(source.url),{signal});if(!response.ok)throw Error('Speech recording could not load.');blob=await response.blob();}
 if(!blob.size)throw Error('The speech recording is empty.');blob=await uploadAudio(blob);
 const extension=blob.type.includes('wav')?'wav':blob.type.includes('mp4')?'m4a':blob.type.includes('ogg')?'ogg':blob.type.includes('webm')?'webm':'mp3';
 const form=new FormData();form.append('file',blob,'speech.'+extension);
 if(provider==='elevenlabs-scribe'){form.append('model_id',model);if(language)form.append('language_code',language);}
 else{form.append('model',model);if(language)form.append('language',language);if(!proxy)form.append('response_format',model==='whisper-1'?'verbose_json':'json');}
 const response=await fetch(endpoint,{method:'POST',headers,body:form,signal});const data=await response.json().catch(()=>({}));if(!response.ok)throw Error(data.error?.message||data.error||data.message||'Transcription failed.');
 return {...transcriptionResult(data,language),provider};
}
