import { copyFile, cp, mkdir, readFile, rm, stat, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const projectRoot = dirname(fileURLToPath(import.meta.url))
const outputDir = join(projectRoot, 'dist')
const sourceFiles = [
  'index.html',
  'app.js',
  'season-race.js',
  'season-race.css',
  'player-compare.js',
  'player-compare.css',
  'official-match-normalization.js',
  'source-data-corrections.js',
  'match-id.js',
  'match-format.js',
  'animations.js',
  'motion-runtime.js',
  'gsap-index.js',
  'gsap-core.js',
  'CSSPlugin.js',
  'style.css',
  'certified-data.js',
  'honor-details.js',
  'honor-trophy.js',
  'honor-motion.js',
  'analytics-engine.js',
  'monthly-honor-engine.js',
  'monthly-honor-archive.js',
  'records-engine.js',
  'goat-engine-v3.js',
  'goat-production.js',
  'monthly-brief.js',
  'match-insights.js',
  'match-hand-archive.js',
  'match-72-73-data.js',
  'match-74-80-data.js',
  'match-hands.js',
  'hand-settlement.js',
  'hand-analysis-engine.js',
  'hand-analysis.js',
  'hand-analysis.css',
  'approved-match66.js',
  'data-validation.js',
  'cloud-pagination.js',
  'scoring-transparency.js',
  'scoring-transparency.css',
  'experience-runtime.js',
  'experience.css',
  'season-status.js',
]

await rm(outputDir, { recursive: true, force: true })
await mkdir(outputDir, { recursive: true })

for (const filename of sourceFiles) {
  const sourcePath = join(projectRoot, filename)
  const outputPath = join(outputDir, filename)
  try {
    const info = await stat(sourcePath)
    if (!info.isFile()) throw new Error(`${filename} is not a file`)
  } catch {
    throw new Error(`MOAP build failed: missing required file ${sourcePath}`)
  }
  await copyFile(sourcePath, outputPath)
}

try {
  const assetsPath = join(projectRoot, 'assets')
  const info = await stat(assetsPath)
  if (info.isDirectory()) await cp(assetsPath, join(outputDir, 'assets'), { recursive: true })
} catch {
  // 头像资源尚未提供时允许正常构建；后续只需添加 assets/players/*.png。
}

// Use the package release for every local resource, including transitive modules
// and lazy CSS. Keep third-party pinned URLs and original source files intact.
const release = JSON.parse(await readFile(join(projectRoot, 'package.json'), 'utf8')).version
const localFiles = new Set([...sourceFiles, 'config.js'])
const localReference = /(["'])(\.\/|\/)([\w.-]+\.(?:js|css))(?:\?v=[^"']*)?\1/g
for (const filename of sourceFiles.filter(name => /\.(?:js|html)$/.test(name))) {
  const path = join(outputDir, filename)
  let source = await readFile(path, 'utf8')
  if (filename === 'app.js' && !source.includes('version:"v'+release+'"')) throw new Error('Release mismatch in app.js')
  if (filename === 'index.html' && !source.includes('MOAP v'+release)) throw new Error('Release mismatch in index.html')
  // Validate static local module imports before publishing; Vercel's HTML fallback can otherwise mask missing JS.
  if (filename.endsWith('.js')) {
    for (const match of source.matchAll(/(?:\bfrom\s*|\bimport\s*)["']\.\/([\w.-]+\.js)(?:\?[^"']*)?["']/g)) {
      if (!localFiles.has(match[1])) throw new Error(`MOAP build failed: ${filename} imports unbundled module ${match[1]}`)
    }
  }
  source = source.replace(localReference, (whole, quote, prefix, name) =>
    localFiles.has(name) ? quote+prefix+name+'?v='+release+quote : whole)
  await writeFile(path, source, 'utf8')
}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.VITE_SUPABASE_URL || ''
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_PUBLISHABLE_KEY || ''

if (!supabaseUrl) throw new Error('MOAP build failed: NEXT_PUBLIC_SUPABASE_URL is missing in Vercel Environment Variables.')
if (!supabaseKey) throw new Error('MOAP build failed: NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY is missing in Vercel Environment Variables.')

await writeFile(
  join(outputDir, 'config.js'),
  `export const MOAP_CONFIG = ${JSON.stringify({ supabaseUrl, supabaseKey })};\n`,
  'utf8'
)

const indexPath = join(outputDir, 'index.html')
let indexHtml = await readFile(indexPath, 'utf8')
// Asset references were normalized above.
// The retired runtime formerly injected the sidebar, mobile navigation,
// standalone page, and Personal Center link. They must not be bootstrapped.
if (indexHtml.includes('/achievements-runtime.js') || indexHtml.includes('/achievements.css')) {
  throw new Error('MOAP build failed: unexpected Achievement Center injection')
}
await writeFile(indexPath, indexHtml, 'utf8')

console.log('MOAP v'+release+' build completed successfully.')
console.log('Supabase URL: configured')
console.log('Supabase key: configured')
console.log('Honor details: included')
console.log('Directional precise matchup matrix: included')
console.log('Unique honor engine: included')
console.log('MOAP form center and S1-current career evaluation: included')
console.log('Single/continuous record center and expanded data leaderboard: included')
console.log('GOAT five-dimension fixed scoring: included')
console.log('Fixed GOAT model and data validation: included')
console.log('Achievement Center temporarily removed from deployed site; source retained in repository')
console.log('Core official honors remain in player profiles and league reports')

console.log('Monthly competition brief, immersive ambient background, centered record tables, season personal data, matchup detail page and current-season OVR: included')
