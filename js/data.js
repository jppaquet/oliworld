// Annonces fictives. Pour brancher de vraies annonces (avec autorisation), garde ces champs.
// near: [colonne, rangée] dans la grille de rues (décimales et négatifs permis); l'adresse vient du terrain le plus proche.
// style: bungalow | cottage | canadienne | plex | chalet | moderne | villa
export const TOWN = 'Saint-Flocon';
export const LISTINGS = [
 {id:'SF-1041',style:'canadienne',type:'Maison canadienne',near:[.45,1],price:489000,beds:3,baths:2,area:1720,lot:7400,year:1948,taxes:3280,wall:0xf3efe6,roof:0xc0392f,trim:0x2f5d50,accent:0x3f6f66,wood:0xa9713f,text:"Toit de tôle rouge, lucarnes d'origine et poêle à bois dans le salon. La cuisine a été refaite et donne sur la salle à manger."},
 {id:'SF-1042',style:'bungalow',type:'Bungalow',near:[.5,0],price:379000,beds:3,baths:1,area:1080,lot:6100,year:1967,taxes:2540,wall:0xd9b99a,roof:0x4a4f5c,trim:0xffffff,accent:0xc98a4b,wood:0xc89a63,text:"Plain-pied sur une rue tranquille. Trois chambres au même niveau, grand salon côté rue et cour bordée d'épinettes."},
 {id:'SF-1043',style:'cottage',type:'Maison à étages',near:[1.5,0],price:564000,beds:4,baths:2,area:2140,lot:6800,year:1996,taxes:4120,wall:0x5f86a8,roof:0x3c4250,trim:0xffffff,accent:0x5f86a8,wood:0xb98553,text:"Quatre chambres à l'étage, bureau au rez-de-chaussée. L'école et la patinoire se font à pied."},
 {id:'SF-1044',style:'plex',type:'Duplex',near:[2.5,1],price:629000,beds:3,baths:1,area:2380,lot:2900,year:1931,taxes:4690,wall:0x9c4a3c,roof:0x2f3340,trim:0xe9e2d4,accent:0x8a3f35,wood:0x9b6235,text:"Brique rouge et escalier extérieur sur la rue Principale. La visite montre le logement du propriétaire, sur deux niveaux."},
 {id:'SF-1045',style:'bungalow',type:'Bungalow',near:[3.5,0],price:342000,beds:2,baths:1,area:890,lot:5400,year:1959,taxes:2210,wall:0xe7d27c,roof:0x7a3b32,trim:0xffffff,accent:0xd0a93a,wood:0xc89a63,text:"Petite maison jaune, facile à chauffer. Deux chambres et une cuisine ensoleillée; idéale comme premier achat."},
 {id:'SF-1046',style:'canadienne',type:'Maison canadienne',near:[4,1.5],price:718000,beds:4,baths:2,area:2290,lot:11200,year:1922,taxes:5340,wall:0xb8bcc4,roof:0x2f6f8f,trim:0xffffff,accent:0x2f6f8f,wood:0x8d5a34,text:"Face à la rivière gelée, en bardeaux gris. Toit de tôle bleue, quatre chambres et un terrain qui descend vers l'eau."},
 {id:'SF-1047',style:'cottage',type:'Maison à étages',near:[3,2.5],price:535000,beds:3,baths:2,area:1860,lot:5900,year:2008,taxes:3890,wall:0xc65d45,roof:0x43474f,trim:0xfaf6ee,accent:0xb7553f,wood:0xbb8b5b,text:"Planches rouges et grande galerie. Trois chambres à l'étage, bureau en bas et deux salles d'eau rénovées."},
 {id:'SF-1048',style:'bungalow',type:'Bungalow',near:[2.5,3],price:415000,beds:4,baths:2,area:1290,lot:7000,year:1974,taxes:2870,wall:0xa9b89b,roof:0x4d463f,trim:0xffffff,accent:0x7f956c,wood:0xb07a48,text:"Quatre chambres et deux salles de bain de plain-pied, au bord du bois. Bon choix pour une famille qui veut éviter les escaliers."},
 {id:'SF-1049',style:'plex',type:'Duplex',near:[1,2.4],price:582000,beds:2,baths:1,area:2050,lot:2700,year:1938,taxes:4210,wall:0xc7a27a,roof:0x33363f,trim:0x3c5a4c,accent:0x6b8c7a,wood:0x9b6235,text:"Brique chamois, balcons et boiseries. Rez-de-chaussée lumineux avec bureau, deux grandes chambres au-dessus."},
 {id:'SF-1050',style:'canadienne',type:'Maison canadienne',near:[.5,3],price:455000,beds:3,baths:1,area:1540,lot:9800,year:1955,taxes:3010,wall:0x7c96b5,roof:0x39424e,trim:0xffffff,accent:0x7c96b5,wood:0xa9713f,text:"Bleue comme un matin de janvier, à la lisière du chemin des Épinettes. Galerie avant et bureau au rez-de-chaussée."}
];
/* Annonces ajoutées avec l'agrandissement du village, en format court:
   style, colonne, rangée, prix, chambres, salles de bain, pi² habitables, pi² de terrain, année, palette, description */
