# Oliworld

Jeu 3D en monde ouvert : auto, ski, hockey, avion, manèges, police et bandits. On peut aussi visiter et acheter des maisons. Site statique, sans étape de build.

    python3 -m http.server 8143 --bind 127.0.0.1   # puis http://localhost:8143

- `js/accueil.js` : écran de départ, filmé dans le vrai monde (rue Principale, matchs de hockey, auto du joueur). Le nom « Oliworld » est un dessin SVG dans `index.html`.
- `js/data.js` : les 68 annonces (fictives). Même format pour de vraies annonces; les 58 dernières sont écrites en format court.
- `js/town.js` : rues, terrains, maisons, itinéraire. `js/interior.js` : plan et meubles générés selon l'annonce, avec un sous-sol. Une seule maison, le 484 rue OLI Paquet, a le poteau et la boule disco; les autres ont une table de billard.
- `js/matter.js` : matières réalistes (une seule matière pour tout le village, chaque surface dit de quoi elle est faite), ciel photographié, brume, lumière du ciel, pièces simulées derrière les fenêtres, sources des textures. `textures/` : ciel, couleurs et reliefs, tirés d'images CC0 d'ambientCG et de Poly Haven, créditées dans l'aide du jeu.
- `js/build.js` : assemblage des formes en peu de maillages. `js/house.js` : maisons, commerces, haies, clôtures, cabanons, abris d'auto. `js/nature.js` : sapins, érables, bouleaux et montagnes. `js/street.js` : poteaux et fils, arrêts, bornes-fontaines, numéros civiques.
- `js/snow.js` : neige au sol. Carte des hauteurs du village, relief autour du joueur, traces de roues et pelle de la Charrue. La neige revient au rechargement.
- `js/disco.js` : boule disco, LED et musique originale synthétisée (aucun fichier audio).
- `js/hockey.js` : règles et joueurs du match, sans affichage (peut se simuler avec Node). `js/rink.js` : patinoire du chemin des Épinettes, patinoire du parc et mise en scène du match (équipes inventées).
- `js/physics.js` : masses, chocs, frottement et rebonds. Poteaux, arrêts, clôtures, bacs, bornes-fontaines et autos stationnées réagissent aux collisions; les carrosseries se bossellent.
- `js/betes.js` : modèles des animaux. `js/ferme.js` : Ferme des Flocons, rang du Verger, et façade de l'animalerie. `js/animalerie.js` : intérieur de l'animalerie Pattes et plumes, rue Principale. `js/compagnon.js` : animaux adoptés, qui suivent à pied, en auto et dans les maisons.
- `js/faune.js`, `modeles/` : chiens, chats, chevaux, moutons et cochons sculptés, avec squelette et fourrure (fichiers binaires faits maison). Les perruches, la calopsitte, l'ara et les poules sont dans `modeles/oiseaux.bin`, avec leurs plumes posées une à une. Les vaches restent dans `js/betes.js`.
- `js/relief.js` : relief de toute la région en une seule formule (montagnes, vallée, mer) et emplacement des deux aéroports. `js/aeroport.js` : aéroports de Saint-Flocon et de Port-Aurore. `js/avions.js` : trois avions inventés (Harfang, Outarde, Boréal 500). `js/vol.js` : pilotage. `js/aurore.js` : la ville de Port-Aurore, chargée seulement quand on monte dans un avion.
- `js/nuit.js` : jour et nuit. Lune, étoiles, aurores, lampadaires, fenêtres et phares. Une seule image vue du dessus porte toute la lumière des lampadaires.
- `js/lieu.js` : base commune des lieux où on entre à pied. `js/gens.js`, `modeles/gens.bin` : tous les personnages, sculptés en pièces (têtes, cheveux, tuques, manteaux, bottes, équipement de hockey et de ski) et animés : passants, élèves, enfants, joueurs, skieurs, commis, conducteur, baigneurs. Trois niveaux de détail selon la distance.
- `js/services.js` : façades et stationnements du poste de police, de l'hôpital, du Carrefour Saint-Flocon et des cinq boutiques de jouets. `js/police.js`, `js/hopital.js`, `js/centre.js` et `js/jouets.js` : leurs intérieurs, chargés seulement quand on y entre. `js/jouets.js` contient aussi les douze jouets à acheter. `js/livree.js` : livrées de l'auto de police et de l'ambulance.
- `js/portes.js` : toutes les portes. Les 536 maisons ordinaires, leurs habitants, les commerces, les grands lieux, les cabanes et les immeubles de Port-Aurore, avec l'endroit d'où on peut entrer. `js/boutiques.js` : trente décors de commerce, choisis selon l'enseigne. `js/publics.js` : église, université, écoles, garderies, aérogares, tours de contrôle, hangars, salle de montre, atelier, chalet de ski, cabanes, halls d'immeuble, derniers étages avec vue et phare. Ces deux fichiers sont chargés seulement quand on entre.
- `js/allure.js` : la démarche de toutes les personnes debout (marche, course, repos, chute), calculée d'après leur déplacement réel, et le bâton tenu à deux mains. `js/patin.js` : le patinage, le maniement du bâton et le gardien de but.
- `js/walkers.js` : passants et boules de neige.
- `js/climb.js` : saut, escalade et surfaces où l'on peut se tenir. `js/kids.js` : écoles, garderies, parcs et modules de jeu.
- `js/campus.js` : Université BOBINE, rue des Érables (établissement inventé).
- `js/cars.js`, `js/dealer.js` : modèles d'autos inventés et leur conduite, concessionnaire de la rue Principale. L'argent est fictif et reste dans le navigateur.
- `js/coach.js` : outils communs des carrosseries (surfaces courbes, roues, conducteur, matières, reflets). `js/bodies.js` : six modèles détaillés. `js/blizzard.js` : le Blizzard, décapotable. Modèles inventés, aucune marque.
- `js/parked.js` : autos stationnées du village, mêmes carrosseries allégées selon la distance.
- `js/garage.js` : garage Ti-Boulon (inventé), à côté du concessionnaire, et son atelier. `js/tune.js` : ailerons, motifs, jantes, néons, fumée et leurs prix.
- `js/drift.js` : traces de pneus et nuage du mode drift.
- `js/patrouille.js` : police de la route. À plus de 100 km/h devant un policier (600 sur l'autoroute), il poursuit l'auto et peut mener en prison, dans `js/police.js`.
- `js/autoroute.js` : autoroute des Aurores, cinq kilomètres entre Saint-Flocon et Port-Aurore, limite de 600 km/h. Son tracé est dans `js/relief.js`, la lumière de ses lampadaires dans `js/matter.js`.
- `js/saisons.js` : herbe haute et fleurs autour du joueur. Les quatre saisons (touche V) changent aussi `js/matter.js`, `js/snow.js`, `js/nature.js` et `js/nuit.js`.
- `js/iga.js` : épicerie IGA de la rue du Quai, extérieur et intérieur, avec 36 aliments. Le nom est écrit dans la police du jeu; le logo officiel n'est pas utilisé.
- Menu (touche I) : carte, ski, drift, nuit, saison, son et aide. Chaque destination offre « Y aller directement » ou « Suivre le GPS » (`askPlace` et `allerDirect` dans `js/main.js`).
- `js/ski.js` : mont Saint-Flocon (inventé), trois pistes, slalom chronométré, parc à neige et télésiège, en ski ou en snowboard (touche X).
- `js/glisse.js` : poses du corps en ski et en snowboard, grabs, noms et points des tricks. `js/parc.js` : le parc à neige, ses trois tremplins, ses rails et ses caisses.
- `js/rando.js` : la même montagne au printemps, en été et en automne. Trois sentiers balisés, cinq points de vue, longues-vues, camping et marcheurs. L'hiver ramène le ski.
- `js/douanes.js` : aérogares avec douanes : comptoirs, passeport à tampons, fouille des bagages, portique, chien Radar et boutique hors taxes.
- `js/trafic.js` : autos qui roulent dans les rues, arrêtent aux coins et évitent le joueur. `js/bodies2.js` : douze modèles inventés de plus. Accrocher une auto coûte 15 000 $.
- `js/bandits.js` : les Masqués, une bande qui vole de l'argent, avec leur auto mauve et une flèche mauve sur la carte. `js/arrestations.js` : la police arrête aussi des personnages (chauffards, piétons, bandits).
- `js/prison-plan.js`, `js/penitencier.js`, `js/prison.js` : pénitencier de Saint-Flocon : murs, miradors, cour, bloc de quarante cellules, cafétéria, gymnase et tunnel d'évasion.
- `js/armes.js`, `js/armurerie.js` : Armurerie du Nord et son stand de tir. Cinq armes jouets qui tirent de la neige et de la peinture; les personnes touchées tombent, puis se relèvent.
- `js/feerie-plan.js`, `js/feerie.js`, `js/maneges.js` : parc d'attractions Féerie boréale (inventé), six manèges, visiteurs et feux d'artifice, construit seulement quand on approche. `js/feerie-chateau.js` et `js/chateau.js` : château de Givrelune, dehors et dedans. `js/feerie-manoir.js`, `js/manoir.js` et `js/fantome.js` : manoir hanté. `js/feerie-croisiere.js`, `js/croisiere.js` et `js/soulier.js` : tour de bateau en soulier chez les lutins, avec un air de musique original.
- `js/photos.js`, `photos/` : photos CC0 pour les tests, avec la source de chacune. Elles n'illustrent pas de vraies propriétés à vendre.
- Three.js est épinglé à 0.186.1 dans `index.html` (chargé depuis jsDelivr).



