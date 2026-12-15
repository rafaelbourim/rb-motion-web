# RB Motion

[Português](./README.pt-BR.md) · [License](./LICENSE) · [Media and brand notice](./NOTICE.md)

**Scroll Scenes** connects native page scroll to the progress of a video or an image sequence. Scroll down to advance the scene; scroll back up to reverse it. It does not intercept wheel, touch, or keyboard input, and it has no runtime dependencies.

[![RB Core demo frame: a mini PC opening to reveal its cooling assembly and board](./docs/media/rb-core.webp)](./demos/core/index.html)

*Frame from the RB Core demo included in this repository.*

**RB Core** is the interactive demo in [`demos/core/`](./demos/core/). It uses Scroll Scenes to open a mini PC across four chapters: enclosure, rear connections, cooling, and board. The demo opens in English, offers Portuguese, and uses still images when reduced motion is enabled.

## Use Scroll Scenes

Copy [`src/scroll-scenes.js`](./src/scroll-scenes.js) and [`src/scroll-scenes.css`](./src/scroll-scenes.css) into your project, or clone this repository and import them from `src/`. There is no published npm package yet.

Start with a scene and a sticky stage:

```html
<link rel="stylesheet" href="./scroll-scenes.css">

<section class="rb-scene" aria-label="Product exploration">
  <div class="rb-stage">
    <video muted playsinline preload="auto" src="./product.mp4"></video>
  </div>
</section>
```

Then attach a renderer:

```js
import { mountScrollScene, createVideoScrubber } from './scroll-scenes.js';

const section = document.querySelector('.rb-scene');

const view = mountScrollScene({
  section,
  stage: section.querySelector('.rb-stage'),
  renderer: createVideoScrubber({
    video: section.querySelector('video'),
  }),
  onProgress(progress) {
    // A number from 0 to 1.
  },
});

// When the scene leaves the page:
view.destroy();
```

For an image sequence, use `createFrameSequence` instead:

```js
import { mountScrollScene, createFrameSequence } from './scroll-scenes.js';

const section = document.querySelector('.rb-scene');

const view = mountScrollScene({
  section,
  stage: section.querySelector('.rb-stage'),
  renderer: createFrameSequence({
    image: section.querySelector('img'),
    frames: [
      './frames/0001.jpg',
      './frames/0002.jpg',
      './frames/0003.jpg',
    ],
  }),
});
```

Serve the page over HTTP when using ES modules.

## API

### `mountScrollScene(options)`

| Option | Required | Description |
| --- | --- | --- |
| `section` | Yes | The element that provides the scroll distance. |
| `stage` | Yes | The sticky element inside `section`. |
| `renderer` | Yes | An object with `render(progress)` and, optionally, `reset()` and `destroy()`. |
| `onProgress` | No | Called with progress from `0` to `1`. |
| `onError` | No | Receives errors thrown while mounting or rendering. |

The returned object exposes:

- `view.progress` — the current progress, from `0` to `1`.
- `view.refresh()` — schedules a new measurement and render.
- `view.destroy()` — removes listeners and observers, destroys the renderer, and restores the section attributes changed by the component.

The section also receives a `--rb-progress` CSS custom property and a `data-rb-motion` attribute set to `enabled` or `reduced`.

### `createVideoScrubber(options)`

| Option | Required | Description |
| --- | --- | --- |
| `video` | Yes | The video element to seek as progress changes. |
| `epsilon` | No | Minimum seek difference in seconds. Defaults to `1 / 60`. |
| `onError` | No | Receives seek and media errors. |

Use a muted, inline video with frequent keyframes. Sparse keyframes make seeking less responsive.

### `createFrameSequence(options)`

| Option | Required | Description |
| --- | --- | --- |
| `image` | Yes | The image element that displays the current frame. |
| `frames` | Yes | A non-empty array of frame URLs. |
| `neighbors` | No | How many neighboring frames to preload in each direction. Defaults to `2`. |
| `concurrency` | No | Maximum simultaneous frame loads. Defaults to `3`. |
| `cacheSize` | No | Maximum number of completed frames kept in memory. Defaults to `12`. |
| `onError` | No | Called with the failed frame URL and its index. |

### CSS variables

Set these on `.rb-scene` when the defaults do not fit your layout:

- `--rb-travel` — extra scroll distance after the sticky stage. Defaults to `140svh`.
- `--rb-top` — sticky top offset, useful below a fixed header. Defaults to `0px`.

## Behavior and limits

- The current driver targets the document scroller, not a nested scroll container.
- Progress is reversible because it is derived from the current scroll position.
- With `prefers-reduced-motion: reduce`, the scene stops scrubbing and the renderer is reset. The RB Core demo presents stills in this mode.
- `IntersectionObserver` and `ResizeObserver` are used when available; scroll and resize listeners keep the scene updated without them.
- Browser support has not been published as a tested matrix yet. Test the exact video or frame sequence in the browsers your project supports.

## Run the demo locally

Requires Node.js 18 or newer. There is no install step.

```sh
npm run serve
```

Open [127.0.0.1:8080](http://127.0.0.1:8080) on the same computer. The local server binds to loopback and supports byte ranges for video seeking. It is a preview server, not a public deployment.

For a single file, run:

```sh
npm run build:standalone
```

Then open `dist/RB-Motion-RB-Core.html` from disk. The demo video, stills, and scripts are bundled into that file.

## Development

```sh
npm test
npm run build:standalone
```

Issues and pull requests are welcome. Please include the browser, viewport, media type, and a small reproduction when reporting a scrolling or seeking problem.

## License

The source code is available under the [MIT License](./LICENSE). You may use, copy, modify, and redistribute the code, including commercially, as long as the copyright and license notices are kept.

The RB Motion and RB Core names, logo, demo film, stills, and other media are not covered by the MIT License. See [NOTICE.md](./NOTICE.md).

RB Core interface by Rafael Bourim. Product film made with Google Flow.
