# RB Motion

[Português](./README.pt-BR.md)

**Scroll Scenes** connects native page scroll to the progress of an image sequence or a video. Scroll back up to reverse the scene. No runtime dependencies, no interception of wheel, touch or keyboard input.

[![RB Core: the mini PC rotates and opens to reveal its cooling assembly and board.](./docs/media/rb-core.webp)](./demos/core/index.html)

**RB Core** is an interactive mini PC study. Four chapters follow the enclosure, rear ports, cooling assembly and board. The page opens in English and offers Portuguese. With reduced motion enabled, the chapters use stills instead of video.

## Run locally

Requires Node.js 18 or newer. No install step.

```sh
npm run serve
```

Open [127.0.0.1:8080](http://127.0.0.1:8080). The server binds to loopback and supports byte ranges for video seeking. This preview is not a public deployment.

For a single file, run `npm run build:standalone` and open `dist/RB-Motion-RB-Core.html` from disk. The video, stills and scripts are bundled into it.

## Use Scroll Scenes

Include [the shared CSS](./src/scroll-scenes.css) and place a `.rb-stage` inside a `.rb-scene`. Then attach a renderer:

```js
import { mountScrollScene, createVideoScrubber } from './src/scroll-scenes.js';

const section = document.querySelector('.rb-scene');
const view = mountScrollScene({
  section,
  stage: section.querySelector('.rb-stage'),
  renderer: createVideoScrubber({ video: section.querySelector('video') }),
});
```

Use a muted, inline video with frequent keyframes, or pass `createFrameSequence({ image, frames })` instead. Call `view.destroy()` when removing the scene. The current driver targets the document scroller.

Run `npm test` to check the driver and chapter timing.

RB Core interface by Rafael Bourim. Product film made with Google Flow.
