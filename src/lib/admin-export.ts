import ExcelJS from 'exceljs'

import type { ExportCollectionSlug } from './admin-export-config'
import type { ExportColumnDefinition } from './buyer-intake-export'

type ExportRecord = Record<string, unknown>
type ExportCellValue = Date | number | string

const statusColumns = [
  '_status',
  'status',
  'listingStatus',
  'leadStatus',
  'todoStatus',
  'submissionStatus',
]
const systemColumns = ['id', 'createdAt', 'updatedAt']

const formulaPrefixPattern = /^[=+\-@]/
const isoDatePattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/
const minColumnWidth = 12
const maxColumnWidth = 64

function createJSONReplacer() {
  const seen = new WeakSet<object>()

  return (_key: string, value: unknown) => {
    if (value instanceof Date) return value.toISOString()
    if (typeof value !== 'object' || value === null) return value
    if (seen.has(value)) return '[Circular]'
    seen.add(value)
    return value
  }
}

export function formatExportHeader(key: string) {
  return key
    .replace(/^_/, '')
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w/g, (character) => character.toUpperCase())
}

function isDateLikeString(value: string) {
  if (!isoDatePattern.test(value)) return false
  const timestamp = Date.parse(value)
  return Number.isFinite(timestamp)
}

function escapeFormulaString(value: string) {
  return formulaPrefixPattern.test(value) ? `'${value}` : value
}

export function formatExportCellValue(value: unknown) {
  if (value === null || value === undefined) return ''
  if (value instanceof Date) return value

  if (typeof value === 'number') {
    return value
  }

  if (typeof value === 'boolean') return value ? 'Yes' : 'No'

  if (typeof value === 'string') {
    if (isDateLikeString(value)) return new Date(value)
    return escapeFormulaString(value)
  }

  if (value instanceof Uint8Array || value instanceof ArrayBuffer) {
    return '[Binary data]'
  }

  if (typeof value === 'object') {
    return escapeFormulaString(JSON.stringify(value, createJSONReplacer()))
  }

  return escapeFormulaString(String(value))
}

export function getExportFilename(collection: ExportCollectionSlug, exportedAt = new Date()) {
  const timestamp = exportedAt.toISOString().slice(0, 16).replace('T', '-').replace(':', '-')
  return `${collection}-export-${timestamp}.xlsx`
}

export function collectExportColumns(records: ExportRecord[]) {
  const columns = new Set<string>()

  for (const record of records) {
    for (const key of Object.keys(record)) {
      columns.add(key)
    }
  }

  const statuses = statusColumns.filter((column) => columns.delete(column))
  const system = systemColumns.filter((column) => columns.delete(column))
  return [...columns, ...statuses, ...system].map((column) => ({
    header: formatExportHeader(column),
    key: column,
    width: Math.min(Math.max(formatExportHeader(column).length + 4, 14), 42),
  }))
}

function formatSheetName(collection: ExportCollectionSlug) {
  return formatExportHeader(collection).slice(0, 31)
}

function addMetadataSheet({
  collection,
  exportedAt,
  recordCount,
  workbook,
}: {
  collection: ExportCollectionSlug
  exportedAt: Date
  recordCount: number
  workbook: ExcelJS.Workbook
}) {
  const metadata = workbook.addWorksheet('Export Details')
  metadata.columns = [
    { header: 'Field', key: 'field', width: 24 },
    { header: 'Value', key: 'value', width: 48 },
  ]
  metadata.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } }
  metadata.getRow(1).fill = {
    fgColor: { argb: 'FF1F2937' },
    pattern: 'solid',
    type: 'pattern',
  }
  metadata.addRows([
    { field: 'Collection', value: formatExportHeader(collection) },
    { field: 'Collection Slug', value: collection },
    { field: 'Exported At', value: exportedAt },
    { field: 'Total Rows', value: recordCount },
    { field: 'Source', value: 'Tanvir Rifat Realtor Payload Admin' },
  ])
  metadata.getCell('B4').numFmt = 'yyyy-mm-dd hh:mm'
}

function styleWorksheet(worksheet: ExcelJS.Worksheet) {
  const header = worksheet.getRow(1)
  header.font = { bold: true, color: { argb: 'FFFFFFFF' } }
  header.fill = {
    fgColor: { argb: 'FF2563EB' },
    pattern: 'solid',
    type: 'pattern',
  }
  header.alignment = { vertical: 'middle' }
  worksheet.views = [{ state: 'frozen', ySplit: 1 }]
  worksheet.autoFilter = {
    from: { column: 1, row: 1 },
    to: { column: Math.max(worksheet.columnCount, 1), row: Math.max(worksheet.rowCount, 1) },
  }
}

function resizeColumns(worksheet: ExcelJS.Worksheet) {
  worksheet.columns.forEach((column) => {
    const headerLength = String(column.header ?? '').length
    let maxLength = headerLength

    if (column.eachCell) {
      column.eachCell({ includeEmpty: true }, (cell) => {
        const value = cell.value instanceof Date ? cell.value.toISOString() : cell.value
        maxLength = Math.max(maxLength, String(value ?? '').length)
      })
    }

    column.width = Math.min(Math.max(maxLength + 2, minColumnWidth), maxColumnWidth)
  })
}

function applyDateFormats(worksheet: ExcelJS.Worksheet) {
  worksheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return

    row.eachCell((cell) => {
      if (cell.value instanceof Date) {
        cell.numFmt = 'yyyy-mm-dd hh:mm'
      }
    })
  })
}

export async function createExportWorkbookBuffer({
  collection,
  exportedAt = new Date(),
  records,
  columns: requestedColumns,
  columnDefinitions,
}: {
  collection: ExportCollectionSlug
  exportedAt?: Date
  records: ExportRecord[]
  columns?: string[]
  columnDefinitions?: ExportColumnDefinition[]
}) {
  const workbook = new ExcelJS.Workbook()
  workbook.creator = 'Tanvir Rifat Realtor Admin'
  workbook.created = exportedAt
  workbook.modified = exportedAt

  addMetadataSheet({ collection, exportedAt, recordCount: records.length, workbook })

  const worksheet = workbook.addWorksheet(formatSheetName(collection))
  let columns = columnDefinitions?.map((column) => ({
    ...column,
    width: column.width ?? Math.min(Math.max(column.header.length + 4, 14), 42),
  })) ?? collectExportColumns(records)

  if (requestedColumns && requestedColumns.length > 0) {
    const availableKeys = new Set(columns.map((col) => col.key))
    columns = requestedColumns
      .filter((key) => availableKeys.has(key))
      .map((key) => ({
        header: formatExportHeader(key),
        key,
        width: Math.min(Math.max(formatExportHeader(key).length + 4, 14), 42),
      }))
  }

  worksheet.columns = columns.length ? columns : [{ header: 'Id', key: 'id', width: 14 }]

  if (records.length === 0) {
    worksheet.addRow({ id: 'No records found for this export.' })
  } else {
    for (const record of records) {
      const row: Record<string, ExportCellValue> = {}

      for (const column of worksheet.columns) {
        if (!column.key) continue
        row[column.key] = formatExportCellValue(record[column.key])
      }

      worksheet.addRow(row)
    }
  }

  styleWorksheet(worksheet)
  applyDateFormats(worksheet)
  resizeColumns(worksheet)

  return workbook.xlsx.writeBuffer()
}
