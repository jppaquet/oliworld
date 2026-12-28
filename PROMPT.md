# Prompt : recrée « Oliworld » à partir de zéro

Tu es un agent de code. Construis au complet le site décrit ici. Tu n'as accès ni au projet d'origine ni à ses fichiers : tout ce qu'il te faut est dans ce document. Pour ce qui est marqué « libre », décide toi-même, sans demander.

## 1. Le projet

**Oliworld** est un jeu 3D en monde ouvert, dans le navigateur. On part en auto dans un village québécois enneigé et fictif, **Saint-Flocon**, et on fait ce qu'on veut. Visiter les maisons à vendre est une activité parmi d'autres : on s'arrête devant une maison, on y entre à la première personne et on la visite du sous-sol à l'étage. Le village offre deux patinoires où l'on joue au hockey, une université, deux écoles, deux garderies, trois parcs avec des modules pour enfants, une montagne de ski, un concessionnaire d'autos, un garage et une épicerie. On peut déneiger les rues avec une charrue, lancer des boules de neige aux passants et, à pied, sauter et grimper presque partout : bancs de neige, autos, toits, modules de jeu.

- **Public :** grand public, sur ordinateur, tablette et téléphone.
- **Langue :** tout est en français québécois, au « tu ». Nombres, prix et décimales au format `fr-CA` (« 489 000 $ », « 25,9 s »).
- **Contenu fictif :** le village, les annonces, les écoles, les garderies, les équipes et les marques d'autos sont inventés, comme les commerces, sauf le nom de l'épicerie (section 21). L'écran d'accueil dit que le monde et les annonces sont fictifs.

## 2. Ce qui est figé, ce qui est libre

**Figé.** Le contenu (textes, noms, adresses, prix), les règles, les chiffres, les touches, les comportements, les contraintes techniques et les critères d'acceptation de ce document.

**Libre. Donne au projet un style qui t'est propre.** Choisis une direction artistique cohérente et tiens-la partout :

- palette, typographie, forme des boutons, panneaux, fenêtres et icônes;
- mise en page de l'interface, tant que la section 16 est respectée;
- style 3D : niveau de détail, matériaux, contours, textures, proportions décoratives;
- ciel, heure du jour, lumière, brume, effets de neige;
- apparence des maisons, bâtiments, autos, personnages, meubles et modules de jeu;
- composition musicale du disco et timbre du moteur;
- organisation des fichiers et noms internes.

Les dimensions en mètres servent au jeu (collisions, distances, repères). Respecte-les pour l'emprise au sol et les zones d'action; les volumes décoratifs sont à toi.

**Quelques couleurs sont figées, parce qu'elles sont demandées ou qu'elles ont un sens :**

| Élément | Couleur | Raison |
|---|---|---|
| Tapis du sous-sol | mauve | demande explicite |
| Barre d'argent | fond blanc | demande explicite |
| Pistes de ski | rond vert, carré bleu, losange noir | code de difficulté nord-américain |
| Façades de certaines annonces | voir section 5 | la description de la maison nomme la couleur |
| Peintures d'autos | orange, rouge, bleu, vert, jaune, blanc, noir, bleu ciel | choix offerts à l'achat (nuances libres) |
| Boule disco et rubans de LED | multicolores et changeants | c'est un disco |

## 3. Contraintes techniques

- Site **statique, sans étape de build** : HTML, CSS et modules ES servis tels quels. Il doit fonctionner avec `python3 -m http.server`.
- **Three.js épinglé exactement à 0.186.1**, chargé par import map (`https://cdn.jsdelivr.net/npm/three@0.186.1/build/three.module.min.js`). Aucune plage de versions, aucune autre bibliothèque JavaScript, aucun serveur applicatif, aucun compte.
- **Tout est procédural :** géométries, textures (canvas ou shader), musique et sons (Web Audio). Aucun modèle 3D ni fichier audio. Les seuls fichiers médias sont les photos d'intérieur et quelques textures (matières et ciel), toutes CC0, avec leur source dans les crédits du jeu.
- Fusionne les petites pièces statiques en peu de maillages et utilise l'instanciation pour les objets répétés (sapins de la montagne, chaises du télésiège, passants, enfants). Vise 60 images par seconde ou plus sur un ordinateur récent à 1280 × 760.
- Limite le pas de temps à 0,05 s par image. Libère géométries, matériaux et textures quand on quitte une maison.
- Le jeu est en pause quand une fenêtre (dialogue) est ouverte ou que l'onglet est caché.
- Si WebGL ne démarre pas, l'accueil affiche « La 3D n'a pas démarré » et « Active l'accélération matérielle (WebGL) dans ton navigateur, puis recharge la page. »
- Un `README.md` dit comment lancer le site et décrit chaque module en une ligne.

**Repère du monde :** unités en mètres, x vers l'est, z vers le sud, y vers le haut. Un cap `h` regarde vers `(sin h, cos h)`.

**Hasard déterministe :** le village et les plans de maisons sont identiques à chaque chargement. Utilise ce générateur, avec une graine fixe par système :

```js
function rng(seed){ return () => { seed|=0; seed=seed+0x6D2B79F5|0; let t=Math.imul(seed^seed>>>15,1|seed); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
```

## 4. Le village

Cette section décrit le **vieux village**, à bâtir en premier et à garder tel quel. La section 24 l'agrandit de tous les côtés sauf vers la rivière.

### Rues

Grille de 5 colonnes (i = 0 à 4) et 4 rangées (j = 0 à 3) de carrefours, légèrement déformée :

```
x = (i − 2) × 122 + sin(1,7 j + i) × 13
z = (j − 1,5) × 108 + sin(1,25 i + 0,6 j) × 15
```

- Rangées, du nord au sud : **rue des Érables, rue Principale, rue du Quai, chemin des Épinettes**.
- Colonnes, d'ouest en est : **rue de l'Église, avenue du Moulin, rue des Pionniers, rue de la Patinoire, boulevard de la Rivière**.
- Chaque paire de carrefours voisins est reliée par un segment droit, **sauf** sur la rue de la Patinoire entre les rangées 0 et 1. Total : 30 segments.
- Ordre de création des segments, important pour les terrains : d'abord les 16 segments est-ouest, rangée par rangée, puis les 14 segments nord-sud, colonne par colonne.
- Numéro de base d'un segment : 100 + 120 × son rang le long de la rue (i ou j).
- Chaussée de 8,2 m, accotement de 11 m au total. On est « dans la neige » à plus de 5,2 m de l'axe de la rue la plus proche.
- Ligne centrale pointillée, lampadaires aux 36 m en alternance, bancs de neige à 5,9 m de l'axe avec une ouverture devant chaque entrée de garage. Les bancs de neige font partie de la neige au sol (section 25) : en auto on passe au travers, à pied on monte dessus, et la charrue les enlève.
- À chaque carrefour, un poteau avec les deux noms de rue. Un panneau « Bienvenue à Saint-Flocon » à l'entrée sud-ouest du village agrandi.

Coordonnées à obtenir (x, z) :

| | i = 0 | 1 | 2 | 3 | 4 |
|---|---|---|---|---|---|
| j = 0 | −244,0 ; −162,0 | −111,1 ; −147,8 | 11,8 ; −153,0 | 123,8 ; −170,6 | 234,2 ; −176,4 |
| j = 1 | −231,1 ; −45,5 | −116,4 ; −39,6 | −6,9 ; −53,4 | 109,0 ; −68,0 | 236,8 ; −63,5 |
| j = 2 | −247,3 ; 68,0 | −134,4 ; 63,6 | −10,0 ; 46,1 | 123,5 ; 39,4 | 255,7 ; 52,8 |
| j = 3 | −256,0 ; 176,6 | −124,4 ; 163,4 | 9,5 ; 148,3 | 134,6 ; 152,0 | 248,1 ; 169,4 |

### Terrains

Pour chaque segment, dans l'ordre, pour chaque côté (+1 puis −1), pour t = 22, 43, 64… jusqu'à longueur − 20 : centre du terrain à 17 m de l'axe, normale `n = (−dz, dx) × côté`. Saute le terrain s'il est :

- à moins de 18,5 m d'un terrain déjà posé;
- à moins de 14,5 m d'une autre rue;
- à moins de 54 m du centre du parc.

Tu dois obtenir **200 terrains**. Numéro civique : `((base + arrondi(t)) & ~1) | (côté > 0 ? 1 : 0)`. Les numéros impairs sont donc au sud des rues est-ouest et à l'ouest des rues nord-sud. La façade regarde la rue.

Les lieux spéciaux prennent la place de 16 de ces terrains, qui restent vides : sur le segment de la patinoire, côté +1, ceux dont le t est à moins de 29 m du milieu du segment; sur celui de l'université, côté −1, à moins de 40 m du milieu; et tout le côté −1 des segments du concessionnaire et de l'épicerie. Calcule les 200 terrains avant d'en libérer : les autres ne doivent pas bouger.

### Bâtiments ordinaires

| Style | Largeur × profondeur × hauteur des murs (m) | Traits à respecter |
|---|---|---|
| bungalow | 13 × 9 × 3,1 | un étage, toit à pignon bas |
| cottage | 9,6 × 9 × 5,8 | deux étages, pignon vers la rue, galerie avant |
| canadienne | 12 × 8,6 × 3,3 | grand toit pentu, trois lucarnes, galerie, deux cheminées |
| plex | 9 × 10,5 × 6,6 | duplex à toit plat, balcon et escalier extérieur |
| commerce | 11 × 9 × 4,2 | vitrines, auvent, enseigne |

- Rue Principale : environ une moitié de plex, un quart de cottages, un quart de canadiennes. Ailleurs : une moitié de bungalows, un quart de cottages, un quart de canadiennes.
- Trois commerces fermés au public : **Quincaillerie Roy** (123, rue Principale), **Café Flocon** (143) et **Dépanneur Chez Ti-Guy** (185).
- Entrées de garage d'un côté ou de l'autre selon le numéro, autos stationnées, arbres, quelques bonshommes de neige, fumée aux cheminées.
- Toutes les maisons sont solides, toit compris : on peut marcher dessus (section 28).

### Décor

- **Parc** centré sur la moyenne des quatre carrefours (1,1) (2,1) (1,2) (2,2), soit (−66,9 ; 4,2) : une église à clocher au nord-ouest et une petite patinoire de 16 × 30 m au sud-est, avec deux filets et une partie entre voisins (section 26).
- **Rivière gelée** à l'est, à partir de x ≈ 325, large d'environ 110 m, avec 14 cabanes de pêche colorées.
- Environ 500 arbres autour du village, montagnes à l'horizon, neige qui tombe.

### Un village réaliste

Le style reste le tien, mais le village doit avoir l'air vrai : on doit y croire à pied, à un mètre d'un mur.

- **Matières.** Clin, brique, pierre, bardeaux, bois, béton, asphalte, écorce, glace et neige ont chacun leur couleur, leur relief et leurs reflets, à l'échelle réelle. Une seule matière partagée pour tout le village, avec un numéro de matière par sommet, garde le nombre d'appels de dessin bas.
- **Fenêtres.** Cadres en relief, reflets du ciel, et derrière la vitre une pièce simulée (murs, rideaux ou stores, lampes allumées dans certaines), calculée dans le shader.
- **Hiver.** Neige épaisse et arrondie sur les toits, rebords, haies et clôtures, glaçons; dans les rues, traces de roues, gadoue, sel et bancs salis; ombres de contact au pied des murs.
- **Rue.** Poteaux de bois et fils électriques jusqu'aux maisons, panneaux ARRÊT, bornes-fontaines, trottoirs dans le vieux village (les passants y marchent), numéros civiques lisibles. Place les poteaux du côté où il y a le moins de maisons à vendre, pour ne pas cacher les façades.
- **Terrains.** Haies, clôtures, cabanons, abris d'auto, bacs. Une église de pierre au toit de tôle, écoles et épicerie en brique, commerces avec vitrines et enseignes de noms inventés.
- **Arbres.** Sapins aux branches enneigées, érables et bouleaux nus. Modèles complets de près, images tournées vers la caméra au loin.
- **Ciel et lumière.** Vrai ciel photographié, soleil bas d'hiver, ombres longues, lumière du ciel tirée de la même image, brume plus chaude du côté du soleil.
- **Fluidité.** Mesure le temps par image et baisse seul la qualité au besoin : d'abord la finesse de l'image, puis celle des ombres, puis la distance des arbres complets.
- Rues, adresses, positions, collisions et emprises ne changent pas : un ajout décoratif ne doit jamais puiser dans le hasard qui place les maisons.

### Emplacement des lieux

| Lieu | Segment | Côté et recul du centre | Centre (x, z) |
|---|---|---|---|
| Patinoire des Épinettes | chemin des Épinettes, carrefours 1 à 2, au milieu | sud, 20,5 m | (−55,1 ; 176,2) |
| Université BOBINE | rue des Érables, carrefours 2 à 3, au milieu | nord, 36 m | (62,3 ; −197,4) |
| Autos Saint-Flocon | rue Principale, carrefours 1 à 2, au milieu | nord, 26 m | (−64,9 ; −72,3) |
| Garage Ti-Boulon | rue Principale, juste à droite du concessionnaire (39,5 m à droite de son centre, vu de la rue) | nord, 25,5 m | (−25,7 ; −76,7) |
| Épicerie IGA | rue du Quai, carrefours 2 à 3, au milieu | nord, 30 m | (55,2 ; 12,8) |
| Mont Saint-Flocon | de l'autre côté de la rivière | sommet | (775 ; 0) |

Pour chacun des cinq premiers, les coordonnées locales plus bas ont x le long de la rue et +z vers la rue, origine au centre. Les écoles, les garderies et les parcs sont dans les nouveaux quartiers (section 29).

**Départ du joueur :** rue Principale, premier segment, 52 m avant l'avenue du Moulin, voie de droite, vers l'est, soit environ (−168,5 ; −40,3).

## 5. Les dix premières annonces

Les 58 autres sont à la section 24.

La position `[colonne, rangée]` est interpolée (bilinéaire) dans la grille des carrefours. L'annonce prend le terrain libre le plus proche, dans l'ordre du tableau. Tu dois retrouver les adresses et les centres de terrain indiqués.

| Id | Type (style) | Position | Adresse obtenue | Centre (x ; z) | Prix | Ch. | Sdb | Surface (pi²) | Terrain (pi²) | Année | Taxes |
|---|---|---|---|---|---|---|---|---|---|---|---|
| SF-1041 | Maison canadienne (canadienne) | [0,45 ; 1] | 142, rue Principale | −187,3 ; −60,3 | 489 000 $ | 3 | 2 | 1 720 | 7 400 | 1948 | 3 280 $ |
| SF-1042 | Bungalow (bungalow) | [0,5 ; 0] | 165, rue des Érables | −182,2 ; −138,3 | 379 000 $ | 3 | 1 | 1 080 | 6 100 | 1967 | 2 540 $ |
| SF-1043 | Maison à étages (cottage) | [1,5 ; 0] | 285, rue des Érables | −46,4 ; −133,5 | 564 000 $ | 4 | 2 | 2 140 | 6 800 | 1996 | 4 120 $ |
| SF-1044 | Duplex (plex) | [2,5 ; 1] | 404, rue Principale | 54,5 ; −78,3 | 629 000 $ | 3 | 1 | 2 380 | 2 900 | 1931 | 4 690 $ |
| SF-1045 | Bungalow (bungalow) | [3,5 ; 0] | 525, rue des Érables | 188,6 ; −157,0 | 342 000 $ | 2 | 1 | 890 | 5 400 | 1959 | 2 210 $ |
| SF-1046 | Maison canadienne (canadienne) | [4 ; 1,5] | 285, boulevard de la Rivière | 230,3 ; 2,4 | 718 000 $ | 4 | 2 | 2 290 | 11 200 | 1922 | 5 340 $ |
| SF-1047 | Maison à étages (cottage) | [3 ; 2,5] | 404, rue de la Patinoire | 146,7 ; 101,4 | 535 000 $ | 3 | 2 | 1 860 | 5 900 | 2008 | 3 890 $ |
| SF-1048 | Bungalow (bungalow) | [2,5 ; 3] | 404, chemin des Épinettes | 74,0 ; 133,2 | 415 000 $ | 4 | 2 | 1 290 | 7 000 | 1974 | 2 870 $ |
| SF-1049 | Duplex (plex) | [1 ; 2,4] | 383, avenue du Moulin | −147,0 ; 108,0 | 582 000 $ | 2 | 1 | 2 050 | 2 700 | 1938 | 4 210 $ |
| SF-1050 | Maison canadienne (canadienne) | [0,5 ; 3] | 165, chemin des Épinettes | −190,7 ; 187,1 | 455 000 $ | 3 | 1 | 1 540 | 9 800 | 1955 | 3 010 $ |

Descriptions, à reprendre mot pour mot :

