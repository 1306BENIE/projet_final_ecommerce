# Projet final e-commerce

Plateforme e-commerce multi-vendeurs : une **boutique** React pour les clients, un **dashboard** React pour les administrateurs et les vendeurs, et une **API** Express connectée à MongoDB.

## Structure

```
.
├── backend/      API REST — Express 5, MongoDB (Mongoose), JWT, Cloudinary
├── dashboard/    Interface admin & vendeur — React 18, Redux Toolkit, Tailwind
├── frontend/     Boutique client — Vite, React 18, Redux Toolkit, Tailwind
└── .github/      CI, modèles de PR et d'issues
```

## Prérequis

- [Node.js](https://nodejs.org/) 20 ou plus
- Un accès à la base MongoDB (demande l'URI à un membre de l'équipe)

## Installation

```bash
git clone https://github.com/1306BENIE/projet_final_ecommerce.git
cd projet_final_ecommerce

# Backend
cd backend
npm install
cp .env.example .env      # puis remplis les valeurs
cd ..

# Dashboard
cd dashboard
npm install
cd ..

# Boutique
cd frontend
npm install
cp .env.example .env.local   # facultatif : les valeurs par défaut conviennent en local
```

## Lancer le projet en local

Dans **trois terminaux** :

```bash
# Terminal 1 — API sur http://localhost:5000
cd backend
npm run dev
```

```bash
# Terminal 2 — Dashboard sur http://localhost:3000
cd dashboard
npm start
```

```bash
# Terminal 3 — Boutique sur http://localhost:3001
cd frontend
npm run dev
```

Le dashboard tourne sur le port **3000** et la boutique sur le port **3001** : ce sont les deux origines autorisées par défaut par le CORS du backend (`CLIENT_URLS`).

| Page | URL |
|---|---|
| Connexion admin | http://localhost:3000/admin/login |
| Connexion vendeur | http://localhost:3000/login |
| Inscription vendeur | http://localhost:3000/register |
| Boutique (accueil) | http://localhost:3001 |
| Catalogue et filtres | http://localhost:3001/shop |
| Inscription / connexion client | http://localhost:3001/register · http://localhost:3001/login |
| Panier (client connecté) | http://localhost:3001/cart |
| Commander (adresse, paiement Stripe) | http://localhost:3001/checkout |
| Espace client : commandes, liste de souhaits, mot de passe | http://localhost:3001/account |

La boutique n'affiche que les produits des vendeurs **actifs** qui ont renseigné leur **boutique** (profil vendeur).

Les sessions client et vendeur utilisent deux cookies distincts (`customerToken` et `accessToken`) : on peut être connecté comme client dans la boutique et comme vendeur dans le dashboard, dans le même navigateur. Changer son mot de passe client déconnecte ses autres appareils.

## Scripts utiles

| Dossier | Commande | Rôle |
|---|---|---|
| `backend` | `npm run dev` | API avec rechargement automatique (nodemon) |
| `backend` | `npm start` | API sans rechargement |
| `backend` | `npm run check` | Vérifie la syntaxe de tous les fichiers JS |
| `backend` | `npm test` | Tests de l'API (sécurité, vitrine, comptes clients, panier), sur une base MongoDB en mémoire |
| `backend` | `npm run reset:admin -- <email> <motDePasse>` | Réinitialise le mot de passe d'un admin |
| `dashboard` | `npm start` | Serveur de développement React |
| `dashboard` | `npm run lint` | Vérifie le code avec ESLint (0 avertissement toléré) |
| `dashboard` | `npm run build` | Build de production |
| `frontend` | `npm run dev` | Serveur de développement Vite (port 3001) |
| `frontend` | `npm run lint` | Vérifie le code avec ESLint (0 avertissement toléré) |
| `frontend` | `npm run build` | Build de production (dossier `dist/`) |

## Contribuer

Le projet suit un flux `feature/*` → `develop` → `main` avec Pull Requests obligatoires.
**Lis [CONTRIBUTING.md](CONTRIBUTING.md) avant ta première contribution.**
