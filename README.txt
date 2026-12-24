DARTVISION — iPhone web app prototype

WHAT THIS IS
A browser-based, installable web app prototype for iPhone. It includes:
- Rear-camera preview
- Four-point board calibration
- Before/after frame comparison to estimate a changed region
- Approximate dartboard segment scoring
- 301 / 501 scorekeeping, undo and a simple practice challenge

IMPORTANT LIMITATION
The camera detection is experimental. It detects visual changes between two frames; it does NOT yet reliably identify a dart tip. Shadows, lighting changes, hands, existing darts and camera movement can cause incorrect results. The suggested score must be checked by the player. Accurate automatic scoring needs a trained dart/dart-tip detection model, board perspective calibration and testing on real footage.

HOW TO PUT IT ON YOUR IPHONE
Camera access in Safari requires HTTPS (or localhost). Opening index.html directly from Files will generally not provide camera access.

Simple publishing route:
1. On a computer or phone, create a GitHub account if you do not already have one.
2. Create a new public repository named dartvision.
3. Upload all files from this folder to the repository's main branch.
4. In repository Settings -> Pages, choose Deploy from a branch, select main and /(root), then Save.
5. Wait for GitHub Pages to publish the site. Open the HTTPS address it provides in Safari on your iPhone.
6. Tap the Share button in Safari -> Add to Home Screen.

CAMERA SETUP
- Put the phone on a stable mount facing the board.
- Keep the whole scoring area visible and use bright, even lighting.
- Allow camera access.
- Tap Start camera.
- Tap Start calibration, then tap the outer scoring boundary at top, right, bottom and left.
- With no new dart entering the scene, tap Capture empty board.
- Throw one dart, then tap Find new dart.
- Check the estimate and tap Confirm score only if it is correct.

This is a starter prototype, not a finished competition-grade scorer.
