# Roadmap de Développement — Art Inventory

> **Instructions pour GitHub Copilot :** 
> Avant de coder, consulte toujours `#file:PRD.md` et `#file:.github/copilot-instructions.md`.
> Avance **étape par étape** (un seul bloc à la fois). Lorsqu'une tâche est terminée et vérifiée, coche la case `- [x]` dans ce fichier.

---

## Étape 0 — Initialisation & Design System
- [x] Initialiser le projet Vite + React + TypeScript + Tailwind CSS
- [x] Installer `framer-motion`, `lucide-react` et `vite-plugin-pwa`
- [x] Importer la police Google Fonts **Jost** (`400`, `500`, `600`) dans `index.html` et la configurer par défaut dans Tailwind
- [x] Définir les tokens de couleurs dans Tailwind (`bg-cream: #F5F2ED`, `surface-dark: #1A191C`, `ink-dark: #18181B`)
- [x] Intégrer les 2 illustrations `.svg` exportées de Figma dans `src/assets/` (étoile géométrique du header + bâtonnets filaires de la fiche détail)

## Étape 1 — Modèle de données, Contraste WCAG & Tri Chromatique
- [x] Créer l'interface TypeScript `ArtSupply` (`src/types/artSupply.ts`) avec `medium: "Oil pastel"` par défaut
- [x] Créer le jeu de données d'exemple (`src/data/mockSupplies.ts`) avec les 8 pastels de référence (*Salmon Pink, Indian Red, Light Pink, Velvet Purple, Aubergine, Cobalt Blue, Opale Green, Lemon Grass*)
- [x] Coder l'utilitaire `getContrastColor(hex)` basé sur la luminance relative WCAG (retourne `#FFFFFF` ou `#18181B`)
- [x] Coder l'utilitaire de tri chromatique HSL (`sortByNuance`) qui isole les neutres à la fin et trie les teintes de $0^\circ$ à $360^\circ$
- [x] Créer le hook `useInventory` synchronisé automatiquement avec `localStorage`

## Étape 2 — Home Page (Le Nuancier) & État au Scroll
- [x] Créer le Header éditorial (`Art Inventory` + illustration étoile SVG + compteur `Oil pastels · X couleurs`)
- [x] Coder la **Vue Liste** (cartes empilées façon intercalaires avec coins supérieurs arrondis, chevauchement vertical, contraste auto)
- [x] Coder la **Vue Grille** (2 colonnes avec nom + référence, contraste auto)
- [x] Implémenter le comportement au scroll (`scrollY > 140px`) : passage fluide des boutons Burger, Loupe et `Affichage` en boutons flottants sombres surélevés (`#1A191C` + micro-bordure claire)
- [x] Ajouter le bouton flottant `+` (FAB) fixe en bas à droite
- [x] Coder l'Empty State (boutons *"Charger 8 pastels d'exemple"* et *"Ajouter ma première couleur"*)
- [x] Implémenter la recherche instantanée par nom, marque ou référence
- [x] Créer le **Welcome screen** de première ouverture (header éditorial, accroche, illustration des bâtonnets `currentColor` + cartes inclinées à contraste WCAG, CTA *"+ Ajouter ma 1ère couleur"*), affiché si l'inventaire est vide et non encore fermé (persistance `localStorage`), pastels d'exemple accessibles via le menu, l'Empty State ou `?demo` ; entrée temporaire *Welcome screen* dans le menu (≡) pour revoir l'écran pendant la construction

## Étape 3 — Bottom Sheet « Affichage »
- [ ] Créer la Bottom Sheet compacte **Affichage** avec Framer Motion
- [ ] Connecter le *Segmented Control* (`Liste` | `Grille`) et les 3 tris (`Nuances`, `Usure` croissant, `Marque` A-Z)

## Étape 4 — Bottom Sheet « Ajouter une couleur » & Animation d'insertion
- [x] Créer la Bottom Sheet sombre (`#1A191C`) à hauteur commune avec ses sous-vues, avec les champs `Nom`, `Marque` (sous-vue tactile recherchable regroupant marques de référence et de la collection, avec saisie d'une autre marque) et `Référence`
- [x] Coder le composant tactile **Niveau d'usure (`<<< 100%`)** : swipe gauche/droite avec jauge de fond + fallback tap `-10% / +10%`
- [x] Coder la pilule **`Identifier la couleur`** ouvrant une sous-vue dédiée avec picker circulaire (anneau de teinte + disque saturation/luminosité, poignées à double contour, gestes tactiles et clavier), sliders et HEX court/long synchronisés avec un aperçu couleur sans texte (défaut `#418182`, dernière couleur valide conservée pendant la frappe) ; retour sans modification ou validation vers **`Couleur identifiée ✓`** teintée
- [ ] Coder la fonction **Appareil photo + Pipette** (ouverture image sur `<canvas>` + extraction du code HEX au tap sur le pigment)
- [x] Coder l'auto-scroll et l'**animation d'insertion Framer Motion** (carte légèrement inclinée qui glisse à sa place chromatique exacte)

## Étape 5 — Fiche Détail Plein Écran & Édition
- [x] Créer la vue plein écran remplie par `hexColor` avec contraste WCAG sur textes, icônes et illustration SVG des bâtonnets
- [x] Connecter le swipe d'usure `<<< XX%` en direct sur la fiche détail (sauvegarde instantanée)
- [x] Ajouter le double bouton sombre `← | →` en bas à droite pour naviguer vers la couleur précédente/suivante
- [x] Créer le mode **Modifier la couleur** dans la Bottom Sheet sombre (pré-remplissage + champ `Notes`)
- [ ] Ajouter le bouton `Supprimer` avec confirmation dans le mode édition

## Étape 6 — Burger Menu, Statistiques & Sauvegarde JSON
- [x] Créer le tiroir de navigation partagé (*Inventaire*, *Welcome screen*, export et import JSON)
- [ ] Créer le tiroir du Burger Menu (*Inventaire*, *Statistiques*, *Sauvegarde*)
- [ ] Coder la vue **Statistiques** (total couleurs, alerte réassort `< 25%`, répartition par marque, ratio chaud/froid)
- [x] Coder les fonctions **Exporter en `.json`** et **Importer un `.json`**

## Étape 7 — Configuration PWA & Mise en ligne
- [x] Configurer le build et le workflow GitHub Pages pour le sous-chemin `/art-inventory/`
- [ ] Configurer `vite-plugin-pwa` (mode `standalone`, cache hors-ligne des assets et de la police Jost, icônes `192x192` et `512x512`)
- [ ] Vérifier les *Safe Areas* iOS/Android et l'absence de zoom sur les inputs (`font-size >= 16px`)
- [ ] Déployer sur **Vercel** et tester l'installation sur l'écran d'accueil du smartphone

---

## Backlog Futur (Hors MVP)
- [ ] **V1.5** : Bouton Scan IA via API Vision (photo du bâtonnet -> fiche pré-remplie automatiquement)
- [ ] **V2** : Création de Palettes / Boards (sélection multiple façon Procreate) + suggestions d'harmonies
- [ ] **V2** : Ouverture multi-médiums dans l'UI (Gouache, Peinture à l'huile, Pinceaux, Papiers)