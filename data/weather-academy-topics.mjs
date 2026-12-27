import { WEATHER_ACADEMY_PUBLICATION as publication } from './weather-academy-publication.mjs?v=featured-20261130';
// Contributor pilot. Original editorial demonstration, not a Weather Academy forecast.
export const WEATHER_ACADEMY_URL = 'https://www.linkedin.com/company/weatheracademy/';
export const WEATHER_ACADEMY_LAYER = 'weather-academy';
const text = {
 en:{title:'Weather Academy · Meteo insights (pilot)',summary:'Development example: connect weather education and meteorological analysis to live model data on the globe and regional map.',insight:'A wind gust is a short increase in wind speed, while sustained wind describes an average over a specified period. Compare both in Live Meteo. This example was written by topic.earth; it is not a Weather Academy publication, forecast or official warning.',label:'Weather Academy · educational pilot',link:'Visit Weather Academy',note:'Example by topic.earth · not a contributor forecast'},
 fr:{title:'Weather Academy · Éclairage météo (pilote)',summary:'Exemple en développement : relier la pédagogie et les analyses météo aux données des modèles sur le globe et la carte régionale.',insight:'Une rafale est une augmentation brève de la vitesse du vent ; le vent moyen est calculé sur une période définie. Comparez les deux dans Météo en direct. Exemple rédigé par topic.earth, et non une publication, prévision ou alerte officielle de Weather Academy.',label:'Weather Academy · pilote pédagogique',link:'Découvrir Weather Academy',note:'Exemple de topic.earth · aucune prévision du contributeur'},
 nl:{title:'Weather Academy · Weerinzicht (pilot)',summary:'Voorbeeld in ontwikkeling: verbind weereducatie en analyses met actuele modelgegevens op de wereldbol en regionale kaart.',insight:'Een windstoot is een korte toename van de windsnelheid; de gemiddelde wind wordt over een bepaalde periode berekend. Vergelijk beide in Live Meteo. Dit voorbeeld is geschreven door topic.earth en is geen publicatie, voorspelling of officiële waarschuwing van Weather Academy.',label:'Weather Academy · educatieve pilot',link:'Ontdek Weather Academy',note:'Voorbeeld van topic.earth · geen voorspelling van de bijdrager'},
 de:{title:'Weather Academy · Wettereinblicke (Pilot)',summary:'Entwicklungsbeispiel: Wetterbildung und Analysen mit aktuellen Modelldaten auf dem Globus und der regionalen Karte verbinden.',insight:'Eine Böe ist eine kurze Zunahme der Windgeschwindigkeit; der mittlere Wind wird über einen bestimmten Zeitraum berechnet. Vergleichen Sie beide in Live Meteo. Dieses Beispiel stammt von topic.earth und ist keine Veröffentlichung, Vorhersage oder amtliche Warnung von Weather Academy.',label:'Weather Academy · Bildungspilot',link:'Weather Academy entdecken',note:'Beispiel von topic.earth · keine Vorhersage des Mitwirkenden'}
};
const labels = {
 en:['Latest weather outlook','Latest video awaiting verification','Latest LinkedIn publications','Watch original video','Forecast validity not confirmed','Development pilot · branding supplied by project owner'],
 fr:['Dernières tendances météo','Dernière vidéo en attente de vérification','Dernières publications LinkedIn','Voir la vidéo originale','Validité de la prévision non confirmée','Pilote en développement · visuels fournis par le porteur du projet'],
 nl:['Laatste weersverwachting','Laatste video wacht op verificatie','Laatste LinkedIn-publicaties','Bekijk originele video','Geldigheid van de verwachting niet bevestigd','Pilot in ontwikkeling · beelden aangeleverd door projecteigenaar'],
 de:['Aktueller Wetterausblick','Neuestes Video noch nicht verifiziert','Neueste LinkedIn-Beiträge','Originalvideo ansehen','Gültigkeit der Vorhersage nicht bestätigt','Entwicklungspilot · Bilder vom Projektinhaber bereitgestellt']
};
const latest = publication.latest;
const videoId = /^[A-Za-z0-9_-]{11}$/.test(latest.videoId || '') ? latest.videoId : null;
const postUrl = /^https:\/\/(www\.)?linkedin\.com\/posts\//.test(latest.linkedinPostUrl || '') || /^https:\/\/(www\.)?linkedin\.com\/feed\/update\//.test(latest.linkedinPostUrl || '') ? latest.linkedinPostUrl : WEATHER_ACADEMY_URL+'posts/';
const featuredUrl = videoId ? 'https://www.youtube.com/watch?v='+videoId : null;
const featuredLabels = {en:'Weather Academy · Featured video',fr:'Weather Academy · Vidéo à la une',nl:'Weather Academy · Uitgelichte video',de:'Weather Academy · Aktuelles Video'};
const {title,summary,insight}=text.en;
const revision=JSON.stringify(['v1','en',title,summary,insight]);
export const WEATHER_ACADEMY_TOPICS=[{
 id:'weather-academy-pilot',category:WEATHER_ACADEMY_LAYER,title,summary,insight,language:'en',date:'2026-11-30',publishedAt:'2026-11-30',lat:50.63,lon:5.57,country:'Belgium',region:'Liège · demonstration location',isCustom:false,source:'topic.earth · demonstration; Weather Academy external reference',
 locationNotes:'Example map anchor only; does not indicate contributor location or weather event.',
 contributor:{id:'weather-academy',status:'pilot',sourceUrl:WEATHER_ACADEMY_URL,officialWarning:false,phenomena:['wind'],validFrom:null,validUntil:null},
 translations:Object.fromEntries(['fr','nl','de'].map(language=>[language,{title:text[language].title,summary:text[language].summary,insight:text[language].insight,language,sourceRevision:revision,version:'v001',provider:'editorial'}])),
 mediaTokens:videoId?[{id:'wa-latest-'+videoId,mediaType:'youtube',provider:'youtube',videoId,url:'https://i.ytimg.com/vi/'+videoId+'/hqdefault.jpg',thumbnailUrl:'https://i.ytimg.com/vi/'+videoId+'/hqdefault.jpg',sourceUrl:'https://www.youtube.com/watch?v='+videoId,embedUrl:'https://www.youtube-nocookie.com/embed/'+videoId,sourceName:'Weather Academy · latest video',generated:false}]:[],
 researchSources:featuredUrl?[{name:'Weather Academy · YouTube',url:featuredUrl,category:'external-reference',verified:false,reliability:'needs-review',notes:'Video link supplied by project owner; title, publication date, transcript and caption availability not independently verified.'}]:[{name:'Weather Academy · LinkedIn publications',url:postUrl,category:'external-reference',verified:false,reliability:'needs-review'}]
}];
export function weatherInsightTranslation(selection, source, target) {
 const clean = value => value.trim().replace(/\s+/g, ' ');
 if (!text[source] || !text[target] || source === target) return null;
 return clean(selection) === clean(text[source].insight) ? text[target].insight : null;
}

