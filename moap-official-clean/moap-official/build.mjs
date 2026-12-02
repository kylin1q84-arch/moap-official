import { copyFile, cp, mkdir, readFile, rm, stat, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { RELEASE_VERSION } from './release.js'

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
  'analytics-engine.js',
  'monthly-honor-engine.js',
  'monthly-honor-archive.js',
  'records-engine.js',
  'goat-engine-v3.js',
  'goat-production.js',
  'monthly-brief.js',
  'data-validation.js',
  'cloud-read.js',
  'release.js',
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

// Keep the corrected venue in the main application.
// The Achievement Center is temporarily disabled in production; source is retained.
const appPath = join(outputDir, 'app.js')
let appSource = await readFile(appPath, 'utf8')
const oldCorrectionImport = '"./source-data-corrections.js"'
if (!appSource.includes(oldCorrectionImport)) {
  throw new Error('MOAP build failed: source correction import missing in app.js')
}
appSource = appSource.replace(oldCorrectionImport, '"./source-data-corrections.js?v=2026-10-26-moap0077-venue"')
await writeFile(appPath, appSource, 'utf8')

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.VITE_SUPABASE_URL || ''
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_PUBLISHABLE_KEY || ''

if (!supabaseUrl) throw new Error('MOAP build failed: NEXT_PUBLIC_SUPABASE_URL is missing in Vercel Environment Variables.')
if (!supabaseKey) throw new Error('MOAP build failed: NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY is missing in Vercel Environment Variables.')
// Refuse privileged keys in a public browser bundle.
let publicKeyValid=supabaseKey.startsWith('sb_publishable_')
if(!publicKeyValid){
  try {const claims=JSON.parse(Buffer.from(supabaseKey.split('.')[1],'base64url').toString('utf8'));publicKeyValid=claims.role==='anon'} catch {}
}
if(!publicKeyValid)throw new Error('MOAP build failed: browser key must be publishable or legacy anon, never service_role or secret')
const entryWriteVerified=process.env.VERCEL_ENV==='production'&&process.env.MOAP_ENTRY_WRITE_VERIFIED==='true'

await writeFile(
  join(outputDir, 'config.js'),
  `export const MOAP_CONFIG = ${JSON.stringify({ supabaseUrl, supabaseKey, entryWriteVerified })};\n`,
  'utf8'
)

const indexPath = join(outputDir, 'index.html')
let indexHtml = await readFile(indexPath, 'utf8')
const pkg=JSON.parse(await readFile(join(projectRoot,'package.json'),'utf8'))
if(pkg.version!==RELEASE_VERSION||!indexHtml.includes('/app.js?v='+RELEASE_VERSION)||!indexHtml.includes('/style.css?v='+RELEASE_VERSION)||!indexHtml.includes('MOAP v'+RELEASE_VERSION))throw new Error('MOAP build failed: inconsistent release versions')
// The retired runtime formerly injected the sidebar, mobile navigation,
// standalone page, and Personal Center link. They must not be bootstrapped.
if (indexHtml.includes('/achievements-runtime.js') || indexHtml.includes('/achievements.css')) {
  throw new Error('MOAP build failed: unexpected Achievement Center injection')
}
await writeFile(indexPath, indexHtml, 'utf8')

console.log('MOAP v'+RELEASE_VERSION+' build completed successfully.')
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
