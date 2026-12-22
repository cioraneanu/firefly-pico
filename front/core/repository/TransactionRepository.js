import BaseRepository from '~/core/repository/BaseRepository'
import axios from 'axios'
import { get } from 'lodash-es'

export default class TransactionRepository extends BaseRepository {
  constructor() {
    super(`api/transactions`)
    this.searchTransaction = this.searchTransaction.bind(this)
  }

  // Any saved or deleted transaction can change an event's summary: the old event, the new one or both
  async insert(data) {
    return this.staleSummaries(await super.insert(data))
  }

  async update(id, data) {
    return this.staleSummaries(await super.update(id, data))
  }

  async delete(id) {
    return this.staleSummaries(await super.delete(id))
  }

  staleSummaries(response) {
    useEventStore().markSummariesStale()
    return response
  }

  // Changes only the tags, without rules or webhooks (a rule could add them right back). getTags gets each split, null leaves the transaction alone.
  // Firefly deletes the splits a PUT leaves out and lists can miss some, so start from the whole transaction.
  async updateTags(id, getTags) {
    const latest = get(await this.getOne(id), 'data')
    const transactions = (get(latest, 'attributes.transactions') ?? []).map((split) => ({ transaction_journal_id: split.transaction_journal_id, tags: getTags(split) }))
    if (!transactions.length || transactions.some(({ tags }) => !tags)) return null
    return await this.update(id, { apply_rules: false, fire_webhooks: false, group_title: latest.attributes.group_title, transactions })
  }

  async searchTransaction({ filters = [], page = 1, pageSize = 50, showLoading = true } = {}) {
    const appStore = useAppStore()
    const url = `${appStore.picoBackendURL}/api/search/transactions`
    let searchUrl = this.getUrlForRequest({ filters, page, pageSize, url })
    let response = await axios.get(searchUrl, { showLoading })
    return get(response, 'data', {})
  }

  async searchTransactionsTotal({ filters = [] } = {}) {
    const appStore = useAppStore()
    const url = `${appStore.picoBackendURL}/api/search/transactions/total`
    let searchUrl = this.getUrlForRequest({ filters, page: null, pageSize: null, url })
    // A failure (422 = more transactions match than the backend sums, or a timeout) is shown next to the total, not as an error toast
    return await axios.get(searchUrl, { showErrorToast: false })
  }
}