export function meteoContributorHtml(language, escape=String, {full=false}={}) {
 const lang=String(language||'en').split('-')[0], c=text[lang]||text.en, l=labels[lang]||labels.en;
 const image = (url,style,alt) => '<img loading="lazy" referrerpolicy="strict-origin-when-cross-origin" src="'+escape(url)+'" alt="'+escape(alt)+'" style="'+style+'">';
 const valid=latest.validUntil && Number.isFinite(Date.parse(latest.validUntil));
 const expired=valid && Date.parse(latest.validUntil)<Date.now();
 const watch=videoId?'https://www.youtube.com/watch?v='+videoId+'&hl='+encodeURIComponent(lang):null;
 const heading=latest.title?.[lang]||latest.title?.en||(videoId?(featuredLabels[lang]||featuredLabels.en):l[1]);
 const body='<div style="overflow:hidden;border:1px solid #7dd3fc66;border-radius:12px;margin:8px 0;padding:10px">'+(full?image(publication.bannerUrl,'display:block;width:100%;height:auto;border-radius:8px','Weather Academy banner'):'')+'<div style="display:flex;gap:10px;align-items:center;margin:10px 0">'+image(publication.logoUrl,'width:48px;height:48px;object-fit:contain;border-radius:8px','Weather Academy logo')+'<div><strong>Weather Academy</strong><br><small>'+escape(l[0])+'</small></div></div><p><strong>'+escape(heading)+'</strong></p>'+(watch?'<a href="'+escape(watch)+'" target="_blank" rel="noopener noreferrer">'+image('https://i.ytimg.com/vi/'+videoId+'/hqdefault.jpg','width:100%;max-width:480px;border-radius:8px',heading)+'<br>'+escape(l[3])+'</a>':'')+(latest.publishedAt?'<p><small>'+escape(latest.publishedAt)+'</small></p>':'')+(latest.summary?.[lang]||latest.summary?.en?'<p>'+escape(latest.summary[lang]||latest.summary.en)+'</p>':'')+(videoId?'<p><small>'+escape(valid?(expired?'Expired / Expiré · ':'')+latest.validUntil:l[4])+'</small></p>':'')+'<p><a href="'+escape(watch||postUrl)+'" target="_blank" rel="noopener noreferrer">'+escape(watch?l[3]:l[2])+' ↗</a></p><small>'+escape(l[5])+'</small><p>'+escape(c.insight)+'</p></div>';
 const actual = text[lang] ? lang : 'en';
 return '<details class="meteo-contributor-pilot" lang="'+actual+'" data-content-language="'+actual+'" style="margin-top:8px"'+(full?' open':'')+'><summary style="cursor:pointer">'+escape(c.label)+'</summary>'+body+'</details>';
}
