# Sakura in Bloom

A static birthday surprise built with HTML, CSS, and vanilla JavaScript. No build step, framework, backend, database, or external font request is required.

Open `index.html` in a browser or serve this folder locally. The birthday countdown targets January 1, 2027 at 00:00 WITA. The gift envelope unlocks when the countdown reaches zero on both local and public hosts.

The flow includes the countdown and pixel-style candle, animated envelope, birthday message and an animated bear holding a cake, fireworks, falling sakura petals, a playful choice between Rapangeyel and Mas Addin, a flying thank-you note, a love letter, and a final button that reveals a personal video with a supportive message. The video is loaded from `assets/video/video anime.mp4`.

Screen changes use a soft fade and slide with a light sakura-petal effect. Headings and the birthday message use a typewriter reveal, and the love letter is written paragraph by paragraph. Animations respect the system's reduced-motion preference.

Edit the birthday and letter copy in `main.js`.

The background song is loaded from `assets/songs/Multo — Cup of Joe (Lyrics).mp3`. It starts when the birthday gift is opened and loops throughout the experience. The stylesheet uses locally installed Cormorant Garamond and Nunito when available, then falls back to system fonts. No remote font, music, or video dependency is included. Animations respect the device's reduced-motion preference.
