# Nour — Coran & Prière

Application Android qui regroupe les fonctions de Muslim Pro et de Tarteel :

- Horaires de prière (GPS, 23 méthodes de calcul dont Maroc/Habous, MWL, UOIF, Umm al-Qura…) et **adhan** à l'heure de chaque prière
- **Qibla** avec boussole automatique
- **Coran** complet (texte uthmani, traduction française/anglaise) avec **récitateurs** (Alafasy, Abdul Basit, Husary, Minshawi, Sudais…)
- **Récitation vérifiée par l'IA** hors ligne (modèle open source `tarteel-ai/whisper-base-ar-quran`) et suivi du hifz
- Adhkar du matin/soir/après la prière, tasbih
- Compte à rebours avant Ramadan
- **Direct** de La Mecque et Médine, Radio Coran
- Français · العربية · English — sans musique

## Installer
Ouvrez la page **Releases** du dépôt sur votre téléphone, téléchargez `Nour.apk` et ouvrez-le.

## Construction
Chaque envoi sur `main` construit l'APK avec GitHub Actions (`.github/workflows/build.yml`).
