# My Metro App - Application de Cartographie Personnalisée

Application React + TypeScript + Vite permettant de générer des cartes de métro personnalisées selon le profil utilisateur. Intègre un backend Express + PostgreSQL + Prisma pour collecter les retours utilisateurs via un questionnaire de satisfaction.

## 🚀 Stack Technique

### Frontend
- **React 19** avec TypeScript
- **Vite** pour le build et le dev server
- **TailwindCSS** pour le styling
- **D3.js** pour le rendu des cartes schématiques
- **Leaflet** pour les cartes géographiques
- **Radix UI** (shadcn/ui) pour les composants UI

### Backend
- **Express** - API REST
- **PostgreSQL 16** - Base de données
- **Prisma** - ORM avec migrations
- **Zod** - Validation des données
- **TypeScript** - Type safety côté serveur

### Infrastructure
- **Docker & Docker Compose** - Containerisation
- **Nginx** - Serveur web statique et reverse proxy

## 📦 Installation

### Prérequis
- Node.js 24+
- npm ou yarn
- Docker & Docker Compose (pour la production)
- PostgreSQL 16 (pour le développement local)

### Setup Local

1. **Installer les dépendances**
```bash
npm install
```

2. **Configurer la base de données**

Créez une base PostgreSQL locale :
```bash
# Avec psql
createdb metrodb

# Ou via Docker
docker run -d \
  --name metro-postgres \
  -e POSTGRES_USER=metroadmin \
  -e POSTGRES_PASSWORD=metropassword \
  -e POSTGRES_DB=metrodb \
  -p 5432:5432 \
  postgres:16-alpine
```

3. **Configurer les variables d'environnement**

Le fichier `.env` est déjà configuré pour le développement local :
```env
DATABASE_URL="postgresql://metroadmin:metropassword@localhost:5432/metrodb"
PORT=3001
NODE_ENV=development
CORS_ORIGIN=http://localhost:5173
```

4. **Initialiser Prisma et créer les tables**
```bash
npm run prisma:migrate
```

5. **Générer le Prisma Client**
```bash
npm run prisma:generate
```

## 🔥 Développement

### Lancer le frontend et le backend en parallèle

**Terminal 1 - Backend API :**
```bash
npm run server:dev
```
Le serveur démarre sur `http://localhost:3001`

**Terminal 2 - Frontend Vite :**
```bash
npm run dev
```
L'application est accessible sur `http://localhost:5173`

Le proxy Vite redirige automatiquement `/api` vers le backend.

### Visualiser les données avec Prisma Studio
```bash
npm run prisma:studio
```
Ouvre une interface web sur `http://localhost:5555` pour explorer la base de données.

## 🐳 Production (Docker)

### Build et lancement
```bash
docker-compose up --build
```

Services démarrés :
- **Frontend (Nginx)** : `http://localhost:3200`
- **Backend (Express)** : `http://localhost:3001`
- **PostgreSQL** : `localhost:5432`

### Architecture Docker

```
┌─────────────────────────────────────────┐
│         Frontend (Nginx :80)            │
│  Serve static files + reverse proxy     │
│         Port exposé: 3200               │
└────────────┬────────────────────────────┘
             │ Proxy /api → backend
             ↓
┌─────────────────────────────────────────┐
│      Backend (Express :3001)            │
│   API REST + Prisma Client              │
│         Port exposé: 3001               │
└────────────┬────────────────────────────┘
             │ Connexion DATABASE_URL
             ↓
┌─────────────────────────────────────────┐
│    PostgreSQL 16 (:5432)                │
│   Volume persistant: postgres_data      │
└─────────────────────────────────────────┘
```

## 📊 API Endpoints

### `POST /api/survey`
Soumet un questionnaire de satisfaction.

**Body:**
```json
{
  "question1": 4,
  "question2": 5,
  "question3": 3,
  "question4": 4,
  "question5": 5,
  "openFeedback": "Super application !",
  "userProfile": {
    "profession": "etudiant",
    "domicile": "vieux_lyon",
    "travail": "cordeliers",
    "mapType": "schematisee",
    "geometry": "octilineaire",
    "lineColor": "#e60042",
    "colorMode": "custom",
    "modeAffichage": "mobile",
    "basemap": "cartodb-light"
  },
  "mapConfig": {
    "basemap": "cartodb-light",
    "colorMode": "custom",
    "lineColor": "#e60042",
    "geometry": "octilineaire",
    "mapType": "schematisee"
  }
}
```

