# Déployer Films vus

Le site est géré par [rak](https://github.com/Rakjlou/rak). `rak.toml`, à la
racine, lui dit de préparer une version avec `deploy/build.sh` et de la démarrer
avec `deploy/run.sh`. rak fournit le compte système `app-filmsvus`, systemd,
nginx, le HTTPS, le port et le dossier des données.

| Emplacement sur le VPS | Contenu |
|---|---|
| `/srv/apps/filmsvus/data/` | `films.db` et `posters/`, gardés d'une version à l'autre |
| `/etc/rak/apps/filmsvus.env` | `OMDB_API_KEY`, `OMDB_DAILY_BUDGET` |
| `/etc/rak/apps/filmsvus.toml` | Domaine, port, mémoire |

## Installer sur un nouveau serveur

1. Faire pointer le DNS du domaine vers le serveur **avant `create`**, qui
   demande le certificat.

2. Créer l'app :

   ```bash
   sudo rak create filmsvus --repo https://github.com/Rakjlou/filmsvus.git --branch master --domain filmsvus.nsierra.dev
   ```

3. Saisir la clé OMDb avec `sudoedit /etc/rak/apps/filmsvus.env`, sur une ligne
   `OMDB_API_KEY=…`. Sans clé, la recherche passe par Wikidata, mais
   l'enrichissement OMDb est indisponible.

4. Copier les données avant le premier déploiement, en suivant
   [DONNEES.md](DONNEES.md). Sans base, l'application refuse de démarrer.

5. Déployer :

   ```bash
   sudo rak deploy filmsvus
   ```

## Contrôler

```bash
sudo rak status filmsvus
sudo journalctl -u app-filmsvus-web -n 50
```

Liste, fiches et statistiques sont publiques. L'ajout et l'édition exigent une
connexion, depuis `/connexion`. rak vérifie `/api/viewers` à chaque déploiement.

L'application écoute seulement sur `127.0.0.1`. Les cookies de connexion passent
uniquement en HTTPS. Fastify ne reconnaît que les proxys loopback, et nginx
remplace `X-Forwarded-For` par `$remote_addr`.

## Mettre à jour

Après les contrôles locaux et la fusion dans `master`, poser un tag de version :

```bash
git tag v1.2.3 && git push origin v1.2.3
```

Puis sur le VPS :

```bash
sudo rak deploy filmsvus
```

Si la nouvelle version ne démarre pas, rak remet la précédente. Pour y revenir
soi-même : `sudo rak rollback filmsvus`. Seul le code revient en arrière, pas la
base : si une version change le format de la base, l'exporter avant.

Pour changer Node : modifier `.node-version`, puis publier une version.

## Gérer les comptes

```bash
sudo rak run filmsvus -- ./deploy/run.sh scripts/user.ts list
ssh -t vps "sudo rak run filmsvus -- ./deploy/run.sh scripts/user.ts add fleur"
```

La seconde commande se lance depuis le PC : `-t` permet de saisir le mot de passe,
deux fois et sans affichage, avec 10 caractères au minimum. Remplacer `add` par
`passwd` pour changer le mot de passe ou `remove` pour supprimer un compte ; les
deux ferment ses sessions. Les identifiants ont 2 à 32 lettres ASCII, chiffres,
points, tirets ou underscores, sans tenir compte de la casse. Les sessions durent
30 jours, renouvelées quand il en reste moins de 15.

## Enrichir par petits lots

```bash
sudo rak run filmsvus -- ./deploy/run.sh scripts/hydrate.ts --limit 20
```

Le site peut rester en ligne : le budget OMDb est partagé dans la même base.
Pour lire le budget du jour, sans appel réseau :

```bash
sudo rak run filmsvus -- ./deploy/run.sh scripts/budget.ts
```
