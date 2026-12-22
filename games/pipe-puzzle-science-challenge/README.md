# PIPE PUZZLE: SCIENCE CHALLENGE

Prototype Android 2D puzzle game built with Godot 4 and GDScript.

## Current prototype
- 5x5 rotatable pipe board
- Source-to-target connectivity check
- 10 science-themed level prompts
- Up to 3 clue purchases per level (10/15/20 Gold)
- Gold rewards: 20 per win, +10 no-clue bonus, +5 one-clue bonus
- Local save file (`user://save.json`)
- Water-drop Gold Coin SVG asset

## Important prototype limitations
This is the first playable foundation, not the final scientifically validated simulation. The current pipe-board win check verifies reciprocal pipe connectivity. It does not yet numerically solve pressure, flow rate, friction, pH, filtration, or contaminant concentration. Those need dedicated level data and validated simulation functions before claiming a level simulates those quantities.

## Open in Godot
1. Install Godot 4.3 or later.
2. Import `project.godot`.
3. Press F6/F5 to run the main scene.

## Android export
Install Android build templates and configure the Android SDK/JDK in Godot Editor > Editor Settings > Export > Android. Create an Android export preset and configure a debug keystore for local testing. Export an APK.

## Size budget
The project intentionally uses vector UI and no large textures/audio. The 400 MB ceiling is a packaging constraint; check the final APK/AAB size after export. The initial target is under 100 MB.

## GitHub
The workflow in `.github/workflows/android-build.yml` is a starter workflow. Configure Godot export templates and Android SDK/keystore secrets before expecting a signed APK artifact.
