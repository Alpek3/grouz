# Publicités Google (AdMob) dans GrouZ

## Ce qui est en place dans l'app
- **Entre les stories** (un profil sur deux) : pub plein écran Google (interstitiel). Si Google n'a rien à montrer, l'annonce maison GrouZ s'affiche à la place.
- **Page Souvenirs** : bannière Google en bas, au-dessus de la barre de navigation.
- **Premium** : jamais de bannière ; entre les stories il ne voit que l'annonce maison, passable tout de suite.
- Consentement RGPD (Europe) et autorisation de suivi Apple : déjà gérés au premier affichage.
- Réglages → « Mes choix de publicité » (obligatoire en Europe).

## Étape 1 : essayer avec les pubs FACTICES de Google (aucun compte nécessaire)
Dans Codemagic → groupe de variables `grouz_env`, ajouter : `VITE_ADS_TEST` = `true`, puis relancer le build iOS.
Tu verras des pubs « Test Ad ». Ne rapportent rien, mais prouvent que tout fonctionne.

## Étape 2 : créer le compte et obtenir les vrais identifiants (à faire par toi)
1. https://admob.google.com → se connecter avec un compte Google → créer le compte AdMob (pays France).
2. **Applications → Ajouter une application** → iOS (puis Android plus tard). Si l'app n'est pas encore sur l'App Store, choisir « Non », on peut la lier après.
3. Noter l'**ID de l'application** (forme `ca-app-pub-1234567890123456~1234567890`).
4. Dans l'app → **Blocs d'annonces → Ajouter** : créer un bloc **Bannière** et un bloc **Interstitiel**. Noter leurs identifiants (forme `ca-app-pub-1234567890123456/1234567890`).
5. **Paiements** : renseigner l'adresse, les informations fiscales et le compte bancaire (Google verse à partir de 70 € de gains).

## Étape 3 : brancher les identifiants dans Codemagic (groupe `grouz_env`)
| Variable | Valeur |
|---|---|
| `ADMOB_APP_ID_IOS` | ID de l'application iOS (avec le `~`) |
| `VITE_ADMOB_BANNER_IOS` | identifiant du bloc Bannière iOS |
| `VITE_ADMOB_INTERSTITIAL_IOS` | identifiant du bloc Interstitiel iOS |
| `ADMOB_APP_ID_ANDROID`, `VITE_ADMOB_BANNER_ANDROID`, `VITE_ADMOB_INTERSTITIAL_ANDROID` | idem pour Android |

Supprimer `VITE_ADS_TEST` (ou le mettre à `false`) une fois les vrais identifiants posés.

## Étape 4 : app-ads.txt
Remplacer `pub-XXXXXXXXXXXXXXXX` dans `public/app-ads.txt` par ton identifiant éditeur AdMob (visible dans AdMob → Paramètres → Informations du compte, forme `pub-1234567890123456`).
Le fichier doit être accessible sur https://grouz.fr/app-ads.txt, et l'URL de ton site doit être renseignée comme « site web du développeur » dans la fiche App Store.

## Étape 5 : App Store Connect
- **Confidentialité de l'app** : déclarer « Données d'utilisation / Identifiants d'appareil / Publicité » utilisés pour le suivi (tracking).
- La politique de confidentialité (`public/confidentialite.html`) doit mentionner Google AdMob.
- Pour l'envoi de l'app : répondre **Oui** à « L'app utilise l'identifiant publicitaire (IDFA) » → usage « diffuser des publicités ».
