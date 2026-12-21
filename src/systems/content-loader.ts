export type ContentValidator<T> = (value: unknown) => value is T

export async function loadJsonContent<T>(
  url: string,
  validate: ContentValidator<T>,
): Promise<T> {
  const response = await fetch(url)

  if (!response.ok) {
    throw new Error(`Failed to load content: ${url} (${response.status})`)
  }

  const value: unknown = await response.json()

  if (!validate(value)) {
    throw new Error(`Invalid content: ${url}`)
  }

  return value
}
