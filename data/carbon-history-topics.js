const source = (name, url, category = 'official') => ({
  name,
  url,
  category,
  reliability: category === 'scientific' ? 'scholarly' : 'primary',
  verified: true
});

const mediaToken = ({ id, url, sourceName, sourceUrl, watermarkText }) => ({
  id,
  url,
  sourceName,
  sourceUrl,
  watermarkText: watermarkText || `${sourceName} | Carbon History`,
  provider: 'source-url',
  generated: false,
  createdAt: '2026-05-15'
});

const makeCarbonHistoryTopic = ({
  id,
  sequence,
  track,
  title,
  date,
  periodEnd = '',
  chronologyType = 'milestone',
  country,
  region,
  lat,
  lon,
  summary,
  insight,
  sourceName,
  sourceUrl,
  confidence = 'high',
  sensitivity = 'normal',
  reviewStatus = 'reviewed',
  sources = [],
  mediaTokens = []
}) => ({
  id,
  category: 'carbon-history',
  title,
  country,
  region,
  date,
  lat,
  lon,
  source: sourceName,
  sourceUrl,
  summary,
  insight,
  isCarbonHistory: true,
  isCustom: false,
  carbonHistory: {
    sequence,
    track,
    chronologyType,
    periodStart: date,
    periodEnd,
    confidence,
    sensitivity,
    reviewStatus,
    sourcesRequired: true
  },
  researchSources: sources.length > 0
    ? sources
    : [source(sourceName, sourceUrl)],
  media: mediaTokens.map(token => token.url).filter(Boolean),
  mediaTokens
});

