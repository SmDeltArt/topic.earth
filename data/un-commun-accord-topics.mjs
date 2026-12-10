const site = 'https://www.uncommunaccord.fr/';
const videoId = 'fUrfq8QDd8g';
const watch = 'https://www.youtube.com/watch?v=' + videoId;
const thumbnail = 'https://img.youtube.com/vi/' + videoId + '/hqdefault.jpg';
const title = 'Un commun accord · France';
const libraryUrl = 'https://topic.earth/assets/topics/un-commun-accord/index.html';
const ulule = 'https://fr.ulule.com/un-commun-accord-presidentielle-assemblee-150-citoyens-jancovici/';
const libraryLabels = {"en":["Official video library","Translated posters","Official crowdfunding · Ulule","Open all videos on YouTube","Play official uploads","Translated adaptations by topic.earth, not original official artwork. Original campaign: Un commun accord.","Choose Audio track or Subtitles → Auto-translate in YouTube if available.","Official hearings and news"],"fr":["Vidéothèque officielle","Affiches traduites","Financement participatif officiel · Ulule","Toutes les vidéos sur YouTube","Lire les vidéos officielles","Adaptations traduites par topic.earth, distinctes des visuels officiels. Campagne originale : Un commun accord.","Choisissez Piste audio ou Sous-titres → Traduire automatiquement si disponible.","Auditions et actualités officielles"],"nl":["Officiële videotheek","Vertaalde posters","Officiële crowdfunding · Ulule","Alle video's op YouTube","Officiële video's afspelen","Vertaalde bewerkingen door topic.earth, geen originele officiële afbeeldingen. Originele campagne: Un commun accord.","Kies Audiotrack of Ondertiteling → Automatisch vertalen indien beschikbaar.","Officiële hoorzittingen en nieuws"],"de":["Offizielle Videothek","Übersetzte Plakate","Offizielles Crowdfunding · Ulule","Alle Videos auf YouTube","Offizielle Videos abspielen","Übersetzte Bearbeitungen von topic.earth, keine offiziellen Originalgrafiken. Originalkampagne: Un commun accord.","Wählen Sie Audiospur oder Untertitel → Automatisch übersetzen, sofern verfügbar.","Offizielle Anhörungen und Nachrichten"]};
const mobilizationVideo = 'https://www.youtube.com/shorts/Bf545U0Vfec';
const campaignDeadline = Date.parse('2026-12-12T00:00:00+01:00');
function unCommunAccordCampaignNotice() {
 const campaignLabel = Date.now() < campaignDeadline
  ? 'Apporter un soutien symbolique de 1 € sur Ulule'
  : 'Consulter la campagne sur Ulule';
 return '<section lang="fr" aria-label="Appel de mobilisation du 10 décembre 2026">' +
  '<p><strong>Un commun accord · dernière ligne droite jusqu’au vendredi 11 décembre 2026 à minuit (heure de Paris)</strong></p>' +
  '<p>Dans leur appel du 10 décembre, les organisateurs annoncent plus de 450 000 soutiens. Il reste environ 50 000 personnes à mobiliser pour atteindre l’objectif de 500 000 soutiens.</p>' +
  '<p>Cette assemblée citoyenne indépendante et apartisane réunit 150 personnes tirées au sort en France. Elle cherche des terrains d’entente sur des sujets comme l’alimentation, les transports, l’intelligence artificielle et la gestion de l’eau.</p>' +
  '<p>' + link(ulule,campaignLabel) + ' · ' + link(mobilizationVideo,'Voir la vidéo de mobilisation') + '</p></section>';
}
export function unCommunAccordLinks(language) {
 const lang = String(language || 'en').split('-')[0];
 const c = libraryLabels[lang] || libraryLabels.en;
 const href = libraryUrl + '?lang=' + (libraryLabels[lang] ? lang : 'en');
 return unCommunAccordCampaignNotice() + '<details style="margin:12px 0;padding:10px;border:1px solid #89945a;border-radius:8px"><summary style="cursor:pointer">✓ '+c[0]+'</summary><p>'+link(href+'#videos',c[0])+' · '+link('https://www.youtube.com/@Un_commun_accord/videos',c[3])+'</p><p>'+c[6]+'</p></details><p>'+link(href+'#gallery','▧ '+c[1])+'</p><p>'+link(ulule,'↗ '+c[2])+'</p>';
}
const copy = {
 en: {
  headline: '150 citizens. Six dilemmas. A chance to find common ground.',
  summary: 'Ahead of France’s 2027 presidential election, Un commun accord brings together 150 randomly selected people to deliberate on social, economic and environmental choices from September 2026 to February 2027.',
  insight: 'Participants hear experts with different perspectives, deliberate and develop proposals over six weekends in Paris. The French public can follow and contribute online. The initiative describes itself as nonpartisan and does not endorse candidates.',
  topics: 'Six dilemmas', questions: ['Healthy, French-produced food at an affordable price?', 'Should AI development be restricted?', 'Move away from fossil fuels without restricting mobility?', 'Develop communities while preserving natural areas?', 'Change water use as droughts become more frequent?', 'Reindustrialize despite economic and environmental costs?'],
  video: 'Introduction video', hearings: 'Hearings and news', links: 'Official website', note: 'Independent editorial coverage by topic.earth. No official affiliation implied. Video captions and translated audio depend on YouTube availability.'
 },
 fr: {
  headline: '150 citoyens. Six dilemmes. Une chance de trouver un accord.',
  summary: 'À l’approche de la présidentielle française de 2027, Un commun accord rassemble 150 personnes tirées au sort pour débattre de choix sociaux, économiques et environnementaux de septembre 2026 à février 2027.',
  insight: 'Les membres auditionnent des experts aux points de vue différents, délibèrent et élaborent des propositions durant six week-ends à Paris. Le public français peut suivre les débats et y contribuer en ligne. L’initiative se déclare apartisane et ne soutient aucun candidat.',
  topics: 'Les six dilemmes', questions: ['Une alimentation saine, française et abordable ?', 'Faut-il limiter le développement de l’IA ?', 'Sortir des carburants fossiles sans limiter la mobilité ?', 'Développer les territoires et préserver la nature ?', 'Adapter notre consommation d’eau aux sécheresses ?', 'Réindustrialiser malgré les coûts économiques et écologiques ?'],
  video: 'Vidéo de présentation', hearings: 'Auditions et actualités', links: 'Site officiel', note: 'Relais éditorial indépendant par topic.earth. Aucune affiliation officielle implicite. Sous-titres et pistes audio traduites selon leur disponibilité sur YouTube.'
 },
 nl: {
  headline: '150 burgers. Zes dilemma’s. Samen tot een akkoord komen.',
  summary: 'In aanloop naar de Franse presidentsverkiezingen van 2027 brengt Un commun accord 150 gelote burgers samen om maatschappelijke, economische en ecologische keuzes te bespreken, van september 2026 tot februari 2027.',
  insight: 'De deelnemers horen deskundigen met uiteenlopende opvattingen en ontwikkelen voorstellen tijdens zes weekends in Parijs. Het Franse publiek kan online volgen en bijdragen. Het initiatief noemt zichzelf onpartijdig en steunt geen kandidaten.',
  topics: 'Zes dilemma’s', questions: ['Gezond, in Frankrijk geproduceerd voedsel tegen een betaalbare prijs?', 'Moeten we de ontwikkeling van AI beperken?', 'Weg van fossiele brandstoffen zonder mobiliteit te beperken?', 'Gebieden ontwikkelen en tegelijkertijd natuur behouden?', 'Anders omgaan met water bij toenemende droogte?', 'Herindustrialiseren ondanks economische en ecologische kosten?'],
  video: 'Introductievideo', hearings: 'Hoorzittingen en nieuws', links: 'Officiële website', note: 'Onafhankelijke berichtgeving door topic.earth. Geen officiële verbondenheid geïmpliceerd. Vertaalde ondertitels en audio zijn afhankelijk van YouTube.'
 },
 de: {
  headline: '150 Bürger. Sechs Dilemmata. Gemeinsam Lösungen finden.',
  summary: 'Vor der französischen Präsidentschaftswahl 2027 bringt Un commun accord 150 ausgeloste Menschen zusammen, um von September 2026 bis Februar 2027 über gesellschaftliche, wirtschaftliche und ökologische Fragen zu beraten.',
  insight: 'Die Teilnehmer hören Fachleute mit unterschiedlichen Perspektiven und erarbeiten Vorschläge an sechs Wochenenden in Paris. Die französische Öffentlichkeit kann online folgen und sich beteiligen. Die Initiative bezeichnet sich als überparteilich und unterstützt keine Kandidaten.',
  topics: 'Sechs Dilemmata', questions: ['Gesundes, französisches Essen zu erschwinglichen Preisen?', 'Soll die Entwicklung von KI begrenzt werden?', 'Fossile Kraftstoffe überwinden, ohne Mobilität einzuschränken?', 'Regionen entwickeln und Naturräume schützen?', 'Wasserverbrauch angesichts zunehmender Dürren verändern?', 'Reindustrialisierung trotz wirtschaftlicher und ökologischer Kosten?'],
  video: 'Einführungsvideo', hearings: 'Anhörungen und Neuigkeiten', links: 'Offizielle Website', note: 'Unabhängige Berichterstattung von topic.earth. Keine offizielle Zugehörigkeit impliziert. Übersetzte Untertitel und Audiospuren hängen von YouTube ab.'
 }
};
const {summary, insight} = copy.en;
const sourceRevision = JSON.stringify(['v1','en',title,summary,insight]);
const translations = Object.fromEntries(['fr','nl','de'].map(language => [language,{title,summary:copy[language].summary,insight:copy[language].insight,language,sourceRevision,version:'v001',provider:'editorial'}]));
const link = (url, text) => '<a href="' + url + '" target="_blank" rel="noopener noreferrer">' + text + '</a>';
const story = '<style>body{margin:0;background:#fcfaec;color:#18251f;font:16px/1.6 system-ui,sans-serif}article{max-width:820px;margin:auto;padding:20px}header{background:#f6e65b;padding:20px;border-radius:12px}h1{margin:0;font-size:clamp(26px,5vw,42px)}a{color:#174e3b}img{max-width:100%;border-radius:8px}details{margin:12px 0;padding:16px;border:1px solid #728776;border-radius:10px}summary{cursor:pointer;font-weight:bold}small{display:block;margin-top:16px}</style><article><header><h1>Un commun accord</h1><p>France · Paris · 2026–2027</p></header>' +
 Object.entries(copy).map(([lang,c]) => '<details lang="'+lang+'"'+(lang==='en'?' open':'')+'><summary>'+lang.toUpperCase()+' · '+c.headline+'</summary><p>'+c.summary+'</p><p>'+c.insight+'</p><h2>'+c.topics+'</h2><ul>'+c.questions.map(q=>'<li>'+q+'</li>').join('')+'</ul><h2>'+c.video+'</h2>'+link(watch+'&hl='+lang,'<img loading="lazy" src="'+thumbnail+'" alt="'+c.video+'">')+'<p>'+link(watch+'&hl='+lang,c.video)+' · '+link(site,c.links)+'</p><h2>'+c.hearings+'</h2><p>'+link(site,c.hearings)+' · '+link(site,c.links)+'</p>'+unCommunAccordLinks(lang)+'<small>'+c.note+'</small></details>').join('')+'</article>';
