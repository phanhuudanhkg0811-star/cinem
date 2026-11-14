import { httpClient } from '../api/httpClient'

// Drops empty values so the query string only carries real filters.
function clean(params = {}) {
  const out = {}
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') out[key] = value
  })
  return out
}

// ---- admin ----
export const getDashboard = ({ from, to } = {}) =>
  httpClient.get('/v1/admin/analytics/dashboard', { params: clean({ from, to }) })
