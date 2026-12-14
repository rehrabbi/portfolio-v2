export interface Contact {
  /** The scheduling link. Null until launch. */
  bookingUrl: string | null
}

export const contact: Contact = {
  bookingUrl: null,
}

/**
 * Where "Book a call" goes. A booking URL wins on every page; until then it points at the
 * contact section, which lives on the home page.
 */
export function bookingHref(onHome: boolean, url: string | null = contact.bookingUrl): string {
  return url ?? (onHome ? '#contact' : '/#contact')
}
