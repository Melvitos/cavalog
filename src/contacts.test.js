import test from 'node:test'
import assert from 'node:assert/strict'
import { normaliserTelephone, verifierListeContacts } from './contacts.js'

test('prépare les numéros pour le téléphone sans accepter de caractères non téléphoniques', () => {
  assert.equal(normaliserTelephone('+33 (0)6 12.34-56-78'), '+330612345678')
  assert.equal(normaliserTelephone('06 12 34 56 78'), '0612345678')
  for (const valeur of ['', '---', '06+123', '06#123', 'tel:123']) {
    assert.equal(normaliserTelephone(valeur), '')
  }
})

test('valide les contacts individuels sans confondre leurs identifiants', () => {
  const contact = { id: 'a', nom: 'Vétérinaire', telephone: '06 12 34 56 78' }
  assert.equal(verifierListeContacts([contact]), true)
  assert.equal(verifierListeContacts([contact, contact]), false)
  assert.equal(verifierListeContacts([{ ...contact, telephone: 123 }]), false)
  assert.equal(verifierListeContacts({}), false)
})
