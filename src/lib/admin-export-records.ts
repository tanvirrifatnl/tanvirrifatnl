import type { ExportCollectionSlug } from './admin-export-config'
import { formatExportHeader } from './admin-export'
import {
  BUYER_INTAKE_EXPORT_COLUMNS,
  mapBuyerIntakeRecord,
  type ExportColumnDefinition,
} from './buyer-intake-export'

const systemKeys = new Set([
  'id', 'createdAt', 'updatedAt', '_status', 'password', 'salt', 'hash',
  'resetPasswordToken', 'resetPasswordExpiration', 'loginAttempts', 'lockUntil',
])

function flatten(value: unknown, prefix = '', output: Record<string, unknown> = {}) {
  if (value === null || value === undefined || value instanceof Date || typeof value !== 'object') {
    if (prefix) output[prefix] = value
    return output
  }
  if (Array.isArray(value)) {
    output[prefix] = value
    return output
  }
  for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
    const path = prefix ? `${prefix}.${key}` : key
    if (child && typeof child === 'object' && !Array.isArray(child) && !(child instanceof Date)) {
      flatten(child, path, output)
    } else {
      output[path] = child
    }
  }
  return output
}

function genericColumns(records: Record<string, unknown>[]): ExportColumnDefinition[] {
  const keys = new Set(records.flatMap((record) => Object.keys(record)))
  const content = [...keys].filter((key) => !systemKeys.has(key)).sort()
  const system = [...keys].filter((key) => systemKeys.has(key))
  return [...content, ...system].map((key) => ({ key, header: formatExportHeader(key) }))
}

export function prepareExportRecords(
  collection: ExportCollectionSlug,
  records: Record<string, unknown>[],
): { columns: ExportColumnDefinition[]; records: Record<string, unknown>[] } {
  if (collection === 'buyer-intake-form-submissions') {
    return {
      columns: BUYER_INTAKE_EXPORT_COLUMNS,
      records: records.map((record) => mapBuyerIntakeRecord(record as never)),
    }
  }

  const flattened = records.map((record) => flatten(record))
  return { columns: genericColumns(flattened), records: flattened }
}
