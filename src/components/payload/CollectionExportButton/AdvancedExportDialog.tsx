'use client'

import * as Dialog from '@radix-ui/react-dialog'
import * as RadioGroup from '@radix-ui/react-radio-group'
import * as Select from '@radix-ui/react-select'
import { Button, DatePicker } from '@payloadcms/ui'
import { useListQuery, useSelection, useTableColumns } from '@payloadcms/ui'
import { useCallback, useState } from 'react'

type ExportScope = 'all' | 'filtered' | 'selected'
type SortOption = 'table' | '-updatedAt' | 'updatedAt' | '-createdAt' | 'createdAt'

const SORT_LABELS: Record<SortOption, string> = {
  table: 'Table sort',
  '-updatedAt': 'Newest updated',
  updatedAt: 'Oldest updated',
  '-createdAt': 'Newest created',
  createdAt: 'Oldest created',
}

const radioItem: React.CSSProperties = {
  width: 20,
  height: 20,
  borderRadius: '50%',
  border: '2px solid var(--input-border)',
  background: 'var(--input-bg)',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  cursor: 'pointer',
  padding: 0,
  boxShadow: 'var(--shadow-sm)',
  transition: 'var(--transition-fast)',
}

const radioIndicator: React.CSSProperties = {
  width: 9,
  height: 9,
  borderRadius: '50%',
  background: 'transparent',
}

