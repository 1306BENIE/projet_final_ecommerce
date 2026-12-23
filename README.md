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
| Fiche produit, avis clients | http://localhost:3001/product/<slug> |
| Inscription / connexion client | http://localhost:3001/register · http://localhost:3001/login |
| Panier (client connecté) | http://localhost:3001/cart |
| Commander (adresse, paiement Stripe) | http://localhost:3001/checkout |
| Espace client : commandes, liste de souhaits, mot de passe | http://localhost:3001/account |
| Messages avec les boutiques (client connecté) | http://localhost:3001/account/messages |

La boutique n'affiche que les produits des vendeurs **actifs** qui ont renseigné leur **boutique** (profil vendeur).

Les sessions client et vendeur utilisent deux cookies distincts (`customerToken` et `accessToken`) : on peut être connecté comme client dans la boutique et comme vendeur dans le dashboard, dans le même navigateur. Changer son mot de passe client déconnecte ses autres appareils.

### Paiement (Stripe, mode test)

Le paiement passe par la page hébergée de Stripe (Checkout) : aucune donnée de carte ne transite par le projet.

1. Crée un compte Stripe et récupère la **clé secrète de test** (`sk_test_...`) sur https://dashboard.stripe.com/test/apikeys.
2. Ajoute-la dans `backend/.env` : `STRIPE_SECRET_KEY=sk_test_...` (jamais de clé `sk_live_` en développement, et jamais dans Git).
3. Paie avec la carte de test `4242 4242 4242 4242`, une date d'expiration future et n'importe quel code à 3 chiffres.

Sans clé, la boutique fonctionne mais le bouton de paiement est désactivé.