const PAL={ // mur, toit, boiseries, accent, plancher
 blanc:[0xf3efe6,0xb23a30,0x2f5d50,0x3f6f66,0xa9713f], bleu:[0x6f93b5,0x39424e,0xffffff,0x5f86a8,0xb98553], jaune:[0xe7cf7c,0x6a4034,0xffffff,0xd0a93a,0xc89a63], gris:[0xb8bcc4,0x2f6f8f,0xffffff,0x2f6f8f,0x8d5a34],
 rouge:[0xb9503c,0x3b4048,0xfaf6ee,0xb7553f,0xbb8b5b], vert:[0x9db08d,0x4d463f,0xffffff,0x7f956c,0xb07a48], brique:[0x9c4a3c,0x2f3340,0xe9e2d4,0x8a3f35,0x9b6235], chamois:[0xc7a27a,0x33363f,0x3c5a4c,0x6b8c7a,0x9b6235],
 turquoise:[0x5aa7a3,0x3c4250,0xffffff,0x3f8f8b,0xc08a55], rose:[0xe2a3a0,0x5b4a55,0xffffff,0xc77d80,0xb98553], lilas:[0xa79bc8,0x3f3b55,0xffffff,0x7f72ad,0xa9713f], sable:[0xdcc7a3,0x7a3b32,0xffffff,0xb98d58,0xc89a63],
 rondins:[0xa56f3f,0x3f4a43,0xf0e2c8,0x8a5a32,0xb07a48], ecorce:[0x6f4a30,0x8a2f2a,0xf0e2c8,0xa65a3a,0x9b6235], nuit:[0x3c424c,0xb07a48,0xe9ecf2,0x4a5364,0xc89a63], albatre:[0xf4f1ea,0x4a4f5c,0xffffff,0x9aa7b8,0xd0a877], pierre:[0xd8c49c,0x5a4a3e,0xfaf6ee,0xb59a6a,0xb98553], ebene:[0x4a4d56,0x25282f,0xf4f1ea,0x5d6675,0xc89a63], terre:[0xcf8f6d,0x6a3f33,0xfffaf2,0xb8704e,0xb07a48],
 neige:[0xf1f2f4,0x2b2f38,0x2b2f38,0x6c7688,0xd0a877] };