export default function AdvancedExportDialog({
  collectionSlug,
  open,
  onOpenChange,
}: {
  collectionSlug: string
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const selection = useSelection()
  const listQuery = useListQuery()
  const tableColumns = useTableColumns()

  const [scope, setScope] = useState<ExportScope>('all')
  const [dateField, setDateField] = useState<'updatedAt' | 'createdAt'>('updatedAt')
  const [dateFrom, setDateFrom] = useState<Date | undefined>(undefined)
  const [dateTo, setDateTo] = useState<Date | undefined>(undefined)
  const [sortOption, setSortOption] = useState<SortOption>('table')
  const [columnMode, setColumnMode] = useState<'all' | 'visible'>('all')

  const selectedCount = selection?.count ?? 0
  const selectAllStatus = selection?.selectAll

  const buildExportUrl = useCallback(() => {
    const selectedIDs = selection?.selectedIDs ?? []
    const currentWhere = listQuery?.query?.where
    const visibleColumns = tableColumns?.columns ?? []
    const params = new URLSearchParams()

    if (scope === 'selected' && selectedCount > 0) {
      if (selectAllStatus === 'allAvailable') {
        if (currentWhere && Object.keys(currentWhere).length > 0) {
          params.set('where', JSON.stringify(currentWhere))
        }
      } else {
        params.set('ids', selectedIDs.join(','))
      }
    } else if (scope === 'filtered') {
      if (currentWhere && Object.keys(currentWhere).length > 0) {
        params.set('where', JSON.stringify(currentWhere))
      }
    }

    const fmt = (d: Date) => {
      const y = d.getFullYear()
      const m = String(d.getMonth() + 1).padStart(2, '0')
      const day = String(d.getDate()).padStart(2, '0')
      return `${y}-${m}-${day}`
    }
    if (dateFrom || dateTo) {
      params.set('dateField', dateField)
      if (dateFrom) params.set('dateFrom', fmt(dateFrom))
      if (dateTo) params.set('dateTo', fmt(dateTo))
    }

    if (sortOption !== 'table') {
      params.set('sort', sortOption)
    }

    if (columnMode === 'visible' && visibleColumns.length > 0) {
      const fieldNames = (
        visibleColumns as { accessor?: string }[]
      )
        .map((col) => col.accessor)
        .filter((name): name is string => Boolean(name))
      if (fieldNames.length > 0) {
        params.set('columns', fieldNames.join(','))
      }
    }

    const qs = params.toString()
    return `/api/admin/export/${encodeURIComponent(collectionSlug)}${qs ? `?${qs}` : ''}`
  }, [
    scope,
    selectedCount,
    selectAllStatus,
    selection,
    listQuery,
    tableColumns,
    dateField,
    dateFrom,
    dateTo,
    sortOption,
    columnMode,
    collectionSlug,
  ])

  const handleExport = useCallback(() => {
    const url = buildExportUrl()
    window.location.href = url
  }, [buildExportUrl])

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay
          style={{
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            position: 'fixed',
            inset: 0,
            zIndex: 50,
          }}
        />
        <Dialog.Content
          style={{
            position: 'fixed',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            zIndex: 51,
            width: '90vw',
            maxWidth: 520,
            maxHeight: '85vh',
            display: 'flex',
            flexDirection: 'column',
            background: 'var(--bg-primary)',
            borderRadius: 'var(--radius-lg)',
            padding: 'var(--spacing-lg)',
            boxShadow: 'var(--shadow-2xl)',
            fontFamily: '-apple-system, BlinkMacSystemFont, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif',
            color: 'var(--input-text)',
          }}
        >
          <Dialog.Title
            style={{
              margin: 0,
              marginBottom: 'var(--spacing-lg)',
              fontSize: 18,
              fontWeight: 700,
              color: 'var(--input-text)',
            }}
          >
            Advanced Excel Export
          </Dialog.Title>

          <div style={{ flex: 1, overflowY: 'auto', minHeight: 0, display: 'flex', flexDirection: 'column', gap: 'var(--spacing-lg)' }}>
            {/* Scope */}
            <fieldset style={{ border: 'none', padding: 0, margin: 0 }}>
              <legend
                style={{
                  fontSize: 13,
                  fontWeight: 600,
                  marginBottom: 'var(--spacing-sm)',
                  color: 'var(--input-muted)',
                  textTransform: 'uppercase',
                  letterSpacing: 0,
                }}
              >
                Scope
              </legend>
              <RadioGroup.Root
                value={scope}
                onValueChange={(v) => setScope(v as ExportScope)}
                style={{ display: 'flex', gap: 12 }}
              >
                {(['all', 'filtered', 'selected'] as ExportScope[]).map((value) => {
                  const disabled = value === 'selected' && selectedCount === 0
                  return (
                    <label
                      key={value}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        fontSize: 13,
                        fontWeight: 500,
                        cursor: disabled ? 'not-allowed' : 'pointer',
                        opacity: disabled ? 0.5 : 1,
                        color: 'var(--input-text)',
                      }}
                    >
                      <RadioGroup.Item
                        value={value}
                        disabled={disabled}
                        className="adv-export-radio"
                        style={radioItem}
                      >
                        <RadioGroup.Indicator className="adv-export-radio-indicator" style={radioIndicator} />
                      </RadioGroup.Item>
                      {value === 'all' && 'All records'}
                      {value === 'filtered' && 'Current filtered view'}
                      {value === 'selected' && `Selected rows (${selectedCount})`}
                    </label>
                  )
                })}
              </RadioGroup.Root>
            </fieldset>

            {/* Date Range */}
            <fieldset style={{ border: 'none', padding: 0, margin: 0 }}>
              <legend
                style={{
                  fontSize: 13,
                  fontWeight: 600,
                  marginBottom: 'var(--spacing-sm)',
                  color: 'var(--input-muted)',
                  textTransform: 'uppercase',
                  letterSpacing: 0,
                }}
              >
                Date Range
              </legend>
              <RadioGroup.Root
                value={dateField}
                onValueChange={(v) => setDateField(v as 'updatedAt' | 'createdAt')}
                style={{ display: 'flex', gap: 8, marginBottom: 'var(--spacing-sm)' }}
              >
                {(['updatedAt', 'createdAt'] as const).map((field) => (
                  <label
                    key={field}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      fontSize: 13,
                      fontWeight: 500,
                      cursor: 'pointer',
                      color: 'var(--input-text)',
                    }}
                  >
                    <RadioGroup.Item value={field} className="adv-export-radio" style={radioItem}>
                      <RadioGroup.Indicator className="adv-export-radio-indicator" style={radioIndicator} />
                    </RadioGroup.Item>
                    {field === 'updatedAt' ? 'Updated At' : 'Created At'}
                  </label>
                ))}
              </RadioGroup.Root>
              <div style={{ display: 'flex', gap: 'var(--spacing-sm)' }}>
                <div style={{ flex: 1 }}>
                  <label
                    style={{
                      fontSize: 12,
                      display: 'block',
                      marginBottom: 4,
                      color: 'var(--input-muted)',
                      fontWeight: 600,
                    }}
                  >
                    From
                  </label>
                  <DatePicker
                    value={dateFrom}
                    onChange={(d) => setDateFrom(d)}
                    pickerAppearance="dayOnly"
                    placeholder="Start date"
                  />
                </div>
                <div style={{ flex: 1 }}>
                  <label
                    style={{
                      fontSize: 12,
                      display: 'block',
                      marginBottom: 4,
                      color: 'var(--input-muted)',
                      fontWeight: 600,
                    }}
                  >
                    To
                  </label>
                  <DatePicker
                    value={dateTo}
                    onChange={(d) => setDateTo(d)}
                    pickerAppearance="dayOnly"
                    placeholder="End date"
                  />
                </div>
              </div>
            </fieldset>

            {/* Sort */}
            <fieldset style={{ border: 'none', padding: 0, margin: 0 }}>
              <legend
                style={{
                  fontSize: 13,
                  fontWeight: 600,
                  marginBottom: 'var(--spacing-sm)',
                  color: 'var(--input-muted)',
                  textTransform: 'uppercase',
                  letterSpacing: 0,
                }}
              >
                Sort
              </legend>
              <Select.Root
                value={sortOption}
                onValueChange={(v) => setSortOption(v as SortOption)}
              >
                <Select.Trigger
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    width: '100%',
                    padding: '10px 12px',
                    fontSize: 14,
                    fontWeight: 500,
                    border: '1px solid var(--input-border)',
                    borderRadius: 'var(--radius-md)',
                    background: 'var(--input-bg)',
                    color: 'var(--input-text)',
                    cursor: 'pointer',
                    gap: 8,
                    boxShadow: 'var(--shadow-sm)',
                    transition: 'var(--transition-fast)',
                  }}
                >
                  <Select.Value />
                  <Select.Icon>
                    <svg
                      width="12"
                      height="12"
                      viewBox="0 0 12 12"
                      fill="none"
                      aria-hidden="true"
                    >
                      <path
                        d="M3 5L6 8L9 5"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </Select.Icon>
                </Select.Trigger>
                <Select.Portal>
                  <Select.Content
                    style={{
                      background: 'var(--bg-primary)',
                      border: '1px solid var(--input-border)',
                      borderRadius: 'var(--radius-md)',
                      boxShadow: 'var(--shadow-xl)',
                      overflow: 'hidden',
                      zIndex: 52,
                    }}
                  >
                    <Select.Viewport style={{ padding: 6 }}>
                      {(Object.keys(SORT_LABELS) as SortOption[]).map((key) => (
                        <Select.Item
                          key={key}
                          value={key}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 8,
                            padding: '10px 12px',
                            fontSize: 14,
                            fontWeight: 500,
                            cursor: 'pointer',
                            borderRadius: 'var(--radius-sm)',
                            outline: 'none',
                            color: 'var(--input-text)',
                            transition: 'var(--transition-fast)',
                          }}
                        >
                          <Select.ItemIndicator
                            style={{
                              width: 8,
                              height: 8,
                              borderRadius: '50%',
                              background: 'var(--primary)',
                              flexShrink: 0,
                            }}
                          />
                          <Select.ItemText>{SORT_LABELS[key]}</Select.ItemText>
                        </Select.Item>
                      ))}
                    </Select.Viewport>
                  </Select.Content>
                </Select.Portal>
              </Select.Root>
            </fieldset>

            {/* Columns */}
            <fieldset style={{ border: 'none', padding: 0, margin: 0 }}>
              <legend
                style={{
                  fontSize: 13,
                  fontWeight: 600,
                  marginBottom: 'var(--spacing-sm)',
                  color: 'var(--input-muted)',
                  textTransform: 'uppercase',
                  letterSpacing: 0,
                }}
              >
                Columns
              </legend>
              <RadioGroup.Root
                value={columnMode}
                onValueChange={(v) => setColumnMode(v as 'all' | 'visible')}
                style={{ display: 'flex', gap: 12 }}
              >
                {[
                  { value: 'all', label: 'All exportable fields' },
                  { value: 'visible', label: 'Visible table columns' },
                ].map(({ value, label }) => (
                  <label
                    key={value}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      fontSize: 13,
                      fontWeight: 500,
                      cursor: 'pointer',
                      color: 'var(--input-text)',
                    }}
                  >
                    <RadioGroup.Item value={value} className="adv-export-radio" style={radioItem}>
                      <RadioGroup.Indicator className="adv-export-radio-indicator" style={radioIndicator} />
                    </RadioGroup.Item>
                    {label}
                  </label>
                ))}
              </RadioGroup.Root>
            </fieldset>
          </div>

          {/* Actions */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'flex-end',
              gap: 'var(--spacing-sm)',
              paddingTop: 'var(--spacing-md)',
              marginTop: 'var(--spacing-lg)',
              borderTop: '1px solid var(--input-border)',
            }}
          >
            <Button buttonStyle="secondary" size="small" margin={false} onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button buttonStyle="primary" size="small" margin={false} onClick={handleExport}>
              Export
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