**Response 201:**
```json
{
  "success": true,
  "id": 1,
  "message": "Merci pour votre retour !"
}
```

### `GET /api/survey/stats`
Récupère les statistiques agrégées des réponses.

**Response 200:**
```json
{
  "success": true,
  "totalResponses": 42,
  "averageRatings": {
    "question1": 4.2,
    "question2": 4.5,
    "question3": 3.8,
    "question4": 4.1,
    "question5": 4.3
  }
}
```

### `GET /health`
Health check endpoint.

## 🗄️ Schéma Prisma

```prisma
model SurveyResponse {
  id           Int      @id @default(autoincrement())
  createdAt    DateTime @default(now())
  question1    Int      // 1-5
  question2    Int      // 1-5
  question3    Int      // 1-5
  question4    Int      // 1-5
  question5    Int      // 1-5
  openFeedback String   @db.Text
  userProfile  Json
  mapConfig    Json
  
  @@map("survey_responses")
}
```

## 🛠️ Scripts NPM

| Script | Description |
|--------|-------------|
| `npm run dev` | Démarre Vite dev server (frontend) |
| `npm run build` | Build production du frontend |
| `npm run server:dev` | Démarre le serveur Express en mode dev |
| `npm run server:build` | Compile le backend TypeScript |
| `npm run server:start` | Lance le serveur compilé |
| `npm run prisma:generate` | Génère le Prisma Client |
| `npm run prisma:migrate` | Crée une nouvelle migration |
| `npm run prisma:migrate:deploy` | Applique les migrations en production |
| `npm run prisma:studio` | Ouvre Prisma Studio |

## 📝 Structure du Projet

```
my-metro-app/
├── server/                 # Backend Express
│   ├── index.ts           # Point d'entrée serveur
│   ├── routes/
│   │   └── survey.ts      # Routes API questionnaire
│   ├── types.ts           # Types TypeScript backend
│   └── prisma/
│       └── schema.prisma  # Schéma base de données
├── src/                   # Frontend React
│   ├── components/        # Composants React
│   │   ├── Header.tsx     # Formulaire questionnaire
│   │   ├── RatingSlider.tsx
│   │   └── ...
│   ├── data/             # Données JSON des réseaux
│   ├── types.ts          # Types TypeScript frontend
│   └── App.tsx
├── Dockerfile            # Build frontend (Nginx)
├── Dockerfile.backend    # Build backend (Node)
├── docker-compose.yml    # Orchestration services
├── nginx.conf            # Config reverse proxy
├── vite.config.ts        # Config Vite avec proxy
├── tsconfig.server.json  # Config TypeScript backend
└── package.json
```

## 🔒 Variables d'Environnement

### Backend (.env)
```env
DATABASE_URL=postgresql://user:password@host:port/db
PORT=3001
NODE_ENV=development|production
CORS_ORIGIN=http://localhost:5173
```

### Frontend (.env.development)
```env
VITE_API_URL=/api
```

## 🚧 Migrations Prisma

### Créer une nouvelle migration
```bash
npm run prisma:migrate
# Nom suggéré: add_new_field, rename_table, etc.
```

### Réinitialiser la base (⚠️ perte de données)
```bash
npx prisma migrate reset --schema=./server/prisma/schema.prisma
```

## 📈 Monitoring & Debug

- **Logs backend** : Affichés dans le terminal `npm run server:dev`
- **Logs Docker** : `docker-compose logs -f backend`
- **Connexion PostgreSQL** :
  ```bash
  docker exec -it metro-postgres psql -U metroadmin -d metrodb
  ```
- **Inspect tables** :
  ```sql
  SELECT * FROM survey_responses ORDER BY "createdAt" DESC LIMIT 10;
  ```

## 🧪 Tests

_À implémenter : tests unitaires avec Vitest, tests d'intégration avec Playwright_

## 📄 Licence

Projet académique - Tous droits réservés
