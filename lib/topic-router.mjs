// Public topic links: stable aliases, no private drafts or runtime signals.
export const TOPIC_ALIASES = Object.freeze({'un-commun-accord':'un-commun-accord-france','weather-academy':'weather-academy-pilot','limit-weekly':'limit-weekly-earth-news','carbon-history':'carbon-history-intro'});
export const MODES=['main','regional','space','fever'];
export function publicTopic(point) {
 return Boolean(point?.id && !point.isCustom && !point.isCluster && !point.onlineLayerSignal && !point.isRealtimeMeteo && !point.isAutoMeteoEvent && !point.worldMeteoRuntime && !point.isDraft && !point.isLocalDraft);
}
export function parseTopicLink(value) {
 const url=new URL(value,'https://topic.earth');
 const parts=url.pathname.split('/').filter(Boolean);
 let mode=url.searchParams.get('mode'), slug=url.searchParams.get('topic');
 if (parts.length===2 && MODES.includes(parts[0])) {mode=parts[0];slug=parts[1];}
 else if(parts.length===2 && parts[0]==='topic') slug=parts[1];
 else if(parts.length===1 && Object.hasOwn(TOPIC_ALIASES,parts[0])) slug=parts[0];
 if(!slug || !/^[A-Za-z0-9_-]{1,160}$/.test(slug)) return null;
 return {slug,id:Object.hasOwn(TOPIC_ALIASES,slug)?TOPIC_ALIASES[slug]:slug,mode:MODES.includes(mode)?mode:null};
}
export function topicShareUrl(point,mode=null) {
 if(!publicTopic(point)||! /^[A-Za-z0-9_-]{1,160}$/.test(String(point.id))) return null;
 const alias=Object.keys(TOPIC_ALIASES).find(key=>TOPIC_ALIASES[key]===point.id);
 const slug=alias||point.id;
 return 'https://topic.earth/'+(MODES.includes(mode)?mode+'/'+slug:alias?slug:'topic/'+slug);
}
export function chooseTopicMode(modes,requested,{regionalRelevant=true,webglUnavailable=false}={}) {
 const supported=modes.filter(mode=>MODES.includes(mode)&&(!webglUnavailable||mode==='regional'));
 if(supported.includes(requested)) return requested;
 if(supported.includes('regional')&&(regionalRelevant||!supported.includes('main'))) return 'regional';
 return supported.includes('main')?'main':supported[0]||null;
}
