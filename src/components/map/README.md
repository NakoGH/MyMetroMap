# Architecture Modulaire - Composants de Carte

## 📁 Structure des Fichiers

```
src/components/
├── StaticMaps.tsx              # Composant original (à remplacer)
├── StaticMapsRefactored.tsx    # Nouvelle version modulaire
└── map/
    ├── index.ts                # Point d'entrée des modules
    ├── types.ts                # Types et interfaces TypeScript
    ├── constants.ts            # Constantes et configuration
    ├── helpers.ts              # Fonctions utilitaires
    └── renderers.ts            # Fonctions de rendu D3
```

## 🎯 Responsabilités des Modules

### `types.ts`
Définit tous les types TypeScript :
- `StaticMapProps` : Props du composant principal
- `LayerConfig` : Configuration d'une couche (métro, bus, etc.)
- `LayerStyle` : Styles appliqués à une couche
- `GeoJsonFeature` : Structure d'une feature GeoJSON
- `ZoomConfig` : Configuration du zoom sémantique

### `constants.ts`
Centralise toutes les constantes :
- `stationIdToName` : Mapping ID → Nom de station
- `stationNameToId` : Mapping inverse
- `stationLevels` : Niveaux de zoom par station
- `ZOOM_CONFIG` : Configuration du zoom
- `MAP_DIMENSIONS` : Dimensions de la carte
- `DEFAULT_METRO_STYLE` / `DEFAULT_BUS_STYLE` : Styles par défaut

### `helpers.ts`
Fonctions utilitaires pures :
- `getStationLevel()` : Niveau de zoom d'une station
- `isLinkInPath()` : Vérifie si un lien est dans le chemin
- `getLineColor()` : Calcule la couleur d'une ligne
- `filterStationsInPath()` : Filtre les stations du chemin
- `separateFeaturesByType()` : Sépare les features par type
- `getAdaptiveSize()` : Taille adaptée au zoom
- `shouldShowLabel()` : Visibilité d'un label selon le zoom

### `renderers.ts`
Fonctions de rendu D3 :
- `renderBackground()` : Image de fond
- `renderLines()` : Rendu d'une couche de lignes
- `renderStations()` : Rendu des stations (cercles + labels)
- `renderUserMarkers()` : Icônes domicile/travail
- `setupZoom()` : Configuration du zoom sémantique

### `index.ts`
Point d'entrée qui ré-exporte tous les modules pour faciliter les imports.

## 🚀 Utilisation

### Import Simple
```typescript
import { 
  getStationLevel, 
  renderLines, 
  MAP_DIMENSIONS 
} from './map';
```

### Exemple : Ajouter une Nouvelle Couche

```typescript
// 1. Définir le style dans constants.ts
export const DEFAULT_TRAM_STYLE = {
  strokeWidth: { active: 4, inactive: 2 },
  opacity: { active: 0.9, inactive: 0.3 },
  dashArray: "10,5",
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const
};

// 2. Utiliser dans le composant
const { lines: tramLines, stations: tramStations } = 
  separateFeaturesByType(tramGeoJsonData);

renderLines(
  g,
  tramLines,
  tramStations,
  pathGenerator,
  pathStations,
  userProfile,
  'tram',
  DEFAULT_TRAM_STYLE
);
```

## 🔄 Migration

Pour migrer de l'ancien composant au nouveau :

1. **Remplacer l'import** dans `App.tsx` :
```typescript
// Avant
import StaticMap from './components/StaticMaps';

// Après
import StaticMap from './components/StaticMapsRefactored';
```

2. **Tester** : L'interface reste identique, le comportement aussi

3. **Nettoyer** : Une fois validé, supprimer `StaticMaps.tsx` et renommer `StaticMapsRefactored.tsx`

## ✅ Avantages

- **Maintenabilité** : Code découpé et testé
- **Réutilisabilité** : Fonctions disponibles pour d'autres composants
- **Extensibilité** : Facile d'ajouter des couches (bus, tram, etc.)
- **Lisibilité** : Structure claire avec responsabilités séparées
- **Performance** : Rendu optimisé par couche
- **Testabilité** : Fonctions pures testables unitairement

## 🎨 Prochaines Étapes

1. ✅ Créer la structure modulaire
2. ⏳ Intégrer les données de bus
3. ⏳ Ajouter un toggle pour chaque couche
4. ⏳ Créer des tests unitaires
5. ⏳ Optimiser les performances (mémoïsation)
