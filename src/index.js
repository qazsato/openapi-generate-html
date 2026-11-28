#!/usr/bin/env node
import { program } from 'commander'
import inquirer from 'inquirer'
import fs from 'fs'
import ejs from 'ejs'
import path from 'path'
import { fileURLToPath } from 'url'
import { UI } from './constants/index.js'
import { DEPENDENCIES } from './constants/dependencies.js'
import { renderAssets } from './utils/assets.js'
import {
  validateCommandInput,
  validateCommandOutput,
  validateCommandUi,
  validateCommandTheme,
  validateInquirerInput,
  validateInquirerOutput,
  isValidUrl,
} from './utils/validate.js'
import { parseOpenApi } from './utils/parser.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

async function main() {
  // 1. get CLI options from user
  const options = getCliOptions()
  const answers = await askQuestions(options)
  const result = { ...options, ...answers }

  // 2. bundle HTML file based on the UI
  const htmlContent = await renderOpenApiHtml(result)

  // 3. write the HTML file
  const output = result.output
  fs.writeFileSync(output, htmlContent, 'utf-8')
  console.log(`✅ HTML file generated: ${output}`)
}

function getCliOptions() {
  program
    .option(
      '-i, --input <input>',
      'Input OpenAPI file or URL',
      validateCommandInput,
    )
    .option(
      '-o, --output <output>',
      'Output HTML file name',
      validateCommandOutput,
    )
    .option(
      '--ui <ui>',
      `Choose UI (${Object.values(UI).join(', ')})`,
      validateCommandUi,
    )
    .option('--title <title>', 'Title of the HTML page', 'OpenAPI Docs')
    .option('--description <description>', 'Description of the HTML page', '')
    .option(
      '--theme <theme>',
      'Theme of the HTML page. Choose from light or dark.',
      validateCommandTheme,
    )
    .option(
      '--embedded',
      'Embed external JS/CSS/fonts into the HTML instead of loading them from a CDN',
      false,
    )
    .parse(process.argv)
  return program.opts()
}

async function askQuestions(options) {
  return await inquirer.prompt([
    {
      type: 'list',
      name: 'ui',
      message: 'Which UI would you like to use?',
      default: UI.STOPLIGHT,
      choices: Object.values(UI),
      when: !options.ui,
    },
    {
      type: 'input',
      name: 'input',
      message: 'Please provide the path to your OpenAPI file or URL:',
      default: './openapi.json',
      validate: validateInquirerInput,
      when: !options.input,
    },
    {
      type: 'input',
      name: 'output',
      message: 'Output HTML file name:',
      default: 'openapi.html',
      validate: validateInquirerOutput,
      when: !options.output,
    },
  ])
}

async function renderOpenApiHtml(result) {
  const ui = result.ui

  const template = fs.readFileSync(
    path.resolve(__dirname, `../resources/${ui}/template.ejs`),
    'utf-8',
  )
  const cssCommonContent = fs.readFileSync(
    path.resolve(__dirname, `../resources/common/index.css`),
    'utf-8',
  )
  const cssContent = fs.readFileSync(
    path.resolve(__dirname, `../resources/${ui}/index.css`),
    'utf-8',
  )
  const jsCommonContent = fs.readFileSync(
    path.resolve(__dirname, `../resources/common/index.js`),
    'utf-8',
  )
  const jsContent = fs.readFileSync(
    path.resolve(__dirname, `../resources/${ui}/index.js`),
    'utf-8',
  )

  const input = result.input
  let rawApiDocsText
  if (isValidUrl(input)) {
    rawApiDocsText = await (await fetch(input)).text()
  } else {
    rawApiDocsText = fs.readFileSync(input, 'utf-8')
  }
  const apiDocs = await parseOpenApi(rawApiDocsText, ui)
  const assets = await renderAssets(DEPENDENCIES[ui], {
    embedded: result.embedded,
  })

  return ejs.render(template, {
    assets,
    theme: result.theme,
    title: result.title,
    description: result.description,
    jsCommonContent,
    jsContent,
    cssCommonContent,
    cssContent,
    apiDocs,
  })
}

main()
