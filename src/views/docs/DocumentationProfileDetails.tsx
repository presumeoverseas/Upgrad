import React, { useEffect, useState } from 'react';
import { Copy, Edit2, Eye, EyeOff, Plus } from 'lucide-react';
import {
  CommonStudentProfile,
  fetchStudentLoginDetails,
  saveStudentLoginDetails,
  StudentLoginDetails,
  updateCommonProfileSection,
  UpgradSectionKey,
} from '../../services/presumeApi';
import { ProfileEditField, ProfileEditModal } from '../../components/modals/ProfileEditModal';

type Group = {
  title: string;
  section: 'profile' | 'academic' | 'login_details';
  fields: ProfileEditField[];
};

const text = (key: string, label: string, maxLength = 180): ProfileEditField => ({
  key,
  label,
  dataType: 'text',
  maxLength,
});
const date = (key: string, label: string): ProfileEditField => ({
  key,
  label,
  type: 'date',
  dataType: 'text',
});
const select = (key: string, label: string, options: string[]): ProfileEditField => ({
  key,
  label,
  type: 'select',
  options,
  dataType: 'text',
});
const percentage = (key: string, label: string): ProfileEditField => ({
  key,
  label,
  dataType: 'decimal',
  min: 0,
  max: 100,
  maxLength: 6,
});
const cgpa = (key: string, label: string): ProfileEditField => ({
  key,
  label,
  dataType: 'decimal',
  min: 0,
  max: 10,
  maxLength: 5,
});

const login: Group = {
  title: 'Login Details',
  section: 'login_details',
  fields: [
    { key: 'login_email', label: 'Email', type: 'email', maxLength: 180 },
    { key: 'email_password', label: 'Email Password', type: 'password', dataType: 'text', maxLength: 256 },
    { key: 'recovery_email', label: 'Recovery Email', type: 'email', maxLength: 180 },
    {
      key: 'recovery_email_password',
      label: 'Recovery Email Password',
      type: 'password',
      dataType: 'text',
      maxLength: 256,
    },
    { key: 'login_mobile', label: 'Mobile Number', type: 'tel' },
  ],
};

const passport: Group = {
  title: 'Passport Details',
  section: 'profile',
  fields: [
    text('passport_first_name', 'First Name (as on passport)'),
    text('passport_surname', 'Surname (as on passport)'),
    { ...text('dob', 'Date of Birth'), placeholder: 'DD/MM/YYYY' },
    text('passport_number', 'Passport Number', 30),
    text('passport_place_of_birth', 'Place of Birth'),
    text('passport_place_of_issue', 'Place of Issue'),
    date('passport_issue_date', 'Date of Issue'),
    date('passport_expiry_date', 'Date of Expiry'),
    { ...text('passport_address', 'Passport Address', 500), type: 'textarea', fullWidth: true },
    text('passport_pin_code', 'Pin Code', 20),
  ],
};

const personal: Group = {
  title: 'Additional Personal Details',
  section: 'profile',
  fields: [
    select('gender', 'Gender', ['Male', 'Female', 'Other', 'Prefer not to say']),
    { key: 'contact_phone', label: 'Contact Number (+91)', type: 'tel' },
    { key: 'alternate_phone', label: 'Alternate Number (+91)', type: 'tel' },
    text('microsoft_teams_id', 'Microsoft Teams ID'),
    text('italian_tax_code', 'Italian Tax Code', 30),
  ],
};

