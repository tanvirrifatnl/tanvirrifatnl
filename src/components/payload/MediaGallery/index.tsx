'use client'

import { useField, Button, Dropzone, useConfig, useListDrawer } from '@payloadcms/ui'
import { requests } from '@payloadcms/ui/shared'
import React, { useCallback, useRef, useState, useEffect, useMemo } from 'react'
import styles from './index.module.css'
import { formatAdminURL } from 'payload/shared'
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import { SortableContext, useSortable, rectSortingStrategy, arrayMove } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'

type MediaItem = {
  _key: string
  media: string | number
  isThumbnail: boolean
  displayOrder: number
}

type MediaDoc = {
  id: number
  url?: string
  thumbnailURL?: string
  filename?: string
  mimeType?: string
  alt?: string
  sizes?: {
    thumbnail?: { url?: string }
  }
}

const allowedImageTypes = new Set(['image/jpeg', 'image/png', 'image/webp'])

function SortableCard({
  item,
  onRemove,
  onSetThumbnail,
}: {
  item: MediaItem
  onRemove: () => void
  onSetThumbnail: () => void
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: item._key,
  })

  const [media, setMedia] = useState<MediaDoc | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    const timeout = window.setTimeout(() => {
      setLoading(true)
      fetch(`/api/media/${item.media}`)
        .then((res) => res.json())
        .then((data) => {
          if (cancelled) return
          setMedia(data.doc || data)
          setLoading(false)
        })
        .catch(() => {
          if (!cancelled) setLoading(false)
        })
    }, 0)

    return () => {
      cancelled = true
      window.clearTimeout(timeout)
    }
  }, [item.media])

  const imgSrc = media?.sizes?.thumbnail?.url || media?.url

  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.5 : 1,
      }}
    >
      <div className={`${styles.card} ${item.isThumbnail ? styles.cardThumbnail : ''}`}>
        <div {...attributes} {...listeners} className={styles.cardDragArea}>
          {imgSrc ? (
            <img src={imgSrc} alt="" className={styles.cardImage} />
          ) : (
            <div className={styles.cardPlaceholder}>{loading ? 'Loading...' : 'No preview'}</div>
          )}
        </div>
        <div className={styles.cardControls}>
          <button
            type="button"
            onClick={onSetThumbnail}
            title={item.isThumbnail ? 'Current thumbnail' : 'Set as thumbnail'}
            className={`${styles.iconButton} ${styles.starButton} ${item.isThumbnail ? styles.starActive : styles.starInactive}`}
          >
            {item.isThumbnail ? '\u2605' : '\u2606'}
          </button>
          <button
            type="button"
            onClick={onRemove}
            title="Remove image"
            className={`${styles.iconButton} ${styles.removeButton}`}
          >
            {'\u2715'}
          </button>
        </div>
      </div>
    </div>
  )
}

