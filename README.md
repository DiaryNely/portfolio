# Nely Hasiniaina Diary

**Développeur full-stack junior. Je cherche un emploi en développement logiciel.**

En fin de licence en informatique à l'IT University d'Antananarivo (diplôme en cours
d'obtention), avec un premier stage de 4 mois chez S2M, je mène mes projets de bout en bout : conception UML, modèle de données, API REST,
écrans utilisateur. Ce dépôt contient mon portfolio ; tout ce qui suit se retrouve
en détail sur le site.

**[Télécharger mon CV (PDF)](assets/cv-nely-hasiniaina-diary.pdf)**

## Le site

Le portfolio se présente comme une fenêtre de navigateur : les sections **À propos**,
**Projets** et **Contact** sont des onglets, chaque projet s'ouvre dans son propre onglet,
et la barre d'adresse, la palette de commandes (`Ctrl` + `K`) et les raccourcis clavier
reproduisent l'expérience d'un vrai navigateur. Scène 3D d'accueil en WebGL (Three.js),
thème clair/sombre, réordonnancement des onglets au glisser, restauration de session.

Les pages indexables (`projets.html`, `contact.html`, `glpi.html`...) et `sitemap.xml` sont générées
depuis `index.html` par `npm run build:seo` (titre, description et canonical propres à chaque URL) : à relancer
après toute modification des attributs `data-doc-*` ou de l'en-tête de `index.html`, puis à commiter le résultat.

Aucune autre étape de build : ouvrir `index.html` suffit (un simple serveur statique évite les
restrictions de module sur `file://`, par exemple `py -3 -m http.server`). Le site est
statique et se déploie tel quel sur Cloudflare Pages (commande de build vide, dossier de sortie : la racine).

La photo d'accueil est un badge 3D suspendu ([Lanyard de React Bits](https://reactbits.dev/components/lanyard)),
compilé d'avance dans `assets/lanyard.bundle.js`. Il n'y a donc rien à compiler pour lancer le site.
Après une modification dans `src/lanyard/` : `npm install`, puis `npm run build:lanyard`.
Les images du badge sont dans `assets/lanyard/`. Le composant a été adapté (props `home` et
`scope`) pour que le badge puisse être déplacé sur toute la page.

## Ce qu'il faut retenir

- **7 projets menés de bout en bout**, du schéma de base de données à l'interface.
- **Deux écosystèmes maîtrisés** : Java (Spring Boot, JavaFX, EJB/WildFly) et
  JavaScript (Vue 3, Node.js, Express).
- **Une application déployée en production** : [fianakaviana.onrender.com](https://fianakaviana.onrender.com).
- **Habitué au travail en équipe** : Git flow, revues sur GitHub, projets universitaires en binôme et en groupe.

## Expérience professionnelle

**Développeur web, stage de 4 mois** · S2M, Ankorondrano · 10 août - 15 décembre 2026

Développement d'un module de gestion des bons de sortie, du passage au transit et de la
réception des marchandises. Stack : Python, Django, HTML, CSS, JavaScript.

## Projet en entreprise

**Gestion des bons de sortie** · S2M : module intégré à l'application interne S2M-WEB, qui assure la
traçabilité du matériel de la demande à la réception ou au retour (validation, étiquettes QR,
transit, anomalies traitées en temps réel). Stack : Python, Django, MySQL, Django Channels, Bootstrap.

## Projets académiques

Menés à l'IT University, présentés en détail sur la page « Projets » du portfolio.

| Projet | Ce que ça fait | Stack |
| --- | --- | --- |
| [Signalement routier](https://github.com/DiaryNely/gestion-signalement-routier) | Signalement des incidents routiers : carte, géolocalisation, dashboard admin | Java, Spring Boot, PostgreSQL, Firebase, Ionic, Vue.js |
| [Coopérative taxi-brousse](https://github.com/DiaryNely/gestion-reservation-trajet) | Réservations, trajets et paiements d'une coopérative de transport | Java, Spring Boot, Thymeleaf, PostgreSQL |
| [Tickets & inventaire GLPI](https://github.com/DiaryNely/glpi-ticket) | Kanban de tickets et inventaire IT sur l'API REST de GLPI, import CSV/ZIP | Vue 3, Node.js, Express, SQLite |
| [RH & paie Dolibarr](https://github.com/DiaryNely/hr-dolibarr-payments) | Calcul de paie jour par jour (fériés, majorations) intégré à l'ERP Dolibarr | Vue 3, Pinia, Express, SQLite |

## Projets personnels

| Projet | Ce que ça fait | Stack |
| --- | --- | --- |
| [Fianakaviana](https://github.com/DiaryNely/fianakaviana) ([démo](https://fianakaviana.onrender.com)) | Arbres généalogiques multi-familles : arbre interactif, rôles admin/membre, stockage 100 % JSON | Vue 3, Vite, Node.js |
| [jeuPoint](https://github.com/DiaryNely/jeu-de-point) | Jeu de plateau : aligner 5 points, un canon à trajectoire parabolique détruit les points adverses | C#, Windows Forms, .NET 10, PostgreSQL |
| [Échec-Pong](https://github.com/DiaryNely/jeu) | Pong croisé aux échecs, à deux en réseau TCP, serveur autoritaire | Java 11, JavaFX, EJB/WildFly, PostgreSQL |

## Compétences

- **Back-end** : Java, Spring Boot, Python, Django, PHP, Node.js, API REST
- **Front-end** : JavaScript, HTML, CSS, Vue.js, Vue 3, Pinia, Ionic, Thymeleaf
- **Données et outils** : PostgreSQL, MySQL, SQL, conception UML, Git, GitHub, Postman
- **Langues** : malagasy (maternelle), français (avancé), anglais (intermédiaire)

## Contact

- **Email** : [hasiniaina.nely@gmail.com](mailto:hasiniaina.nely@gmail.com)
- **Téléphone** : +261 38 67 611 60
- **GitHub** : [github.com/DiaryNely](https://github.com/DiaryNely)
- **Localisation** : Antananarivo, Madagascar


