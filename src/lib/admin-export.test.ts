import ExcelJS from 'exceljs'
import { describe, expect, it } from 'vitest'

import {
  collectExportColumns,
  createExportWorkbookBuffer,
  formatExportHeader,
  formatExportCellValue,
  getExportFilename,
} from './admin-export'

describe('admin export helpers', () => {
  it('formats primitive and empty values for Excel cells', () => {
    expect(formatExportCellValue('hello')).toBe('hello')
    expect(formatExportCellValue(42)).toBe(42)
    expect(formatExportCellValue(true)).toBe('Yes')
    expect(formatExportCellValue(false)).toBe('No')
    expect(formatExportCellValue(null)).toBe('')
    expect(formatExportCellValue(undefined)).toBe('')
  })

  it('formats date-like values as Excel dates', () => {
    expect(formatExportCellValue(new Date('2026-06-21T12:30:00.000Z'))).toBeInstanceOf(Date)
    expect(formatExportCellValue('2026-06-21T12:30:00.000Z')).toBeInstanceOf(Date)
  })

  it('escapes strings that Excel could treat as formulas', () => {
    expect(formatExportCellValue('=SUM(A1:A2)')).toBe("'=SUM(A1:A2)")
    expect(formatExportCellValue('+123')).toBe("'+123")
    expect(formatExportCellValue('-123')).toBe("'-123")
    expect(formatExportCellValue('@cmd')).toBe("'@cmd")
  })

  it('serializes nested objects and arrays as JSON strings', () => {
    expect(formatExportCellValue({ email: 'client@example.com', id: 12 })).toBe(
      '{"email":"client@example.com","id":12}',
    )
    expect(formatExportCellValue([{ id: 1 }, { id: 2 }])).toBe('[{"id":1},{"id":2}]')
  })

  it('formats technical keys as friendly headers', () => {
    expect(formatExportHeader('leadStatus')).toBe('Lead Status')
    expect(formatExportHeader('buyer-intake-form-submissions')).toBe('Buyer Intake Form Submissions')
    expect(formatExportHeader('_status')).toBe('Status')
  })

  it('puts content first and technical columns last', () => {
    expect(
      collectExportColumns([
        {
          email: 'client@example.com',
          id: 1,
          leadStatus: 'contacted',
          updatedAt: '2026-06-21T00:00:00.000Z',
        },
      ]).map((column) => column.key),
    ).toEqual(['email', 'leadStatus', 'id', 'updatedAt'])
    expect(
      collectExportColumns([{ id: 1, leadStatus: 'contacted' }]).map((column) => column.header),
    ).toEqual(['Lead Status', 'Id'])
  })

  it('creates a readable workbook buffer', async () => {
    const buffer = await createExportWorkbookBuffer({
      collection: 'clients',
      exportedAt: new Date('2026-06-21T00:00:00.000Z'),
      records: [
        {
          email: 'client@example.com',
          id: 1,
          leadStatus: 'contacted',
          profile: { budget: 500000 },
        },
      ],
    })

    const workbook = new ExcelJS.Workbook()
    await workbook.xlsx.load(buffer)
    const metadata = workbook.getWorksheet('Export Details')
    const worksheet = workbook.getWorksheet('Clients')

    expect(metadata?.getRow(2).values).toContain('Clients')
    expect(metadata?.getCell('B5').value).toBe(1)
    expect(worksheet?.getRow(1).values).toContain('Lead Status')
    expect(worksheet?.getRow(2).values).toContain('client@example.com')
    expect(worksheet?.getRow(2).values).toContain('{"budget":500000}')
    expect(worksheet?.views[0]).toMatchObject({ state: 'frozen', ySplit: 1 })
    expect(worksheet?.autoFilter).toBe('A1:D2')
  })

  it('creates a useful empty workbook', async () => {
    const buffer = await createExportWorkbookBuffer({
      collection: 'clients',
      exportedAt: new Date('2026-06-21T00:00:00.000Z'),
      records: [],
    })

    const workbook = new ExcelJS.Workbook()
    await workbook.xlsx.load(buffer)
    const metadata = workbook.getWorksheet('Export Details')
    const worksheet = workbook.getWorksheet('Clients')

    expect(metadata?.getCell('B5').value).toBe(0)
    expect(worksheet?.getRow(1).values).toContain('Id')
    expect(worksheet?.getRow(2).values).toContain('No records found for this export.')
  })

  it('generates dated xlsx filenames', () => {
    expect(getExportFilename('clients', new Date('2026-06-21T12:00:00.000Z'))).toBe(
      'clients-export-2026-06-21-12-00.xlsx',
    )
  })

  it('filters to requested columns when columns param is provided', async () => {
    const buffer = await createExportWorkbookBuffer({
      collection: 'clients',
      exportedAt: new Date('2026-06-21T00:00:00.000Z'),
      records: [
        { email: 'a@example.com', id: 1, leadStatus: 'contacted', name: 'Alice' },
        { email: 'b@example.com', id: 2, leadStatus: 'new', name: 'Bob' },
      ],
      columns: ['name', 'email'],
    })

    const workbook = new ExcelJS.Workbook()
    await workbook.xlsx.load(buffer)
    const worksheet = workbook.getWorksheet('Clients')

    const headers = (worksheet?.getRow(1).values as (string | undefined)[]).filter(Boolean)
    expect(headers).toEqual(['Name', 'Email'])
    expect(worksheet?.getRow(2).values as (string | undefined)[]).toContain('Alice')
    expect(worksheet?.getRow(2).values as (string | undefined)[]).toContain('a@example.com')
  })

  it('ignores unknown requested columns', async () => {
    const buffer = await createExportWorkbookBuffer({
      collection: 'clients',
      records: [{ email: 'a@example.com', id: 1 }],
      columns: ['email', 'nonexistent', 'also_missing'],
    })

    const workbook = new ExcelJS.Workbook()
    await workbook.xlsx.load(buffer)
    const worksheet = workbook.getWorksheet('Clients')

    const headers = (worksheet?.getRow(1).values as (string | undefined)[]).filter(Boolean)
    expect(headers).toEqual(['Email'])
  })

  it('fallback to all columns when no columns param is provided', async () => {
    const buffer = await createExportWorkbookBuffer({
      collection: 'clients',
      records: [{ email: 'a@example.com', id: 1, leadStatus: 'new' }],
    })

    const workbook = new ExcelJS.Workbook()
    await workbook.xlsx.load(buffer)
    const worksheet = workbook.getWorksheet('Clients')

    const headers = (worksheet?.getRow(1).values as (string | undefined)[]).filter(Boolean)
    expect(headers).toContain('Id')
    expect(headers).toContain('Email')
    expect(headers).toContain('Lead Status')
  })
})
