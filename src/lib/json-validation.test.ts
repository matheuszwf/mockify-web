import { describe, expect, it } from 'vitest'
import { validateJsonBody } from './json-validation'

describe('validateJsonBody', () => {
  it('returns null for valid JSON', () => {
    expect(validateJsonBody('{"a":1}', 'application/json')).toBeNull()
    expect(validateJsonBody('[1, 2, 3]', 'application/json')).toBeNull()
  })

  it('returns null for empty or whitespace-only bodies', () => {
    expect(validateJsonBody('', 'application/json')).toBeNull()
    expect(validateJsonBody('   ', 'application/json')).toBeNull()
    expect(validateJsonBody('\n\t ', 'application/json')).toBeNull()
  })

  it('returns a message for invalid JSON', () => {
    const err = validateJsonBody('{ a: }', 'application/json')
    expect(typeof err).toBe('string')
    expect(err).toMatch(/invalid json/i)
  })

  it('skips validation for non-JSON content types', () => {
    expect(validateJsonBody('{ not json', 'text/plain')).toBeNull()
    expect(validateJsonBody('<xml>', 'application/xml')).toBeNull()
  })

  it('validates application/json with a charset parameter', () => {
    expect(validateJsonBody('{ bad', 'application/json; charset=utf-8')).toBeTruthy()
    expect(validateJsonBody('{"ok":true}', 'application/json; charset=utf-8')).toBeNull()
  })

  it('is case-insensitive on the content type', () => {
    expect(validateJsonBody('{ bad', 'Application/JSON')).toBeTruthy()
  })
})
