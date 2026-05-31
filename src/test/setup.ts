import '@testing-library/jest-dom'
import { chromeMock } from './mocks/chrome'

Object.defineProperty(globalThis, 'chrome', {
  value: chromeMock,
  writable: true,
})
