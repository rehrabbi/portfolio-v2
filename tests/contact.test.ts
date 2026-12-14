import { describe, expect, test } from 'vitest'
import { bookingHref, contact } from '../src/data/contact'

describe('bookingHref', () => {
  test('points at the contact section on the home page until launch', () => {
    expect(contact.bookingUrl).toBeNull()
    expect(bookingHref(true)).toBe('#contact')
  })

  test('points at the home page contact section from other pages', () => {
    expect(bookingHref(false)).toBe('/#contact')
  })

  test('a booking URL wins on every page', () => {
    const url = 'https://cal.example/rabbyte'
    expect(bookingHref(true, url)).toBe(url)
    expect(bookingHref(false, url)).toBe(url)
  })
})
