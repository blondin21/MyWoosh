# MyWhoosh Dashboard

Application Next.js (Mac / Windows / mobile web), préparée pour Vercel et Neon.

## Ce qui est inclus
- Interface sombre responsive de tableau de bord.
- Formulaire de connexion MyWhoosh.
- Session signée dans un cookie `HttpOnly`, `Secure` en production.
- Route serveur de récupération des activités.
- Schéma Neon pour les profils, activités, données seconde par seconde, mondes, routes et équipements.
- Architecture en lecture seule : aucune action de jeu ou modification du compte.

## Important : API MyWhoosh
Cette première version utilise des endpoints privés documentés par la communauté, et non une API publique officielle garantie par MyWhoosh. Ils peuvent changer ou cesser de fonctionner. L'utilisation d'une extraction automatisée peut être contraire aux conditions du service et comporter un risque pour le compte. À utiliser à tes propres risques et uniquement avec ton compte.

Le flux d'authentification peut déclencher une validation de nouvel appareil par e-mail. Si l'API renvoie une réponse différente, le connecteur devra être ajusté. Les endpoints de profil détaillé, mondes/routes et équipement ne sont volontairement pas devinés : il faudra valider leurs réponses réelles avant de les brancher.

## Installation sur Mac
1. Installer Node.js 20 ou plus récent : https://nodejs.org/
2. Décompresser le ZIP.
3. Ouvrir Terminal dans le dossier du projet.
4. Installer les dépendances :
   ```bash
   npm install
   ```
5. Créer le fichier local :
   ```bash
   cp .env.example .env.local
   ```
6. Générer une clé de session :
   ```bash
   openssl rand -base64 32
   ```
   Copier le résultat dans `SESSION_SECRET` de `.env.local`.
7. Ajouter `DATABASE_URL` depuis Neon.
8. Lancer :
   ```bash
   npm run dev
   ```
9. Ouvrir http://localhost:3000

## Configuration Neon
- Créer une base PostgreSQL sur https://neon.tech
- Copier la connection string dans `DATABASE_URL`.
- Exécuter `database/schema.sql` dans l'éditeur SQL Neon.

La base est préparée mais l'enregistrement/synchronisation des données dans Neon n'est pas encore activé dans cette première version. La récupération API est affichée directement dans l'interface pour permettre de vérifier le format réel des réponses.

## Déploiement Vercel
1. Créer un dépôt GitHub et y importer le contenu du projet.
2. Dans Vercel, importer ce dépôt.
3. Dans Project Settings > Environment Variables, ajouter :
   - `DATABASE_URL`
   - `SESSION_SECRET`
   - `MYWHOOSH_LOGIN_URL`
   - `MYWHOOSH_ACTIVITIES_URL`
   - `MYWHOOSH_PLATFORM`
4. Déployer.

Ne jamais mettre de secret dans une variable préfixée `NEXT_PUBLIC_`.

## Fichiers importants
- `src/lib/mywhoosh.ts` : connecteur MyWhoosh côté serveur.
- `src/lib/session.ts` : session sécurisée.
- `src/app/api/activities/route.ts` : récupération de l'historique.
- `src/app/api/profile/route.ts` : point d'entrée profil à compléter après vérification.
- `database/schema.sql` : structure Neon.
