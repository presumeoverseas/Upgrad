import React, { useEffect, useState } from 'react';
import {
  X,
  UserPlus,
  ArrowRight,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { useUpGradWorkflow } from '../../context/UpGradWorkflowContext';
import { useDocsPortal } from '../../context/DocsPortalContext';
import { COUNSELLOR_OPTIONS, STUDENT_AVATAR_POOL } from '../../constants/counsellors';
import { Student } from '../../types/crm';
import {
  FIELD_LIMITS,
  sanitizeAlphaInput,
  sanitizeDecimalInput,
  sanitizePhoneInput,
  sanitizeTextInput,
  validateEmailAddress,
  validateNameField,
  validateNumericRange,
  validatePhoneNumber,
} from '../../utils/fieldValidation';

interface RegisterStudentModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const RegisterStudentModal: React.FC<RegisterStudentModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { registerStudent, navigate } = useUpGradWorkflow();
  const {
    students,
    counsellors,
    batchOptions,
    selectedCounsellor,
    setSelectedCounsellor,
    setSelectedStudentId,
    refreshProfiles,
  } = useDocsPortal();

  const availableCounsellors = counsellors.length > 0 ? counsellors : [...COUNSELLOR_OPTIONS];

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [countryInterest, setCountryInterest] = useState('Italy');
  const [courseInterest, setCourseInterest] = useState('');
  const [intake, setIntake] = useState('Sept 2027');
  const [budget, setBudget] = useState('');
  const [leadSource, setLeadSource] = useState<Student['leadSource']>('upGrad Channel');
  const [assignedCounsellor, setAssignedCounsellor] = useState<string>(() =>
    selectedCounsellor !== 'ALL' ? selectedCounsellor : availableCounsellors[0] || 'Neha Sharma'
  );
  const [batchNumber, setBatchNumber] = useState<number>(1);
  const [graduationDegree, setGraduationDegree] = useState('');
  const [graduationScore, setGraduationScore] = useState('');
  const [overallBand, setOverallBand] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setAssignedCounsellor(
      selectedCounsellor !== 'ALL' ? selectedCounsellor : availableCounsellors[0] || 'Neha Sharma'
    );
  }, [isOpen, selectedCounsellor]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const nameErr = validateNameField(name, 'Candidate full name');
    if (nameErr) {
      setError(nameErr);
      return;
    }
    const phoneErr = validatePhoneNumber(mobile);
    if (phoneErr) {
      setError(phoneErr);
      return;
    }
    const emailErr = validateEmailAddress(email, false);
    if (emailErr) {
      setError(emailErr);
      return;
    }
    const scoreErr = validateNumericRange(graduationScore, 'Graduation CGPA / %', 0, 100);
    if (scoreErr) {
      setError(scoreErr);
      return;
    }
    const bandErr = validateNumericRange(overallBand, 'IELTS / Language Band', 0, 9);
    if (bandErr) {
      setError(bandErr);
      return;
    }

    setIsSubmitting(true);
    try {
      const chosenCounsellor = assignedCounsellor.trim() || availableCounsellors[0] || 'Neha Sharma';
      const chosenAvatar =
        STUDENT_AVATAR_POOL[students.length % STUDENT_AVATAR_POOL.length] || '/avatars/rahul.png';

      await registerStudent({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        mobile: mobile.trim(),
        countryInterest,
        courseInterest: courseInterest.trim(),
        intake: intake.trim(),
        budget: budget.trim(),
        leadSource,
        assignedCounsellor: chosenCounsellor,
        batchNumber,
        graduationDegree: graduationDegree.trim(),
        graduationScore: graduationScore.trim(),
        overallBand: overallBand.trim(),
        testType: overallBand.trim() ? 'IELTS Academic' : 'Pending',
        testStatus: overallBand.trim() ? 'Valid' : 'Pending',
        avatar: chosenAvatar,
      } as any);

      window.dispatchEvent(new CustomEvent('upgrad-data-changed'));
      await refreshProfiles();

      setSelectedCounsellor(chosenCounsellor);
      setSelectedStudentId(null);

      setName('');
      setEmail('');
      setMobile('');
      setCourseInterest('');
      setBudget('');
      setGraduationDegree('');
      setGraduationScore('');
      setOverallBand('');
      onClose();
      navigate('shortlisting');
    } catch (err: any) {
      setError(err?.message || 'Could not save student profile to disk.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-in fade-in zoom-in-95">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-red-50 text-[#e21b22] flex items-center justify-center">
              <UserPlus className="w-5 h-5 stroke-[2.2]" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900">
                Register New Student
              </h3>
              <p className="text-xs text-slate-500">
                Saves lead &amp; creates SQLite profile folder on disk
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={isSubmitting}
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center"
          >
            <X className="w-4 h-4 text-slate-500" />
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-bold text-slate-700 block mb-1">
                Candidate Full Name * <span className="font-normal text-slate-400">(letters only)</span>
              </label>
              <input
                type="text"
                required
                maxLength={FIELD_LIMITS.NAME}
                placeholder="e.g. Vikram Malhotra"
                value={name}
                onChange={(e) => setName(sanitizeAlphaInput(e.target.value, FIELD_LIMITS.NAME))}
                className="w-full p-2.5 rounded-xl border border-slate-300 font-medium focus:ring-2 focus:ring-[#e21b22]/20 focus:border-[#e21b22] focus:outline-none"
              />
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1">
                Mobile Number * <span className="font-normal text-slate-400">(10–15 digits)</span>
              </label>
              <input
                type="tel"
                inputMode="tel"
                required
                maxLength={FIELD_LIMITS.PHONE}
                placeholder="+91 98765 43210"
                value={mobile}
                onChange={(e) => setMobile(sanitizePhoneInput(e.target.value, FIELD_LIMITS.PHONE))}
                className="w-full p-2.5 rounded-xl border border-slate-300 font-medium focus:ring-2 focus:ring-[#e21b22]/20 focus:border-[#e21b22] focus:outline-none"
              />
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1">
                Email Address
              </label>
              <input
                type="email"
                maxLength={FIELD_LIMITS.EMAIL}
                placeholder="vikram@example.com"
                value={email}
                onChange={(e) => setEmail(sanitizeTextInput(e.target.value, FIELD_LIMITS.EMAIL))}
                className="w-full p-2.5 rounded-xl border border-slate-300 font-medium focus:ring-2 focus:ring-[#e21b22]/20 focus:border-[#e21b22] focus:outline-none"
              />
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1">
                Lead Source
              </label>
              <select
                value={leadSource}
                onChange={(e) => setLeadSource(e.target.value as Student['leadSource'])}
                className="w-full p-2.5 rounded-xl border border-slate-300 font-medium focus:ring-2 focus:ring-[#e21b22]/20 focus:border-[#e21b22] focus:outline-none bg-white"
              >
                <option value="upGrad Channel">upGrad Channel Partner</option>
                <option value="Google Ads">Google Ads Campaign</option>
                <option value="Website">Direct Website Form</option>
                <option value="Instagram">Instagram Meta Lead</option>
                <option value="Justdial">Justdial</option>
                <option value="Referral">Student Referral</option>
              </select>
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1">
                Assigned Counsellor *
              </label>
              <select
                value={assignedCounsellor}
                onChange={(e) => setAssignedCounsellor(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-300 font-medium focus:ring-2 focus:ring-[#087cf5]/20 focus:border-[#087cf5] focus:outline-none bg-white"
              >
                {availableCounsellors.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1">
                Intake Batch
              </label>
              <select
                value={batchNumber}
                onChange={(e) => setBatchNumber(Number(e.target.value) || 1)}
                className="w-full p-2.5 rounded-xl border border-slate-300 font-medium focus:ring-2 focus:ring-[#087cf5]/20 focus:border-[#087cf5] focus:outline-none bg-white"
              >
                {(batchOptions.length > 0
                  ? batchOptions
                  : [1, 2, 3].map((n) => ({ batchNumber: n, name: `Batch ${n}` }))
                ).map((b) => (
                  <option key={b.batchNumber} value={b.batchNumber}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1">
                Target Country
              </label>
              <select
                value={countryInterest}
                onChange={(e) => setCountryInterest(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-300 font-medium focus:ring-2 focus:ring-[#e21b22]/20 focus:border-[#e21b22] focus:outline-none bg-white"
              >
                <option value="Germany">Germany</option>
                <option value="Italy">Italy</option>
                <option value="United Kingdom">United Kingdom</option>
                <option value="Canada">Canada</option>
                <option value="France">France</option>
              </select>
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1">
                Target Course / Degree
              </label>
              <input
                type="text"
                maxLength={FIELD_LIMITS.COURSE}
                placeholder="e.g. MSc Data Science & AI"
                value={courseInterest}
                onChange={(e) => setCourseInterest(sanitizeTextInput(e.target.value, FIELD_LIMITS.COURSE))}
                className="w-full p-2.5 rounded-xl border border-slate-300 font-medium focus:ring-2 focus:ring-[#e21b22]/20 focus:border-[#e21b22] focus:outline-none"
              />
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1">
                Graduation CGPA / % <span className="font-normal text-slate-400">(0–100)</span>
              </label>
              <input
                type="text"
                inputMode="decimal"
                maxLength={FIELD_LIMITS.SCORE}
                placeholder="e.g. 7.8 or 82.5"
                value={graduationScore}
                onChange={(e) => setGraduationScore(sanitizeDecimalInput(e.target.value, FIELD_LIMITS.SCORE))}
                className="w-full p-2.5 rounded-xl border border-slate-300 font-medium focus:ring-2 focus:ring-[#e21b22]/20 focus:border-[#e21b22] focus:outline-none"
              />
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1">
                IELTS Band <span className="font-normal text-slate-400">(0–9)</span>
              </label>
              <input
                type="text"
                inputMode="decimal"
                maxLength={FIELD_LIMITS.BAND}
                placeholder="e.g. 7.0"
                value={overallBand}
                onChange={(e) => setOverallBand(sanitizeDecimalInput(e.target.value, FIELD_LIMITS.BAND))}
                className="w-full p-2.5 rounded-xl border border-slate-300 font-medium focus:ring-2 focus:ring-[#e21b22]/20 focus:border-[#e21b22] focus:outline-none"
              />
            </div>
          </div>

          <div className="pt-2 flex justify-end gap-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#e21b22] to-rose-600 hover:from-[#c4151b] hover:to-rose-700 disabled:opacity-60 text-white font-extrabold shadow-md shadow-red-500/20 flex items-center gap-1.5 cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Saving to SQLite...</span>
                </>
              ) : (
                <>
                  <span>Register &amp; Save Profile</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
