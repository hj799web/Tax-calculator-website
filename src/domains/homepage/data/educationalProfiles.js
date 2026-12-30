/* Twelve bilingual educational profiles. Spending figures are omitted unless a
 * verified service-specific allocation is presented. None is presented here. */

const fundingLimit = {
  en: 'These services are paid for through broader departmental, intergovernmental, and sometimes municipal arrangements. Fiscal Insights does not assign an entire departmental budget to this one public service. A service-specific spending figure is omitted because a verified allocation for this profile is not presented.',
  fr: 'Ces services sont financés par des arrangements ministériels, intergouvernementaux et parfois municipaux plus larges. Fiscal Insights n’attribue pas l’ensemble du budget d’un ministère à ce seul service public. Un chiffre de dépenses propre à ce service est omis, car aucune allocation vérifiée n’est présentée dans ce profil.',
}

export const EDUCATIONAL_PROFILES = [
  {
    id: 'food-safety',
    icon: 'food-safety',
    en: {
      title: 'Food safety',
      everyday: 'A grocery shopper relies on inspection, labelling, and recall notices before food reaches the kitchen.',
      service: 'Food-safety work sets standards, inspects regulated products, and communicates recalls when a hazard is identified.',
      institutions: 'Canadian Food Inspection Agency; Health Canada.',
      jurisdiction: 'The federal government sets many national food-safety rules and inspects federally regulated products. Provinces, territories, and municipalities also inspect restaurants, retail food premises, and some local production.',
      funding: fundingLimit.en,
      sources: [
        { label: 'Canadian Food Inspection Agency — Food safety for consumers', href: 'https://inspection.canada.ca/en/food-safety-consumers' },
        { label: 'Health Canada — Food safety', href: 'https://www.canada.ca/en/health-canada/services/food-nutrition/food-safety.html' },
      ],
    },
    fr: {
      title: 'Salubrité des aliments',
      everyday: 'Une personne qui fait l’épicerie s’appuie sur l’inspection, l’étiquetage et les avis de rappel avant que les aliments n’arrivent dans la cuisine.',
      service: 'Le travail de salubrité des aliments établit des normes, inspecte les produits réglementés et communique les rappels lorsqu’un danger est relevé.',
      institutions: 'Agence canadienne d’inspection des aliments; Santé Canada.',
      jurisdiction: 'Le gouvernement fédéral fixe de nombreuses règles nationales de salubrité et inspecte les produits sous réglementation fédérale. Les provinces, les territoires et les municipalités inspectent aussi les restaurants, les commerces de détail et certaines productions locales.',
      funding: fundingLimit.fr,
      sources: [
        { label: 'Agence canadienne d’inspection des aliments — Salubrité alimentaire pour les consommateurs', href: 'https://inspection.canada.ca/fr/salubrite-alimentaire-consommateurs' },
        { label: 'Santé Canada — Salubrité des aliments', href: 'https://www.canada.ca/fr/sante-canada/services/aliments-nutrition/salubrite-aliments.html' },
      ],
    },
  },
  {
    id: 'water-quality',
    icon: 'water-quality',
    en: {
      title: 'Water quality',
      everyday: 'Turning on a kitchen tap assumes that drinking water has been treated, tested, and managed to a public standard.',
      service: 'Water-quality work protects source water, supports drinking-water guidance, and monitors freshwater conditions.',
      institutions: 'Environment and Climate Change Canada; Health Canada; provincial, territorial, and municipal water authorities.',
      jurisdiction: 'The federal government provides national guidance, science, and rules for some waters under federal jurisdiction. Provinces and territories regulate most drinking-water systems. Municipalities often operate treatment and distribution.',
      funding: fundingLimit.en,
      sources: [
        { label: 'Environment and Climate Change Canada — Water', href: 'https://www.canada.ca/en/environment-climate-change/services/water-overview.html' },
        { label: 'Health Canada — Drinking water quality', href: 'https://www.canada.ca/en/health-canada/services/environmental-workplace-health/water-quality/drinking-water.html' },
      ],
    },
    fr: {
      title: 'Qualité de l’eau',
      everyday: 'Ouvrir le robinet de la cuisine suppose que l’eau potable a été traitée, analysée et gérée selon une norme publique.',
      service: 'Le travail sur la qualité de l’eau protège les sources, appuie les recommandations sur l’eau potable et surveille l’état des eaux douces.',
      institutions: 'Environnement et Changement climatique Canada; Santé Canada; autorités provinciales, territoriales et municipales de l’eau.',
      jurisdiction: 'Le gouvernement fédéral fournit des orientations, des données scientifiques et des règles nationales pour certaines eaux de compétence fédérale. Les provinces et les territoires réglementent la plupart des réseaux d’eau potable. Les municipalités exploitent souvent le traitement et la distribution.',
      funding: fundingLimit.fr,
      sources: [
        { label: 'Environnement et Changement climatique Canada — Eau', href: 'https://www.canada.ca/fr/environnement-changement-climatique/services/eau-apercu.html' },
        { label: 'Santé Canada — Qualité de l’eau potable', href: 'https://www.canada.ca/fr/sante-canada/services/sante-environnement-milieu-travail/qualite-eau/eau-potable.html' },
      ],
    },
  },
  {
    id: 'cybersecurity',
    icon: 'cybersecurity',
    en: {
      title: 'Cybersecurity',
      everyday: 'Online banking, hospital systems, and public websites depend on advice, incident response, and shared defensive practice.',
      service: 'National cybersecurity work publishes guidance, coordinates incident information, and helps protect critical systems.',
      institutions: 'Canadian Centre for Cyber Security; Communications Security Establishment.',
      jurisdiction: 'The federal government leads national cyber defence and critical-infrastructure guidance. Provinces, territories, municipalities, and private operators remain responsible for many of the systems they run.',
      funding: fundingLimit.en,
      sources: [
        { label: 'Canadian Centre for Cyber Security', href: 'https://www.cyber.gc.ca/en' },
        { label: 'Communications Security Establishment', href: 'https://www.cse-cst.gc.ca/en' },
      ],
    },
    fr: {
      title: 'Cybersécurité',
      everyday: 'Les services bancaires en ligne, les systèmes hospitaliers et les sites publics dépendent de conseils, d’une intervention en cas d’incident et de pratiques de défense communes.',
      service: 'Le travail national de cybersécurité publie des orientations, coordonne l’information sur les incidents et aide à protéger les systèmes essentiels.',
      institutions: 'Centre canadien pour la cybersécurité; Centre de la sécurité des télécommunications.',
      jurisdiction: 'Le gouvernement fédéral dirige la cyberdéfense nationale et les orientations pour les infrastructures essentielles. Les provinces, les territoires, les municipalités et les exploitants privés demeurent responsables de nombreux systèmes qu’ils gèrent.',
      funding: fundingLimit.fr,
      sources: [
        { label: 'Centre canadien pour la cybersécurité', href: 'https://www.cyber.gc.ca/fr' },
        { label: 'Centre de la sécurité des télécommunications', href: 'https://www.cse-cst.gc.ca/fr' },
      ],
    },
  },
  {
    id: 'diplomacy',
    icon: 'diplomacy',
    en: {
      title: 'Diplomacy',
      everyday: 'A passport, a consular emergency abroad, or a trade negotiation depends on a standing diplomatic service.',
      service: 'Diplomacy represents Canada, supports citizens abroad, and conducts international negotiations and cooperation.',
      institutions: 'Global Affairs Canada.',
      jurisdiction: 'Foreign affairs and international representation are federal responsibilities. Provinces and territories may maintain their own international offices, but they do not replace the federal diplomatic service.',
      funding: fundingLimit.en,
      sources: [
        { label: 'Global Affairs Canada', href: 'https://www.international.gc.ca/global-affairs-affaires-mondiales/home-accueil.aspx?lang=eng' },
        { label: 'Travel.gc.ca — Emergency assistance abroad', href: 'https://travel.gc.ca/assistance/emergency-assistance' },
      ],
    },
    fr: {
      title: 'Diplomatie',
      everyday: 'Un passeport, une urgence consulaire à l’étranger ou une négociation commerciale dépend d’un service diplomatique permanent.',
      service: 'La diplomatie représente le Canada, appuie les citoyens à l’étranger et mène des négociations et une coopération internationales.',
      institutions: 'Affaires mondiales Canada.',
      jurisdiction: 'Les affaires étrangères et la représentation internationale sont des responsabilités fédérales. Les provinces et les territoires peuvent avoir leurs propres bureaux internationaux, sans remplacer le service diplomatique fédéral.',
      funding: fundingLimit.fr,
      sources: [
        { label: 'Affaires mondiales Canada', href: 'https://www.international.gc.ca/global-affairs-affaires-mondiales/home-accueil.aspx?lang=fra' },
        { label: 'Voyage.gc.ca — Aide d’urgence à l’étranger', href: 'https://voyage.gc.ca/assistance/assistance-urgence' },
      ],
    },
  },
  {
    id: 'immigration',
    icon: 'immigration',
    en: {
      title: 'Immigration',
      everyday: 'A study permit, a work permit, or a citizenship application is processed through a public immigration system.',
      service: 'Immigration administration assesses applications, manages entry rules, and supports settlement programs with other orders of government.',
      institutions: 'Immigration, Refugees and Citizenship Canada.',
      jurisdiction: 'The federal government administers immigration and citizenship. Provinces and territories select some economic immigrants and deliver many settlement services. Municipalities often host newcomers through local services.',
      funding: fundingLimit.en,
      sources: [
        { label: 'Immigration, Refugees and Citizenship Canada', href: 'https://www.canada.ca/en/immigration-refugees-citizenship.html' },
      ],
    },
    fr: {
      title: 'Immigration',
      everyday: 'Un permis d’études, un permis de travail ou une demande de citoyenneté est traité par un système public d’immigration.',
      service: 'L’administration de l’immigration évalue les demandes, gère les règles d’entrée et appuie les programmes d’établissement avec d’autres ordres de gouvernement.',
      institutions: 'Immigration, Réfugiés et Citoyenneté Canada.',
      jurisdiction: 'Le gouvernement fédéral administre l’immigration et la citoyenneté. Les provinces et les territoires sélectionnent certains immigrants économiques et offrent de nombreux services d’établissement. Les municipalités accueillent souvent les nouveaux arrivants par des services locaux.',
      funding: fundingLimit.fr,
      sources: [
        { label: 'Immigration, Réfugiés et Citoyenneté Canada', href: 'https://www.canada.ca/fr/immigration-refugies-citoyennete.html' },
      ],
    },
  },
  {
    id: 'weather-alerts',
    icon: 'weather-alerts',
    en: {
      title: 'Weather alerts',
      everyday: 'A severe-weather warning can change a commute, a school day, or a decision to stay indoors.',
      service: 'Weather services observe conditions, issue forecasts, and publish watches and warnings for hazardous weather.',
      institutions: 'Environment and Climate Change Canada; Meteorological Service of Canada.',
      jurisdiction: 'Weather forecasting and national alerts are federal services. Provinces, territories, and municipalities use those alerts when they decide on local emergency measures.',
      funding: fundingLimit.en,
      sources: [
        { label: 'Weather.gc.ca', href: 'https://weather.gc.ca/' },
        { label: 'Environment and Climate Change Canada — Weather alerts', href: 'https://www.canada.ca/en/services/environment/weather/severeweather/weather-alerts.html' },
      ],
    },
    fr: {
      title: 'Alertes météo',
      everyday: 'Un avertissement de temps violent peut modifier un trajet, une journée d’école ou la décision de rester à l’intérieur.',
      service: 'Les services météorologiques observent les conditions, publient des prévisions et diffusent des veilles et des avertissements en cas de temps dangereux.',
      institutions: 'Environnement et Changement climatique Canada; Service météorologique du Canada.',
      jurisdiction: 'Les prévisions météorologiques et les alertes nationales sont des services fédéraux. Les provinces, les territoires et les municipalités utilisent ces alertes lorsqu’elles décident de mesures d’urgence locales.',
      funding: fundingLimit.fr,
      sources: [
        { label: 'Meteo.gc.ca', href: 'https://meteo.gc.ca/' },
        { label: 'Environnement et Changement climatique Canada — Alertes météo', href: 'https://www.canada.ca/fr/services/environnement/meteo/conditionsdangereuses/alertes-meteo.html' },
      ],
    },
  },
  {
    id: 'scientific-research',
    icon: 'scientific-research',
    en: {
      title: 'Scientific research',
      everyday: 'Public laboratories, grants, and research councils support work that later appears in medicine, engineering, and public advice.',
      service: 'Public research institutions conduct science and fund investigators whose work informs technology, health, and policy.',
      institutions: 'National Research Council Canada; Natural Sciences and Engineering Research Council; Canadian Institutes of Health Research; Social Sciences and Humanities Research Council.',
      jurisdiction: 'The federal government funds national research councils and granting agencies. Provinces and territories also fund universities, colleges, and provincial research programs.',
      funding: fundingLimit.en,
      sources: [
        { label: 'National Research Council Canada', href: 'https://nrc.canada.ca/en' },
        { label: 'Natural Sciences and Engineering Research Council of Canada', href: 'https://www.nserc-crsng.gc.ca/index_eng.asp' },
      ],
    },
    fr: {
      title: 'Recherche scientifique',
      everyday: 'Les laboratoires publics, les subventions et les conseils de recherche soutiennent des travaux qui apparaissent ensuite en médecine, en génie et dans les avis publics.',
      service: 'Les institutions publiques de recherche mènent des travaux scientifiques et financent des chercheurs dont les travaux éclairent la technologie, la santé et les politiques.',
      institutions: 'Conseil national de recherches Canada; Conseil de recherches en sciences naturelles et en génie; Instituts de recherche en santé du Canada; Conseil de recherches en sciences humaines.',
      jurisdiction: 'Le gouvernement fédéral finance les conseils nationaux de recherche et les organismes subventionnaires. Les provinces et les territoires financent aussi les universités, les collèges et des programmes de recherche provinciaux.',
      funding: fundingLimit.fr,
      sources: [
        { label: 'Conseil national de recherches Canada', href: 'https://nrc.canada.ca/fr' },
        { label: 'Conseil de recherches en sciences naturelles et en génie du Canada', href: 'https://www.nserc-crsng.gc.ca/index_fra.asp' },
      ],
    },
  },
  {
    id: 'aviation-safety',
    icon: 'aviation-safety',
    en: {
      title: 'Aviation safety',
      everyday: 'A commercial flight depends on aircraft certification, air-traffic rules, airport standards, and independent investigation when something goes wrong.',
      service: 'Aviation-safety work regulates operators, certifies equipment, and investigates accidents and incidents.',
      institutions: 'Transport Canada; Transportation Safety Board of Canada.',
      jurisdiction: 'Civil aviation safety is primarily a federal responsibility. Airport operators and provinces or municipalities may own or manage airport facilities, while federal rules govern safety.',
      funding: fundingLimit.en,
      sources: [
        { label: 'Transport Canada — Aviation', href: 'https://tc.canada.ca/en/aviation' },
        { label: 'Transportation Safety Board of Canada', href: 'https://www.tsb.gc.ca/eng/' },
      ],
    },
    fr: {
      title: 'Sécurité aérienne',
      everyday: 'Un vol commercial dépend de la certification des aéronefs, des règles de circulation aérienne, des normes aéroportuaires et d’une enquête indépendante lorsqu’un incident survient.',
      service: 'Le travail de sécurité aérienne réglemente les exploitants, certifie l’équipement et enquête sur les accidents et les incidents.',
      institutions: 'Transports Canada; Bureau de la sécurité des transports du Canada.',
      jurisdiction: 'La sécurité de l’aviation civile est principalement une responsabilité fédérale. Les exploitants d’aéroports et les provinces ou municipalités peuvent posséder ou gérer des installations aéroportuaires, tandis que les règles fédérales régissent la sécurité.',
      funding: fundingLimit.fr,
      sources: [
        { label: 'Transports Canada — Aviation', href: 'https://tc.canada.ca/fr/aviation' },
        { label: 'Bureau de la sécurité des transports du Canada', href: 'https://www.tsb.gc.ca/fra/' },
      ],
    },
  },
  {
    id: 'emergency-response',
    icon: 'emergency-response',
    en: {
      title: 'Emergency response',
      everyday: 'A flood, wildfire, or mass-casualty event draws on local first responders and, when needed, provincial and federal support.',
      service: 'Emergency management prepares for hazards, coordinates response, and supports recovery after a disaster.',
      institutions: 'Public Safety Canada; provincial and territorial emergency management organizations; municipal fire, police, and emergency services.',
      jurisdiction: 'Municipalities usually provide first response. Provinces and territories coordinate larger emergencies. The federal government supports national coordination and assistance when requested.',
      funding: fundingLimit.en,
      sources: [
        { label: 'Public Safety Canada', href: 'https://www.publicsafety.gc.ca/index-en.aspx' },
        { label: 'Get Prepared', href: 'https://www.getprepared.gc.ca/' },
      ],
    },
    fr: {
      title: 'Intervention d’urgence',
      everyday: 'Une inondation, un feu de forêt ou un événement faisant de nombreuses victimes mobilise les premiers intervenants locaux et, au besoin, un soutien provincial et fédéral.',
      service: 'La gestion des urgences prépare aux risques, coordonne l’intervention et appuie le rétablissement après une catastrophe.',
      institutions: 'Sécurité publique Canada; organisations provinciales et territoriales de gestion des urgences; services municipaux d’incendie, de police et d’urgence.',
      jurisdiction: 'Les municipalités assurent habituellement la première intervention. Les provinces et les territoires coordonnent les urgences de plus grande ampleur. Le gouvernement fédéral appuie la coordination nationale et l’aide lorsqu’elle est demandée.',
      funding: fundingLimit.fr,
      sources: [
        { label: 'Sécurité publique Canada', href: 'https://www.publicsafety.gc.ca/index-fr.aspx' },
        { label: 'Préparez-vous', href: 'https://www.preparez-vous.gc.ca/' },
      ],
    },
  },
  {
    id: 'disease-surveillance',
    icon: 'disease-surveillance',
    en: {
      title: 'Disease surveillance',
      everyday: 'Public-health notices about outbreaks, vaccines, or travel health depend on laboratories and reporting systems that watch for disease.',
      service: 'Disease surveillance collects and interprets health information so authorities can detect outbreaks and guide public-health action.',
      institutions: 'Public Health Agency of Canada; provincial and territorial public-health authorities.',
      jurisdiction: 'The federal government leads national surveillance and some quarantine measures. Provinces and territories deliver most public-health programs. Local public-health units often investigate cases in the community.',
      funding: fundingLimit.en,
      sources: [
        { label: 'Public Health Agency of Canada', href: 'https://www.canada.ca/en/public-health.html' },
      ],
    },
    fr: {
      title: 'Surveillance des maladies',
      everyday: 'Les avis de santé publique sur les éclosions, les vaccins ou la santé des voyageurs dépendent de laboratoires et de systèmes de déclaration qui surveillent les maladies.',
      service: 'La surveillance des maladies recueille et interprète des renseignements sanitaires afin que les autorités puissent détecter les éclosions et orienter l’action de santé publique.',
      institutions: 'Agence de la santé publique du Canada; autorités provinciales et territoriales de santé publique.',
      jurisdiction: 'Le gouvernement fédéral dirige la surveillance nationale et certaines mesures de quarantaine. Les provinces et les territoires offrent la plupart des programmes de santé publique. Les unités locales de santé publique enquêtent souvent sur les cas dans la collectivité.',
      funding: fundingLimit.fr,
      sources: [
        { label: 'Agence de la santé publique du Canada', href: 'https://www.canada.ca/fr/sante-publique.html' },
      ],
    },
  },
  {
    id: 'legal-rights',
    icon: 'legal-rights',
    en: {
      title: 'Legal rights',
      everyday: 'A person who needs a fair hearing, protection from discrimination, or access to a court relies on public legal institutions.',
      service: 'Legal institutions draft and administer laws, operate courts and tribunals, and protect rights set out in the Constitution and statutes.',
      institutions: 'Department of Justice Canada; courts and tribunals; Canadian Human Rights Commission.',
      jurisdiction: 'The Constitution divides law-making between Parliament and the provinces. Criminal law is federal. Property and civil rights are largely provincial. Courts at both levels hear cases.',
      funding: fundingLimit.en,
      sources: [
        { label: 'Department of Justice Canada', href: 'https://www.justice.gc.ca/eng/' },
        { label: 'Guide to the Canadian Charter of Rights and Freedoms', href: 'https://www.canada.ca/en/canadian-heritage/services/how-rights-protected/guide-canadian-charter-rights-freedoms.html' },
      ],
    },
    fr: {
      title: 'Droits juridiques',
      everyday: 'Une personne qui a besoin d’une audience équitable, d’une protection contre la discrimination ou d’un accès à un tribunal s’appuie sur des institutions juridiques publiques.',
      service: 'Les institutions juridiques rédigent et administrent les lois, font fonctionner les tribunaux et protègent les droits inscrits dans la Constitution et les lois.',
      institutions: 'Ministère de la Justice Canada; tribunaux judiciaires et administratifs; Commission canadienne des droits de la personne.',
      jurisdiction: 'La Constitution partage le pouvoir de légiférer entre le Parlement et les provinces. Le droit criminel est fédéral. La propriété et les droits civils relèvent largement des provinces. Les tribunaux des deux ordres entendent des causes.',
      funding: fundingLimit.fr,
      sources: [
        { label: 'Ministère de la Justice Canada', href: 'https://www.justice.gc.ca/fra/' },
        { label: 'Guide de la Charte canadienne des droits et libertés', href: 'https://www.canada.ca/fr/patrimoine-canadien/services/comment-droits-proteges/guide-charte-canadienne-droits-libertes.html' },
      ],
    },
  },
  {
    id: 'national-statistics',
    icon: 'national-statistics',
    en: {
      title: 'National statistics',
      everyday: 'Census counts, labour-force releases, and price indexes help households, researchers, and governments see how the country is changing.',
      service: 'National statistics collect, protect, and publish information on the population, economy, society, and environment.',
      institutions: 'Statistics Canada.',
      jurisdiction: 'Statistics Canada is the national statistical office. Provinces, territories, and municipalities also publish local statistics, often using national standards so figures can be compared.',
      funding: fundingLimit.en,
      sources: [
        { label: 'Statistics Canada', href: 'https://www.statcan.gc.ca/en/start' },
      ],
    },
    fr: {
      title: 'Statistiques nationales',
      everyday: 'Les chiffres du recensement, les publications sur la population active et les indices de prix aident les ménages, les chercheurs et les gouvernements à voir comment le pays évolue.',
      service: 'Les statistiques nationales recueillent, protègent et publient des renseignements sur la population, l’économie, la société et l’environnement.',
      institutions: 'Statistique Canada.',
      jurisdiction: 'Statistique Canada est l’organisme statistique national. Les provinces, les territoires et les municipalités publient aussi des statistiques locales, souvent selon des normes nationales afin que les chiffres puissent être comparés.',
      funding: fundingLimit.fr,
      sources: [
        { label: 'Statistique Canada', href: 'https://www.statcan.gc.ca/fr/debut' },
      ],
    },
  },
]

export function educationalProfile(id, locale) {
  const profile = EDUCATIONAL_PROFILES.find((item) => item.id === id)
  if (!profile) return null
  return {
    id: profile.id,
    icon: profile.icon,
    ...(profile[locale] || profile.en),
  }
}
