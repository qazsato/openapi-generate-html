# openapi-generate-html

![test](https://github.com/qazsato/openapi-generate-html/actions/workflows/test.yml/badge.svg)
![NPM Version](https://img.shields.io/npm/v/openapi-generate-html?color=61d800)
![NPM Downloads](https://img.shields.io/npm/dm/openapi-generate-html?color=61d800)
![NPM License](https://img.shields.io/npm/l/openapi-generate-html?color=61d800)

Generate standalone HTML from OpenAPI Specification. 

## Feature

One of the key benefits of `openapi-generate-html` is its portability.

By generating a single, self-contained HTML file, all required assets (CSS, JavaScript, and OpenAPI data) are embedded directly in the document.

This makes it easy to:

1. **Share** : the file as a single, standalone document without additional dependencies.
2. **Hosting** : the file on any server or serve it locally, with no need for additional resources or configurations.
3. **Distribute** : the file via email or other methods, knowing that it will display consistently across environments.

This portability makes `openapi-generate-html` ideal for situations where reliable, standalone documentation is required.

![Using openapi-generate-html](docs/images/mermaid.png)

## How to use

```bash
npx openapi-generate-html -i openapi.json
```

Use dark theme 🌙

```bash
npx openapi-generate-html -i openapi.json --theme=dark
```

> [!NOTE]
> The dark theme is an experimental feature 🧪

## CLI Options

| command       | default        | description                                     |
| ------------- | -------------- | ----------------------------------------------- |
| --input (-i)  |                | Input OpenAPI file path or URL                  |
| --output (-o) | "openapi.html" | Output HTML file name                           |
| --ui          | "stoplight"    | Choose UI (stoplight / swagger / redoc)         |
| --theme       | "light"        | Choose Theme (light / dark)                     |
| --title       | "OpenAPI Docs" | Title of the HTML page                          |
| --description |                | Description of the HTML page                    |
| --embedded    | false          | Embed library JS, CSS and fonts in the HTML     |

### Embedded mode

By default the generated HTML loads the UI libraries and fonts from public CDNs. With `--embedded` the CLI downloads them at build time and writes them into the HTML file, so the page works offline or behind a firewall. Each download is checked against the same SRI hash the CDN tags use, and the build fails on a mismatch. Fonts referenced from stylesheets are inlined as data URIs.

Downloads are cached in `$XDG_CACHE_HOME/openapi-generate-html` on Linux, `~/Library/Caches/openapi-generate-html` on macOS, and `%LOCALAPPDATA%\openapi-generate-html` on Windows. Cached files are reused even when stale, so later builds work without network access. Delete that folder to force a fresh download.

```sh
npx openapi-generate-html -i openapi.json --ui swagger --embedded
```

Expect a file of roughly 1 to 3 MB depending on the UI. The library versions and hashes live in `src/constants/dependencies.js`.

## UI Pattern

|           | Light                                                                                                                                                                                | Dark 🧪                                                                                                                                                                         |
| --------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------: | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------: |
| Stoplight | ![Stoplight Light](docs/images/stoplight_light.png) <br> `--ui=stoplight --theme=light` <br> [sample](https://qazsato.github.io/openapi-generate-html/examples/stoplight-light.html) | ![Stoplight Dark](docs/images/stoplight_dark.png) <br> `--ui=stoplight --theme=dark` <br> [sample](https://qazsato.github.io/openapi-generate-html/examples/stoplight-dark.html) |
| Swagger   | ![Swagger Light](docs/images/swagger_light.png) <br> `--ui=swagger --theme=light` <br> [sample](https://qazsato.github.io/openapi-generate-html/examples/swagger-light.html)         | ![Swagger Dark](docs/images/swagger_dark.png) <br> `--ui=swagger --theme=dark` <br> [sample](https://qazsato.github.io/openapi-generate-html/examples/swagger-dark.html)         |
| Redoc     | ![Redoc Light](docs/images/redoc_light.png) <br> `--ui=redoc --theme=light` <br> [sample](https://qazsato.github.io/openapi-generate-html/examples/redoc-light.html)                 | ![Redoc Dark](docs/images/redoc_dark.png) <br> `--ui=redoc --theme=dark` <br> [sample](https://qazsato.github.io/openapi-generate-html/examples/redoc-dark.html)                 |

## License

This project is licensed under the terms of the [MIT license](./LICENSE).
