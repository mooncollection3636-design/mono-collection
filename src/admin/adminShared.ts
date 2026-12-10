import {
  StorageFullError,
} from '../shared/store/shopStore'
import type { Category, OrderStatus } from '../shared/types/product'

export const goAdmin = (path = '') => {
  window.location.hash = `/admin${path}`
}

export const orderStatuses: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Shipped',
  'Delivered',
  'Cancelled',
]

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-PK', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })

export const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString('en-PK', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })

export const allCategories: Category[] = [
  'Unstitched',
  'Stitched',
  'Jewellery',
  'Home accessories',
]

// Runs a store change and reports a full-storage error instead of crashing.
export function safely(change: () => void) {
  try {
    change()
    return true
  } catch (error) {
    window.alert(
      error instanceof StorageFullError ? error.message : 'That change could not be saved.',
    )
    return false
  }
}
