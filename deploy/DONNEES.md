# Transférer et sauvegarder les données

**La base du VPS fait foi.** Ne plus ajouter de films en local : remplacer la base
du VPS par une archive locale effacerait les ajouts faits en ligne.

L'export produit `filmsvus-data-<stamp>.tar.gz`, horodaté en **UTC**, avec
`films.db`, `manifest.json` et `posters/`. Les comptes et les sessions sont dans la
base : garder les archives privées, car elles contiennent les empreintes des mots
de passe et des jetons.

Dans les commandes, remplacer `<stamp>` par celui de l'archive.

## Exporter depuis le VPS

Le site peut rester en ligne : la copie de la base est cohérente.

```bash
sudo rak run filmsvus -- ./deploy/run.sh scripts/export-data.ts --out /srv/apps/filmsvus/data/export
```

Le script affiche le nombre de films et d'affiches. Le dossier des données est
privé, donc `scp` ne peut pas y lire. Depuis le PC, dans PowerShell 7 ou Git Bash :

```bash
ssh vps "sudo cat /srv/apps/filmsvus/data/export/filmsvus-data-<stamp>.tar.gz" > filmsvus-data-<stamp>.tar.gz
```

Ne pas utiliser Windows PowerShell 5 pour cette commande : il abîme les fichiers
binaires. Une fois la copie faite, supprimer l'archive du VPS.

## Exporter depuis le PC

```powershell
npm.cmd run export:data
scp data\export\filmsvus-data-<stamp>.tar.gz vps:
```

`DB_PATH` et `POSTERS_DIR` viennent de `.env`, par défaut `data/films.db` et
`data/posters`.

## Remettre une archive sur le VPS

Sur le VPS, dans le dossier de l'archive. Les deux empreintes affichées doivent
être identiques ; sinon, ne pas continuer :

```bash
tar -xzOf filmsvus-data-<stamp>.tar.gz films.db | sha256sum
tar -xzOf filmsvus-data-<stamp>.tar.gz manifest.json
```

Arrêter le site, mettre de côté la base actuelle avec ses fichiers `-wal` et
`-shm`, puis extraire l'archive. Les affiches déjà présentes sont gardées.

```bash
sudo rak stop filmsvus
sudo bash -euc '
  data=/srv/apps/filmsvus/data
  avant=$data/backups/$(date -u +%Y%m%d-%H%M%S)
  mkdir -p "$avant"
  if [ -e "$data/films.db" ]; then mv "$data"/films.db* "$avant/"; fi
  tar -xzf "$1" -C "$data" --no-same-owner films.db posters
  chown -R app-filmsvus:app-filmsvus "$data"
  chmod -R u=rwX,go= "$data"
  echo "Base précédente : $avant"
' _ filmsvus-data-<stamp>.tar.gz
sudo rak run filmsvus -- ./.node/bin/node scripts/check-db.ts /srv/apps/filmsvus/data/films.db
sudo rak start filmsvus
```

`check-db` doit donner le nombre de films attendu. Avant un premier déploiement,
sauter `rak stop`, `rak run` et `rak start` : `rak deploy` suffit. Vérifier ensuite
dans le navigateur une fiche et une affiche.

Pour revenir à la base précédente : arrêter le site, supprimer `films.db` et ses
éventuels `-wal` et `-shm`, remettre **ensemble** les fichiers du dossier affiché,
puis redémarrer. Ne jamais laisser un ancien `-wal` à côté d'une autre base.

## Ce qui n'est pas dans l'archive

La clé OMDb (`/etc/rak/apps/filmsvus.env`) et le classeur `data/source/`. Le cache
OMDb et Wikidata et le compteur de quota du jour sont dans la base.