const MediaGallery: React.FC<any> = (props) => {
  const { path } = props
  const {
    config: {
      routes: { api: apiRoute },
    },
  } = useConfig()
  const { value, setValue } = useField<any[]>({ path })
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const [ListDrawerComponent, , { openDrawer }] = useListDrawer({
    collectionSlugs: ['media'],
    uploads: true,
  })

  const items = useMemo<MediaItem[]>(
    () =>
      (Array.isArray(value) ? value : []).map((item: any, index: number) => {
        const mediaId =
          typeof item === 'object' && item !== null
            ? (item.value ?? item.id ?? item.media ?? item)
            : item
        return {
          _key:
            typeof item === 'object' && item !== null && item._key
              ? item._key
              : `item-${mediaId}-${index}`,
          media: mediaId,
          isThumbnail: index === 0,
          displayOrder: index,
        }
      }),
    [value],
  )

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 8 },
    }),
  )

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      const { active, over } = event
      if (!over || active.id === over.id) return

      const oldIndex = items.findIndex((item) => item._key === active.id)
      const newIndex = items.findIndex((item) => item._key === over.id)
      if (oldIndex === -1 || newIndex === -1) return

      const newItems = arrayMove(items, oldIndex, newIndex).map((item, i) => ({
        ...item,
        displayOrder: i,
      }))
      setValue(newItems.map((item) => item.media))
    },
    [items, setValue],
  )

  const handleFiles = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = Array.from(e.target.files || [])
      if (!files.length) return

      setUploading(true)
      setUploadError(null)
      const newItems: MediaItem[] = [...items]
      const failedFiles: string[] = []
      const unsupportedFiles = files.filter((file) => !allowedImageTypes.has(file.type))
      const uploadableFiles = files.filter((file) => allowedImageTypes.has(file.type))

      if (unsupportedFiles.length > 0) {
        failedFiles.push(
          ...unsupportedFiles.map((file) => `${file.name} is not a supported image type`),
        )
      }

      for (let i = 0; i < uploadableFiles.length; i++) {
        const file = uploadableFiles[i]
        const formData = new FormData()
        formData.append('file', file)
        formData.append('alt', file.name.replace(/\.[^/.]+$/, ''))

        try {
          const res = await requests.post(
            formatAdminURL({
              apiRoute,
              path: '/media',
            }),
            { body: formData },
          )
          if (res.ok) {
            const data = await res.json()
            const doc = data.doc || data
            newItems.push({
              _key: `media-${doc.id}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
              media: doc.id,
              isThumbnail: newItems.length === 0,
              displayOrder: newItems.length,
            })
          } else {
            const errorText = await res.text()
            failedFiles.push(`${file.name} failed to upload`)
            console.error('Media upload failed', {
              file: file.name,
              response: errorText,
              status: res.status,
            })
          }
        } catch (err) {
          failedFiles.push(`${file.name} failed to upload`)
          console.error('Upload failed', err)
        }
      }

      if (newItems.length !== items.length) {
        setValue(newItems.map((item) => item.media))
      }
      if (failedFiles.length > 0) {
        setUploadError(failedFiles.join('. '))
      }
      setUploading(false)
      if (inputRef.current) inputRef.current.value = ''
    },
    [apiRoute, items, setValue],
  )

  const handleDroppedFiles = useCallback(
    (files: FileList) => {
      const event = {
        target: { files },
      } as unknown as React.ChangeEvent<HTMLInputElement>
      handleFiles(event)
    },
    [handleFiles],
  )

  const removeItem = (key: string) => {
    const newItems = items
      .filter((item) => item._key !== key)
      .map((item, i) => ({ ...item, displayOrder: i }))
    setValue(newItems.map((item) => item.media))
  }

  const setThumbnail = (key: string) => {
    const selected = items.find((item) => item._key === key)
    if (!selected) return

    const reordered = [selected, ...items.filter((item) => item._key !== key)].map((item, i) => ({
      ...item,
      displayOrder: i,
    }))
    setValue(reordered.map((item) => item.media))
  }

  return (
    <div className={styles.container}>
      <div className={styles.uploadSection}>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp"
          onChange={handleFiles}
          className={styles.hiddenInput}
          id="media-gallery-upload"
        />
        <Dropzone
          multipleFiles
          disabled={uploading}
          onChange={handleDroppedFiles}
          dropzoneStyle="default"
        >
          <div
            className={`${styles.dropzoneWrapper} ${uploading ? styles.dropzoneWrapperDisabled : ''}`}
            onClick={() => inputRef.current?.click()}
          >
            <div style={{ display: 'flex', gap: '8px' }}>
              <Button type="button" disabled={uploading}>
                {uploading ? 'Uploading...' : '+ Add Media'}
              </Button>
              <Button type="button" onClick={(e) => { e.stopPropagation(); openDrawer() }}>
                Choose from Existing
              </Button>
            </div>
            <div className={styles.dropzoneInfo}>Drop files here or click to browse</div>
          </div>
        </Dropzone>
        {uploadError ? <p className={styles.errorMessage}>{uploadError}</p> : null}
        <p className={styles.note}>Click the star to make an image the thumbnail.</p>
        <ListDrawerComponent
          onSelect={({ doc }) => {
            const newItem = {
              _key: `media-${doc.id}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
              media: doc.id,
              isThumbnail: items.length === 0,
              displayOrder: items.length,
            }
            setValue([...items, newItem].map((item) => item.media))
          }}
        />
      </div>

      {items.length === 0 && !uploading && (
        <p className={styles.emptyMessage}>No media yet. Click &quot;Add Media&quot; to upload.</p>
      )}

      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={items.map((item) => item._key)} strategy={rectSortingStrategy}>
          <div className={styles.grid}>
            {items.map((item) => (
              <SortableCard
                key={item._key}
                item={item}
                onRemove={() => removeItem(item._key)}
                onSetThumbnail={() => setThumbnail(item._key)}
              />
            ))}
          </div>
        </SortableContext>
      </DndContext>
    </div>
  )
}

export default MediaGallery
