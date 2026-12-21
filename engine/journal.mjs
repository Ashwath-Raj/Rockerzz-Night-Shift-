import { FileOmegaDurableTaskJournalStore } from '@future-agi/omega-core'
import { sanitized } from './redact.mjs'

export class PrivateJournal extends FileOmegaDurableTaskJournalStore {
  save(input) {
    return super.save(sanitized(input))
  }
}
