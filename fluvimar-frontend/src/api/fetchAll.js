import api from './api'

const PAGE_SIZE = 200

export default async function fetchAll(url, params = {}) {
  const first = await api.get(url, { params: { ...params, page: 1, pageSize: PAGE_SIZE } })
  const data = first.data
  if (!data || !Array.isArray(data.items)) return data ?? []

  const totalPages = data.totalPages ?? 1
  if (totalPages <= 1) return data.items

  const rest = await Promise.all(
    Array.from({ length: totalPages - 1 }, (_, i) =>
      api.get(url, { params: { ...params, page: i + 2, pageSize: PAGE_SIZE } })
    )
  )
  return [data.items, ...rest.map(r => r.data.items ?? [])].flat()
}