- **SF-1041 :** « Toit de tôle rouge, lucarnes d'origine et poêle à bois dans le salon. La cuisine a été refaite et donne sur la salle à manger. »
- **SF-1042 :** « Plain-pied sur une rue tranquille. Trois chambres au même niveau, grand salon côté rue et cour bordée d'épinettes. »
- **SF-1043 :** « Quatre chambres à l'étage, bureau au rez-de-chaussée. L'école et la patinoire se font à pied. »
- **SF-1044 :** « Brique rouge et escalier extérieur sur la rue Principale. La visite montre le logement du propriétaire, sur deux niveaux. »
- **SF-1045 :** « Petite maison jaune, facile à chauffer. Deux chambres et une cuisine ensoleillée; idéale comme premier achat. »
- **SF-1046 :** « Face à la rivière gelée, en bardeaux gris. Toit de tôle bleue, quatre chambres et un terrain qui descend vers l'eau. »
- **SF-1047 :** « Planches rouges et grande galerie. Trois chambres à l'étage, bureau en bas et deux salles d'eau rénovées. »
- **SF-1048 :** « Quatre chambres et deux salles de bain de plain-pied, au bord du bois. Bon choix pour une famille qui veut éviter les escaliers. »
- **SF-1049 :** « Brique chamois, balcons et boiseries. Rez-de-chaussée lumineux avec bureau, deux grandes chambres au-dessus. »
- **SF-1050 :** « Bleue comme un matin de janvier, à la lisière du chemin des Épinettes. Galerie avant et bureau au rez-de-chaussée. »

Couleurs extérieures imposées par ces textes : SF-1041 toit de tôle rouge; SF-1044 brique rouge; SF-1045 murs jaunes; SF-1046 bardeaux gris et toit bleu; SF-1047 planches rouges; SF-1049 brique chamois; SF-1050 murs bleus. Les autres sont libres.

Devant chaque maison à vendre : une enseigne « À vendre », le prix, « Visite libre, entrez ». Au-dessus : une étiquette de prix flottante, lisible à travers le décor, visible jusqu'à 200 m avec un fondu sur les 60 derniers mètres, plus grosse et toujours visible pour la destination.

## 6. Conduite

Sept modèles se conduisent (section 14). Notations : `max`, `acc`, `neige`, `virage`, `largeur`, `longueur` viennent du modèle; `f` est la vitesse avant et `l` la vitesse latérale, en m/s.

- Accélération `acc`. Freinage par la touche opposée : 22 m/s². Sans gaz : décélération de 2,6 m/s². Frein à main (Maj) : 18 m/s². Marche arrière : 6 m/s au plus.
- Vitesse maximale `max` sur la chaussée, `neige` hors chaussée. Au-dessus de la limite, l'excédent baisse de 3 par seconde (exponentiel). La vitesse affichée est la vraie.
- Volant lissé à 7 par seconde. Vitesse de rotation : `volant × borne(f/6, −1, 1) × (2,1 − 0,95 × min(1, |f|/19)) × virage / (1 + 0,02 × max(0, |f| − 19))` rad/s.
- Glisse latérale amortie à 5,5 par seconde, 1,6 avec le frein à main.
- **Collisions :** cercles et boîtes orientées pour le décor. L'auto est représentée par des cercles de rayon largeur/2 + 0,05 placés à ±(longueur − largeur)/2 sur son axe, plus un au centre quand cet écart dépasse 1,5 m. À l'impact, retire 1,25 fois la composante normale et garde 93 % du reste.
- Limites du monde : x de −795 à 386,8, z de −468 à 462 (village agrandi).
- « Hors chaussée » veut dire à plus de 5,2 m de l'axe **et** dans plus de 2 cm de neige : un passage gratté par la charrue se roule comme une rue, mais pas les traces de pneus.
- Caméra de poursuite : 7,6 m derrière (× facteur du modèle) + 0,1 × vitesse, 3,1 m de haut. On peut regarder autour en glissant; la vue revient derrière l'auto quand on roule.
- **T** replace l'auto au centre de la rue la plus proche, dans son axe. Si elle y est déjà, affiche plutôt « Pour sauter, débarque d'abord avec Espace, puis appuie encore sur Espace ».
- **Mode drift :** voir la section 22.
- L'accueil montre le vrai monde en mouvement derrière le nom du jeu : la rue Principale vue d'en haut avec le mont au fond, les matchs de hockey en cours, l'auto du joueur (voir « Accueil et aide »).

## 7. À pied

- **Espace** fait débarquer. Si l'auto roule à plus de 1,2 m/s, elle freine d'abord et on débarque sous 0,5 m/s. On sort du côté conducteur; sinon côté passager, puis derrière, puis devant, selon la place libre.
- Première personne, yeux à 1,68 m, marche 3,8 m/s, course 7,5 m/s (Maj, deux fois W, ou le pouce poussé à fond ; départ et arrêt progressifs, vue élargie de 8°, balancement plus fort), rayon de collision 0,35 m. Maisons, arbres, poteaux, clôtures et sa propre auto sont solides. On marche sur la neige, bancs compris.
- **Espace** saute et grimpe : voir la section 28.
- **E** à 3,6 m ou moins de l'auto : on remonte. Si une maison, l'épicerie ou le garage est aussi à portée de E, il faut regarder l'auto; le bouton qui n'agit pas perd sa touche. Plus loin : « Ton auto est à N m. Le point orange la montre sur la carte. » Adapte la couleur citée à ta carte.

## 8. Itinéraire et cartes

- Plus court chemin (Dijkstra) sur le réseau de rues, recalculé environ 8 fois par seconde, avec flèches au sol aux 4 m et un panneau d'instructions :
  - « À gauche dans 160 m, rue des Pionniers » ou « À droite… » pour un virage de plus de 0,6 rad;
  - « Tout droit sur N m », « Fais demi-tour », « Tu es arrivé » (moins de 13 m);
  - distances arrondies à 10 m, minimum 10 m; un bouton « Arrêter ».
- Arrivé à moins de 13 m d'un lieu (patinoire, université, concessionnaire, garage, épicerie, école, garderie, parc, rue OLI Paquet), l'itinéraire s'arrête et un message d'accueil s'affiche.
- **Mini-carte** ronde, le nord en haut, centrée sur le joueur, 210 m de large : rues, maisons, annonces, destination, tracé, lieux, position et direction du joueur, auto laissée derrière. Un clic ouvre les annonces.
- **Grande carte** dans la fenêtre des annonces : tout le village, la montagne, les noms de rues et de lieux. Boutons + et −, roulette ou deux doigts pour zoomer (de 1 à 7 fois), glisser pour déplacer. Les noms gardent la même taille à l'écran; un nom qui en toucherait un autre attend qu'on zoome. Un clic sur une annonce ouvre sa fiche; sur un lieu, il lance l'itinéraire; sur la montagne, il amène au ski.

Messages d'arrivée :

- « Bienvenue sur la rue OLI Paquet : que des villas, toutes avec un spa »
- « Tu es à la patinoire : les Flocons jouent contre les Tuques. Appuie sur Q pour embarquer sur la glace »
- « Bienvenue à l'Université BOBINE ! Débarque pour te promener sur le campus »
- « Te voilà chez Autos Saint-Flocon. Appuie sur C pour voir les autos »
- « Te voilà au garage Ti-Boulon. Appuie sur E pour entrer avec ton auto »
- « Te voilà au IGA. Appuie sur E pour entrer faire ton épicerie »
- « Te voilà à l'École des Flocons. La cour est derrière : débarque et va jouer dans les modules », même phrase pour l'École du Verger
- « Te voilà à la Garderie La Tuque à pompon. Débarque et va voir la cour, elle a un trampoline », même phrase pour l'autre garderie
- « Te voilà au Parc du Lac. Débarque pour jouer dans les modules », même phrase pour les deux autres parcs

## 9. Annonces, fiche et photos

**Près d'une maison** (en auto, à moins de 14 m de son point d'arrêt sur la rue; à pied, à moins de 14 m du centre du terrain), une carte montre la façade, le prix, l'adresse, le type et les caractéristiques, avec « Entrer » (E) et « Fiche » (F). La façade est un rendu 3D fait au démarrage.

**Fenêtre des annonces** (L) :

- grande carte, puis « À voir aussi » : « Aller à la rue OLI Paquet », « Aller au parc », « Aller à une école », « Aller à une garderie », « Aller à la patinoire », « Aller au IGA », « Aller au concessionnaire », « Aller au garage », « Aller skier au mont Saint-Flocon », « Aller à l'Université BOBINE ». Pour un parc, une école ou une garderie, on va au plus proche;
- filtres : prix maximum (400 000, 500 000, 600 000, 800 000, 1 200 000 $), chambres (3 et plus, 4 et plus), type, secteur (section 24), tri par prix croissant ou décroissant, favoris seulement. Ils agissent aussi sur les cartes, les étiquettes flottantes et la carte de proximité;
- titre « N maisons à vendre »; si aucune : « Aucune maison ne correspond. Augmente le prix maximum ou enlève un filtre. »;
- par annonce : « M'y conduire » et « Voir la fiche ». « M'y conduire » fait d'abord sortir de la maison, de l'épicerie, du garage ou du ski.

**Fiche** (F) : façade, prix, adresse, ville et numéro, description, « Entrer dans la maison » ou « Continuer la visite », « M'y conduire », favori, type, chambres, salles de bain, surface, terrain, année, taxes, niveaux, photos, calcul hypothécaire. Entrer depuis la fiche marche de n'importe où : à plus de 16 m, l'auto est d'abord stationnée devant la maison.

**Paiement hypothécaire canadien :** composition semestrielle, 25 ans, 300 paiements mensuels.

```
P = prix × (1 − mise/100)      i = (1 + taux/200)^(1/6) − 1
paiement = P × i / (1 − (1 + i)^−300)      (P / 300 si le taux est 0)
```

Mise de fonds de 5 à 95 % (15 par défaut), taux de 0 à 20 % (4,5 par défaut). Ajoute les taxes mensuelles à titre d'information et précise que l'assurance prêt et le chauffage ne sont pas compris. Vérification : 489 000 $, 15 %, 4,5 % donne une hypothèque de 415 650 $ et **2 301 $ par mois**, plus 273 $ de taxes.

**Photos d'intérieur :**

- 31 photos **CC0 1.0** seulement : 8 de salon, 10 de cuisine, 6 de chambre, 5 de salle de bain, 2 de salle à manger. L'annexe A donne les sources. Télécharge-les, réduis-les à environ 1024 px et garde-les dans le projet. Vérifie la licence sur chaque page; si une image n'est plus offerte, remplace-la par une autre image CC0 et corrige le crédit.
- **N'utilise pas les photos de vraies annonces sans autorisation** : elles appartiennent aux courtiers et aux photographes. Il faut leur accord ou un flux sous licence. Dis-le dans le README.
- Précise dans la fiche que ces images servent d'illustration. Affiche les crédits avec liens dans l'aide et sous chaque photo agrandie.
- Répartition : pour l'annonce d'index k (0 à 9) et sa n-ième pièce d'un type (n à partir de 0), prends la photo `(k × (chambre ? 2 : 1) + n + (salle à manger ? ⌊k/2⌋ : 0)) mod total` de ce type. Pas de photo de salle à manger pour k impair, ni deux fois la même dans une maison. Une pièce sans photo reçoit un tableau généré.
- Les photos sont **encadrées aux murs** de la bonne pièce, deux au plus par pièce. Un clic agrandit la photo, avec « Précédente » et « Suivante » (et les flèches du clavier). Un clic sur un tableau généré ouvre la section photos de la fiche.
- **Photos de la personne :** ajout par bouton ou glisser-déposer, réduction à 1600 px au plus, pièce devinée d'après le nom du fichier (cuisine, salon, bain, chambre, bureau…) puis modifiable, retrait possible. Elles remplacent les images CC0 de la pièce, restent dans le navigateur (IndexedDB) et ne sont envoyées nulle part. Dis clairement quand un fichier est illisible ou que le navigateur refuse de garder les photos.

## 10. Intérieur des maisons

L'intérieur est une scène à part, générée d'après l'annonce. Il n'a pas à avoir la même emprise que la façade.

### Plan

Deux rangées de pièces de part et d'autre d'un couloir de 1,7 m : rangée arrière de 4,1 m de profond, rangée avant (côté rue) de 4,5 m, donc 10,3 m au total. Plafond à 2,7 m. Le générateur est `rng(numéro de l'annonce)`, par exemple 1041.

- **Deux étages** (cottage, canadienne, plex)
  - Rez-de-chaussée. Avant : salon 5,6 m, entrée 2,4, bureau 3,4. Arrière : escaliers 3,1, cuisine 4,6, salle à manger 4,2. Plus une salle de bain de 2,5 m s'il y en a deux.
  - Étage. Avant : chambre 4,4. Arrière : escalier 2,4. Puis une salle de bain de 2,5 m et les autres chambres.
- **Bungalow.** Avant : salon 5,6, entrée 2,3. Arrière : escalier 2, cuisine 4,4, salle à manger 3,6. Puis les salles de bain, puis les chambres.
- Les pièces ajoutées vont dans la rangée la plus courte (l'avant en cas d'égalité). Une chambre ajoutée mesure 3,9 + 0,5 × hasard. Étire ensuite la rangée la plus courte pour que les deux aient la même largeur.
- Numérote les chambres, et les salles de bain s'il y en a deux.

Largeurs à obtenir (rez-de-chaussée et sous-sol / étage) : SF-1041 13,9 / 9,0; SF-1042 18,2; SF-1043 13,9 / 12,9; SF-1044 11,9 / 8,9; SF-1045 14,4; SF-1046 13,9 / 12,6; SF-1047 13,9 / 9,2; SF-1048 20,7; SF-1049 11,9 / 8,8; SF-1050 11,9 / 9,2.

Meuble chaque pièce de façon reconnaissable : divan et table basse au salon, avec un poêle à bois dans les maisons canadiennes et une télé ailleurs; comptoirs, évier, cuisinière et frigo dans la cuisine, avec un îlot si la largeur le permet; table et quatre chaises; lit, tables de nuit et commode; bain, lavabo et toilette; bureau et bibliothèque; banc et manteaux à l'entrée. Fenêtres sur l'extérieur enneigé, ombres du soleil.

### Déplacements

- Première personne : yeux à 1,62 m, marche 2,9 m/s, course 4,4 m/s, rayon 0,24 m. Murs et gros meubles solides. Le nom de la pièce s'affiche.
- On arrive dans l'entrée, **dos à la porte**.
- **E** agit seulement si on regarde la bonne chose : la porte (à 1,6 m ou moins) pour sortir, l'escalier (à 1,9 m ou moins) pour changer de niveau. « Regarder » veut dire que la direction du regard et celle de la cible ont un produit scalaire de plus de 0,55. Un bouton annonce l'action : « Sortir de la maison », « Monter à l'étage », « Descendre au sous-sol »…
- **Espace** saute (section 28; **T** au sous-sol) : on peut monter sur les divans, les lits, les tables et les comptoirs.
- Un clic capture la souris; Échap la libère. En sortant, on retrouve son auto, ou on est à pied devant la maison, face à la rue.

### Sous-sol, dans chaque maison

Même emprise que le rez-de-chaussée, plafond à 2,4 m, cinq petites fenêtres hautes, escalier au fond à gauche. Origine au coin arrière gauche, x vers la droite, z vers la rue, L = largeur, P = 10,3 m, centre C = (L/2 ; P/2).

1. **Poteau** métallique au centre exact, avec la poutre qu'il soutient. Solide.
2. **Tapis mauve** sur tout le plancher.
3. **Cinq divans** de 1,6 m : trois autour du poteau (côté rue, gauche, droite), centres à 1,78 m, tournés vers lui; deux de plus le long de la piste, 2,55 m plus loin vers le fond.
4. **Piste de mannequins** surélevée de 0,4 m, large de 1,2 m, du mur du fond jusqu'au poteau, où elle finit en scène ronde de 1,2 m de diamètre. Un rideau au fond et une marche de 0,2 m au départ. En marchant, on y monte **seulement par la marche** (le pas maximal est de 0,25 m); en sautant, on peut aussi y grimper par le côté. On peut défiler jusqu'au poteau. Bloque le passage juste avant : la tête traverserait la poutre et la boule.
5. **Bar** contre le mur côté rue, centré sur le poteau : comptoir de 2,8 m, quatre tabourets, étagères avec 44 bouteilles, petit frigo de canettes, pompe à bière, verres servis (bières, cocktails), enseigne lumineuse « BAR ». Étiquettes vierges, aucune marque. **On peut passer derrière le comptoir** dans les dix maisons.
6. **Boule disco** suspendue à 1,95 m du sol, 0,72 m devant le poteau côté rue, et **rubans de LED** au plafond, sur la poutre, le poteau, les divans, la piste et le bar.
7. Autour : laveuse et sécheuse, chauffe-eau, congélateur, établi, tablettes, coin télé, table de ping-pong, skis.

### Disco

- **Espace** au sous-sol (ou un bouton « Disco ») allume et éteint tout. Les premières fois : « Appuie sur Espace pour partir le disco ».
- Allumé : l'éclairage baisse, la boule tourne, des taches de lumière colorées parcourent murs, plafond et meubles, les LED changent de couleur et pulsent sur le temps.
- Musique **originale et entièrement synthétisée**, en boucle, autour de 116 BPM. Programme les notes à l'avance sur l'horloge audio pour un rythme stable.
- Quand on monte, la musique continue mais s'entend étouffée (passe-bas vers 420 Hz au rez-de-chaussée, 240 Hz à l'étage, volume réduit). Elle s'arrête quand on sort et se suspend quand l'onglet est caché.

## 11. Patinoire des Épinettes

