// Contributor pilot. Original editorial demonstration, not a Weather Academy forecast.
export const WEATHER_ACADEMY_URL = 'https://www.linkedin.com/company/weatheracademy/';
export const WEATHER_ACADEMY_LAYER = 'weather-academy';
const text = {
 en:{title:'Weather Academy · Meteo insights (pilot)',summary:'Development example: connect weather education and meteorological analysis to live model data on the globe and regional map.',insight:'A wind gust is a short increase in wind speed, while sustained wind describes an average over a specified period. Compare both in Live Meteo. This example was written by topic.earth; it is not a Weather Academy publication, forecast or official warning.',label:'Weather Academy · educational pilot',link:'Visit Weather Academy',note:'Example by topic.earth · not a contributor forecast'},
 fr:{title:'Weather Academy · Éclairage météo (pilote)',summary:'Exemple en développement : relier la pédagogie et les analyses météo aux données des modèles sur le globe et la carte régionale.',insight:'Une rafale est une augmentation brève de la vitesse du vent ; le vent moyen est calculé sur une période définie. Comparez les deux dans Météo en direct. Exemple rédigé par topic.earth, et non une publication, prévision ou alerte officielle de Weather Academy.',label:'Weather Academy · pilote pédagogique',link:'Découvrir Weather Academy',note:'Exemple de topic.earth · aucune prévision du contributeur'},
 nl:{title:'Weather Academy · Weerinzicht (pilot)',summary:'Voorbeeld in ontwikkeling: verbind weereducatie en analyses met actuele modelgegevens op de wereldbol en regionale kaart.',insight:'Een windstoot is een korte toename van de windsnelheid; de gemiddelde wind wordt over een bepaalde periode berekend. Vergelijk beide in Live Meteo. Dit voorbeeld is geschreven door topic.earth en is geen publicatie, voorspelling of officiële waarschuwing van Weather Academy.',label:'Weather Academy · educatieve pilot',link:'Ontdek Weather Academy',note:'Voorbeeld van topic.earth · geen voorspelling van de bijdrager'},
 de:{title:'Weather Academy · Wettereinblicke (Pilot)',summary:'Entwicklungsbeispiel: Wetterbildung und Analysen mit aktuellen Modelldaten auf dem Globus und der regionalen Karte verbinden.',insight:'Eine Böe ist eine kurze Zunahme der Windgeschwindigkeit; der mittlere Wind wird über einen bestimmten Zeitraum berechnet. Vergleichen Sie beide in Live Meteo. Dieses Beispiel stammt von topic.earth und ist keine Veröffentlichung, Vorhersage oder amtliche Warnung von Weather Academy.',label:'Weather Academy · Bildungspilot',link:'Weather Academy entdecken',note:'Beispiel von topic.earth · keine Vorhersage des Mitwirkenden'}
};
const {title,summary,insight}=text.en;
const revision=JSON.stringify(['v1','en',title,summary,insight]);
export const WEATHER_ACADEMY_TOPICS=[{
 id:'weather-academy-pilot',category:WEATHER_ACADEMY_LAYER,title,summary,insight,language:'en',date:'2026-11-30',publishedAt:'2026-11-30',lat:50.63,lon:5.57,country:'Belgium',region:'Liège · demonstration location',isCustom:false,source:'topic.earth · demonstration; Weather Academy external reference',
 locationNotes:'Example map anchor only; does not indicate contributor location or weather event.',
 contributor:{id:'weather-academy',status:'pilot',sourceUrl:WEATHER_ACADEMY_URL,officialWarning:false,phenomena:['wind'],validFrom:null,validUntil:null},
 translations:Object.fromEntries(['fr','nl','de'].map(language=>[language,{title:text[language].title,summary:text[language].summary,insight:text[language].insight,language,sourceRevision:revision,version:'v001',provider:'editorial'}])),
 researchSources:[{name:'Weather Academy · LinkedIn',url:WEATHER_ACADEMY_URL,category:'external-reference',verified:false,reliability:'needs-review',notes:'Contributor profile supplied by project owner; individual posts and data feed not yet verified.'}]
}];
export function meteoContributorHtml(language, escape=String) {
 const lang=String(language||'en').split('-')[0], c=text[lang]||text.en;
 return '<details class="meteo-contributor-pilot" style="margin-top:8px"><summary style="cursor:pointer">'+escape(c.label)+'</summary><p>'+escape(c.insight)+'</p><small>'+escape(c.note)+'</small><p><a href="'+WEATHER_ACADEMY_URL+'" target="_blank" rel="noopener noreferrer">'+escape(c.link)+'</a></p></details>';
}
