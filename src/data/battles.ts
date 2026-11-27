export interface HistoricBattle {
  name: string;
  year: string;
  coords: [number, number]; // [lon, lat]
  summary: string;
}

export const EMPIRE_BATTLES: Record<string, HistoricBattle[]> = {
  ancient_egypt: [
    { name: 'Battle of Kadesh', year: '1274 BC', coords: [36.5, 34.56], summary: 'History’s largest chariot battle between Ramesses II and the Hittites, leading to the first recorded peace treaty.' },
    { name: 'Battle of Megiddo', year: '1457 BC', coords: [35.18, 32.58], summary: 'Thutmose III marched through a risky mountain pass to stun a Canaanite coalition and secure the Levant.' },
  ],
  achaemenid: [
    { name: 'Conquest of Babylon', year: '539 BC', coords: [44.42, 32.54], summary: 'Cyrus the Great entered Babylon and issued the Cyrus Cylinder, proclaiming religious freedom across the Near East.' },
    { name: 'Battle of Thermopylae', year: '480 BC', coords: [22.54, 38.8], summary: 'Xerxes I’s imperial army forced the narrow coastal pass of Greece in one of antiquity’s most storied clashes.' },
  ],
  alexander: [
    { name: 'Battle of Gaugamela', year: '331 BC', coords: [43.25, 36.36], summary: 'Outnumbered Macedonian phalanxes and Companion cavalry shattered Darius III’s Persian host in northern Iraq.' },
    { name: 'Battle of Issus', year: '333 BC', coords: [36.17, 36.84], summary: 'Alexander led a decisive cavalry charge across the Pinarus River, opening Syria and Egypt to Macedon.' },
  ],
  carthage: [
    { name: 'Battle of Cannae', year: '216 BC', coords: [16.13, 41.3], summary: 'Hannibal Barca executed history’s textbook double-envelopment, encircling eight Roman legions in southern Italy.' },
    { name: 'Battle of Zama', year: '202 BC', coords: [9.38, 36.1], summary: 'Scipio Africanus countered Hannibal’s war elephants in Tunisia, ending the Second Punic War.' },
  ],
  han: [
    { name: 'Battle of Mobei', year: '119 BC', coords: [106.9, 47.2], summary: 'Han generals Wei Qing and Huo Qubing crossed the Gobi Desert to secure the northern Silk Road.' },
    { name: 'Battle of Red Cliffs', year: '208 AD', coords: [113.62, 29.87], summary: 'Fire ships along the Yangtze River halted Cao Cao’s northern armada, heralding the Three Kingdoms era.' },
  ],
  roman: [
    { name: 'Siege of Alesia', year: '52 BC', coords: [4.5, 47.54], summary: 'Julius Caesar built twin concentric fortifications in Gaul to defeat Vercingetorix against two armies at once.' },
    { name: 'Battle of Actium', year: '31 BC', coords: [20.74, 38.95], summary: 'Octavian’s fleet triumphed off western Greece, transforming the Roman Republic into the Roman Empire.' },
  ],
  byzantine: [
    { name: 'Siege of Constantinople', year: '717–718 AD', coords: [28.98, 41.01], summary: 'Theodosian Walls and Byzantine Greek Fire ships repelled a massive land-and-sea siege at Europe’s eastern gate.' },
    { name: 'Battle of Dara', year: '530 AD', coords: [40.95, 37.18], summary: 'General Belisarius used defensive trenches to defeat a larger Sasanian force in northern Mesopotamia.' },
  ],
  maya: [
    { name: 'Star War of Caracol vs. Tikal', year: '562 AD', coords: [-89.62, 17.22], summary: 'Caracol and Calakmul toppled Tikal in a pivotal Classic Maya “Star War” recorded on stone stelae.' },
  ],
  umayyad: [
    { name: 'Battle of Guadalete', year: '711 AD', coords: [-5.88, 36.68], summary: 'Tariq ibn Ziyad’s victory in southern Iberia launched nearly eight centuries of Al-Andalus.' },
    { name: 'Battle of Talas', year: '751 AD', coords: [72.25, 42.52], summary: 'Caliphate and Tang armies clashed in Central Asia, spreading papermaking westward across Eurasia.' },
  ],
  celtic: [
    { name: 'Battle of Bryn Glas / Menai', year: '1282 AD', coords: [-4.2, 53.21], summary: 'Welsh forces ambushed an English crossing on the Menai Strait using mountainous terrain and longspears.' },
  ],
  viking_north_sea: [
    { name: 'Battle of Assandun', year: '1016 AD', coords: [0.61, 51.62], summary: 'Cnut the Great’s victory in Essex forged the North Sea Empire uniting England, Denmark, and Norway.' },
  ],
  seljuk: [
    { name: 'Battle of Manzikert', year: '1071 AD', coords: [42.54, 39.15], summary: 'Sultan Alp Arslan defeated Byzantine Emperor Romanos IV with steppe crescent tactics, opening Anatolia to the Turks.' },
    { name: 'Battle of Dandanaqan', year: '1040 AD', coords: [61.4, 37.4], summary: 'Tughril and Chaghri Beg triumphed in Khorasan, establishing the Great Seljuk Empire.' },
  ],
  holy_roman: [
    { name: 'Battle of Lechfeld', year: '955 AD', coords: [10.87, 48.28], summary: 'Otto I rallied German duchies near Augsburg, paving the way for his imperial coronation in 962.' },
  ],
  mongol: [
    { name: 'Siege of Baghdad', year: '1258 AD', coords: [44.36, 33.31], summary: 'Hulagu Khan’s Mongol siege engines captured Abbasid Baghdad, reshaping Middle Eastern history.' },
    { name: 'Battle of Mohi', year: '1241 AD', coords: [20.91, 47.98], summary: 'Subutai and Batu Khan outmaneuvered European knights at the Sajó River bridge in Hungary.' },
  ],
  mali: [
    { name: 'Battle of Kirina', year: '1235 AD', coords: [-8.18, 12.3], summary: 'Sundiata Keita united Mandinka clans along the Niger River to found the golden Mali Empire.' },
  ],
  aztec: [
    { name: 'La Noche Triste', year: '1520 AD', coords: [-99.13, 19.43], summary: 'Aztec Eagle and Jaguar warriors drove Cortés’s forces across Tenochtitlan’s lake causeways by night.' },
  ],
  inca: [
    { name: 'Defense of Ollantaytambo', year: '1537 AD', coords: [-72.26, -13.26], summary: 'Manco Inca flooded the Sacred Valley plains to halt Spanish cavalry beneath towering Andean stone terraces.' },
  ],
  ottoman: [
    { name: 'Conquest of Constantinople', year: '1453 AD', coords: [28.98, 41.01], summary: '21-year-old Sultan Mehmed II hauled warships over greased logs into the Golden Horn, ending the Middle Ages.' },
    { name: 'Battle of Mohács', year: '1526 AD', coords: [18.68, 45.94], summary: 'Suleiman the Magnificent’s artillery and Janissaries won Central Europe in under two hours.' },
  ],
  mughal: [
    { name: 'First Battle of Panipat', year: '1526 AD', coords: [76.97, 29.39], summary: 'Babur combined Ottoman-style field artillery wagons with Timurid flanking cavalry to found the Mughal Empire.' },
  ],
  spanish: [
    { name: 'Battle of Lepanto', year: '1571 AD', coords: [21.3, 38.3], summary: 'Over 400 galleys clashed off western Greece in history’s last great oar-powered naval battle.' },
    { name: 'Defense of Cartagena de Indias', year: '1741 AD', coords: [-75.55, 10.42], summary: 'Admiral Blas de Lezo held Colombia’s Caribbean fortress against a 186-ship armada.' },
  ],
  qing: [
    { name: 'Battle of Jao Modo', year: '1696 AD', coords: [107.45, 47.75], summary: 'The Kangxi Emperor personally led Qing banners into Mongolia to defeat Dzungar ruler Galdan.' },
  ],
  zulu: [
    { name: 'Battle of Isandlwana', year: '1879 AD', coords: [30.65, -28.36], summary: '20,000 Zulu warriors executed Shaka’s “Horns of the Buffalo” encirclement to overwhelm a British column.' },
  ],
  russian: [
    { name: 'Battle of Poltava', year: '1709 AD', coords: [34.55, 49.63], summary: 'Peter the Great defeated Sweden’s Charles XII, propelling Russia to European great-power status.' },
    { name: 'Battle of Borodino', year: '1812 AD', coords: [35.82, 55.52], summary: 'Fierce clash west of Moscow during Napoleon’s ill-fated invasion of Russia.' },
  ],
  british: [
    { name: 'Battle of Trafalgar', year: '1805 AD', coords: [-6.03, 36.18], summary: 'Admiral Horatio Nelson shattered the Franco-Spanish fleet, securing a century of Royal Navy supremacy.' },
    { name: 'Battle of Waterloo', year: '1815 AD', coords: [4.41, 50.68], summary: 'Wellington and Blücher ended Napoleon’s Hundred Days in Belgium.' },
  ],
  japan: [
    { name: 'Battle of Tsushima', year: '1905 AD', coords: [129.5, 34.4], summary: 'Admiral Togo’s fleet won history’s first decisive modern steel-battleship engagement using wireless telegraphy.' },
  ],
  parthian: [
    { name: 'Battle of Carrhae', year: '53 BC', coords: [39.03, 36.86], summary: 'General Surena’s 10,000 horse archers defeated Crassus’s 40,000 Roman legionaries using the famous Parthian Shot.' },
  ],
  gupta: [
    { name: 'Northern Unification of Samudragupta', year: '350 AD', coords: [81.85, 25.43], summary: 'Celebrated on the Allahabad Pillar, Samudragupta unified the Ganges plain without a single defeat.' },
  ],
  hunnic: [
    { name: 'Battle of the Catalaunian Plains', year: '451 AD', coords: [4.25, 48.3], summary: 'Attila the Hun clashed with Roman general Flavius Aetius and Visigothic allies across Champagne.' },
  ],
  gokturk: [
    { name: 'Battle of Bukhara', year: '560 AD', coords: [64.42, 39.77], summary: 'Istämi Khagan crushed the Hephthalite Empire along the Silk Road, extending Göktürk rule to the Oxus.' },
  ],
  sasanian: [
    { name: 'Battle of Edessa', year: '260 AD', coords: [38.79, 37.16], summary: 'Shahanshah Shapur I captured Roman Emperor Valerian in battle, immortalized on Naqsh-e Rostam rock reliefs.' },
  ],
  cordoba: [
    { name: 'Campaign of Simancas', year: '939 AD', coords: [-4.83, 41.59], summary: 'Frontier clash along the Duero Valley during Caliph Abd al-Rahman III’s Iberian zenith.' },
  ],
  fatimid: [
    { name: 'Foundation March on Fustat (Cairo)', year: '969 AD', coords: [31.26, 30.05], summary: 'General Jawhar al-Siqilli entered Egypt peacefully and laid the walls of Al-Qahirah (Cairo).' },
  ],
  bulgarian: [
    { name: 'Battle of Achelous', year: '917 AD', coords: [27.64, 42.64], summary: 'Tsar Simeon I led a sweeping cavalry charge on the Black Sea coast, securing Balkan hegemony.' },
  ],
  georgian: [
    { name: 'Battle of Didgori', year: '1121 AD', coords: [44.51, 41.76], summary: 'King David IV’s “Miraculous Victory” in the Caucasus mountains inaugurated Georgia’s Golden Age.' },
    { name: 'Battle of Basian', year: '1202 AD', coords: [41.67, 39.98], summary: 'Queen Tamar’s army triumphed in eastern Anatolia, cementing Georgian regional power.' },
  ],
  almohad: [
    { name: 'Battle of Alarcos', year: '1195 AD', coords: [-4.07, 38.95], summary: 'Caliph Ya’qub al-Mansur defeated Castilian forces in La Mancha, commemorated by Marrakesh monuments.' },
  ],
  angevin: [
    { name: 'Siege of Château Gaillard', year: '1203–1204 AD', coords: [1.4, 49.24], summary: 'Dramatic six-month siege of Richard the Lionheart’s concentric cliffside fortress above the Seine.' },
  ],
  scotland: [
    { name: 'Battle of Bannockburn', year: '1314 AD', coords: [-3.91, 56.09], summary: 'Robert the Bruce’s tightly packed schiltron spear formations defeated a far larger English army.' },
  ],
  golden_horde: [
    { name: 'Battle of the Terek River', year: '1395 AD', coords: [44.6, 43.7], summary: 'Titanic steppe collision between Tokhtamysh of the Golden Horde and Timur north of the Caucasus.' },
  ],
  mamluk: [
    { name: 'Battle of Ain Jalut', year: '1260 AD', coords: [35.36, 32.55], summary: 'Qutuz and Baybars used a feigned retreat in Galilee to inflict the first major defeat on a Mongol army.' },
  ],
  ethiopian: [
    { name: 'Battle of Adwa', year: '1896 AD', coords: [38.9, 14.17], summary: 'Emperor Menelik II and Empress Taytu Betul defeated an invading Italian army, preserving Ethiopian independence.' },
  ],
  songhai: [
    { name: 'Siege of Djenné', year: '1473 AD', coords: [-4.55, 13.9], summary: 'Sonni Ali used a 400-boat Niger River fleet to bring the wealthy trading city into Songhai.' },
  ],
  joseon: [
    { name: 'Battle of Myeongnyang', year: '1597 AD', coords: [126.3, 34.57], summary: 'With just 13 ships against 133+, Admiral Yi Sun-sin used tidal currents in the strait to win without losing a single ship.' },
  ],
  kazakh: [
    { name: 'Battle of Orbulaq', year: '1643 AD', coords: [79.2, 44.3], summary: 'Salqam Jangir Khan held a mountain gorge with 600 matchlock warriors against 50,000 Dzungar horsemen.' },
  ],
  iroquois: [
    { name: 'Great Peace of Montreal', year: '1701 AD', coords: [-73.56, 45.5], summary: '1,300 delegates from 39 Indigenous nations and New France signed a landmark diplomatic treaty.' },
  ],
  sokoto: [
    { name: 'Battle of Tabkin Kwatto', year: '1804 AD', coords: [5.05, 13.35], summary: 'Outnumbered archers led by Usman dan Fodio’s followers won the founding victory of the Sokoto Caliphate.' },
  ],
  abbasid: [
    { name: 'Battle of the Great Zab', year: '750 AD', coords: [43.35, 35.99], summary: 'Decisive victory in northern Iraq that established the Abbasid Caliphate and led to the founding of Baghdad.' },
  ],
  tang: [
    { name: 'Yinshan Campaign', year: '630 AD', coords: [110.5, 41.2], summary: 'General Li Jing marched across wintry steppes, earning Emperor Taizong the title “Heavenly Khagan”.' },
  ],
  chola: [
    { name: 'Southeast Asian Naval Expedition', year: '1025 AD', coords: [100.35, 6.12], summary: 'Rajendra Chola I sailed an ocean fleet across the Bay of Bengal to capture Srivijaya’s strait ports.' },
  ],
  khmer: [
    { name: 'Naval Battle of Tonlé Sap', year: '1181 AD', coords: [103.9, 13.0], summary: 'Jayavarman VII defeated Cham river fleets on Cambodia’s great lake, immortalized on Bayon temple reliefs.' },
  ],
  timurid: [
    { name: 'Battle of Ankara', year: '1402 AD', coords: [33.02, 40.13], summary: 'Timur’s war elephants and steppe cavalry defeated Ottoman Sultan Bayezid I in central Anatolia.' },
  ],
  ming: [
    { name: 'Battle of Lake Poyang', year: '1363 AD', coords: [116.18, 29.1], summary: 'Zhu Yuanzhang’s fireboats triumphed in one of history’s largest naval battles, founding the Ming Dynasty.' },
  ],
  polish_lithuanian: [
    { name: 'Relief of Vienna', year: '1683 AD', coords: [16.34, 48.28], summary: 'King John III Sobieski led history’s largest cavalry charge — 18,000 horsemen spearheaded by 3,000 Winged Hussars.' },
  ],
  ayutthaya: [
    { name: 'Battle of Nong Sarai', year: '1593 AD', coords: [100.05, 14.62], summary: 'King Naresuan fought a legendary royal war-elephant duel to restore Siamese independence.' },
  ],
  dutch: [
    { name: 'Raid on the Medway', year: '1667 AD', coords: [0.53, 51.4], summary: 'Admiral Michiel de Ruyter sailed boldly up the Thames estuary to secure favorable peace terms for the Dutch Republic.' },
  ],
  comanche: [
    { name: 'Spanish–Comanche Peace of Santa Fe', year: '1786 AD', coords: [-105.94, 35.69], summary: 'After sweeping plains victories, Comanche leaders negotiated trade and tribute access across New Mexico.' },
  ],
  portuguese: [
    { name: 'Battle of Diu', year: '1509 AD', coords: [70.99, 20.71], summary: 'Portuguese caravels and carracks established Indian Ocean maritime trade dominance.' },
  ],
  austro_hungarian: [
    { name: 'Battles of the Isonzo', year: '1915–1917 AD', coords: [13.63, 46.08], summary: 'Twelve grueling Alpine offensives fought along the emerald Soča/Isonzo River valley.' },
  ],
  german: [
    { name: 'Battle of Sedan', year: '1870 AD', coords: [4.94, 49.7], summary: 'Moltke’s railway mobilization and Krupp artillery led directly to German unification in 1871.' },
  ],
  french_colonial: [
    { name: 'Battle of Austerlitz', year: '1805 AD', coords: [16.76, 49.13], summary: 'Napoleon’s tactical masterpiece (“Battle of the Three Emperors”) on the Pratzen Heights.' },
  ],
  ussr: [
    { name: 'Battle of Stalingrad', year: '1942–1943 AD', coords: [44.51, 48.71], summary: 'Operation Uranus encircled the Axis 6th Army on the Volga, turning the tide of World War II.' },
    { name: 'Battle of Kursk', year: '1943 AD', coords: [36.19, 51.73], summary: 'History’s largest armored tank engagement ended Axis offensive power on the Eastern Front.' },
  ],
};
