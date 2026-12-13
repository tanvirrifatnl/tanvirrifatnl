import { Document, Page, Text, View, StyleSheet, Svg, Path } from '@react-pdf/renderer'

type SectionData = {
  title: string
  fields: { label: string; display: string }[]
}

// Brand accent — swap this one value to retheme the whole document
const ACCENT = '#285a17'

const styles = StyleSheet.create({
  page: {
    fontFamily: 'Helvetica',
    fontSize: 10,
    color: '#1b2824',
    lineHeight: 1.5,
    paddingTop: 44,
    paddingHorizontal: 48,
    paddingBottom: 56,
  },

  // ---- Header band ----
  // Bleeds full-width by canceling out the page's own padding, then
  // re-adds its own inner padding. Only appears once (page 1) since it's
  // not `fixed` — every later page just gets the plain page padding above.
  headerBleed: {
    marginTop: -44,
    marginHorizontal: -48,
    marginBottom: 28,
  },
  header: {
    backgroundColor: '#285a17',
    paddingHorizontal: 48,
    paddingTop: 36,
    paddingBottom: 24,
  },
  headerAccentBar: {
    height: 4,
    backgroundColor: '#214c13',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  title: {
    fontSize: 22,
    fontFamily: 'Helvetica-Bold',
    color: '#ffffff',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 9.5,
    color: '#c9debf',
  },

  headerTitle: {
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    gap: '10px',
  },

  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  sectionAccentBar: {
    width: 3,
    height: 11,
    backgroundColor: ACCENT,
    marginRight: 7,
  },
  sectionTitle: {
    fontSize: 10.5,
    fontFamily: 'Helvetica-Bold',
    textTransform: 'uppercase',
    color: '#33413d',
    letterSpacing: 1,
  },

  fieldsCard: {
    backgroundColor: '#f6f9f7',
    borderWidth: 1,
    borderColor: '#dce7e3',
    borderRadius: 4,
    paddingHorizontal: 14,
  },
  fieldRow: {
    flexDirection: 'row',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#e3ebe7',
  },
  fieldRowLast: {
    borderBottomWidth: 0,
  },
  fieldLabel: {
    width: 150,
    fontSize: 8.5,
    color: '#6f7f7a',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  fieldValue: {
    flex: 1,
    fontSize: 10,
    fontFamily: 'Helvetica-Bold',
    color: '#16211d',
  },

  section: {
    marginBottom: 20,
  },

  // ---- Footer ----
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 48,
    paddingVertical: 14,
    borderTopWidth: 1,
    borderTopColor: '#dce7e3',
  },
  footerText: {
    fontSize: 8,
    color: 'black',
  },
})

export default function SummaryPDF({
  sections,
  createdAt,
}: {
  sections: SectionData[]
  createdAt?: string | null
}) {
  const date = createdAt
    ? new Date(createdAt).toLocaleString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      })
    : null

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* Header band — only on the first page, bleeds out to the page edges */}
        <View style={styles.headerBleed}>
          <View style={styles.header}>
            <View style={styles.headerRow}>
              <Svg width={30} height={34} viewBox="0 0 246 276">
                <Path
                  fill="#ffffff"
                  fillRule="evenodd"
                  d="M92.276 34.327c-16.622 11.095-37.66 25.052-46.75 31.016L29 76.186v154.891l45.25-.288 45.25-.289 6.5-3.097c9.529-4.541 16.227-11.06 20.734-20.18 3.699-7.483 3.766-7.826 3.766-19.192 0-10.995-.16-11.897-3.193-18.052-5.014-10.174-14.711-18.958-24.807-22.47-2.752-.957-10.211-2.088-16.592-2.517-12.259-.822-16.07-2.052-21.25-6.856-7.76-7.199-9.48-19.181-4.156-28.963C86.468 98.212 90.512 97 121.126 97H145V78h-24.106c-30.682 0-37.126 1.42-47.658 10.502-18.42 15.886-19.541 44.731-2.422 62.307 8.639 8.869 20.532 13.172 36.447 13.185 14.872.013 24.982 9.943 24.99 24.546.006 9.633-4.564 16.881-13.751 21.813-3.824 2.052-5.464 2.161-37.25 2.458l-33.25.311V86.308l35.25-23.481c19.388-12.914 36.494-24.289 38.014-25.277l2.763-1.798 37.987 25.27L200 86.292V259h19V75.969l-9.75-6.319c-12.636-8.19-39.593-25.914-64.623-42.489-10.93-7.239-20.38-13.126-21-13.084-.62.043-14.728 9.156-31.351 20.25m69.48 124.423-.256 80.75-66.25.257-66.25.257V259h152.226l-.363-90.498-.363-90.498-9.244-.002-9.244-.002z"
                />
              </Svg>
              <View style={styles.headerTitle}>
                <Text style={styles.title}>Buyer Intake Form Information</Text>
                <Text style={styles.subtitle}>
                  {date ? `Generated ${date}` : 'Tanvir Rifat Realtor Admin'}
                </Text>
              </View>
            </View>
          </View>
          <View style={styles.headerAccentBar} />
        </View>

        <View>
          {sections.map((section) => {
            const nonEmptyFields = section.fields.filter((f) => f.display !== '—')
            if (nonEmptyFields.length === 0) return null

            return (
              <View key={section.title} style={styles.section} wrap={false}>
                <View style={styles.sectionHeaderRow}>
                  <View style={styles.sectionAccentBar} />
                  <Text style={styles.sectionTitle}>{section.title}</Text>
                </View>

                <View style={styles.fieldsCard}>
                  {nonEmptyFields.map((field, i) => (
                    <View
                      key={field.label}
                      style={
                        i === nonEmptyFields.length - 1
                          ? [styles.fieldRow, styles.fieldRowLast]
                          : styles.fieldRow
                      }
                    >
                      <Text style={styles.fieldLabel}>{field.label}</Text>
                      <Text style={styles.fieldValue}>{field.display}</Text>
                    </View>
                  ))}
                </View>
              </View>
            )
          })}
        </View>

        {/* Footer — repeats on every page with live page numbers */}
        <View style={styles.footer} fixed>
          <Text style={styles.footerText}>Tanvir Rifat Realtor</Text>
          <Text
            style={styles.footerText}
            render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`}
          />
        </View>
      </Page>
    </Document>
  )
}
