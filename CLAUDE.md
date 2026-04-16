# CLAUDE.md

Ce fichier donne des consignes de travail a un agent IA pour intervenir sur ce repository.

## 1) Contexte projet

- Stack frontend: React 19 + TypeScript + Vite + Tailwind + Leaflet + D3.
- Stack backend: Express + TypeScript + Prisma + PostgreSQL.
- App principale: personnalisation de cartes de metro et collecte de retours via questionnaire.
- Frontend: `src/`
- Backend: `server/`
- Prisma schema et migrations: `prisma/`

## 2) Objectif de l agent

Produire des changements minimaux, fiables et verifiables.
Toujours privilegier:

1. la correction fonctionnelle,
2. la lisibilite,
3. la compatibilite avec l existant.

## 3) Commandes utiles

Installation:

```bash
npm install
```

Developpement:

```bash
npm run dev          # frontend vite
npm run server:dev   # backend express en tsx
```

Verification:

```bash
npm run lint
npm run build
npm run server:build
```

Prisma:

```bash
npm run prisma:generate
npm run prisma:migrate
npm run prisma:migrate:deploy
npm run prisma:studio
```

## 4) Regles de modification

- Limiter le scope au besoin exprime.
- Ne pas renommer des symboles/fichiers sans raison forte.
- Ne pas reformater massivement des fichiers non lies.
- Respecter le style existant TypeScript/React.
- Eviter les commentaires redondants; commenter seulement le non evident.
- Ne jamais introduire de secrets dans le code.

## 5) Frontend (React)

- Favoriser des composants petits et typage strict.
- Garder les calculs complexes hors du JSX (fonctions utilitaires ou hooks).
- Pour les composants UI `src/components/ui`, conserver les patterns shadcn existants.
- Ne pas casser les interactions carte (Leaflet/D3) en changeant des structures de donnees sans verification.

Point d attention connu:

- Les primitives Sidebar shadcn necessitent `SidebarProvider` autour de la mise en page.
- Meme avec `collapsible="none"`, `Sidebar` depend du contexte `useSidebar`.

## 6) Backend (Express + Prisma)

- Valider les payloads d entree (Zod si deja utilise).
- Garder les routes fines, extraire la logique si elle devient dense.
- Verifier la coherence des types entre `server/types.ts` et le frontend.
- Pour toute evolution de schema Prisma: migration + regeneration client.

## 7) Verifications avant livraison

Pour un changement standard:

1. Executer `npm run lint`.
2. Executer `npm run build`.
3. Si backend touche, executer `npm run server:build`.
4. Si Prisma touche, executer `npm run prisma:generate` (et migration si necessaire).

Si une verification ne peut pas etre lancee, l indiquer explicitement dans le compte rendu.

## 8) Attendu dans le compte rendu de l agent

Toujours fournir:

1. Resume court de ce qui a change.
2. Liste des fichiers modifies.
3. Commandes de verification executees et resultat.
4. Risques restants / points a tester manuellement.

## 9) Hors scope sans demande explicite

- Changement d architecture global.
- Migration lourde de design system.
- Upgrade massif de dependances.
- Refactorings transverses non demandes.