Le serveur ne croit jamais le navigateur : une commande n'est marquée payée qu'après vérification auprès de Stripe (montant, devise, session). Cette vérification se fait au retour du client sur la boutique et, si `STRIPE_WEBHOOK_SECRET` est renseigné, par le webhook signé `POST /api/payments/webhook`. En local, la [CLI Stripe](https://docs.stripe.com/stripe-cli) relaie le webhook :

```bash
stripe listen --forward-to localhost:5000/api/payments/webhook   # affiche le secret whsec_... à copier dans .env
```

Le stock est réservé dès la création de la commande. Il est rendu si le client annule ou ne paie pas dans les 31 minutes.

### Gains et retraits des vendeurs

- **Commission** : la plateforme prend `PLATFORM_COMMISSION_PERCENT` % (10 % par défaut) du prix des articles. Les frais de livraison reviennent entièrement au vendeur. Le taux est figé dans chaque commande au moment de l'achat.
- **Solde** : il est recalculé à partir des commandes payées. La part d'une boutique est « en attente de livraison » tant qu'elle n'est pas livrée, puis devient retirable.
- **Demande de retrait** (page « Paiements » du vendeur) : le montant minimum est `PAYOUT_MIN_AMOUNT`, et il ne peut pas dépasser le solde disponible. Un vendeur n'a qu'une demande en attente à la fois.
- **Versement** (page « Demande paiement » de l'admin), au choix :
  - **virement Stripe Connect**, si le vendeur a relié un compte Stripe depuis sa page « Paiements » ;
  - **paiement manuel** (mobile money, banque…) : l'admin paie en dehors de l'application puis saisit la référence de la transaction.

  L'admin peut aussi refuser la demande avec un motif. Le montant redevient alors disponible.

Stripe Connect en mode test :
1. Avec `STRIPE_SECRET_KEY` renseignée, le vendeur clique sur « Relier un compte Stripe » et remplit le formulaire de test de Stripe. Les valeurs de test sont proposées par Stripe.
2. Un virement puise dans le solde **disponible** de la plateforme Stripe. En mode test, une commande payée avec la carte `4000 0000 0000 0077` crédite ce solde immédiatement.

> Les virements Stripe Connect ne sont proposés en libre-service que dans certains pays (États-Unis, Royaume-Uni, EEE, Canada, Suisse…). Pour des vendeurs ailleurs, en Afrique de l'Ouest par exemple, le paiement manuel prend le relais.

### Avis clients

Seul un client qui a **payé** une commande contenant le produit peut le noter (1 à 5 étoiles et un commentaire). Il a un seul avis par produit : il peut le modifier ou le supprimer. La note moyenne et le nombre d'avis du produit sont recalculés par le serveur à chaque changement. L'administrateur peut retirer un avis abusif. Les avis d'un produit sont supprimés avec lui.

### Messages (chat en temps réel)

- **Client ↔ boutique** : depuis une fiche produit, un client connecté peut écrire à une boutique visible dans la vitrine. Il n'y a qu'une conversation par client et par boutique, et le vendeur répond depuis le dashboard.
- **Vendeur ↔ support** : chaque vendeur a une conversation avec l'équipe admin, partagée par tous les admins. Un vendeur en attente de validation ou désactivé peut aussi s'en servir. L'admin peut écrire le premier à n'importe quel vendeur.

Les messages sont envoyés par l'API, qui vérifie la session, valide le texte (1 000 caractères au plus) et limite l'envoi à 20 messages par minute. Le serveur les pousse ensuite en temps réel (socket.io, sur le même port que l'API) aux seuls participants, avec leurs messages non lus et leur présence en ligne. Le socket est authentifié par le cookie de session et n'accepte que les origines de `CLIENT_URLS`.

### Statistiques et analyse

L'admin voit les chiffres de toute la plateforme (`GET /api/admin/analytics`), chaque vendeur ceux de sa boutique seulement (`GET /api/seller/analytics`). Paramètres : `from` et `to` (AAAA-MM-JJ, inclus, deux ans au plus) et `granularity` (`day`, `week` ou `month`, choisi selon la durée s'il est absent). Sans dates : les 30 derniers jours.

- **Règles de calcul** : une vente est une commande **payée**, datée de son paiement, dans la devise actuelle (`CURRENCY`). Pour un vendeur, seule sa partie de chaque commande compte. Chaque indicateur est comparé à la période précédente de même durée.
- **Fuseau horaire** : les jours, les semaines (du lundi) et les heures suivent `ANALYTICS_TIMEZONE` (`Africa/Abidjan` par défaut).
- **Contenu** : chiffre d'affaires, commandes, panier moyen, articles vendus, clients, commission et gains nets ; courbe de la période et de la précédente ; taux de paiement abouti (payés / payés + abandonnés) ; statuts de préparation ; catégories et produits les plus vendus ; régions de livraison ; ventes par jour de la semaine et par heure ; histogramme des montants de commande ; nouveaux clients et clients fidèles ; délai moyen entre paiement et livraison ; avis ; stock faible (5 unités ou moins) ; retraits. L'admin a en plus le classement des boutiques et les inscriptions.

### Bannières de l'accueil

Le carrousel de l'accueil de la boutique (`GET /api/home/banners`) montre au plus 6 bannières **approuvées**, dans l'ordre choisi par l'admin et pendant leurs dates de diffusion.

- **Vendeur** (`/api/seller/banners`) : propose une bannière (image, titre) vers **un de ses produits**, 3 au plus en attente ou diffusées. Toute modification la renvoie en validation.
- **Admin** (`/api/admin/banners`) : approuve (ordre, dates de début et de fin, incluses), refuse ou retire avec un motif, et crée ses propres bannières vers un produit, une catégorie ou tout le catalogue, diffusées sans validation. Il approuve une **révision** précise : si le vendeur modifie sa bannière entre-temps, l'approbation est refusée.
- **Règles** : jamais de lien externe ; l'image est recadrée au format 1600 × 600 par Cloudinary ; les dates suivent `ANALYTICS_TIMEZONE`. Une bannière dont la destination n'est plus visible (vendeur suspendu, catégorie supprimée) n'est plus montrée ; un produit supprimé emporte ses bannières.

### Référencement et performances

- `GET /api/sitemap.xml` : plan du site pour les moteurs de recherche (accueil, catalogue, catégories, produits visibles), construit avec `SHOP_URL`.
- Les réponses de l'API sont compressées (gzip). Les catégories (5 min), les blocs de l'accueil et les bannières (1 min) sont mis en cache par le navigateur.

## Scripts utiles

| Dossier | Commande | Rôle |
|---|---|---|
| `backend` | `npm run dev` | API avec rechargement automatique (nodemon) |
| `backend` | `npm start` | API sans rechargement |
| `backend` | `npm run check` | Vérifie la syntaxe de tous les fichiers JS |
| `backend` | `npm test` | Tests de l'API (sécurité, vitrine, comptes clients, panier, commandes et paiement avec un faux Stripe, avis, chat et temps réel, gains et retraits des vendeurs, statistiques, bannières et plan du site), sur une base MongoDB en mémoire |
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
