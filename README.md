# Cinematic Birthday Cake Scroll Animation 🎂

A premium, high-performance scroll-driven web experience featuring a 3D-like birthday cake baking animation, typewriter text overlays, and an ambient background music player. Perfect as a beautiful, modern birthday surprise website template!

## Features ✨

- **Cinematic Scroll Animation**: Seamlessly scrub/scroll through 384 high-quality image frames showing a gorgeous cake baking process.
- **Progressive Preloading**: The site loads and becomes interactive in under 200ms by preloading only the initial frames first, then loading the rest in the background.
- **Typewriter Text Overlays**: Glassmorphic text blocks automatically type out and fade in/out at precise keyframes along the scroll timeline.
- **Ambient Music Player**: A floating glassmorphic music disc button in the bottom right corner lets users play and pause ambient background music (`birthday.mp3`).
- **Glassmorphic Navigation Bar**: A smooth-fading navigation bar links directly to major sections of the animation ("Start", "The Baking", "Make a Wish").
- **Fully Responsive**: Optimized to render beautifully on desktop, tablets, and mobile devices.

## Getting Started 🚀

To run the project locally:

1. **Clone the repository** (if you haven't already):
   ```bash
   git clone https://github.com/saitejapcv/birthday-cake-scroll.git
   cd birthday-cake-scroll
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Start the local development server**:
   ```bash
   npm run dev
   ```

4. Open `http://localhost:5173` in your browser.

## Customization Guide 🛠️

### 1. Changing the Narrative / Text
The text stories displayed on scroll are fully customizable. Open `script.js` and locate the `textBlocksConfig` array at the top of the file:

```javascript
const textBlocksConfig = [
  { text: "Your custom text here...", start: 1, end: 30, zone: 'top-left' },
  ...
];
```

Each block has:
- `text`: The message to display (supports `\n` for line breaks).
- `start` & `end`: The starting and ending frame indices (between `1` and `384`) where the text types and remains on screen.
- `zone`: The screen positioning: `'top-left'`, `'top-right'`, `'bottom-left'`, `'bottom-right'`, `'center'`, or `'top-center'`.
- `customClass` (optional): Set to `'giant-text no-glass'` for main titles or `'center-large'` for climax text.

### 2. Changing the Background Music
To use a different track:
1. Replace `audio/birthday.mp3` with your own MP3 file.
2. Keep the filename as `birthday.mp3` or update the `<audio id="bg-music">` tag in `index.html`.

### 3. Changing the Frames
The animation plays webp images stored in the `1st` and `2nd` folders. If you have your own video frame sequences:
1. Extract your video to 384 frames at high quality (e.g. using `ffmpeg`).
2. Format filenames as `ezgif-frame-001.webp` to `ezgif-frame-384.webp`.
3. Save the first 192 frames in `1st/` and the remaining 192 frames in `2nd/`.

## License 📄

This project is open-source and free to use. Made with love.
