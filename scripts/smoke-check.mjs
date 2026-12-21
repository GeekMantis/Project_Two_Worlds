const url = process.env.DEPLOYMENT_URL

if (!url) {
  throw new Error('DEPLOYMENT_URL is required')
}

const response = await fetch(url)

if (!response.ok) {
  throw new Error(`Smoke check failed: ${response.status} ${response.statusText}`)
}

const html = await response.text()

if (!html.includes('Project Two Worlds')) {
  throw new Error('Smoke check failed: Project Two Worlds title was not found')
}

console.log(`Smoke check passed: ${url} (${response.status})`)
