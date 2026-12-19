ELF Legal AIDS AI — downloadable phone app (PWA), free forever, no account, no exe.
INSTALL ANDROID: open index.html from a hosted link in Chrome > menu > Install app / Add to Home screen. Home icon appears, works offline after first load.
INSTALL iOS: open in Safari > Share > Add to Home Screen.
OFFLINE SINGLE FILE: just open index.html in any browser — chat works, data stays on device (localStorage). Voice: tap mic if browser supports it; tick Speak replies for voice out.
PRIVACY: no server, no tracking, nothing sent. Clear via browser site data (ELF: type clear).
APK/TWA PATH (optional, no store): host this folder over HTTPS, then Bubblewrap: npm i -g @bubblewrap/cli; bubblewrap init --manifest <https-url>/manifest.webmanifest; bubblewrap build. Produces signed APK/AAB for direct install/testing. Store submission is separate and not done.