const MORE=[
 // Vieux-Village
 ['cottage',3.5,1,512000,3,1,1690,5200,1984,'turquoise',"Turquoise, avec une galerie sur la rue Principale. Trois chambres à l'étage et un bureau près de l'entrée."],
 ['bungalow',.5,2,359000,3,1,1040,5600,1962,'rose',"Plain-pied rose et coquet, à deux pas de l'église. Trois chambres et une cuisine qui donne sur la cour."],
 ['plex',3,1.5,648000,4,2,2460,3000,1926,'brique',"Duplex de brique avec escalier extérieur et balcon. Quatre chambres à l'étage, deux salles de bain."],
 ['canadienne',0,.5,476000,3,1,1610,8200,1951,'jaune',"Jaune beurre, lucarnes et poêle à bois. La galerie prend le soleil de l'après-midi."],
 ['cottage',2,2.5,547000,4,2,2020,6100,2001,'gris',"Quatre chambres sous un toit bleu, bureau au rez-de-chaussée et une salle de bain par étage."],
 ['bungalow',3.5,2,388000,3,2,1150,6300,1971,'vert',"À quelques pas du IGA : on fait l'épicerie à pied. Deux salles de bain sur un seul niveau."],
 ['cottage',4,.5,598000,3,2,1930,7700,1999,'blanc',"Sur le boulevard, avec la rivière au bout du terrain d'en face. Galerie blanche et toit rouge."],
 ['bungalow',.5,1,334000,2,1,860,4900,1955,'sable',"La plus petite de la rue Principale. Deux chambres, facile à chauffer, parfaite pour commencer."],
 ['canadienne',1,.5,529000,4,2,1980,8800,1939,'rouge',"Rouge grange, quatre chambres sous les lucarnes et un poêle à bois pour les soirs de tempête."],
 ['cottage',3.5,3,503000,3,1,1720,6000,1992,'lilas',"Maison lilas au bout du chemin des Épinettes. Bureau lumineux et trois chambres à l'étage."],
 // Le Faubourg
 ['bungalow',-.5,1,349000,3,1,1060,6700,1968,'bleu',"Bungalow bleu sur la rue Principale Ouest, à cinq minutes du concessionnaire. Trois chambres de plain-pied."],
 ['cottage',-.5,0,468000,3,2,1780,7200,1997,'rouge',"Trois chambres, deux salles de bain et une grande galerie pour regarder passer la charrue."],
 ['cottage',-1.5,1,495000,4,2,2050,7000,2004,'sable',"Quatre chambres à l'étage et un bureau en bas. La rue mène tout droit au lac."],
 ['bungalow',-1,.5,317000,2,1,840,5900,1953,'jaune',"Petite maison jaune, bien isolée. Salon côté rue et salle à manger près de la cuisine."],
 ['canadienne',-.5,2,459000,3,1,1580,9100,1946,'gris',"Bardeaux gris, toit de tôle bleue et lucarnes. Le poêle à bois chauffe tout le rez-de-chaussée."],
 ['plex',-1.5,2,556000,3,1,2200,3400,1934,'chamois',"Brique chamois, balcon et escalier extérieur. Trois grandes chambres et un bureau."],
 ['bungalow',-1,2.5,372000,4,2,1270,7600,1976,'turquoise',"Quatre chambres et deux salles de bain sans une marche à monter. Grande cour à l'arrière."],
 ['cottage',-.5,3,487000,3,1,1700,6900,1989,'bleu',"Façade bleue et galerie blanche, chemin des Épinettes Ouest. La patinoire est à deux coins de rue."],
 ['canadienne',-1.5,0,505000,4,2,1890,10400,1931,'blanc',"Blanche au toit rouge, comme sur les cartes de Noël. Quatre chambres et deux salles de bain."],
 ['moderne',-1.5,3,639000,3,2,2100,8300,2017,'neige',"Toit plat, murs blancs et grandes vitrines. Trois chambres à l'étage et bureau au rez-de-chaussée."],
 // Le Lac
 ['chalet',-2.45,.1,579000,3,2,1750,14200,1988,'rondins',"Chalet de bois rond, le lac gelé derrière la maison. Pignon vitré et terrasse à l'avant."],
 ['chalet',-3.5,.1,612000,3,2,1840,15600,1994,'ecorce',"Bois foncé et toit rouge, avec le lac dans la cour. Trois chambres sous les combles."],
 ['chalet',-2.5,1.9,548000,2,1,1420,12800,1979,'rondins',"Deux chambres, un bureau et une grande fenêtre dans le pignon. Les cabanes de pêche sont juste derrière."],
 ['chalet',-3.5,1.9,534000,3,1,1560,13100,1983,'ecorce',"Cheminée de pierre et terrasse. En hiver, on part en patins de la cour."],
 ['chalet',-3.9,1,689000,4,2,2260,18900,2006,'rondins',"Le plus grand chalet du rang Saint-Joseph : quatre chambres, deux salles de bain et vue sur la glace."],
 ['canadienne',-2,.5,566000,4,2,2010,11900,1927,'vert',"Verte, au bord du chemin du Lac. Quatre chambres, lucarnes et poêle à bois."],
 ['chalet',-2,1.5,521000,2,1,1390,11200,1975,'ecorce',"Petit chalet au bout de la rue Principale Ouest. Deux chambres et tout le lac pour terrain de jeu."],
 ['moderne',-4,.5,835000,4,2,2720,21000,2019,'nuit',"Maison noire et bois, toit plat, quatre chambres. Le rang est tranquille, la vue est large."],
 ['cottage',-3.5,2.5,498000,3,1,1690,9800,1996,'turquoise',"Tout près du lac, dans une rue sans passage. Trois chambres et une galerie à l'avant."],
 ['chalet',-3.5,3,467000,2,1,1310,12500,1972,'rondins',"Bois rond à l'orée de la forêt. Deux chambres, un bureau et beaucoup de silence."],
 // Les Hauteurs
 ['moderne',.5,-1,789000,4,2,2640,9900,2020,'neige',"Blanche, vitrée et baignée de lumière. Quatre chambres à l'étage, salon ouvert sur la rue."],
 ['moderne',1.5,-1,752000,3,2,2380,9400,2018,'nuit',"Façade noire et volume de bois au-dessus de l'entrée. L'université est juste derrière les arbres."],
 ['moderne',3.5,-1,868000,4,2,2890,10800,2022,'nuit',"La plus récente du village : quatre chambres, deux salles de bain et de grandes fenêtres partout."],
 ['cottage',-.5,-1,574000,4,2,2180,8600,2003,'gris',"Quatre chambres et un bureau, sur une rue bordée de bouleaux. Toit bleu, galerie blanche."],
 ['cottage',-1.5,-2,618000,4,2,2240,11300,2009,'rouge',"Au bout du chemin des Hauteurs, dos à la forêt. Planches rouges et quatre chambres à l'étage."],
 ['moderne',-.5,-2,819000,3,2,2560,12400,2021,'neige',"Lignes droites et toit plat, à la lisière du bois. Trois chambres et un bureau pour travailler en paix."],
 ['canadienne',4,-1.5,742000,4,2,2300,12900,1919,'blanc',"Centenaire du boulevard de la Rivière. Quatre chambres, lucarnes et poêle à bois, en face de l'eau."],
 ['bungalow',-1.5,-1,398000,3,2,1180,8100,1981,'vert',"Plain-pied vert avec deux salles de bain. La montagne se voit du bout de la rue."],
 ['chalet',-2.5,-2,544000,3,1,1620,16800,1991,'ecorce',"Chalet au toit rouge, tout en haut du village. Trois chambres et la forêt comme voisine."],
 ['cottage',-3.5,-1,529000,3,2,1810,10900,1998,'lilas',"Lilas, avec une galerie et trois chambres. Le lac est à une rue."],
 // rue OLI Paquet: seulement des villas, toutes avec spa
 ['villa',.3,-2.1,1290000,4,2,3650,19800,2018,'albatre',"Villa blanche de quatre chambres, avec une grande terrasse et un spa chauffé à côté de la maison."],
 ['villa',.7,-1.9,1185000,3,2,3280,17600,2015,'pierre',"Pierre dorée, balcon sur toute la façade et spa quatre saisons. Trois chambres à l'étage."],
 ['villa',1.3,-2.1,1450000,4,2,3940,21500,2021,'ebene',"Façade sombre, colonnes claires et garage double. Le spa fume même par grand froid."],
 ['villa',1.7,-1.9,1240000,4,2,3510,18200,2016,'albatre',"Quatre chambres, un bureau et un spa où toute la famille rentre. La terrasse prend le soleil couchant."],
 ['villa',2.3,-2.1,1375000,4,2,3780,20400,2019,'terre',"Murs terre cuite et colonnes blanches. Spa, terrasse et forêt derrière la maison."],
 ['villa',2.7,-1.9,1130000,3,2,3150,16900,2014,'pierre',"La plus abordable de la rue : trois chambres, un bureau et son spa sur la terrasse."],
 ['villa',3.3,-2.1,1595000,4,2,4120,24800,2023,'ebene',"Presque neuve, la plus grande de la rue. Quatre chambres, un spa, et la seule boule disco du village au sous-sol.",true],
 ['villa',3.75,-1.9,1690000,4,2,4050,26300,2022,'albatre',"Au bout de la rue OLI Paquet, tout près de la rivière. Quatre chambres, balcon, terrasse et spa."],
 // Les Vergers
 ['bungalow',.5,4,344000,3,1,1070,7900,1969,'rouge',"Bungalow rouge sur la rue des Cardinaux. Trois chambres et une cour assez grande pour un potager."],
 ['cottage',1.5,4,479000,3,1,1740,8200,1995,'blanc',"Galerie blanche, toit rouge et trois chambres à l'étage. La patinoire se voit presque du salon."],
 ['bungalow',2.5,4,362000,3,2,1140,7700,1978,'sable',"Deux salles de bain et trois chambres sur un seul étage. Rue calme, voisins loin."],
 ['canadienne',3.5,4,538000,4,1,1960,11500,1943,'jaune',"Ancienne maison de verger, jaune, avec lucarnes et poêle à bois. Quatre chambres."],
 ['cottage',-.5,4,464000,4,2,1970,8900,2002,'vert',"Quatre chambres, un bureau et deux salles de bain. Idéale pour une grande famille."],
 ['bungalow',-1.5,4,329000,2,1,880,8400,1957,'lilas',"Petite maison lilas de deux chambres. Peu d'entretien, beaucoup de neige à pelleter."],
 ['canadienne',.5,5,492000,3,1,1650,14700,1936,'bleu',"Au bord du rang du Verger, bleue sous son toit sombre. Trois chambres et un poêle à bois."],
 ['cottage',2.5,5,509000,3,2,1850,13900,2005,'turquoise',"Trois chambres et deux salles de bain, avec les champs de l'autre côté de la rue."],
 ['chalet',-2.5,5,486000,3,1,1540,17300,1986,'rondins',"Bois rond, cheminée de pierre et pignon vitré, au bout du rang. Trois chambres."],
 ['moderne',4,4.5,776000,3,2,2430,11800,2016,'nuit',"Noire et bois, sur le boulevard de la Rivière. Trois chambres et de grandes vitrines côté rue."] ];
const KIND={bungalow:'Bungalow',cottage:'Maison à étages',canadienne:'Maison canadienne',plex:'Duplex',chalet:'Chalet',moderne:'Maison contemporaine',villa:'Villa avec spa'};
MORE.forEach(([style,i,j,price,beds,baths,area,lot,year,pal,text,disco],k)=>{ const [wall,roof,trim,accent,wood]=PAL[pal]; LISTINGS.push({id:`SF-${1051+k}`,style,type:KIND[style],near:[i,j],price,beds,baths,area,lot,year,taxes:Math.round(price*.00072)*10,wall,roof,trim,accent,wood,text,disco}); }); // disco: le sous-sol avec poteau, piste et boule disco
export const OLD=10; // les dix premières gardent leur adresse d'origine
export const money = n => n.toLocaleString('fr-CA',{style:'currency',currency:'CAD',maximumFractionDigits:0});
