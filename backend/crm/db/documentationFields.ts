export const DOCUMENTATION_PROFILE_FIELDS = [
  'gender',
  'passport_first_name',
  'passport_surname',
  'passport_number',
  'passport_place_of_birth',
  'passport_place_of_issue',
  'passport_issue_date',
  'passport_expiry_date',
  'passport_address',
  'passport_pin_code',
  'contact_phone',
  'alternate_phone',
  'microsoft_teams_id',
  'italian_tax_code',
  'ielts_bands',
  'ielts_cefr_level',
  'moi_status',
] as const;

export const DOCUMENTATION_ACADEMIC_FIELDS = [
  'bachelor_percentage',
  'bachelor_percentage_notes',
  'bachelor_cgpa_notes',
  'bachelor_start_date',
  'bachelor_passing_date',
  'bachelor_status',
  'bachelor_passing_estimated',
  'twelfth_qualification',
  'twelfth_cgpa',
  'twelfth_start_date',
  'twelfth_passing_date',
  'diploma_completed',
  'diploma_degree',
  'diploma_institution',
  'diploma_percentage',
  'diploma_cgpa',
  'diploma_start_date',
  'diploma_passing_date',
  'diploma_status',
] as const;

export function validateDocumentationDetails(
  section: string,
  data: Record<string, any>,
  previous: Record<string, any> = {}
): string | null {
  const fields: readonly string[] =
    section === 'academic' ? DOCUMENTATION_ACADEMIC_FIELDS : DOCUMENTATION_PROFILE_FIELDS;
  for (const field of fields) {
    const value = data[field];
    if (value == null || value === '') continue;
    if (typeof value !== 'string' || value.length > 500) {
      return `Invalid ${field.replace(/_/g, ' ')}.`;
    }
    if (
      field.endsWith('_date') &&
      (!/^\d{4}-\d{2}-\d{2}$/.test(value) ||
        Number.isNaN(Date.parse(value)) ||
        new Date(value).toISOString().slice(0, 10) !== value)
    ) {
      return 'Enter valid dates in YYYY-MM-DD format.';
    }
    const max = field.endsWith('_percentage')
      ? 100
      : field.endsWith('_cgpa')
        ? 10
        : field === 'ielts_bands'
          ? 9
          : null;
    if (max !== null && (!/^\d+(\.\d{1,2})?$/.test(value) || Number(value) > max)) {
      return `${field.replace(/_/g, ' ')} must be between 0 and ${max}.`;
    }
    if (['contact_phone', 'alternate_phone'].includes(field) && !/^\d{10}$/.test(value)) {
      return 'Contact numbers must contain 10 digits.';
    }
  }
  const choices: Record<string, string[]> = {
    gender: ['Male', 'Female', 'Other', 'Prefer not to say'],
    bachelor_status: ['Pursuing', 'Completed'],
    diploma_status: ['Pursuing', 'Completed'],
    diploma_completed: ['Yes', 'No'],
    bachelor_passing_estimated: ['Yes', 'No'],
    moi_status: ['Yes', 'No', 'Pending'],
    ielts_cefr_level: ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'],
  };
  for (const [field, options] of Object.entries(choices)) {
    if (data[field] && !options.includes(data[field])) {
      return `Invalid ${field.replace(/_/g, ' ')}.`;
    }
  }
  const merged = { ...previous, ...data };
  for (const [start, end] of [
    ['passport_issue_date', 'passport_expiry_date'],
    ['bachelor_start_date', 'bachelor_passing_date'],
    ['twelfth_start_date', 'twelfth_passing_date'],
    ['diploma_start_date', 'diploma_passing_date'],
  ]) {
    if (
      (data[start] !== undefined || data[end] !== undefined) &&
      merged[start] &&
      merged[end] &&
      merged[end] < merged[start]
    ) {
      return 'The end date must be on or after the start date.';
    }
  }
  return null;
}
