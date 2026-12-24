# R035-ACT.1 — Persistance

Clé unique : `momentum.atmosphere.lockScreen.v1`, scopée par `userId`.

Champs :

- `screen` — immersif / verrouillage
- `loading`
- `welcome`
- `scenePolicy` — `shared` | `distinct`
- `scenes.lock|loading|welcome`

Défaut : historique / shared. Aucune bascule automatique du compte personnel.

`momentum.atmosphere.bootUser` mémorise le dernier compte ayant enregistré ces surfaces, pour afficher le chargement Atmosphere pendant la restauration de session lorsque `rememberMe` n’est pas posé.

Les scènes restent dans `momentum.atmosphere.scenes.v3.user.<userId>`. Une scène distincte n’est utilisée que si elle existe encore dans le pack ; sinon la scène active est conservée. Aucune duplication automatique.

Recette : MODE-16 persistance après reload, MODE-17 retour historique, MODE-18 ids de scènes inchangés sur le compte isolé.
