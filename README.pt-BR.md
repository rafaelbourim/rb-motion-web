# RB Motion

[English](./README.md) · [Licença](./LICENSE) · [Aviso de mídia e marca](./NOTICE.md)

**Scroll Scenes** liga a rolagem nativa da página ao progresso de um vídeo ou de uma sequência de imagens. Role para baixo para avançar a cena; role para cima para voltar. O componente não intercepta a roda do mouse, o toque nem o teclado e não tem dependências de runtime.

[![Quadro da demo RB Core: um mini-PC abrindo e revelando o sistema de resfriamento e a placa](./docs/media/rb-core.webp)](./demos/core/index.html)

*Quadro da demo RB Core incluída neste repositório.*

**RB Core** é a demonstração interativa em [`demos/core/`](./demos/core/). Ela usa o Scroll Scenes para abrir um mini-PC em quatro capítulos: gabinete, conexões traseiras, resfriamento e placa. A demo abre em inglês, oferece português e usa imagens estáticas quando o movimento reduzido está ativado.

## Como usar o Scroll Scenes

Copie [`src/scroll-scenes.js`](./src/scroll-scenes.js) e [`src/scroll-scenes.css`](./src/scroll-scenes.css) para o seu projeto, ou clone este repositório e importe os arquivos de `src/`. Ainda não há um pacote npm publicado.

Comece com uma cena e um palco fixo durante a rolagem:

```html
<link rel="stylesheet" href="./scroll-scenes.css">

<section class="rb-scene" aria-label="Exploração do produto">
  <div class="rb-stage">
    <video muted playsinline preload="auto" src="./produto.mp4"></video>
  </div>
</section>
```

Depois conecte um renderizador:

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
    // Um número de 0 a 1.
  },
});

// Quando a cena sair da página:
view.destroy();
```

Para uma sequência de imagens, use `createFrameSequence`:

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

Sirva a página por HTTP ao usar módulos ES.

## API

### `mountScrollScene(options)`

| Opção | Obrigatória | Descrição |
| --- | --- | --- |
| `section` | Sim | Elemento que fornece a distância de rolagem. |
| `stage` | Sim | Elemento fixo dentro de `section` durante a cena. |
| `renderer` | Sim | Objeto com `render(progress)` e, opcionalmente, `reset()` e `destroy()`. |
| `onProgress` | Não | Recebe o progresso de `0` a `1`. |
| `onError` | Não | Recebe erros de montagem ou renderização. |

O objeto retornado expõe:

- `view.progress` — progresso atual, de `0` a `1`.
- `view.refresh()` — agenda uma nova medição e renderização.
- `view.destroy()` — remove listeners e observadores, destrói o renderizador e restaura os atributos alterados pelo componente.

A seção também recebe a propriedade CSS `--rb-progress` e o atributo `data-rb-motion`, com valor `enabled` ou `reduced`.

### `createVideoScrubber(options)`

| Opção | Obrigatória | Descrição |
| --- | --- | --- |
| `video` | Sim | Elemento de vídeo que avança ou volta conforme o progresso. |
| `epsilon` | Não | Diferença mínima de busca, em segundos. O padrão é `1 / 60`. |
| `onError` | Não | Recebe erros de busca e de mídia. |

Use um vídeo sem som, inline e com keyframes frequentes. Keyframes espaçados deixam a busca menos responsiva.

### `createFrameSequence(options)`

| Opção | Obrigatória | Descrição |
| --- | --- | --- |
| `image` | Sim | Elemento de imagem que mostra o quadro atual. |
| `frames` | Sim | Lista não vazia de URLs dos quadros. |
| `neighbors` | Não | Quantos quadros vizinhos pré-carregar em cada direção. O padrão é `2`. |
| `concurrency` | Não | Máximo de carregamentos simultâneos. O padrão é `3`. |
| `cacheSize` | Não | Máximo de quadros concluídos mantidos em memória. O padrão é `12`. |
| `onError` | Não | Recebe a URL e o índice do quadro que falhou. |

### Variáveis CSS

Defina estas variáveis em `.rb-scene` quando os padrões não servirem ao seu layout:

- `--rb-travel` — distância extra de rolagem depois do palco fixo. O padrão é `140svh`.
- `--rb-top` — deslocamento superior do palco, útil abaixo de um cabeçalho fixo. O padrão é `0px`.

## Comportamento e limites

- O driver atual usa a rolagem do documento, não um contêiner interno com rolagem própria.
- O progresso é reversível porque deriva da posição atual da rolagem.
- Com `prefers-reduced-motion: reduce`, a cena para de acompanhar a rolagem e o renderizador é reiniciado. A demo RB Core mostra imagens estáticas nesse modo.
- `IntersectionObserver` e `ResizeObserver` são usados quando disponíveis; listeners de rolagem e redimensionamento mantêm a cena atualizada sem eles.
- Ainda não há uma matriz publicada de navegadores testados. Teste o vídeo ou a sequência exata nos navegadores que o seu projeto suporta.

## Como rodar a demo localmente

Requer Node.js 18 ou mais recente. Não há etapa de instalação.

```sh
npm run serve
```

Abra [127.0.0.1:8080](http://127.0.0.1:8080) no mesmo computador. O servidor local escuta apenas na interface local e suporta byte ranges para busca no vídeo. É um servidor de prévia, não uma publicação pública.

Para gerar um arquivo único:

```sh
npm run build:standalone
```

Depois abra `dist/RB-Motion-RB-Core.html` direto do disco. O vídeo, as imagens e os scripts da demo ficam incorporados nesse arquivo.

## Desenvolvimento

```sh
npm test
npm run build:standalone
```

Issues e pull requests são bem-vindos. Ao relatar um problema de rolagem ou busca no vídeo, inclua navegador, tamanho da tela, tipo de mídia e uma reprodução pequena.

## Licença

O código-fonte está disponível sob a [licença MIT](./LICENSE). Você pode usar, copiar, modificar e redistribuir o código, inclusive comercialmente, desde que mantenha os avisos de copyright e de licença.

Os nomes RB Motion e RB Core, o logo, o filme da demo, as imagens e outras mídias não estão cobertos pela licença MIT. Veja [NOTICE.md](./NOTICE.md).

Interface do RB Core por Rafael Bourim. Vídeo de produto feito no Google Flow.