export const CARBON_HISTORY_TOPICS = [
  makeCarbonHistoryTopic({
    id: 'carbon-history-tyndall-1859',
    sequence: 10,
    track: 'science-understanding',
    title: 'Tyndall tests heat absorption by gases',
    date: '1859-01-01',
    country: 'United Kingdom',
    region: 'London',
    lat: 51.509,
    lon: -0.118,
    sourceName: 'NASA Earth Observatory',
    sourceUrl: 'https://earthobservatory.nasa.gov/features/Tyndall/index.php',
    summary: 'John Tyndall studied how gases absorb radiant heat, helping establish the laboratory basis for later greenhouse-gas science.',
    insight: 'This belongs in the science track, not the fossil-fuel industry track. It explains how the physical mechanism became traceable before modern climate policy existed.'
  }),
  makeCarbonHistoryTopic({
    id: 'carbon-history-drake-well-1859',
    sequence: 20,
    track: 'fossil-carbon-system',
    title: 'Drake Well strikes oil at Titusville',
    date: '1859-08-27',
    country: 'United States',
    region: 'Pennsylvania',
    lat: 41.626,
    lon: -79.673,
    sourceName: 'Drake Well Museum',
    sourceUrl: 'https://www.drakewell.org/about-us/site-history',
    summary: 'The Drake Well struck oil at Titusville, Pennsylvania, becoming a common anchor for the modern petroleum industry.',
    insight: 'Use this as the public start marker for the petroleum-age chronology while keeping earlier scientific and coal-era context available separately.',
    mediaTokens: [
      mediaToken({
        id: 'media-drake-well-museum',
        url: 'https://www.drakewell.org/assets/images/_1200x630_crop_center-center_none/8006/Drake-Well-Museum-SEO-Image.jpg',
        sourceName: 'Drake Well Museum',
        sourceUrl: 'https://www.drakewell.org/about-us/site-history',
        watermarkText: 'Drake Well Museum | Carbon History'
      })
    ],
    sources: [
      source('Drake Well Museum site history', 'https://www.drakewell.org/about-us/site-history'),
      source('Pennsylvania Historical and Museum Commission Drake Well page', 'https://www.pa.gov/agencies/phmc/historic-sites-and-museums/pahistory2go/drake-well-museum')
    ]
  }),
  makeCarbonHistoryTopic({
    id: 'carbon-history-arrhenius-1896',
    sequence: 30,
    track: 'science-understanding',
    title: 'Arrhenius calculates CO2 warming risk',
    date: '1896-04-01',
    country: 'Sweden',
    region: 'Stockholm',
    lat: 59.329,
    lon: 18.068,
    sourceName: 'American Institute of Physics',
    sourceUrl: 'https://history.aip.org/climate/co2.htm',
    summary: 'Svante Arrhenius calculated that industrial carbon dioxide emissions could warm the planet.',
    insight: 'This is an early scientific-understanding marker. The layer should present it as historical theory development, not as a modern emissions measurement.',
    sources: [
      source('AIP: The Carbon Dioxide Greenhouse Effect', 'https://history.aip.org/climate/co2.htm', 'scientific')
    ]
  }),
  makeCarbonHistoryTopic({
    id: 'carbon-history-callendar-1938',
    sequence: 40,
    track: 'science-understanding',
    title: 'Callendar argues CO2 is rising with temperature',
    date: '1938-04-01',
    country: 'United Kingdom',
    region: 'London',
    lat: 51.507,
    lon: -0.128,
    sourceName: 'American Institute of Physics',
    sourceUrl: 'https://history.aip.org/climate/co2.htm',
    summary: 'G. S. Callendar argued that atmospheric carbon dioxide was climbing and raising global temperature.',
    insight: 'This marker helps retrace the shift from theoretical greenhouse physics toward observed industrial-era climate change.',
    sources: [
      source('AIP: The Carbon Dioxide Greenhouse Effect', 'https://history.aip.org/climate/co2.htm', 'scientific')
    ]
  }),
  makeCarbonHistoryTopic({
    id: 'carbon-history-keeling-curve-1958',
    sequence: 50,
    track: 'science-understanding',
    title: 'Keeling begins precise CO2 measurements',
    date: '1958-03-01',
    country: 'United States',
    region: 'Mauna Loa, Hawaii',
    lat: 19.536,
    lon: -155.576,
    sourceName: 'NOAA Global Monitoring Laboratory',
    sourceUrl: 'https://gml.noaa.gov/ccgg/trends/data.html',
    summary: 'Charles David Keeling began precise atmospheric carbon dioxide measurements that became the Keeling Curve.',
    insight: 'This is a measurement backbone for the layer: a recurring evidence point that can later connect to the Fever loop without sharing Fever state.',
    mediaTokens: [
      mediaToken({
        id: 'media-keeling-curve-serc',
        url: 'https://serc.carleton.edu/download/images/28709/keeling_curve.webp',
        sourceName: 'SERC Carleton Keeling Curve image',
        sourceUrl: 'https://serc.carleton.edu/details/images/28709.html',
        watermarkText: 'Keeling Curve image | SERC Carleton'
      })
    ],
    sources: [
      source('NOAA GML CO2 trends', 'https://gml.noaa.gov/ccgg/trends/data.html'),
      source('NASA Earth Observatory: The Keeling Curve', 'https://www.earthobservatory.nasa.gov/images/5620/the-keeling-curve', 'scientific')
    ]
  }),
  makeCarbonHistoryTopic({
    id: 'carbon-history-santa-barbara-1969',
    sequence: 60,
    track: 'pollution-and-impacts',
    title: 'Santa Barbara offshore well blowout',
    date: '1969-01-28',
    country: 'United States',
    region: 'Santa Barbara Channel',
    lat: 34.392,
    lon: -119.842,
    sourceName: 'NOAA IncidentNews',
    sourceUrl: 'https://incidentnews.noaa.gov/incident/6206',
    summary: 'A Union Oil well under Platform A experienced a blowout in the Dos Cuadras field near Santa Barbara, California.',
    insight: 'This is a pollution-impact marker. It should be treated as a dated spill-response event, with later policy effects researched as separate topics.',
    sensitivity: 'sensitive'
  }),
  makeCarbonHistoryTopic({
    id: 'carbon-history-ipcc-1988',
    sequence: 70,
    track: 'policy-and-accountability',
    title: 'IPCC is established',
    date: '1988-01-01',
    country: 'Switzerland',
    region: 'Geneva',
    lat: 46.204,
    lon: 6.143,
    sourceName: 'IPCC',
    sourceUrl: 'https://www.ipcc.ch/about/history/',
    summary: 'The Intergovernmental Panel on Climate Change was established to provide regular scientific assessments for policymakers.',
    insight: 'This marker begins the modern assessment era: science is no longer only historical discovery, but a recurring public-policy evidence process.'
  }),
  makeCarbonHistoryTopic({
    id: 'carbon-history-exxon-valdez-1989',
    sequence: 80,
    track: 'pollution-and-impacts',
    title: 'Exxon Valdez runs aground in Prince William Sound',
    date: '1989-03-24',
    country: 'United States',
    region: 'Alaska',
    lat: 60.84,
    lon: -146.86,
    sourceName: 'U.S. EPA archive',
    sourceUrl: 'https://www.epa.gov/archive/epa/aboutepa/exxon-valdez-oil-spill-report-president-executive-summary.html',
    summary: 'The Exxon Valdez tanker struck Bligh Reef in Prince William Sound, triggering a major oil spill and response failure review.',
    insight: 'Keep this topic focused on the incident, response, and remediation record. Broader company accountability belongs in separate sensitive topics.',
    sensitivity: 'sensitive',
    sources: [
      source('EPA: Exxon Valdez report to the President, executive summary', 'https://www.epa.gov/archive/epa/aboutepa/exxon-valdez-oil-spill-report-president-executive-summary.html'),
      source('NOAA response record', 'https://repository.library.noaa.gov/view/noaa/1742')
    ]
  }),
  makeCarbonHistoryTopic({
    id: 'carbon-history-unfccc-1992',
    sequence: 90,
    track: 'policy-and-accountability',
    title: 'UNFCCC is adopted and opened for signature',
    date: '1992-05-09',
    country: 'Brazil',
    region: 'Rio de Janeiro',
    lat: -22.906,
    lon: -43.173,
    sourceName: 'UNFCCC',
    sourceUrl: 'https://unfccc.int/process-and-meetings/united-nations-framework-convention-on-climate-change',
    summary: 'The United Nations Framework Convention on Climate Change was adopted in 1992 and opened for signature at the Rio Earth Summit.',
    insight: 'This is the treaty-framework anchor for policy history. It should connect climate science to international cooperation, not to a single actor.'
  }),
  makeCarbonHistoryTopic({
    id: 'carbon-history-kyoto-1997',
    sequence: 100,
    track: 'policy-and-accountability',
    title: 'Kyoto Protocol is adopted',
    date: '1997-12-11',
    country: 'Japan',
    region: 'Kyoto',
    lat: 35.011,
    lon: 135.768,
    sourceName: 'UNFCCC',
    sourceUrl: 'https://unfccc.int/process-and-meetings/the-kyoto-protocol',
    summary: 'The Kyoto Protocol was adopted at COP 3, creating binding emissions targets for industrialized countries and economies in transition.',
    insight: 'This marker should sit in the policy/accountability track as a legal-policy milestone, with later ratification and implementation details handled separately.'
  }),
  makeCarbonHistoryTopic({
    id: 'carbon-history-deepwater-horizon-2010',
    sequence: 110,
    track: 'pollution-and-impacts',
    title: 'Deepwater Horizon disaster begins',
    date: '2010-04-20',
    country: 'United States',
    region: 'Gulf of Mexico',
    lat: 28.738,
    lon: -88.366,
    sourceName: 'NOAA Fisheries',
    sourceUrl: 'https://www.fisheries.noaa.gov/content/deepwater-horizon-oil-spill-2010',
    summary: 'An explosion and fire damaged the Deepwater Horizon drilling platform, starting the largest marine oil spill in U.S. history.',
    insight: 'This is a high-sensitivity pollution marker. Keep worker deaths, ecological injury, response, legal settlement, and restoration as source-bound subtopics.',
    sensitivity: 'sensitive',
    mediaTokens: [
      mediaToken({
        id: 'media-deepwater-visible-earth',
        url: 'https://eoimages.gsfc.nasa.gov/images/imagerecords/78000/78061/2010_Oil_Spill_946x710.jpg',
        sourceName: 'NASA Visible Earth',
        sourceUrl: 'https://visibleearth.nasa.gov/images/78061/deepwater-horizon-oil-spill/78062w',
        watermarkText: 'NASA Visible Earth | Deepwater Horizon'
      }),
      mediaToken({
        id: 'media-deepwater-usgs',
        url: 'https://d9-wret.s3.us-west-2.amazonaws.com/assets/palladium/production/s3fs-public/thumbnails/image/oil%20large.jpg',
        sourceName: 'USGS',
        sourceUrl: 'https://www.usgs.gov/media/images/deepwater-horizon-oil-spill',
        watermarkText: 'USGS photo | Deepwater Horizon'
      })
    ]
  }),
  makeCarbonHistoryTopic({
    id: 'carbon-history-carbon-majors-2013',
    sequence: 120,
    track: 'policy-and-accountability',
    title: 'Carbon Majors traces producer-linked emissions',
    date: '2013-11-21',
    country: 'Global',
    region: 'Global dataset',
    lat: 0,
    lon: 0,
    sourceName: 'Climate Accountability Institute',
    sourceUrl: 'https://climateaccountability.org/carbon-majors/',
    summary: 'Richard Heede and the Carbon Majors work traced historic fossil fuel and cement emissions to major producing entities.',
    insight: 'This is sensitive because producer attribution is not the same thing as simple social responsibility. The UI should show method, scope, and caveats.',
    sensitivity: 'sensitive',
    mediaTokens: [
      mediaToken({
        id: 'media-carbon-majors-plastic',
        url: 'https://climateaccountability.org/wp-content/uploads/2020/12/plastic.jpg',
        sourceName: 'Climate Accountability Institute',
        sourceUrl: 'https://climateaccountability.org/carbon-majors/',
        watermarkText: 'Climate Accountability Institute | Carbon Majors'
      })
    ],
    sources: [
      source('Climate Accountability Institute: Carbon Majors', 'https://climateaccountability.org/carbon-majors/'),
      source('Carbon Majors FAQ', 'https://carbonmajors.org/EN/FAQ?lang=EN')
    ]
  }),
  makeCarbonHistoryTopic({
    id: 'carbon-history-paris-agreement-2015',
    sequence: 130,
    track: 'policy-and-accountability',
    title: 'Paris Agreement is adopted',
    date: '2015-12-12',
    country: 'France',
    region: 'Paris',
    lat: 48.857,
    lon: 2.352,
    sourceName: 'UNFCCC',
    sourceUrl: 'https://unfccc.int/process-and-meetings/the-paris-agreement',
    summary: 'The Paris Agreement was adopted as a global climate treaty to strengthen the response to climate change.',
    insight: 'This is a policy anchor that can later connect national pledges, finance, adaptation, and observed warming to the broader chronology.'
  }),
  makeCarbonHistoryTopic({
    id: 'carbon-history-exxonmobil-projections-2023',
    sequence: 140,
    track: 'policy-and-accountability',
    title: 'Study assesses ExxonMobil climate projections',
    date: '2023-01-12',
    country: 'United States',
    region: 'Cambridge, Massachusetts',
    lat: 42.373,
    lon: -71.109,
    sourceName: 'Supran, Rahmstorf and Oreskes',
    sourceUrl: 'https://zenodo.org/records/7537045',
    summary: 'A 2023 peer-reviewed study assessed ExxonMobil global warming projections documented in company records from 1977 to 2003.',
    insight: 'This should remain a sensitive accountability topic. The app should preserve source wording and distinguish internal scientific projections from later public communications and legal claims.',
    sensitivity: 'disputed',
    sources: [
      source('Zenodo record: Assessing ExxonMobil global warming projections', 'https://zenodo.org/records/7537045', 'scientific'),
      source('AP report on the study and company response', 'https://apnews.com/article/e9594dc9adb504a81ec82f4ac2b72ef9', 'media')
    ]
  }),
  makeCarbonHistoryTopic({
    id: 'carbon-history-carbon-majors-2024',
    sequence: 150,
    track: 'policy-and-accountability',
    title: 'Carbon Majors database is relaunched online',
    date: '2024-04-04',
    country: 'United Kingdom',
    region: 'London',
    lat: 51.507,
    lon: -0.128,
    sourceName: 'Carbon Majors',
    sourceUrl: 'https://carbonmajors.org/EN/FAQ?lang=EN',
    summary: 'InfluenceMap and the Climate Accountability Institute relaunched Carbon Majors as an online platform with updates planned annually.',
    insight: 'This is a live-dataset marker. It lets topic.earth separate fixed historical events from source databases that may be updated over time.',
    sensitivity: 'sensitive',
    mediaTokens: [
      mediaToken({
        id: 'media-carbon-majors-hurricane',
        url: 'https://climateaccountability.org/wp-content/uploads/2020/12/hurricane.jpg',
        sourceName: 'Climate Accountability Institute',
        sourceUrl: 'https://climateaccountability.org/carbon-majors/',
        watermarkText: 'Climate Accountability Institute | Carbon Majors'
      })
    ],
    sources: [
      source('Climate Accountability Institute announcement', 'https://climateaccountability.org/carbon-majors/'),
      source('Carbon Majors FAQ', 'https://carbonmajors.org/EN/FAQ?lang=EN')
    ]
  }),
  makeCarbonHistoryTopic({
  "id": "carbon-history-hormuz-pump-prices-2026",
  "sequence": 200,
  "track": "energy-geopolitics",
  "title": "Iran war and the Hormuz shipping crisis",
  "date": "2026-02-28",
  "chronologyType": "milestone",
  "country": "Iran / Oman",
  "region": "Strait of Hormuz · global energy trade",
  "lat": 26.56,
  "lon": 56.25,
  "sourceName": "House of Commons Library / Congressional Research Service",
  "sourceUrl": "https://commonslibrary.parliament.uk/research-briefings/cbp-10636/",
  "summary": "On 28 February 2026, U.S. forces and Israel’s military (the IDF) began a new series of strikes against Iran. Iranian retaliation, threats and attacks on commercial shipping then largely halted traffic through the Strait of Hormuz, disrupting a major route for oil and gas.",
  "insight": "<h3>2024: direct exchanges</h3><p>Iran and Israel exchanged direct attacks in April and October 2024. These confrontations should not be confused with the later U.S. bombing campaign or the broad Hormuz shipping disruption.</p><h3>June 2025: war and a closure threat</h3><p>Israel began a major attack on Iran on 13 June 2025. U.S. strikes on Iranian nuclear facilities followed on 22 June, local time in Iran. Iran’s parliament supported closing Hormuz, but the strait was not broadly blocked during that conflict.</p><h3>2026: shipping largely halted</h3><p>After the new U.S. and Israeli attacks began on 28 February 2026, Iranian threats and attacks severely restricted commercial passage. This is the shipping crisis dated by this topic. Restricted passage and a de facto blockage are distinct from a legally recognized closure of an international strait.</p><p>Dependence on fossil-fuel routes carries regional conflict into wider supply and price risks. The approved AI video illustrates shipping and energy dependence; it is not documentary footage of an attack.</p>",
  "sensitivity": "sensitive",
  "sources": [
    {
      "name": "House of Commons Library: Israel-Iran April 2024",
      "url": "https://commonslibrary.parliament.uk/research-briefings/cbp-10002/",
      "category": "official",
      "reliability": "primary",
      "verified": true
    },
    {
      "name": "House of Commons Library: Israel-Iran October 2024",
      "url": "https://commonslibrary.parliament.uk/research-briefings/CBP-10113/",
      "category": "official",
      "reliability": "primary",
      "verified": true
    },
    {
      "name": "CRS: Iran Conflict and the Strait of Hormuz — August 2025",
      "url": "https://www.everycrsreport.com/files/2025-08-04_R45281_fe60a9c59825e6012014ecf9161d6665767f2060.html",
      "category": "official",
      "reliability": "primary",
      "verified": true
    },
    {
      "name": "CRS: U.S. Conflict with Iran — March 2026",
      "url": "https://www.everycrsreport.com/files/2026-03-26_R48887_de993fa1b70f2604d3f96612a7a49621e441404a.html",
      "category": "official",
      "reliability": "primary",
      "verified": true
    },
    {
      "name": "House of Commons Library: Reopening the Strait of Hormuz",
      "url": "https://commonslibrary.parliament.uk/research-briefings/cbp-10636/",
      "category": "official",
      "reliability": "primary",
      "verified": true
    }
  ]
}),
  Object.assign(makeCarbonHistoryTopic({
  "id": "carbon-history-preindustrial-carbon-cycle",
  "sequence": 170,
  "track": "science-understanding",
  "title": "Before industry: the natural carbon cycle",
  "date": "1750-01-01",
  "chronologyType": "context",
  "country": "Global",
  "region": "Pre-industrial context",
  "lat": 0,
  "lon": 0,
  "sourceName": "NASA Earth Observatory",
  "sourceUrl": "https://science.nasa.gov/earth/earth-observatory/the-carbon-cycle/",
  "summary": "Before large-scale industrial emissions, carbon already moved between the atmosphere, living organisms, soils, oceans and rocks. Plants and ocean life take up carbon; respiration, decomposition and other processes return it. These exchanges operate over very different timescales.",
  "insight": "This is a contextual chapter, not an event on a particular day. The displayed year 1750 is a reference point for the pre-industrial period. The natural carbon cycle was dynamic, not perfectly static. Burning fossil fuels adds carbon that was stored underground over geological timescales.",
  "sources": [
    {
      "name": "NASA: The Carbon Cycle",
      "url": "https://science.nasa.gov/earth/earth-observatory/the-carbon-cycle/",
      "category": "official",
      "reliability": "primary",
      "verified": true
    }
  ]
}), { hideGlobeMarker: true }),
  makeCarbonHistoryTopic({
  "id": "carbon-history-industrial-revolution",
  "sequence": 180,
  "track": "fossil-carbon-system",
  "title": "Coal and steam transform industrial production",
  "date": "1760-01-01",
  "periodEnd": "1830-12-31",
  "chronologyType": "period",
  "country": "United Kingdom",
  "region": "Britain · Industrial Revolution",
  "lat": 52.478,
  "lon": -1.902,
  "sourceName": "Science Museum",
  "sourceUrl": "https://blog.sciencemuseum.org.uk/steaming-through-the-centuries/",
  "summary": "During Britain's Industrial Revolution, coal-fired steam engines supplied mechanical power for mines and factories. Industrialization developed gradually and alongside water, wind, human and animal power; it did not begin everywhere at the same time.",
  "insight": "The period 1760–1830 follows the Science Museum's framing of the British Industrial Revolution. It is an approximate historical period, not a single invention date. The replacement AI film emphasizes coal, steam and rail transport. Its locomotive and factory details evoke later industrial development; they are illustrative rather than a literal reconstruction of Britain in 1760–1830.",
  "sources": [
    {
      "name": "Science Museum: Steaming Through the Centuries",
      "url": "https://blog.sciencemuseum.org.uk/steaming-through-the-centuries/",
      "category": "official",
      "reliability": "primary",
      "verified": true
    },
    {
      "name": "Science Museum: In Pursuit of Power",
      "url": "https://blog.sciencemuseum.org.uk/a-new-age/",
      "category": "official",
      "reliability": "primary",
      "verified": true
    }
  ]
}),
  Object.assign(makeCarbonHistoryTopic({
  "id": "carbon-history-great-acceleration",
  "sequence": 190,
  "track": "fossil-carbon-system",
  "title": "The Great Acceleration changes humanity's planetary footprint",
  "date": "1950-01-01",
  "chronologyType": "period",
  "country": "Global",
  "region": "Post-1950 world",
  "lat": 0,
  "lon": 0,
  "sourceName": "Stockholm Resilience Centre",
  "sourceUrl": "https://www.stockholmresilience.org/publications/publications/2016-04-18-the-trajectory-of-the-anthropocene-the-great-acceleration.html",
  "summary": "Many indicators of production, transport, consumption and environmental change accelerated after 1950. Researchers describe these linked socioeconomic and Earth-system trends as the Great Acceleration.",
  "insight": "Growth and responsibility were distributed unequally between societies and income groups. This chapter introduces a historical pattern, not a claim that every indicator rose everywhere at the same rate. The year 1950 is a period marker rather than a precise start date.",
  "sources": [
    {
      "name": "The trajectory of the Anthropocene: The Great Acceleration",
      "url": "https://www.stockholmresilience.org/publications/publications/2016-04-18-the-trajectory-of-the-anthropocene-the-great-acceleration.html",
      "category": "scientific",
      "reliability": "scholarly",
      "verified": true
    }
  ]
}), { hideGlobeMarker: true }),
  makeCarbonHistoryTopic({
  "id": "carbon-history-russia-ukraine-energy",
  "sequence": 200,
  "track": "energy-geopolitics",
  "title": "Russia's invasion of Ukraine exposes energy dependence",
  "date": "2022-02-24",
  "country": "Europe",
  "region": "European energy systems",
  "lat": 50.85,
  "lon": 4.35,
  "sourceName": "International Energy Agency",
  "sourceUrl": "https://www.iea.org/topics/2022-energy-crisis",
  "summary": "Russia's full-scale invasion of Ukraine in February 2022 intensified an existing global energy crisis. Reduced Russian pipeline gas deliveries pushed Europe to seek alternative supplies, including liquefied natural gas, while prices and supply pressures affected consumers beyond Europe.",
  "insight": "This is a dated historical chapter about the 2022 crisis. The supplied video is a representative reconstruction of civilian energy infrastructure, not footage of an attack, a specific terminal or current trade routes. Energy security, affordability and emissions reduction must be considered together.",
  "sensitivity": "sensitive",
  "sources": [
    {
      "name": "IEA: 2022 Energy Crisis",
      "url": "https://www.iea.org/topics/2022-energy-crisis",
      "category": "official",
      "reliability": "primary",
      "verified": true
    },
    {
      "name": "IEA: Gas Market Report Q1-2023",
      "url": "https://www.iea.org/reports/gas-market-report-q1-2023",
      "category": "official",
      "reliability": "primary",
      "verified": true
    }
  ]
}),
  Object.assign(makeCarbonHistoryTopic({
  "id": "carbon-history-shared-future-2026",
  "sequence": 210,
  "track": "policy-and-accountability",
  "title": "The future we are handing over",
  "date": "2026-12-10",
  "chronologyType": "editorial-conclusion",
  "country": "Global",
  "region": "2026 · Shared future",
  "lat": 0,
  "lon": 0,
  "sourceName": "UNEP, WMO and UNICEF",
  "sourceUrl": "https://www.unep.org/en/publications/report/emissions-gap-report-2026",
  "summary": "An editorial conclusion to Carbon History, grounded in the climate evidence available in December 2026. UNEP reports a continuing gap between climate action and agreed goals; WMO documents continuing climate impacts; UNICEF describes overlapping risks to children's lives and rights. Youth protests in 2026 connected climate justice with education, living costs and the future.",
  "insight": "<p>This editorial conclusion connects the cited climate evidence and youth voices with a call for intergenerational responsibility. Responsibility for emissions, capacity to act and exposure to harm are unequal.</p><h3>We know</h3><p>Twenty twenty-six. We know the damage. Yet we keep burning, extracting, and handing the bill to tomorrow.</p><h3>An inherited future</h3><p>Young people inherit risks they did not choose. Many look at our promises and see their future slipping away.</p><h3>The right to be heard</h3><p>They march, organize, and demand to be heard. They are asking us to protect the world they must live in.</p><h3>Responsibility</h3><p>We cannot undo every loss. But every fraction of warming matters. Their future is still our responsibility.</p><p>Youth protests bring different demands and experiences together. Reports from 2026 document calls for climate justice, education and a more secure future. Decisions taken now will shape the severity of future warming and the risks inherited by younger generations.</p>",
  "sensitivity": "sensitive",
  "reviewStatus": "editorial",
  "sources": [
    {
      "name": "UNEP: Emissions Gap Report 2026",
      "url": "https://www.unep.org/en/publications/report/emissions-gap-report-2026",
      "category": "official",
      "reliability": "primary",
      "verified": true
    },
    {
      "name": "WMO: State of the Climate Update for COP31",
      "url": "https://wmo.int/resources/publication-series/state-of-climate-update-cop/state-of-climate-update-cop31",
      "category": "official",
      "reliability": "primary",
      "verified": true
    },
    {
      "name": "UNICEF: Children's Climate Risk Report 2026",
      "url": "https://www.unicef.org/reports/childrens-climate-risk-report-2026",
      "category": "official",
      "reliability": "primary",
      "verified": true
    },
    {
      "name": "Reuters: Student protests across Europe, 20 November 2026",
      "url": "https://www.investing.com/news/world-news/student-protests-held-across-europe-with-demands-from-school-funding-to-climate-5042267",
      "category": "media",
      "reliability": "primary",
      "verified": true
    },
    {
      "name": "United Nations: Hear Us",
      "url": "https://www.un.org/en/peaceandsecurity/hear-us",
      "category": "official",
      "reliability": "primary",
      "verified": true
    }
  ]
}), { hideGlobeMarker: true, isEditorialConclusion: true }),
  makeCarbonHistoryTopic({
  "id": "carbon-history-crawford-lake-proposal-2023",
  "sequence": 145,
  "track": "science-understanding",
  "title": "Anthropocene · Why scientists chose Crawford Lake",
  "date": "2023-07-11",
  "country": "Canada",
  "region": "Crawford Lake · Milton, Ontario",
  "lat": 43.468,
  "lon": -79.948,
  "sourceName": "Brock University / Anthropocene Working Group",
  "sourceUrl": "https://brocku.ca/brock-news/2023/07/international-experts-choose-brock-led-proposal-for-crawford-lake-as-site-for-proposed-anthropocene/",
  "summary": "The Anthropocene is a proposed name for a time when human activity leaves a distinct mark in the geological record. On 11 July 2023, the Anthropocene Working Group announced Crawford Lake as its preferred reference site for a proposed Anthropocene epoch. Annual sediment layers preserve evidence of industrial pollution and nuclear-weapons fallout. This was selection of a scientific candidate, not final recognition of a new epoch.",
  "insight": "<p>Researchers count annual layers, called varves, and measure chemical and radioactive signals in sediment cores. The final proposal placed its boundary at a layer representing 1952, using an increase in plutonium fallout as the primary marker.</p><p>The international comparison also included Sihailongwan Maar Lake in China. Its plutonium record helps connect local sediment layers to a worldwide signal from atmospheric nuclear tests. Plutonium fallout and industrial fly ash are different indicators; the nuclear signal is not caused by burning coal.</p><p>Human environmental changes began much earlier. This proposed mid-twentieth-century boundary was intended as a precise reference for a geological unit, not the first human impact on nature.</p><p><a href=\"/main/carbon-history-anthropocene-decision-2024\">Continue to the 2024 decision</a></p>",
  "sources": [
    {
      "name": "Brock University: Crawford Lake selection — 11 July 2023",
      "url": "https://brocku.ca/brock-news/2023/07/international-experts-choose-brock-led-proposal-for-crawford-lake-as-site-for-proposed-anthropocene/",
      "category": "official",
      "reliability": "primary",
      "verified": true
    },
    {
      "name": "ICS: October 2023 formal proposal and supporting sites",
      "url": "https://quaternary.stratigraphy.org/working-groups/anthropocene",
      "category": "official",
      "reliability": "primary",
      "verified": true
    },
    {
      "name": "Han et al. (2023): Sihailongwan Maar Lake — UCL repository",
      "url": "https://discovery.ucl.ac.uk/id/eprint/10168947/",
      "category": "scientific",
      "reliability": "scholarly",
      "verified": true
    }
  ]
}),
  Object.assign(makeCarbonHistoryTopic({
  "id": "carbon-history-anthropocene-decision-2024",
  "sequence": 147,
  "track": "science-understanding",
  "title": "Anthropocene epoch proposal: formal rejection confirmed",
  "date": "2024-03-26",
  "country": "Global",
  "region": "International geological time scale",
  "lat": 0,
  "lon": 0,
  "sourceName": "International Commission on Stratigraphy / IUGS",
  "sourceUrl": "https://quaternary.stratigraphy.org/working-groups/anthropocene",
  "summary": "A joint IUGS–ICS statement dated 26 March 2024 confirmed rejection of the proposal to make the Anthropocene a formal epoch of the Geological Time Scale. The 2023 selection of Crawford Lake therefore did not become a ratified geological boundary.",
  "insight": "<p>The date here is the date printed on the joint statement hosted by the International Commission on Stratigraphy. It is separate from the 2023 site-selection announcement and earlier stages of the 2024 voting process.</p><p>The decision concerns the formal division of geological time. It does not erase the measured fallout, pollution, ecological changes or human influence recorded in sediments. Anthropocene continues to be used as a research and public-discussion concept.</p><p><a href=\"/main/carbon-history-crawford-lake-proposal-2023\">Review the 2023 Crawford Lake proposal</a></p>",
  "sources": [
    {
      "name": "IUGS–ICS joint statement — 26 March 2024 on the ICS site",
      "url": "https://quaternary.stratigraphy.org/working-groups/anthropocene",
      "category": "official",
      "reliability": "primary",
      "verified": true
    },
    {
      "name": "IUGS: Anthropocene decision statement",
      "url": "https://www.iugs.org/the-anthropocene-iugs-ics-statement/",
      "category": "official",
      "reliability": "primary",
      "verified": true
    }
  ]
}), { hideGlobeMarker: true })
];

