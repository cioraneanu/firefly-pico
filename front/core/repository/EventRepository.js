import axios from 'axios'
import BaseRepository from '~/core/repository/BaseRepository'

// Events are saved as tags (TagRepository), only their summary has its own endpoint
export default class EventRepository extends BaseRepository {
  constructor() {
    super('api/events')
  }

  // Reads the whole history of the event, so it can take longer than a usual request. The pages show their own error
  async getSummary(id) {
    return await axios.get(`${this.getUrl()}/${id}/summary`, { showLoading: false, showErrorToast: false, timeout: 60000 })
  }
}