export const UN_COMMUN_ACCORD_TOPICS = [{
 id:'un-commun-accord-france',category:'good-initiatives-eu',title,lat:48.8566,lon:2.3522,country:'France',region:'Paris',date:'2026-11-30',publishedAt:'2026-11-30',language:'en',source:'Un commun accord · official website',summary,insight,isCustom:false,translations,
 locationNotes:'Paris is the city hosting the deliberation weekends; not a precise venue.',
 mediaTokens:[{id:'uca-introduction',mediaType:'youtube',provider:'youtube',videoId,url:thumbnail,thumbnailUrl:thumbnail,sourceUrl:watch,embedUrl:'https://www.youtube-nocookie.com/embed/'+videoId,sourceName:'Un commun accord · introduction',watermarkText:'Un commun accord · YouTube',generated:false}],
 researchSources:[{name:'Un commun accord · official website',url:site,category:'primary',verified:true,reliability:'medium',notes:'Initiative’s own description; not independent verification.'},{name:'Official video library',url:'https://www.youtube.com/@Un_commun_accord/videos',category:'media',verified:true,reliability:'medium'},{name:'Introduction video',url:watch,category:'media',verified:false,reliability:'needs-review',notes:'Transcript and translated tracks not verified.'},{name:'Official crowdfunding · Ulule',url:ulule,category:'primary',verified:true,reliability:'medium',notes:'External funding page; no funds collected by topic.earth.'}],
 topicStory:{enabled:true,title,style:'story-card',themeMode:'world',html:story,createdAt:'2026-11-30T00:00:00Z',updatedAt:'2026-12-10T00:00:00Z'}
}];
