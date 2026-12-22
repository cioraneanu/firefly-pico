import { get } from 'lodash-es'
import Tag from '~/core/models/Tag'

// An event is a tag with is_event and some extra details (dates, budget, people)
export default class Event extends Tag {
  getEmpty() {
    return {
      attributes: {
        tag: '',
        icon: null,
        parentTag: null,
        description: null,
        date: null,
        is_todo: false,
        is_event: true,
        event_start_date: null,
        event_budget: null,
        event_currency_id: get(useCurrencyStore().defaultCurrency, 'id') ?? null,
        event_participants: null,
        event_completed_at: null,
      },
    }
  }

  static getCurrency(event) {
    const { currencyDictionary, defaultCurrency } = useCurrencyStore()
    return currencyDictionary[get(event, 'attributes.event_currency_id')] ?? defaultCurrency
  }
}