const english: Group = {
  title: 'English Language Proficiency',
  section: 'profile',
  fields: [
    { key: 'ielts_bands', label: 'IELTS Bands', dataType: 'decimal', min: 0, max: 9, maxLength: 4 },
    select('ielts_cefr_level', 'CEFR Level', ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']),
    select('moi_status', 'MOI (Medium of Instruction)', ['Yes', 'No', 'Pending']),
  ],
};

const bachelor: Group = {
  title: "Bachelor’s Qualification (Master’s Applicant)",
  section: 'academic',
  fields: [
    text('bachelor_degree', 'Degree'),
    text('bachelor_university', 'University Name'),
    select('bachelor_status', 'Study Status', ['Pursuing', 'Completed']),
    percentage('bachelor_percentage', 'Score (Percentage)'),
    text('bachelor_percentage_notes', 'Percentage Notes (e.g. till 5th semester)'),
    percentage('bachelor_cgpa', 'Score (CGPA)'),
    text('bachelor_cgpa_notes', 'CGPA Notes (e.g. till 6th semester)'),
    date('bachelor_start_date', 'Start Date'),
    date('bachelor_passing_date', 'Passing Date'),
    select('bachelor_passing_estimated', 'Passing Date Is Estimated', ['Yes', 'No']),
    { key: 'bachelor_passing_year', label: 'Passing Year', dataType: 'integer', min: 1950, max: 2035, maxLength: 4 },
  ],
};

const twelfth: Group = {
  title: '12th Grade',
  section: 'academic',
  fields: [
    text('twelfth_qualification', 'Qualification / Examination'),
    text('twelfth_board', '12th Board / School Name', 250),
    percentage('twelfth_percentage', 'Score (Percentage)'),
    cgpa('twelfth_cgpa', 'Score (CGPA)'),
    date('twelfth_start_date', 'Start Date'),
    date('twelfth_passing_date', 'Passing Date'),
  ],
};

const diploma: Group = {
  title: 'Diploma (Optional)',
  section: 'academic',
  fields: [
    select('diploma_completed', 'Has a Diploma', ['Yes', 'No']),
    text('diploma_degree', 'Diploma / Stream'),
    text('diploma_institution', 'Institution / Board Name', 250),
    select('diploma_status', 'Study Status', ['Pursuing', 'Completed']),
    percentage('diploma_percentage', 'Score (Percentage)'),
    cgpa('diploma_cgpa', 'Score (CGPA)'),
    date('diploma_start_date', 'Start Date'),
    date('diploma_passing_date', 'Passing Date'),
  ],
};

const tenth: Group = {
  title: '10th Grade',
  section: 'academic',
  fields: [
    text('tenth_board', '10th Board / School Name', 250),
    percentage('tenth_percentage', '10th Percentage / CGPA'),
  ],
};

const other: Group = {
  title: 'Other Academic Details',
  section: 'academic',
  fields: [
    { key: 'backlogs', label: 'Backlogs', dataType: 'integer', min: 0, max: 50, maxLength: 2 },
    text('education_gaps', 'Education Gaps'),
    text('work_experience', 'Work Experience', 250),
  ],
};

type DetailSection = 'all' | 'login' | 'passport' | 'personal' | 'academic' | 'tests';
const groupsFor = (section: DetailSection) =>
  ({
    all: [login, passport, personal, english, bachelor, twelfth, diploma, tenth, other],
    login: [login],
    passport: [passport],
    personal: [personal],
    academic: [bachelor, twelfth, diploma, tenth, other],
    tests: [english],
  })[section];

export function DocumentationProfileDetails({
  profile,
  onUpdated,
  readOnly = false,
  section = 'all',
  upgradLockSection = 'documentation',
  onCopy,
}: {
  profile: CommonStudentProfile;
  onUpdated?: (profile: CommonStudentProfile) => void;
  readOnly?: boolean;
  section?: DetailSection;
  upgradLockSection?: UpgradSectionKey;
  onCopy?: (label: string, value: string, preserveWhitespace?: boolean) => void;
}) {
  const groups = groupsFor(section);
  const includesLogin = groups.includes(login);
  const [credentials, setCredentials] = useState<StudentLoginDetails>({});
  const [loginLoading, setLoginLoading] = useState(true);
  const [loginError, setLoginError] = useState('');
  const [reload, setReload] = useState(0);
  const [visible, setVisible] = useState<Record<string, boolean>>({});
  const [editing, setEditing] = useState<{ group: Group; values: Record<string, unknown> } | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoginLoading(true);
    setLoginError('');
    setCredentials({});
    setVisible({});
    if (!includesLogin) {
      setLoginLoading(false);
      return;
    }
    fetchStudentLoginDetails(profile.id)
      .then((data) => {
        if (!cancelled) setCredentials(data);
      })
      .catch((error) => {
        if (!cancelled) setLoginError(error.message || 'Could not load login details.');
      })
      .finally(() => {
        if (!cancelled) setLoginLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [profile.id, reload, includesLogin]);

  const valuesFor = (group: Group): Record<string, any> =>
    group.section === 'login_details'
      ? credentials
      : group.section === 'academic'
        ? profile.academic || {}
        : profile;

  const hasDiploma =
    profile.academic?.diploma_completed !== 'No' &&
    Boolean(
      profile.academic?.diploma_completed === 'Yes' ||
        profile.academic?.diploma_degree ||
        profile.academic?.diploma_institution
    );

  const edit = (group: Group) =>
    setEditing({
      group,
      values: {
        ...valuesFor(group),
        ...(group === diploma && !hasDiploma ? { diploma_completed: 'Yes' } : {}),
      },
    });

  const save = async (values: Record<string, any>) => {
    if (!editing) return;
    if (editing.group.section === 'login_details') {
      setCredentials(await saveStudentLoginDetails(profile.id, values));
      setVisible({});
    } else {
      const updated = await updateCommonProfileSection(
        profile.id,
        editing.group.section,
        values,
        upgradLockSection
      );
      if (!updated) throw new Error('Could not save profile details.');
      onUpdated?.(updated);
    }
  };

  const renderValue = (field: ProfileEditField, value: unknown) => {
    if (value == null || value === '') return 'Not provided';
    if (field.type === 'password' && !visible[field.key]) return '••••••••';
    const raw = String(value);
    if (field.type === 'date' && /^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw.split('-').reverse().join('/');
    return raw;
  };

  return (
    <>
      {groups.map((group) => (
        <section key={group.title} className="bg-white border border-[#e2e8f0] rounded-[9px] p-3.5 shadow-xs space-y-2.5">
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2">
            <h4 className="text-[13px] font-bold text-[#101d37]">{group.title}</h4>
            <button
              type="button"
              disabled={readOnly || (group === login && (loginLoading || Boolean(loginError)))}
              onClick={() => edit(group)}
              className="px-2.5 py-1 rounded-[5px] bg-blue-50 hover:bg-blue-100 text-[#087cf5] border border-blue-200 text-[11px] font-semibold inline-flex items-center gap-1 disabled:opacity-45 disabled:cursor-not-allowed"
            >
              {group === diploma && !hasDiploma ? <Plus size={12} /> : <Edit2 size={12} />}
              {group === diploma && !hasDiploma ? 'Add Diploma' : 'Edit Details'}
            </button>
          </div>
          {group === login && loginLoading ? (
            <p className="text-xs text-slate-500">Loading login details…</p>
          ) : group === login && loginError ? (
            <p role="alert" className="text-xs text-red-600">
              {loginError}{' '}
              <button type="button" className="underline" onClick={() => setReload((v) => v + 1)}>
                Retry
              </button>
            </p>
          ) : group === diploma && !hasDiploma ? (
            <p className="text-xs text-slate-500">No diploma recorded.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-[11.5px]">
              {group.fields.map((field) => (
                <div
                  key={field.key}
                  className={`p-2 rounded-[6px] bg-slate-50 border border-slate-200/80 ${field.fullWidth ? 'sm:col-span-2 lg:col-span-3' : ''}`}
                >
                  <div className="text-[9.5px] text-slate-500 uppercase font-semibold">{field.label}</div>
                  <div className="font-semibold text-[#101d37] mt-0.5 break-words flex items-center gap-2">
                    <span>{renderValue(field, valuesFor(group)[field.key])}</span>
                    {field.type === 'password' && valuesFor(group)[field.key] && (
                      <button
                        type="button"
                        onClick={() => setVisible((prev) => ({ ...prev, [field.key]: !prev[field.key] }))}
                      >
                        {visible[field.key] ? <EyeOff size={14} /> : <Eye size={14} />}
                      </button>
                    )}
                    {onCopy && valuesFor(group)[field.key] && (
                      <button
                        type="button"
                        className="ml-auto shrink-0 text-slate-500 hover:text-blue-600"
                        onClick={() =>
                          onCopy(
                            field.label,
                            field.type === 'password'
                              ? String(valuesFor(group)[field.key])
                              : renderValue(field, valuesFor(group)[field.key]),
                            field.type === 'password'
                          )
                        }
                      >
                        <Copy size={14} />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      ))}
      {editing && (
        <ProfileEditModal
          isOpen
          disabled={readOnly}
          title={`Edit ${editing.group.title}`}
          studentName={profile.name}
          fields={editing.group.fields}
          initialValues={editing.values}
          onSave={save}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}
