const labels = {
  full_name: ['full name', 'name'],
  email: ['email address', 'email'],
  phone: ['phone number', 'phone', 'mobile'],
  emergency_contact: ['emergency contact'],
}

export function parseRegistration(text, formFields = []) {
  const source = [text, ...formFields.map((field) => `${field.name}: ${field.value}`)].join('\n')
  const fields = Object.fromEntries(Object.entries(labels).map(([key, candidates]) => [key, findValue(source, candidates)]))
  if (fields.email) fields.email = fields.email.match(/[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/)?.[0] || fields.email
  return { ...fields, reviewRequired: !fields.full_name || !fields.email, rawText: text }
}

function findValue(source, candidates) {
  for (const label of candidates) {
    const match = source.match(new RegExp(`${escapeRegExp(label)}\\s*[:\\-]?\\s*([^\\n|]{2,120})`, 'i'))
    if (match && !isAnotherLabel(match[1])) return match[1].trim()
  }
  return ''
}

function isAnotherLabel(value) {
  return /^(?:full name|date of birth|gender|contact number|email address|emergency contact|running experience|preferred distance|medical conditions|relationship to member)/i.test(value.trim())
}

function escapeRegExp(value) { return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') }
