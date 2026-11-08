import { httpClient } from '../api/httpClient'

// Drops empty values so the query string only carries real filters.
function clean(params = {}) {
  const out = {}
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') out[key] = value
  })
  return out
}

// PageResponse<AdminUserDTO>
export const listUsers = (params) => httpClient.get('/v1/admin/users', { params: clean(params) })

export const updateUserRole = (id, role) => httpClient.put(`/v1/admin/users/${id}/role`, { role })

export const updateUserStatus = (id, status) => httpClient.put(`/v1/admin/users/${id}/status`, { status })
