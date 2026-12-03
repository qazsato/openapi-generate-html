import { UI } from './index.js'

// Versions of the third-party assets loaded by the generated HTML.
// When bumping a version, update the matching `integrity` hash too:
//   curl -s <url> | openssl dgst -sha384 -binary | openssl base64 -A
export const VERSIONS = {
  autocomplete: '10.2.9',
  stoplightElements: '9.0.28',
  swaggerUi: '5.26.2',
  redoc: '2.5.4',
}

const COMMON = {
  materials: {
    type: 'css',
    url: 'https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20,400,0,0&icon_names=search',
  },
  autocompleteCss: {
    type: 'css',
    url: `https://cdn.jsdelivr.net/npm/@tarekraafat/autocomplete.js@${VERSIONS.autocomplete}/dist/css/autoComplete.02.css`,
    integrity:
      'sha384-r5QN4qd43QzIH4XY1ZrNCPGXK0nprUu0OyvdUiCDtDblzY/Ioeb6VOF1AqhkJqAR',
  },
  autocompleteJs: {
    type: 'js',
    url: `https://cdn.jsdelivr.net/npm/@tarekraafat/autocomplete.js@${VERSIONS.autocomplete}/dist/autoComplete.min.js`,
    integrity:
      'sha384-HEl1rvUvVzi5Y7FoFIyjGkyj3xSPNa/z4tfWNu4rn0tMCV5EOgyv0z52rfigf0ns',
  },
}

// Assets available to each UI template as `assets.<name>`.
export const DEPENDENCIES = {
  [UI.STOPLIGHT]: {
    ...COMMON,
    elementsCss: {
      type: 'css',
      url: `https://unpkg.com/@stoplight/elements@${VERSIONS.stoplightElements}/styles.min.css`,
      integrity:
        'sha384-iVQBHadsD+eV0M5+ubRCEVXrXEBj+BqcuwjUwPoVJc0Pb1fmrhYSAhL+BFProHdV',
    },
    elementsJs: {
      type: 'js',
      url: `https://unpkg.com/@stoplight/elements@${VERSIONS.stoplightElements}/web-components.min.js`,
      integrity:
        'sha384-enyjBaVmV00WFIo0D7AIVgtZ/4x0idVNWHotG8WUpvQo9HXgMSGAAW2YEOpiJTpP',
    },
  },
  [UI.SWAGGER]: {
    ...COMMON,
    swaggerUiCss: {
      type: 'css',
      url: `https://unpkg.com/swagger-ui-dist@${VERSIONS.swaggerUi}/swagger-ui.css`,
      integrity:
        'sha384-++DMKo1369T5pxDNqojF1F91bYxYiT1N7b1M15a7oCzEodfljztKlApQoH6eQSKI',
    },
    swaggerUiJs: {
      type: 'js',
      url: `https://unpkg.com/swagger-ui-dist@${VERSIONS.swaggerUi}/swagger-ui-bundle.js`,
      integrity:
        'sha384-4VIVbbtAspop25+wp6W3cA3Mitj0/z1bCuDGEuBGnGlVudCFHrrCfGluiILJCIEd',
    },
  },
  [UI.REDOC]: {
    ...COMMON,
    redocFonts: {
      type: 'css',
      url: 'https://fonts.googleapis.com/css?family=Montserrat:300,400,700|Roboto:300,400,700',
    },
    redocJs: {
      type: 'js',
      url: `https://cdn.jsdelivr.net/npm/redoc@${VERSIONS.redoc}/bundles/redoc.standalone.js`,
      integrity:
        'sha384-w447zOpYfw/1Tv/5AK9NfHTlQIqE3RVR6KY62jCyy9zNDgO64cMwGGP1Fj0zJVf5',
    },
  },
}
