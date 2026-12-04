# Carnet de masse

Appli web personnelle (PWA) de suivi de prise de masse : repas du jour, recettes, planning, courses et stock, séances, poids et mensurations, coach et bilan.

- Aucun compte : une clé secrète est créée sur le premier appareil. La base Supabase n'accepte que cette clé (voir `supabase.sql`).
- Hors ligne : les données sont d'abord enregistrées sur le téléphone, puis synchronisées.
- Configuration : renseigner `js/config.js` (URL du projet + clé anon public), puis exécuter `supabase.sql` dans le SQL Editor de Supabase.
- Ce dépôt ne contient aucune donnée personnelle.