- Glace de 36 × 18 m, coins de rayon 4,5 m, buts à x = ±14,8 m, bandes, baies vitrées aux bouts, estrades avec spectateurs, bancs, lampadaires, cabane à patins, stationnement, enseigne, publicités des trois commerces du village, tableau de pointage vivant. Porte au milieu de la bande côté rue.
- **Partie en continu :** les **Flocons** contre les **Tuques**, trois patineurs et un gardien par équipe. Sans visiteur, trois périodes de 5 minutes en temps réel, puis on recommence à 0-0. Les règles du jeu sont à la section 26.
- **Q pour embarquer :** depuis l'auto à 14,5 m ou moins de la glace (elle freine d'abord si elle roule), à pied à 4 m ou moins. Le bouton dit « Jouer au hockey ». Plus loin, un message donne la distance. Sauter par-dessus la bande avec **Espace** fait aussi embarquer.
- **Patinage :** 7 m/s, 10 avec Maj. La vitesse suit la poussée à 2,1 par seconde et se perd à 0,6 par seconde, donc on glisse. On rebondit sur les bandes, les buts et les joueurs.
- **Q pour sortir**, n'importe où sur la glace; le bouton du haut devient « Quitter la glace ». On ressort devant la porte, ou à côté si elle est bloquée.

## 12. Université BOBINE

École inventée dont le nom est pris au pied de la lettre : le thème est la **couture**. On se promène dehors à pied; on n'entre pas.

- Corps principal de 36 × 13 m et deux ailes de 10 × 22 m centrées à x = ±19, z = 3, trois étages. Portique à six colonnes avec « Université BOBINE », face à la rue.
- Tour centrale avec une **horloge à l'heure réelle** sur quatre faces.
- Au sommet, une **bobine de fil géante qui tourne**. Son fil descend jusqu'au chas d'une **aiguille géante plantée dans une pelote à épingles**, au milieu de la place (z ≈ 21,5).
- Drapeau « BOBINE » qui flotte, enseigne sur la rue, autobus « Écoliers », bancs, lampadaires, arbres.
- Six étudiants avec tuque et sac à dos marchent sur les sentiers et attendent quand on leur bloque le chemin (moins de 1,5 m devant).
- Murs, pelote, autobus et mobilier solides; sentiers et portes accessibles.

## 13. Mont Saint-Flocon

**K** amène au sommet depuis l'auto, à pied ou depuis la glace; **K** encore ramène exactement où on était. Dans une maison : « Sors d'abord de la maison pour aller skier. » À l'épicerie : « Sors d'abord du IGA pour aller skier. » Au garage : « Sors d'abord du garage pour aller skier. »

### Relief

`d` est la distance depuis le sommet, vers le village (x = 775 − d), et z la position en largeur. `sm(a, b, v)` est un smoothstep.

```
hauteur p(d) = 118                                  pour 0 ≤ d < 16
             = 118 × max(0, 1 − (d − 16)/309)^1,25   pour d ≥ 16
             = 118 × (1 − sm(0, 130, −d))           pour d < 0
demi-largeur plate b(d) = 48 + 0,25 × max(0, d)
sol(d, z) = p(d) × (1 − sm(b, b + 135, |z|))  + irrégularités hors piste
```

Ajoute de douces ondulations sur la piste verte et des bosses sur la noire entre d = 98 et 170. Environ 1050 sapins, jamais sur une piste ni sous le télésiège. Garde le skieur entre d = 3 et 344, et à |z| ≤ b + 20 (73 m après d = 288). La physique doit lire **la hauteur du maillage affiché**, sinon les skis flottent ou s'enfoncent.

### Pistes

Avec `arc(d) = sin(π × borne(d/330, 0, 1))^0,8` :

| Piste | Difficulté | Centre c(d) | Demi-largeur |
|---|---|---|---|
| La Promenade | facile, rond vert | −58 arc(d) − 8 sin(d/24) sm(0, 40, d) | 11 m |
| La Bobine | intermédiaire, carré bleu | 14 sin((d − 42) π/100) sm(20, 60, d) | 10 m |
| Le Casse-cou | difficile, losange noir | 56 arc(d) | 9 m |

- Départ du skieur à d = 8. Le chrono part à d = 26 (trois arches, une par piste) et s'arrête à d = 303 (arche « Arrivée »). Filet à d = 344.
- La piste comptée est celle où on a passé le plus de temps entre d = 70 et 280, dans son couloir élargi de 4 m.
- **Slalom sur La Bobine :** 12 portes à d = 64 + 19 n (n de 0 à 11), décalées de 3 m en alternance de part et d'autre du centre, à −3 pour n pair. Poteaux à ±3,2 m du centre de la porte; elle compte si on passe à moins de 3,3 m. **2 s de pénalité par porte manquée**, appliquées au résultat.
- **Tremplins** de 8,5 à 9 m de long, 6 m de large et 1,8 à 2,2 m de haut : La Promenade à d = 205, Le Casse-cou à d = 184 et 238. Le parc à neige a les siens (section 36).
- Record par piste, gardé dans le navigateur. La première descente compte comme un record.

### Physique

Sous-pas de 8,5 ms au plus, gravité 9,81 m/s² le long de la pente.

- Rotation : 2,2 / (1 + 0,034 v) rad/s au sol, 3,6 en l'air.
- Vitesse latérale amortie à 5,5 par seconde (2,4 en freinant); 80 % de l'énergie perdue revient vers l'avant, pour un effet de carre. La composante latérale de la gravité compte pour 35 %.
- Résistance, en m/s² : 0,0125 v² (0,0068 en position de recherche de vitesse) + 0,34 + 0,06 × |virage| × v; + 6,5 en freinant; + 0,9 + 0,05 v hors piste; + 5 après l'arrivée.
- Avancer (W) pousse de 3,4 m/s² sous 4,2 m/s, puis met en position de recherche de vitesse.
- Saut : Espace gardé enfoncé ramasse le corps (0,6 s pour un élan complet, avec une barre jaune), Espace lâché fait sauter, de +2,3 à +4,9 m/s vers le haut, 15 % de plus au bout d'un tremplin. T fait un petit saut. Le skieur décolle aussi seul sur une bosse. À la réception, il garde la vitesse de la pente, sinon il rebondit sans fin.
- Chute si l'impact dépasse 16 m/s par rapport à la pente, si on atterrit de travers (entre 1 et 2,15 rad) à plus de 6 m/s, ou si on frappe un sapin à plus de 4,5 m/s. On se relève après 1,5 s, dans le sens de la piste, et le chrono continue.
- Repère d'équilibrage : une descente dure environ 17 à 35 s, avec des pointes de 45 à 75 km/h.

### Autour

- **Télésiège** de (d = 318, z = 36) à (d = 14, z = 34), 28 chaises, visibles en mouvement depuis le village. **E** au pied des pentes (d > 300, moins de 3,5 m/s) pour le prendre à 14 m/s; **E** encore arrive tout de suite au sommet. **R** y ramène à tout moment.
- Chalet, sept autres skieurs, traces dans la neige, gerbes de neige.
- L'interface montre le nom de la piste (ou « Sommet du mont », « Sous-bois », « Pied des pentes », « Télésiège »), le chrono, « Portes N sur 12 », le record, la vitesse et un plan des pistes à la place de la mini-carte.
- Message d'arrivée, par exemple : « La Bobine en 33,9 s, 10 portes sur 12, 2 s de pénalité par porte manquée. Ton record : 30,9 s. Tu gagnes 1 000 $. » Les sauts de plus de 6 m et les tours complets sont aussi soulignés (« 360 degrés ! Saut de 12 m »).

## 14. Autos Saint-Flocon

**Lieu :** salle d'exposition vitrée (26 × 12 m, centrée à x = −7), atelier (16 × 12 m, x = 14), cour ouverte sur la rue, enseigne, fanions. Les six modèles à acheter sont exposés avec leur prix, le Blizzard sur un plateau tournant dans la vitrine, l'Éclair à côté. Une vendeuse salue et se tourne vers le visiteur. Un bonhomme gonflable danse.

**C** ouvre le catalogue dans la zone |x| < 30, −1 < z < 30,5 (la rue comprise), en auto ou à pied. Ailleurs, un message donne la distance et la rue.

| Modèle | Genre | Prix | max | acc | neige | virage | Largeur × longueur (m) | Couleur de base |
|---|---|---|---|---|---|---|---|---|
| Flocon 4x4 | Tout-terrain | au départ | 22 | 9 | 11 | 1 | 2 × 4,3 | orange |
| Puce | Citadine | 9 500 $ | 24 | 11 | 9 | 1,22 | 1,68 × 3,32 | jaune |
| Bûcheron | Pick-up | 24 000 $ | 25 | 10 | 21 | 0,94 | 2,16 × 5,6 | rouge |
| Aurore | Électrique | 32 000 $ | 32 | 16 | 12 | 1,04 | 1,94 × 4,68 | blanc |
| Charrue | Déneigeuse | 45 000 $ | 20 | 8 | 20 | 0,9 | 2,6 × 6,5 | jaune |
| Éclair | Sportive | 65 000 $ | 41 | 20 | 9 | 1,12 | 2 × 4,48 | bleu |
| Blizzard | Décapotable | 120 000 $ | 46 | 23 | 9 | 1,15 | 2,04 × 4,6 | bleu ciel |

Vitesses en m/s, accélération en m/s². Facteur de distance de la caméra, dans l'ordre : 1; 0,88; 1,12; 1; 1,36; 0,96; 0,92. Facteur de hauteur du son du moteur : 1; 1,35; 0,78; 2,3; 0,6; 1,6; 1,75.

Textes : « Ton auto de départ, avec les skis sur le toit. » / « Toute petite, elle tourne sur un dix cennes. » / « Il fonce dans la neige avec ses bûches dans la boîte. » / « Silencieuse, avec un départ qui te colle au siège. » / « Elle roule aussi vite dans la neige que dans la rue. » / « Un coupé nerveux. Garde ça sur l'asphalte. » / « Toit ouvert et moteur derrière les sièges. Rien ne roule plus vite au village. » Les sept silhouettes doivent se distinguer au premier coup d'œil et montrer ce que dit leur texte : skis, bûches, pelle à neige.

**Les sept autos ont le même niveau de finition.** Aucune ne doit avoir l'air d'un assemblage de boîtes : carrosserie en surfaces courbes et continues, passages de roue découpés, joints de portes et de capot, peinture vernie qui reflète le ciel, vitres teintées avec sièges, volant et conducteur visibles derrière, phares et feux travaillés, essuie-glaces, rétroviseurs, poignées, pare-chocs, plaques sans texte, pneus à crampons ou à rainures, jantes propres à chaque modèle. Compte de 55 000 à 80 000 triangles par auto, formes partagées entre les exemplaires. Ce qui les distingue :

- Flocon : 4x4 carré, calandre à barres, roue de secours à l'arrière, tuba, porte-bagages, deux paires de skis, toit blanc;
- Puce : petite, toute ronde, gros phares, chromes, enjoliveurs, toit blanc;
- Bûcheron : pick-up, calandre et pare-chocs chromés, deux cheminées, lampes de toit, bûches attachées dans la boîte;
- Aurore : berline fuyante, bandeaux lumineux avant et arrière, toit noir, jantes pleines;
- Charrue : camion à trois essieux, pelle à rayures, benne pleine de neige, gyrophare;
- Éclair : coupé long et bas, calandre ovale, quatre feux ronds, quatre échappements, deux bandes blanches et becquet d'origine.

**Les autos stationnées du village** (environ 350 dans le village agrandi) reprennent quatre de ces carrosseries, allégées selon la distance et dessinées en instances : fines à moins de 34 m, légères au-delà, sans ombre après 95 m. Ne les fais pas en boîtes.

**Le Blizzard est la pièce maîtresse.** C'est une supersportive décapotable inventée, sans logo ni marque, à moteur central :

- carrosserie en surfaces courbes et continues, basse et large, nez en coin, hanches larges, passages de roue découpés proprement, joints de portes et de capot, aucune fente visible;
- peinture métallisée vernie qui reflète le ciel, panneau noir au pied du pare-brise, lame avant, bas de caisse, diffuseur et becquet noirs;
- phares effilés à trois points, feux de jour et feux arrière hexagonaux, grande prise d'air latérale en flèche, capot moteur à persiennes entre deux arcs-boutants;
- jantes noires à rayons croisés avec disques et étriers visibles, qui tournent et braquent;
- habitacle ouvert et visible : deux sièges baquets clairs, volant, tableau de bord, rétroviseurs. Le personnage du joueur est au volant quand il conduit et disparaît quand il débarque.

Cache les autos exposées à plus de 150 m et allège celles de la cour.

**Catalogue :** le Blizzard en premier, en grand format. Montre l'argent disponible et, par modèle, une image rendue en 3D dans la couleur choisie et avec les pièces du garage, la vitesse maximale, le 0 à 50 km/h (13,9 / acc, en secondes), la vitesse dans la neige, huit couleurs et un bouton :

- « Acheter, 24 000 $ », ou « Il te manque 10 000 $ » (désactivé);
- « Conduire » pour une auto déjà achetée, « Reprendre la route » pour l'auto actuelle.

Acheter ou choisir une auto la place à (5 ; 17), face à la rue, avec le joueur au volant. On garde toutes ses autos; en changer ou les repeindre est gratuit, au concessionnaire. Caméra, collisions, places pour débarquer et son suivent le modèle.

## 15. Argent

- C'est de l'**argent de jeu**, dit clairement dans le catalogue : aucun paiement réel, tout reste dans le navigateur.
- Départ : **35 000 $**.
- **+5 000 $** par maison visitée, une seule fois par maison, versés en sortant.
- **+1 000 $** par descente terminée, **2 000 $** si c'est un record.
- Dépenses : les autos (section 14), les aliments (section 21) et les pièces du garage (section 23).
- **Triche :** M ou un clic sur la barre d'argent (section 22).
- **Barre blanche en bas à droite**, visible partout sauf à l'accueil : « Argent » et le montant. À chaque changement, « +5 000 $ » ou « −9 500 $ » s'affiche à côté pendant 4 s. Distingue gain et dépense par la couleur **et** le signe.

## 16. Interface, commandes, accessibilité

### Commandes

| Action | Clavier et souris | Tactile |
|---|---|---|
| Conduire, marcher | WASD ou flèches | pouce gauche (manette virtuelle) |
| Regarder | glisser, ou souris capturée à pied et en maison | pouce droit |
| Frein à main, courir | Maj (courir : aussi deux fois W) | pouce poussé à fond pour courir |
| Entrer, sortir, escalier, télésiège; prendre un aliment, payer | E | bouton, ou toucher l'aliment |
| Panier, à l'épicerie | P | bouton |
| Débarquer; saut en ski; disco au sous-sol | Espace | bouton |
| Remonter dans l'auto | E | bouton |
| Patinoire, entrer et sortir | Q | bouton |
| Au hockey : tirer (garder enfoncé pour tirer plus fort) | clic ou Espace | bouton « Tirer » |
| Au hockey : passer, ou demander la passe | E ou clic droit | bouton « Passe » |
| À pied : lancer une boule de neige | clic ou B | bouton « Boule de neige » |
| À pied, dans une maison, à l'épicerie : sauter et grimper | Espace ou T (seulement T au sous-sol, où Espace part le disco) | bouton « Sauter » |
| Spa : entrer et sortir; changer de place | E; A ou D | bouton; pouce gauche |
| Balançoire : s'asseoir; prendre de l'élan ou freiner; sauter | E; W ou S; Espace | bouton; pouce gauche; bouton « Sauter » |
| Catalogue d'autos | C | bouton |
| Garage, entrer et sortir | E | bouton |
| Tourner autour de l'auto, au garage | glisser, roulette pour zoomer | glisser |
| Aller au ski ou en revenir | K | bouton |
| Mode drift en auto; retour au sommet en ski | R | bouton |
| En auto : revenir sur la rue | T | |
| Triche : ajouter de l'argent | M, ou clic sur la barre d'argent | toucher la barre |
| Avion : monter à bord, débarquer une fois arrêté | E | bouton |
| Avion : gaz, ralentir; tourner; monter, descendre | W, S; A, D; Espace, Maj | pouce gauche; boutons « Monter » et « Descendre » |
| Jour ou nuit | N | bouton |
| Changer d'arme; tirer; viser | G; clic ou B; clic droit | boutons « Arme » et « Tirer » |
| Manège : embarquer, débarquer | E | bouton |
| Menu (carte, ski, drift, nuit, saison, son, aide) | I ou Échap | bouton à trois lignes |
| Carte et destinations; fiche; aide | L; F; H | dans le menu |

- En ski ou en snowboard : W fonce, A et D tournent, S freine, X change d'équipement. Dans les airs, A et D font les vrilles, W et S les saltos, Espace gardé fait un grab. Sur tactile : pouce vers le haut, de côté, vers le bas, et un bouton « Sauter » à garder enfoncé.
- Toute action contextuelle a un bouton à l'écran qui indique sa touche. Sur écran tactile, cache les touches et ne laisse aucune action accessible seulement au clavier, sauf le frein à main, la course et le replacement sur la rue.
- Ignore les touches répétées automatiquement, les raccourcis avec Ctrl, Alt ou Cmd, et tout ce qui est tapé dans un champ ou pendant qu'une fenêtre est ouverte.

### Éléments toujours lisibles

Nom de la rue, de la pièce ou de la piste; boutons; mini-carte; vitesse (en auto et en ski); barre d'argent; itinéraire; carte de proximité; bouton d'action; messages d'environ 5 s. Montre seulement ce qui sert au mode en cours : pas de carte, de vitesse ni d'annonces dans une maison, à l'épicerie ou au garage.

