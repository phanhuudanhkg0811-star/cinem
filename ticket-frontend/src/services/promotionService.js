import { httpClient } from '../api/httpClient'

export const listPromotions = ({ status, search, channel } = {}) =>
  httpClient.get('/v1/admin/promotions', {
    params: {
      ...(status ? { status } : {}),
      ...(search ? { search } : {}),
      ...(channel ? { channel } : {})
    }
  })

export const createPromotion = (body) =>
  httpClient.post('/v1/admin/promotions', body)

export const updatePromotion = (id, body) =>
  httpClient.put(`/v1/admin/promotions/${id}`, body)

export const deactivatePromotion = (id, reason) =>
  httpClient.patch(`/v1/admin/promotions/${id}/deactivate`, { reason })

export const activatePromotion = (id) =>
  httpClient.patch(`/v1/admin/promotions/${id}/activate`)

export const getLandingPromotions = async () => {
  try {
    const response = await httpClient.get('/v1/promotions/landing')
    return response.data?.data || []
  } catch {
    return []
  }
}

