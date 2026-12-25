# PRD — Art Inventory (MVP V1)

## 1. Vision & Objectif

**Art Inventory** est une application web **Mobile-First installable en PWA (Progressive Web App)** au design minimaliste et éditorial, conçue pour permettre à un artiste d'inventorier et de contempler sa collection de matériel de dessin (en commençant par les **pastels à l'huile**).

L'application s'installe directement sur l'écran d'accueil du smartphone en plein écran (mode `standalone`, sans barre de navigateur), fonctionne **100 % hors-ligne**, et son architecture reste directement compatible avec **Capacitor** pour une future publication sur l'App Store et le Google Play Store.

Elle répond à deux moments d'usage clés :

1. **À l'atelier** : Visualiser sa palette complète comme un nuancier physique et suivre l'usure de chaque bâtonnet en un geste.
2. **En magasin (même sans réseau)** : Retrouver instantanément une teinte ou une référence pour éviter les doublons et identifier les bâtonnets bientôt épuisés.

## 2. Stack Technique & Contraintes

* **Framework** : React + TypeScript + Vite.
* **PWA & Hors-ligne** : `vite-plugin-pwa` (génération automatique du `manifest.webmanifest` et du Service Worker pour la mise en cache hors-ligne, `display: "standalone"`, `theme_color: "#F5F2ED"`).
* **Styling** : Tailwind CSS + police Google Fonts **Jost** (mise en cache par le Service Worker pour un rendu fidèle hors connexion).
* **Animations & Gestes** : Framer Motion (transitions de vues, gestes tactiles, animation d'insertion).
* **Icônes** : Lucide React.
* **Persistance** : `localStorage` (aucun backend ni authentification pour la V1) + fonction **Export / Import `.json`** pour la sauvegarde.
* **Assets** : Les illustrations filaires exportées de Figma (`star-logo.svg` pour l'étoile à 8 branches du header et `illustration-pastels.svg` pour les bâtonnets de pastel de la fiche détail) sont stockées dans `src/assets/`, avec `currentColor` pour s'adapter au contraste dynamique.

## 3. Modèle de Données

Prévu dès la V1 pour être extensible à d'autres médiums (gouache, peinture à l'huile, etc.) sans casser la structure.

```typescript
export interface ArtSupply {
  id: string;              // UUID v4
  medium: string;          // Par défaut "Oil pastel" en V1
  name: string;            // Nom de la couleur (ex: "Velvet Purple")
  brand: string;           // Marque (ex: "Caran d'Ache")
  reference?: string;      // Numéro de référence (ex: "78900.088")
  hexColor: string;        // Code couleur HEX (ex: "#5B128A")
  wearLevel: number;       // Pourcentage d'usure de 0 à 100 (100 = neuf)
  notes?: string;          // Caractéristiques / Notes libres (affiché et édité sur la fiche détail)
  createdAt: string;       // Date ISO
}
```

## 4. Règles Transverses (UX, Mobile & Accessibilité)

### Expérience Mobile Native (PWA)

* Gestion des **Safe Areas** iOS/Android (`env(safe-area-inset-top)` et `env(safe-area-inset-bottom)`) pour éviter que l'encoche ou la barre d'accueil ne masque les boutons flottants ou le bas des Bottom Sheets.
* Désactivation du zoom accidentel sur les champs de saisie mobile (taille de police minimale de `16px` sur les `input` et `textarea`).

### Contraste automatique (WCAG)

Chaque couleur de la collection s'affiche en grand aplat (`hexColor`). Une fonction utilitaire (`getContrastColor(hex)`) calcule la **luminance relative WCAG** :

* Si le fond est sombre : texte et icônes en **blanc (`#FFFFFF`)**.
* Si le fond est clair : texte et icônes en **noir charbon (`#18181B`)**.
* L'illustration filaire SVG de la fiche détail suit la même couleur de contraste (`currentColor`) avec une opacité de `20%` à `30%`.

### Tri chromatique par défaut (Nuances)

* Conversion de `hexColor` en **HSL** (Teinte, Saturation, Luminosité).
* Les couleurs neutres (très faible saturation : blancs, gris, noirs) sont regroupées proprement à la fin, triées par luminosité.
* Les autres couleurs sont triées par teinte (de $0^\circ$ à $360^\circ$) puis par luminosité pour former un dégradé naturel.

## 5. Écrans & Fonctionnalités (V1)

### Écran 1 : Home Page (Le Nuancier)

* **Fond de page** : Beige lin très doux (`#F5F2ED`).
* **Header initial (disparaît au scroll)** :
  * Icône Burger Menu en haut à gauche.
  * Grand titre typographique `Art Inventory` codé en HTML/CSS avec la police **Jost** (`Inventory` légèrement décalé à droite) accompagné du motif étoile géométrique SVG (`star-logo.svg`).
  * Barre d'infos et actions : `Oil pastels` + compteur (`X couleurs`) à gauche ; bouton **Loupe (Recherche)** et bouton pilule **Affichage** à droite.
* **Comportement au scroll (Material Design 3)** :
  * Dès que le header sort de l'écran (`scrollY > 140px`), les 3 contrôles passent en position `fixed` en haut avec un **style sombre surélevé** (fond `#1A191C`, ombre douce, micro-bordure claire `rgba(255,255,255,0.15)`) : Burger Menu à gauche, Loupe + `Affichage` à droite.
* **Bouton `+` (FAB)** : Toujours fixe en bas à droite (cercle sombre `#1A191C`, icône `+` blanche), quelle que soit la vue ou le scroll.
* **2 Vues commutables** :
  * **Vue Liste (par défaut)** : Cartes empilées façon intercalaires de nuancier (coins supérieurs arrondis, léger chevauchement vertical). Affiche le nom de la couleur en grand + `Marque · Référence · XX%`.
  * **Vue Grille** : Grille 2 colonnes de cartes couleur avec nom + référence.
* **Recherche instantanée** : Au tap sur la Loupe, déploie un champ de recherche filtrant en temps réel par `name`, `brand` ou `reference`, avec un bouton de fermeture pour réinitialiser.
* **Données initiales & État vide** : Au tout premier lancement, l'inventaire est vide et le **Welcome screen** s'affiche (une seule fois, mémorisé dans `localStorage`). Les 8 pastels réalistes d'exemple (ex. *Salmon Pink, Indian Red, Light Pink, Velvet Purple, Aubergine, Cobalt Blue, Opale Green, Lemon Grass*) restent chargeables via le menu du Welcome screen, le bouton **"Charger 8 pastels d'exemple"** de l'état vide, ou l'URL `?demo`.

### Écran 2 : Bottom Sheet « Affichage »

Tiroir compact (hauteur adaptée au contenu) qui s'ouvre depuis le bas au tap sur `Affichage` :

* **Vue** : Segmented Control `Liste` | `Grille`.
* **Trier par** :
  1. `Nuances` *(par défaut, tri chromatique HSL)*.
  2. `Usure` *(du % le plus bas au plus élevé — idéal en magasin)*.
  3. `Marque` *(ordre alphabétique A-Z)*.

### Écran 3 : Bottom Sheet « Ajouter une couleur »

Tiroir sombre (`#1A191C`) pour créer un contraste net entre consultation (clair) et action (sombre) :

* **En-tête** : Titre `Ajouter une couleur` à gauche + bouton circulaire **Appareil photo** en haut à droite.
* **Champs rapides** :
  * `Nom de la couleur` *(requis)*.
  * `Marque` *(requis, avec suggestions/auto-complétion des marques déjà saisies)*.
  * `Référence` *(optionnel)*.
* **Composant Niveau d'usure (`<<< 100%`)** :
  * Initialisé à `100%`.
  * **Geste tactile** : swipe vers la gauche diminue le %, swipe vers la droite augmente le %, avec un remplissage discret en arrière-plan qui suit la jauge.
  * **Fallback accessible** : tap à gauche = `-10%`, tap à droite = `+10%`.
* **Sélection de la couleur (2 méthodes)** :
  * **Via la pilule** : État vide `Identifier la couleur` (avec icône pipette) qui ouvre un sélecteur manuel (roue chromatique / HEX). Une fois choisie, la pilule prend la couleur sélectionnée avec le texte `Couleur identifiée ✓` (re-cliquable pour ajuster).
  * **Via le bouton Appareil photo (V1)** : Permet de prendre une photo ou choisir une image, puis de taper sur le pigment (pipette sur `<canvas>`) pour extraire le code HEX exact.
* **Validation & Animation** :
  * Bouton `Ajouter` (désactivé tant que `name` et `hexColor` ne sont pas renseignés).
  * Au clic : fermeture de la sheet, **auto-scroll** jusqu'à l'emplacement exact de la nouvelle couleur dans la liste, et **animation d'insertion** (carte légèrement inclinée qui vient se glisser à sa place avec un effet *spring*).

### Écran 4 : Fiche Détail Couleur (Plein Écran)

* **Fond** : 100 % rempli par `hexColor`, avec contraste automatique WCAG sur tous les éléments.
* **Header** : Flèche retour en haut à gauche, bouton pilule `Modifier` en haut à droite.
* **Contenu** : Nom de la couleur en grand, sous-titre `Marque · Référence`, et bloc `Notes` (si renseigné).
* **Usure interactive** : Composant `<<< XX%` directement manipulable au swipe sur la fiche (sauvegarde immédiate dans le `localStorage`).
* **Habillage** : Illustration filaire SVG des bâtonnets de pastel (`illustration-pastels.svg`) en bas d'écran.
* **Navigation rapide** : Double bouton sombre précédent / suivant (`←` | `→`) en bas à droite pour passer directement à la couleur voisine (selon le tri actif sur la Home Page).

### Écran 5 : Bottom Sheet « Modifier la couleur »

* Ouverte depuis le bouton `Modifier` de la fiche détail.
* Reprend la structure de la Bottom Sheet sombre d'ajout, avec :
  * Titre **`Modifier la couleur`**.
  * Tous les champs pré-remplis + un champ **Notes** (textarea) pour décrire la texture, l'opacité ou l'usage.
  * Pilule colorée `Modifier la couleur`.
  * Bouton principal `Enregistrer` (retour sur la fiche détail mise à jour).
  * Bouton secondaire discret `Supprimer` tout en bas (avec confirmation, puis retour sur la Home Page).

### Écran 6 : Burger Menu (Tiroir évolutif)

Menu latéral ou tiroir minimaliste contenant :

* **Inventaire** (retour à la Home Page).
* **Statistiques** : Vue dataviz simple affichant le nombre total de couleurs, le nombre de pastels sous les 25 % d'usure (alerte réassort), la répartition par marque et le ratio teintes chaudes / froides.
* **Sauvegarde** : Boutons `Exporter en JSON` et `Importer un JSON`.

## 6. Hors Périmètre (V1.5 & V2 — Ne pas implémenter maintenant)

* **V1.5** : Scan IA par photo (envoi de la photo du bâtonnet à une API Vision pour pré-remplir automatiquement Nom, Marque, Référence, HEX et Notes).
* **V2** : Création de **Palettes personnalisées** (sélection multiple façon Procreate / Pinterest) et suggestions d'harmonies basées sur l'inventaire.
* **V2** : Gestion multi-médiums dans l'interface (Gouache, Peinture à l'huile, Pinceaux, Papiers).
* **V3** : Encapsulation native via **Capacitor** pour publication sur App Store / Google Play Store et synchronisation cloud.