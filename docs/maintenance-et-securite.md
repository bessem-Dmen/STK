# Vérifications de maintenance et de mise en production

## PWA et mode hors connexion

1. Servir l’application en HTTPS (ou sur `localhost` en développement), ouvrir `index.html`, puis vérifier dans les outils développeur que le service worker est activé.
2. Recharger une première fois avec le réseau disponible pour installer le cache `stk-v12`.
3. Passer le navigateur hors ligne et ouvrir/recharger l’application. L’écran principal doit s’afficher depuis le cache.
4. En mode hors ligne, vérifier qu’une ressource absente (par exemple un script) ne reçoit pas le HTML de l’application à la place.
5. Revenir en ligne, modifier une ressource puis recharger : la nouvelle réponse doit être mise en cache. Vérifier également qu’une erreur de quota de cache ne bloque pas l’usage en ligne.
6. Vérifier l’affichage de `€`/`EUR` dans les textes statiques et dans les éléments ajoutés dynamiquement. Le code JavaScript, CSS, les zones de saisie et leur contenu ne doivent pas être modifiés.

## Données métier et sécurité

- Tester les cas de MRP suivants avant toute mise en production : nomenclature vide, article supprimé/référencé, composants partagés, semi-fini avec stock suffisant/insuffisant, quantité nulle/négative et boucle de nomenclature.
- Tester l’import XLSX avec en-têtes incorrects, références dupliquées, nombres négatifs, cellules vides et fichier trop volumineux ; vérifier qu’un import invalide ne modifie aucune donnée.
- Les rôles stockés et contrôlés uniquement dans le navigateur ne constituent pas une autorisation sécurisée. Toute application multi-utilisateur doit vérifier l’identité et les droits sur un serveur avant d’autoriser les modifications de stock ou de production.
- Le dépôt contient un schéma PostgreSQL, mais aucun service API d’authentification/synchronisation n’a été identifié dans les fichiers examinés. Les règles de rôle et les contrôles transactionnels serveur ne peuvent donc pas être sécurisés par une modification du seul front-end.
