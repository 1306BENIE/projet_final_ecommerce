# Guide de contribution

Ce document décrit comment l'équipe travaille sur le projet. Lis-le en entier avant ta première contribution.

## Sommaire

1. [Les branches](#1-les-branches)
2. [Démarrer une tâche](#2-démarrer-une-tâche)
3. [Les commits](#3-les-commits)
4. [Ouvrir une Pull Request](#4-ouvrir-une-pull-request)
5. [Gérer les conflits](#5-gérer-les-conflits)
6. [La revue de code](#6-la-revue-de-code)
7. [Mettre en production (develop → main)](#7-mettre-en-production-develop--main)
8. [Corriger un bug en production (hotfix)](#8-corriger-un-bug-en-production-hotfix)
9. [Règles d'or](#9-règles-dor)
10. [Définition de « terminé »](#10-définition-de--terminé-)

---

## 1. Les branches

```
main ─────●────────────────●──────────●──── (production, tags v1.0.0, v1.1.0…)
           \              / \        /
develop ────●──●──●──●───●───●──────●────── (intégration)
               \  /  \  /        \ /
feature/…       ●     ●           ●         (une branche par tâche)
```

| Branche | Rôle | Qui écrit dessus |
|---|---|---|
| `main` | Version stable, en production. | **Personne directement.** Uniquement par PR depuis `develop` ou `hotfix/*`. |
| `develop` | Intégration : le travail terminé de toute l'équipe. | **Personne directement.** Uniquement par PR depuis une branche de travail. |
| `feature/*`, `fix/*`… | Une tâche = une branche, courte durée de vie (quelques jours max). | La personne assignée à la tâche. |

> Les anciennes branches `dashboard` et `backend` ne sont plus utilisées pour travailler. Le dossier (`dashboard/` ou `backend/`) indique la partie du projet, **pas** la branche.

### Nommer sa branche

```
<type>/<partie>-<description-courte>
```

| Type | Usage | Exemple |
|---|---|---|
| `feature/` | Nouvelle fonctionnalité | `feature/dashboard-liste-produits` |
| `fix/` | Correction de bug (sur develop) | `fix/backend-login-vendeur` |
| `hotfix/` | Bug urgent en production (part de `main`) | `hotfix/backend-crash-paiement` |
| `refactor/` | Réécriture sans changement de comportement | `refactor/backend-controllers-auth` |
| `chore/` | Config, dépendances, outillage | `chore/ci-github-actions` |
| `docs/` | Documentation uniquement | `docs/readme-installation` |

Partie : `dashboard`, `backend`, ou rien si la tâche touche tout le projet. Toujours en minuscules, mots séparés par des tirets, sans accents.

## 2. Démarrer une tâche

1. **Prends une issue** sur GitHub (onglet *Issues*), assigne-la-toi. Pas d'issue ? Crée-la d'abord.
2. **Pars toujours de la dernière version de `develop`** :

```bash
git switch develop
git pull
git switch -c feature/dashboard-liste-produits
```

3. Code, commite souvent, pousse ta branche :

```bash
git push -u origin feature/dashboard-liste-produits
```

## 3. Les commits

On suit la convention [Conventional Commits](https://www.conventionalcommits.org/fr/) :

```
<type>(<partie>): <description à l'impératif, en minuscules>
```

| Type | Quand |
|---|---|
| `feat` | Nouvelle fonctionnalité |
| `fix` | Correction de bug |
| `refactor` | Réécriture sans changement de comportement |
| `style` | Mise en forme, CSS, sans changement de logique |
| `docs` | Documentation |
| `chore` | Config, dépendances, scripts |
| `ci` | Intégration continue |
| `test` | Ajout ou correction de tests |

Exemples :

```
feat(dashboard): ajouter la pagination des produits
fix(backend): corriger le message d'erreur du login vendeur
chore(backend): mettre à jour mongoose en 8.14
```

Un commit = un changement cohérent. Évite les `fix`, `update`, `wip` sans contexte.

## 4. Ouvrir une Pull Request

1. Avant d'ouvrir la PR, **mets ta branche à jour avec `develop`** (voir [§5](#5-gérer-les-conflits)).
2. Sur GitHub, ouvre une PR **vers `develop`** (jamais vers `main`).
3. Remplis le modèle de PR : quoi, pourquoi, comment tester, captures d'écran si c'est visuel.
4. Lie l'issue avec `Closes #12` dans la description : elle se fermera automatiquement au merge.
5. Attends que la **CI soit verte** et qu'**au moins 1 personne approuve**.
6. Merge avec **« Squash and merge »** : un seul commit propre arrive sur `develop`.
7. Supprime ta branche après le merge (bouton GitHub).

Une PR doit rester petite : idéalement moins de 400 lignes modifiées. Si c'est plus gros, découpe.

## 5. Gérer les conflits

**Les conflits se règlent dans ta branche, pas dans `develop`.** C'est à l'auteur de la PR de les résoudre, avant la revue.

```bash
# depuis ta branche de travail
git fetch origin
git merge origin/develop
```

S'il y a des conflits :

1. Ouvre les fichiers marqués en conflit (VS Code les affiche avec *Accept Current / Incoming / Both*).
2. Garde le bon code — **en cas de doute, demande à l'auteur de l'autre changement**.
3. Vérifie que le projet démarre toujours (`npm start` / `npm run dev`).
4. Termine :

```bash
git add .
git commit
git push
```

Pour limiter les conflits :

- mets ta branche à jour avec `develop` **tous les jours** ;
- garde des branches courtes (quelques jours) ;
- préviens l'équipe si tu modifies un fichier partagé (`server.js`, `store/index.js`, routes, `package.json`).

## 6. La revue de code

**Relecteur·rice**, vérifie :

- le code fait ce que l'issue demande, et rien d'autre ;
- tu as testé en local si le changement est fonctionnel ;
- pas de secret, pas de `console.log` oublié, pas de code commenté inutile ;
- les noms sont clairs, la logique est compréhensible.

Formule tes commentaires comme des suggestions, et distingue ce qui est **bloquant** de ce qui est un **détail** (`nit:`).

**Auteur·rice** : réponds à chaque commentaire (corrige ou explique), puis redemande une revue.

## 7. Mettre en production (develop → main)

Quand `develop` est stable et testé :

1. Ouvre une PR **`develop` → `main`**, titrée `release: v1.2.0`.
2. Liste les changements inclus dans la description.
3. Après approbation, merge avec **« Create a merge commit »** (pas de squash, on garde l'historique).
4. Crée un tag et une release GitHub :

```bash
git switch main
git pull
git tag -a v1.2.0 -m "v1.2.0"
git push origin v1.2.0
```

Versions au format [SemVer](https://semver.org/lang/fr/) : `MAJEUR.MINEUR.CORRECTIF`.

## 8. Corriger un bug en production (hotfix)

```bash
git switch main
git pull
git switch -c hotfix/backend-crash-paiement
# corrige, commite, pousse
```

1. PR `hotfix/…` → **`main`**, merge après revue, tag `v1.2.1`.
2. Puis reporte la correction dans `develop` : PR `main` → `develop`.

## 9. Règles d'or

1. **Jamais de push direct sur `main` ou `develop`.**
2. **Jamais de secret dans le code** : mots de passe, clés API, URI MongoDB vont dans `.env` (non commité). Ajoute la variable dans `.env.example` avec une valeur vide.
3. **Jamais de `git push --force`** sur une branche partagée.
4. **Une tâche = une issue = une branche = une PR.**
5. **Si ça casse `develop`, on répare en priorité.**

## 10. Définition de « terminé »

Une fonctionnalité n'est mergée dans `develop` que si **toutes** les cases sont cochées. Le projet de référence du cours sert de cahier des charges (quoi construire), jamais de code à copier tel quel.

### Backend

- [ ] **Authentification** : chaque route privée passe par `authMiddleware`.
- [ ] **Rôle** : chaque route réservée passe par `requireRole("admin" | "seller" | ...)`.
- [ ] **Propriétaire** : toute lecture ou modification d'une donnée filtre sur son propriétaire (`{ _id, sellerId: req.id }`). L'identité vient **toujours** de `req.id`, jamais du body ni de l'URL.
- [ ] **Validation** : le body est validé par un schéma zod (`validate(schema)`) ; les paramètres de requête sont bornés (pagination ≤ 50).
- [ ] **Argent** : les montants sont calculés par le serveur à partir de la base, en centimes entiers ; un paiement n'est validé que par le webhook Stripe signé.
- [ ] **Données** : identifiants en `ObjectId` avec `ref`, statuts en `enum`, index uniques là où un doublon serait une erreur, modifications de stock atomiques (`$inc` conditionnel).
- [ ] **Erreurs** : codes HTTP corrects (400, 401, 403, 404, 409) ; aucune erreur interne renvoyée au client (le gestionnaire central s'en charge).
- [ ] **Tests** : `npm test` couvre au minimum les refus d'accès (401, 403) et la validation (400) des nouvelles routes.

### Dashboard et boutique

- [ ] `npm run lint` passe (0 avertissement) et `CI=true npm run build` compile.
- [ ] États **chargement**, **erreur** et **vide** gérés sur chaque écran qui appelle l'API.
- [ ] Aucune URL en dur : `api` pour l'API, chemins relatifs pour les images.
- [ ] Écouteurs (socket, timers, `URL.createObjectURL`) nettoyés au démontage.
- [ ] Testé dans le navigateur, console sans erreur.
