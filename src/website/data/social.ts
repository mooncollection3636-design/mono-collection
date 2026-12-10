// The shop's social accounts.
export const instagramHandle = 'moon_collection3636'
export const instagramUrl = `https://www.instagram.com/${instagramHandle}/`

// The shop's WhatsApp, as written in Pakistan and in the international form
// wa.me links need (0345… becomes 92345…).
export const whatsappNumber = '0345 4363662'
export const whatsappUrl = (message: string) =>
  `https://wa.me/923454363662?text=${encodeURIComponent(message)}`
