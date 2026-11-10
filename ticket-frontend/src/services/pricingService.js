import { httpClient } from '../api/httpClient'

export const getRules = () => httpClient.get('/v1/pricing/rules')
export const createRule = (body) => httpClient.post('/v1/pricing/rules', body)
export const updateRule = (id, body) => httpClient.put(`/v1/pricing/rules/${id}`, body)
export const setRuleStatus = (id, active) => httpClient.patch(`/v1/pricing/rules/${id}/status`, { active })
export const previewRule = (body, excludeId) =>
  httpClient.post('/v1/pricing/rules/preview', body, { params: excludeId ? { excludeId } : undefined })
export const getBaseMatrix = () => httpClient.get('/v1/pricing/base-matrix')
export const saveBaseMatrix = (cells) => httpClient.put('/v1/pricing/base-matrix', { cells })
export const estimatePrice = (body) => httpClient.post('/v1/pricing/estimate', body)
