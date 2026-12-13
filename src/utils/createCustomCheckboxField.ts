/**
 * Custom Checkbox Field Wrapper
 * Use this to create checkbox fields that use the custom checkbox component
 * without needing to import the component in each file
 */
import type { CheckboxField } from 'payload'

export const createCustomCheckboxField = (
  fieldConfig: Partial<CheckboxField> & { name: string },
): CheckboxField => {
  const { admin, ...rest } = fieldConfig

  return {
    type: 'checkbox',
    ...rest,
    admin: {
      ...admin,
      components: {
        ...admin?.components,
        Field: '/components/payload/CustomCheckbox',
      },
    },
  } as CheckboxField
}

/**
 * For existing checkbox fields, you can simply update them to use:
 * admin: {
 *   components: {
 *     Field: '/components/CustomCheckbox'
 *   }
 * }
 */