// Former film URLs resolve to the single historical topic for each event.
export const CARBON_HISTORY_TOPIC_ALIASES = Object.freeze({
  "carbon-history-film-ch04-callendar-1938": "carbon-history-callendar-1938",
  "carbon-history-film-ch06-santa-barbara-1969": "carbon-history-santa-barbara-1969",
  "carbon-history-film-ch07-ipcc-1988": "carbon-history-ipcc-1988",
  "carbon-history-film-ch08-exxon-valdez-1989": "carbon-history-exxon-valdez-1989",
  "carbon-history-film-ch09-unfccc-1992": "carbon-history-unfccc-1992",
  "carbon-history-film-ch10-kyoto-1997": "carbon-history-kyoto-1997",
  "carbon-history-film-ch11-deepwater-horizon-2010": "carbon-history-deepwater-horizon-2010",
  "carbon-history-film-ch12-carbon-majors-2013": "carbon-history-carbon-majors-2013",
  "carbon-history-film-ch13-paris-agreement-2015": "carbon-history-paris-agreement-2015",
  "carbon-history-film-ch14-exxonmobil-projections-2023": "carbon-history-exxonmobil-projections-2023",
  "carbon-history-film-ch15-carbon-majors-2024": "carbon-history-carbon-majors-2024",
  "carbon-history-film-ch16-hormuz-pump-prices-2026": "carbon-history-hormuz-pump-prices-2026",
  "carbon-history-film-ch17-preindustrial-carbon-cycle": "carbon-history-preindustrial-carbon-cycle",
  "carbon-history-film-ch18-industrial-revolution": "carbon-history-industrial-revolution",
  "carbon-history-film-ch19-hormuz-pump-prices-2026": "carbon-history-hormuz-pump-prices-2026",
  "carbon-history-film-ch20-russia-ukraine-energy": "carbon-history-russia-ukraine-energy"
});

// Historical dates, rather than export filenames, determine the timeline order.
CARBON_HISTORY_TOPICS.sort((a, b) => a.date.localeCompare(b.date) || a.carbonHistory.sequence - b.carbonHistory.sequence);
CARBON_HISTORY_TOPICS.forEach((topic, index) => { topic.carbonHistory.sequence = (index + 1) * 10; });