**Réserve une place à chaque élément pour qu'aucun n'en chevauche un autre**, dans tous les modes, à 1280 × 760, 820 × 1100 et 390 × 800. Pièges connus : la carte de proximité contre la barre d'argent sur téléphone, un message de deux lignes contre le bouton d'action dans une maison, un message contre la mini-carte sur tablette, le chrono contre le bouton « Sauter ».

### Accueil et aide

- **Le monde d'abord, les maisons ensuite.** Le nom « Oliworld » est un dessin SVG : les lettres sont des rues (asphalte, bord de neige, ligne jaune pointillée), le point du « i » est un arrêt, et le « O » est une petite planète qui tourne, avec le mont, la grande roue, la ville, une maison, un but de hockey et un avion. Une auto rouge en fait le tour.
- Pendant le chargement : fond bleu, le nom au milieu, « Déneigement des rues… ». Quand c'est prêt, le nom monte et le monde apparaît.
- Derrière, des plans d'environ 10 s se suivent en fondu. Sur un appareil tactile, reste près du départ pour ménager la mémoire. Avec les animations réduites, un seul plan fixe et rien ne tourne.
- Panneau bleu en bas (à droite sur un téléphone couché) : « Un monde ouvert à explorer en auto, en skis, en patins ou aux commandes d'un avion. » / « Jouer » / « Monde et annonces fictifs. Photos et textures libres de droits (CC0). »
- Six départs directs : « Dévaler la montagne » (« Marcher en montagne » hors de l'hiver), « Jouer au hockey » (déjà sur la glace), « Monter dans un manège », « Piloter un avion », « Choisir un bolide » et, en dernier, « Visiter 68 maisons à vendre », qui ouvre la liste.
- Au retour, « Jouer » devient « Reprendre la partie » ou « Reprendre la visite ».
- L'aide liste toutes les commandes et les crédits des photos et des textures. Les conseils en jeu s'affichent au plus trois fois chacun.

### Accessibilité et son

- Fenêtres en `<dialog>` avec titre, bouton « Fermer », Échap et clic à l'extérieur. Focus visible, contrastes suffisants, noms accessibles, messages en `role="status"`, cibles d'au moins 44 px sur tactile (40 px pour les pastilles de couleur).
- `prefers-reduced-motion` : pas de neige qui tombe ni de balancement de caméra (à la marche, à l'atterrissage, sur la balançoire), animations d'ambiance arrêtées, enfants compris, transitions presque instantanées, télésiège remplacé par l'arrivée au sommet, disco ralenti et sans pulsation. Tout reste jouable.
- Son du moteur facultatif, coupé par défaut, bouton « Son ». Sa hauteur suit la vitesse et le modèle. Il se tait dès qu'on n'est plus au volant.

## 17. Mémoire et reprise

- **localStorage :** favoris, filtres, valeurs hypothécaires, argent, autos, couleurs, pièces installées et achetées, auto actuelle, maisons déjà visitées, aliments achetés, records de ski, compteurs de conseils. **IndexedDB :** photos ajoutées.
- **sessionStorage**, chaque seconde et en quittant la page : position de l'auto, joueur à pied (avec sa hauteur, pour reprendre sur un toit) ou sur la glace, destination, mode ski, mode drift, maison avec niveau, position et regard, position à l'épicerie et contenu du panier, présence au garage.
- Après un rechargement, on reprend au même endroit : même maison, même pièce, même auto, même destination. En ski, on repart du sommet.
- Le site fonctionne aussi quand le stockage est bloqué.

## 18. Pièges à éviter

1. **Sortie accidentelle de la maison.** Sans précaution, un E de trop fait ressortir aussitôt entré. Il faut les quatre protections : arriver dos à la porte, exiger qu'on la regarde, ignorer la répétition automatique, et ignorer E pendant 500 ms après chaque transition.
2. **Rechargement pendant une visite.** Il ne doit jamais renvoyer le joueur au départ.
3. **Village stable.** Ajouter un lieu ne doit pas redistribuer les maisons, les arbres ou les adresses. Donne à chaque lieu son propre générateur, et ne change pas l'ordre des tirages du village.
4. **Espace et boutons.** Après un clic de souris, retire le focus du bouton, sinon Espace le réactive au lieu de faire débarquer. Garde le focus pour la navigation au clavier.
5. **Capture de la souris.** Le premier mouvement peut être énorme : ignore les sauts de plus de 260 px et les mouvements pendant une transition.
6. **Touches collées.** Remets les touches à zéro quand la fenêtre perd le focus et quand un dialogue se ferme.
7. **Transitions.** Verrouille les actions pendant un fondu. En cas d'erreur, affiche un message et rends la main au joueur.
8. **Textures de texte.** Attends le chargement de la police avant de dessiner enseignes et prix, avec un délai maximal de 2,5 s.
9. **Vue du sommet.** De loin, la rivière et les rues scintillent (z-fighting). Rapproche les plans de la caméra en ski (plan proche à 0,6) et repousse la brume selon l'altitude.
10. **Village lourd.** Avec plus de 600 bâtiments, un seul gros maillage ralentit tout. Coupe les bâtiments en tuiles d'environ 130 m, dessine seulement celles qui sont dans le champ et dans la brume, et limite les fumées et les passants aux environs du joueur.
11. **Panneaux à vendre.** Mets les 68 textes dans une seule texture et un seul maillage. Une texture par panneau coûte trop de mémoire sur téléphone.
12. **Fuites de mémoire.** Dix visites de suite ne doivent pas faire grossir le nombre de géométries et de textures.
13. **Sauts à travers les murs.** Les obstacles au sol (cercles et boîtes) n'ont pas de hauteur. Dès que le joueur est en l'air ou en hauteur, compare son corps aux vraies formes affichées, par pas de 12 cm au plus.
14. **Joueur coincé.** Si son corps est déjà pris dans quelque chose, permets les déplacements qui l'en dégagent. S'il ne bouge toujours pas après un quart de seconde (entre deux tablettes, par exemple), laisse-le passer au travers du meuble, jamais au travers d'un mur.
15. **Appuis qui bougent.** Passants, étudiants, joueurs de hockey, drapeau et bonhomme gonflable ne portent personne. Exclus-les des surfaces où l'on peut se tenir.
16. **Escaliers bloqués par le décor.** Une planche ou une rampe qui dépasse d'une marche arrête le joueur. Teste chaque module en marchant, sans sauter.

## 19. Ordre de construction

Teste chaque étape dans un vrai navigateur, sans fenêtre visible, avec captures d'écran regardées une à une. Expose un objet de débogage pour piloter le jeu dans les tests.

1. Direction artistique en quelques lignes, base technique, rues, terrains, données, vérification des adresses.
2. Conduite, collisions, caméra, clavier et tactile.
3. Itinéraire, cartes, fenêtre des annonces, filtres, fiche, hypothèque.
4. Intérieurs, déplacements, photos, sortie et reprise.
5. Sous-sol complet et disco.
6. À pied, puis patinoire, partie et patinage.
7. Université.
8. Montagne et ski.
9. Concessionnaire, modèles, argent.
10. Épicerie.
11. Mode drift et triche.
12. Garage et personnalisation.
13. Agrandissement du village, nouvelles annonces, rue OLI Paquet, carte à zoom.
14. Neige au sol et charrue.
15. Hockey jouable, passants et boules de neige.
16. Écoles, garderies, parcs et leurs modules, avec les enfants.
17. Saut et escalade, glissades, balançoires et trampolines.
18. Mouvement réduit, accessibilité, téléphone et tablette, performance, README, vérification complète.
19. Mise en ligne, si on te la demande (section 32).

## 20. Critères d'acceptation

- [ ] Les 20 carrefours du vieux village, ses 200 terrains et les dix premières adresses correspondent aux tableaux, à chaque chargement.
- [ ] Aucune erreur dans la console pendant un parcours complet de tous les modes.
- [ ] On entre dans les 68 maisons et on en ressort. Appuyer six fois de suite sur E en entrant ne fait pas sortir.
- [ ] Recharger à l'étage ou au sous-sol ramène au même niveau et au même endroit.
- [ ] Dans tous les sous-sols : le poteau est au centre, on fait le tour des divans, on passe derrière le bar et, en marchant, on monte sur la piste par la marche seulement.
- [ ] Le disco part et arrête à l'Espace, s'étouffe à l'étage et s'arrête à la sortie.
- [ ] Espace en roulant freine puis fait débarquer. On ne traverse ni mur ni auto. On remonte avec E à 3,6 m ou moins.
- [ ] La rue OLI Paquet ne contient que des villas, et chacune a son spa. On entre dans les vingt spas et on en ressort, au clavier comme au doigt.
- [ ] À pied, à un mètre d'une façade, la matière est nette et à la bonne échelle. Aucun poteau, arbre ou panneau ne traverse une maison, une rue ou une entrée.
- [ ] La Charrue laisse derrière elle une bande nue de 3 m : asphalte dans la rue, gazon sur les terrains. Le cordon se forme à droite et il est plus haut quand on repasse à côté. En reculant, elle ne gratte pas.
- [ ] Une boule de neige qui touche un passant laisse une trace blanche, il réagit et il riposte. Une auto qui arrive le fait sauter dans le banc de neige. Une boule atteint aussi un enfant qui court ou se balance.
- [ ] Les sept lieux de la section 29 sont au bon endroit, et aucune des 68 adresses n'a bougé.
- [ ] Dehors, un saut monte à 1,6 m. On monte sur un banc de neige, sur son auto et, de là, sur le toit d'un bungalow. T en auto replace encore l'auto sur la rue.
- [ ] Sauter au hasard contre vingt-cinq maisons, puis à chaque niveau de cinq intérieurs, ne fait jamais entrer dans un mur ni un volume plein, et ne coince jamais le joueur.
- [ ] L'escalier de secours mène au toit des deux écoles. Recharger la page là-haut y ramène.
- [ ] Chaque tour et le bateau se montent en marchant, sans sauter, et chaque glissade mène jusqu'en bas.
- [ ] Au trampoline, Espace enfoncé fait monter à près de 6 m. À la balançoire, W mène à plus de 70 degrés et Espace fait atterrir à plus de 3 m.
- [ ] Neuf minutes de partie simulée sur chaque patinoire sans joueur ni rondelle hors de la glace, avec des buts des deux côtés.
- [ ] Douze secondes de patinage au hasard sans traverser bande, but ni joueur.
- [ ] On fait le tour du campus à pied; l'horloge donne la bonne heure; aucun étudiant ne traverse la pelote.
- [ ] Les trois pistes se descendent sans chute à vitesse modérée. Manquer deux portes ajoute 4 s. Le record est gardé et battu seulement par un meilleur temps.
- [ ] Avec 35 000 $, la Charrue, l'Éclair et le Blizzard sont hors de portée. Acheter la Puce laisse 25 500 $. Après un rechargement, l'auto et sa couleur sont gardées.
- [ ] Vitesses de pointe affichées : 79, 86, 90, 115, 72, 148 et 166 km/h. Dans la neige : 40, 32, 76, 43, 72, 32 et 32 km/h.
- [ ] Une première visite rapporte 5 000 $, la deuxième de la même maison ne rapporte rien.
- [ ] À l'épicerie, les 36 aliments peuvent être visés, pris et payés. Un de chaque coûte 85 $. Sortir sans payer ne coûte rien et vide le panier.
- [ ] En mode drift, à 58 km/h avec la direction à fond, l'auto glisse à un angle de 25 à 45 degrés sans partir en tête-à-queue, puis se redresse quand on relâche. Sans le mode drift, elle ne glisse pas.
- [ ] La triche ajoute le montant exact, refuse zéro et les montants négatifs, et permet d'acheter le Blizzard.
- [ ] Au garage, les cinq ailerons et les cinq motifs se posent sur les sept modèles sans flotter ni traverser la carrosserie. Rien n'est débité avant « Installer »; une pièce déjà achetée ne se paie pas deux fois; quitter sans installer ne change pas l'auto. Après un rechargement, les pièces sont encore là.
- [ ] L'exemple hypothécaire de la section 9 donne 2 301 $ par mois.
- [ ] Aucun chevauchement d'interface ni défilement horizontal aux trois tailles de la section 16, dans chaque mode.
- [ ] Aucun bâtiment n'est fermé : pour chaque porte, le bouton apparaît, on entre, toutes les pièces et toutes les actions sont accessibles à pied, et on ressort devant la même porte.
- [ ] Toutes les photos et toutes les textures sont CC0, créditées et liées à leur source. Aucune ne vient d'un site d'annonces.
- [ ] Le style est cohérent et t'est propre.

## 21. Épicerie IGA

On y entre à pied, en 3D, pour acheter des aliments à prix bas. Le nom **IGA** est une demande explicite, et c'est une vraie marque : écris-le dans ta propre typographie, sans reproduire le logo officiel, et n'utilise aucune autre marque sur les produits. Si le site doit être rendu public, propose un nom inventé.

**Extérieur** (chaussée à z = 30) : bâtiment de 42 × 14 m centré sur l'origine, entrée en saillie à x = 8, vitrines, enseigne « IGA », bandeau « Prix bas tous les jours », étal de fruits, abri à paniers, enseigne de rue. Stationnement ouvert sur la rue par deux allées à x = ±18, avec trois autos garées qui laissent les allées libres.

**E** fait entrer dans la zone |x| < 24, 6 < z < 34,5 (la rue comprise), en auto ou à pied. En sortant, on retrouve son auto, ou on est à pied devant la porte, face à la rue.

**Intérieur :** scène à part de 20 × 17 m, plafond à 4,2 m, x vers la droite, z vers la rue. Porte à x = 16,1 dans le mur côté rue; on arrive dos à la porte, entre les comptoirs de fruits et de légumes. Deux étagères centrales parallèles à z (x = 4,5 et 8,7), réfrigérateurs, viandes et boulangerie au mur du fond, congélateurs au mur de gauche, trois caisses numérotées avec caissiers près de la rue. Grandes affiches de rayon suspendues. Trois clients poussent leur panier en boucle, s'arrêtent parfois et cèdent le passage. Meubles solides; mêmes vitesses de marche que dans les maisons, rayon 0,27 m.

**36 aliments**, chacun avec une forme reconnaissable, plusieurs exemplaires en tablette et une étiquette lisible (nom et prix) :

| Rayon | Aliments et prix |
|---|---|
| Fruits et légumes | Pommes 1 $, Bananes 1 $, Oranges 1 $, Fraises 2 $, Tomates 1 $, Carottes 1 $, Laitue 1 $, Patates 2 $ |
| Boulangerie | Pain tranché 2 $, Baguette 1 $, Croissants 2 $, Tarte au sucre 4 $ |
| Produits laitiers | Lait 2 $, Œufs 2 $, Beurre 3 $, Yogourt 2 $, Fromage en grains 3 $ |
| Viandes et poisson | Poulet 5 $, Bœuf haché 4 $, Saumon 5 $ |
| Surgelés | Crème glacée 3 $, Pizza 3 $, Tourtière 5 $, Petits pois 1 $ |
| Jus et collations | Jus d’orange 2 $, Croustilles 2 $, Biscuits 2 $ |
| Déjeuner et conserves | Céréales 3 $, Gruau 2 $, Café 4 $, Sirop d’érable 4 $, Beurre d’arachide 3 $, Confiture 2 $ |
| Pâtes et soupes | Pâtes 1 $, Riz 2 $, Soupe aux pois 1 $ |

- Viser un aliment à moins de 3,1 m le met en évidence et affiche « Prendre les pommes, 1 $ ». **E**, un clic ou un toucher en ajoute un au panier. Ne laisse aucune fente entre deux aliments voisins où le regard ne vise rien.
- Le bouton du panier affiche « Panier : 3 articles, 7 $ ». Il ouvre (aussi avec **P**) la liste avec − et +, le total, et « Dans ton garde-manger », qui énumère les achats passés.
- Près d'une caisse, « Payer 3 articles, 7 $ ». Le paiement retire le montant de l'argent de jeu, vide le panier et remplit le garde-manger. S'il manque d'argent : « Il te manque N $. Enlève des articles de ton panier. »
- Sortir sans payer est permis : « Tu es sorti sans payer : ton panier est retourné sur les tablettes. »

## 22. Mode drift et triche

### Mode drift

**R** en auto, ou le bouton « Drift », active et arrête le mode, pour tous les modèles. Le bouton montre qu'il est actif. R n'a pas cet effet à pied, ni en ski.

- Le mode agit progressivement entre 3,5 et 7 m/s (coefficient `k` de 0 à 1). L'auto garde son élan et le nez tourne plus vite que la trajectoire. `b` est l'angle entre le nez et la vitesse réelle.
- Rotation : multiplie celle de la section 6 par `1 + k × (0,55 − 1,3 × borne((|b| − 0,45)/0,6, 0, 1))` quand on tourne dans le sens de la glisse; `1 + 0,55 k` en contre-braquage. C'est ce qui empêche le tête-à-queue.
- L'angle `b` diminue de 2,3 par seconde (exponentiel) en tournant, 3,6 sans tourner, 1 avec le frein à main. Aucun autre amortissement latéral pendant la glisse.
- La vitesse perd `1,2 × (1 − cos b)` par seconde et ne dépasse pas la limite du modèle.
- Effets : roues avant en contre-braquage, caméra décalée de 0,55 × `b` pour voir l'auto de travers, traces de pneus (foncées sur la rue, bleutées dans la neige), nuage derrière les roues arrière, crissement si le son est activé. Pas de nuage avec `prefers-reduced-motion`.
- Conseil au départ : « Mode drift : prends de la vitesse, puis tourne pour glisser. R pour l'arrêter ».

### Triche

**M**, ou un clic sur la barre d'argent, ouvre « Triche » dans tous les modes : +10 000 $, +100 000 $, +1 000 000 $, un montant au choix, et « Revenir à 35 000 $ ». Maximum 999 999 999 $. Un montant nul, négatif ou vide affiche « Écris un montant de 1 $ ou plus. » Rappelle que c'est de l'argent de jeu.

## 23. Garage Ti-Boulon

Commerce inventé où on personnalise l'auto qu'on conduit. Pour en changer une autre, on la prend d'abord au concessionnaire.

**Extérieur :** bâtiment de 14 × 10 m centré sur l'origine, une baie ouverte sur l'atelier et une porte fermée, tubes de néon, enseigne « Garage Ti-Boulon », aileron géant sur le toit en guise d'enseigne, piles de pneus, barils, asphalte jusqu'à la rue. Ti-Boulon, une vis géante souriante avec une tuque et une clé, salue les visiteurs.

**E** entre, en auto ou à pied, dans la zone −8,4 < x < 9 et 4,6 < z < 30,5 (la rue comprise). On ressort toujours au volant, à (0 ; 13), face à la rue.

**Atelier :** scène intérieure séparée. L'auto est sur un plateau rond; on tourne autour en glissant et on zoome à la roulette. La vue se place d'elle-même au bon angle à chaque onglet : arrière pour l'aileron, côté pour les jantes. Décor : ailerons et jantes accrochés aux murs, coffre à outils, mécanicien, enseigne au néon.

**Panneau** à droite sur ordinateur, en bas sur tablette et téléphone; l'auto reste entièrement visible à côté ou au-dessus. Six onglets :

| Onglet | Choix | Prix |
|---|---|---|
| Aileron | aucun; becquet; sport; GT; double étage; géant | 0; 400; 900; 2 500; 3 500; 5 000 $ |
| Peinture | les 8 couleurs du concessionnaire, ou une couleur libre | gratuit |
| Jantes | d'origine, ou 8 couleurs | 800 $ pour toutes les couleurs |
| Motif | aucun; deux bandes; bande large; lignes de côté; damier; flammes | 0; 600 $ chacun; 1 200 $ pour les flammes |
| Néons | aucun, 7 couleurs ou arc-en-ciel changeant, sous l'auto | 1 500 $ pour toutes les couleurs |
| Fumée | blanche, ou 7 couleurs pour les drifts | 300 $ pour toutes les couleurs |

- L'aileron est « Comme l'auto », d'une des 8 couleurs ou d'une couleur libre; le motif aussi a sa couleur. Si la couleur prévue d'un motif se confond avec la peinture, commence par une autre.
- Les ailerons ont un vrai profil d'aile, des supports et des plaques aux bouts, et s'ancrent au bon endroit sur chaque modèle : toit, coffre, ridelle ou benne. Le géant doit être démesuré.
- Tout s'essaie en direct et gratuitement. Un seul bouton : « Installer, 5 000 $ », « Installer » quand c'est gratuit, « Il te manque 600 $ » (désactivé) ou « Rien à installer » (désactivé). « Annuler » revient à l'auto installée.
- Une pièce achetée est marquée « À toi » et reste à cette auto, même enlevée. Sortir sans installer : « Les pièces que tu n'as pas installées sont restées au garage. »
- Dans l'onglet Fumée, les roues arrière patinent et montrent la fumée choisie, sauf avec `prefers-reduced-motion`.
- Les pièces changent l'apparence, pas la conduite. Elles se voient partout : sur la route, dans le catalogue et après un rechargement.

## 24. Agrandissement du village

Le village passe de 20 à 71 carrefours, de 30 à 115 segments et de 200 à environ 670 terrains, dont 33 cèdent leur place à un lieu. **Règle d'or :** les carrefours, segments, terrains et tirages de la section 4 sont créés d'abord et ne changent pas; tout le reste s'ajoute après, avec son propre générateur (`rng(2027)`).

### Rues

Colonnes i = −4 à 4, rangées j = −2 à 5. Hors du vieux village : `x = (i − 2) × 122 + sin(1,7 j + i) × 20`, `z = Z(j) + sin(1,25 i + 0,6 j) × 17`, avec Z(−2) = −412, Z(−1) = −294, Z(4) = 286, Z(5) = 402, et `(j − 1,5) × 108` pour les rangées 0 à 3. Le carrefour (−3, 1) n'existe pas : un **lac gelé** de 132 × 108 m prend sa place, avec huit cabanes de pêche.

- Est-ouest : les quatre rues d'origine continuent vers l'ouest sous le nom « … Ouest ». Nouvelles rues : **chemin des Hauteurs** (j = −2, i < 0), **rue OLI Paquet** (j = −2, i ≥ 0), **rue des Bouleaux** (j = −1), **rue des Cardinaux** (j = 4), **rang du Verger** (j = 5).
- Nord-sud : **rue des Pommiers** (i = −1), **chemin du Lac** (−2), **rue des Harfangs** (−3), **rang Saint-Joseph** (−4). Les colonnes d'origine continuent vers le sud sous le même nom et vers le nord sous le nom « … Nord ».
- Segments absents pour varier les pâtés de maisons, notés (colonne, rangée du haut) : (2,−1), (1,−2), (3,−2), (−1,3), (−3,3), (0,4), (2,4).

### Terrains et secteurs

Même méthode qu'à la section 4, avec un pas plus large : Le Faubourg 25 m, Les Vergers 27 m, Les Hauteurs 29 m, Le Lac 33 m, rue OLI Paquet 35 m. La rue OLI Paquet choisit ses terrains en premier. Six secteurs, offerts comme filtre dans les annonces : **Vieux-Village, Le Faubourg, Le Lac, Les Hauteurs, Les Vergers, Rue OLI Paquet**.

### Trois nouveaux styles

| Style | Largeur × profondeur × murs (m) | Traits |
|---|---|---|
| chalet | 10 × 11 × 3,3 | bois rond aux coins croisés, pignon vitré vers la rue, terrasse, cheminée de pierre |
| moderne | 13 × 9 × 6 | toit plat, deux volumes, grandes vitres, garage intégré |
| villa | 16 × 10,5 × 6,4 | crépi, colonnes, balcon sur la façade, garage double, terrasse et spa |

À l'intérieur, chalets, maisons modernes et villas suivent le plan à deux niveaux. Le chalet a un poêle à bois.

### Rue OLI Paquet

**Uniquement des villas**, à vendre ou non, toutes avec un **spa** sur leur terrasse, à gauche de la maison vue de la rue : bassin rond de 3,5 m habillé de bois, eau turquoise éclairée, bulles, vapeur, marches, deux chaises longues, guirlande de lumières et paravent. Dans certains, une ou deux personnes se baignent en tuque. Un panneau à chaque bout de la rue. Écris le nom exactement ainsi : « OLI Paquet ».

**On peut entrer dans les spas.** À pied, à côté du bassin, « Entrer dans le spa » (E) : on s'assoit dans l'eau, vue à la hauteur des yeux d'un baigneur, avec le message « Ahhh, l'eau est à 40 degrés ! A et D pour changer de place, E pour sortir ». Sauter dans le bassin fait asseoir aussi. E ou Espace fait ressortir à côté. Pendant la baignade, la carte de la maison se cache. Recharger la page garde le joueur dans l'eau.

### Les 58 nouvelles annonces

Même principe de position qu'à la section 5, avec les carrefours prolongés. Les villas prennent un terrain de la rue OLI Paquet, les autres jamais. Taxes : prix × 0,0072, arrondi à 10 $. Types affichés : Bungalow, Maison à étages, Maison canadienne, Duplex, Chalet, Maison contemporaine, Villa avec spa.

| Id | Style | Position | Adresse obtenue | Prix | Ch. | Sdb | Surface (pi²) | Terrain (pi²) | Année |
|---|---|---|---|---|---|---|---|---|---|
| SF-1051 | cottage | [3,5 ; 1] | 525, rue Principale | 512 000 $ | 3 | 1 | 1 690 | 5 200 | 1984 |
| SF-1052 | bungalow | [0,5 ; 2] | 164, rue du Quai | 359 000 $ | 3 | 1 | 1 040 | 5 600 | 1962 |
| SF-1053 | plex | [3 ; 1,5] | 285, rue de la Patinoire | 648 000 $ | 4 | 2 | 2 460 | 3 000 | 1926 |
| SF-1054 | canadienne | [0 ; 0,5] | 165, rue de l'Église | 476 000 $ | 3 | 1 | 1 610 | 8 200 | 1951 |
| SF-1055 | cottage | [2 ; 2,5] | 383, rue des Pionniers | 547 000 $ | 4 | 2 | 2 020 | 6 100 | 2001 |
| SF-1056 | bungalow | [3,5 ; 2] | 525, rue du Quai | 388 000 $ | 3 | 2 | 1 150 | 6 300 | 1971 |
| SF-1057 | cottage | [4 ; 0,5] | 165, boulevard de la Rivière | 598 000 $ | 3 | 2 | 1 930 | 7 700 | 1999 |
| SF-1058 | bungalow | [0,5 ; 1] | 164, rue Principale | 334 000 $ | 2 | 1 | 860 | 4 900 | 1955 |
| SF-1059 | canadienne | [1 ; 0,5] | 165, avenue du Moulin | 529 000 $ | 4 | 2 | 1 980 | 8 800 | 1939 |
| SF-1060 | cottage | [3,5 ; 3] | 525, chemin des Épinettes | 503 000 $ | 3 | 1 | 1 720 | 6 000 | 1992 |
| SF-1061 | bungalow | [−0,5 ; 1] | 173, rue Principale Ouest | 349 000 $ | 3 | 1 | 1 060 | 6 700 | 1968 |
| SF-1062 | cottage | [−0,5 ; 0] | 173, rue des Érables Ouest | 468 000 $ | 3 | 2 | 1 780 | 7 200 | 1997 |
| SF-1063 | cottage | [−1,5 ; 1] | 292, rue Principale Ouest | 495 000 $ | 4 | 2 | 2 050 | 7 000 | 2004 |
| SF-1064 | bungalow | [−1 ; 0,5] | 388, rue des Pommiers | 317 000 $ | 2 | 1 | 840 | 5 900 | 1953 |
| SF-1065 | canadienne | [−0,5 ; 2] | 149, rue du Quai Ouest | 459 000 $ | 3 | 1 | 1 580 | 9 100 | 1946 |
| SF-1066 | plex | [−1,5 ; 2] | 268, rue du Quai Ouest | 556 000 $ | 3 | 1 | 2 200 | 3 400 | 1934 |
| SF-1067 | bungalow | [−1 ; 2,5] | 653, rue des Pommiers | 372 000 $ | 4 | 2 | 1 270 | 7 600 | 1976 |
| SF-1068 | cottage | [−0,5 ; 3] | 172, chemin des Épinettes Ouest | 487 000 $ | 3 | 1 | 1 700 | 6 900 | 1989 |
| SF-1069 | canadienne | [−1,5 ; 0] | 276, rue des Érables Ouest | 505 000 $ | 4 | 2 | 1 890 | 10 400 | 1931 |
| SF-1070 | moderne | [−1,5 ; 3] | 269, chemin des Épinettes Ouest | 639 000 $ | 3 | 2 | 2 100 | 8 300 | 2017 |
| SF-1071 | chalet | [−2,45 ; 0,1] | 396, rue des Érables Ouest | 579 000 $ | 3 | 2 | 1 750 | 14 200 | 1988 |
| SF-1072 | chalet | [−3,5 ; 0,1] | 516, rue des Érables Ouest | 612 000 $ | 3 | 2 | 1 840 | 15 600 | 1994 |
| SF-1073 | chalet | [−2,5 ; 1,9] | 397, rue du Quai Ouest | 548 000 $ | 2 | 1 | 1 420 | 12 800 | 1979 |
| SF-1074 | chalet | [−3,5 ; 1,9] | 517, rue du Quai Ouest | 534 000 $ | 3 | 1 | 1 560 | 13 100 | 1983 |
| SF-1075 | chalet | [−3,9 ; 1] | 428, rang Saint-Joseph | 689 000 $ | 4 | 2 | 2 260 | 18 900 | 2006 |
| SF-1076 | canadienne | [−2 ; 0,5] | 396, chemin du Lac | 566 000 $ | 4 | 2 | 2 010 | 11 900 | 1927 |
| SF-1077 | chalet | [−2 ; 1,5] | 516, chemin du Lac | 521 000 $ | 2 | 1 | 1 390 | 11 200 | 1975 |
| SF-1078 | moderne | [−4 ; 0,5] | 397, rang Saint-Joseph | 835 000 $ | 4 | 2 | 2 720 | 21 000 | 2019 |
| SF-1079 | cottage | [−3,5 ; 2,5] | 533, chemin des Épinettes Ouest | 498 000 $ | 3 | 1 | 1 690 | 9 800 | 1996 |
| SF-1080 | chalet | [−3,5 ; 3] | 532, chemin des Épinettes Ouest | 467 000 $ | 2 | 1 | 1 310 | 12 500 | 1972 |
| SF-1081 | moderne | [0,5 ; −1] | 633, rue des Bouleaux | 789 000 $ | 4 | 2 | 2 640 | 9 900 | 2020 |
| SF-1082 | moderne | [1,5 ; −1] | 781, rue des Bouleaux | 752 000 $ | 3 | 2 | 2 380 | 9 400 | 2018 |
| SF-1083 | moderne | [3,5 ; −1] | 993, rue des Bouleaux | 868 000 $ | 4 | 2 | 2 890 | 10 800 | 2022 |
| SF-1084 | cottage | [−0,5 ; −1] | 512, rue des Bouleaux | 574 000 $ | 4 | 2 | 2 180 | 8 600 | 2003 |
| SF-1085 | cottage | [−1,5 ; −2] | 393, chemin des Hauteurs | 618 000 $ | 4 | 2 | 2 240 | 11 300 | 2009 |
| SF-1086 | moderne | [−0,5 ; −2] | 513, chemin des Hauteurs | 819 000 $ | 3 | 2 | 2 560 | 12 400 | 2021 |
| SF-1087 | canadienne | [4 ; −1,5] | 272, boulevard de la Rivière Nord | 742 000 $ | 4 | 2 | 2 300 | 12 900 | 1919 |
| SF-1088 | bungalow | [−1,5 ; −1] | 392, rue des Bouleaux | 398 000 $ | 3 | 2 | 1 180 | 8 100 | 1981 |
| SF-1089 | chalet | [−2,5 ; −2] | 277, chemin des Hauteurs | 544 000 $ | 3 | 1 | 1 620 | 16 800 | 1991 |
| SF-1090 | cottage | [−3,5 ; −1] | 157, rue des Bouleaux | 529 000 $ | 3 | 2 | 1 810 | 10 900 | 1998 |
| SF-1091 | villa | [0,3 ; −2,1] | 124, rue OLI Paquet | 1 290 000 $ | 4 | 2 | 3 650 | 19 800 | 2018 |
| SF-1092 | villa | [0,7 ; −1,9] | 161, rue OLI Paquet | 1 185 000 $ | 3 | 2 | 3 280 | 17 600 | 2015 |
| SF-1093 | villa | [1,3 ; −2,1] | 244, rue OLI Paquet | 1 450 000 $ | 4 | 2 | 3 940 | 21 500 | 2021 |
| SF-1094 | villa | [1,7 ; −1,9] | 281, rue OLI Paquet | 1 240 000 $ | 4 | 2 | 3 510 | 18 200 | 2016 |
| SF-1095 | villa | [2,3 ; −2,1] | 364, rue OLI Paquet | 1 375 000 $ | 4 | 2 | 3 780 | 20 400 | 2019 |
| SF-1096 | villa | [2,7 ; −1,9] | 435, rue OLI Paquet | 1 130 000 $ | 3 | 2 | 3 150 | 16 900 | 2014 |
| SF-1097 | villa | [3,3 ; −2,1] | 484, rue OLI Paquet | 1 595 000 $ | 4 | 2 | 4 120 | 24 800 | 2023 |
| SF-1098 | villa | [3,75 ; −1,9] | 555, rue OLI Paquet | 1 690 000 $ | 4 | 2 | 4 050 | 26 300 | 2022 |
| SF-1099 | bungalow | [0,5 ; 4] | 656, rue des Cardinaux | 344 000 $ | 3 | 1 | 1 070 | 7 900 | 1969 |
| SF-1100 | cottage | [1,5 ; 4] | 751, rue des Cardinaux | 479 000 $ | 3 | 1 | 1 740 | 8 200 | 1995 |
| SF-1101 | bungalow | [2,5 ; 4] | 870, rue des Cardinaux | 362 000 $ | 3 | 2 | 1 140 | 7 700 | 1978 |
| SF-1102 | canadienne | [3,5 ; 4] | 990, rue des Cardinaux | 538 000 $ | 4 | 1 | 1 960 | 11 500 | 1943 |
| SF-1103 | cottage | [−0,5 ; 4] | 537, rue des Cardinaux | 464 000 $ | 4 | 2 | 1 970 | 8 900 | 2002 |
| SF-1104 | bungalow | [−1,5 ; 4] | 416, rue des Cardinaux | 329 000 $ | 2 | 1 | 880 | 8 400 | 1957 |
| SF-1105 | canadienne | [0,5 ; 5] | 631, rang du Verger | 492 000 $ | 3 | 1 | 1 650 | 14 700 | 1936 |
| SF-1106 | cottage | [2,5 ; 5] | 870, rang du Verger | 509 000 $ | 3 | 2 | 1 850 | 13 900 | 2005 |
| SF-1107 | chalet | [−2,5 ; 5] | 296, rang du Verger | 486 000 $ | 3 | 1 | 1 540 | 17 300 | 1986 |
| SF-1108 | moderne | [4 ; 4,5] | 630, boulevard de la Rivière | 776 000 $ | 3 | 2 | 2 430 | 11 800 | 2016 |

Descriptions :

- **SF-1051 :** « Turquoise, avec une galerie sur la rue Principale. Trois chambres à l'étage et un bureau près de l'entrée. »
- **SF-1052 :** « Plain-pied rose et coquet, à deux pas de l'église. Trois chambres et une cuisine qui donne sur la cour. »
- **SF-1053 :** « Duplex de brique avec escalier extérieur et balcon. Quatre chambres à l'étage, deux salles de bain. »
- **SF-1054 :** « Jaune beurre, lucarnes et poêle à bois. La galerie prend le soleil de l'après-midi. »
- **SF-1055 :** « Quatre chambres sous un toit bleu, bureau au rez-de-chaussée et une salle de bain par étage. »
- **SF-1056 :** « À quelques pas du IGA : on fait l'épicerie à pied. Deux salles de bain sur un seul niveau. »
- **SF-1057 :** « Sur le boulevard, avec la rivière au bout du terrain d'en face. Galerie blanche et toit rouge. »
- **SF-1058 :** « La plus petite de la rue Principale. Deux chambres, facile à chauffer, parfaite pour commencer. »
- **SF-1059 :** « Rouge grange, quatre chambres sous les lucarnes et un poêle à bois pour les soirs de tempête. »
- **SF-1060 :** « Maison lilas au bout du chemin des Épinettes. Bureau lumineux et trois chambres à l'étage. »
- **SF-1061 :** « Bungalow bleu sur la rue Principale Ouest, à cinq minutes du concessionnaire. Trois chambres de plain-pied. »
- **SF-1062 :** « Trois chambres, deux salles de bain et une grande galerie pour regarder passer la charrue. »
- **SF-1063 :** « Quatre chambres à l'étage et un bureau en bas. La rue mène tout droit au lac. »
- **SF-1064 :** « Petite maison jaune, bien isolée. Salon côté rue et salle à manger près de la cuisine. »
- **SF-1065 :** « Bardeaux gris, toit de tôle bleue et lucarnes. Le poêle à bois chauffe tout le rez-de-chaussée. »
- **SF-1066 :** « Brique chamois, balcon et escalier extérieur. Trois grandes chambres et un bureau. »
- **SF-1067 :** « Quatre chambres et deux salles de bain sans une marche à monter. Grande cour à l'arrière. »
- **SF-1068 :** « Façade bleue et galerie blanche, chemin des Épinettes Ouest. La patinoire est à deux coins de rue. »
- **SF-1069 :** « Blanche au toit rouge, comme sur les cartes de Noël. Quatre chambres et deux salles de bain. »
- **SF-1070 :** « Toit plat, murs blancs et grandes vitrines. Trois chambres à l'étage et bureau au rez-de-chaussée. »
- **SF-1071 :** « Chalet de bois rond, le lac gelé derrière la maison. Pignon vitré et terrasse à l'avant. »
- **SF-1072 :** « Bois foncé et toit rouge, avec le lac dans la cour. Trois chambres sous les combles. »
- **SF-1073 :** « Deux chambres, un bureau et une grande fenêtre dans le pignon. Les cabanes de pêche sont juste derrière. »
- **SF-1074 :** « Cheminée de pierre et terrasse. En hiver, on part en patins de la cour. »
- **SF-1075 :** « Le plus grand chalet du rang Saint-Joseph : quatre chambres, deux salles de bain et vue sur la glace. »
- **SF-1076 :** « Verte, au bord du chemin du Lac. Quatre chambres, lucarnes et poêle à bois. »
- **SF-1077 :** « Petit chalet au bout de la rue Principale Ouest. Deux chambres et tout le lac pour terrain de jeu. »
- **SF-1078 :** « Maison noire et bois, toit plat, quatre chambres. Le rang est tranquille, la vue est large. »
- **SF-1079 :** « Tout près du lac, dans une rue sans passage. Trois chambres et une galerie à l'avant. »
- **SF-1080 :** « Bois rond à l'orée de la forêt. Deux chambres, un bureau et beaucoup de silence. »
- **SF-1081 :** « Blanche, vitrée et baignée de lumière. Quatre chambres à l'étage, salon ouvert sur la rue. »
- **SF-1082 :** « Façade noire et volume de bois au-dessus de l'entrée. L'université est juste derrière les arbres. »
- **SF-1083 :** « La plus récente du village : quatre chambres, deux salles de bain et de grandes fenêtres partout. »
- **SF-1084 :** « Quatre chambres et un bureau, sur une rue bordée de bouleaux. Toit bleu, galerie blanche. »
- **SF-1085 :** « Au bout du chemin des Hauteurs, dos à la forêt. Planches rouges et quatre chambres à l'étage. »
- **SF-1086 :** « Lignes droites et toit plat, à la lisière du bois. Trois chambres et un bureau pour travailler en paix. »
- **SF-1087 :** « Centenaire du boulevard de la Rivière. Quatre chambres, lucarnes et poêle à bois, en face de l'eau. »
- **SF-1088 :** « Plain-pied vert avec deux salles de bain. La montagne se voit du bout de la rue. »
- **SF-1089 :** « Chalet au toit rouge, tout en haut du village. Trois chambres et la forêt comme voisine. »
- **SF-1090 :** « Lilas, avec une galerie et trois chambres. Le lac est à une rue. »
- **SF-1091 :** « Villa blanche de quatre chambres, avec une grande terrasse et un spa chauffé à côté de la maison. »
- **SF-1092 :** « Pierre dorée, balcon sur toute la façade et spa quatre saisons. Trois chambres à l'étage. »
- **SF-1093 :** « Façade sombre, colonnes claires et garage double. Le spa fume même par grand froid. »
- **SF-1094 :** « Quatre chambres, un bureau et un spa où toute la famille rentre. La terrasse prend le soleil couchant. »
- **SF-1095 :** « Murs terre cuite et colonnes blanches. Spa, terrasse et forêt derrière la maison. »
- **SF-1096 :** « La plus abordable de la rue : trois chambres, un bureau et son spa sur la terrasse. »
- **SF-1097 :** « Presque neuve, la plus grande de la rue. Quatre chambres, garage double et spa illuminé le soir. »
- **SF-1098 :** « Au bout de la rue OLI Paquet, tout près de la rivière. Quatre chambres, balcon, terrasse et spa. »
- **SF-1099 :** « Bungalow rouge sur la rue des Cardinaux. Trois chambres et une cour assez grande pour un potager. »
- **SF-1100 :** « Galerie blanche, toit rouge et trois chambres à l'étage. La patinoire se voit presque du salon. »
- **SF-1101 :** « Deux salles de bain et trois chambres sur un seul étage. Rue calme, voisins loin. »
- **SF-1102 :** « Ancienne maison de verger, jaune, avec lucarnes et poêle à bois. Quatre chambres. »
- **SF-1103 :** « Quatre chambres, un bureau et deux salles de bain. Idéale pour une grande famille. »
- **SF-1104 :** « Petite maison lilas de deux chambres. Peu d'entretien, beaucoup de neige à pelleter. »
- **SF-1105 :** « Au bord du rang du Verger, bleue sous son toit sombre. Trois chambres et un poêle à bois. »
- **SF-1106 :** « Trois chambres et deux salles de bain, avec les champs de l'autre côté de la rue. »
- **SF-1107 :** « Bois rond, cheminée de pierre et pignon vitré, au bout du rang. Trois chambres. »
- **SF-1108 :** « Noire et bois, sur le boulevard de la Rivière. Trois chambres et de grandes vitrines côté rue. »

## 25. Neige au sol et charrue

La neige est une vraie matière, pas un décor. Une **carte des hauteurs** couvre tout le village : un octet par carré de 32 cm, 0 = gratté jusqu'au sol, 255 = 1,5 m. Elle sert au relief autour du joueur, à la couleur des rues au loin et à la charrue.

- Au départ : pelouses d'environ 11 cm; rues de 7 cm avec quatre traces de pneus tassées; bancs de neige de 0,5 à 0,9 m le long des rues, ouverts devant les entrées; une entrée de garage sur trois reste à pelleter, les autres sont déneigées. Glace, stationnements et allées des lieux : déjà déneigés.
- **Relief :** une grille centrée sur le joueur, en quatre anneaux de plus en plus grossiers (mailles de 32 cm à 2,56 m, jusqu'à 164 m), déplacée par la carte dans le shader. Elle reçoit les ombres. Au-delà, le sol reste blanc et les rues se teintent selon la hauteur.
- **Roues :** toutes les autos tassent la neige sous leurs roues et laissent des traces.
- **Pelle de la Charrue :** lame de 3 m, à 3,6 m devant le centre du camion. En avançant, elle ramasse tout ce qu'elle touche, par pas de 16 cm pour ne rien sauter à haute vitesse. La neige ramassée n'est pas perdue : une partie est poussée devant en tas, le reste se déverse à **droite** en cordon irrégulier. Un cordon trop haut (1,1 m) déboule plus loin. En reculant, la pelle ne gratte pas et le tas reste sur place.
- Dans la rue, on voit l'asphalte; sur un terrain, le gazon gelé. Neige projetée à droite de la pelle, d'autant plus qu'on ramasse; bruit de raclage si le son est ouvert.
- Mets à jour seulement la partie modifiée de la texture, à chaque image. La neige revient après un rechargement.

## 26. Hockey jouable

Embarquer sur la glace, c'est entrer dans le match : on remplace un joueur de l'équipe qui attaque vers la droite. Deux patinoires, mêmes règles : **chemin des Épinettes** (Flocons contre Tuques, 36 × 18 m) et **parc** (Lynx contre Huards, 30 × 16 m, coins presque carrés, buts à ±12,6 m).

- **Vue :** caméra derrière le joueur, 5 m en arrière, 3 m de haut et un peu à droite, pour que la rondelle reste visible devant le bâton. Joueur au numéro 7, cercle jaune sous la rondelle quand on l'a.
- **Match de 3 minutes** à partir de 0-0, pointage et temps en haut de l'écran et sur le tableau de la patinoire. À la fin, le résultat s'affiche et un autre match commence.
- **Rondelle physique :** elle glisse, rebondit sur la bande et les coins ronds, sur les poteaux, l'extérieur des filets et les gardiens. Un but compte seulement si elle entre par l'avant.
- **Prendre la rondelle :** en passant dessus. **La voler :** bâton près de celle de l'adversaire, ou en tirant à moins de 1,15 m. Les adversaires font pareil.
- **Tir :** dans la direction du regard, de 17 à 30 m/s selon le temps d'appui (0,65 s au maximum). Un tir presque cadré est ramené juste à l'intérieur du poteau.
- **Passe :** au coéquipier le mieux placé devant soi. Si un coéquipier a la rondelle, la même touche demande la passe.
- **Autres joueurs :** le plus proche de la rondelle la poursuit, les autres se démarquent ou se replient. Le porteur évite les défenseurs, passe s'il est pressé, tire à moins de 9,5 m. Le gardien suit la rondelle à 3 m/s au plus, 2,5 sur un tir : les coins restent possibles. Un tir peut lever la rondelle.
- Messages : « Tu comptes ! », « But des Tuques. », « Arrêt du gardien ! Vise un coin du filet. », « Fin du match : … ». Le match s'arrête quand une fenêtre est ouverte et reste jouable avec `prefers-reduced-motion`.
- Sépare la logique du match de l'affichage pour pouvoir simuler des matchs complets sans navigateur.

## 27. Passants et boules de neige

- **Passants :** 30 personnes en manteau et tuque de couleurs variées marchent au bord des rues, dans les 150 m autour du joueur, et tournent aux carrefours. Elles s'arrêtent et saluent quand on se place devant elles à pied (« Allô ! », « Fait frette, hein ? »). Quand une auto arrive, elles sautent dans le banc de neige : on ne peut pas les frapper.
- **Boule de neige :** à pied, clic ou B; 22 m/s, trajectoire en cloche, un petit point au centre pour viser. Elle éclate sur le sol, les murs, les arbres et les gens. Par-dessus la bande, elle peut atteindre les joueurs de hockey; à l'université, les étudiants; dans les cours et les parcs, les enfants.
- **Réaction :** une bulle au-dessus de la tête (« Ayoye ! », « Bien visé ! », « Ma tuque ! »), de la neige collée au manteau pendant une vingtaine de secondes, puis une ou deux boules en retour si on est à moins de 24 m et pas monté à plus de 1,5 m. Se faire toucher éclabousse l'écran de blanc pendant une seconde. Une boule qui tombe tout près : « Manqué ! ».
- **Enfants :** ils rient (« Ha ha ha ! », « Encore ! », « Bataille ! ») et ne ripostent pas. Ceux qui courent s'arrêtent une seconde, les bras en l'air.
- **Modelé :** de vrais personnages, pas des boîtes ni des boudins. Visage avec paupières, nez, lèvres et oreilles, trois têtes (homme, femme, enfant), plusieurs peaux, coiffures, barbes et lunettes. Vêtements d'hiver avec plis, coutures, capuchons, boutons et foulards; mains à cinq doigts, gants et bottes lacées. Une expression aimable au repos.
- Les mêmes personnages servent partout : passants, élèves avec sac à dos, enfants, joueurs et gardiens de hockey avec leur équipement, partisans, skieurs, commis et clients de l'épicerie, vendeur, garagiste, conducteur visible au volant et baigneurs des spas.
- **Mouvement :** genoux et coudes qui plient, pas qui suit la vitesse, tête qui se tourne vers ce qui se passe (détails à la section 41). Le bas du manteau s'ouvre avec les jambes, sans que la cuisse le traverse.
- Dessine-les en pièces instanciées, avec trois niveaux de détail selon la distance. Vise environ 11 000 triangles par personne à quelques mètres et le détail complet seulement de tout près.

## 28. Sauter et grimper

**Espace**, ou le bouton « Sauter », fait sauter à pied, dans les maisons et à l'épicerie (**T** au sous-sol, où Espace part le disco). Le but est d'**accéder à des endroits** : bancs de neige, autos, galeries, toits, clôtures, modules de jeu. En auto, T garde son rôle : revenir sur la rue. En ski, il saute comme Espace. Il ne fait rien sur la glace ni au garage.

| Règle | Dehors | Dans une maison |
|---|---|---|
| Vitesse de départ, avec une gravité de 14 m/s² | 6,7 m/s, donc 1,6 m de haut | 5,4 m/s, donc 1 m, ou moins sous un plafond bas |
| Rebord à portée de main, au-dessus des pieds | 1,25 m | 0,95 m |
| Marche montée sans sauter | 0,35 m | 0,25 m |
| Dégagement demandé au-dessus des pieds | 1,6 m | 1,3 m |

- **Grimper :** en l'air, si on avance vers un rebord à portée de main, assez plat et dégagé, le joueur s'y hisse tout seul en un tiers de seconde. Dehors, on atteint ainsi près de 2,9 m depuis le sol, et 2 m de plus depuis le toit de son auto.
- **Appuis :** tout ce qui se voit et ne bouge pas peut porter le joueur, autos stationnées comprises. Lis les vrais triangles affichés à une dizaine de mètres autour de lui, range-les par cases et relis-les quand il s'éloigne. Sur une pente de plus de 50 degrés, on glisse vers le bas.
- **Obstacles :** au sol, ceux de la section 7 suffisent. En l'air, en hauteur, dans une cour ou un parc, ce sont les vraies formes qui arrêtent.
- **Élan :** en l'air, on garde sa vitesse et on peut corriger sa direction. Tomber ne blesse pas : la vue fléchit, un bruit sourd suit la force de la chute et la neige vole.
- **Neige :** on se tient sur la neige de la section 25. Un banc de 0,8 m donne autant d'avance pour sauter.
- **Toits :** ceux des bungalows, des canadiennes et des chalets s'atteignent par endroits depuis le sol; celui d'un cottage, depuis le toit de l'auto stationnée contre le mur.
- **Spas de la rue OLI Paquet :** on peut sauter dedans : éclaboussures, puis « Ahhh, l'eau est à 40 degrés ! Saute vers le bord pour ressortir ».
- **Patinoires :** passer par-dessus la bande fait embarquer dans le match.
- **Maisons :** on monte sur les meubles. Murs, portes, escaliers et poteau du sous-sol restent infranchissables, et la tête s'arrête au plafond.
- **Épicerie :** un petit saut sur place de 0,7 m, sans grimper.
- Conseil en débarquant : « WASD pour marcher, Espace pour sauter et grimper, clic ou B pour lancer une boule de neige. E près de l'auto pour remonter ».

## 29. Écoles, garderies et parcs

Sept lieux inventés dans les nouveaux quartiers. On s'y promène à pied et on joue dans les modules; on n'entre pas dans les bâtiments.

| Lieu | Rue | Carrefours (colonne, rangée) | Côté | Centre (x ; z) |
|---|---|---|---|---|
| École des Flocons | rue Principale Ouest | (−1, 1) à (0, 1) | sud | −296,7 ; −25,3 |
| École du Verger | rue des Cardinaux | (−1, 4) à (0, 4) | nord | −305,6 ; 269,5 |
| Garderie Les P'tits Flocons | rue du Quai Ouest | (−1, 2) à (0, 2) | sud | −304,1 ; 90,3 |
| Garderie La Tuque à pompon | rue des Cardinaux | (1, 4) à (2, 4) | nord | −47,4 ; 243,6 |
| Parc des Bouleaux | rue des Bouleaux | (0, −1) à (1, −1) | nord | −194,8 ; −323,3 |
| Parc du Lac | rue du Quai Ouest | (−3, 2) à (−2, 2) | sud | −533,7 ; 71 |
| Parc des Vergers | rang du Verger | (3, 5) à (4, 5) | nord | 175,6 ; 384,3 |

Chacun est au milieu de son segment, le centre à 30 m de l'axe de la rue. Coordonnées locales : x le long de la rue, +z vers la rue, origine au centre, donc chaussée à z = 30. Le lieu va de z = −31 à 24, et jusqu'à x = ±30 pour une école, ±21 pour une garderie, ±25,5 pour un parc.

**Place à faire :** calcule d'abord tous les terrains et place les 68 annonces. Libère ensuite les terrains dont le centre est à moins de 8,5 m de ces limites en x, entre z = −37 et 26 : 17 terrains, tous sans annonce. Enlève les arbres qui tombent dans un lieu, sans changer les autres tirages au sort. Ouvre les bancs de neige devant les entrées. La neige des lieux est tassée; sentiers, cours asphaltées et stationnements sont déneigés.

### Les écoles

- Corps principal de 36 × 13 m sur deux étages et gymnase de 17 × 17 m. Bandes de couleur sous les fenêtres, entrée sous un auvent à quatre colonnes de couleur, nom de l'école en grand sur la façade.
- Devant : débarcadère relié à la rue par deux allées (x = ±20), autobus « Écoliers », panneau « Zone scolaire 30 », mât et drapeau.
- Derrière, une cour clôturée : terrain asphalté de 29 × 15 m avec lignes et panier de basket, marelle, château, trois balançoires, dôme de grimpe, tourniquet, fort et bonhomme de neige.
- **Escalier de secours** à l'arrière, avec un panneau « Toit » : il mène sur le toit, à 7,8 m.

### Les garderies

- Bâtiment d'un étage de 22 × 11 m, toit à deux pentes, fenêtres à cadres de couleur, entrée entre deux colonnes de blocs, stationnement avec deux autos.
- La Tuque à pompon porte une tuque géante sur son toit. Les P'tits Flocons a un flocon géant, et trois gros blocs A, B et C à côté de la façade.
- Cour clôturée à l'arrière : petite tour à glissade, maisonnette, trampoline, deux balançoires, trois chevaux à ressort, tuyau, fort et bonhomme de neige.

### Les parcs

- Environ 50 × 52 m, clôture basse, arche au nom du parc, sentiers, bancs, lampadaires et arbres.
- Cinq balançoires, deux trampolines, dôme, tourniquet, deux bascules, maisonnette, tuyau, fort et bonhomme de neige, butte de neige de 1,2 m.
- La pièce maîtresse change d'un parc à l'autre : un château au Parc des Bouleaux; un château à la tour de 4,6 m au Parc des Vergers; un **bateau de pirates** au Parc du Lac. Le bateau a un pont à 1,6 m, un escalier de poupe, une glissade sur le côté, une voile et un mât à échelons. En sautant d'une prise à l'autre, on atteint le nid-de-pie, à 4,7 m.

### Les modules

Ce sont de vraies formes solides, à l'échelle du joueur.

- **Tours :** toit pointu, marches à l'arrière, glissade à l'avant. Plancher à 1,15 m à la garderie. Un château a deux tours, à 1,7 et 3,1 m, reliées par une passerelle, et un mur d'escalade à prises de couleur, assez incliné pour se monter en marchant.
- **Glissades :** dès qu'on y met le pied, on s'assoit et on descend jusqu'au bout. Accélération de 9,5 × pente − 1,1 m/s², vitesse de 1,4 à 9 m/s : environ 5 m/s depuis 1,7 m, 8 depuis 4,6 m. T fait sauter en route.
- **Balançoires :** pendule de 1,95 m. **E** à moins de 1,5 m d'un siège libre (« Se balancer »). W pousse dans le sens du mouvement, jusqu'à 77 degrés; S freine. E (« Descendre ») ou T fait sauter en gardant l'élan. Conseil : « Garde W pour prendre de l'élan, S pour ralentir. Espace pour sauter en plein vol ».
- **Trampolines :** toile à 0,8 m du sol, rayon de 1,75 m. On rebondit tout seul; Espace enfoncé, chaque rebond monte plus haut, jusqu'à près de 6 m. Conseil : « Garde Espace enfoncé pour rebondir de plus en plus haut ».
- **Les autres modules** sont immobiles; on peut grimper dessus.

### Les enfants

- 62 enfants et un adulte par lieu. Ils montent les marches et descendent les glissades en boucle, se balancent, sautent au trampoline et courent dans la cour. Une ou deux balançoires par lieu sont prises, les autres sont libres.
- Taille : 64 à 76 % de celle d'un adulte, 52 à 60 % à la garderie. Manteaux et tuques variés, mêmes maillages instanciés que les passants, dessinés à moins de 210 m du joueur.
- Un enfant qui court s'arrête et lève les bras quand le joueur arrive à 1,2 m. L'adulte se tourne vers lui à 7 m.

## 30. Aéroport, avions et Port-Aurore

- **Aéroport de Saint-Flocon**, à l'ouest du village, au bout du chemin de l'Aéroport : piste de 900 m éclairée, voie de circulation, tablier, aérogare vitrée sous un toit en vague, tour de contrôle, hangars, stationnement. Un bouton des annonces y conduit.
- **Trois avions inventés**, compagnie fictive « Air Flocon », sans vraie marque : Harfang (hélice, 4 places), Outarde (deux hélices), Boréal 500 (réaction). E à côté d'un avion : il est placé au bout de la piste, face à l'autre ville.
- **Pilotage indulgent.** L'avion se remet à plat tout seul, plane sans gaz en perdant de la hauteur et arrondit près du sol. On ne s'écrase que contre une montagne, un immeuble ou un arbre; un écrasement ou un plongeon ramène à l'aéroport le plus proche, avion réparé. Au bord du monde, l'avion fait demi-tour.
- À l'écran : altitude, gaz, vitesse, flèche et distance vers l'autre ville, un conseil à la fois pour l'approche.
- **Port-Aurore**, au bord de la mer, à environ 5 km : son propre aéroport, tours, quartiers de brique et de pierre, commerces, place avec patinoire et sapin illuminé, hôtel-château, grande roue qui tourne, port avec navires et grues, phare. On y marche et on y conduit; l'auto attend au stationnement de l'aéroport. Charge cette ville seulement à l'embarquement.
- Un trajet complet dure environ une minute. Une partie reprise à Port-Aurore y redémarre.

## 31. Jour et nuit

- N, ou un bouton : la nuit tombe en quelques secondes en passant par un coucher de soleil, et le choix est retenu.
- La nuit : lune, étoiles, aurores boréales au nord, fenêtres allumées, lampadaires, vitrines, bords de piste, phares et feux arrière. À l'intérieur des maisons, il fait nuit dehors et les lampes éclairent les pièces.
- Le jour ne doit rien coûter de plus : pas une lampe calculée quand il fait clair. La nuit, évite une vraie lumière 3D par lampadaire : peins toutes les flaques de lumière dans une image vue du dessus que les matières relisent.

## 32. Ferme, animalerie et compagnons

- **Ferme des Flocons**, rang du Verger : maison de ferme, grange, silo, clôtures toutes fermées. Vaches, chevaux, moutons, cochons dans leur enclos et poules se promènent, broutent et picorent. On peut les flatter.
- **Animalerie Pattes et plumes**, rue Principale : on y entre à pied. Quatre chiens, quatre chats et quatre oiseaux attendent dans des enclos propres, chacun avec un nom, un caractère et un prix (60 à 900 $). E ouvre la fiche, un bouton confirme l'adoption.
- L'animal adopté suit à pied, s'assoit dans l'auto, entre dans les maisons et reste après un rechargement. On peut lui donner un nom et le laisser à la maison.
- **Modèles.** Sculpte les animaux en volumes continus, avec squelette et pelage; les oiseaux ont des plumes posées une à une qui se chevauchent. Pas d'assemblage visible de boules et de boîtes. Garde une version légère au-delà de 7 m.

## 33. Lois de la physique, vol d'autos et Comète

- **Physique.** Poteaux, arrêts, clôtures, bacs, bornes-fontaines, bonshommes de neige et autos stationnées ont une masse, une résistance et un frottement. Un choc renverse, casse ou pousse selon l'énergie; l'auto perd la quantité de mouvement qu'elle donne et sa carrosserie se bosselle. Un gros arbre ou un mur arrête net.
- **Vol d'autos.** À pied, E à côté d'une auto stationnée la vole : l'alarme sonne, le propriétaire crie, la neige du toit s'envole avec la vitesse. L'auto du joueur reste où elle est, un point orange la montre sur la carte. Au-delà de trois autos volées, la plus ancienne retourne chez elle.
- **Comète**, au concessionnaire : 500 km/h, 1 000 000 000 $. Les collisions restent justes à cette vitesse (découpe le déplacement en petits pas).

## 34. Police, hôpital, centre d'achat et magasins de jouets

Chaque lieu a sa façade, son stationnement déneigé avec quelques autos, un bouton dans « À voir aussi », un dessin sur la carte et un intérieur où l'on marche. E entre, agit et sort. Charge un intérieur seulement quand on y entre et libère-le à la sortie.

- **Poste de police**, rue Principale : accueil avec sergent, avis de recherche drôles, bureau des enquêtes, salle d'interrogatoire, deux cellules. Le sergent réclame 500 $ par auto volée. On peut s'enfermer dans la cellule libre : la porte bloque vraiment et se rouvre après six secondes. Un prisonnier jase dans l'autre. Deux autos de police dehors, bande bleue et gyrophares; on peut les voler, et les gyrophares clignotent.
- **Hôpital**, rue du Quai, enseigne H blanc sur bleu : accueil et salle d'attente, urgence (le médecin fait un examen), radiologie (un squelette s'allume sur l'écran), corridor et quatre chambres avec lits, moniteurs animés et patients. Une ambulance dehors, qu'on peut voler aussi. N'utilise pas de croix rouge : c'est un emblème protégé.
- **Carrefour Saint-Flocon**, chemin des Épinettes : hall vitré, fontaine animée où lancer une pièce, trois comptoirs de restauration et quatre boutiques (jouets, mode, sports, électronique).
- **Cinq boutiques de jouets** réparties dans le village, chacune avec ses couleurs, un ourson sur le toit et un petit train qui tourne. Douze jouets à acheter (8 à 45 $), modélisés en rondeur : ourson, canard, camion, dinosaure, fusée, robot, locomotive, avion, ballon, toupie, licorne, blocs. Le jouet choisi se voit dans la main, dedans comme dehors, et la collection est retenue.

## 35. Tous les bâtiments s'ouvrent

Aucune porte n'est un décor : tout bâtiment fermé du village et de Port-Aurore a un intérieur. On y entre avec E, à pied devant la porte ou en auto arrêtée devant la façade. Le bouton rouge nomme toujours l'endroit (« Entrer au 214, rue du Phare », « Entrer dans l'église »).

- **Maisons ordinaires (536).** Même générateur d'intérieurs que les maisons à vendre, avec un plan et un décor tirés de l'adresse : la même porte mène toujours à la même maison. Couleurs tirées de la façade. Un habitant s'y trouve, avec un prénom, une allure et trois répliques, et répond à « Parler à… ». Pas de fiche, pas de prix, pas de récompense.
- **Commerces.** Un décor par métier (au moins : dépanneur, café, quincaillerie, boulangerie, pâtisserie, pharmacie, casse-croûte, coiffure, barbier, librairie, boucherie, poissonnerie, fromagerie, fleuriste, cordonnerie, dentiste, friperie, bar, notaire, banque, épicerie, musique, galerie, hôtel, vélos, crémerie, jeux, bijouterie, cinéma). L'enseigne choisit le décor. Chacun a un commis qui répond, des clients et un petit achat.
- **Grands lieux du village.** Église (bancs, vitraux, orgue, cloche à sonner); université BOBINE (hall avec bobine géante, amphithéâtre, bibliothèque, laboratoire); écoles (corridor à casiers, classe, local d'arts, gymnase avec panier à lancer); garderies (salle de jeux, sieste, cuisine); laiterie de la ferme; salle de montre du concessionnaire avec deux vraies autos du jeu et le catalogue; atelier de mécanique; cabane à patins; 22 cabanes à pêche où l'on pêche des poissons qui se vendent; cabanons derrière les maisons; chalet au pied du mont, où l'on entre en skis et d'où l'on ressort en skis.
- **Aéroports.** Aérogare à deux portes : on entre côté ville, on ressort côté piste, et l'inverse. Comptoirs, tableau des départs, carrousel à bagages qui tourne, café. Tour de contrôle avec la vraie vue d'en haut. Hangar de l'aéroclub avec un biplan.
- **Port-Aurore (377 immeubles).** Une enseigne au rez-de-chaussée ouvre sur son commerce. Ailleurs, un hall avec concierge et un ascenseur jusqu'au dernier étage : un appartement habité ou un bureau, avec la vraie vue de la ville à cette hauteur. L'hôtel-château et le phare s'ouvrent aussi.

La vue par les fenêtres est prise dans la vraie ville, à la hauteur de la pièce, de jour comme de nuit. Les plans ne se chargent qu'à la première porte ouverte. Entrer prend environ une seconde, et la mémoire ne grossit pas d'une visite à l'autre. Un rechargement ramène dans la même pièce, au même étage.

## 36. Police de la route, cinéma, achat de maisons, saisons et autoroute

- **Police de la route.** Une vingtaine de policiers avec un radar et leur auto au bord des rues des deux villes, avec des panneaux « Maximum 100 ». À plus de 100 km/h à moins de 20 m de l'un d'eux, il allume ses gyrophares et suit exactement le trajet du joueur. Il l'arrête s'il reste collé assez longtemps et l'amène en cellule : 20 secondes d'attente ou une caution. On le sème avec 300 m d'avance ou en se cachant dans un bâtiment. Limite dans la constante `LIMITE`.
- **Cinéma.** Une salle avec écran, sièges et maïs soufflé, qui joue un dessin animé original et les vidéos que la personne choisit sur son appareil. Aucun contenu protégé dans le projet.
- **Acheter une maison.** Bouton vert « Acheter » (touche O) sur la carte de l'annonce et dans la fiche. L'argent sort de la poche, la pancarte devient « Ta maison », un bouton « Aller à ma maison » apparaît et on peut la revendre au même prix. L'achat survit au rechargement.
- **Saisons.** Touche V ou bouton : hiver, printemps, été, automne, avec un fondu, et le choix est gardé. Sans neige : gazon, trottoirs, lac et rivière en eau qui repoussent le joueur, arbres en feuilles de la couleur de la saison, herbes et fleurs, vêtements légers, ballons d'eau au lieu des boules de neige, dek hockey, montagne de ski changée en station de randonnée. Le village reste exactement le même.
- **Autoroute des Aurores.** Cinq kilomètres au fond de la vallée, du chemin de l'Aéroport à la rue de la Marée de Port-Aurore. Deux fois trois voies de 3,9 m, muret central, glissières, lampadaires doubles tous les 60 m, portiques verts avec les distances, panneaux « Maximum 600 », forêt des deux côtés. Le relief est aplani autour du tracé. Port-Aurore se construit derrière un court fondu à l'entrée. L'itinéraire peut aller d'une ville à l'autre, bouton « Prendre l'autoroute » dans les annonces.

- **Snowboard et tricks.** Touche X ou bouton : skis ou planche, choix gardé. En planche, la personne est de côté, la planche suit ses deux pieds et penche sur la carre dans les virages; en ski, chaque jambe plie selon la pente et le virage. Dans les airs : vrilles par demi-tours (180, 360, 540…), frontflips et backflips simples ou multiples, grabs selon la direction tenue (ski : Safety, Mute, Japan, Nose, Tail; planche : Indy, Method, Melon, Nose, Tail). W et S ne comptent que si on les relâche puis les rappuie après le décollage. Quand on lâche tout, le corps finit son tour et se replace. On tombe si on atterrit de travers ou la tête en bas : roulade, puis on se relève. On peut atterrir et repartir à reculons (Switch, 25 % de plus). Le nom du trick s'affiche pendant le saut, puis les points, la qualité (parfait, normal, de justesse) et le combo, jusqu'à x3. 1 point = 1 $. Record du meilleur trick et de la meilleure descente.
- **Parc à neige.** Quatrième descente, entre La Promenade et La Bobine, avec un porche : tremplins Petit (1,5 m), Moyen (2,6 m) et Géant (3,9 m) à lignes bleues, deux caisses, un rail droit et un rail arc-en-ciel, chacun avec une petite rampe. On s'y accroche tout seul en passant par la rampe ou en sautant dessus; A et D mettent de travers (Boardslide, Rail slide, 50-50), Espace fait sauter en bas.
- **Station de randonnée.** Au printemps, en été et en automne, le mont Saint-Flocon perd ses portes de slalom, ses tremplins et ses skieurs. À la place : trois sentiers de terre balisés en vert, bleu et noir (des Fougères, du Renard, des Crêtes), une arche et un panneau au départ, des marches de bois, cinq points de vue à découvrir (500 $ chacun, 5 000 $ pour le dernier), trois belvédères avec longue-vue qui grossit vraiment la ville, un gros rocher, une halte aux framboises, un camping, des bancs, des cairns et des marcheurs. W marche, Maj court, Espace saute, E agit. Un chrono mesure la montée, avec un record par sentier et une prime. Le télésiège fonctionne aussi. En hiver, tout redevient la station de ski, sans recharger la page.
- **Douanes.** Dans les deux aérogares, au départ comme à l'arrivée : comptoir avec un agent qui tamponne un passeport gardé en mémoire, bagages aux rayons X, portique, portes verte (rien à déclarer) et rouge, chien renifleur. Les barrières bloquent vraiment le passage jusqu'au contrôle. Amende de 50 $ si on passe par la porte verte avec de la nourriture ou plus de 10 000 $. Boutique hors taxes et café après le contrôle.

## 37. Mise en ligne

Facultatif : il faut un dépôt GitHub et un compte Azure. Ne crée aucune ressource et ne rends rien public sans l'accord de la personne.

- **Azure Static Web Apps**, plan gratuit, alimenté par un workflow GitHub Actions, sans étape de build. N'envoie que les fichiers du site : ni documentation, ni fichiers cachés.
- Un envoi sur `main` remplace le site, sauf si seuls des fichiers `.md` ont changé. Une demande de fusion crée une copie de test à une adresse à part, effacée à la fermeture. On peut aussi relancer la mise en ligne à la main.
- Avant l'envoi, vérifie la syntaxe de chaque module et la présence de chaque fichier demandé, **majuscules comprises** : Azure les distingue dans les noms de fichiers, un Mac non.
- Épingle les actions à un commit précis, donne au workflow des droits de lecture seulement et garde le jeton de déploiement dans un secret GitHub, jamais dans le code.

## 38. Trafic, bandits, prison, armurerie et parc d'attractions

- **Trafic.** Des autos roulent dans les rues des deux villes, gardent leur droite, arrêtent aux coins, évitent le joueur et klaxonnent. Douze modèles inventés de plus au concessionnaire, de 7 500 $ à 850 000 $ : petite rétro, tout-terrain, camionnette, sport, supersport. Aucune marque ni aucun logo réel.
- **Amende.** Accrocher une auto, en marche ou stationnée, coûte exactement 15 000 $, ou ce qui reste en poche.
- **Casser la ville.** Briser un poteau, une borne, une clôture ou une pancarte coûte une amende de 1 000 000 000 $, ou tout ce qui reste en poche. Pas de prison pour ça.
- **Les Masqués.** Une bande de bandits facile à reconnaître : masques, chandails rayés, auto mauve, étiquette « Bandits » et flèche mauve sur la carte. Ils volent de l'argent et enlèvent des cœurs. On les arrête avec des boules de neige ou en fonçant dans leur auto : prime de 1 500 $.
- **Arrestations.** La police arrête aussi des personnages : un chauffard, un piéton, les bandits. On les retrouve ensuite en cellule.
- **Pénitencier de Saint-Flocon.** Une très grande prison : murs avec barbelés, six miradors avec projecteurs, poste de garde, château d'eau, cour avec détenus et gardiens. Dedans : accueil avec photo, bloc de quarante cellules sur deux étages, cafétéria, gymnase. Le joueur arrêté y attend 20 secondes, ou touche le gros bouton rouge « Sortir de prison » (touche P) : 500 $, ou ce qui lui reste, et il est dehors tout de suite. En cellule, la souris reste libre pour pouvoir cliquer. Derrière l'affiche « LIBERTÉ », il peut creuser un tunnel et s'évader; la police le cherche alors dehors.
- **Voler une auto de police.** Possible, mais la police arrive tout de suite, on ne peut pas la semer, et ça finit en cellule.
- **Armurerie du Nord.** Magasin en bois rond, chemin des Épinettes, avec stand de tir et pointage. Cinq armes jouets : pistolet à neige 900 $, fusil à peinture 3 500 $, carabine à lunette 8 000 $, mitraillette à peinture 15 000 $, bazooka à neige 40 000 $. Elles tirent de la neige et de la peinture : les personnes touchées tombent, restent tachées, se relèvent et se sauvent. Jamais de sang ni de blessure, et les enfants ne sont pas des cibles. Deux passants touchés en 25 secondes, ou un policier : la police arrive.
- **Féerie boréale.** Un parc d'attractions original au bord de l'autoroute, sans nom, personnage ni dessin tiré d'un parc réel. Entrée, rue des Lanternes, grande boule de neige, six manèges où l'on monte vraiment, visiteurs, feux d'artifice la nuit. Trois lieux à visiter : le château de Givrelune; le Manoir aux Murmures, avec fantômes, portraits qui suivent du regard et passage secret; la Croisière des lutins, un tour de bateau d'une minute et quart dans un soulier géant : atelier de jouets, grotte de glace, tunnel de bonbons, fête à la cabane à sucre et chorale, sur un air composé pour le jeu.
- **Emplacements.** Le Carrefour Saint-Flocon est rue du Quai Ouest, loin des autres magasins. Garde au moins une centaine de mètres entre les grands commerces.

---

À la fin, résume ce que tu as construit, ce que tu as testé et ce que tu n'as pas pu vérifier.

## 39. Tenir dans la mémoire d'un téléphone

Sans changer un seul détail visible, vise moins de 750 Mo de pointe au chargement et moins de 300 Mo ensuite pour la page dans Safari sur iPhone.

- **Sommets partagés.** Deux sommets identiques au bit près ne sont gardés qu'une fois, avec un index. Rien n'est simplifié ni arrondi de plus.
- **Assemblage en tableaux typés.** Aucune liste de nombres pour les points. Verse les pièces finies dans leurs tuiles au fur et à mesure, et rends la main au navigateur entre deux lots pour qu'il libère la place.
- **Une seule copie.** Une fois une tuile envoyée à la carte graphique, la page oublie la sienne. L'escalade et les objets cassés la relisent au besoin, puis elle est oubliée de nouveau.
- **Dessins d'affiches.** Efface le canevas d'une texture extérieure dès son envoi, sauf s'il sera redessiné. Ne le fais pas dans les lieux qu'on visite : leurs textures sont détruites puis réutilisées.
- **Image coupée par l'appareil.** Recharge la page et reprends au même endroit, une fois par minute au plus.
- **Preuve.** Compare l'ancienne et la nouvelle version pixel par pixel, sur une douzaine de vues fixes.

## 40. Menu, destinations et corps qui plie

- **Écran de jeu.** En haut à gauche, sous la plaque de rue, une seule rangée : le bouton Menu, toujours à la même place, puis seulement l'action du moment (Débarquer ou Monter, Quitter et Sommet en ski, Sortir dans un bâtiment, Panier au IGA). Rien d'autre. Sur téléphone, le bouton Menu n'a que son icône et la fiche de la maison proche se réduit à la photo, au prix, à l'adresse et aux boutons.
- **Menu** (I, Échap ou le bouton). Panneau à gauche sur ordinateur, tiroir du bas sur téléphone ; le jeu reste visible derrière. En haut : carte et destinations, fiche de la maison (à l'intérieur), ski ou randonnée. Au milieu, des interrupteurs : drift, snowboard, nuit, son. Puis les quatre saisons, chacune son bouton, et l'aide. Chaque réglage montre son état ; seuls ceux qui servent à l'endroit présent sont affichés. Les touches directes marchent toujours.
- **Choisir une destination.** Tout choix d'endroit (bouton, carte, fiche ou liste des maisons) ouvre la même question : « Y aller directement » ou « Suivre le GPS », avec la distance par la route. En direct, on sort d'abord de l'endroit où l'on est (maison, magasin, montagne, patinoire, spa, manège), puis on arrive dans son auto, garée dans la voie de droite, l'endroit du côté du passager, à la première place libre. Au parc et à la prison, on arrive devant l'entrée. Impossible pendant une poursuite de police ou dans une cellule barrée. L'autre ville se prépare pendant le fondu.
- **Ordinateur et tablette.** Même écran dégagé : bouton Menu réduit à l'icône et à sa touche, petite carte ronde (150 px), fiche de maison compacte sur une rangée de boutons. À la souris, Sauter, Lancer, Passe et Arme ne sont que de petits rappels de touche, en bas à droite. À partir de 1200 px de large, les messages se placent tout en haut, hors de la route.
- **Téléphone couché** (moins de 500 px de haut) : petite carte, messages en haut au centre, fiche en bas au centre.
- **Corps penché.** Le manteau ne bascule pas d'un bloc avec le tronc : sous la taille, il suit le bassin, qui ne prend que le tiers de l'inclinaison. Un bassin de la couleur du pantalon ferme le dessous. Vérifie de dos et de côté l'élan du saut, la position de vitesse, l'atterrissage et chaque grab, en ski et en snowboard : aucun trou, aucun morceau détaché.

## 41. Mouvements des personnages

Le mouvement se calcule à partir du déplacement réel, pas d'une oscillation. Une image arrêtée doit déjà montrer ce que la personne fait.

- **Marche et course.** Le pied au sol reste planté pendant que le corps passe au-dessus : talon, plante, pointe. L'autre pied se lève et revient devant. La cadence et la longueur du pas suivent la vitesse; au-dessus de 2,5 m/s, on court, avec une phase en l'air, les coudes pliés et le corps penché. Bassin et épaules tournent en sens contraire. Le corps penche dans les virages et quand on accélère ou freine.
- **Sur place.** Le poids passe d'une jambe à l'autre, la personne respire et regarde autour d'elle. Tourner sur place fait bouger les pieds.
- **Gestes.** Saluer de la main; armer derrière la tête puis lancer; lever les bras en se sauvant; tomber les genoux et les bras lâches. Départs, arrêts et changements de pose sont toujours progressifs.
- **Patinage.** Poussées de côté vers l'arrière, retour du pied sous le corps, croisés dans les virages, marche arrière en « C » pour les défenseurs qui se replient face à la rondelle, freinage avec les deux patins en travers et copeaux de glace. Un joueur accélère, freine et tourne avec de l'élan : jamais de demi-tour instantané.
- **Bâton.** Il mesure 1,22 m de la main du haut au talon, et la palette fait 50° avec le manche : à 45° du sol, elle repose à plat. La main du haut est devant la hanche, à la hauteur de la taille, jamais à l'épaule ni dans le ventre. La main du bas serre le manche 33 cm plus bas, 42 cm pour un tir frappé. Le gant se place d'abord sur le manche, doigts autour et pouce vers la palette; le poignet, le coude et l'épaule suivent, avec un poignet qui ne casse pas de plus d'une quarantaine de degrés en jeu normal. L'épaule du bas descend un peu.
- **Rondelle au bâton.** Le plat de la palette pousse la rondelle, côté creux ou revers, et saute par-dessus pour changer de côté. Le porteur la promène d'un côté à l'autre, plus large quand un adversaire approche. Les deux mains restent sur le manche, sauf à pleine vitesse sans la rondelle et en marche arrière. Un défenseur darde vers la rondelle. Certains joueurs sont gauchers. La rondelle dessinée fait 22 cm de large : plus grosse qu'une vraie pour rester visible, mais plus petite que la palette.
- **Vêtements.** Sous la taille, le chandail ou le manteau suit le bassin et non les épaules, et le tissu passe toujours par-dessus les cuisses : quand la jambe se lève ou s'écarte, le bas du vêtement est repoussé autour d'elle. Le haut de la jambe reste dans le bassin. Aucune partie de la culotte ou du pantalon ne doit percer le vêtement, de face, de côté ou de dos.
- **Tirs et passes.** Le tir frappé arme le bâton derrière l'épaule, le tir du poignet ramène la rondelle derrière soi, la passe la balaie. La rondelle part au moment du contact, puis le bâton continue sa course. Se faire enlever la rondelle pendant l'élan annule le tir.
- **Gardien.** Position basse, petits pas de côté, papillon sur un tir, mitaine, bloqueur ou jambière du côté où la rondelle arrive. La mitaine est ouverte vers le tireur et la plaque du bloqueur fait face au jeu.
- **Patins.** On doit reconnaître un patin au premier coup d'œil, même de dos et d'en haut : bottine noire rigide qui monte au-dessus de la cheville, embout gris, languette de feutre, lacets blancs, bande de la couleur de l'équipe. Dessous, un support pâle à deux piliers avec du vide entre les deux, et une lame d'acier foncé qui ressort sur la glace blanche. Le bas de hockey s'arrête à la languette, il ne couvre pas la bottine. La tige suit le mollet et le bas de la bottine suit le pied. Les patins font une ombre.
- **L'été.** Sans glace, les mêmes bottines ont quatre roues alignées, et on patine avec les mêmes gestes, sans copeaux de glace. On entend la rondelle sur la bande, le poteau, le filet et les bâtons.
- **But et mise au jeu.** L'équipe qui marque lève les bras et rejoint le marqueur pendant environ trois secondes, l'autre baisse la tête. Tous reviennent ensuite au centre; les deux centres se placent face à face, bâton sur la glace.
- **Bandits.** Ils courent le bâton dans une main. Tout près, ils le tiennent à deux mains par-dessus l'épaule, jambes fléchies, et tournent autour du joueur. Le coup s'arme derrière (0,44 s, le temps de reculer), passe devant avec un pas en avant, puis emporte les épaules. Touchés, ils chancellent une main à la tête; vaincus, ils tombent ou lèvent les mains, le bâton par terre. Ils contournent l'auto du joueur.
- Mets ces calculs à part de l'affichage et de la logique du match, et prévois une page d'essai qui montre un geste image par image.

## Annexe A. Sources des photos CC0

Pages d'origine, licence CC0 1.0 indiquée pour chacune. Auteur entre parenthèses quand il est connu.

**Salon (8)**

1. https://www.rawpixel.com/image/5927318/photo-image-public-domain-minimalist-house
2. https://www.rawpixel.com/image/5927053/photo-image-frame-light-public-domain
3. https://www.rawpixel.com/image/5917348/image-frame-light-public-domain
4. https://www.rawpixel.com/image/3285035/free-photo-image-living-room-map
5. https://www.rawpixel.com/image/5970065/living-room-interior-house
6. https://www.rawpixel.com/image/430394/free-photo-image-living-room-interior-house (Scott Webb)
7. https://www.rawpixel.com/image/5927077/photo-image-public-domain-minimalist-house
8. https://www.rawpixel.com/image/5915137/image-light-public-domain-plants

**Cuisine (10)**

1. https://www.rawpixel.com/image/6042580/photo-image-public-domain-house-kitchen
2. https://www.rawpixel.com/image/5919940/photo-image-light-public-domain-shadow
3. https://www.rawpixel.com/image/6043001/photo-image-public-domain-house-kitchen
4. https://www.rawpixel.com/image/5912749/image-public-domain-kitchen-interior
5. https://www.rawpixel.com/image/5922237/photo-image-public-domain-house-kitchen
6. https://www.rawpixel.com/image/5924425/photo-image-public-domain-kitchen-living-room
7. https://www.rawpixel.com/image/5913547/image-public-domain-kitchen-red
8. https://www.rawpixel.com/image/5924472/photo-image-public-domain-kitchen-room
9. https://www.rawpixel.com/image/5925293/photo-image-public-domain-kitchen-living-room
10. https://www.rawpixel.com/image/6042994/photo-image-public-domain-house-kitchen

**Chambre (6)**

1. https://stocksnap.io/photo/bedroom-bed-XWI13131WH (Mary Whitney)
2. https://www.rawpixel.com/image/5917601/image-public-domain-wood-house
3. https://stocksnap.io/photo/bedroom-bed-9R85GU3I2P (Mary Whitney)
4. https://www.rawpixel.com/image/5920688/photo-image-public-domain-house-home
5. https://www.rawpixel.com/image/5903851/photo-image-public-domain-interior-free
6. https://stocksnap.io/photo/bedroom-bed-12B5400E80 (Jay Mantri)

**Salle de bain (5)**

1. https://www.rawpixel.com/image/5919752/photo-image-public-domain-shadow-blue
2. https://www.rawpixel.com/image/6042774/photo-image-public-domain-house-home
3. https://www.rawpixel.com/image/6042963/photo-image-public-domain-house-red
4. https://www.rawpixel.com/image/6043330/photo-image-public-domain-living-room
5. https://wordpress.org/photos/photo/90461e1cbd/ (Darryl)

**Salle à manger (2)**

1. https://www.rawpixel.com/image/6039071/photo-image-public-domain-minimal-wood
2. https://commons.wikimedia.org/wiki/File:Round_table_in_a_bright_room_(Unsplash).jpg
