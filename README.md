# Tour du quartier

Site 3D pour visiter des maisons à vendre en voiture, puis à pied. Site statique, sans étape de build.

    python3 -m http.server 8143 --bind 127.0.0.1   # puis http://localhost:8143

- `js/data.js` : les 68 annonces (fictives). Même format pour de vraies annonces; les 58 dernières sont écrites en format court.
- `js/town.js` : rues, terrains, maisons, itinéraire. `js/interior.js` : plan et meubles générés selon l'annonce, avec un sous-sol et son poteau central dans chaque maison.
- `js/snow.js` : neige au sol. Carte des hauteurs du village, relief autour du joueur, traces de roues et pelle de la Charrue. La neige revient au rechargement.
- `js/disco.js` : boule disco, LED et musique originale synthétisée (aucun fichier audio).
- `js/hockey.js` : règles et joueurs du match, sans affichage (peut se simuler avec Node). `js/rink.js` : patinoire du chemin des Épinettes, patinoire du parc et mise en scène du match (équipes inventées).
- `js/walkers.js` : passants et boules de neige.
- `js/campus.js` : Université BOBINE, rue des Érables (établissement inventé).
- `js/cars.js`, `js/dealer.js` : modèles d'autos inventés et leur conduite, concessionnaire de la rue Principale. L'argent est fictif et reste dans le navigateur.
- `js/coach.js` : outils communs des carrosseries (surfaces courbes, roues, conducteur, matières, reflets). `js/bodies.js` : six modèles détaillés. `js/blizzard.js` : le Blizzard, décapotable. Modèles inventés, aucune marque.
- `js/parked.js` : autos stationnées du village, mêmes carrosseries allégées selon la distance.
- `js/garage.js` : garage Ti-Boulon (inventé), à côté du concessionnaire, et son atelier. `js/tune.js` : ailerons, motifs, jantes, néons, fumée et leurs prix.
- `js/drift.js` : traces de pneus et nuage du mode drift.
- `js/iga.js` : épicerie IGA de la rue du Quai, extérieur et intérieur, avec 36 aliments. Le nom est écrit dans la police du jeu; le logo officiel n'est pas utilisé.
- `js/ski.js` : mont Saint-Flocon (inventé), trois pistes, slalom chronométré, tremplins et télésiège.
- `js/photos.js`, `photos/` : photos CC0 pour les tests, avec la source de chacune. Elles n'illustrent pas de vraies propriétés à vendre.
- Three.js est épinglé à 0.186.1 dans `index.html` (chargé depuis jsDelivr).

## Vraies annonces

Les photos de Centris appartiennent aux courtiers et aux photographes. Il faut leur accord ou un flux sous licence avant de les utiliser; ne pas les extraire du site.
