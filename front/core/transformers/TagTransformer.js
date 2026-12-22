import { get } from 'lodash-es'
import ApiTransformer from '~/core/transformers/ApiTransformer'
import Icon from '~/core/models/Icon.js'

export default class TagTransformer extends ApiTransformer {
  static transformFromApi(item) {
    if (!item) {
      return null
    }

    item.attributes.date = DateUtils.stringToDate(get(item, 'attributes.date'))
    item.attributes.event_start_date = DateUtils.autoToDate(get(item, 'attributes.event_start_date'))
    item.attributes.icon = Icon.getIcon(get(item, 'attributes.icon'))
    return item
  }

  static transformToApi(item) {
    if (!item) {
      return null
    }

    return {
      tag: get(item, 'attributes.tag'),
      description: get(item, 'attributes.description'),
      date: DateUtils.dateToString(get(item, 'attributes.date')),
      // null and not undefined: a missing key keeps the stored parent
      parent_id: get(item, 'attributes.parentTag.id') ?? null,
      icon: get(item, 'attributes.icon.icon', null),
      is_todo: get(item, 'attributes.is_todo', false),
      ...(get(item, 'attributes.is_event') ? this.eventToApi(item) : {}),
    }
  }

  // Only sent for events, so saving a tag from outdated local data never clears the event it became on another device
  static eventToApi(item) {
    return {
      is_event: true,
      event_start_date: DateUtils.dateToString(get(item, 'attributes.event_start_date')),
      event_budget: get(item, 'attributes.event_budget') || null,
      event_currency_id: get(item, 'attributes.event_currency_id') ?? null,
      event_participants: get(item, 'attributes.event_participants') || null,
      event_completed_at: get(item, 'attributes.event_completed_at') ?? null,
    }
  }
}
