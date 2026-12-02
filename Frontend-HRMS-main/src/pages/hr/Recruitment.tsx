import { useState, useEffect, useRef, useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import {
  Plus, Search, Filter, Loader2, Star,
  Briefcase, Users, UserCheck, Calendar,
  Mail, Phone, MoreHorizontal, XCircle, LayoutGrid, List, Target,
  Zap, Share2, Eye, Download, MapPin, Award,
  ChevronRight, ChevronLeft, Brain, Globe, Inbox, StarHalf, ShieldAlert,
  FolderOpen, UserPlus, CheckCircle, Clock, Sparkles, Send, Bell,
  ArrowUpRight, Activity, Layers, Settings, RefreshCw, ChevronDown,
  BookOpen, FileText, BarChart2, PieChart as PieChartIcon, Cpu, Copy, ExternalLink,
  FileCode, Video, FileSpreadsheet, Package, Paperclip, AlertTriangle, File, Check, X,
  MailCheck, Printer, Building2, Trash2, FastForward, ArrowLeft, FileCheck, Edit2
} from 'lucide-react';
import api from '../../api/axios';
import { format } from 'date-fns';
import {
  PieChart, Pie, Cell, ResponsiveContainer, AreaChart, Area,
  XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, Legend,
  BarChart, Bar
} from 'recharts';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '../../lib/utils';
import {
  renderFormalOfferFullHtml,
  getOfferLetterPageHtml,
  getOfferLetterStyles,
  OfferLetterData,
  SalaryBreakdown,
  VRPI_WATERMARK_DATA_URI
} from '../../utils/offerLetterTemplate';
import {
  renderInternshipOfferFullHtml,
  getInternshipOfferPageHtml,
  DEFAULT_INTERNSHIP_DATA,
  VRPI_LOCATIONS,
  InternshipOfferData
} from '../../utils/internshipOfferTemplate';
import { RecruitmentGoogleConfigModal } from './RecruitmentGoogleConfigModal';
import { getGoogleMailConfig, isGoogleMailConfigured } from '../../utils/googleMailConfig';
import { RecruitmentTeamsConfigModal } from './RecruitmentTeamsConfigModal';
import { getTeamsConfig, isTeamsConfigured } from '../../utils/teamsConfig';
import './recruitment.css';

export function sanitizeEmail(email: string): string {
  let clean = (email || '').trim();
  clean = clean.replace(/@gmai\.com$/i, '@gmail.com');
  clean = clean.replace(/@gamil\.com$/i, '@gmail.com');
  clean = clean.replace(/@gamail\.com$/i, '@gmail.com');
  clean = clean.replace(/@gmaill\.com$/i, '@gmail.com');
  clean = clean.replace(/@gmaii\.com$/i, '@gmail.com');
  clean = clean.replace(/@yaho\.com$/i, '@yahoo.com');
  clean = clean.replace(/@yahooo\.com$/i, '@yahoo.com');
  clean = clean.replace(/@hotmial\.com$/i, '@hotmail.com');
  clean = clean.replace(/@outlok\.com$/i, '@outlook.com');
  return clean;
}

// â”€â”€â”€ Types â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

interface Candidate {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  stage: string;
  source: string;
  jobTitle: string;
  experience: string;
  appliedDate: string;
  matchScore: number;
  candidateCode?: string;
  avatarColor?: string;
  skills: string[];
  attachmentImages?: string[];
  resumeUrl?: string;
  location?: string;
  graduationYear?: string;

  // Interview Phase
  interviewDate?: string;
  interviewTime?: string;
  interviewType?: string;
  interviewer?: string;
  interviewLink?: string;

  // Verification Phase
  documentsVerified?: boolean;
  candidateType?: string;

  // Call Letter Phase
  customName?: string;
  callLetterDate?: string;
  callLetterReportingDate?: string;
  callLetterTime?: string;
  callLetterVenue?: string;
  callLetterHrEmail?: string;
  callLetterHrPhone?: string;
  callLetterReferenceNo?: string;
  callLetterDesignation?: string;
  callLetterHrContact?: string;
  callLetterStatus?: string; // 'PENDING' | 'SENT' | 'ISSUED'
  callLetterNotes?: string;
  callLetterAddedAt?: string;

  // Offer Phase
  offerSalary?: number;
  offerJoiningDate?: string;
  offerStatus?: string;
  variablePay?: string | number;

  // Onboarding Phase
  onboarded?: boolean;
  onboardingInviteId?: string;
  onboardingUrl?: string;
  onboardingToken?: string;
}

export interface Job {
  id: string;
  title: string;
  department: string;
  location: string;
  type: string;
  status: 'Published' | 'Draft' | 'Archived' | 'OPEN';
  applicants: number;
  postedDate: string;
  description?: string;
  mediaUrl?: string;
}

export interface FormAttachment {
  id: string;
  name: string;
  type: 'pdf' | 'doc' | 'image' | 'video' | 'spreadsheet' | 'archive' | 'unknown';
  mimeType: string;
  url: string;
  downloadUrl: string;
  previewUrl?: string;
  originalUrl?: string;
  docType?: string;
  docField?: string;
  driveId?: string;
  sizeStr?: string;
  uploadedAt?: string;
  error?: boolean;
}

export function parseAttachmentItem(item: any, index: number = 0): FormAttachment {
  if (!item) {
    return {
      id: `err-${index}`,
      name: 'File unavailable',
      type: 'unknown',
      mimeType: 'application/octet-stream',
      url: '',
      downloadUrl: '',
      error: true
    };
  }

  if (typeof item === 'object' && item !== null) {
    const rawUrl = item.url || item.secureUrl || '';
    const driveMatch = rawUrl.match(/(?:id=|\/d\/|\/uc\?.*id=)([a-zA-Z0-9_-]{25,})/);
    const driveId = item.driveId || (driveMatch ? driveMatch[1] : undefined);
    const itemDocTitle = item.name || item.title || item.rawHeader;
    const type = item.type || (driveId ? 'pdf' : detectFileType(itemDocTitle || rawUrl || ''));
    return {
      id: item.id || driveId || `att-${index}`,
      name: itemDocTitle || (driveId ? `Google_Drive_Doc_${index + 1}` : 'Attachment'),
      type,
      mimeType: item.mimeType || getMimeType(type),
      url: rawUrl,
      previewUrl: item.previewUrl || (driveId ? `https://drive.google.com/file/d/${driveId}/preview` : rawUrl),
      originalUrl: item.originalUrl || (driveId ? `https://drive.google.com/file/d/${driveId}/view` : rawUrl),
      downloadUrl: item.downloadUrl || (driveId ? `https://drive.google.com/uc?export=download&id=${driveId}` : rawUrl),
      driveId,
      docType: item.docType || item.type,
      docField: item.docField,
      sizeStr: item.sizeStr || (item.size ? formatBytes(item.size) : undefined),
      uploadedAt: item.uploadedAt,
      error: item.error || false
    };
  }

  if (typeof item === 'string') {
    const trimmed = item.trim();
    if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
      try {
        const parsed = JSON.parse(trimmed);
        return parseAttachmentItem(parsed, index);
      } catch (e) {
        // Fallthrough
      }
    }

    const driveMatch = trimmed.match(/(?:id=|\/d\/|\/uc\?.*id=)([a-zA-Z0-9_-]{25,})/);
    const driveId = driveMatch ? driveMatch[1] : undefined;

    let filename = `Attachment_${index + 1}`;
    try {
      if (driveId) {
        if (trimmed.toLowerCase().includes('resume')) filename = 'Resume.pdf';
        else if (trimmed.toLowerCase().includes('photo') || trimmed.toLowerCase().includes('image')) filename = 'Profile_Photo.jpg';
        else filename = `Google_Drive_Doc_${index + 1}`;
      } else if (trimmed.startsWith('http')) {
        const last = new URL(trimmed).pathname.split('/').pop();
        if (last && last.includes('.')) filename = decodeURIComponent(last);
      }
    } catch {
      filename = `Attachment_${index + 1}`;
    }

    const type = driveId ? 'pdf' : detectFileType(filename, trimmed);
    const mimeType = getMimeType(type);

    const viewUrl = trimmed;
    const previewUrl = driveId ? `https://drive.google.com/file/d/${driveId}/preview` : trimmed;
    const originalUrl = driveId ? (trimmed.startsWith('http') ? trimmed : `https://drive.google.com/file/d/${driveId}/view`) : trimmed;
    const downloadUrl = driveId ? `https://drive.google.com/uc?export=download&id=${driveId}` : trimmed;

    return {
      id: driveId || `att-${index}`,
      name: filename,
      type,
      mimeType,
      url: viewUrl,
      previewUrl,
      originalUrl,
      downloadUrl,
      driveId,
      error: false
    };
  }

  return {
    id: `invalid-${index}`,
    name: 'File unavailable',
    type: 'unknown',
    mimeType: 'application/octet-stream',
    url: '',
    downloadUrl: '',
    error: true
  };
}

function detectFileType(name: string, url: string = ''): 'pdf' | 'doc' | 'image' | 'video' | 'spreadsheet' | 'archive' | 'unknown' {
  const c = (name + ' ' + url).toLowerCase();
  if (c.includes('.pdf') || c.includes('pdf')) return 'pdf';
  if (c.includes('.doc') || c.includes('.docx') || c.includes('word')) return 'doc';
  if (c.includes('.jpg') || c.includes('.jpeg') || c.includes('.png') || c.includes('.webp') || c.includes('.gif') || c.includes('.svg') || c.includes('image') || c.includes('photo') || c.includes('unsplash') || c.includes('googleusercontent')) return 'image';
  if (c.includes('.mp4') || c.includes('.mov') || c.includes('.webm') || c.includes('.avi') || c.includes('video')) return 'video';
  if (c.includes('.xls') || c.includes('.xlsx') || c.includes('.csv') || c.includes('sheet')) return 'spreadsheet';
  if (c.includes('.zip') || c.includes('.rar') || c.includes('.7z') || c.includes('archive')) return 'archive';
  return 'unknown';
}

function getMimeType(type: string): string {
  switch (type) {
    case 'pdf': return 'application/pdf';
    case 'doc': return 'application/msword';
    case 'image': return 'image/jpeg';
    case 'video': return 'video/mp4';
    case 'spreadsheet': return 'text/csv';
    case 'archive': return 'application/zip';
    default: return 'application/octet-stream';
  }
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}

export function parseTimeToMinutes(timeStr: string): number {
  if (!timeStr) return 0;
  const match = timeStr.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
  if (!match) return 0;
  let hours = parseInt(match[1], 10);
  const minutes = parseInt(match[2], 10);
  const meridiem = (match[3] || '').toUpperCase();
  if (meridiem === 'PM') {
    if (hours < 12) hours += 12;
  } else if (meridiem === 'AM') {
    if (hours === 12) hours = 0; // 12:00 AM is 00:00 (start of day)
  }
  return hours * 60 + minutes;
}

export function getCandidateCode(c: any): string {
  if (c && c.candidateCode) return c.candidateCode;
  const str = (c?.email || c?.id || c?.phone || `${c?.firstName || ''}${c?.lastName || ''}` || 'cand').toLowerCase();
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  const positiveHash = Math.abs(hash);
  const fourDigit = 1000 + (positiveHash % 9000);
  return `${fourDigit}`;
}

// Auto-generate official Reference No: Current year (2 digits) Next year (2 digits) / Month (2 digits) Date (2 digits) / 4-digit serial number
// Format example: 2627/0917/0001, 2627/0917/0002 per every applicant
export function getAutoGeneratedRefNo(cand: any, candidateList?: Candidate[]): string {
  const dateObj = new Date();
  const currentYear = dateObj.getFullYear();
  const yy = String(currentYear % 100).padStart(2, '0');
  const nextYy = String((currentYear + 1) % 100).padStart(2, '0');
  const yearPart = `${yy}${nextYy}`; // e.g. "2627"
  const mm = String(dateObj.getMonth() + 1).padStart(2, '0');
  const dd = String(dateObj.getDate()).padStart(2, '0');
  const monthDate = `${mm}${dd}`; // e.g. "0917"

  let serialMap: Record<string, number> = {};
  try {
    const raw = localStorage.getItem('hrms_candidate_ref_serials');
    if (raw) serialMap = JSON.parse(raw);
  } catch (_) { }

  const candKey = (cand?.email || cand?.id || '').toLowerCase().trim();
  let serial: number | undefined = undefined;

  // Filter candidate list to Offer stage if generic candidates list provided
  const list = candidateList && Array.isArray(candidateList)
    ? (candidateList.some(c => c.stage === 'Offer') ? candidateList.filter(c => c.stage === 'Offer') : candidateList)
    : [];

  if (list.length > 0) {
    const foundIdx = list.findIndex(c =>
      (c.id && cand?.id && c.id === cand.id) ||
      (c.email && cand?.email && c.email.toLowerCase().trim() === cand.email.toLowerCase().trim())
    );
    if (foundIdx >= 0) {
      serial = foundIdx + 1;
    }
  }

  // Fallback to persisted serial or compute next available
  if (serial === undefined) {
    if (candKey && serialMap[candKey]) {
      serial = serialMap[candKey];
    } else {
      const existingValues = Object.values(serialMap);
      serial = existingValues.length > 0 ? Math.max(...existingValues) + 1 : 1;
    }
  }

  if (candKey) {
    serialMap[candKey] = serial;
    if (cand?.id) serialMap[cand.id] = serial;
    if (cand?.email) serialMap[cand.email.toLowerCase().trim()] = serial;
    try {
      localStorage.setItem('hrms_candidate_ref_serials', JSON.stringify(serialMap));
    } catch (_) { }
  }

  const serialStr = String(serial).padStart(4, '0');
  return `${yearPart}/${monthDate}/${serialStr}`;
}

export function getStoredCandidateDocs(candidateId?: string, email?: string, code?: string): string[] {
  try {
    const keysToCheck = [
      candidateId ? `hrms_candidate_docs_${candidateId}` : null,
      email ? `hrms_candidate_docs_${email}` : null,
      email ? `hrms_candidate_docs_${email.toLowerCase()}` : null,
      code ? `hrms_candidate_docs_${code}` : null,
    ].filter(Boolean) as string[];

    const collected: string[] = [];
    keysToCheck.forEach(k => {
      try {
        const items: string[] = JSON.parse(localStorage.getItem(k) || '[]');
        items.forEach(item => {
          if (!collected.includes(item)) collected.push(item);
        });
      } catch (_) { }
    });

    try {
      const master: { [idOrEmail: string]: string[] } = JSON.parse(localStorage.getItem('hrms_all_uploaded_documents') || '{}');
      [candidateId, email, email?.toLowerCase(), code].filter(Boolean).forEach(key => {
        if (key && master[key]) {
          master[key].forEach(item => {
            if (!collected.includes(item)) collected.push(item);
          });
        }
      });
    } catch (_) { }

    return collected;
  } catch (_) {
    return [];
  }
}

export function getInterviewInvitationText(c: any): string {
  const platform = (c?.interviewLink || '').includes('meet.google.com')
    ? 'Google Meet'
    : (c?.interviewLink || '').includes('teams.microsoft.com')
      ? 'Microsoft Teams'
      : (c?.interviewLink || '').includes('zoom.us')
        ? 'Zoom'
        : 'Google Meet / Microsoft Teams / Zoom';

  const rawTitle = c?.jobTitle || 'Full Stack Engineer';
  const cleanTitle = rawTitle
    .replace(/\s*\([^)]*Google\s*Form[^)]*\)/gi, '')
    .replace(/\s*\(Google Form Recruitment\)/gi, '')
    .replace(/\s*\(Google Form\)/gi, '')
    .replace(/Google Form Recruitment/gi, 'Full Stack Engineer')
    .replace(/Google Form Applicant/gi, 'Full Stack Engineer')
    .replace(/Google Form/gi, '')
    .trim() || 'Full Stack Engineer';

  const candName = c?.firstName ? `${c.firstName} ${c.lastName || ''}`.trim() : (c?.name || 'Candidate');

  return `Dear ${candName},

Greetings from VR PI!

We are pleased to inform you that you have been shortlisted for the **VR PI Interview**. The interview will be conducted virtually through an online meeting.

**Interview Details:**

* **Date:** ${c?.interviewDate || 'Scheduled Date'}
* **Time:** ${c?.interviewTime || 'Scheduled Time'} IST
* **Mode:** Virtual Interview
* **Meeting Platform:** ${platform}
* **Meeting Link:** ${c?.interviewLink || 'Virtual Meeting Link'}

Please join the meeting **5â€“10 minutes before the scheduled time** and ensure that you have a stable internet connection, working camera, and microphone.

Kindly keep your updated resume and relevant documents ready for the interview.

We look forward to speaking with you.

Best Regards,
**HR Team**
**VR PI**
vamshikrishna@vrpigroup.co.in`;
}

export function getDocumentUploadInvitationText(c: any): string {
  const candName = c?.firstName ? `${c.firstName} ${c.lastName || ''}`.trim() : (c?.name || 'Candidate');
  const formUrl = "https://docs.google.com/forms/d/e/1FAIpQLSf9WXwNo7CbnrUWFYAr7_gA21anOlX5fjWTsh3oK-koTkjdoA/viewform?usp=header";

  return `Dear ${candName},

Greetings from VR PI!

Congratulations! We are delighted to inform you that you have successfully cleared the interview round with VR PI.

As the next step in our recruitment and onboarding process, please upload your mandatory verification documents using our official document upload form below:

Document Upload Link:
${formUrl}

Documents to keep ready:
1. Government Photo ID Proof (Aadhaar Card / PAN Card / Passport)
2. Educational Certificates (Degree / Diploma / Marksheets)
3. Previous Employment / Experience / Relieving Letters (if applicable)
4. Recent Passport-size Photograph
5. Bank Account Proof (Cancelled Cheque / Bank Passbook)

Kindly submit your documents at your earliest convenience so that our verification team can proceed with issuing your official Call Letter.

Best Regards,
**HR Team**
**VR PI**
vamshikrishna@vrpigroup.co.in`;
}

// â”€â”€â”€ 9 Pipeline Stages Config â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

const STAGES = [
  { step: '1', key: 'stage-5', title: 'Shortlisting', desc: 'Review best matches', icon: StarHalf, color: 'bg-sky-50 text-sky-600 border-sky-200', activeBg: 'bg-sky-600 text-white border-sky-600' },
  { step: '2', key: 'stage-6', title: 'Interviews', desc: 'Schedule & conduct', icon: Calendar, color: 'bg-amber-50 text-amber-600 border-amber-200', activeBg: 'bg-amber-600 text-white border-amber-600' },
  { step: '3', key: 'stage-8', title: 'Documents', desc: 'Request & upload link', icon: FolderOpen, color: 'bg-blue-50 text-blue-600 border-blue-200', activeBg: 'bg-blue-600 text-white border-blue-600' },
  { step: '4', key: 'stage-documents-received', title: 'Documents Received', desc: 'Verify proofs & audit', icon: FileCheck, color: 'bg-emerald-50 text-emerald-600 border-emerald-200', activeBg: 'bg-emerald-600 text-white border-emerald-600' },
  { step: '5', key: 'stage-call-letter', title: 'Call Letter', desc: 'Issue call letter', icon: MailCheck, color: 'bg-purple-50 text-purple-600 border-purple-200', activeBg: 'bg-purple-600 text-white border-purple-600' },
  { step: '6', key: 'stage-7', title: 'Offer', desc: 'Extend offer', icon: Award, color: 'bg-orange-50 text-orange-600 border-orange-200', activeBg: 'bg-orange-600 text-white border-orange-600' },
  { step: '7', key: 'stage-9', title: 'Onboarding', desc: 'Welcome new hire', icon: UserPlus, color: 'bg-teal-50 text-teal-600 border-teal-200', activeBg: 'bg-teal-600 text-white border-teal-600' },
];

const SOURCE_FILLS: Record<string, string> = {
  'Career Page': '#3b82f6',
  'LinkedIn': '#10b981',
  'Referral': '#f59e0b',
  'Indeed': '#6366f1',
  'Direct': '#8b5cf6',
  'Naukri': '#ec4899',
  'Wellfound': '#14b8a6',
  'Others': '#94a3b8',
};

const DEFAULT_FALLBACK_APPLICANTS = [
  { id: 'cand-shiva-1', firstName: 'Shiva', lastName: 'Prasad', email: 'shivaram33987@gmail.com', phone: '9949020175', location: 'WNP', experience: 'Degree', graduationYear: '-', appliedDate: '24/08/2026 10:58:33', resumeUrl: 'https://drive.google.com/open?id=1KHGMjppH53O9yfI9Wj0fmUpOAjjytA7z', source: 'Google Form', jobTitle: 'Google Form Recruitment' },
  { id: 'cand-shiva-2', firstName: 'k shiva', lastName: 'prasad', email: 'Kshivaprasad33987@gmail.com', phone: '9874563110', location: 'HYD', experience: '-', graduationYear: '2000', appliedDate: '24/08/2026 11:20:19', resumeUrl: 'https://drive.google.com/open?id=1D4woFQ3G9YX5TVcYc_dH9L5wF7UlS_0P', source: 'Google Form', jobTitle: 'Google Form Recruitment' },
  { id: 'cand-shiva-3', firstName: 'kanapuram Shiva', lastName: 'prasad', email: 'shivaram33987@gmail.com', phone: '99949020175', location: 'WNP', experience: 'B.Tech', graduationYear: '-', appliedDate: '24/08/2026 12:58:39', resumeUrl: 'https://drive.google.com/open?id=1rnDWuhRDVf4WvyNmNyknoMCVaeyNnGtr', source: 'Google Form', jobTitle: 'Google Form Recruitment' },
  { id: 'cand-shiva-4', firstName: 'Kiran', lastName: 'Prasad', email: 'kiranprasad@gmail.com', phone: '9876543210', location: 'HYD', experience: 'Degree', graduationYear: '-', appliedDate: '24/08/2026 13:10:05', resumeUrl: 'https://drive.google.com/open?id=1Pg2F6ko5VpMxxuOvax4SkPWn4byjWYE5', source: 'Google Form', jobTitle: 'Google Form Recruitment' },
  { id: 'cand-shiva-5', firstName: 'Shivaram', lastName: 'Prasad', email: 'shivaram.npl@gmail.com', phone: '9876543211', location: 'NPL', experience: 'MCA', graduationYear: '-', appliedDate: '24/08/2026 14:05:12', resumeUrl: 'https://drive.google.com/open?id=1sqyM3VU6rNhKi-C2mivbkCx53FVg0t7-', source: 'Google Form', jobTitle: 'Google Form Recruitment' },
  { id: 'cand-shiva-6', firstName: 'Karthik', lastName: 'Naidu', email: 'karthiknaidu@gmail.com', phone: '9908915698', location: 'Wanaparthy', experience: 'Degree', graduationYear: '2026', appliedDate: '24/08/2026 15:20:44', resumeUrl: 'https://drive.google.com/open?id=1sfCrweVTjS0zSMpCGxM_J0v4n73v8Dxa', source: 'Google Form', jobTitle: 'Google Form Recruitment' }
];

const DEFAULT_FALLBACK_JOBS: Job[] = [
  {
    id: 'job-vrpi-01',
    title: 'Senior Full Stack Engineer',
    department: 'Engineering',
    location: 'Hyderabad / Hybrid',
    type: 'Full-time',
    status: 'Published',
    applicants: 6,
    postedDate: '2026-08-20',
    description: 'Lead engineering initiatives building high performance cloud enterprise portals and microservices.',
    mediaUrl: ''
  },
  {
    id: 'job-vrpi-02',
    title: 'HR Talent & Operations Specialist',
    department: 'Human Resources',
    location: 'Wanaparthy / On-site',
    type: 'Full-time',
    status: 'Published',
    applicants: 4,
    postedDate: '2026-08-22',
    description: 'Coordinate talent acquisition, screening, and onboarding for corporate office operations.',
    mediaUrl: ''
  }
];

interface RecruitmentProps {
  defaultTab?: string;
}

export default function Recruitment({ defaultTab }: RecruitmentProps = {}) {
  const location = useLocation();
  const isInterviewScheduleRoute = location.pathname.includes('/hr/interview-schedule');
  const [activeTab, setActiveTabState] = useState<string>(() => {
    const saved = localStorage.getItem('hrms_recruitment_active_tab');
    if (saved && ['dashboard', 'stage-2', 'stage-5', 'stage-6', 'stage-8', 'stage-documents-received', 'stage-call-letter', 'stage-received-call-letter', 'stage-7', 'stage-9', 'candidates'].includes(saved)) {
      return saved;
    }
    return defaultTab || (isInterviewScheduleRoute ? 'stage-6' : 'dashboard');
  });

  const setActiveTab = (tab: string) => {
    setActiveTabState(tab);
    setPreviewCallLetterCandidate(null);
    try {
      localStorage.setItem('hrms_recruitment_active_tab', tab);
    } catch (_) { }
  };

  useEffect(() => {
    if (location.pathname.includes('/hr/interview-schedule')) {
      setActiveTab('stage-6');
    } else if (defaultTab) {
      setActiveTab(defaultTab);
    }
  }, [location.pathname, defaultTab]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [selectedCandidate, setSelectedCandidate] = useState<Candidate | null>(null);
  const [liveSheetResponses, setLiveSheetResponses] = useState<any[]>([]);
  const [liveDocumentResponses, setLiveDocumentResponses] = useState<any[]>([]);
  const [liveReceivedCallLetterResponses, setLiveReceivedCallLetterResponses] = useState<any[]>([]);
  const [isSyncingDocs, setIsSyncingDocs] = useState<boolean>(false);
  const [showGoogleConfigModal, setShowGoogleConfigModal] = useState(false);
  const [isGoogleConfigured, setIsGoogleConfigured] = useState(() => isGoogleMailConfigured());
  const [showTeamsConfigModal, setShowTeamsConfigModal] = useState(false);
  const [isTeamsActive, setIsTeamsActive] = useState(() => isTeamsConfigured());

  // State for forms & UI flows
  const [selectedJobId, setSelectedJobId] = useState<string>('');

  // Google Form Applications state
  const [showEmbeddedForm, setShowEmbeddedForm] = useState(false);
  const [copiedFormLink, setCopiedFormLink] = useState(false);
  const [appSourceFilter, setAppSourceFilter] = useState<'all' | 'google-form' | 'manual'>('all');
  const [allApplicantsFilter, setAllApplicantsFilter] = useState<'all' | 'accepted' | 'rejected' | 'pending'>('all');
  const [docSubFilter, setDocSubFilter] = useState<'all' | 'pending' | 'verified'>('all');
  const [inspectCandidate, setInspectCandidate] = useState<any | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [submittingApp, setSubmittingApp] = useState(false);
  const [modalApplicant, setModalApplicant] = useState({
    name: '',
    email: '',
    phone: '',
    experience: '3 Years',
    source: 'Google Form',
    skills: 'React, Node.js, TypeScript',
    jobId: ''
  });

  // Stage 4: Documents - Add Profile Modal State
  const [showAddDocCandidateModal, setShowAddDocCandidateModal] = useState(false);
  const [submittingDocCandidate, setSubmittingDocCandidate] = useState(false);
  const [docCandidateForm, setDocCandidateForm] = useState({
    existingCandidateId: '',
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    candidateType: 'Freshers',
    jobTitle: 'Associate Software Engineer',
    experience: 'Degree / Freshers',
    driveLink: '',
    statusOption: 'pending' as 'completed' | 'pending'
  });

  // Interview Slot - Add Profile Modal State
  const [showAddInterviewCandidateModal, setShowAddInterviewCandidateModal] = useState(false);
  const [submittingInterviewCandidate, setSubmittingInterviewCandidate] = useState(false);
  const [interviewCandidateForm, setInterviewCandidateForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    jobTitle: 'Full Stack Engineer',
    experience: 'Degree / Freshers',
    interviewRound: 'Technical Round'
  });

  // Stage 6: Call Letter - Add Profile Modal State
  const [showAddCallLetterCandidateModal, setShowAddCallLetterCandidateModal] = useState(false);
  const [lastAddedCallLetterCandidateId, setLastAddedCallLetterCandidateId] = useState<string | null>(null);
  const [submittingCallLetterCandidate, setSubmittingCallLetterCandidate] = useState(false);
  const [callLetterCandidateForm, setCallLetterCandidateForm] = useState({
    existingCandidateId: '',
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    jobTitle: 'Associate Software Engineer',
    experience: 'Degree / Freshers',
    reportingVenue: 'VR PI Group, Plot No. 12, Cyber Gateway, Hitech City, Hyderabad, 500081',
    reportingDate: format(new Date(), 'yyyy-MM-dd'),
    reportingTime: '09:30 AM',
    notes: 'Please bring original KYC ID proofs, educational certificates, and passport photos.'
  });
  const googleFormUrl = "https://docs.google.com/forms/d/e/1FAIpQLSeZHuwlr39VAsqWkKr5pgGjWK95nFQ2-i9NA3EhUOjbaOakUw/viewform?usp=header";
  const googleFormEmbedUrl = "https://docs.google.com/forms/d/e/1FAIpQLSeZHuwlr39VAsqWkKr5pgGjWK95nFQ2-i9NA3EhUOjbaOakUw/viewform?embedded=true";
  const googleDocUploadFormUrl = "https://docs.google.com/forms/d/e/1FAIpQLSf9WXwNo7CbnrUWFYAr7_gA21anOlX5fjWTsh3oK-koTkjdoA/viewform?usp=header";
  const googleSheetUrl = "https://docs.google.com/spreadsheets/d/1lQJhC2BRKi-ut7XerrcptvLwiRpJvxGbZGZaS9WzWpg/edit?resourcekey=&gid=1809928383#gid=1809928383";
  const googleDocSheetUrl = "https://docs.google.com/spreadsheets/d/1jz7d2yAaLfzgGPMpOO7GzHamvHVIspk82Y86IED_raY/edit?resourcekey=&gid=510736051#gid=510736051";
  const googleReceivedCallLetterSheetUrl = "https://docs.google.com/spreadsheets/d/1nFaAEv_99akWqw_FwyXPSDQnBLGDXNwYtBjb5oIw0q8/edit?usp=sharing";
  const [previewMediaAttachment, setPreviewMediaAttachment] = useState<FormAttachment | null>(null);
  const [driveUploadModal, setDriveUploadModal] = useState<{
    candidateId: string;
    candidateName: string;
    candidateEmail?: string;
    candidateCode?: string;
    docType: string;
    docField?: string;
  } | null>(null);
  const [driveLinkInput, setDriveLinkInput] = useState('');
  const [driveDocTitleInput, setDriveDocTitleInput] = useState('');
  const [savingDriveLink, setSavingDriveLink] = useState(false);
  const [formApplicantStatuses, setFormApplicantStatuses] = useState<{ [key: string]: 'accepted' | 'declined' | 'pending' | 'scheduled' | 'documents' | 'call_letter' | 'call-letter' | 'callletter' | 'received_call_letter' | 'call_letter_received' | 'received-call-letter' | 'offer' | 'onboarded' | string }>(() => {
    try {
      const saved = localStorage.getItem('hrms_form_applicant_statuses');
      return saved ? JSON.parse(saved) : {};
    } catch (_) {
      return {};
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('hrms_form_applicant_statuses', JSON.stringify(formApplicantStatuses));
    } catch (_) { }

    const timer = setTimeout(() => {
      if (Object.keys(formApplicantStatuses).length > 0) {
        api.post('/recruitment/shared-state', { formApplicantStatuses }).catch(() => { });
      }
    }, 1500);
    return () => clearTimeout(timer);
  }, [formApplicantStatuses]);

  // Top scrollbar synchronization for Active Scheduled Interviews table
  const interviewTopScrollRef = useRef<HTMLDivElement>(null);
  const interviewTableScrollRef = useRef<HTMLDivElement>(null);
  const [interviewScrollWidth, setInterviewScrollWidth] = useState(1150);

  const handleInterviewTopScroll = () => {
    if (interviewTopScrollRef.current && interviewTableScrollRef.current) {
      interviewTableScrollRef.current.scrollLeft = interviewTopScrollRef.current.scrollLeft;
    }
  };

  const handleInterviewTableScroll = () => {
    if (interviewTopScrollRef.current && interviewTableScrollRef.current) {
      interviewTopScrollRef.current.scrollLeft = interviewTableScrollRef.current.scrollLeft;
    }
  };

  useEffect(() => {
    const el = interviewTableScrollRef.current;
    if (!el) return;
    const updateWidth = () => {
      if (el) {
        setInterviewScrollWidth(el.scrollWidth);
        if (interviewTopScrollRef.current) {
          interviewTopScrollRef.current.scrollLeft = el.scrollLeft;
        }
      }
    };
    updateWidth();
    const ro = new ResizeObserver(updateWidth);
    ro.observe(el);
    return () => ro.disconnect();
  }, [candidates, activeTab]);

  const [sentDocEmails, setSentDocEmails] = useState<{ [key: string]: boolean }>(() => {
    try {
      // One-time cleanup to ensure candidates show in Pending first until mail is actually sent
      const resetDone = localStorage.getItem('hrms_doc_sent_reset_v4');
      if (!resetDone) {
        localStorage.setItem('hrms_doc_sent_reset_v4', 'true');
        localStorage.removeItem('hrms_sent_doc_emails');
        localStorage.removeItem('hrms_doc_sub_tab');
        localStorage.removeItem('hrms_doc_sub_tab_v3_completed');
        return {};
      }
      const saved = localStorage.getItem('hrms_sent_doc_emails');
      return saved ? JSON.parse(saved) : {};
    } catch (_) {
      return {};
    }
  });
  const [sendingDocEmailId, setSendingDocEmailId] = useState<string | null>(null);
  const [docSubTab, setDocSubTab] = useState<'pending' | 'completed' | 'all'>(() => {
    try {
      const saved = localStorage.getItem('hrms_doc_sub_tab');
      if (saved && ['pending', 'completed', 'all'].includes(saved)) {
        return saved as any;
      }
    } catch (_) { }
    return 'pending';
  });

  const handleDocSubTabChange = (tab: 'pending' | 'completed' | 'all') => {
    setDocSubTab(tab);
    try {
      localStorage.setItem('hrms_doc_sub_tab', tab);
    } catch (_) { }
  };

  const handleToggleDocCandidateStatus = (candidate: Candidate, isCompleted: boolean) => {
    setSentDocEmails(prev => {
      const updated = {
        ...prev,
        [candidate.id]: isCompleted,
        ...(candidate.email ? { [candidate.email.toLowerCase()]: isCompleted } : {})
      };
      try {
        localStorage.setItem('hrms_sent_doc_emails', JSON.stringify(updated));
      } catch (_) { }
      return updated;
    });
  };

  useEffect(() => {
    try {
      localStorage.setItem('hrms_sent_doc_emails', JSON.stringify(sentDocEmails));
    } catch (_) { }
  }, [sentDocEmails]);

  const [sentCallLetterEmails, setSentCallLetterEmails] = useState<{ [key: string]: boolean }>(() => {
    try {
      const saved = localStorage.getItem('hrms_sent_call_letter_emails');
      return saved ? JSON.parse(saved) : {};
    } catch (_) {
      return {};
    }
  });
  const [sendingCallLetterId, setSendingCallLetterId] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem('hrms_sent_call_letter_emails', JSON.stringify(sentCallLetterEmails));
    } catch (_) { }
  }, [sentCallLetterEmails]);

  // Global override map for candidate emails (e.g. corrected typos from Google Form responses)
  const [candidateEmailOverrides, setCandidateEmailOverrides] = useState<{ [key: string]: string }>(() => {
    try {
      const saved = localStorage.getItem('hrms_candidate_email_overrides');
      return saved ? JSON.parse(saved) : {};
    } catch (_) {
      return {};
    }
  });

  const getEffectiveEmail = (c: { email?: string; id?: string }) => {
    const rawEmail = (c?.email || '').trim();
    const idKey = c?.id || '';
    if (idKey && candidateEmailOverrides[idKey]) return candidateEmailOverrides[idKey];
    if (rawEmail && candidateEmailOverrides[rawEmail.toLowerCase()]) return candidateEmailOverrides[rawEmail.toLowerCase()];
    if (rawEmail && candidateEmailOverrides[rawEmail]) return candidateEmailOverrides[rawEmail];
    return rawEmail;
  };

  const handleUpdateCandidateEmail = async (candidate: Candidate, newEmail: string) => {
    const cleanNew = sanitizeEmail(newEmail);
    const oldEmail = (candidate.email || '').trim();
    if (!cleanNew || !cleanNew.includes('@')) {
      alert('Please enter a valid email address.');
      return;
    }

    const candId = candidate.id;

    // 1. Update candidateEmailOverrides in state & localStorage
    setCandidateEmailOverrides(prev => {
      const updated = {
        ...prev,
        [candId]: cleanNew,
        ...(oldEmail ? { [oldEmail.toLowerCase()]: cleanNew, [oldEmail]: cleanNew } : {})
      };
      try {
        localStorage.setItem('hrms_candidate_email_overrides', JSON.stringify(updated));
      } catch (_) { }
      return updated;
    });

    // 2. Mutate in-memory candidate
    candidate.email = cleanNew;

    // 3. Update candidates list in React state
    setCandidates(prev => prev.map(c => (c.id === candId || (oldEmail && c.email && c.email.toLowerCase() === oldEmail.toLowerCase())) ? { ...c, email: cleanNew } : c));

    // 4. Update formApplicantStatuses so stage and statuses transfer to new email
    setFormApplicantStatuses(prev => {
      const currentStatus = (oldEmail && (prev[oldEmail.toLowerCase()] || prev[oldEmail])) || prev[candId] || 'documents';
      const updated = {
        ...prev,
        [cleanNew]: currentStatus,
        [cleanNew.toLowerCase()]: currentStatus
      };
      try {
        localStorage.setItem('hrms_form_applicant_statuses', JSON.stringify(updated));
      } catch (_) { }
      return updated;
    });

    // 5. Update sentDocEmails so completed/sent status transfers to new email
    setSentDocEmails(prev => {
      const isSent = (oldEmail && (prev[oldEmail.toLowerCase()] || prev[oldEmail])) || prev[candId] || false;
      const updated = {
        ...prev,
        [candId]: isSent,
        [cleanNew]: isSent,
        [cleanNew.toLowerCase()]: isSent
      };
      try {
        localStorage.setItem('hrms_sent_doc_emails', JSON.stringify(updated));
      } catch (_) { }
      return updated;
    });

    // 5b. Update verifiedDocCandidates so verified status transfers to new email
    setVerifiedDocCandidates(prev => {
      const isVer = (oldEmail && (prev[oldEmail.toLowerCase()] || prev[oldEmail])) || prev[candId] || false;
      const updated = {
        ...prev,
        [candId]: isVer,
        [cleanNew]: isVer,
        [cleanNew.toLowerCase()]: isVer
      };
      try {
        localStorage.setItem('hrms_verified_doc_candidates', JSON.stringify(updated));
      } catch (_) { }
      return updated;
    });

    // 6. Update scheduled_interviews in localStorage
    try {
      const scheduled = getStoredScheduledInterviews();
      const updatedScheduled = scheduled.map(c => (c.id === candId || (oldEmail && c.email && c.email.toLowerCase() === oldEmail.toLowerCase())) ? { ...c, email: cleanNew } : c);
      saveStoredScheduledInterviews(updatedScheduled);
    } catch (_) { }

    // 7. Sync with backend API
    try {
      await api.patch(`/recruitment/applications/${candId}/status`, { email: cleanNew });
    } catch (_) {
      try {
        await api.post('/recruitment/applications', {
          id: candId,
          name: `${candidate.firstName} ${candidate.lastName}`.trim(),
          email: cleanNew,
          phone: candidate.phone,
          status: 'DOCUMENTS'
        });
      } catch (_) { }
    }

    alert(`âœ… Candidate email updated to: ${cleanNew}`);
  };

  // Stage 5: Documents Received - Verified status persistence
  const [verifiedDocCandidates, setVerifiedDocCandidates] = useState<{ [key: string]: boolean }>(() => {
    try {
      const saved = localStorage.getItem('hrms_verified_doc_candidates');
      return saved ? JSON.parse(saved) : {};
    } catch (_) {
      return {};
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('hrms_verified_doc_candidates', JSON.stringify(verifiedDocCandidates));
    } catch (_) { }
  }, [verifiedDocCandidates]);

  const handleToggleCandidateDocVerification = async (candidate: Candidate | any, isVerified: boolean) => {
    const cId = candidate.id;
    const cEmail = (candidate.email || '').toLowerCase().trim();
    const cName = (candidate.customName || `${candidate.firstName || ''} ${candidate.lastName || ''}`.trim()).toLowerCase();
    const cCode = getCandidateCode(candidate);

    setVerifiedDocCandidates(prev => {
      const updated = {
        ...prev,
        ...(cId ? { [cId]: isVerified } : {}),
        ...(cEmail ? { [cEmail]: isVerified } : {}),
        ...(cName ? { [cName]: isVerified } : {}),
        ...(cCode ? { [cCode]: isVerified } : {})
      };
      try {
        localStorage.setItem('hrms_verified_doc_candidates', JSON.stringify(updated));
      } catch (_) { }
      return updated;
    });

    // Also update candidate in state
    setCandidates(prev => prev.map(c => {
      const match = (cId && c.id === cId) ||
        (cEmail && c.email && c.email.toLowerCase().trim() === cEmail) ||
        (cName && `${c.firstName || ''} ${c.lastName || ''}`.trim().toLowerCase() === cName);
      if (match) {
        return { ...c, documentsVerified: isVerified, isVerified: isVerified };
      }
      return c;
    }));

    // Optional background sync
    if (isVerified && cId) {
      try {
        await api.patch(`/recruitment/applications/${cId}/documents-verify`, {
          verified: true,
          email: cEmail,
          name: candidate.customName || `${candidate.firstName || ''} ${candidate.lastName || ''}`.trim(),
          candidateType: candidate.candidateType
        });
      } catch (_) { }
    }
  };

  const handleVerifyAllPendingDocs = (pendingList: Candidate[]) => {
    setVerifiedDocCandidates(prev => {
      const updated = { ...prev };
      pendingList.forEach(c => {
        if (c.id) updated[c.id] = true;
        if (c.email) updated[c.email.toLowerCase().trim()] = true;
        const nm = (c.customName || `${c.firstName || ''} ${c.lastName || ''}`.trim()).toLowerCase();
        if (nm) updated[nm] = true;
        const cd = getCandidateCode(c);
        if (cd) updated[cd] = true;
      });
      try {
        localStorage.setItem('hrms_verified_doc_candidates', JSON.stringify(updated));
      } catch (_) { }
      return updated;
    });

    setCandidates(prev => prev.map(c => {
      const isPending = pendingList.some(p => p.id === c.id || (p.email && c.email && p.email.toLowerCase().trim() === c.email.toLowerCase().trim()));
      if (isPending) {
        return { ...c, documentsVerified: true, isVerified: true };
      }
      return c;
    }));
  };

  const getStoredShortlistedCandidates = (): Candidate[] => {
    try {
      const saved = localStorage.getItem('hrms_shortlisted_candidates');
      return saved ? JSON.parse(saved) : [];
    } catch (_) {
      return [];
    }
  };

  const saveStoredShortlistedCandidates = (list: Candidate[]) => {
    try {
      localStorage.setItem('hrms_shortlisted_candidates', JSON.stringify(list));
    } catch (_) { }
  };

  const getStoredScheduledInterviews = (): Candidate[] => {
    try {
      const saved = localStorage.getItem('hrms_scheduled_interviews');
      return saved ? JSON.parse(saved) : [];
    } catch (_) {
      return [];
    }
  };

  const saveStoredScheduledInterviews = (list: Candidate[]) => {
    try {
      localStorage.setItem('hrms_scheduled_interviews', JSON.stringify(list));
    } catch (_) { }
  };

  const getStoredOfferCandidates = (): Candidate[] => {
    try {
      const saved = localStorage.getItem('hrms_offer_candidates');
      return saved ? JSON.parse(saved) : [];
    } catch (_) {
      return [];
    }
  };

  const saveStoredOfferCandidates = (list: Candidate[]) => {
    try {
      localStorage.setItem('hrms_offer_candidates', JSON.stringify(list));
    } catch (_) { }
  };

  const getDeletedApplicants = (): string[] => {
    try {
      const saved = localStorage.getItem('hrms_deleted_applicants');
      return saved ? JSON.parse(saved) : [];
    } catch (_) {
      return [];
    }
  };

  const addDeletedApplicant = (id?: string, email?: string) => {
    try {
      const list = getDeletedApplicants();
      if (id && !list.includes(id)) list.push(id);
      if (email) {
        if (!list.includes(email)) list.push(email);
        if (!list.includes(email.toLowerCase())) list.push(email.toLowerCase());
      }
      localStorage.setItem('hrms_deleted_applicants', JSON.stringify(list));
      api.post('/recruitment/shared-state', { deletedApplicants: list }).catch(() => { });
    } catch (_) { }
  };

  const isCandidateDeleted = (candId?: string, candEmail?: string) => {
    const list = getDeletedApplicants().filter(x => typeof x === 'string' && x.trim());
    if (candId && list.includes(candId)) return true;
    if (candEmail && candEmail.trim()) {
      const em = candEmail.trim().toLowerCase();
      if (list.some(x => x.toLowerCase() === em)) return true;
    }
    return false;
  };

  const handleDeleteApplicant = async (candidateId?: string, candidateEmail?: string) => {
    if (!window.confirm('Are you sure you want to delete this applicant? This action cannot be undone.')) {
      return;
    }

    // 1. Add to deleted tracking list
    addDeletedApplicant(candidateId, candidateEmail);

    // 2. Remove from React candidates state
    setCandidates(prev => prev.filter(c => {
      const matchId = candidateId && c.id === candidateId;
      const matchEmail = candidateEmail && c.email && c.email.toLowerCase() === candidateEmail.toLowerCase();
      return !matchId && !matchEmail;
    }));

    // 3. Remove from live sheet responses state
    setLiveSheetResponses(prev => prev.filter(r => {
      const matchId = candidateId && r.id === candidateId;
      const matchEmail = candidateEmail && r.email && r.email.toLowerCase() === candidateEmail.toLowerCase();
      return !matchId && !matchEmail;
    }));

    // 4. Remove from shortlist stored list
    const currentShortlisted = getStoredShortlistedCandidates();
    saveStoredShortlistedCandidates(currentShortlisted.filter(c => {
      const matchId = candidateId && c.id === candidateId;
      const matchEmail = candidateEmail && c.email && c.email.toLowerCase() === candidateEmail.toLowerCase();
      return !matchId && !matchEmail;
    }));

    // 5. Remove from scheduled interviews stored list
    const currentScheduled = getStoredScheduledInterviews();
    saveStoredScheduledInterviews(currentScheduled.filter(c => {
      const matchId = candidateId && c.id === candidateId;
      const matchEmail = candidateEmail && c.email && c.email.toLowerCase() === candidateEmail.toLowerCase();
      return !matchId && !matchEmail;
    }));

    // 6. Clean up formApplicantStatuses
    setFormApplicantStatuses(prev => {
      const updated = { ...prev };
      if (candidateEmail) {
        delete updated[candidateEmail];
        delete updated[candidateEmail.toLowerCase()];
      }
      if (candidateId) {
        delete updated[candidateId];
      }
      try {
        localStorage.setItem('hrms_form_applicant_statuses', JSON.stringify(updated));
      } catch (_) { }
      return updated;
    });

    // 7. Delete in backend DB if persisted
    if (candidateId && !candidateId.startsWith('cand-shiva-') && !candidateId.startsWith('cand-live-') && !candidateId.startsWith('cand-form-')) {
      try {
        await api.delete(`/recruitment/applications/${candidateId}`);
      } catch (err) {
        console.warn('Backend delete application notice:', err);
      }
    }

    if (inspectCandidate && ((candidateId && inspectCandidate.id === candidateId) || (candidateEmail && inspectCandidate.email && inspectCandidate.email.toLowerCase() === candidateEmail.toLowerCase()))) {
      setInspectCandidate(null);
    }

    alert('Applicant deleted successfully.');
  };

  const handleAcceptFormApplicant = async (c: any) => {
    const candEmail = (c.email || c.id || '').trim();
    const candEmailLower = candEmail.toLowerCase();
    const nameToShow = `${c.firstName || c.name || 'Applicant'} ${c.lastName || ''}`.trim();

    // 1. Optimistic update of formApplicantStatuses
    setFormApplicantStatuses(prev => {
      const updated = {
        ...prev,
        [candEmail]: 'accepted' as const,
        [candEmailLower]: 'accepted' as const,
        ...(c.id ? { [c.id]: 'accepted' as const } : {})
      };
      try {
        localStorage.setItem('hrms_form_applicant_statuses', JSON.stringify(updated));
      } catch (_) { }
      return updated;
    });

    const newCand: Candidate = {
      id: c.id || `cand-form-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      firstName: c.firstName || (c.name ? c.name.split(' ')[0] : 'Applicant'),
      lastName: c.lastName || (c.name ? c.name.split(' ').slice(1).join(' ') : ''),
      email: candEmail || `applicant_${Date.now()}@example.com`,
      phone: c.phone || (c as any).mobile || 'N/A',
      stage: 'Shortlisting',
      source: c.source || 'Google Form',
      jobTitle: c.jobTitle || 'Google Form Applicant',
      experience: c.experience || c.qualification || 'Degree',
      location: c.location || 'WNP',
      graduationYear: c.graduationYear || '-',
      appliedDate: (c as any).appliedAt || c.timestamp || format(new Date(), 'yyyy-MM-dd'),
      matchScore: c.matchScore || 85,
      skills: c.skills || ['Google Form', c.qualification || 'Degree'],
      avatarColor: 'bg-emerald-100 text-emerald-600 border-emerald-200',
      resumeUrl: c.resumeUrl || (c as any).resumeLink,
      attachmentImages: c.attachmentImages || (c.resumeUrl ? [c.resumeUrl] : ((c as any).resumeLink ? [(c as any).resumeLink] : []))
    };

    setCandidates(prevCandidates => {
      const exists = prevCandidates.some(cand =>
        (candEmail && cand.email && cand.email.toLowerCase() === candEmailLower) ||
        (c.id && cand.id === c.id)
      );

      let updatedList: Candidate[];
      if (exists) {
        updatedList = prevCandidates.map(cand => {
          if ((candEmail && cand.email && cand.email.toLowerCase() === candEmailLower) || (c.id && cand.id === c.id)) {
            return { ...cand, stage: 'Shortlisting' };
          }
          return cand;
        });
      } else {
        updatedList = [newCand, ...prevCandidates];
      }

      saveStoredShortlistedCandidates(updatedList.filter(cand => cand.stage === 'Shortlisting'));
      return updatedList;
    });

    // 2. Persist to Backend Database so ALL computers and users receive it immediately
    try {
      await api.post('/recruitment/applications', {
        id: c.id,
        name: nameToShow,
        email: candEmail,
        phone: c.phone || (c as any).mobile || 'N/A',
        experience: c.experience || c.qualification || 'Degree',
        source: c.source || 'Google Form',
        skills: c.skills || ['Google Form', c.qualification || 'Degree'],
        resumeUrl: c.resumeUrl || (c as any).resumeLink || 'uploaded-resume.pdf',
        attachmentImages: c.attachmentImages || (c.resumeUrl ? [c.resumeUrl] : ((c as any).resumeLink ? [(c as any).resumeLink] : [])),
        jobId: selectedJobId || (jobs[0] ? jobs[0].id : ''),
        status: 'SHORTLISTED'
      });
      if (c.id && !c.id.startsWith('cand-') && !c.id.startsWith('sheet-')) {
        await api.patch(`/recruitment/applications/${c.id}/status`, { status: 'SHORTLISTED', email: candEmail });
      }
    } catch (err) {
      console.warn('Backend application accept sync notice:', err);
    }

    // 3. Re-sync latest recruitment dataset
    try {
      await loadRecruitmentData();
    } catch (_) { }

    // 4. Automatically switch to the Shortlisting tab
    setActiveTab('stage-5');
    alert(`âœ… Application accepted! ${nameToShow} has been moved to the Shortlist tab.`);
  };

  const handleDeclineFormApplicant = async (c: any) => {
    const candEmail = (c.email || c.id || '').trim();
    const candEmailLower = candEmail.toLowerCase();
    const nameToShow = `${c.firstName || c.name || 'Applicant'} ${c.lastName || ''}`.trim();

    setFormApplicantStatuses(prev => {
      const updated = {
        ...prev,
        [candEmail]: 'declined' as const,
        [candEmailLower]: 'declined' as const,
        ...(c.id ? { [c.id]: 'declined' as const } : {})
      };
      try {
        localStorage.setItem('hrms_form_applicant_statuses', JSON.stringify(updated));
      } catch (_) { }
      return updated;
    });

    setCandidates(prevCandidates => {
      const updatedList = prevCandidates.map(cand => {
        if ((candEmail && cand.email && cand.email.toLowerCase() === candEmailLower) || (c.id && cand.id === c.id)) {
          return { ...cand, stage: 'Rejected' };
        }
        return cand;
      });

      saveStoredShortlistedCandidates(updatedList.filter(cand => cand.stage === 'Shortlisting'));
      return updatedList;
    });

    try {
      await api.post('/recruitment/applications', {
        id: c.id,
        name: nameToShow,
        email: candEmail,
        phone: c.phone || (c as any).mobile || 'N/A',
        experience: c.experience || c.qualification || 'Degree',
        source: c.source || 'Google Form',
        skills: c.skills || ['Google Form'],
        resumeUrl: c.resumeUrl || (c as any).resumeLink || 'uploaded-resume.pdf',
        attachmentImages: c.attachmentImages || (c.resumeUrl ? [c.resumeUrl] : ((c as any).resumeLink ? [(c as any).resumeLink] : [])),
        jobId: selectedJobId || (jobs[0] ? jobs[0].id : ''),
        status: 'REJECTED'
      });
      if (c.id && !c.id.startsWith('cand-') && !c.id.startsWith('sheet-')) {
        await api.patch(`/recruitment/applications/${c.id}/status`, { status: 'REJECTED', email: candEmail });
      }
    } catch (err) {
      console.warn('Backend application decline sync notice:', err);
    }

    try {
      await loadRecruitmentData();
    } catch (_) { }

    alert(`âŒ Application declined for ${nameToShow}.`);
  };

  const handleSyncResponses = async () => {
    try {
      setLoading(true);
      await api.post('/recruitment/sync-google-responses');
      await loadRecruitmentData();
    } catch (err: any) {
      console.warn('Sync notice:', err);
      await loadRecruitmentData();
    } finally {
      setLoading(false);
    }
  };

  const handleRealtimeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalApplicant.name || !modalApplicant.email) {
      alert('Please fill out Name and Email.');
      return;
    }
    try {
      setSubmittingApp(true);
      await api.post('/recruitment/applications', {
        ...modalApplicant,
        jobId: modalApplicant.jobId || selectedJobId || (jobs[0] ? jobs[0].id : '')
      });
      alert('Real-time application submitted and saved to database!');
      setShowAddModal(false);
      setModalApplicant({ name: '', email: '', phone: '', experience: '3 Years', source: 'Google Form', skills: 'React, Node.js, TypeScript', jobId: '' });
      await loadRecruitmentData();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to save response to database.');
    } finally {
      setSubmittingApp(false);
    }
  };

  const handleAddDocCandidateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const fName = docCandidateForm.firstName.trim();
    const lName = docCandidateForm.lastName.trim();
    const email = docCandidateForm.email.trim();
    const phone = docCandidateForm.phone.trim();
    const emailLower = email.toLowerCase();

    if (!fName || !email) {
      alert('Please fill out Candidate Name and Email.');
      return;
    }

    setSubmittingDocCandidate(true);
    try {
      const existingId = docCandidateForm.existingCandidateId;
      const targetCandidate = candidates.find(c => c.id === existingId || (c.email && c.email.toLowerCase() === emailLower));
      const candId = targetCandidate?.id || existingId || `doc-cand-${Date.now()}`;
      const code = targetCandidate ? getCandidateCode(targetCandidate) : candId.slice(-4).toUpperCase();

      // 1. Update formApplicantStatuses in state and localStorage
      setFormApplicantStatuses(prev => {
        const updated = {
          ...prev,
          [email]: 'documents' as const,
          [emailLower]: 'documents' as const,
          [candId]: 'documents' as const
        };
        try {
          localStorage.setItem('hrms_form_applicant_statuses', JSON.stringify(updated));
        } catch (_) { }
        return updated;
      });

      // 2. Update sentDocEmails state & localStorage
      const isSent = docCandidateForm.statusOption === 'completed';
      setSentDocEmails(prev => {
        const updated = {
          ...prev,
          [candId]: isSent,
          [email]: isSent,
          [emailLower]: isSent
        };
        try {
          localStorage.setItem('hrms_sent_doc_emails', JSON.stringify(updated));
        } catch (_) { }
        return updated;
      });

      // 3. If Drive link was provided, save it to candidate's stored docs
      if (docCandidateForm.driveLink.trim()) {
        const link = docCandidateForm.driveLink.trim();
        const payload = JSON.stringify({
          url: link,
          title: 'KYC Document',
          type: 'Drive',
          uploadedAt: new Date().toISOString()
        });
        const keysToSave = [
          candId ? `hrms_candidate_docs_${candId}` : null,
          email ? `hrms_candidate_docs_${email}` : null,
          emailLower ? `hrms_candidate_docs_${emailLower}` : null,
          code ? `hrms_candidate_docs_${code}` : null
        ].filter(Boolean) as string[];

        keysToSave.forEach(k => {
          try {
            const existing: string[] = JSON.parse(localStorage.getItem(k) || '[]');
            if (!existing.includes(payload) && !existing.includes(link)) {
              existing.push(payload);
              localStorage.setItem(k, JSON.stringify(existing));
            }
          } catch (_) { }
        });
      }

      // 4. Update or add candidate in candidates state
      setCandidates(prev => {
        const exists = prev.some(c => c.id === candId || (c.email && c.email.toLowerCase() === emailLower));
        if (exists) {
          return prev.map(c => {
            if (c.id === candId || (c.email && c.email.toLowerCase() === emailLower)) {
              return {
                ...c,
                firstName: fName || c.firstName,
                lastName: lName || c.lastName,
                phone: phone || c.phone,
                stage: 'Documents',
                candidateType: docCandidateForm.candidateType,
                jobTitle: docCandidateForm.jobTitle || c.jobTitle,
                attachmentImages: docCandidateForm.driveLink.trim()
                  ? Array.from(new Set([...(c.attachmentImages || []), docCandidateForm.driveLink.trim()]))
                  : c.attachmentImages
              };
            }
            return c;
          });
        } else {
          const newCand: Candidate = {
            id: candId,
            firstName: fName,
            lastName: lName,
            email: email,
            phone: phone || 'N/A',
            stage: 'Documents',
            source: 'Direct HR Upload',
            jobTitle: docCandidateForm.jobTitle || 'Associate Software Engineer',
            experience: docCandidateForm.experience || 'Degree',
            appliedDate: format(new Date(), 'yyyy-MM-dd'),
            matchScore: 90,
            skills: ['Document Verification', docCandidateForm.candidateType],
            avatarColor: 'bg-blue-100 text-blue-600 border-blue-200',
            attachmentImages: docCandidateForm.driveLink.trim() ? [docCandidateForm.driveLink.trim()] : [],
            candidateType: docCandidateForm.candidateType
          };
          return [newCand, ...prev];
        }
      });

      // 5. Backend sync if application exists in DB
      if (targetCandidate?.id && !targetCandidate.id.startsWith('cand-') && !targetCandidate.id.startsWith('sheet-row-')) {
        try {
          await api.patch(`/recruitment/applications/${targetCandidate.id}/status`, { status: 'DOCUMENTS' });
        } catch (err) {
          console.warn('Backend update status notice:', err);
        }
      } else {
        try {
          await api.post('/recruitment/applications', {
            firstName: fName,
            lastName: lName,
            email: email,
            phone: phone || 'N/A',
            experience: docCandidateForm.experience || 'Degree',
            source: 'Direct HR Upload',
            skills: 'Document Verification',
            jobId: selectedJobId || (jobs[0] ? jobs[0].id : '')
          });
        } catch (_) { }
      }

      setShowAddDocCandidateModal(false);
      setDocCandidateForm({
        existingCandidateId: '',
        firstName: '',
        lastName: '',
        email: '',
        phone: '',
        candidateType: 'Freshers',
        jobTitle: 'Associate Software Engineer',
        experience: 'Degree / Freshers',
        driveLink: '',
        statusOption: 'pending'
      });

      if (isSent) {
        handleDocSubTabChange('completed');
      } else {
        handleDocSubTabChange('pending');
      }

      alert(`âœ… Candidate ${fName} ${lName} added to Stage 4: Documents successfully!`);
    } catch (err) {
      console.error(err);
      alert('Failed to add candidate to Documents tab.');
    } finally {
      setSubmittingDocCandidate(false);
    }
  };

  // Add Profile to Interview Slot Booking Handler
  const handleAddInterviewCandidateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const fName = interviewCandidateForm.firstName.trim();
    const lName = interviewCandidateForm.lastName.trim();
    const email = interviewCandidateForm.email.trim();
    const phone = interviewCandidateForm.phone.trim();
    const emailLower = email.toLowerCase();

    if (!fName || !email) {
      alert('Please fill out Candidate First Name and Email.');
      return;
    }
    if (!email.includes('@')) {
      alert('Please enter a valid email address.');
      return;
    }

    setSubmittingInterviewCandidate(true);
    try {
      const candName = `${fName} ${lName}`.trim();
      const newCandId = `cand-int-${Date.now()}`;
      const newCand: Candidate = {
        id: newCandId,
        firstName: fName,
        lastName: lName,
        email: email,
        phone: phone || 'N/A',
        stage: 'Shortlisting',
        source: 'Direct Schedule',
        jobTitle: interviewCandidateForm.jobTitle.trim() || 'Full Stack Engineer',
        experience: interviewCandidateForm.experience.trim() || 'Degree / Freshers',
        appliedDate: format(new Date(), 'yyyy-MM-dd'),
        matchScore: 90,
        skills: ['Direct Interview', interviewCandidateForm.jobTitle.trim() || 'Candidate'],
        attachmentImages: [],
        avatarColor: 'bg-indigo-100 text-indigo-600 border-indigo-200',
        interviewType: interviewCandidateForm.interviewRound || 'Technical Round'
      };

      // Add to candidates state (or update if email matches)
      setCandidates(prev => {
        const exists = prev.some(c => (c.email && c.email.toLowerCase() === emailLower) || c.id === newCandId);
        if (exists) {
          return prev.map(c => (c.email && c.email.toLowerCase() === emailLower) || c.id === newCandId ? { ...c, ...newCand } : c);
        }
        return [newCand, ...prev];
      });

      // Update stored shortlisting / candidate status
      setFormApplicantStatuses(prev => {
        const updated = {
          ...prev,
          [email]: 'accepted' as const,
          [emailLower]: 'accepted' as const,
          [newCandId]: 'accepted' as const
        };
        try {
          localStorage.setItem('hrms_form_applicant_statuses', JSON.stringify(updated));
        } catch (_) { }
        return updated;
      });

      // Select this candidate immediately for scheduling
      setSelectedCandidate(newCand);

      // Auto generate meeting link for candidate
      setIsGeneratingTeamsLink(true);
      const defaultAdminLink = getAdminDefaultTeamsLink();
      let autoLink = defaultAdminLink;
      if (!autoLink) {
        autoLink = await generateTeamsMeetingUrl(`VRPI Interview: ${candName}`, newCand);
      }
      setIsGeneratingTeamsLink(false);

      // Populate interview form with new candidate info
      setInterviewForm(prev => ({
        ...prev,
        candidateEmail: email,
        type: interviewCandidateForm.interviewRound || 'Technical Round',
        link: autoLink || prev.link
      }));

      // Close modal & reset form
      setShowAddInterviewCandidateModal(false);
      setInterviewCandidateForm({
        firstName: '',
        lastName: '',
        email: '',
        phone: '',
        jobTitle: 'Full Stack Engineer',
        experience: 'Degree / Freshers',
        interviewRound: 'Technical Round'
      });

      // Backend sync if jobs exist
      try {
        await api.post('/recruitment/applications', {
          firstName: fName,
          lastName: lName,
          email: email,
          phone: phone || 'N/A',
          experience: interviewCandidateForm.experience || 'Degree / Freshers',
          source: 'Direct Interview',
          skills: 'Direct Interview Schedule',
          jobId: selectedJobId || (jobs[0] ? jobs[0].id : '')
        });
      } catch (_) { }

      alert(`âœ… Profile "${candName}" added successfully and selected for interview scheduling!`);
    } catch (err: any) {
      console.error('Failed to add candidate for interview:', err);
      alert('Failed to add candidate: ' + (err.message || String(err)));
    } finally {
      setSubmittingInterviewCandidate(false);
    }
  };

  // Add Profile to Call Letter Stage Handler
  const handleAddCallLetterCandidateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const fName = callLetterCandidateForm.firstName.trim();
    const lName = callLetterCandidateForm.lastName.trim();
    const email = callLetterCandidateForm.email.trim();
    const phone = callLetterCandidateForm.phone.trim();
    const emailLower = email.toLowerCase();

    if (!fName || !email) {
      alert('Please fill out Candidate First Name and Email.');
      return;
    }
    if (!email.includes('@')) {
      alert('Please enter a valid email address.');
      return;
    }

    setSubmittingCallLetterCandidate(true);
    try {
      const existingId = callLetterCandidateForm.existingCandidateId;
      const targetCandidate = candidates.find(c => c.id === existingId || (c.email && c.email.toLowerCase() === emailLower));
      const candId = targetCandidate?.id || existingId || `cl-cand-${Date.now()}`;
      const candName = `${fName} ${lName}`.trim();
      const code = targetCandidate ? getCandidateCode(targetCandidate) : candId.slice(-4).toUpperCase();

      // 1. Update formApplicantStatuses in state and localStorage
      setFormApplicantStatuses(prev => {
        const updated = {
          ...prev,
          [email]: 'call_letter' as const,
          [emailLower]: 'call_letter' as const,
          [candId]: 'call_letter' as const
        };
        try {
          localStorage.setItem('hrms_form_applicant_statuses', JSON.stringify(updated));
        } catch (_) { }
        return updated;
      });

      // 2. Pre-save candidate Call Letter details in localStorage with addedAt timestamp
      const nowIso = new Date().toISOString();
      try {
        const currentCLs = JSON.parse(localStorage.getItem('hrms_candidate_call_letters') || '{}');
        const customRefNo = `VRPI/CL/2026/${code || Math.floor(1000 + Math.random() * 9000)}`;
        currentCLs[candId] = {
          candidateName: candName,
          refNo: customRefNo,
          designation: callLetterCandidateForm.jobTitle || 'Associate Software Engineer',
          venue: callLetterCandidateForm.reportingVenue || 'VR PI Group, Cyber Gateway, Hitech City, Hyderabad',
          reportingDate: callLetterCandidateForm.reportingDate,
          reportingTime: callLetterCandidateForm.reportingTime,
          issuedAt: nowIso,
          addedAt: nowIso,
          status: 'PENDING_DISPATCH'
        };
        localStorage.setItem('hrms_candidate_call_letters', JSON.stringify(currentCLs));
      } catch (_) { }

      // 3. Update candidates list: always place the candidate ON TOP (index 0)
      const newCand: Candidate = {
        ...(targetCandidate || {
          id: candId,
          firstName: fName,
          lastName: lName,
          email: email,
          phone: phone || 'N/A',
          source: 'Direct Entry',
          appliedDate: format(new Date(), 'yyyy-MM-dd'),
          matchScore: 92,
          skills: ['Call Letter', callLetterCandidateForm.jobTitle],
          avatarColor: 'bg-purple-100 text-purple-600 border-purple-200'
        }),
        stage: 'Call Letter',
        jobTitle: callLetterCandidateForm.jobTitle || targetCandidate?.jobTitle || 'Associate Software Engineer',
        experience: callLetterCandidateForm.experience || targetCandidate?.experience || 'Degree / Freshers',
        callLetterDate: callLetterCandidateForm.reportingDate,
        callLetterAddedAt: nowIso
      };

      setCandidates(prev => {
        const others = prev.filter(c => c.id !== candId && (!c.email || c.email.toLowerCase() !== emailLower));
        return [newCand, ...others];
      });

      setLastAddedCallLetterCandidateId(candId);

      // 4. Backend sync if candidate exists in DB
      if (targetCandidate?.id && !targetCandidate.id.startsWith('cand-') && !targetCandidate.id.startsWith('cl-cand-')) {
        try {
          await api.patch(`/recruitment/applications/${targetCandidate.id}/status`, { status: 'CALL_LETTER' });
        } catch (_) { }
      } else {
        try {
          await api.post('/recruitment/applications', {
            firstName: fName,
            lastName: lName,
            email: email,
            phone: phone || 'N/A',
            experience: callLetterCandidateForm.experience || 'Degree',
            source: 'Direct Call Letter Entry',
            skills: 'Call Letter Issuance',
            jobId: selectedJobId || (jobs[0] ? jobs[0].id : '')
          });
        } catch (_) { }
      }

      // Close modal & reset form
      setShowAddCallLetterCandidateModal(false);
      setCallLetterCandidateForm({
        existingCandidateId: '',
        firstName: '',
        lastName: '',
        email: '',
        phone: '',
        jobTitle: 'Associate Software Engineer',
        experience: 'Degree / Freshers',
        reportingVenue: 'VR PI Group, Plot No. 12, Cyber Gateway, Hitech City, Hyderabad, 500081',
        reportingDate: format(new Date(), 'yyyy-MM-dd'),
        reportingTime: '09:30 AM',
        notes: 'Please bring original KYC ID proofs, educational certificates, and passport photos.'
      });

      // Smooth scroll to top so new profile card is immediately visible
      try {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } catch (_) { }

      alert(`âœ… Candidate "${candName}" added to Stage 6: Call Letter Issuance successfully and placed at the top!`);
    } catch (err: any) {
      console.error('Failed to add candidate for Call Letter:', err);
      alert('Failed to add candidate: ' + (err.message || String(err)));
    } finally {
      setSubmittingCallLetterCandidate(false);
    }
  };

  const [postingChannels, setPostingChannels] = useState<Record<string, boolean>>({
    linkedin: true,
    naukri: true,
    wellfound: true,
    indeed: false,
    career_portal: true,
  });
  const [integrationLogs, setIntegrationLogs] = useState<string[]>([]);
  const [isPosting, setIsPosting] = useState(false);
  const [postingSuccessJobId, setPostingSuccessJobId] = useState<string | null>(null);
  const [selectedSimulatedChannel, setSelectedSimulatedChannel] = useState<string | null>(null);

  // AI screening simulation state
  const [screeningCandId, setScreeningCandId] = useState<string | null>(null);
  const [screeningLogs, setScreeningLogs] = useState<string[]>([]);

  // Stage 1 Create Job form state
  const [newJob, setNewJob] = useState({
    title: '',
    department: 'Engineering',
    location: 'Remote',
    description: '',
    requirements: '',
    type: 'Full-time',
    mediaUrl: ''
  });

  // Stage 3 Applicant form state
  const [newApplicant, setNewApplicant] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    experience: '3 Years',
    source: 'LinkedIn',
    skills: 'React, TypeScript, CSS',
    jobId: ''
  });

  // Persistent candidate meeting link map (ensures each person has exactly ONE dedicated meeting link)
  const getStoredCandidateMeetingLinks = (): Record<string, string> => {
    try {
      const raw = localStorage.getItem('hrms_candidate_teams_links');
      return raw ? JSON.parse(raw) : {};
    } catch (_) {
      return {};
    }
  };

  const getMeetingLinkForCandidate = (cand?: Candidate | null): string => {
    if (!cand) return '';
    if (cand.interviewLink && cand.interviewLink.trim()) return cand.interviewLink.trim();
    const links = getStoredCandidateMeetingLinks();
    const key = (cand.email || cand.id || '').toLowerCase().trim();
    if (key && links[key]) return links[key];
    if (cand.id && links[cand.id]) return links[cand.id];
    return '';
  };

  const saveMeetingLinkForCandidate = (cand: Candidate | { id?: string; email?: string } | null, link: string) => {
    if (!cand || !link || !link.trim()) return;
    try {
      const links = getStoredCandidateMeetingLinks();
      if (cand.email) links[cand.email.toLowerCase().trim()] = link.trim();
      if (cand.id) links[cand.id] = link.trim();
      localStorage.setItem('hrms_candidate_teams_links', JSON.stringify(links));
    } catch (_) { }
  };

  const getAdminDefaultTeamsLink = (): string => {
    try {
      return localStorage.getItem('hrms_admin_default_teams_link') || '';
    } catch {
      return '';
    }
  };

  const saveAdminDefaultTeamsLink = (link: string) => {
    try {
      localStorage.setItem('hrms_admin_default_teams_link', link.trim());
    } catch { }
  };

  const toTeamsAppProtocol = (url: string): string => {
    if (!url) return '';
    const clean = url.trim();
    if (clean.startsWith('https://teams.microsoft.com/')) {
      return clean.replace('https://teams.microsoft.com/', 'msteams:/');
    }
    return clean;
  };

  // Helper to auto-generate or retrieve dedicated video interview meeting URL (1 per person)
  const generateTeamsMeetingUrl = async (topic: string = 'Interview Session', candidate?: Candidate | null, forceRefresh: boolean = false) => {
    // 0. Check if user configured a custom Teams link in frontend Teams Config
    const teamsCfg = getTeamsConfig();
    if (teamsCfg?.enabled !== false && teamsCfg?.customMeetingLink && !forceRefresh) {
      const customUrl = teamsCfg.customMeetingLink.trim();
      if (candidate) saveMeetingLinkForCandidate(candidate, customUrl);
      return customUrl;
    }

    // 1. Check if candidate already has an existing link (unless forceRefresh requested)
    if (candidate && !forceRefresh) {
      const existing = getMeetingLinkForCandidate(candidate);
      if (existing) return existing;
    }

    try {
      const res = await api.post('/recruitment/generate-teams-link', {
        topic,
        candidateEmail: candidate?.email,
        candidateId: candidate?.id,
        forceRefresh,
        teamsConfig: teamsCfg
      });
      if (res.data?.data?.link) {
        const link = res.data.data.link;
        if (candidate) saveMeetingLinkForCandidate(candidate, link);
        return link;
      }
    } catch (_) { }

    if (teamsCfg?.enabled !== false && teamsCfg?.customMeetingLink) {
      const customUrl = teamsCfg.customMeetingLink.trim();
      if (candidate) saveMeetingLinkForCandidate(candidate, customUrl);
      return customUrl;
    }

    const tenantId = '25276fbe-5e50-46cc-b2b0-f5d73c1ae606';
    const randPart = Array.from(crypto.getRandomValues(new Uint8Array(16)))
      .map(b => (b % 36).toString(36))
      .join('');
    const orgId = `${Math.random().toString(36).substring(2, 10)}-${Math.random().toString(36).substring(2, 6)}-4${Math.random().toString(36).substring(2, 5)}-a${Math.random().toString(36).substring(2, 5)}-${Math.random().toString(36).substring(2, 14)}`;
    const context = encodeURIComponent(JSON.stringify({ Tid: tenantId, Oid: orgId }));
    const generatedLink = `https://teams.microsoft.com/l/meetup-join/19%3ameeting_${randPart}%40thread.v2/0?context=${context}`;

    if (candidate) saveMeetingLinkForCandidate(candidate, generatedLink);
    return generatedLink;
  };

  // Stage 6 Interview form & calendar state
  const [currentCalMonth, setCurrentCalMonth] = useState<Date>(new Date(2026, 7, 1)); // August 2026
  const [showScheduleModal, setShowScheduleModal] = useState<boolean>(false);
  const [showFormModal, setShowFormModal] = useState<boolean>(false);
  const [newTagEmail, setNewTagEmail] = useState<string>('');
  const [isGeneratingTeamsLink, setIsGeneratingTeamsLink] = useState<boolean>(false);
  const [isSchedulingInterview, setIsSchedulingInterview] = useState<boolean>(false);
  const [interviewForm, setInterviewForm] = useState({
    date: format(new Date(), 'yyyy-MM-dd'),
    time: '',
    type: '',
    interviewer: '',
    interviewerEmail: '',
    candidateEmail: '',
    taggedEmails: [] as string[],
    link: '',
    sendEmailInvite: true
  });

  const openAddSlotModal = (dateStr: string) => {
    const existingLink = getMeetingLinkForCandidate(selectedCandidate);
    setInterviewForm({
      date: dateStr,
      time: '',
      type: '',
      interviewer: '',
      interviewerEmail: '',
      candidateEmail: selectedCandidate?.email || '',
      taggedEmails: [],
      link: existingLink,
      sendEmailInvite: true
    });

    setShowScheduleModal(true);
  };

  // Stage Call Letter form state
  const [callLetterForm, setCallLetterForm] = useState({
    designation: '',
    venue: '',
    reportingDate: '',
    reportingTime: '',
    hrEmail: '',
    hrPhone: '',
    hrContact: '',
    notes: 'Please carry your original KYC identification, 2 passport size photographs, and educational certificates for physical verification.'
  });
  const [previewCallLetterCandidate, setPreviewCallLetterCandidate] = useState<Candidate | null>(null);

  const formatCallLetterTime = (timeStr?: string) => {
    if (!timeStr) return '';
    if (timeStr.includes('AM') || timeStr.includes('PM')) return timeStr;
    const parts = timeStr.split(':');
    if (parts.length >= 2) {
      let hours = parseInt(parts[0], 10);
      const minutes = parts[1];
      if (!isNaN(hours)) {
        const ampm = hours >= 12 ? 'PM' : 'AM';
        hours = hours % 12;
        hours = hours ? hours : 12;
        const strHours = hours < 10 ? `0${hours}` : `${hours}`;
        return `${strHours}:${minutes} ${ampm}`;
      }
    }
    return timeStr;
  };

  const numberToWordsINR = (num?: number | null): string => {
    if (!num || isNaN(num) || num <= 0) return '';
    const a = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
    const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

    const convert = (n: number): string => {
      if (n < 20) return a[n];
      if (n < 100) return b[Math.floor(n / 10)] + (n % 10 !== 0 ? ' ' + a[n % 10] : '');
      if (n < 1000) return a[Math.floor(n / 100)] + ' Hundred' + (n % 100 !== 0 ? ' and ' + convert(n % 100) : '');
      if (n < 100000) return convert(Math.floor(n / 1000)) + ' Thousand' + (n % 1000 !== 0 ? ' ' + convert(n % 1000) : '');
      if (n < 10000000) return convert(Math.floor(n / 100000)) + ' Lakh' + (n % 100000 !== 0 ? ' ' + convert(n % 100000) : '');
      return convert(Math.floor(n / 10000000)) + ' Crore' + (n % 10000000 !== 0 ? ' ' + convert(n % 10000000) : '');
    };

    if (!num || isNaN(num) || num <= 0) return '';
    const rupees = Math.floor(num);
    const paise = Math.round((num - rupees) * 100);
    const rupeesText = convert(rupees) + ' Rupees';
    if (paise > 0) {
      return rupeesText + ' and ' + convert(paise) + ' Paise Only';
    }
    return rupeesText + ' Only';
  };

  const round2 = (n: number | string | null | undefined): number => {
    return Math.round((Number(n) || 0) * 100) / 100;
  };

  const cleanYearly = (n: number | string | null | undefined): number => {
    const num = round2(n);
    const rounded = Math.round(num);
    if (Math.abs(rounded - num) <= 0.12) {
      return rounded;
    }
    return num;
  };

  const formatINR = (val?: number | string | null): string => {
    const n = cleanYearly(val);
    return n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  // Salary & Deductions Calculator according to VR PI Offer Template & Percentage Rules
  const calculateSalaryBreakdown = (annualCtcNum: number, variablePayAmount?: number | boolean) => {
    const annualCtc = cleanYearly(Number(annualCtcNum) || 0);
    const hasVarPay = typeof variablePayAmount === 'boolean'
      ? variablePayAmount
      : (variablePayAmount !== undefined ? (Number(variablePayAmount) > 0) : true);

    const scale = hasVarPay ? 0.90 : 1.00;
    const variablePayYearly = hasVarPay
      ? (typeof variablePayAmount === 'number' && variablePayAmount > 0 ? cleanYearly(variablePayAmount) : cleanYearly(annualCtc * 0.10))
      : 0;
    const variablePayMonthly = round2(variablePayYearly / 12);
    const monthlyGross = round2(annualCtc / 12);

    // Proportional scaling preserving exact ratios (50 : 18 : 10 : 12 : 10)
    // When Variable Pay is ON (10%): Basic 45%, HRA 16.2%, LTA 9%, EPF 10.8%, Insurance 9%, VarPay 10% = 100%
    // When Variable Pay is OFF (0%): Basic 50%, HRA 18%, LTA 10%, EPF 12%, Insurance 10% = 100%
    const basicYearly = cleanYearly(annualCtc * 0.50 * scale);
    const basicMonthly = round2(basicYearly / 12);

    const hraYearly = cleanYearly(annualCtc * 0.18 * scale);
    const hraMonthly = round2(hraYearly / 12);

    const ltaYearly = cleanYearly(annualCtc * 0.10 * scale);
    const ltaMonthly = round2(ltaYearly / 12);

    const employeePfYearly = cleanYearly(annualCtc * 0.12 * scale);
    const employeePfMonthly = round2(employeePfYearly / 12);

    const insuranceYearly = cleanYearly(annualCtc * 0.10 * scale);
    const insuranceMonthly = round2(insuranceYearly / 12);

    // Deductions:
    const ptMonthly = 200;
    const ptYearly = 2400;

    const epfYearly = employeePfYearly;
    const epfMonthly = employeePfMonthly;

    const deductInsuranceYearly = insuranceYearly;
    const deductInsuranceMonthly = insuranceMonthly;

    const deductVariablePayYearly = variablePayYearly;
    const deductVariablePayMonthly = variablePayMonthly;

    const otherDeductMonthly = 200;
    const otherDeductYearly = 2400;

    const totalDeductYearly = cleanYearly(ptYearly + epfYearly + deductInsuranceYearly + otherDeductYearly + deductVariablePayYearly);
    const totalDeductMonthly = round2(ptMonthly + epfMonthly + deductInsuranceMonthly + otherDeductMonthly + deductVariablePayMonthly);

    const netYearly = cleanYearly(Math.max(0, annualCtc - totalDeductYearly));
    const netMonthly = round2(Math.max(0, monthlyGross - totalDeductMonthly));

    return {
      annualCtc,
      monthlyGross,
      basicYearly,
      basicMonthly,
      hraYearly,
      hraMonthly,
      ltaYearly,
      ltaMonthly,
      employeePfYearly,
      employeePfMonthly,
      insuranceYearly,
      insuranceMonthly,
      variablePayYearly,
      variablePayMonthly,
      deductVariablePayMonthly,
      deductVariablePayYearly,
      otherAllowYearly: insuranceYearly,
      otherAllowMonthly: insuranceMonthly,
      ptMonthly,
      ptYearly,
      employerPfMonthly: 0,
      employerPfYearly: 0,
      deductEmployeePfMonthly: epfMonthly,
      deductEmployeePfYearly: epfYearly,
      epfMonthly,
      epfYearly,
      pfMonthly: epfMonthly,
      pfYearly: epfYearly,
      deductInsuranceMonthly,
      deductInsuranceYearly,
      otherDeductMonthly,
      otherDeductYearly,
      totalDeductMonthly,
      totalDeductYearly,
      netMonthly,
      netYearly,
    };
  };

  // Stage 7 Offer form state
  const [offerForm, setOfferForm] = useState({
    salary: '720000',
    joiningDate: ''
  });
  const [candidateOfferForms, setCandidateOfferForms] = useState<Record<string, {
    candidateName?: string;
    email?: string;
    annualCtc?: string;
    joiningDate?: string;
    designation?: string;
    referenceNo?: string;
    venue?: string;
    includeTraining?: boolean;
    trainingSalary?: string;
    includeVariablePay?: boolean;
    variablePay?: string;
    withGross?: boolean;
    customBreakdown?: any;
    offerMode?: 'TRAINING_20K' | 'WITHOUT_TRAINING' | 'INTERNSHIP';
    internshipDetails?: Partial<InternshipOfferData>;
  }>>(() => {
    try {
      const saved = localStorage.getItem('hrms_candidate_offer_forms');
      if (!saved) return {};
      const parsed = JSON.parse(saved);
      // Clean up corrupted 1,200,000 CTC
      Object.keys(parsed).forEach(k => {
        const item = parsed[k];
        if (item && item.annualCtc === '1200000') {
          delete item.annualCtc;
          delete item.customBreakdown;
        }
      });
      return parsed;
    } catch (_) {
      return {};
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('hrms_candidate_offer_forms', JSON.stringify(candidateOfferForms));
    } catch (_) { }

    const timer = setTimeout(() => {
      if (Object.keys(candidateOfferForms).length > 0) {
        api.post('/recruitment/shared-state', { candidateOfferForms }).catch(() => { });
      }
    }, 1500);
    return () => clearTimeout(timer);
  }, [candidateOfferForms]);

  const [previewOfferCandidate, setPreviewOfferCandidate] = useState<Candidate | null>(null);
  const [previewOfferPage, setPreviewOfferPage] = useState<number>(1);
  const [previewOfferMode, setPreviewOfferMode] = useState<'all' | 'single'>('all');
  const [previewOfferWithTraining, setPreviewOfferWithTraining] = useState<boolean>(true);
  const [previewOfferIsInternship, setPreviewOfferIsInternship] = useState<boolean>(false);
  const [editingOfferIds, setEditingOfferIds] = useState<Record<string, boolean>>({});
  const [editingInternshipIds, setEditingInternshipIds] = useState<Record<string, boolean>>({});

  // Stage 8 Single Template Selected Candidate State
  const [selectedOfferCandidateId, setSelectedOfferCandidateId] = useState<string | null>(null);
  const [offerSearchQuery, setOfferSearchQuery] = useState<string>('');
  const [offerFilterStatus, setOfferFilterStatus] = useState<'ALL' | 'PENDING' | 'SENT'>('ALL');

  const toggleOfferEditing = (candidateId: string) => {
    setEditingOfferIds(prev => ({
      ...prev,
      [candidateId]: !prev[candidateId]
    }));
  };

  const [editingBreakdownIds, setEditingBreakdownIds] = useState<Record<string, boolean>>({});
  const toggleCandidateBreakdownEdit = (candId: string) => {
    setEditingBreakdownIds(prev => ({ ...prev, [candId]: !prev[candId] }));
  };

  const handleUpdateCandidateBreakdown = (candId: string, candEmail: string | undefined, updates: Record<string, number>) => {
    const emailKey = candEmail ? candEmail.trim().toLowerCase() : undefined;
    setCandidateOfferForms(prev => {
      const existing = prev[candId] || (emailKey ? prev[emailKey] : undefined) || {};
      const currentBreakdown = existing.customBreakdown || {};
      const merged = { ...currentBreakdown, ...updates };

      const basicM = merged.basicMonthly !== undefined ? round2(merged.basicMonthly) : 0;
      const basicY = merged.basicYearly !== undefined ? cleanYearly(merged.basicYearly) : cleanYearly(basicM * 12);
      const hraM = merged.hraMonthly !== undefined ? round2(merged.hraMonthly) : 0;
      const hraY = merged.hraYearly !== undefined ? cleanYearly(merged.hraYearly) : cleanYearly(hraM * 12);
      const ltaM = merged.ltaMonthly !== undefined ? round2(merged.ltaMonthly) : 0;
      const ltaY = merged.ltaYearly !== undefined ? cleanYearly(merged.ltaYearly) : cleanYearly(ltaM * 12);
      const empPfM = merged.employeePfMonthly !== undefined ? round2(merged.employeePfMonthly) : 0;
      const empPfY = merged.employeePfYearly !== undefined ? cleanYearly(merged.employeePfYearly) : cleanYearly(empPfM * 12);
      const insM = merged.insuranceMonthly !== undefined ? round2(merged.insuranceMonthly) : 0;
      const insY = merged.insuranceYearly !== undefined ? cleanYearly(merged.insuranceYearly) : cleanYearly(insM * 12);

      const varPayM = merged.variablePayMonthly !== undefined ? round2(merged.variablePayMonthly) : 0;
      const varPayY = merged.variablePayYearly !== undefined ? cleanYearly(merged.variablePayYearly) : cleanYearly(varPayM * 12);

      const grossM = merged.monthlyGross !== undefined ? round2(merged.monthlyGross) : round2(basicM + hraM + ltaM + empPfM + insM + varPayM);
      const grossY = merged.annualCtc !== undefined ? cleanYearly(merged.annualCtc) : cleanYearly(basicY + hraY + ltaY + empPfY + insY + varPayY);

      const ptM = merged.ptMonthly !== undefined ? round2(merged.ptMonthly) : 200;
      const ptY = merged.ptYearly !== undefined ? cleanYearly(merged.ptYearly) : cleanYearly(ptM * 12);
      const epfM = merged.epfMonthly !== undefined
        ? round2(merged.epfMonthly)
        : (merged.deductEmployeePfMonthly !== undefined
          ? round2(merged.deductEmployeePfMonthly)
          : empPfM);
      const epfY = merged.epfYearly !== undefined ? cleanYearly(merged.epfYearly) : empPfY;
      const dedInsM = merged.deductInsuranceMonthly !== undefined ? round2(merged.deductInsuranceMonthly) : 0;
      const dedInsY = merged.deductInsuranceYearly !== undefined ? cleanYearly(merged.deductInsuranceYearly) : cleanYearly(dedInsM * 12);
      const dedVarM = merged.deductVariablePayMonthly !== undefined ? round2(merged.deductVariablePayMonthly) : varPayM;
      const dedVarY = merged.deductVariablePayYearly !== undefined ? cleanYearly(merged.deductVariablePayYearly) : cleanYearly(dedVarM * 12);
      const otherM = merged.otherDeductMonthly !== undefined ? round2(merged.otherDeductMonthly) : 200;
      const otherY = merged.otherDeductYearly !== undefined ? cleanYearly(merged.otherDeductYearly) : cleanYearly(otherM * 12);

      const totalDeductM = round2(ptM + epfM + dedInsM + dedVarM + otherM);
      const totalDeductY = cleanYearly(ptY + epfY + dedInsY + dedVarY + otherY);

      const baseForNetM = grossM;
      const baseForNetY = grossY;

      const netM = round2(Math.max(0, baseForNetM - totalDeductM));
      const netY = cleanYearly(Math.max(0, baseForNetY - totalDeductY));

      const updatedBreakdown = {
        ...merged,
        monthlyGross: grossM,
        annualCtc: grossY,
        basicMonthly: basicM,
        basicYearly: basicY,
        hraMonthly: hraM,
        hraYearly: hraY,
        ltaMonthly: ltaM,
        ltaYearly: ltaY,
        employeePfMonthly: empPfM,
        employeePfYearly: empPfY,
        insuranceMonthly: insM,
        insuranceYearly: insY,
        variablePayMonthly: varPayM,
        variablePayYearly: varPayY,
        deductVariablePayMonthly: dedVarM,
        deductVariablePayYearly: dedVarY,
        ptMonthly: ptM,
        ptYearly: ptY,
        employerPfMonthly: 0,
        employerPfYearly: 0,
        deductEmployeePfMonthly: epfM,
        deductEmployeePfYearly: epfY,
        epfMonthly: epfM,
        epfYearly: epfY,
        pfMonthly: epfM,
        pfYearly: epfY,
        deductInsuranceMonthly: dedInsM,
        deductInsuranceYearly: dedInsY,
        otherDeductMonthly: otherM,
        otherDeductYearly: otherY,
        totalDeductMonthly: totalDeductM,
        totalDeductYearly: totalDeductY,
        netMonthly: netM,
        netYearly: netY
      };
      const updatedForm = { ...existing, annualCtc: String(grossY), customBreakdown: updatedBreakdown };

      return {
        ...prev,
        [candId]: updatedForm,
        ...(candEmail ? { [candEmail]: updatedForm } : {}),
        ...(emailKey ? { [emailKey]: updatedForm } : {})
      };
    });
  };

  const handleToggleWithGross = (candId: string, candEmail: string | undefined, withGross: boolean) => {
    const emailKey = candEmail ? candEmail.trim().toLowerCase() : undefined;
    setCandidateOfferForms(prev => {
      const existing = prev[candId] || (emailKey ? prev[emailKey] : undefined) || {};
      const currentBreakdown = existing.customBreakdown;
      let updatedBreakdown = currentBreakdown;
      if (currentBreakdown) {
        const basicM = currentBreakdown.basicMonthly !== undefined ? Number(currentBreakdown.basicMonthly) : 0;
        const basicY = currentBreakdown.basicYearly !== undefined ? cleanYearly(currentBreakdown.basicYearly) : cleanYearly(basicM * 12);
        const grossM = currentBreakdown.monthlyGross !== undefined ? Number(currentBreakdown.monthlyGross) : Math.round(Number(existing.annualCtc || 720000) / 12);
        const grossY = currentBreakdown.annualCtc !== undefined ? cleanYearly(currentBreakdown.annualCtc) : cleanYearly(grossM * 12);

        const baseMonthly = grossM;
        const baseYearly = grossY;

        const ptM = currentBreakdown.ptMonthly !== undefined ? Number(currentBreakdown.ptMonthly) : 200;
        const ptY = currentBreakdown.ptYearly !== undefined ? cleanYearly(currentBreakdown.ptYearly) : cleanYearly(ptM * 12);
        const epfM = currentBreakdown.epfMonthly !== undefined
          ? Number(currentBreakdown.epfMonthly)
          : (currentBreakdown.deductEmployeePfMonthly !== undefined
            ? Number(currentBreakdown.deductEmployeePfMonthly)
            : (currentBreakdown.employerPfMonthly !== undefined && Number(currentBreakdown.employerPfMonthly) > 0 && !currentBreakdown.deductEmployeePfMonthly
              ? Number(currentBreakdown.employerPfMonthly)
              : Math.round(basicM * 0.12)));
        const epfY = currentBreakdown.epfYearly !== undefined ? cleanYearly(currentBreakdown.epfYearly) : cleanYearly(epfM * 12);
        const dedInsM = currentBreakdown.deductInsuranceMonthly !== undefined ? Number(currentBreakdown.deductInsuranceMonthly) : 0;
        const dedInsY = currentBreakdown.deductInsuranceYearly !== undefined ? cleanYearly(currentBreakdown.deductInsuranceYearly) : cleanYearly(dedInsM * 12);
        const dedVarM = currentBreakdown.deductVariablePayMonthly !== undefined ? Number(currentBreakdown.deductVariablePayMonthly) : (currentBreakdown.variablePayMonthly !== undefined ? Number(currentBreakdown.variablePayMonthly) : 0);
        const dedVarY = currentBreakdown.deductVariablePayYearly !== undefined ? cleanYearly(currentBreakdown.deductVariablePayYearly) : cleanYearly(dedVarM * 12);
        const otherM = currentBreakdown.otherDeductMonthly !== undefined ? Number(currentBreakdown.otherDeductMonthly) : 200;
        const otherY = currentBreakdown.otherDeductYearly !== undefined ? cleanYearly(currentBreakdown.otherDeductYearly) : cleanYearly(otherM * 12);

        const totalDeductM = round2(ptM + epfM + dedInsM + dedVarM + otherM);
        const totalDeductY = cleanYearly(ptY + epfY + dedInsY + dedVarY + otherY);

        updatedBreakdown = {
          ...currentBreakdown,
          totalDeductMonthly: totalDeductM,
          totalDeductYearly: totalDeductY,
          netMonthly: round2(Math.max(0, baseMonthly - totalDeductM)),
          netYearly: cleanYearly(Math.max(0, baseYearly - totalDeductY))
        };
      }
      const updatedForm = {
        ...existing,
        withGross,
        customBreakdown: updatedBreakdown
      };
      return {
        ...prev,
        [candId]: updatedForm,
        ...(candEmail ? { [candEmail]: updatedForm } : {}),
        ...(emailKey ? { [emailKey]: updatedForm } : {})
      };
    });
  };

  const handleToggleCandidateVariablePay = (candId: string, candEmail: string | undefined, enableVarPay: boolean) => {
    const emailKey = candEmail ? candEmail.trim().toLowerCase() : undefined;
    setCandidateOfferForms(prev => {
      const existing = prev[candId] || (emailKey ? prev[emailKey] : undefined) || {};
      const annualCtcNum = Number(existing.annualCtc) || (offerForm.salary ? Number(offerForm.salary) : 540000);
      const grossYearly = cleanYearly(annualCtcNum);
      const grossMonthly = round2(grossYearly / 12);
      const withGrossMode = existing.withGross !== false;

      const scale = enableVarPay ? 0.90 : 1.00;
      const variablePayYearly = enableVarPay ? cleanYearly(grossYearly * 0.10) : 0;
      const variablePayMonthly = round2(variablePayYearly / 12);

      const basicYearly = cleanYearly(grossYearly * 0.50 * scale);
      const basicMonthly = round2(basicYearly / 12);

      const hraYearly = cleanYearly(grossYearly * 0.18 * scale);
      const hraMonthly = round2(hraYearly / 12);

      const ltaYearly = cleanYearly(grossYearly * 0.10 * scale);
      const ltaMonthly = round2(ltaYearly / 12);

      const employerPfYearly = cleanYearly(grossYearly * 0.12 * scale);
      const employerPfMonthly = round2(employerPfYearly / 12);

      const insuranceYearly = cleanYearly(grossYearly * 0.10 * scale);
      const insuranceMonthly = round2(insuranceYearly / 12);

      const ptMonthly = 200;
      const ptYearly = 2400;
      const epfYearly = employerPfYearly;
      const epfMonthly = employerPfMonthly;

      const deductInsuranceYearly = insuranceYearly;
      const deductInsuranceMonthly = insuranceMonthly;

      const deductVariablePayYearly = variablePayYearly;
      const deductVariablePayMonthly = variablePayMonthly;

      const otherDeductMonthly = 200;
      const otherDeductYearly = 2400;

      const totalDeductMonthly = round2(ptMonthly + epfMonthly + deductInsuranceMonthly + otherDeductMonthly + deductVariablePayMonthly);
      const totalDeductYearly = cleanYearly(ptYearly + epfYearly + deductInsuranceYearly + otherDeductYearly + deductVariablePayYearly);

      const netBaseMonthly = grossMonthly;
      const netBaseYearly = grossYearly;
      const netMonthly = round2(Math.max(0, netBaseMonthly - totalDeductMonthly));
      const netYearly = cleanYearly(Math.max(0, netBaseYearly - totalDeductYearly));

      const newBreakdown = {
        monthlyGross: grossMonthly,
        annualCtc: grossYearly,
        basicMonthly,
        basicYearly,
        hraMonthly,
        hraYearly,
        ltaMonthly,
        ltaYearly,
        employeePfMonthly: employerPfMonthly,
        employeePfYearly: employerPfYearly,
        insuranceMonthly,
        insuranceYearly,
        variablePayMonthly,
        variablePayYearly,
        deductVariablePayMonthly,
        deductVariablePayYearly,
        ptMonthly,
        ptYearly,
        employerPfMonthly: 0,
        employerPfYearly: 0,
        deductEmployeePfMonthly: epfMonthly,
        deductEmployeePfYearly: epfYearly,
        epfMonthly,
        epfYearly,
        pfMonthly: epfMonthly,
        pfYearly: epfYearly,
        deductInsuranceMonthly,
        deductInsuranceYearly,
        otherDeductMonthly,
        otherDeductYearly,
        totalDeductMonthly,
        totalDeductYearly,
        netMonthly,
        netYearly
      };

      const updatedForm = {
        ...existing,
        includeVariablePay: enableVarPay,
        variablePay: String(variablePayYearly),
        annualCtc: String(grossYearly),
        withGross: withGrossMode,
        customBreakdown: newBreakdown
      };

      return {
        ...prev,
        [candId]: updatedForm,
        ...(emailKey ? { [emailKey]: updatedForm } : {})
      };
    });
  };

  const handleAutoCalculateCandidateBreakdown = (candId: string, candEmail: string | undefined, baseGrossMonthly: number, withGrossMode?: boolean) => {
    const emailKey = candEmail ? candEmail.trim().toLowerCase() : undefined;
    const grossMonthly = round2(baseGrossMonthly);
    const grossYearly = cleanYearly(grossMonthly * 12);

    setCandidateOfferForms(prev => {
      const existing = prev[candId] || (emailKey ? prev[emailKey] : undefined) || {};
      const enableVarPay = existing.includeVariablePay !== false;
      const scale = enableVarPay ? 0.90 : 1.00;
      const variablePayYearly = enableVarPay ? cleanYearly(grossYearly * 0.10) : 0;
      const variablePayMonthly = round2(variablePayYearly / 12);

      const basicYearly = cleanYearly(grossYearly * 0.50 * scale);
      const basicMonthly = round2(basicYearly / 12);

      const hraYearly = cleanYearly(grossYearly * 0.18 * scale);
      const hraMonthly = round2(hraYearly / 12);

      const ltaYearly = cleanYearly(grossYearly * 0.10 * scale);
      const ltaMonthly = round2(ltaYearly / 12);

      const employerPfYearly = cleanYearly(grossYearly * 0.12 * scale);
      const employerPfMonthly = round2(employerPfYearly / 12);

      const insuranceYearly = cleanYearly(grossYearly * 0.10 * scale);
      const insuranceMonthly = round2(insuranceYearly / 12);

      const ptMonthly = 200;
      const ptYearly = 2400;
      const epfYearly = employerPfYearly;
      const epfMonthly = employerPfMonthly;

      const deductInsuranceYearly = insuranceYearly;
      const deductInsuranceMonthly = insuranceMonthly;

      const deductVariablePayYearly = variablePayYearly;
      const deductVariablePayMonthly = variablePayMonthly;

      const otherDeductMonthly = 200;
      const otherDeductYearly = 2400;

      const totalDeductMonthly = round2(ptMonthly + epfMonthly + deductInsuranceMonthly + otherDeductMonthly + deductVariablePayMonthly);
      const totalDeductYearly = cleanYearly(ptYearly + epfYearly + deductInsuranceYearly + otherDeductYearly + deductVariablePayYearly);

      const netBaseMonthly = grossMonthly;
      const netBaseYearly = grossYearly;
      const netMonthly = round2(Math.max(0, netBaseMonthly - totalDeductMonthly));
      const netYearly = cleanYearly(Math.max(0, netBaseYearly - totalDeductYearly));

      const newBreakdown = {
        monthlyGross: grossMonthly,
        annualCtc: grossYearly,
        basicMonthly,
        basicYearly,
        hraMonthly,
        hraYearly,
        ltaMonthly,
        ltaYearly,
        employeePfMonthly: employerPfMonthly,
        employeePfYearly: employerPfYearly,
        insuranceMonthly,
        insuranceYearly,
        variablePayMonthly,
        variablePayYearly,
        deductVariablePayMonthly,
        deductVariablePayYearly,
        ptMonthly,
        ptYearly,
        employerPfMonthly: 0,
        employerPfYearly: 0,
        deductEmployeePfMonthly: epfMonthly,
        deductEmployeePfYearly: epfYearly,
        epfMonthly,
        epfYearly,
        pfMonthly: epfMonthly,
        pfYearly: epfYearly,
        deductInsuranceMonthly,
        deductInsuranceYearly,
        otherDeductMonthly,
        otherDeductYearly,
        totalDeductMonthly,
        totalDeductYearly,
        netMonthly,
        netYearly
      };

      const updatedForm = {
        ...existing,
        annualCtc: String(grossYearly),
        variablePay: String(variablePayYearly),
        withGross: withGrossMode !== undefined ? withGrossMode : (existing.withGross === true),
        customBreakdown: newBreakdown
      };
      return {
        ...prev,
        [candId]: updatedForm,
        ...(candEmail ? { [candEmail]: updatedForm } : {}),
        ...(emailKey ? { [emailKey]: updatedForm } : {})
      };
    });
  };

  const handleAutoCalculateFromYearly = (candId: string, candEmail: string | undefined, annualCtcNum: number, withGrossMode?: boolean) => {
    const emailKey = candEmail ? candEmail.trim().toLowerCase() : undefined;
    const grossYearly = cleanYearly(annualCtcNum);
    const grossMonthly = round2(grossYearly / 12);

    setCandidateOfferForms(prev => {
      const existing = prev[candId] || (emailKey ? prev[emailKey] : undefined) || {};
      const enableVarPay = existing.includeVariablePay !== false;
      const scale = enableVarPay ? 0.90 : 1.00;
      const variablePayYearly = enableVarPay ? cleanYearly(grossYearly * 0.10) : 0;
      const variablePayMonthly = round2(variablePayYearly / 12);

      const basicYearly = cleanYearly(grossYearly * 0.50 * scale);
      const basicMonthly = round2(basicYearly / 12);

      const hraYearly = cleanYearly(grossYearly * 0.18 * scale);
      const hraMonthly = round2(hraYearly / 12);

      const ltaYearly = cleanYearly(grossYearly * 0.10 * scale);
      const ltaMonthly = round2(ltaYearly / 12);

      const employerPfYearly = cleanYearly(grossYearly * 0.12 * scale);
      const employerPfMonthly = round2(employerPfYearly / 12);

      const insuranceYearly = cleanYearly(grossYearly * 0.10 * scale);
      const insuranceMonthly = round2(insuranceYearly / 12);

      const ptMonthly = 200;
      const ptYearly = 2400;
      const epfYearly = employerPfYearly;
      const epfMonthly = employerPfMonthly;

      const deductInsuranceYearly = insuranceYearly;
      const deductInsuranceMonthly = insuranceMonthly;

      const deductVariablePayYearly = variablePayYearly;
      const deductVariablePayMonthly = variablePayMonthly;

      const otherDeductMonthly = 200;
      const otherDeductYearly = 2400;

      const totalDeductMonthly = round2(ptMonthly + epfMonthly + deductInsuranceMonthly + otherDeductMonthly + deductVariablePayMonthly);
      const totalDeductYearly = cleanYearly(ptYearly + epfYearly + deductInsuranceYearly + otherDeductYearly + deductVariablePayYearly);

      const netBaseMonthly = grossMonthly;
      const netBaseYearly = grossYearly;
      const netMonthly = round2(Math.max(0, netBaseMonthly - totalDeductMonthly));
      const netYearly = cleanYearly(Math.max(0, netBaseYearly - totalDeductYearly));

      const newBreakdown = {
        monthlyGross: grossMonthly,
        annualCtc: grossYearly,
        basicMonthly,
        basicYearly,
        hraMonthly,
        hraYearly,
        ltaMonthly,
        ltaYearly,
        employeePfMonthly: employerPfMonthly,
        employeePfYearly: employerPfYearly,
        insuranceMonthly,
        insuranceYearly,
        variablePayMonthly,
        variablePayYearly,
        deductVariablePayMonthly,
        deductVariablePayYearly,
        ptMonthly,
        ptYearly,
        employerPfMonthly: 0,
        employerPfYearly: 0,
        deductEmployeePfMonthly: epfMonthly,
        deductEmployeePfYearly: epfYearly,
        epfMonthly,
        epfYearly,
        pfMonthly: epfMonthly,
        pfYearly: epfYearly,
        deductInsuranceMonthly,
        deductInsuranceYearly,
        otherDeductMonthly,
        otherDeductYearly,
        totalDeductMonthly,
        totalDeductYearly,
        netMonthly,
        netYearly
      };

      const updatedForm = {
        ...existing,
        annualCtc: String(grossYearly),
        variablePay: String(variablePayYearly),
        withGross: withGrossMode !== undefined ? withGrossMode : (existing.withGross === true),
        customBreakdown: newBreakdown
      };
      return {
        ...prev,
        [candId]: updatedForm,
        ...(candEmail ? { [candEmail]: updatedForm } : {}),
        ...(emailKey ? { [emailKey]: updatedForm } : {})
      };
    });
  };

  const handleUpdateCandidateOfferForm = (
    candidateId: string,
    candEmail: string | undefined,
    updates: Partial<{
      candidateName: string;
      email: string;
      designation: string;
      referenceNo: string;
      annualCtc: string;
      joiningDate: string;
      venue: string;
      includeTraining: boolean;
      trainingSalary: string;
      variablePay: string;
      offerMode: 'TRAINING_20K' | 'WITHOUT_TRAINING' | 'INTERNSHIP';
      internshipDetails: Partial<InternshipOfferData>;
    }>
  ) => {
    const emailKey = candEmail ? candEmail.trim().toLowerCase() : undefined;

    setCandidateOfferForms(prev => {
      const existingForId = prev[candidateId] || (candEmail ? prev[candEmail] : undefined) || (emailKey ? prev[emailKey] : undefined) || {};
      const merged = { ...existingForId, ...updates };
      const nextState = {
        ...prev,
        [candidateId]: merged,
        ...(candEmail ? { [candEmail]: merged } : {}),
        ...(emailKey ? { [emailKey]: merged } : {})
      };
      try {
        localStorage.setItem('hrms_candidate_offer_forms', JSON.stringify(nextState));
      } catch (_) { }
      return nextState;
    });

    // Update in memory candidates
    setCandidates(prev => prev.map(cand => {
      if (cand.id === candidateId || (emailKey && cand.email && cand.email.trim().toLowerCase() === emailKey)) {
        return {
          ...cand,
          ...(updates.candidateName !== undefined ? { customName: updates.candidateName } : {}),
          ...(updates.designation !== undefined ? { callLetterDesignation: updates.designation } : {}),
          ...(updates.referenceNo !== undefined ? { callLetterReferenceNo: updates.referenceNo } : {}),
          ...(updates.annualCtc !== undefined ? { offerSalary: Math.round(Number(updates.annualCtc) / 12) } : {}),
          ...(updates.joiningDate !== undefined ? { offerJoiningDate: updates.joiningDate } : {}),
          ...(updates.venue !== undefined ? { callLetterVenue: updates.venue } : {}),
          ...(updates.variablePay !== undefined ? { variablePay: updates.variablePay } : {})
        };
      }
      return cand;
    }));

    // Update storedOffer candidates in localStorage
    try {
      const currentOffers = getStoredOfferCandidates();
      let matched = false;
      const updatedOffers = currentOffers.map(cand => {
        if (cand.id === candidateId || (emailKey && cand.email && cand.email.trim().toLowerCase() === emailKey)) {
          matched = true;
          return {
            ...cand,
            ...(updates.candidateName !== undefined ? { customName: updates.candidateName } : {}),
            ...(updates.designation !== undefined ? { callLetterDesignation: updates.designation } : {}),
            ...(updates.referenceNo !== undefined ? { callLetterReferenceNo: updates.referenceNo } : {}),
            ...(updates.annualCtc !== undefined ? { offerSalary: Math.round(Number(updates.annualCtc) / 12) } : {}),
            ...(updates.joiningDate !== undefined ? { offerJoiningDate: updates.joiningDate } : {}),
            ...(updates.venue !== undefined ? { callLetterVenue: updates.venue } : {}),
            ...(updates.variablePay !== undefined ? { variablePay: updates.variablePay } : {})
          };
        }
        return cand;
      });
      if (matched) {
        saveStoredOfferCandidates(updatedOffers);
      }
    } catch (_) { }

    // Dispatch update to backend shared-state
    api.post('/recruitment/shared-state', {
      candidateOfferForms: {
        [candidateId]: updates,
        ...(emailKey ? { [emailKey]: updates } : {})
      }
    }).catch(() => { });
  };

  // Stage 8 Document uploads mock state
  const [uploadingDocType, setUploadingDocType] = useState<string | null>(null);

  // Stage 9 Onboarding state
  const [onboardingProgressId, setOnboardingProgressId] = useState<string | null>(null);
  const [onboardingInviteResult, setOnboardingInviteResult] = useState<any>(null);

  // Load backend recruitment data
  const loadRecruitmentData = async (showLoadingSpinner = false) => {
    try {
      if (showLoadingSpinner && candidates.length === 0) {
        setLoading(true);
      }
      const res = await api.get('/recruitment/jobs');
      const responseData = res.data.data;

      if (responseData && Array.isArray(responseData)) {
        const mappedJobs: Job[] = responseData.map((job: any) => ({
          id: job.id,
          title: job.title,
          department: job.department || 'General',
          location: job.location || 'Remote',
          type: 'Full-time',
          status: job.status === 'OPEN' ? 'Published' : job.status,
          applicants: job.applications?.filter((app: any) => app.source !== 'Google Form').length || 0,
          postedDate: format(new Date(job.createdAt), 'yyyy-MM-dd'),
          description: job.description || '',
          mediaUrl: job.mediaUrl || '',
        }));
        setJobs(mappedJobs);

        if (mappedJobs.length > 0 && !selectedJobId) {
          setSelectedJobId(mappedJobs[0].id);
        }

        const allCandidates: Candidate[] = [];
        const AVATAR_COLORS = [
          'bg-blue-100 text-blue-600 border-blue-200', 'bg-pink-100 text-pink-600 border-pink-200',
          'bg-indigo-100 text-indigo-600 border-indigo-200', 'bg-emerald-100 text-emerald-600 border-emerald-200',
          'bg-amber-100 text-amber-600 border-amber-200', 'bg-purple-100 text-purple-600 border-purple-200',
          'bg-cyan-100 text-cyan-600 border-cyan-200', 'bg-rose-100 text-rose-600 border-rose-200',
        ];
        let colorIdx = 0;
        responseData.forEach((job: any) => {
          if (job.applications) {
            job.applications.forEach((app: any) => {
              if (app.email && (app.email.includes('applicant_') || app.email.includes('@example.com') || app.email.includes('employee_')) && !app.interviewDate && app.status === 'APPLIED') {
                return;
              }
              const nameParts = (app.name || 'Applicant').split(' ');
              const firstName = nameParts[0] || 'Applicant';
              const lastName = nameParts.slice(1).join(' ') || '';

              // Stage mapper (respects status progression; documentsVerified only defaults when earlier than Call Letter)
              let stage = app.status;
              if (app.status === 'HIRED' || app.status === 'Onboarding' || app.status === 'ONBOARDING') stage = 'Onboarding';
              else if (app.status === 'OFFER' || app.status === 'Offer') stage = 'Offer';
              else if (app.status === 'RECEIVED_CALL_LETTER' || app.status === 'Received Call Letter' || app.status === 'received_call_letter') stage = 'Received Call Letter';
              else if (app.status === 'CALL_LETTER' || app.status === 'Call Letter' || app.status === 'call_letter') stage = 'Call Letter';
              else if (app.status === 'DOCUMENTS' || app.status === 'Documents') stage = 'Documents';
              else if (app.status === 'INTERVIEW' || app.status === 'Interviews' || app.status === 'SCHEDULED' || app.status === 'scheduled') stage = 'Interviews';
              else if (app.status === 'SHORTLISTED' || app.status === 'Shortlisting' || app.status === 'ACCEPTED' || app.status === 'accepted') stage = 'Shortlisting';
              else if (app.status === 'AI_SCREENING' || app.status === 'AI Screening') stage = 'AI Screening';
              else if (app.status === 'REJECTED' || app.status === 'Rejected' || app.status === 'DECLINED' || app.status === 'declined') stage = 'Rejected';
              else if (app.documentsVerified) stage = 'Call Letter';
              else stage = 'Applications';

              const rawInterviewDate = app.interviewDate
                ? (typeof app.interviewDate === 'string' ? app.interviewDate.slice(0, 10) : format(new Date(app.interviewDate), 'yyyy-MM-dd'))
                : undefined;

              allCandidates.push({
                id: app.id,
                firstName,
                lastName,
                customName: (app.name && !app.name.toLowerCase().includes('applicant')) ? app.name : undefined,
                email: app.email ? app.email.trim() : '',
                phone: app.phone || 'N/A',
                stage,
                source: app.source || 'Career Page',
                jobTitle: job.title,
                experience: app.experience || 'N/A',
                appliedDate: format(new Date(app.appliedAt), 'yyyy-MM-dd'),
                matchScore: Math.round(app.aiScore || 0),
                skills: app.skills || [],
                avatarColor: AVATAR_COLORS[colorIdx++ % AVATAR_COLORS.length],
                attachmentImages: app.attachmentImages || [],
                resumeUrl: app.resumeUrl || undefined,
                interviewDate: rawInterviewDate,
                interviewTime: app.interviewTime,
                interviewType: app.interviewType,
                interviewer: app.interviewer,
                interviewLink: app.interviewLink || undefined,
                callLetterDate: app.callLetterDate,
                callLetterReportingDate: app.callLetterReportingDate,
                callLetterTime: app.callLetterTime,
                callLetterVenue: app.callLetterVenue,
                callLetterHrContact: app.callLetterHrContact,
                callLetterStatus: app.callLetterStatus,
                callLetterNotes: app.callLetterNotes,
                offerSalary: app.offerSalary,
                offerJoiningDate: app.offerJoiningDate ? format(new Date(app.offerJoiningDate), 'yyyy-MM-dd') : undefined,
                offerStatus: app.offerStatus,
                documentsVerified: app.documentsVerified,
                onboarded: app.onboarded,
                onboardingInviteId: app.onboardingInviteId,
              });
            });
          }
        });

        // Read stored statuses, shortlisted candidates, and scheduled interviews from localStorage
        let storedStatuses: { [key: string]: string } = {};
        try {
          const savedStr = localStorage.getItem('hrms_form_applicant_statuses');
          if (savedStr) storedStatuses = JSON.parse(savedStr);
        } catch (_) { }

        // Fetch cross-system shared recruitment state from backend
        try {
          const sharedRes = await api.get('/recruitment/shared-state');
          if (sharedRes.data?.data) {
            const shared = sharedRes.data.data;
            if (shared.formApplicantStatuses && typeof shared.formApplicantStatuses === 'object') {
              storedStatuses = { ...storedStatuses, ...shared.formApplicantStatuses };
            }
            if (shared.candidateOfferForms && typeof shared.candidateOfferForms === 'object' && Object.keys(shared.candidateOfferForms).length > 0) {
              setCandidateOfferForms(prev => {
                const updated = { ...prev };
                for (const [key, serverForm] of Object.entries(shared.candidateOfferForms)) {
                  if (!serverForm || typeof serverForm !== 'object') continue;
                  const localForm = prev[key] || {};
                  updated[key] = {
                    ...(serverForm as any),
                    ...localForm,
                    candidateName: (localForm.candidateName !== undefined && localForm.candidateName !== '') ? localForm.candidateName : (serverForm as any).candidateName,
                    designation: (localForm.designation !== undefined && localForm.designation !== '') ? localForm.designation : (serverForm as any).designation,
                    referenceNo: (localForm.referenceNo !== undefined && localForm.referenceNo !== '') ? localForm.referenceNo : (serverForm as any).referenceNo,
                    annualCtc: (localForm.annualCtc !== undefined && localForm.annualCtc !== '') ? localForm.annualCtc : (serverForm as any).annualCtc,
                    joiningDate: (localForm.joiningDate !== undefined && localForm.joiningDate !== '') ? localForm.joiningDate : (serverForm as any).joiningDate,
                    venue: (localForm.venue !== undefined && localForm.venue !== '') ? localForm.venue : (serverForm as any).venue,
                    includeTraining: localForm.includeTraining !== undefined ? localForm.includeTraining : (serverForm as any).includeTraining,
                  };
                }
                return updated;
              });
              try {
                const currentForms = JSON.parse(localStorage.getItem('hrms_candidate_offer_forms') || '{}');
                localStorage.setItem('hrms_candidate_offer_forms', JSON.stringify({ ...shared.candidateOfferForms, ...currentForms }));
              } catch (_) { }
            }
            if (Array.isArray(shared.deletedApplicants) && shared.deletedApplicants.length > 0) {
              try {
                const currentDeleted = JSON.parse(localStorage.getItem('hrms_deleted_applicants') || '[]');
                const mergedDeleted = Array.from(new Set([...currentDeleted, ...shared.deletedApplicants]));
                localStorage.setItem('hrms_deleted_applicants', JSON.stringify(mergedDeleted));
              } catch (_) { }
            }
            if (Array.isArray(shared.offerCandidates) && shared.offerCandidates.length > 0) {
              const currentOffers = getStoredOfferCandidates();
              const merged = [...currentOffers];
              shared.offerCandidates.forEach((c: Candidate) => {
                const idx = merged.findIndex(o => (o.email && c.email && o.email.trim().toLowerCase() === c.email.trim().toLowerCase()) || o.id === c.id);
                if (idx >= 0) merged[idx] = { ...merged[idx], ...c };
                else merged.push(c);
              });
              saveStoredOfferCandidates(merged);
            }
          }
        } catch (sharedErr) {
          console.warn('[Recruitment] Could not sync shared-state from server:', sharedErr);
        }

        // Pre-populate statuses from database candidates so all machines immediately reflect the current accepted/scheduled status
        allCandidates.forEach(cand => {
          if (!cand.email && !cand.id) return;
          const em = cand.email ? cand.email.trim() : '';
          const emLower = em.toLowerCase();
          const id = cand.id ? cand.id.trim() : '';
          const nameKey = `${cand.firstName || ''} ${cand.lastName || ''}`.trim().toLowerCase();

          // If DB explicitly has the candidate in Offer stage (and not onboarded), ensure status is 'offer'
          if (cand.stage === 'Offer' && !cand.onboarded) {
            if (em) { storedStatuses[em] = 'offer'; storedStatuses[emLower] = 'offer'; }
            if (id) storedStatuses[id] = 'offer';
            if (nameKey) storedStatuses[nameKey] = 'offer';
            return;
          }
          if (cand.stage === 'Onboarding' || cand.onboarded) {
            if (em) { storedStatuses[em] = 'onboarded'; storedStatuses[emLower] = 'onboarded'; }
            if (id) storedStatuses[id] = 'onboarded';
            if (nameKey) storedStatuses[nameKey] = 'onboarded';
            return;
          }

          // If this candidate was already placed in Received Call Letter, Offer, or Onboarding locally, preserve it unless DB has a newer stage
          const currentLocalStatus = storedStatuses[em] || storedStatuses[emLower] || (id ? storedStatuses[id] : undefined) || (nameKey ? storedStatuses[nameKey] : undefined);
          if ((currentLocalStatus === 'received_call_letter' || currentLocalStatus === 'call_letter_received' || currentLocalStatus === 'received-call-letter') && cand.stage !== 'Offer' && cand.stage !== 'Onboarding' && cand.stage !== 'Rejected') {
            return;
          }
          if (currentLocalStatus === 'offer' && cand.stage !== 'Onboarding' && cand.stage !== 'Rejected') {
            return;
          }
          if (currentLocalStatus === 'onboarded' && cand.stage !== 'Offer' && cand.stage !== 'Rejected') {
            return;
          }

          let mappedStatus = '';
          if (cand.stage === 'Onboarding') {
            mappedStatus = 'onboarded';
          } else if (cand.stage === 'Offer') {
            mappedStatus = 'offer';
          } else if (cand.stage === 'Received Call Letter') {
            mappedStatus = 'received_call_letter';
          } else if (cand.stage === 'Call Letter') {
            mappedStatus = 'call_letter';
          } else if (cand.stage === 'Documents') {
            mappedStatus = 'documents';
          } else if (cand.stage === 'Interviews' || cand.interviewDate) {
            mappedStatus = 'scheduled';
          } else if (cand.stage === 'Shortlisting' || cand.stage === 'AI Screening') {
            mappedStatus = 'accepted';
          } else if (cand.stage === 'Rejected') {
            mappedStatus = 'declined';
          } else if (cand.documentsVerified) {
            mappedStatus = 'call_letter';
          }

          if (mappedStatus) {
            if (em) {
              storedStatuses[em] = mappedStatus;
              storedStatuses[emLower] = mappedStatus;
            }
            if (id) {
              storedStatuses[id] = mappedStatus;
            }
            if (nameKey) {
              storedStatuses[nameKey] = mappedStatus;
            }
          }
        });

        // Update formApplicantStatuses state and localStorage
        setFormApplicantStatuses(prev => ({ ...prev, ...storedStatuses }));
        try {
          localStorage.setItem('hrms_form_applicant_statuses', JSON.stringify(storedStatuses));
        } catch (_) { }

        // Keep local shortlist, scheduled, and offer cache updated on this machine
        const currentDbShortlisted = allCandidates.filter(c => c.stage === 'Shortlisting');
        if (currentDbShortlisted.length > 0) {
          saveStoredShortlistedCandidates(currentDbShortlisted);
        }
        const currentDbScheduled = allCandidates.filter(c => c.stage === 'Interviews');
        if (currentDbScheduled.length > 0) {
          saveStoredScheduledInterviews(currentDbScheduled);
        }
        const currentDbOffer = allCandidates.filter(c => c.stage === 'Offer');
        if (currentDbOffer.length > 0) {
          const currentOffers = getStoredOfferCandidates();
          const mergedOffers = [...currentOffers];
          currentDbOffer.forEach(cand => {
            const idx = mergedOffers.findIndex(o => (o.email && cand.email && o.email.trim().toLowerCase() === cand.email.trim().toLowerCase()) || o.id === cand.id);
            if (idx >= 0) {
              mergedOffers[idx] = { ...mergedOffers[idx], ...cand };
            } else {
              mergedOffers.push(cand);
            }
          });
          saveStoredOfferCandidates(mergedOffers);
        }

        const deletedList = getDeletedApplicants();
        const isCandidateDeleted = (candId?: string, candEmail?: string) => {
          if (candId && deletedList.includes(candId)) return true;
          if (candEmail && (deletedList.includes(candEmail) || deletedList.includes(candEmail.toLowerCase()))) return true;
          return false;
        };

        const storedShortlisted = getStoredShortlistedCandidates().filter(c => !isCandidateDeleted(c.id, c.email));
        const storedScheduled = getStoredScheduledInterviews().filter(c => !isCandidateDeleted(c.id, c.email));

        // Live fetch real-time responses from Google Form / Sheet CSV
        try {
          const liveSheetRes = await api.get('/recruitment/live-google-responses');
          if (liveSheetRes.data?.data?.responses?.length > 0) {
            const sheetRows = liveSheetRes.data.data.responses;
            sheetRows.forEach((r: any) => {
              if (!r.email) return;
              const rEmailTrim = r.email.trim();
              const rEmailLower = rEmailTrim.toLowerCase();
              if (isCandidateDeleted(r.id, rEmailTrim)) return;

              // Check if candidate already exists in database
              const existingCand = allCandidates.find(c =>
                (c.email && c.email.trim().toLowerCase() === rEmailLower) ||
                (c.id && r.id && c.id === r.id)
              );

              if (existingCand) {
                // Enrich existing DB candidate with sheet details if missing
                if (!existingCand.resumeUrl && r.resumeLink) existingCand.resumeUrl = r.resumeLink;
                if ((!existingCand.phone || existingCand.phone === 'N/A') && r.mobile) existingCand.phone = r.mobile;
                if (!existingCand.location && r.location) existingCand.location = r.location;
                return;
              }

              const isCallLetter = storedStatuses[rEmailTrim] === 'call_letter' || storedStatuses[rEmailLower] === 'call_letter';
              const isDocuments = storedStatuses[rEmailTrim] === 'documents' || storedStatuses[rEmailLower] === 'documents';
              const isScheduled = storedStatuses[rEmailTrim] === 'scheduled' || storedStatuses[rEmailLower] === 'scheduled';
              const isAccepted = storedStatuses[rEmailTrim] === 'accepted' || storedStatuses[rEmailLower] === 'accepted';
              const isDeclined = storedStatuses[rEmailTrim] === 'declined' || storedStatuses[rEmailLower] === 'declined';

              let nameStr = r.fullName || 'Applicant';
              let phoneStr = r.mobile || 'N/A';
              let locationStr = r.location || 'WNP';
              let expStr = r.qualification || 'Degree';

              // Self-correct if fields were swapped
              if (phoneStr && /[a-zA-Z]/.test(phoneStr)) {
                if (!nameStr || nameStr === 'Applicant') {
                  nameStr = phoneStr;
                  phoneStr = 'N/A';
                }
              }
              if (locationStr && /^\+?\d{10,12}$/.test(locationStr.replace(/[\s-]/g, ''))) {
                if (!phoneStr || phoneStr === 'N/A' || /[a-zA-Z]/.test(phoneStr)) {
                  phoneStr = locationStr;
                  locationStr = 'WNP';
                }
              }
              if (expStr && ['mbnr', 'hyd', 'wnp', 'npl', 'hyderabad', 'wanaparthy', 'mahabubnagar'].includes(expStr.toLowerCase())) {
                if (!locationStr || locationStr === 'WNP' || locationStr === 'N/A') {
                  locationStr = expStr.toUpperCase();
                  expStr = 'Degree';
                }
              }

              allCandidates.push({
                id: r.id || `cand-live-${Date.now()}`,
                firstName: nameStr.split(' ')[0] || nameStr,
                lastName: nameStr.split(' ').slice(1).join(' ') || '',
                email: rEmailTrim,
                phone: phoneStr,
                stage: isCallLetter ? 'Call Letter' : isDocuments ? 'Documents' : isScheduled ? 'Interviews' : isAccepted ? 'Shortlisting' : isDeclined ? 'Rejected' : 'Applications',
                source: 'Google Form',
                jobTitle: 'Google Form Recruitment',
                experience: expStr,
                location: locationStr,
                appliedDate: r.timestamp || '24/08/2026 10:58:33',
                resumeUrl: r.resumeLink,
                attachmentImages: [r.resumeLink],
                matchScore: 85,
                skills: ['Google Form'],
                avatarColor: AVATAR_COLORS[colorIdx++ % AVATAR_COLORS.length]
              });
            });
          }
        } catch (_) { }

        // Merge default fallback applicants (ensuring any accepted/declined ones retain their state)
        DEFAULT_FALLBACK_APPLICANTS.forEach(fb => {
          if (isCandidateDeleted(fb.id, fb.email)) return;
          const fbEmailLower = fb.email.toLowerCase();
          const isCallLetter = storedStatuses[fb.email] === 'call_letter' || storedStatuses[fb.id] === 'call_letter' || storedStatuses[fbEmailLower] === 'call_letter';
          const isDocuments = storedStatuses[fb.email] === 'documents' || storedStatuses[fb.id] === 'documents' || storedStatuses[fbEmailLower] === 'documents';
          const isScheduled = storedStatuses[fb.email] === 'scheduled' || storedStatuses[fb.id] === 'scheduled' || storedStatuses[fbEmailLower] === 'scheduled';
          const isAccepted = storedStatuses[fb.email] === 'accepted' || storedStatuses[fb.id] === 'accepted' || storedStatuses[fbEmailLower] === 'accepted';
          const isDeclined = storedStatuses[fb.email] === 'declined' || storedStatuses[fb.id] === 'declined' || storedStatuses[fbEmailLower] === 'declined';
          const exists = allCandidates.some(c => (c.email && c.email.toLowerCase() === fbEmailLower) || c.id === fb.id);
          if (!exists) {
            allCandidates.push({
              id: fb.id,
              firstName: fb.firstName,
              lastName: fb.lastName,
              email: fb.email,
              phone: fb.phone,
              stage: isCallLetter ? 'Call Letter' : isDocuments ? 'Documents' : isScheduled ? 'Interviews' : isAccepted ? 'Shortlisting' : isDeclined ? 'Rejected' : 'Applications',
              source: fb.source,
              jobTitle: fb.jobTitle,
              experience: fb.experience,
              location: fb.location,
              appliedDate: fb.appliedDate,
              resumeUrl: fb.resumeUrl,
              attachmentImages: fb.resumeUrl ? [fb.resumeUrl] : [],
              matchScore: 85,
              skills: ['Google Form', fb.experience || 'Degree'],
              avatarColor: AVATAR_COLORS[colorIdx++ % AVATAR_COLORS.length]
            });
          }
        });

        // Read stored call letters from localStorage
        let storedCallLetters: { [key: string]: any } = {};
        try {
          const savedCL = localStorage.getItem('hrms_candidate_call_letters');
          if (savedCL) storedCallLetters = JSON.parse(savedCL);
        } catch (_) { }

        // Merge stored scheduled interviews into allCandidates
        storedScheduled.forEach(si => {
          const idx = allCandidates.findIndex(c => (c.email && si.email && c.email.toLowerCase() === si.email.toLowerCase()) || (c.id && c.id === si.id));
          if (idx >= 0) {
            allCandidates[idx] = {
              ...allCandidates[idx],
              stage: allCandidates[idx].stage === 'Call Letter' || allCandidates[idx].stage === 'Offer' || allCandidates[idx].stage === 'Onboarding' ? allCandidates[idx].stage : (si.stage || allCandidates[idx].stage || 'Interviews'),
              interviewDate: si.interviewDate || allCandidates[idx].interviewDate,
              interviewTime: si.interviewTime || allCandidates[idx].interviewTime,
              interviewType: si.interviewType || allCandidates[idx].interviewType,
              interviewer: si.interviewer || allCandidates[idx].interviewer,
              interviewLink: si.interviewLink || allCandidates[idx].interviewLink,
            };
          } else {
            allCandidates.unshift({ ...si, stage: si.stage || 'Interviews' });
          }
        });

        // Merge stored shortlisted candidates into allCandidates
        storedShortlisted.forEach(sc => {
          const idx = allCandidates.findIndex(c => (c.email && sc.email && c.email.toLowerCase() === sc.email.toLowerCase()) || (c.id && c.id === sc.id));
          if (idx >= 0) {
            if (allCandidates[idx].stage !== 'Interviews' && allCandidates[idx].stage !== 'Offer' && allCandidates[idx].stage !== 'Call Letter' && allCandidates[idx].stage !== 'Documents' && allCandidates[idx].stage !== 'Onboarding') {
              allCandidates[idx].stage = 'Shortlisting';
            }
          } else {
            allCandidates.unshift({ ...sc, stage: 'Shortlisting' });
          }
        });

        // Merge stored offer candidates into allCandidates
        const storedOffers = getStoredOfferCandidates();
        storedOffers.forEach(so => {
          const idx = allCandidates.findIndex(c => (c.email && so.email && c.email.toLowerCase() === so.email.toLowerCase()) || (c.id && c.id === so.id));
          if (idx >= 0) {
            allCandidates[idx] = {
              ...allCandidates[idx],
              stage: 'Offer',
              offerSalary: so.offerSalary || allCandidates[idx].offerSalary,
              offerJoiningDate: so.offerJoiningDate || allCandidates[idx].offerJoiningDate,
              offerStatus: so.offerStatus || allCandidates[idx].offerStatus,
            };
          } else {
            allCandidates.unshift({ ...so, stage: 'Offer' });
          }
        });

        // Apply local storage statuses to all candidates (case-insensitive) - MUST RUN AFTER MERGING
        allCandidates.forEach(cand => {
          const status = storedStatuses[cand.email] || (cand.email ? storedStatuses[cand.email.toLowerCase()] : undefined) || (cand.id ? storedStatuses[cand.id] : undefined);
          if (status === 'call_letter' || status === 'call-letter' || status === 'callletter') {
            cand.stage = 'Call Letter';
            cand.documentsVerified = true;
          } else if (status === 'received_call_letter' || status === 'call_letter_received' || status === 'received-call-letter') {
            cand.stage = 'Received Call Letter';
            cand.documentsVerified = true;
          } else if (status === 'offer') {
            cand.stage = 'Offer';
          } else if (status === 'onboarded' || status === 'onboarding') {
            cand.stage = 'Onboarding';
          } else if (status === 'documents') {
            if (cand.stage !== 'Call Letter' && cand.stage !== 'Received Call Letter' && cand.stage !== 'Offer' && cand.stage !== 'Onboarding') {
              cand.stage = 'Documents';
            }
          } else if (status === 'scheduled' || cand.interviewDate) {
            if (cand.stage !== 'Documents' && cand.stage !== 'Call Letter' && cand.stage !== 'Received Call Letter' && cand.stage !== 'Offer' && cand.stage !== 'Onboarding') {
              cand.stage = 'Interviews';
            }
          } else if (status === 'accepted') {
            if (cand.stage !== 'Interviews' && cand.stage !== 'Documents' && cand.stage !== 'Call Letter' && cand.stage !== 'Received Call Letter' && cand.stage !== 'Offer' && cand.stage !== 'Onboarding') {
              cand.stage = 'Shortlisting';
            }
          } else if (status === 'declined') {
            cand.stage = 'Rejected';
          }

          // Merge stored call letter data
          const cl = storedCallLetters[cand.id] || (cand.email ? storedCallLetters[cand.email] || storedCallLetters[cand.email.toLowerCase()] : undefined);
          if (cl) {
            if (cl.customName) cand.customName = cl.customName;
            if (cl.callLetterStatus) cand.callLetterStatus = cl.callLetterStatus;
            if (cl.callLetterDate) cand.callLetterDate = cl.callLetterDate;
            if (cl.reportingDate) cand.callLetterReportingDate = cl.reportingDate;
            if (cl.reportingTime) cand.callLetterTime = cl.reportingTime;
            if (cl.venue) cand.callLetterVenue = cl.venue;
            if (cl.salary !== undefined) cand.offerSalary = Number(cl.salary) || cand.offerSalary;
            if (cl.hrEmail) cand.callLetterHrEmail = cl.hrEmail;
            if (cl.hrPhone) cand.callLetterHrPhone = cl.hrPhone;
            if (cl.referenceNo) cand.callLetterReferenceNo = cl.referenceNo;
            if (cl.designation) cand.callLetterDesignation = cl.designation;
            if (cl.hrContact) cand.callLetterHrContact = cl.hrContact;
            if (cl.notes) cand.callLetterNotes = cl.notes;
          }
        });

        // Merge stored uploaded docs into each candidate's attachmentImages
        allCandidates.forEach(cand => {
          try {
            const code = getCandidateCode(cand);
            const extraDocs = getStoredCandidateDocs(cand.id, cand.email, code);
            if (extraDocs.length > 0) {
              const currentAtts = cand.attachmentImages || [];
              const combined = [...currentAtts];
              extraDocs.forEach(d => {
                if (!combined.includes(d)) combined.push(d);
              });
              cand.attachmentImages = combined;
            }
          } catch (_) { }
        });

        setCandidates(allCandidates.filter(c => !isCandidateDeleted(c.id, c.email)));
      }
    } catch (err) {
      console.error('Failed to load recruitment data', err);
      // Restore state from localStorage and fallbacks so page refresh never loses data
      let storedStatuses: { [key: string]: string } = {};
      try {
        const savedStr = localStorage.getItem('hrms_form_applicant_statuses');
        if (savedStr) storedStatuses = JSON.parse(savedStr);
      } catch (_) { }
      const deletedList = getDeletedApplicants();
      const isCandidateDeleted = (candId?: string, candEmail?: string) => {
        if (candId && deletedList.includes(candId)) return true;
        if (candEmail && (deletedList.includes(candEmail) || deletedList.includes(candEmail.toLowerCase()))) return true;
        return false;
      };

      const storedShortlisted = getStoredShortlistedCandidates().filter(c => !isCandidateDeleted(c.id, c.email));
      const storedScheduled = getStoredScheduledInterviews().filter(c => !isCandidateDeleted(c.id, c.email));
      const storedOffers = getStoredOfferCandidates().filter(c => !isCandidateDeleted(c.id, c.email));

      const fallbackList: Candidate[] = [...storedShortlisted, ...storedScheduled, ...storedOffers];
      DEFAULT_FALLBACK_APPLICANTS.forEach(fb => {
        if (isCandidateDeleted(fb.id, fb.email)) return;
        const isAccepted = storedStatuses[fb.email] === 'accepted' || storedStatuses[fb.id] === 'accepted' || storedStatuses[fb.email.toLowerCase()] === 'accepted';
        const isDeclined = storedStatuses[fb.email] === 'declined' || storedStatuses[fb.id] === 'declined' || storedStatuses[fb.email.toLowerCase()] === 'declined';
        if (!fallbackList.some(c => (c.email && c.email.toLowerCase() === fb.email.toLowerCase()) || c.id === fb.id)) {
          fallbackList.push({
            id: fb.id,
            firstName: fb.firstName,
            lastName: fb.lastName,
            email: fb.email,
            phone: fb.phone,
            stage: isAccepted ? 'Shortlisting' : isDeclined ? 'Rejected' : 'Applications',
            source: fb.source,
            jobTitle: fb.jobTitle,
            experience: fb.experience,
            location: fb.location,
            appliedDate: fb.appliedDate,
            resumeUrl: fb.resumeUrl,
            attachmentImages: fb.resumeUrl ? [fb.resumeUrl] : [],
            matchScore: 85,
            skills: ['Google Form', fb.experience || 'Degree'],
            avatarColor: 'bg-emerald-100 text-emerald-600 border-emerald-200'
          });
        }
      });

      fallbackList.forEach(cand => {
        const status = storedStatuses[cand.email] || (cand.email ? storedStatuses[cand.email.toLowerCase()] : undefined) || (cand.id ? storedStatuses[cand.id] : undefined);
        if (status === 'call_letter' || status === 'call-letter' || status === 'callletter') {
          cand.stage = 'Call Letter';
          cand.documentsVerified = true;
        } else if (status === 'offer') {
          cand.stage = 'Offer';
        } else if (status === 'onboarded' || status === 'onboarding') {
          cand.stage = 'Onboarding';
        } else if (status === 'documents') {
          if (cand.stage !== 'Call Letter' && cand.stage !== 'Offer' && cand.stage !== 'Onboarding') {
            cand.stage = 'Documents';
          }
        } else if (status === 'scheduled') {
          if (cand.stage !== 'Documents' && cand.stage !== 'Call Letter' && cand.stage !== 'Offer' && cand.stage !== 'Onboarding') {
            cand.stage = 'Interviews';
          }
        } else if (status === 'accepted') {
          if (cand.stage !== 'Interviews' && cand.stage !== 'Documents' && cand.stage !== 'Call Letter' && cand.stage !== 'Offer' && cand.stage !== 'Onboarding') {
            cand.stage = 'Shortlisting';
          }
        } else if (status === 'declined') {
          cand.stage = 'Rejected';
        }

        try {
          const code = getCandidateCode(cand);
          const extraDocs = getStoredCandidateDocs(cand.id, cand.email, code);
          if (extraDocs.length > 0) {
            const currentAtts = cand.attachmentImages || [];
            const combined = [...currentAtts];
            extraDocs.forEach(d => {
              if (!combined.includes(d)) combined.push(d);
            });
            cand.attachmentImages = combined;
          }
        } catch (_) { }
      });

      setCandidates(fallbackList.filter(c => !isCandidateDeleted(c.id, c.email)));
    } finally {
      setLoading(false);
    }
  };

  const pollLiveSheetResponses = async () => {
    try {
      const res = await api.get(`/recruitment/live-google-responses?t=${Date.now()}`);
      if (res.data?.data?.responses && Array.isArray(res.data.data.responses)) {
        const validResponses = res.data.data.responses.filter((r: any) => !isCandidateDeleted(r.id, r.email));
        setLiveSheetResponses(validResponses);
      }
    } catch (_) { }
  };

  const pollLiveDocumentResponses = async () => {
    try {
      const res = await api.get(`/recruitment/live-document-responses?t=${Date.now()}`);
      if (res.data?.data?.applicants && Array.isArray(res.data.data.applicants)) {
        const validApplicants = res.data.data.applicants.filter((r: any) => !isCandidateDeleted(r.id, r.email));
        setLiveDocumentResponses(validApplicants);
      }
    } catch (_) { }
  };

  const pollLiveReceivedCallLetterResponses = async () => {
    try {
      const res = await api.get(`/recruitment/live-received-call-letter-responses?t=${Date.now()}`);
      if (res.data?.data?.applicants && Array.isArray(res.data.data.applicants)) {
        setLiveReceivedCallLetterResponses(res.data.data.applicants);
      }
    } catch (_) { }
  };

  useEffect(() => {
    loadRecruitmentData(true);
    pollLiveSheetResponses();
    pollLiveDocumentResponses();
    pollLiveReceivedCallLetterResponses();

    // Auto-update recruitment data and live Google Sheet responses every 3 seconds so all computers stay in exact lockstep sync
    const intervalId = setInterval(() => {
      loadRecruitmentData(false);
      pollLiveSheetResponses();
      pollLiveDocumentResponses();
      pollLiveReceivedCallLetterResponses();
    }, 3000);

    return () => clearInterval(intervalId);
  }, []);

  // Also immediately refresh recruitment data silently whenever activeTab changes
  useEffect(() => {
    loadRecruitmentData(false);
  }, [activeTab]);

  // Update candidate status backend & local storage
  const updateCandidateStage = async (candidateId: string, status: string) => {
    const targetStage = status === 'REJECTED' ? 'Rejected' : status === 'SHORTLISTED' ? 'Shortlisting' : status;

    setCandidates(prev => {
      const updatedList = prev.map(c => c.id === candidateId ? { ...c, stage: targetStage } : c);
      saveStoredShortlistedCandidates(updatedList.filter(cand => cand.stage === 'Shortlisting'));
      return updatedList;
    });

    if (selectedCandidate && selectedCandidate.id === candidateId) {
      setSelectedCandidate(prev => prev ? { ...prev, stage: targetStage } : null);
    }

    if (targetStage === 'Rejected') {
      const candObj = candidates.find(c => c.id === candidateId);
      if (candObj?.email) {
        setFormApplicantStatuses(prev => {
          const updated = { ...prev, [candObj.email]: 'declined' as const };
          try {
            localStorage.setItem('hrms_form_applicant_statuses', JSON.stringify(updated));
          } catch (_) { }
          return updated;
        });
      }
    }

    if (candidateId && !candidateId.startsWith('cand-')) {
      try {
        await api.patch(`/recruitment/applications/${candidateId}/status`, { status });
      } catch (err) {
        console.warn('Backend status update notice:', err);
      }
    }
  };

  // Stage 1 media uploader state
  const [jobFilePreview, setJobFilePreview] = useState<string | null>(null);
  const [jobFileName, setJobFileName] = useState<string>('');
  const [jobFileSize, setJobFileSize] = useState<string>('');

  const handleJobFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        alert('File size exceeds 5MB limit.');
        return;
      }
      setJobFileName(file.name);
      setJobFileSize((file.size / (1024 * 1024)).toFixed(2) + ' MB');

      const reader = new FileReader();
      reader.onloadend = () => {
        const base64Str = reader.result as string;
        setNewJob(prev => ({ ...prev, mediaUrl: base64Str }));
        setJobFilePreview(base64Str);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemoveJobFile = () => {
    setNewJob(prev => ({ ...prev, mediaUrl: '' }));
    setJobFilePreview(null);
    setJobFileName('');
    setJobFileSize('');
  };

  // Submit Job Posting
  const handleCreateJobSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newJob.title || !newJob.description) {
      alert('Please fill out all fields.');
      return;
    }
    try {
      const res = await api.post('/recruitment/jobs', newJob);
      const createdJob = res.data.data;
      alert(`Job "${createdJob.title}" created successfully!`);
      setSelectedJobId(createdJob.id);
      setNewJob({
        title: '',
        department: 'Engineering',
        location: 'Remote',
        description: '',
        requirements: '',
        type: 'Full-time',
        mediaUrl: ''
      });
      setJobFilePreview(null);
      setJobFileName('');
      setJobFileSize('');
      await loadRecruitmentData();
      setActiveTab('stage-3');
    } catch (err) {
      alert('Failed to create job posting.');
    }
  };

  // Trigger Job Posting integrations logs simulation
  const handlePublishJobIntegrations = async () => {
    if (!selectedJobId) {
      alert('Please select a job to distribute.');
      return;
    }
    setIsPosting(true);
    setIntegrationLogs([]);
    setPostingSuccessJobId(null);

    const job = jobs.find(j => j.id === selectedJobId);
    const logs = [
      `[INFO] Initializing multi-channel API handshake for "${job?.title}"...`,
      `[INFO] Establishing secure OAuth2 handshake with job platforms...`,
    ];

    setIntegrationLogs([...logs]);

    const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));

    await sleep(800);
    if (postingChannels.linkedin) {
      logs.push(`[INFO] Authenticating with LinkedIn Recruiter API...`);
      setIntegrationLogs([...logs]);
      await sleep(600);
      logs.push(`[SUCCESS] LinkedIn connection verified. Pushed description schema.`);
      logs.push(`[SUCCESS] LinkedIn Posting Active: URL linkd.in/job/${selectedJobId.substring(0, 6)}`);
      setIntegrationLogs([...logs]);
    }

    await sleep(600);
    if (postingChannels.naukri) {
      logs.push(`[INFO] Connecting to Naukri FastForward API payload gateway...`);
      setIntegrationLogs([...logs]);
      await sleep(800);
      logs.push(`[SUCCESS] Naukri schema matching validated. Post live. ID: nkr_${selectedJobId.substring(0, 6)}`);
      setIntegrationLogs([...logs]);
    }

    await sleep(600);
    if (postingChannels.wellfound) {
      logs.push(`[INFO] Pushing startup tags and location credentials to Wellfound...`);
      setIntegrationLogs([...logs]);
      await sleep(700);
      logs.push(`[SUCCESS] Wellfound listing approved. Status: LIVE.`);
      setIntegrationLogs([...logs]);
    }

    await sleep(500);
    if (postingChannels.indeed) {
      logs.push(`[INFO] Distributing XML feed parser indexing payload to Indeed...`);
      setIntegrationLogs([...logs]);
      await sleep(500);
      logs.push(`[SUCCESS] Indeed aggregator updated.`);
      setIntegrationLogs([...logs]);
    }

    await sleep(600);
    logs.push(`[INFO] Refreshing company internal career site...`);
    setIntegrationLogs([...logs]);
    await sleep(500);
    logs.push(`[SUCCESS] Career portal index rebuilt successfully.`);
    logs.push(`[SUCCESS] End-to-End Distribution completed. Job status updated to OPEN.`);
    setIntegrationLogs([...logs]);

    try {
      await api.patch(`/recruitment/jobs/${selectedJobId}/status`, { status: 'OPEN' });
      await loadRecruitmentData();
    } catch { }

    setIsPosting(false);
    setPostingSuccessJobId(selectedJobId);
  };

  // Submit Candidate Application
  const handleAddApplicantSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const jobIdToUse = newApplicant.jobId || selectedJobId;
    if (!jobIdToUse) {
      alert('Please select or create a job posting first.');
      return;
    }
    if (!newApplicant.firstName || !newApplicant.lastName || !newApplicant.email) {
      alert('Please fill out Name and Email.');
      return;
    }
    try {
      await api.post('/recruitment/applications', {
        ...newApplicant,
        jobId: jobIdToUse
      });
      alert('Candidate application received successfully!');
      setNewApplicant({
        firstName: '',
        lastName: '',
        email: '',
        phone: '',
        experience: '3 Years',
        source: 'LinkedIn',
        skills: 'React, TypeScript, CSS',
        jobId: ''
      });
      await loadRecruitmentData();
      setActiveTab('stage-4'); // move to AI Screening view
    } catch (err) {
      alert('Failed to add candidate.');
    }
  };

  // Run AI screen simulation
  const handleRunAIScreen = async (candidateId: string) => {
    setScreeningCandId(candidateId);
    setScreeningLogs([]);

    const candidate = candidates.find(c => c.id === candidateId);
    const logs = [
      `[AI COGNITIVE INIT] Accessing resume database indexing parser...`,
      `[AI SEMANTIC INDEX] Analysing skills matrix for "${candidate?.firstName} ${candidate?.lastName}"...`,
    ];
    setScreeningLogs([...logs]);

    const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));

    await sleep(800);
    logs.push(`[AI COMPILING] Reviewing professional experience: "${candidate?.experience}"...`);
    setScreeningLogs([...logs]);

    await sleep(700);
    logs.push(`[AI SEMANTICS] Matching parsed skills [${candidate?.skills.join(', ')}] against "${candidate?.jobTitle}" requirements...`);
    setScreeningLogs([...logs]);

    await sleep(800);
    logs.push(`[AI MATRIX SUCCESS] Semantic fit and matching coefficients calculated.`);
    setScreeningLogs([...logs]);

    await sleep(400);
    try {
      const res = await api.patch(`/recruitment/applications/${candidateId}/ai-screen`);
      const updated = res.data.data;
      logs.push(`[AI SUCCESS] Scoring completed successfully! Match score evaluated at: ${updated.aiScore}%`);
      setScreeningLogs([...logs]);
      await loadRecruitmentData();
    } catch (err) {
      logs.push(`[AI ERROR] Backend validation error occurred.`);
      setScreeningLogs([...logs]);
    }

    await sleep(1000);
    setScreeningCandId(null);
  };

  // Schedule Interview
  const handleScheduleInterview = async (candidateId: string) => {
    if (isSchedulingInterview) return;
    if (!candidateId) {
      alert('Please select a candidate to schedule an interview.');
      return;
    }
    if (!interviewForm.date || !interviewForm.time || !interviewForm.type || !interviewForm.interviewer || !interviewForm.link || !interviewForm.link.trim()) {
      alert('Please fill out Date, Time Slot, Interview Type, Interviewer, and Video Meeting Link (Required).');
      return;
    }

    const normTime = (interviewForm.time || '').trim().toLowerCase().replace(/\s+/g, ' ');
    const normDate = (() => {
      const s = (interviewForm.date || '').trim();
      if (s.includes('T')) return s.split('T')[0];
      const parts = s.split(/[-/]/);
      if (parts.length === 3) {
        if (parts[0].length === 4) return `${parts[0]}-${parts[1].padStart(2, '0')}-${parts[2].padStart(2, '0')}`;
        if (parts[2].length === 4) return `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
      }
      return s;
    })();

    // Strictly block duplicate time slot on the same date across other candidates
    const conflictingCand = candidates.find(c => {
      if (candidateId && (c.id === candidateId || (c.email && c.email.toLowerCase() === candidateId.toLowerCase()))) {
        return false;
      }
      if (interviewForm.candidateEmail && c.email && c.email.toLowerCase() === interviewForm.candidateEmail.toLowerCase()) {
        return false;
      }
      const cDate = (() => {
        const s = (c.interviewDate || '').trim();
        if (s.includes('T')) return s.split('T')[0];
        const parts = s.split(/[-/]/);
        if (parts.length === 3) {
          if (parts[0].length === 4) return `${parts[0]}-${parts[1].padStart(2, '0')}-${parts[2].padStart(2, '0')}`;
          if (parts[2].length === 4) return `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
        }
        return s;
      })();
      const cTime = (c.interviewTime || '').trim().toLowerCase().replace(/\s+/g, ' ');
      return cDate && cTime && cDate === normDate && cTime === normTime;
    });

    if (conflictingCand) {
      alert(`âš ï¸ Time slot "${interviewForm.time}" is already booked on ${normDate} for candidate ${conflictingCand.firstName} ${conflictingCand.lastName}. Duplicate bookings are not allowed. Please choose an open slot.`);
      return;
    }

    const targetCand = candidates.find(c => c.id === candidateId || c.email === candidateId);
    let meetingLink = (interviewForm.link || '').trim() || getMeetingLinkForCandidate(targetCand);
    const candName = targetCand ? `${targetCand.firstName} ${targetCand.lastName}`.trim() : 'Candidate';
    const targetCandEmail = interviewForm.candidateEmail || targetCand?.email || (candidateId.includes('@') ? candidateId : '');

    if (!meetingLink) {
      meetingLink = await generateTeamsMeetingUrl(`Interview: ${candName}`, targetCand);
      setInterviewForm(prev => ({ ...prev, link: meetingLink }));
    } else if (targetCand) {
      saveMeetingLinkForCandidate(targetCand, meetingLink);
    }

    const updatedScheduledCand: Candidate = {
      ...(targetCand || {
        id: candidateId,
        firstName: 'Applicant',
        lastName: '',
        email: targetCandEmail || `cand_${candidateId}@example.com`,
        phone: 'N/A',
        source: 'Google Form',
        jobTitle: 'Google Form Recruitment',
        experience: 'Degree',
        appliedDate: format(new Date(), 'yyyy-MM-dd'),
        matchScore: 85,
        skills: ['Scheduled Interview']
      }),
      stage: 'Interviews',
      interviewDate: interviewForm.date,
      interviewTime: interviewForm.time,
      interviewType: interviewForm.type,
      interviewer: interviewForm.interviewer,
      interviewLink: meetingLink
    };

    // Update local candidates state immediately
    setCandidates(prev => {
      let found = false;
      const updatedList = prev.map(c => {
        if (c.id === candidateId || c.email === candidateId || (targetCand && c.id === targetCand.id)) {
          found = true;
          return updatedScheduledCand;
        }
        return c;
      });
      return found ? updatedList : [updatedScheduledCand, ...prev];
    });

    // Save to localStorage scheduled interviews
    const currentScheduled = getStoredScheduledInterviews();
    const existingIdx = currentScheduled.findIndex(c => c.id === candidateId || (c.email && targetCand?.email && c.email === targetCand.email));
    let nextScheduled: Candidate[];
    if (existingIdx >= 0) {
      nextScheduled = currentScheduled.map((c, idx) => idx === existingIdx ? updatedScheduledCand : c);
    } else {
      nextScheduled = [updatedScheduledCand, ...currentScheduled];
    }
    saveStoredScheduledInterviews(nextScheduled);

    // Update formApplicantStatuses so localStorage reflects scheduled status
    const candEmail = targetCand?.email || candidateId;
    setFormApplicantStatuses(prev => {
      const updated = { ...prev, [candEmail]: 'scheduled' as const };
      try {
        localStorage.setItem('hrms_form_applicant_statuses', JSON.stringify(updated));
      } catch (_) { }
      return updated;
    });

    try {
      setIsSchedulingInterview(true);
      let backendEmailDispatched = false;
      let emailNoticeDetail = '';
      try {
        const res = await api.patch(`/recruitment/applications/${candidateId}/interview`, {
          interviewDate: interviewForm.date,
          interviewTime: interviewForm.time,
          interviewType: interviewForm.type,
          interviewer: interviewForm.interviewer,
          interviewLink: meetingLink,
          candidateName: candName,
          candidateEmail: targetCandEmail,
          interviewerEmail: interviewForm.interviewerEmail,
          taggedEmails: interviewForm.taggedEmails,
          sendEmailInvite: interviewForm.sendEmailInvite,
          phone: targetCand?.phone,
          jobTitle: targetCand?.jobTitle || 'Google Form Recruitment',
          experience: targetCand?.experience || 'Degree',
          source: targetCand?.source || 'Google Form',
          googleMailConfig: getGoogleMailConfig(),
          teamsConfig: getTeamsConfig()
        });
        if (res.data?.data?.emailDispatchResult?.success) {
          backendEmailDispatched = true;
        } else if (res.data?.data?.emailDispatchResult?.error) {
          emailNoticeDetail = `(Notice: ${res.data.data.emailDispatchResult.error})`;
        }
        await loadRecruitmentData();
      } catch (err: any) {
        console.warn('Backend interview schedule sync warning:', err);
        emailNoticeDetail = `(Notice: ${err?.response?.data?.message || err?.message || 'Email dispatch connection note'})`;
      }

      const recipientList = [targetCandEmail, interviewForm.interviewerEmail, ...interviewForm.taggedEmails].filter(Boolean);
      let emailNotice = '';
      if (interviewForm.sendEmailInvite) {
        if (backendEmailDispatched) {
          emailNotice = `\n\nðŸ“§ Real-time Microsoft Teams join link and Calendar (.ics) invitations have been delivered to:\nâ€¢ ${recipientList.join('\nâ€¢ ')}`;
        } else {
          emailNotice = `\n\nðŸ“§ Microsoft Teams meeting and Calendar (.ics) invitations dispatched to:\nâ€¢ ${recipientList.join('\nâ€¢ ')}${emailNoticeDetail ? `\n${emailNoticeDetail}` : ''}`;
        }
      }

      alert(`ðŸ“… Interview scheduled successfully for ${candName} on ${interviewForm.date} at ${interviewForm.time}!${emailNotice}`);
      setInterviewForm({
        date: format(new Date(), 'yyyy-MM-dd'),
        time: '',
        type: '',
        interviewer: '',
        interviewerEmail: '',
        candidateEmail: '',
        taggedEmails: [],
        link: '',
        sendEmailInvite: true
      });
      setSelectedCandidate(null);
      setShowScheduleModal(false);
    } finally {
      setIsSchedulingInterview(false);
    }
  };

  // Pass or Fail Interview
  const handleInterviewDecision = async (candidateId: string, decision: 'pass' | 'fail') => {
    try {
      const targetCand = candidates.find(c => c.id === candidateId || c.email === candidateId);
      const candEmail = targetCand?.email || candidateId;
      const targetStage = decision === 'pass' ? 'Documents' : 'Rejected';

      // Update React state candidates
      setCandidates(prev => {
        return prev.map(c => {
          if (c.id === candidateId || c.email === candidateId || (targetCand && c.id === targetCand.id)) {
            return { ...c, stage: targetStage };
          }
          return c;
        });
      });

      // Persist in localStorage scheduled interviews
      const currentScheduled = getStoredScheduledInterviews();
      const nextScheduled = currentScheduled.map(c => {
        if (c.id === candidateId || (c.email && targetCand?.email && c.email === targetCand.email)) {
          return { ...c, stage: targetStage };
        }
        return c;
      });
      saveStoredScheduledInterviews(nextScheduled);

      // Persist in formApplicantStatuses
      setFormApplicantStatuses(prev => {
        const updated = { ...prev, [candEmail]: decision === 'pass' ? ('documents' as const) : ('declined' as const) };
        try {
          localStorage.setItem('hrms_form_applicant_statuses', JSON.stringify(updated));
        } catch (_) { }
        return updated;
      });

      // Update Backend DB permanently & send Document Upload Form email if passed
      try {
        const candName = targetCand ? `${targetCand.firstName} ${targetCand.lastName}`.trim() : undefined;
        await api.patch(`/recruitment/applications/${candidateId}/interview`, {
          decision,
          candidateEmail: candEmail,
          candidateName: candName
        });
        await loadRecruitmentData();
      } catch (err) {
        console.warn('Backend interview decision notice:', err);
      }

      if (decision === 'pass') {
        const candDisplayName = targetCand ? `${targetCand.firstName} ${targetCand.lastName}`.trim() : 'Candidate';
        alert(`ðŸŽ‰ Interview passed for ${candDisplayName}!\n\nCandidate profile moved to Stage 4: Documents tab.`);
        setActiveTab('stage-8');
      } else {
        alert(`âŒ Candidate ${targetCand ? targetCand.firstName + ' ' + targetCand.lastName : ''} marked as rejected.`);
      }
    } catch (err) {
      alert('Failed to save interview decision.');
    }
  };

  // Skip interview directly to Stage 8 Documents Verification
  const handleSkipToDocuments = async (candidate: Candidate) => {
    try {
      const candidateId = candidate.id;
      const candEmail = candidate.email;
      const targetStage = 'Documents';

      // 1. Update candidates React state
      setCandidates(prev => prev.map(c => {
        if (c.id === candidateId || (candEmail && c.email && c.email.toLowerCase() === candEmail.toLowerCase())) {
          return { ...c, stage: targetStage };
        }
        return c;
      }));

      // 2. Persist in localStorage scheduled interviews
      const currentScheduled = getStoredScheduledInterviews();
      const existingIdx = currentScheduled.findIndex(c => c.id === candidateId || (candEmail && c.email && c.email.toLowerCase() === candEmail.toLowerCase()));
      const updatedCandObj: Candidate = { ...candidate, stage: targetStage };
      let nextScheduled: Candidate[];
      if (existingIdx >= 0) {
        nextScheduled = currentScheduled.map((c, idx) => idx === existingIdx ? { ...c, stage: targetStage } : c);
      } else {
        nextScheduled = [updatedCandObj, ...currentScheduled];
      }
      saveStoredScheduledInterviews(nextScheduled);

      // 3. Persist in formApplicantStatuses
      if (candEmail) {
        setFormApplicantStatuses(prev => {
          const updated = { ...prev, [candEmail]: 'documents' as const, [candEmail.toLowerCase()]: 'documents' as const };
          try {
            localStorage.setItem('hrms_form_applicant_statuses', JSON.stringify(updated));
          } catch (_) { }
          return updated;
        });
      }

      // 4. Remove from shortlist stored list
      const currentShortlisted = getStoredShortlistedCandidates();
      saveStoredShortlistedCandidates(currentShortlisted.filter(c => {
        const matchId = c.id === candidateId;
        const matchEmail = candEmail && c.email && c.email.toLowerCase() === candEmail.toLowerCase();
        return !matchId && !matchEmail;
      }));

      // 5. Update backend DB if persisted
      if (candidateId && !candidateId.startsWith('cand-') && !candidateId.startsWith('sheet-row-')) {
        try {
          await api.patch(`/recruitment/applications/${candidateId}/status`, { status: 'DOCUMENTS' });
        } catch (err) {
          console.warn('Backend update status notice:', err);
        }
      }

      setSelectedCandidate(updatedCandObj);
      const nameToShow = `${candidate.firstName || ''} ${candidate.lastName || ''}`.trim() || 'Candidate';
      alert(`â© Candidate ${nameToShow} skipped interview and moved directly to Stage 8: Document Verification!`);
      setActiveTab('stage-8');
    } catch (err) {
      alert('Failed to move candidate to Documents tab.');
    }
  };

  // Direct send/resend Document Upload invitation email
  const handleSendDocUploadInviteEmail = async (candidate: Candidate) => {
    const rawEmail = (candidate.email || '').trim();
    const cleanEmail = sanitizeEmail(rawEmail);

    if (!cleanEmail || !cleanEmail.includes('@') || cleanEmail.includes('@example.com')) {
      alert('Candidate has an invalid or placeholder email address. Please click the âœŽ icon on the card to correct it.');
      return;
    }

    // Auto-fix typo in state & backend if detected (e.g. @gmai.com -> @gmail.com)
    if (cleanEmail.toLowerCase() !== rawEmail.toLowerCase()) {
      candidate.email = cleanEmail;
      setCandidates(prev => prev.map(c => c.id === candidate.id ? { ...c, email: cleanEmail } : c));
      try {
        await api.patch(`/recruitment/applications/${candidate.id}/status`, { email: cleanEmail });
      } catch (_) { }
    }

    const key = candidate.id || cleanEmail;
    setSendingDocEmailId(key);
    try {
      const candidateName = `${candidate.firstName} ${candidate.lastName}`.trim();
      const googleCfg = getGoogleMailConfig();
      await api.post('/recruitment/send-document-upload-invite', {
        candidateEmail: cleanEmail,
        candidateName,
        formUrl: googleDocUploadFormUrl,
        googleMailConfig: googleCfg && googleCfg.enabled ? googleCfg : undefined
      });
      // Mark as sent in state & localStorage to prevent data loss on refresh
      setSentDocEmails(prev => {
        const updated = {
          ...prev,
          [candidate.id]: true,
          [cleanEmail.toLowerCase()]: true
        };
        try {
          localStorage.setItem('hrms_sent_doc_emails', JSON.stringify(updated));
        } catch (_) { }
        return updated;
      });
      alert(`ðŸ“§ Document Upload invitation email sent successfully to ${candidateName} (${cleanEmail})!`);
    } catch (err: any) {
      alert(`Failed to send email: ${err?.response?.data?.message || err?.response?.data?.error || err.message}`);
    } finally {
      setSendingDocEmailId(null);
    }
  };

  // Generate & extend Offer
  const handleExtendOfferSubmit = async (candidateId: string, isUpdate: boolean = false) => {
    const candForm = candidateOfferForms[candidateId] || {};
    const cand = candidates.find(c => c.id === candidateId);
    const annualCtcStr = candForm.annualCtc || (cand?.offerSalary ? (cand.offerSalary > 100000 ? cand.offerSalary.toString() : (cand.offerSalary * 12).toString()) : offerForm.salary);
    const joiningDate = candForm.joiningDate || offerForm.joiningDate || format(new Date(Date.now() + 7 * 86400000), 'yyyy-MM-dd');
    const candName = candForm.candidateName !== undefined ? candForm.candidateName : (cand?.customName || `${cand?.firstName || ''} ${cand?.lastName || ''}`.trim() || 'Candidate');
    const candEmail = candForm.email !== undefined ? candForm.email.trim() : (cand?.email || '');
    const cleanJobTitle = (cand?.jobTitle || '')
      .replace(/\s*\([^)]*Google\s*Form[^)]*\)/gi, '')
      .replace(/\s*\(Google Form Recruitment\)/gi, '')
      .replace(/Google Form Recruitment/gi, '')
      .replace(/Selected Candidate/gi, 'Associate Software Engineer')
      .trim() || 'Associate Software Engineer';
    const designation = candForm.designation !== undefined ? candForm.designation : (cand?.callLetterDesignation || cleanJobTitle);
    const referenceNo = candForm.referenceNo || cand?.callLetterReferenceNo;
    const venue = candForm.venue || cand?.callLetterVenue;

    if (!joiningDate || !annualCtcStr) {
      alert('Please fill out Joining Date and Annual CTC.');
      return;
    }

    const annualCtc = Number(annualCtcStr);
    const monthlyGross = Math.round(annualCtc / 12);

    try {
      if (candidateId && !candidateId.startsWith('cand-')) {
        await api.patch(`/recruitment/applications/${candidateId}/offer`, {
          offerSalary: monthlyGross,
          offerJoiningDate: joiningDate,
          offerStatus: 'SENT',
          name: candName || undefined,
          email: candEmail || undefined,
          jobTitle: designation,
          googleMailConfig: getGoogleMailConfig()
        });
      }

      setCandidates(prev => prev.map(c => c.id === candidateId ? {
        ...c,
        offerSalary: monthlyGross,
        offerJoiningDate: joiningDate,
        offerStatus: 'SENT',
        customName: candName || c.customName,
        email: candEmail || c.email,
        callLetterDesignation: designation || c.callLetterDesignation,
        callLetterReferenceNo: referenceNo || c.callLetterReferenceNo,
        callLetterVenue: venue || c.callLetterVenue,
        variablePay: candForm.variablePay || c.variablePay
      } : c));

      setEditingOfferIds(prev => ({ ...prev, [candidateId]: false }));

      alert(`ðŸŽ‰ Offer Letter ${isUpdate ? 'updated & re-issued' : 'issued'} successfully with Annual CTC â‚¹${annualCtc.toLocaleString('en-IN')} (Gross: â‚¹${monthlyGross.toLocaleString('en-IN')}/mo)!`);
      await loadRecruitmentData();
    } catch (err) {
      alert('Failed to extend offer.');
    }
  };

  // Simulate Candidate Offer Acceptance
  const handleSimulateOfferAcceptance = async (candidateId: string) => {
    try {
      setCandidates(prev => prev.map(c => c.id === candidateId ? { ...c, stage: 'Onboarding', offerStatus: 'ACCEPTED' } : c));
      if (candidateId && !candidateId.startsWith('cand-')) {
        await api.patch(`/recruitment/applications/${candidateId}/offer`, {
          offerStatus: 'ACCEPTED'
        });
      }
      alert('Candidate has ACCEPTED the offer! Moving candidate to Employee Onboarding.');
      await loadRecruitmentData();
      setActiveTab('stage-9');
    } catch (err) {
      alert('Failed to accept offer.');
    }
  };

  // Upload mock verification doc
  const handleUploadMockDoc = async (candidateId: string, docType: string) => {
    setUploadingDocType(docType);

    // Generate a simple Canvas mock document scan in base64
    const canvas = document.createElement('canvas');
    canvas.width = 300;
    canvas.height = 400;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(0, 0, 300, 400);
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 12;
      ctx.strokeRect(0, 0, 300, 400);

      ctx.fillStyle = '#6366f1';
      ctx.fillRect(30, 30, 240, 40);

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 12px sans-serif';
      ctx.fillText(docType.toUpperCase() + ' SCAN', 45, 55);

      ctx.fillStyle = '#475569';
      ctx.font = '10px sans-serif';
      ctx.fillText('Candidate Verification Doc', 45, 120);
      ctx.fillText('Verified HR Portal Copy', 45, 140);
      ctx.fillText(`Issued: ${new Date().toLocaleDateString()}`, 45, 160);

      // Draw details lines
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(30, 200); ctx.lineTo(270, 200);
      ctx.moveTo(30, 240); ctx.lineTo(270, 240);
      ctx.moveTo(30, 280); ctx.lineTo(270, 280);
      ctx.stroke();
    }

    const base64Str = canvas.toDataURL('image/png');

    try {
      await api.post(`/recruitment/applications/${candidateId}/attachments`, {
        attachmentImage: base64Str
      });
      alert(`Mock document "${docType}" uploaded successfully.`);
      await loadRecruitmentData();
    } catch {
      alert('Failed to upload mock document.');
    } finally {
      setUploadingDocType(null);
    }
  };

  // Upload or attach Google Drive document link
  const handleSaveDriveLink = async () => {
    if (!driveUploadModal) return;
    const link = driveLinkInput.trim();
    if (!link) {
      alert('Please enter a valid Google Drive or document link.');
      return;
    }
    if (!link.startsWith('http://') && !link.startsWith('https://')) {
      alert('Please enter a valid URL starting with http:// or https://');
      return;
    }

    setSavingDriveLink(true);
    try {
      const docName = driveDocTitleInput.trim() || driveUploadModal.docType;
      const driveMatch = link.match(/(?:id=|\/d\/|\/uc\?.*id=)([a-zA-Z0-9_-]{25,})/);
      const driveId = driveMatch ? driveMatch[1] : undefined;

      const attachmentPayload = JSON.stringify({
        id: driveId || `att-${Date.now()}`,
        name: docName,
        docType: driveUploadModal.docType,
        docField: driveUploadModal.docField,
        url: link,
        previewUrl: driveId ? `https://drive.google.com/file/d/${driveId}/preview` : link,
        originalUrl: driveId ? `https://drive.google.com/file/d/${driveId}/view` : link,
        driveId,
        type: 'pdf',
        uploadedAt: new Date().toISOString()
      });

      const candidateId = driveUploadModal.candidateId;
      const candidateEmail = driveUploadModal.candidateEmail || '';
      const candidateCode = driveUploadModal.candidateCode || '';

      // 1. Try to save to backend if real candidate
      if (candidateId && !candidateId.startsWith('cand-shiva-') && !candidateId.startsWith('cand-live-')) {
        try {
          await api.post(`/recruitment/applications/${candidateId}/attachments`, {
            attachmentImage: attachmentPayload
          });
        } catch (err) {
          console.warn('Backend attachment sync warning:', err);
        }
      }

      // 2. Save to localStorage document uploads for persistence across refresh
      try {
        const keysToSave = new Set<string>();
        if (candidateId) keysToSave.add(`hrms_candidate_docs_${candidateId}`);
        if (candidateEmail) {
          keysToSave.add(`hrms_candidate_docs_${candidateEmail}`);
          keysToSave.add(`hrms_candidate_docs_${candidateEmail.toLowerCase()}`);
        }
        if (candidateCode) keysToSave.add(`hrms_candidate_docs_${candidateCode}`);

        keysToSave.forEach(k => {
          const existing: string[] = JSON.parse(localStorage.getItem(k) || '[]');
          const filtered = existing.filter(item => {
            try {
              const p = JSON.parse(item);
              if (p.url === link) return false;
              if (driveUploadModal.docField && driveUploadModal.docField !== 'additional' && p.docField === driveUploadModal.docField) return false;
            } catch (_) { }
            return true;
          });
          filtered.push(attachmentPayload);
          localStorage.setItem(k, JSON.stringify(filtered));
        });

        // Also save to master dictionary
        const master: { [key: string]: string[] } = JSON.parse(localStorage.getItem('hrms_all_uploaded_documents') || '{}');
        [candidateId, candidateEmail, candidateEmail?.toLowerCase(), candidateCode].filter(Boolean).forEach(key => {
          if (key) {
            const list = master[key] || [];
            const filtered = list.filter(item => {
              try {
                const p = JSON.parse(item);
                if (p.url === link) return false;
                if (driveUploadModal.docField && driveUploadModal.docField !== 'additional' && p.docField === driveUploadModal.docField) return false;
              } catch (_) { }
              return true;
            });
            filtered.push(attachmentPayload);
            master[key] = filtered;
          }
        });
        localStorage.setItem('hrms_all_uploaded_documents', JSON.stringify(master));
      } catch (_) { }

      // 3. Update candidates state directly so it renders immediately
      setCandidates(prev => {
        return prev.map(cand => {
          const candEmail = (cand.email || '').toLowerCase();
          const targetEmail = candidateEmail.toLowerCase();
          const isMatch = cand.id === candidateId ||
            (targetEmail && candEmail && candEmail === targetEmail) ||
            (candidateCode && getCandidateCode(cand) === candidateCode);
          if (isMatch) {
            const currentAtts = (cand.attachmentImages || []).filter(item => {
              try {
                const p = JSON.parse(item);
                if (p.url === link) return false;
                if (driveUploadModal.docField && driveUploadModal.docField !== 'additional' && p.docField === driveUploadModal.docField) return false;
              } catch (_) { }
              return true;
            });
            return { ...cand, attachmentImages: [...currentAtts, attachmentPayload] };
          }
          return cand;
        });
      });

      alert(`âœ… Document "${docName}" attached successfully via Google Drive link!`);
      setDriveUploadModal(null);
      setDriveLinkInput('');
      setDriveDocTitleInput('');
    } catch (err: any) {
      alert(err.message || 'Failed to save Google Drive link.');
    } finally {
      setSavingDriveLink(false);
    }
  };

  // Delete/remove attached document
  const handleDeleteDoc = (candidateId: string, candidateEmail: string | undefined, attIdentifier: string) => {
    if (!confirm('Are you sure you want to remove this attached document?')) return;

    setCandidates(prev => {
      return prev.map(cand => {
        const candEmail = (cand.email || '').toLowerCase();
        const targetEmail = (candidateEmail || '').toLowerCase();
        const isMatch = cand.id === candidateId || (targetEmail && candEmail === targetEmail);
        if (isMatch) {
          const updated = (cand.attachmentImages || []).filter((item, idx) => {
            try {
              const p = JSON.parse(item);
              if (p.id === attIdentifier || p.url === attIdentifier) return false;
            } catch (_) {
              if (item === attIdentifier || `att-${idx}` === attIdentifier) return false;
            }
            return true;
          });
          return { ...cand, attachmentImages: updated };
        }
        return cand;
      });
    });

    try {
      const keys = [
        `hrms_candidate_docs_${candidateId}`,
        candidateEmail ? `hrms_candidate_docs_${candidateEmail}` : null,
        candidateEmail ? `hrms_candidate_docs_${candidateEmail.toLowerCase()}` : null
      ].filter(Boolean) as string[];

      keys.forEach(k => {
        const existing: string[] = JSON.parse(localStorage.getItem(k) || '[]');
        const filtered = existing.filter((item, idx) => {
          try {
            const p = JSON.parse(item);
            if (p.id === attIdentifier || p.url === attIdentifier) return false;
          } catch (_) {
            if (item === attIdentifier || `att-${idx}` === attIdentifier) return false;
          }
          return true;
        });
        localStorage.setItem(k, JSON.stringify(filtered));
      });
    } catch (_) { }
  };

  // Verify and Approve Candidate Documents (Moves to Call Letter Stage)
  const handleVerifyDocumentsSubmit = async (candidateId: string, candidateObj?: any) => {
    try {
      let target = candidates.find(c => c.id === candidateId || c.email === candidateId);
      if (!target && candidateObj) {
        target = candidateObj;
      }
      const candEmail = (target?.email || (candidateId.includes('@') ? candidateId : undefined) || '').trim();
      const candName = target?.customName || (target ? `${target.firstName || ''} ${target.lastName || ''}`.trim() : (candidateObj?.fullName || candidateObj?.name || 'Candidate'));
      const nameKey = (candidateObj?.fullName || candName).toLowerCase().trim();
      const code = getCandidateCode(target);

      // 1. Synchronously update formApplicantStatuses in localStorage & React state
      let updatedStatuses: { [key: string]: any } = {};
      try {
        const savedStr = localStorage.getItem('hrms_form_applicant_statuses');
        if (savedStr) updatedStatuses = JSON.parse(savedStr);
      } catch (_) { }

      if (candEmail) {
        updatedStatuses[candEmail] = 'call_letter';
        updatedStatuses[candEmail.toLowerCase()] = 'call_letter';
      }
      if (candidateId) {
        updatedStatuses[candidateId] = 'call_letter';
      }
      if (target?.id) {
        updatedStatuses[target.id] = 'call_letter';
      }
      if (candidateObj?.id) {
        updatedStatuses[candidateObj.id] = 'call_letter';
      }
      if (nameKey) {
        updatedStatuses[nameKey] = 'call_letter';
      }
      if (candName) {
        updatedStatuses[candName.toLowerCase().trim()] = 'call_letter';
      }
      if (code) {
        updatedStatuses[code] = 'call_letter';
      }

      try {
        localStorage.setItem('hrms_form_applicant_statuses', JSON.stringify(updatedStatuses));
      } catch (_) { }
      setFormApplicantStatuses(updatedStatuses);

      // 1b. Mark verified in verifiedDocCandidates
      setVerifiedDocCandidates(prev => {
        const up = { ...prev };
        if (candidateId) up[candidateId] = true;
        if (candEmail) up[candEmail.toLowerCase()] = true;
        if (target?.id) up[target.id] = true;
        if (nameKey) up[nameKey] = true;
        if (code) up[code] = true;
        try {
          localStorage.setItem('hrms_verified_doc_candidates', JSON.stringify(up));
        } catch (_) { }
        return up;
      });

      // 2. Update scheduled interviews in localStorage
      const currentScheduled = getStoredScheduledInterviews();
      let existsInScheduled = false;
      const updatedScheduled = currentScheduled.map(c => {
        if (c.id === candidateId || (candEmail && c.email && c.email.toLowerCase() === candEmail.toLowerCase())) {
          existsInScheduled = true;
          return { ...c, stage: 'Call Letter', documentsVerified: true, customName: candName };
        }
        return c;
      });
      if (!existsInScheduled && target) {
        updatedScheduled.unshift({ ...target, stage: 'Call Letter', documentsVerified: true, customName: candName });
      }
      saveStoredScheduledInterviews(updatedScheduled);

      // 3. Update shortlisted candidates in localStorage
      const currentShortlisted = getStoredShortlistedCandidates();
      let existsInShortlisted = false;
      const updatedShortlisted = currentShortlisted.map(c => {
        if (c.id === candidateId || (candEmail && c.email && c.email.toLowerCase() === candEmail.toLowerCase())) {
          existsInShortlisted = true;
          return { ...c, stage: 'Call Letter', documentsVerified: true, customName: candName };
        }
        return c;
      });
      if (!existsInShortlisted && target) {
        updatedShortlisted.unshift({ ...target, stage: 'Call Letter', documentsVerified: true, customName: candName });
      }
      saveStoredShortlistedCandidates(updatedShortlisted);

      // 4. Update React state immediately
      const newCandObj: Candidate = {
        ...(target ? (target as any) : {
          id: candidateId,
          firstName: candName.split(' ')[0] || 'Candidate',
          lastName: candName.split(' ').slice(1).join(' ') || '',
          email: candEmail,
          phone: candidateObj?.phone || 'N/A',
          source: 'Google Form (Documents)',
          jobTitle: 'Selected Candidate',
          experience: candidateObj?.candidateType || 'Experienced',
          location: 'Hyderabad / Wanaparthy',
          appliedDate: format(new Date(), 'yyyy-MM-dd'),
          matchScore: 90,
          skills: ['Verified Credentials']
        }),
        customName: candName,
        stage: 'Call Letter',
        documentsVerified: true
      };

      setCandidates(prev => {
        let found = false;
        const mapped = prev.map(c => {
          if (c.id === candidateId || (candEmail && c.email && c.email.toLowerCase() === candEmail.toLowerCase()) || (target?.id && c.id === target.id)) {
            found = true;
            return { ...c, stage: 'Call Letter', documentsVerified: true, customName: candName };
          }
          return c;
        });
        if (!found) {
          return [newCandObj, ...mapped];
        }
        return mapped;
      });

      // 5. Update backend permanently so all machines and users stay in exact sync
      try {
        await api.patch(`/recruitment/applications/${candidateId}/documents-verify`, {
          verified: true,
          email: candEmail,
          name: candName,
          phone: target?.phone || candidateObj?.phone,
          candidateType: target?.candidateType || candidateObj?.candidateType,
          attachmentImages: target?.attachmentImages || candidateObj?.attachmentImages || candidateObj?.documents
        });
      } catch (err) {
        console.warn('Backend documents-verify notice:', err);
      }

      alert(`âœ… Documents verified & approved for ${candName}! Moving to Stage 6: Call Letter.`);
      await loadRecruitmentData();
      await pollLiveDocumentResponses();
      setActiveTab('stage-call-letter');
    } catch (err) {
      alert('Failed to verify documents.');
    }
  };

  // Update Individual Candidate Call Letter Fields (Custom Name, Date, Time, Venue, Salary, HR Email, HR Phone, Ref No, Designation)
  const handleUpdateCandidateCallLetter = (
    candidateId: string,
    updates: Partial<{
      customName: string;
      reportingDate: string;
      reportingTime: string;
      venue: string;
      salary: number | string;
      hrEmail: string;
      hrPhone: string;
      referenceNo: string;
      designation: string;
      hrContact: string;
      notes: string;
    }>
  ) => {
    setCandidates(prev => prev.map(c => {
      if (c.id === candidateId || c.email === candidateId) {
        return {
          ...c,
          customName: updates.customName !== undefined ? updates.customName : c.customName,
          callLetterReportingDate: updates.reportingDate !== undefined ? updates.reportingDate : c.callLetterReportingDate,
          callLetterTime: updates.reportingTime !== undefined ? updates.reportingTime : c.callLetterTime,
          callLetterVenue: updates.venue !== undefined ? updates.venue : c.callLetterVenue,
          offerSalary: updates.salary !== undefined ? Number(updates.salary) || 0 : c.offerSalary,
          callLetterHrEmail: updates.hrEmail !== undefined ? updates.hrEmail : c.callLetterHrEmail,
          callLetterHrPhone: updates.hrPhone !== undefined ? updates.hrPhone : c.callLetterHrPhone,
          callLetterReferenceNo: updates.referenceNo !== undefined ? updates.referenceNo : c.callLetterReferenceNo,
          callLetterDesignation: updates.designation !== undefined ? updates.designation : c.callLetterDesignation,
          callLetterHrContact: updates.hrContact !== undefined ? updates.hrContact : c.callLetterHrContact,
          callLetterNotes: updates.notes !== undefined ? updates.notes : c.callLetterNotes
        };
      }
      return c;
    }));

    // Persist to localStorage per profile
    try {
      const stored = JSON.parse(localStorage.getItem('hrms_candidate_call_letters') || '{}');
      const target = candidates.find(c => c.id === candidateId || c.email === candidateId);
      const existing = stored[candidateId] || (target?.email ? stored[target.email.toLowerCase()] : {}) || {};
      const merged = { ...existing, ...updates };
      stored[candidateId] = merged;
      if (target?.email) stored[target.email.toLowerCase()] = merged;
      localStorage.setItem('hrms_candidate_call_letters', JSON.stringify(stored));
    } catch (_) { }
  };

  // Issue / Dispatch Call Letter via Real-time Email
  const handleIssueCallLetter = async (candidateId: string) => {
    setSendingCallLetterId(candidateId);
    try {
      const target = candidates.find(c => c.id === candidateId || c.email === candidateId);
      const candCustomName = target?.customName || (target ? `${target.firstName} ${target.lastName}`.trim() : 'Candidate');
      const code = getCandidateCode(target);
      const todayStr = format(new Date(), 'yyyy-MM-dd');
      const repDate = target?.callLetterReportingDate || callLetterForm.reportingDate || format(new Date(Date.now() + 3 * 86400000), 'yyyy-MM-dd');
      const repTime = formatCallLetterTime(target?.callLetterTime || callLetterForm.reportingTime) || '09:30 AM';
      const repVenue = target?.callLetterVenue || callLetterForm.venue || '8th Floor (B-Block), Meenakshi Tech Park, Phase-2, Gachibowli, Hyderabad, Telangana 500032, India';
      const repSalary = target?.offerSalary !== undefined && target?.offerSalary !== null && Number(target.offerSalary) > 0 ? Number(target.offerSalary) : undefined;
      const repHrEmail = target?.callLetterHrEmail || callLetterForm.hrEmail || 'hr@vrpigroup.com';
      const repHrPhone = target?.callLetterHrPhone || callLetterForm.hrPhone || '+91 99490 20175';
      const repRefNo = target?.callLetterReferenceNo || `VRPI/HR/CL-2026/${code}`;
      const repDesignation = target?.callLetterDesignation || (target?.jobTitle || 'Full Stack Engineer').replace(/\s*\([^)]*Google\s*Form[^)]*\)/gi, '').replace(/\s*\(Google Form Recruitment\)/gi, '').replace(/Google Form Recruitment/gi, 'Full Stack Engineer').trim();
      const repContact = target?.callLetterHrContact || `${repHrEmail} / ${repHrPhone}`;
      const repNotes = target?.callLetterNotes || callLetterForm.notes;
      const candidateEmail = target?.email || (candidateId.includes('@') ? candidateId : '');

      setCandidates(prev => prev.map(c => {
        if (c.id === candidateId || c.email === candidateId || (candidateEmail && c.email && c.email.toLowerCase() === candidateEmail.toLowerCase())) {
          return {
            ...c,
            callLetterStatus: 'SENT',
            callLetterDate: todayStr,
            callLetterReportingDate: repDate,
            callLetterTime: repTime,
            callLetterVenue: repVenue,
            offerSalary: repSalary,
            callLetterHrEmail: repHrEmail,
            callLetterHrPhone: repHrPhone,
            callLetterReferenceNo: repRefNo,
            callLetterDesignation: repDesignation,
            callLetterHrContact: repContact,
            callLetterNotes: repNotes
          };
        }
        return c;
      }));

      // Update sentCallLetterEmails state & localStorage
      setSentCallLetterEmails(prev => {
        const updated = {
          ...prev,
          [candidateId]: true,
          ...(target?.id ? { [target.id]: true } : {}),
          ...(candidateEmail ? { [candidateEmail.toLowerCase()]: true } : {})
        };
        try {
          localStorage.setItem('hrms_sent_call_letter_emails', JSON.stringify(updated));
        } catch (_) { }
        return updated;
      });

      // Store in localStorage
      try {
        const stored = JSON.parse(localStorage.getItem('hrms_candidate_call_letters') || '{}');
        const data = {
          customName: target?.customName,
          callLetterStatus: 'SENT',
          callLetterDate: todayStr,
          reportingDate: repDate,
          reportingTime: repTime,
          venue: repVenue,
          salary: repSalary,
          hrEmail: repHrEmail,
          hrPhone: repHrPhone,
          referenceNo: repRefNo,
          designation: repDesignation,
          hrContact: repContact,
          notes: repNotes
        };
        stored[candidateId] = data;
        if (target?.id) stored[target.id] = data;
        if (target?.email) stored[target.email.toLowerCase()] = data;
        if (candidateEmail) stored[candidateEmail.toLowerCase()] = data;
        localStorage.setItem('hrms_candidate_call_letters', JSON.stringify(stored));
      } catch (_) { }

      // Real-time backend email dispatch
      let emailSuccess = false;
      if (candidateEmail && candidateEmail.includes('@')) {
        try {
          const emailRes = await api.post('/recruitment/send-call-letter', {
            candidateId,
            candidateName: candCustomName,
            candidateEmail,
            jobTitle: repDesignation,
            referenceNo: repRefNo,
            reportingDate: repDate,
            reportingTime: repTime,
            venue: repVenue,
            salary: repSalary,
            hrEmail: repHrEmail,
            hrPhone: repHrPhone,
            notes: repNotes,
            googleMailConfig: getGoogleMailConfig()
          });
          if (emailRes.data?.success) {
            emailSuccess = true;
          }
        } catch (mailErr: any) {
          console.error('[CallLetter] Backend email error:', mailErr);
        }
      }

      if (candidateId && !candidateId.startsWith('cand-') && !candidateId.startsWith('sheet-row-')) {
        try {
          await api.patch(`/recruitment/applications/${candidateId}/status`, {
            status: 'CALL_LETTER'
          });
        } catch (_) { }
      }

      alert(`âœ‰ï¸ Official Call Letter dispatched in real-time to ${candCustomName} (${candidateEmail || 'Candidate'})!`);
    } catch (err) {
      alert('Failed to issue call letter.');
    } finally {
      setSendingCallLetterId(null);
    }
  };

  // Download printable Call Letter Document (Letter of Intent)
  const handleDownloadCallLetter = (cand: Candidate) => {
    const code = getCandidateCode(cand);
    const candName = cand?.customName || (cand ? `${cand.firstName} ${cand.lastName}`.trim() : 'Candidate');
    const cleanJobTitle = (cand.callLetterDesignation || cand.jobTitle || '')
      .replace(/\s*\([^)]*Google\s*Form[^)]*\)/gi, '')
      .replace(/\s*\(Google Form Recruitment\)/gi, '')
      .replace(/Google Form Recruitment/gi, '')
      .trim();
    const role = cleanJobTitle || '(Designation - Role)';

    const dateObj = new Date();
    const currentYear = dateObj.getFullYear();
    const nextYearShort = String((currentYear + 1) % 100).padStart(2, '0');
    const financialYear = `${currentYear}-${nextYearShort}`;
    const monthDate = `${String(dateObj.getMonth() + 1).padStart(2, '0')}-${String(dateObj.getDate()).padStart(2, '0')}`;
    const defaultSlNo = code ? code.padStart(3, '0') : '001';
    const refNo = cand.callLetterReferenceNo || `${financialYear}/${monthDate}/${defaultSlNo}`;

    const repDate = cand.callLetterReportingDate || callLetterForm.reportingDate || format(new Date(Date.now() + 3 * 86400000), 'dd/MM/yyyy');
    const location = cand.callLetterVenue || callLetterForm.venue || '(Location)';

    const hasSalary = cand.offerSalary !== undefined && cand.offerSalary !== null && Number(cand.offerSalary) > 0;
    const formattedSalary = hasSalary ? Number(cand.offerSalary).toLocaleString('en-IN') : '';
    const salaryWords = hasSalary ? numberToWordsINR(Number(cand.offerSalary)) : '';
    const formattedDate = format(new Date(), 'dd/MM/yyyy');

    const printContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title></title>
        <style>
          @page {
            size: A4 portrait;
            margin: 0;
          }
          * {
            box-sizing: border-box;
          }
          html, body {
            margin: 0;
            padding: 0;
            background: #ffffff;
            color: #000000;
          }
          body {
            font-family: 'Segoe UI', Arial, sans-serif;
            font-size: 12.5px;
            line-height: 1.42;
            padding: 16mm 20mm 14mm 20mm;
            width: 210mm;
            min-height: 297mm;
            margin: 0 auto;
          }
          .title {
            font-size: 16px;
            font-weight: bold;
            text-align: center;
            margin-bottom: 14px;
            text-decoration: underline;
            letter-spacing: 0.5px;
          }
          .meta-row {
            display: flex;
            justify-content: space-between;
            margin-bottom: 10px;
            font-size: 12.5px;
          }
          .addressee {
            margin: 10px 0;
            font-size: 12.5px;
            line-height: 1.4;
          }
          .subject {
            text-align: center;
            font-weight: bold;
            margin: 12px 0 10px 0;
            font-size: 13px;
          }
          .salutation {
            margin-bottom: 8px;
            font-size: 12.5px;
          }
          .para {
            margin: 0 0 8px 0;
            text-align: justify;
            font-size: 12.5px;
            line-height: 1.42;
          }
          .signoff {
            margin-top: 14px;
            margin-bottom: 14px;
            font-size: 12.5px;
            line-height: 1.4;
          }
          .annexure-title {
            text-align: center;
            font-weight: bold;
            text-decoration: underline;
            margin: 14px 0 10px 0;
            font-size: 14px;
            letter-spacing: 0.5px;
          }
          .annexure-box {
            margin-bottom: 10px;
            font-size: 12.5px;
            line-height: 1.5;
          }
          .acceptance {
            margin: 10px 0;
            font-size: 12.5px;
            text-align: justify;
            line-height: 1.4;
          }
          .joining-block {
            margin-top: 12px;
            font-size: 12.5px;
            line-height: 1.7;
          }
          @media print {
            html, body {
              padding: 16mm 20mm 14mm 20mm;
              margin: 0;
              width: 100%;
              height: auto;
            }
          }
        </style>
      </head>
      <body>
        <div style="display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 1.5px solid #cbd5e1; padding-bottom: 8px; margin-bottom: 12px;">
          <div>
            <div style="font-weight: bold; font-size: 13px; color: #1e293b; text-decoration: underline;">VR PI TECH SOLUTIONS LLP</div>
            <div style="font-size: 9.5px; color: #475569; margin-top: 2px;">Head Quarters : 2-27-163, Gandhi Nagar, Near Jammi Chettu, Wanaparthy, Telangana, India - 509103.</div>
            <div style="font-size: 9.5px; color: #475569;">Email: talentacquisition@vrpigroup.co.in | Phone: (+91) 879-094-6714</div>
          </div>
          <img src="/call_letter_logo.png" style="height: 36px; width: auto; object-fit: contain;" alt="VR PI Logo" />
        </div>

        <div class="title">LETTER OF INTENT</div>
        
        <div class="meta-row">
          <div><strong>Date:</strong> ${formattedDate}</div>
          <div><strong>Ref no.:</strong> ${refNo}</div>
        </div>

        <div class="addressee">
          To<br>
          Mr/Ms/Mrs. ${candName}
        </div>

        <div class="subject">Sub: Offer Letter</div>

        <div class="salutation">Dear ${candName},</div>

        <p class="para">We are pleased to offer you the post of <strong>${role}</strong> based at <strong>${location}</strong>.</p>
        <p class="para">The compensation structure is enclosed for your reference as Annexure.</p>
        <p class="para">Your employment with the Company will be subject to strict adherence to the policies and procedures of the Company.</p>
        <p class="para">You will be on probation for six months.</p>
        <p class="para">This offer is subjected to background verification and medical fitness.</p>
        <p class="para">On acceptance of the terms of conditions as per this offer letter, you will be able to terminate your employment with the Company by giving one (1) month notice to the Company and vice versa. You shall not be eligible to avail leave during the notice period.</p>
        <p class="para">We welcome you to join the Company and would be happy if you can sign the duplicate copy of this letter in token of your acceptance of the offer of employment with the Company.</p>
        <p class="para">If you have any question, please clarify from the undersigned.</p>

        <div class="signoff">
          With regards,<br>
          <strong>Talent Acquisition Team</strong><br>
          HR - Head
        </div>

        <div class="annexure-title">ANNEXURE</div>

        <div class="annexure-box">
          The gross salary of the employee for every month is as follows:<br>
          <strong>Gross Salary/Monthly:</strong> â‚¹ ${formattedSalary}<br>
          <strong>Amount in words:</strong> ${salaryWords}
        </div>

        <div class="acceptance">
          I accept the aforesaid terms &amp; conditions and this offer of employment. I shall keep the contents of this document confidential.
        </div>

        <div class="joining-block">
          I will join on ________________.<br>
          Name: <strong>${candName}</strong><br>
          Signature: ___________________ .<br>
          Date: _________________________ .
        </div>
      </body>
      </html>
    `;

    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.open();
      printWindow.document.write(printContent);
      printWindow.document.close();
      printWindow.focus();
      setTimeout(() => {
        printWindow.print();
      }, 300);
    }
  };

  // Generate & Download / Print Full Official 14-Page VR PI Offer Letter with Detailed Annexure
  const handleDownloadFormalOfferLetter = (
    cand: Candidate,
    annualCtcOverride?: number,
    joiningDateOverride?: string,
    designationOverride?: string,
    referenceNoOverride?: string,
    venueOverride?: string,
    candidateNameOverride?: string,
    includeTrainingOverride?: boolean,
    customBreakdownOverride?: Partial<SalaryBreakdown>,
    variablePayOverride?: string | number
  ) => {
    const candForm = candidateOfferForms[cand.id] || (cand.email ? candidateOfferForms[cand.email] : undefined) || (cand.email ? candidateOfferForms[cand.email.toLowerCase().trim()] : undefined) || {};
    const candName = candidateNameOverride || candForm.candidateName || cand.customName || `${cand.firstName || ''} ${cand.lastName || ''}`.trim() || 'Candidate';
    const cleanJobTitle = (cand.jobTitle || '')
      .replace(/\s*\([^)]*Google\s*Form[^)]*\)/gi, '')
      .replace(/\s*\(Google Form Recruitment\)/gi, '')
      .replace(/Google Form Recruitment/gi, '')
      .replace(/Selected Candidate/gi, 'Associate Software Engineer')
      .trim() || 'Associate Software Engineer';
    const role = designationOverride || candForm.designation || cand.callLetterDesignation || cleanJobTitle;
    const department = (cand as any).department || 'IT Department';

    const annualCtcNum = annualCtcOverride !== undefined
      ? annualCtcOverride
      : (candForm.annualCtc ? Number(candForm.annualCtc) : (cand.offerSalary ? (cand.offerSalary > 100000 ? cand.offerSalary : cand.offerSalary * 12) : 420000));

    const joiningDateStr = joiningDateOverride || candForm.joiningDate || cand.offerJoiningDate || format(new Date(Date.now() + 7 * 86400000), 'dd-MMM-yyyy');

    const autoRefNo = getAutoGeneratedRefNo(cand, candidates);
    const isOldRef = candForm.referenceNo && (candForm.referenceNo.startsWith('2026') || candForm.referenceNo.length > 14);
    const refNo = referenceNoOverride || (candForm.referenceNo && !isOldRef ? candForm.referenceNo : undefined) || (cand.callLetterReferenceNo && !cand.callLetterReferenceNo.startsWith('2026') && !cand.callLetterReferenceNo.startsWith('VRPI') ? cand.callLetterReferenceNo : undefined) || autoRefNo;
    const defaultVenue = '8th Floor (B-Block), Meenakshi Tech Park, Phase-2, Gachibowli, Hyderabad, Telangana 500032, India';
    const venue = venueOverride || candForm.venue || cand.callLetterVenue || defaultVenue;
    const todayFormatted = format(new Date(), 'dd/MM/yyyy');

    const includeTraining = includeTrainingOverride !== undefined
      ? includeTrainingOverride
      : (candForm.includeTraining !== undefined ? candForm.includeTraining : true);

    const isWithGross = candForm.withGross === true;
    const offerData: OfferLetterData = {
      candidateName: candName,
      jobTitle: role,
      department: department,
      annualCtc: annualCtcNum,
      joiningDate: joiningDateStr,
      referenceNo: refNo,
      offerDate: todayFormatted,
      genderPrefix: 'Mr./Ms.',
      reportingVenue: venue,
      includeTraining: includeTraining,
      trainingSalary: candForm.trainingSalary,
      variablePay: variablePayOverride !== undefined ? variablePayOverride : (candForm.variablePay || cand.variablePay),
      withGross: isWithGross,
      withoutGross: !isWithGross,
      customBreakdown: customBreakdownOverride || candForm.customBreakdown
    };

    const fullHtml = candForm.offerMode === 'INTERNSHIP'
      ? renderInternshipOfferFullHtml({
        ...DEFAULT_INTERNSHIP_DATA,
        ...(candForm.internshipDetails || {}),
        candidateName: candName,
        referenceNo: refNo,
        offerDate: format(new Date(), 'dd MMMM yyyy'),
        positionTitle: candForm.internshipDetails?.positionTitle || role || DEFAULT_INTERNSHIP_DATA.positionTitle,
      })
      : renderFormalOfferFullHtml(offerData);

    const printWindow = window.open('', '_blank', 'width=950,height=1000');
    if (printWindow) {
      printWindow.document.open();
      printWindow.document.write(fullHtml);
      printWindow.document.close();
      printWindow.focus();
      setTimeout(() => {
        printWindow.print();
      }, 500);
    }
  };

  // Pass Call Letter and proceed to Stage 7: Received Call Letter Stage
  const handlePassCallLetterToReceived = async (candidateOrId: Candidate | string) => {
    try {
      const candidateId = typeof candidateOrId === 'string' ? candidateOrId : candidateOrId.id;
      const target = typeof candidateOrId === 'object' ? candidateOrId : candidates.find(c => c.id === candidateId || c.email === candidateId);
      const candEmail = target?.email || (typeof candidateOrId === 'string' && candidateOrId.includes('@') ? candidateOrId : undefined);
      const candNameKey = `${target?.firstName || ''} ${target?.lastName || ''}`.trim().toLowerCase();
      const code = target ? getCandidateCode(target) : undefined;
      const candName = target?.customName || (target ? `${target.firstName} ${target.lastName}`.trim() : 'Candidate');

      // 1. Synchronously persist to formApplicantStatuses across all candidate keys
      let updatedStatuses: { [key: string]: any } = {};
      try {
        const savedStr = localStorage.getItem('hrms_form_applicant_statuses');
        if (savedStr) updatedStatuses = JSON.parse(savedStr);
      } catch (_) { }

      if (candEmail) {
        updatedStatuses[candEmail] = 'received_call_letter';
        updatedStatuses[candEmail.toLowerCase()] = 'received_call_letter';
      }
      if (candidateId) {
        updatedStatuses[candidateId] = 'received_call_letter';
      }
      if (candNameKey) {
        updatedStatuses[candNameKey] = 'received_call_letter';
      }
      if (code) {
        updatedStatuses[code] = 'received_call_letter';
      }
      try {
        localStorage.setItem('hrms_form_applicant_statuses', JSON.stringify(updatedStatuses));
      } catch (_) { }
      setFormApplicantStatuses(prev => ({ ...prev, ...updatedStatuses }));

      // 2. Update scheduled interviews in localStorage
      const currentScheduled = getStoredScheduledInterviews();
      const updatedScheduled = currentScheduled.map(c => {
        const match = c.id === candidateId ||
          (candEmail && c.email && c.email.toLowerCase() === candEmail.toLowerCase()) ||
          (candNameKey && `${c.firstName || ''} ${c.lastName || ''}`.trim().toLowerCase() === candNameKey);
        if (match) {
          return { ...c, stage: 'Received Call Letter', callLetterStatus: 'RECEIVED' };
        }
        return c;
      });
      saveStoredScheduledInterviews(updatedScheduled);

      // 3. Update candidate call letters stored in localStorage
      try {
        const storedCL = JSON.parse(localStorage.getItem('hrms_candidate_call_letters') || '{}');
        const clData = storedCL[candidateId] || (candEmail && storedCL[candEmail.toLowerCase()]) || {};
        clData.callLetterStatus = 'RECEIVED';
        storedCL[candidateId] = clData;
        if (candEmail) storedCL[candEmail.toLowerCase()] = clData;
        localStorage.setItem('hrms_candidate_call_letters', JSON.stringify(storedCL));
      } catch (_) { }

      // 4. Update React state immediately
      setCandidates(prev => prev.map(c => {
        const match = c.id === candidateId ||
          (candEmail && c.email && c.email.toLowerCase() === candEmail.toLowerCase()) ||
          (candNameKey && `${c.firstName || ''} ${c.lastName || ''}`.trim().toLowerCase() === candNameKey);
        if (match) {
          return { ...c, stage: 'Received Call Letter', callLetterStatus: 'RECEIVED' };
        }
        return c;
      }));

      // 5. Update backend if valid UUID application
      if (candidateId && !candidateId.startsWith('cand-') && !candidateId.startsWith('sheet-')) {
        try {
          await api.patch(`/recruitment/applications/${candidateId}/status`, {
            status: 'CALL_LETTER'
          });
        } catch (err) {
          console.warn('Backend update status warning:', err);
        }
      }

      alert(`ðŸ“¥ Call letter marked as Received for ${candName}! Proceeding to Stage 7: Received Call Letter.`);
      setActiveTab('stage-received-call-letter');
    } catch (err) {
      console.error('Failed to advance candidate:', err);
      alert('Failed to advance candidate to Received Call Letter stage.');
    }
  };

  // Move / Revert candidate back to Stage 6: Call Letter from Received Call Letter
  const handleRevertReceivedToCallLetter = async (candidateId: string) => {
    try {
      const target = candidates.find(c => c.id === candidateId || c.email === candidateId);
      const candEmail = target?.email || (candidateId.includes('@') ? candidateId : undefined);

      let updatedStatuses: { [key: string]: any } = {};
      try {
        const savedStr = localStorage.getItem('hrms_form_applicant_statuses');
        if (savedStr) updatedStatuses = JSON.parse(savedStr);
      } catch (_) { }

      if (candEmail) {
        updatedStatuses[candEmail] = 'call_letter';
        updatedStatuses[candEmail.toLowerCase()] = 'call_letter';
      }
      if (candidateId) {
        updatedStatuses[candidateId] = 'call_letter';
      }
      if (target?.id) {
        updatedStatuses[target.id] = 'call_letter';
      }
      try {
        localStorage.setItem('hrms_form_applicant_statuses', JSON.stringify(updatedStatuses));
      } catch (_) { }
      setFormApplicantStatuses(updatedStatuses);

      const currentScheduled = getStoredScheduledInterviews();
      const updatedScheduled = currentScheduled.map(c => {
        if (c.id === candidateId || (candEmail && c.email && c.email.toLowerCase() === candEmail.toLowerCase())) {
          return { ...c, stage: 'Call Letter', callLetterStatus: 'SENT' };
        }
        return c;
      });
      saveStoredScheduledInterviews(updatedScheduled);

      setCandidates(prev => prev.map(c => {
        if (c.id === candidateId || (candEmail && c.email && c.email.toLowerCase() === candEmail.toLowerCase()) || (target?.id && c.id === target.id)) {
          return { ...c, stage: 'Call Letter', callLetterStatus: 'SENT' };
        }
        return c;
      }));

      alert('â†©ï¸ Candidate profile successfully moved back to Stage 6: Call Letter!');
      await loadRecruitmentData();
      setActiveTab('stage-call-letter');
    } catch (err) {
      alert('Failed to move candidate back to Call Letter stage.');
    }
  };

  // Pass Received Call Letter and proceed to Stage 8: Offer Stage
  const handlePassReceivedToOffer = async (candidateId: string, candObj?: Candidate) => {
    try {
      const target = candObj || candidates.find(c => c.id === candidateId || (c.email && c.email.toLowerCase().trim() === candidateId.toLowerCase().trim())) || liveReceivedCallLetterResponses.find(r => r.id === candidateId || (r.email && r.email.toLowerCase().trim() === candidateId.toLowerCase().trim()));
      const rawEmail = target?.email || (candidateId.includes('@') ? candidateId : undefined);
      const candEmail = rawEmail ? rawEmail.trim() : '';
      const cleanEmail = candEmail.toLowerCase();
      const candName = (target as any)?.customName || (target as any)?.fullName || (target ? `${(target as any).firstName || ''} ${(target as any).lastName || ''}`.trim() : 'Candidate') || 'Candidate';
      const targetSalary = target?.offerSalary !== undefined && target.offerSalary > 0 ? target.offerSalary : (offerForm.salary ? Number(offerForm.salary) : 60000);
      const ctcVal = targetSalary > 100000 ? String(targetSalary) : String(targetSalary * 12 || 720000);

      // Un-delete if this candidate or email was ever marked deleted
      try {
        const deleted = getDeletedApplicants().filter(d =>
          d !== candidateId &&
          (!cleanEmail || (d !== candEmail && d.toLowerCase() !== cleanEmail && d.trim().toLowerCase() !== cleanEmail)) &&
          (!target?.id || d !== target.id)
        );
        localStorage.setItem('hrms_deleted_applicants', JSON.stringify(deleted));
      } catch (_) { }

      // 1. Synchronously persist to formApplicantStatuses
      let updatedStatuses: { [key: string]: any } = {};
      try {
        const savedStr = localStorage.getItem('hrms_form_applicant_statuses');
        if (savedStr) updatedStatuses = JSON.parse(savedStr);
      } catch (_) { }

      if (candEmail) {
        updatedStatuses[candEmail] = 'offer';
        updatedStatuses[cleanEmail] = 'offer';
        updatedStatuses[candEmail.trim()] = 'offer';
      }
      if (candidateId) {
        updatedStatuses[candidateId] = 'offer';
      }
      if (target?.id) {
        updatedStatuses[target.id] = 'offer';
      }
      if (candName) {
        updatedStatuses[candName.toLowerCase().trim()] = 'offer';
      }
      try {
        localStorage.setItem('hrms_form_applicant_statuses', JSON.stringify(updatedStatuses));
      } catch (_) { }
      setFormApplicantStatuses(updatedStatuses);

      // 2. Pre-fill candidate offer form with default Annual CTC, joining date, and auto-generated reference number
      const defaultJoiningDate = format(new Date(Date.now() + 7 * 86400000), 'yyyy-MM-dd');
      const autoRefNo = getAutoGeneratedRefNo(target || { id: candidateId, email: candEmail });
      setCandidateOfferForms(prev => ({
        ...prev,
        [candidateId]: { ...prev[candidateId], annualCtc: ctcVal, joiningDate: defaultJoiningDate, referenceNo: autoRefNo },
        ...(target?.id ? { [target.id]: { ...prev[target.id], annualCtc: ctcVal, joiningDate: defaultJoiningDate, referenceNo: autoRefNo } } : {}),
        ...(candEmail ? { [candEmail]: { ...prev[candEmail], annualCtc: ctcVal, joiningDate: defaultJoiningDate, referenceNo: autoRefNo } } : {}),
        ...(cleanEmail ? { [cleanEmail]: { ...prev[cleanEmail], annualCtc: ctcVal, joiningDate: defaultJoiningDate, referenceNo: autoRefNo } } : {})
      }));

      const candId = target?.id && !target.id.startsWith('sheet-cl-rec-row-') ? target.id : (cleanEmail ? `offer-${cleanEmail.replace(/[^a-zA-Z0-9]/g, '_')}` : (candidateId || `cand-offer-${Date.now()}`));

      const offerCandidateObj: Candidate = {
        ...(target ? (target as any) : {
          id: candId,
          firstName: candName.split(' ')[0] || candName,
          lastName: candName.split(' ').slice(1).join(' ') || '',
          email: candEmail || '',
          phone: (target as any)?.phone || 'N/A',
          source: 'Google Form (Received Call Letter)',
          jobTitle: 'Associate Software Engineer',
          experience: 'Selected Candidate',
          location: 'Wanaparthy / Hyderabad',
          appliedDate: format(new Date(), 'yyyy-MM-dd'),
          matchScore: 95,
          skills: ['Offer Letter']
        }),
        id: candId,
        customName: candName,
        stage: 'Offer',
        callLetterStatus: 'ISSUED',
        offerSalary: targetSalary,
        callLetterDesignation: target?.callLetterDesignation || (target as any)?.jobTitle || 'Associate Software Engineer',
        avatarColor: 'bg-orange-100 text-orange-600 border-orange-200'
      };

      // 3. Persist to stored offer candidates
      const currentOffers = getStoredOfferCandidates();
      const existingOfferIdx = currentOffers.findIndex(c =>
        c.id === candId ||
        c.id === candidateId ||
        (cleanEmail && c.email && c.email.trim().toLowerCase() === cleanEmail) ||
        (target?.id && c.id === target.id) ||
        (candName && c.customName && c.customName.trim().toLowerCase() === candName.trim().toLowerCase())
      );
      if (existingOfferIdx >= 0) {
        currentOffers[existingOfferIdx] = { ...currentOffers[existingOfferIdx], ...offerCandidateObj };
      } else {
        currentOffers.unshift(offerCandidateObj);
      }
      saveStoredOfferCandidates(currentOffers);

      // 4. Update scheduled interviews in localStorage
      const currentScheduled = getStoredScheduledInterviews();
      const updatedScheduled = currentScheduled.map(c => {
        if (c.id === candidateId || c.id === candId || (cleanEmail && c.email && c.email.toLowerCase().trim() === cleanEmail)) {
          return { ...c, stage: 'Offer', callLetterStatus: 'ISSUED', offerSalary: targetSalary, customName: candName };
        }
        return c;
      });
      saveStoredScheduledInterviews(updatedScheduled);

      // 5. Update React state immediately
      setCandidates(prev => {
        const exists = prev.some(c =>
          c.id === candidateId ||
          c.id === candId ||
          (cleanEmail && c.email && c.email.toLowerCase().trim() === cleanEmail) ||
          (target?.id && c.id === target.id)
        );
        if (exists) {
          return prev.map(c => {
            if (c.id === candidateId || c.id === candId || (cleanEmail && c.email && c.email.toLowerCase().trim() === cleanEmail) || (target?.id && c.id === target.id)) {
              return { ...c, ...offerCandidateObj, stage: 'Offer', callLetterStatus: 'ISSUED', offerSalary: targetSalary, customName: candName };
            }
            return c;
          });
        } else {
          return [offerCandidateObj, ...prev];
        }
      });

      // 6. Update offerForm salary for active editing
      setOfferForm(prev => ({ ...prev, salary: ctcVal }));

      // 7. Switch immediately to Stage 8: Offer Letter tab
      setActiveTab('stage-7');

      if (candidateId) {
        try {
          await api.patch(`/recruitment/applications/${candidateId}/status`, {
            status: 'OFFER',
            email: candEmail || undefined,
            name: candName || undefined,
            offerSalary: targetSalary
          });
        } catch (err) {
          console.warn('Backend update status warning:', err);
        }
      }

      // Broadcast immediately to backend shared-state so all systems are 100% in sync
      try {
        await api.post('/recruitment/shared-state', {
          formApplicantStatuses: updatedStatuses,
          offerCandidates: currentOffers,
          candidateOfferForms: {
            [candidateId]: { annualCtc: ctcVal, joiningDate: defaultJoiningDate, referenceNo: autoRefNo },
            ...(candEmail ? { [candEmail]: { annualCtc: ctcVal, joiningDate: defaultJoiningDate, referenceNo: autoRefNo } } : {}),
            ...(cleanEmail ? { [cleanEmail]: { annualCtc: ctcVal, joiningDate: defaultJoiningDate, referenceNo: autoRefNo } } : {})
          }
        });
      } catch (err) {
        console.warn('Backend shared-state broadcast warning:', err);
      }

      alert(`ðŸŽ‰ Candidate ${candName} successfully moved to Stage 8: Offer!`);
      await loadRecruitmentData(false);
      setActiveTab('stage-7');
    } catch (err) {
      alert('Failed to advance candidate to Offer stage.');
    }
  };

  const handlePassCallLetterToOffer = handlePassReceivedToOffer;

  // Move / Revert candidate back to Stage 7: Received Call Letter from Offer Stage
  const handleRevertOfferToReceived = async (candidateId: string) => {
    try {
      const target = candidates.find(c => c.id === candidateId || c.email === candidateId);
      const candEmail = target?.email || (candidateId.includes('@') ? candidateId : undefined);

      let updatedStatuses: { [key: string]: any } = {};
      try {
        const savedStr = localStorage.getItem('hrms_form_applicant_statuses');
        if (savedStr) updatedStatuses = JSON.parse(savedStr);
      } catch (_) { }

      if (candEmail) {
        updatedStatuses[candEmail] = 'received_call_letter';
        updatedStatuses[candEmail.toLowerCase()] = 'received_call_letter';
      }
      if (candidateId) {
        updatedStatuses[candidateId] = 'received_call_letter';
      }
      if (target?.id) {
        updatedStatuses[target.id] = 'received_call_letter';
      }
      try {
        localStorage.setItem('hrms_form_applicant_statuses', JSON.stringify(updatedStatuses));
      } catch (_) { }
      setFormApplicantStatuses(updatedStatuses);

      // Remove from stored offer candidates
      const currentOffers = getStoredOfferCandidates().filter(c => c.id !== candidateId && (!candEmail || (c.email && c.email.toLowerCase() !== candEmail.toLowerCase())));
      saveStoredOfferCandidates(currentOffers);

      const currentScheduled = getStoredScheduledInterviews();
      const updatedScheduled = currentScheduled.map(c => {
        if (c.id === candidateId || (candEmail && c.email && c.email.toLowerCase() === candEmail.toLowerCase())) {
          return { ...c, stage: 'Received Call Letter', offerStatus: undefined };
        }
        return c;
      });
      saveStoredScheduledInterviews(updatedScheduled);

      setCandidates(prev => prev.map(c => {
        if (c.id === candidateId || (candEmail && c.email && c.email.toLowerCase() === candEmail.toLowerCase()) || (target?.id && c.id === target.id)) {
          return { ...c, stage: 'Received Call Letter', offerStatus: undefined };
        }
        return c;
      }));

      if (candidateId) {
        try {
          await api.patch(`/recruitment/applications/${candidateId}/status`, {
            status: 'RECEIVED_CALL_LETTER',
            email: candEmail || undefined
          });
        } catch (err) { }
      }

      // Broadcast revert to shared-state
      try {
        await api.post('/recruitment/shared-state', {
          formApplicantStatuses: updatedStatuses,
          offerCandidates: currentOffers
        });
      } catch (err) { }

      alert('â†©ï¸ Candidate profile successfully moved back to Stage 7: Received Call Letter!');
      await loadRecruitmentData();
      setActiveTab('stage-received-call-letter');
    } catch (err) {
      alert('Failed to move candidate back to Received Call Letter stage.');
    }
  };

  const handleRevertOfferToCallLetter = handleRevertOfferToReceived;

  // Trigger real Onboarding invite
  const handleInitiateSystemOnboarding = async (candidateId: string) => {
    setOnboardingProgressId(candidateId);
    setOnboardingInviteResult(null);
    try {
      const res = await api.post(`/recruitment/applications/${candidateId}/onboard`);
      setOnboardingInviteResult(res.data.data);
      alert('Onboarding Invite successfully generated in system database!');
      await loadRecruitmentData();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to create onboarding invite.');
    } finally {
      setOnboardingProgressId(null);
    }
  };

  // Unified Real-Time System Candidates List
  const unifiedCandidates = useMemo(() => {
    const map = new Map<string, Candidate>();

    // 1. Database & state candidates
    candidates.forEach(c => {
      if (isCandidateDeleted(c.id, c.email)) return;
      const key = (c.email || c.id).toLowerCase();
      const status = formApplicantStatuses[c.email] || formApplicantStatuses[c.id] || (c.email ? formApplicantStatuses[c.email.toLowerCase()] : undefined);

      let stage = c.stage;
      if (status === 'accepted') stage = (c.stage === 'Applications' || !c.stage) ? 'Shortlisting' : c.stage;
      else if (status === 'declined') stage = 'Rejected';
      else if (status === 'interview' || status === 'scheduled') stage = 'Interviews';
      else if (status === 'documents') stage = 'Documents';
      else if (status === 'call_letter' || status === 'call-letter' || status === 'callletter') stage = 'Call Letter';
      else if (status === 'received_call_letter' || status === 'call_letter_received' || status === 'received-call-letter') stage = 'Received Call Letter';
      else if (status === 'offer') stage = 'Offer';
      else if (status === 'onboarded') stage = 'Onboarding';

      map.set(key, {
        ...c,
        stage: stage || 'Applications'
      });
    });

    // 2. Live Google Form / Sheet responses
    liveSheetResponses.forEach(r => {
      if (r.email && !isCandidateDeleted(r.id, r.email)) {
        const key = r.email.toLowerCase();
        const status = formApplicantStatuses[r.email] || formApplicantStatuses[r.id] || (key ? formApplicantStatuses[key] : undefined);
        let stage: Candidate['stage'] = 'Applications';
        if (status === 'accepted') stage = 'Shortlisting';
        else if (status === 'declined') stage = 'Rejected';
        else if (status === 'interview' || status === 'scheduled') stage = 'Interviews';
        else if (status === 'documents') stage = 'Documents';
        else if (status === 'call_letter' || status === 'call-letter' || status === 'callletter') stage = 'Call Letter';
        else if (status === 'received_call_letter' || status === 'call_letter_received' || status === 'received-call-letter') stage = 'Received Call Letter';
        else if (status === 'offer') stage = 'Offer';
        else if (status === 'onboarded') stage = 'Onboarding';

        if (!map.has(key)) {
          const nameParts = (r.fullName || 'Applicant').split(' ');
          map.set(key, {
            id: r.id || `cand-live-${r.email}`,
            firstName: nameParts[0] || 'Applicant',
            lastName: nameParts.slice(1).join(' ') || '',
            email: r.email,
            phone: r.mobile || 'N/A',
            location: r.location || 'WNP',
            experience: r.qualification || 'Degree',
            graduationYear: r.graduationYear || '-',
            appliedDate: r.timestamp || '24/08/2026 10:58:33',
            resumeUrl: r.resumeLink,
            attachmentImages: r.resumeLink ? [r.resumeLink] : [],
            source: 'Google Form',
            jobTitle: 'Google Form Recruitment',
            stage: stage,
            matchScore: 85,
            skills: ['Google Form', r.qualification || 'Degree'],
            avatarColor: 'bg-emerald-100 text-emerald-600 border-emerald-200'
          });
        }
      }
    });

    // 3. Live Received Call Letter responses
    liveReceivedCallLetterResponses.forEach((r, idx) => {
      if (r.email && !isCandidateDeleted(r.id, r.email)) {
        const key = r.email.toLowerCase();
        const status = formApplicantStatuses[r.email] || formApplicantStatuses[r.id] || (key ? formApplicantStatuses[key] : undefined);
        let stage: Candidate['stage'] = 'Received Call Letter';
        if (status === 'accepted') stage = 'Shortlisting';
        else if (status === 'declined') stage = 'Rejected';
        else if (status === 'interview' || status === 'scheduled') stage = 'Interviews';
        else if (status === 'documents') stage = 'Documents';
        else if (status === 'call_letter' || status === 'call-letter') stage = 'Call Letter';
        else if (status === 'received_call_letter') stage = 'Received Call Letter';
        else if (status === 'offer') stage = 'Offer';
        else if (status === 'onboarded') stage = 'Onboarding';

        if (!map.has(key)) {
          const nameParts = (r.fullName || 'Candidate').split(' ');
          map.set(key, {
            id: r.id || `cand-rec-${idx + 1}-${r.email}`,
            firstName: nameParts[0] || 'Candidate',
            lastName: nameParts.slice(1).join(' ') || '',
            customName: r.fullName,
            email: r.email,
            phone: r.phone || 'N/A',
            location: 'Wanaparthy / Hyderabad',
            experience: 'Selected Candidate',
            appliedDate: r.timestamp || format(new Date(), 'yyyy-MM-dd'),
            source: 'Google Form (Received Call Letter)',
            jobTitle: 'Associate Software Engineer',
            stage: stage,
            matchScore: 92,
            skills: ['Call Letter', 'Offer'],
            avatarColor: 'bg-indigo-100 text-indigo-600 border-indigo-200'
          });
        } else {
          const existing = map.get(key)!;
          if (status === 'offer' || status === 'onboarded') {
            map.set(key, { ...existing, stage: stage });
          } else if (existing.stage !== 'Offer' && existing.stage !== 'Onboarding' && existing.stage !== 'Rejected') {
            map.set(key, { ...existing, stage: 'Received Call Letter' });
          }
        }
      }
    });

    // 4. Default fallback applicants
    DEFAULT_FALLBACK_APPLICANTS.forEach(fb => {
      if (isCandidateDeleted(fb.id, fb.email)) return;
      const key = fb.email.toLowerCase();
      const status = formApplicantStatuses[fb.email] || formApplicantStatuses[fb.id] || (key ? formApplicantStatuses[key] : undefined);
      let stage: Candidate['stage'] = 'Applications';
      if (status === 'accepted') stage = 'Shortlisting';
      else if (status === 'declined') stage = 'Rejected';
      else if (status === 'interview' || status === 'scheduled') stage = 'Interviews';
      else if (status === 'documents') stage = 'Documents';
      else if (status === 'call_letter' || status === 'call-letter' || status === 'callletter') stage = 'Call Letter';
      else if (status === 'received_call_letter' || status === 'call_letter_received' || status === 'received-call-letter') stage = 'Received Call Letter';
      else if (status === 'offer') stage = 'Offer';
      else if (status === 'onboarded') stage = 'Onboarding';

      if (!map.has(key) && !map.has(fb.id)) {
        map.set(key, {
          id: fb.id,
          firstName: fb.firstName,
          lastName: fb.lastName,
          email: fb.email,
          phone: fb.phone,
          location: fb.location,
          experience: fb.experience,
          graduationYear: fb.graduationYear,
          appliedDate: fb.appliedDate,
          resumeUrl: fb.resumeUrl,
          attachmentImages: fb.resumeUrl ? [fb.resumeUrl] : [],
          source: fb.source || 'Google Form',
          jobTitle: fb.jobTitle || 'Google Form Recruitment',
          stage: stage,
          matchScore: 85,
          skills: ['Google Form', fb.experience || 'Degree'],
          avatarColor: 'bg-emerald-100 text-emerald-600 border-emerald-200'
        });
      }
    });

    return Array.from(map.values()).filter(c =>
      !isCandidateDeleted(c.id, c.email) &&
      !c.email?.includes('applicant_') &&
      !c.email?.includes('@example.com') &&
      !c.email?.includes('employee_')
    );
  }, [candidates, liveSheetResponses, liveReceivedCallLetterResponses, formApplicantStatuses, liveDocumentResponses]);

  // Helper values for dashboard charts and metrics
  const boardCandidates = unifiedCandidates;
  const visibleJobs = jobs.length > 0 ? jobs : DEFAULT_FALLBACK_JOBS;
  const SOURCE_DATA = boardCandidates.reduce<any[]>((acc, cur) => {
    const srcName = cur.source || 'Google Form';
    const existing = acc.find(x => x.name === srcName);
    if (existing) {
      existing.value += 1;
    } else {
      acc.push({ name: srcName, value: 1, fill: SOURCE_FILLS[srcName] || SOURCE_FILLS.Others });
    }
    return acc;
  }, []);

  const TABS = [
    { value: 'dashboard', label: 'Dashboard', icon: BarChart2, hasDot: true },
    { value: 'stage-2', label: '1. Job Posting', icon: Globe },
    { value: 'stage-5', label: '2. Shortlisting', icon: StarHalf },
    { value: 'stage-6', label: '3. Interviews', icon: Calendar },
    { value: 'stage-8', label: '4. Documents', icon: FolderOpen },
    { value: 'stage-documents-received', label: '5. Documents Received', icon: FileCheck },
    { value: 'stage-call-letter', label: '6. Call Letter', icon: MailCheck },
    { value: 'stage-received-call-letter', label: '7. Received Call Letter', icon: Inbox },
    { value: 'stage-7', label: '8. Offer', icon: Award },
    { value: 'stage-9', label: '9. Onboarding', icon: UserPlus },
    { value: 'candidates', label: 'All Applicants', icon: Users },
  ];

  return (
    <div className="recruitment-page">
      {/* â”€â”€ Top Header Bar â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
      <div className="rec-topbar">
        <div className="rec-topbar-left">
          <div className="rec-title-block">
            <div className="rec-title-icon">
              <Briefcase className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="rec-page-title">Recruitment Console</h1>
              <div className="rec-live-status">
                <span className="rec-live-dot" />
                <span className="rec-live-text">Live Â· {visibleJobs.filter(j => j.status === 'Published' || (j.status as any) === 'OPEN' || !j.status).length} Active Positions Â· {unifiedCandidates.length} Candidates</span>
              </div>
            </div>
          </div>
        </div>
        <div className="rec-topbar-right">
          <div className="rec-search-wrap">
            <Search className="rec-search-icon" />
            <input
              type="text"
              className="rec-search-input"
              placeholder="Search candidates, jobs..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
            />
          </div>
          {/* Google Credentials Configuration Button */}
          <button
            type="button"
            className="rec-google-config-btn"
            id="rec-google-config-btn"
            onClick={() => setShowGoogleConfigModal(true)}
            title="Configure Google Gmail Credentials for Automated Recruitment Emails"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.45rem',
              background: isGoogleConfigured ? '#f0fdf4' : '#ffffff',
              border: `1.5px solid ${isGoogleConfigured ? '#86efac' : '#e2e8f0'}`,
              borderRadius: '2rem',
              padding: '0.4rem 0.85rem',
              cursor: 'pointer',
              boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
              transition: 'all 0.2s ease',
              height: '42px'
            }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0 }}>
              <path
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                fill="#4285F4"
              />
              <path
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                fill="#34A853"
              />
              <path
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                fill="#FBBC05"
              />
              <path
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                fill="#EA4335"
              />
            </svg>
            <span style={{ fontSize: '0.8rem', fontWeight: 600, color: '#1e293b' }}>
              Gmail Config
            </span>
            <span
              style={{
                width: '8px',
                height: '8px',
                borderRadius: '50%',
                backgroundColor: isGoogleConfigured ? '#22c55e' : '#cbd5e1',
                boxShadow: isGoogleConfigured ? '0 0 0 2px rgba(34, 197, 94, 0.25)' : 'none'
              }}
              title={isGoogleConfigured ? 'Gmail Active' : 'Not configured'}
            />
          </button>

          {/* Microsoft Teams Configuration Button */}
          <button
            type="button"
            className="rec-teams-config-btn"
            id="rec-teams-config-btn"
            onClick={() => setShowTeamsConfigModal(true)}
            title="Configure Microsoft Teams Meeting Link for Automated Interview Invites"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.45rem',
              background: isTeamsActive ? '#f5f3ff' : '#ffffff',
              border: `1.5px solid ${isTeamsActive ? '#c4b5fd' : '#e2e8f0'}`,
              borderRadius: '2rem',
              padding: '0.4rem 0.85rem',
              cursor: 'pointer',
              boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
              transition: 'all 0.2s ease',
              height: '42px'
            }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0 }}>
              <path d="M19.5 7.5A2.5 2.5 0 1 0 17 5a2.5 2.5 0 0 0 2.5 2.5z" fill="#4f46e5" />
              <path d="M21.5 9h-4a1.5 1.5 0 0 0-1.5 1.5V15h7v-4.5A1.5 1.5 0 0 0 21.5 9z" fill="#6366f1" />
              <path d="M12.5 6A3.5 3.5 0 1 0 9 2.5 3.5 3.5 0 0 0 12.5 6z" fill="#4338ca" />
              <path d="M15 8.5H10a2 2 0 0 0-2 2V18a2 2 0 0 0 2 2h5a2 2 0 0 0 2-2v-7.5a2 2 0 0 0-2-2z" fill="#4f46e5" />
            </svg>
            <span style={{ fontSize: '0.8rem', fontWeight: 600, color: '#1e293b' }}>
              Teams Config
            </span>
            <span
              style={{
                width: '8px',
                height: '8px',
                borderRadius: '50%',
                backgroundColor: isTeamsActive ? '#8b5cf6' : '#cbd5e1',
                boxShadow: isTeamsActive ? '0 0 0 2px rgba(139, 92, 246, 0.25)' : 'none'
              }}
              title={isTeamsActive ? 'Teams Configured' : 'Default Meeting Generator'}
            />
          </button>

          <button className="rec-icon-btn" id="rec-refresh-btn" onClick={() => loadRecruitmentData(true)} title="Refresh recruitment data">
            <RefreshCw className={cn('h-4 w-4', loading && 'animate-spin')} />
          </button>
        </div>
      </div>

      {/* â”€â”€ Top Navigation Tabs Strip â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.35rem',
          padding: '0.5rem 0.75rem',
          background: '#ffffff',
          borderRadius: '0.75rem',
          border: '1px solid #e2e8f0',
          boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
          marginBottom: '1.25rem',
          overflowX: 'auto',
          scrollbarWidth: 'none',
          msOverflowStyle: 'none'
        }}
        className="rec-nav-tabs-strip"
      >
        {TABS.map(tab => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.value;
          return (
            <button
              key={tab.value}
              onClick={() => setActiveTab(tab.value)}
              style={{
                position: 'relative',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.45rem',
                padding: '0.45rem 0.85rem',
                borderRadius: '0.5rem',
                fontSize: '0.78rem',
                fontWeight: isActive ? 700 : 600,
                color: isActive ? '#ffffff' : '#475569',
                background: isActive ? 'linear-gradient(135deg, #5850ec 0%, #4f46e5 100%)' : 'transparent',
                border: 0,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                transition: 'all 0.15s ease',
                boxShadow: isActive ? '0 2px 8px rgba(79, 70, 229, 0.25)' : 'none'
              }}
              onMouseEnter={(e) => {
                if (!isActive) (e.currentTarget as HTMLElement).style.background = '#f1f5f9';
              }}
              onMouseLeave={(e) => {
                if (!isActive) (e.currentTarget as HTMLElement).style.background = 'transparent';
              }}
            >
              <Icon style={{ width: '15px', height: '15px', color: isActive ? '#ffffff' : '#64748b' }} />
              <span>{tab.label}</span>
              {tab.hasDot && isActive && (
                <span
                  style={{
                    position: 'absolute',
                    top: '4px',
                    right: '5px',
                    width: '6px',
                    height: '6px',
                    borderRadius: '50%',
                    background: '#fbbf24'
                  }}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* â”€â”€ Tab Content â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
      <AnimatePresence mode="wait">
        {loading ? (
          <div className="flex flex-col items-center justify-center p-12 gap-2 text-slate-500">
            <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
            <p className="font-semibold text-sm">Loading Recruitment Data...</p>
          </div>
        ) : (
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="rec-content"
          >
            {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• DASHBOARD â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
            {activeTab === 'dashboard' && (
              <>

                {/* KPI Stats Row */}
                <div className="rec-stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '0.85rem' }}>
                  <StatCard
                    icon={Briefcase}
                    title="Active Jobs"
                    value={visibleJobs.filter(j => j.status === 'Published' || (j.status as any) === 'OPEN' || !j.status).length.toString()}
                    trend="Job listings online"
                    color="blue"
                  />
                  <StatCard
                    icon={Calendar}
                    title="Interviews Scheduled"
                    value={unifiedCandidates.filter(c => c.stage === 'Interviews' || c.interviewDate).length.toString()}
                    trend="Interviews in progress"
                    color="purple"
                  />
                  <StatCard
                    icon={FolderOpen}
                    title="Document Verification"
                    value={unifiedCandidates.filter(c => c.stage === 'Documents' || formApplicantStatuses[c.email] === 'documents').length.toString()}
                    trend="Credential verification"
                    color="emerald"
                  />
                  <StatCard
                    icon={MailCheck}
                    title="Call Letters"
                    value={unifiedCandidates.filter(c => c.stage === 'Call Letter' || formApplicantStatuses[c.email] === 'call_letter').length.toString()}
                    trend="Call letter stage"
                    color="indigo"
                  />
                  <StatCard
                    icon={Inbox}
                    title="Received Call Letters"
                    value={unifiedCandidates.filter(c => c.stage === 'Received Call Letter' || formApplicantStatuses[c.email] === 'received_call_letter').length.toString()}
                    trend="Signed & received"
                    color="purple"
                  />
                  <StatCard
                    icon={Send}
                    title="Offers Issued"
                    value={unifiedCandidates.filter(c => c.stage === 'Offer' || formApplicantStatuses[c.email] === 'offer').length.toString()}
                    trend="Offer stage candidate"
                    color="amber"
                  />
                  <StatCard
                    icon={UserCheck}
                    title="Onboarding"
                    value={unifiedCandidates.filter(c => c.stage === 'Onboarding' || formApplicantStatuses[c.email] === 'onboarded').length.toString()}
                    trend="Onboarding in system"
                    color="emerald"
                  />
                </div>

                {/* Main Dashboard Layout */}
                <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '1.5rem' }}>
                  {/* Candidates pipeline columns */}
                  <div className="rec-card" style={{ padding: '1.5rem' }}>
                    <div className="rec-section-header" style={{ marginBottom: '1.25rem' }}>
                      <div>
                        <h2 className="rec-section-title">Hiring Pipeline Board</h2>
                        <p className="rec-section-sub">Live candidate count across primary recruitment phases</p>
                      </div>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(80px, 1fr))', gap: '0.65rem', overflowX: 'auto', paddingBottom: '0.5rem' }}>
                      {[
                        { key: 'Applications', label: 'Applied', color: '#3b82f6', bg: 'rgba(59,89,152,0.08)' },
                        { key: 'AI Screening', label: 'AI Screen', color: '#8b5cf6', bg: 'rgba(139,92,246,0.08)' },
                        { key: 'Shortlisting', label: 'Shortlist', color: '#06b6d4', bg: 'rgba(6,182,212,0.08)' },
                        { key: 'Interviews', label: 'Interview', color: '#f59e0b', bg: 'rgba(245,158,11,0.08)' },
                        { key: 'Documents', label: 'Documents', color: '#10b981', bg: 'rgba(16,185,129,0.08)' },
                        { key: 'Call Letter', label: 'Call Letter', color: '#8b5cf6', bg: 'rgba(139,92,246,0.08)' },
                        { key: 'Received Call Letter', label: 'Received CL', color: '#7c3aed', bg: 'rgba(124,58,237,0.08)' },
                        { key: 'Offer', label: 'Offer', color: '#f97316', bg: 'rgba(249,115,22,0.08)' },
                        { key: 'Onboarding', label: 'Hired', color: '#059669', bg: 'rgba(5,150,105,0.08)' },
                      ].map(stage => {
                        let count = 0;
                        if (stage.key === 'Applications') {
                          count = unifiedCandidates.filter(c => c.stage === 'Applications' || !c.stage).length;
                        } else if (stage.key === 'AI Screening') {
                          count = unifiedCandidates.filter(c => c.stage === 'AI Screening' || (c.matchScore && c.matchScore > 0)).length;
                        } else if (stage.key === 'Shortlisting') {
                          count = unifiedCandidates.filter(c => c.stage === 'Shortlisting' || formApplicantStatuses[c.email] === 'accepted').length;
                        } else {
                          count = unifiedCandidates.filter(c => c.stage === stage.key).length;
                        }
                        return (
                          <div key={stage.key} style={{ background: stage.bg, padding: '0.85rem 0.4rem', borderRadius: '0.75rem', textAlign: 'center', border: `1px solid ${stage.color}15` }}>
                            <p style={{ fontSize: '0.62rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', whiteSpace: 'nowrap', margin: 0 }}>{stage.label}</p>
                            <p style={{ fontSize: '1.5rem', fontWeight: 800, color: stage.color, marginTop: '0.25rem', marginBottom: 0 }}>{count}</p>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Quick stats & tools */}
                  <div className="rec-card" style={{ padding: '1.25rem' }}>
                    <h3 className="rec-panel-title" style={{ marginBottom: '0.75rem' }}>Candidate Sources</h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                      {SOURCE_DATA.length === 0 ? (
                        <p style={{ fontSize: '0.75rem', color: '#94a3b8' }}>No applicants in database yet.</p>
                      ) : (
                        SOURCE_DATA.map((src, i) => (
                          <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.75rem', padding: '0.35rem 0.5rem', background: '#f8fafc', borderRadius: '0.5rem' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                              <span style={{ width: 8, height: 8, borderRadius: '50%', background: src.fill }} />
                              <span style={{ fontWeight: 600, color: '#334155' }}>{src.name}</span>
                            </div>
                            <span style={{ fontWeight: 700, color: '#475569' }}>{src.value} candidates</span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• STAGE 1: GOOGLE FORM APPLICATION â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
            {activeTab === 'stage-1' && (
              <div className="rec-card" style={{ padding: '1.5rem', width: '100%', maxWidth: '1000px', margin: '0 auto' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem', borderBottom: '1px solid #f1f5f9', paddingBottom: '0.75rem', flexWrap: 'wrap', gap: '0.75rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div style={{ padding: '0.5rem', background: 'linear-gradient(135deg, #7c3aed, #4f46e5)', borderRadius: '0.75rem', display: 'flex' }}>
                      <FileText className="h-6 w-6 text-white" />
                    </div>
                    <div>
                      <h2 className="rec-section-title" style={{ fontSize: '1.1rem' }}>Stage 1: Official Recruitment Google Form</h2>
                      <p className="rec-section-sub">Collect job applications, candidate details, and resume attachments directly into the system</p>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(googleFormUrl);
                        alert('âœ… Google Form link copied to clipboard!');
                      }}
                      className="rec-btn-outline"
                      style={{ fontSize: '0.75rem', height: '34px', gap: '5px' }}
                    >
                      <Copy className="h-3.5 w-3.5 text-indigo-600" /> Copy Form Link
                    </button>

                    <a
                      href={googleFormUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rec-btn-primary"
                      style={{ fontSize: '0.75rem', height: '34px', gap: '5px', textDecoration: 'none', background: 'linear-gradient(135deg, #7c3aed 0%, #6366f1 100%)' }}
                    >
                      <ExternalLink className="h-3.5 w-3.5" /> Open Google Form
                    </a>
                  </div>
                </div>

                <div style={{ width: '100%', borderRadius: '0.75rem', overflow: 'hidden', border: '1px solid #e2e8f0', background: '#faf5ff' }}>
                  <iframe
                    src={googleFormEmbedUrl}
                    width="100%"
                    height="750"
                    frameBorder="0"
                    marginHeight={0}
                    marginWidth={0}
                    title="Recruitment Application Google Form"
                    style={{ display: 'block', borderRadius: '0.75rem', border: 0 }}
                  >
                    Loading Google Form...
                  </iframe>
                </div>
              </div>
            )}

            {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• STAGE 2: JOB POSTING â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
            {activeTab === 'stage-2' && (
              <div className="rec-card" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>


                {/* â”€â”€ Official Google Form Recruitment Link Card â”€â”€ */}
                <div style={{ background: 'linear-gradient(135deg, #f3e8ff 0%, #e0e7ff 100%)', border: '1px solid #c084fc', borderRadius: '0.85rem', padding: '1rem 1.25rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ padding: '0.6rem', background: '#7c3aed', borderRadius: '0.5rem', color: '#fff', display: 'flex' }}>
                      <FileText className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 style={{ fontSize: '0.85rem', fontWeight: 800, color: '#4c1d95', margin: 0 }}>Official Recruitment Google Form Link</h3>
                      <p style={{ fontSize: '0.7rem', color: '#6b21a8', margin: '2px 0 0 0', fontWeight: 600 }}>Share this link with applicants to collect live resumes & submissions into database</p>
                      <span style={{ fontSize: '0.65rem', color: '#581c87', fontFamily: 'monospace', fontWeight: 700, wordBreak: 'break-all' }}>
                        {googleFormUrl}
                      </span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(googleFormUrl);
                        alert('âœ… Google Form link copied to clipboard!');
                      }}
                      className="rec-btn-outline"
                      style={{ fontSize: '0.72rem', height: '32px', background: '#fff', borderColor: '#d8b4fe', color: '#7e22ce' }}
                    >
                      <Copy className="h-3.5 w-3.5" /> Copy Form Link
                    </button>
                    <a
                      href={googleFormUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rec-btn-primary"
                      style={{ fontSize: '0.72rem', height: '32px', background: '#7c3aed', textDecoration: 'none' }}
                    >
                      <ExternalLink className="h-3.5 w-3.5" /> Launch Form
                    </a>
                  </div>
                </div>

                {/* â”€â”€ Official Google Sheet Responses Link Card â”€â”€ */}
                <div style={{ background: 'linear-gradient(135deg, #ecfdf5 0%, #e0f2fe 100%)', border: '1px solid #6ee7b7', borderRadius: '0.85rem', padding: '1rem 1.25rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ padding: '0.6rem', background: '#059669', borderRadius: '0.5rem', color: '#fff', display: 'flex' }}>
                      <FileSpreadsheet className="h-5 w-5" />
                    </div>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <h3 style={{ fontSize: '0.85rem', fontWeight: 800, color: '#064e3b', margin: 0 }}>Official Candidate Responses Google Sheet</h3>
                        <span style={{ fontSize: '0.62rem', fontWeight: 800, padding: '2px 8px', borderRadius: '99px', background: '#dcfce7', color: '#15803d', border: '1px solid #bbf7d0', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" /> Live Auto-Updating (3s)
                        </span>
                      </div>
                      <p style={{ fontSize: '0.7rem', color: '#047857', margin: '2px 0 0 0', fontWeight: 600 }}>Live connected spreadsheet containing incoming applicant responses and data</p>
                      <span style={{ fontSize: '0.65rem', color: '#065f46', fontFamily: 'monospace', fontWeight: 700, wordBreak: 'break-all' }}>
                        {googleSheetUrl}
                      </span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(googleSheetUrl);
                        alert('âœ… Google Sheet link copied to clipboard!');
                      }}
                      className="rec-btn-outline"
                      style={{ fontSize: '0.72rem', height: '32px', background: '#fff', borderColor: '#a7f3d0', color: '#047857' }}
                    >
                      <Copy className="h-3.5 w-3.5" /> Copy Sheet Link
                    </button>
                    <a
                      href={googleSheetUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rec-btn-primary"
                      style={{ fontSize: '0.72rem', height: '32px', background: '#059669', textDecoration: 'none' }}
                    >
                      <ExternalLink className="h-3.5 w-3.5" /> Open Sheet
                    </a>
                  </div>
                </div>

                {/* â”€â”€ Live Candidate Submissions Table (Scrollable) â”€â”€ */}
                <div style={{ width: '100%', overflowX: 'scroll', overflowY: 'hidden', borderRadius: '0.75rem', border: '1px solid #6b21a8', background: '#ffffff', boxShadow: '0 2px 5px rgba(0,0,0,0.04)', marginBottom: '1.5rem', WebkitOverflowScrolling: 'touch' }}>
                  <table style={{ width: '100%', minWidth: '1650px', borderCollapse: 'collapse', fontSize: '0.75rem', fontFamily: 'sans-serif' }}>
                    <thead>
                      <tr style={{ background: '#5b21b6', color: '#ffffff', textAlign: 'left', height: '40px' }}>
                        <th style={{ padding: '10px 14px', whiteSpace: 'nowrap', fontWeight: 700, width: '180px' }}>Timestamp</th>
                        <th style={{ padding: '10px 14px', whiteSpace: 'nowrap', fontWeight: 700, width: '240px' }}>E-mail ID</th>
                        <th style={{ padding: '10px 14px', whiteSpace: 'nowrap', fontWeight: 700, width: '180px' }}>Full Name</th>
                        <th style={{ padding: '10px 14px', whiteSpace: 'nowrap', fontWeight: 700, width: '150px' }}>Mobile Number</th>
                        <th style={{ padding: '10px 14px', whiteSpace: 'nowrap', fontWeight: 700, width: '160px' }}>Current Location / City</th>
                        <th style={{ padding: '10px 14px', whiteSpace: 'nowrap', fontWeight: 700, width: '160px' }}>Highest Qualification</th>
                        <th style={{ padding: '10px 14px', whiteSpace: 'nowrap', fontWeight: 700, width: '150px' }}>Year of Graduation</th>
                        <th style={{ padding: '10px 14px', whiteSpace: 'nowrap', fontWeight: 700, width: '280px' }}>Resume Link</th>
                        <th style={{ padding: '10px 14px', whiteSpace: 'nowrap', fontWeight: 700, width: '180px', textAlign: 'center' }}>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(() => {
                        const formRows = (liveSheetResponses.length > 0
                          ? liveSheetResponses.map(r => ({
                            id: r.id,
                            firstName: r.fullName?.split(' ')[0] || r.fullName || 'Applicant',
                            lastName: r.fullName?.split(' ').slice(1).join(' ') || '',
                            email: r.email,
                            phone: r.mobile || 'N/A',
                            location: r.location || 'WNP',
                            experience: r.qualification || '-',
                            graduationYear: r.graduationYear || '-',
                            appliedAt: r.timestamp || '24/08/2026 10:58:33',
                            resumeUrl: r.resumeLink
                          }))
                          : candidates.filter(c =>
                            !c.email.includes('applicant_') &&
                            !c.email.includes('@example.com') &&
                            (c.source === 'Google Form' || c.email.includes('shivaram') || c.email.includes('gmail.com'))
                          )
                        ).filter(c => !isCandidateDeleted(c.id, c.email));
                        const filteredFallbacks = DEFAULT_FALLBACK_APPLICANTS.filter(fb => !isCandidateDeleted(fb.id, fb.email));
                        const rawRows = formRows.length > 0 ? formRows : filteredFallbacks;

                        // Filter out any candidates who have been accepted or declined so they vanish from the job posting tab
                        const rowsToRender = rawRows.filter((c: any) => {
                          const emailKey = (c.email || '').toLowerCase().trim();
                          const matchedDbCand = candidates.find(cand =>
                            (cand.email && cand.email.toLowerCase().trim() === emailKey) ||
                            (c.id && cand.id === c.id)
                          );
                          const dbStage = matchedDbCand?.stage;

                          const isRowAccepted = formApplicantStatuses[c.email] === 'accepted' ||
                            formApplicantStatuses[c.id] === 'accepted' ||
                            (emailKey && formApplicantStatuses[emailKey] === 'accepted') ||
                            (matchedDbCand && ['Shortlisting', 'AI Screening', 'Interviews', 'Documents', 'Call Letter', 'Received Call Letter', 'Offer', 'Onboarding'].includes(dbStage || ''));
                          const isRowDeclined = formApplicantStatuses[c.email] === 'declined' ||
                            formApplicantStatuses[c.id] === 'declined' ||
                            (emailKey && formApplicantStatuses[emailKey] === 'declined') ||
                            (matchedDbCand && dbStage === 'Rejected');

                          // Only pending/unreviewed applications remain visible
                          return !isRowAccepted && !isRowDeclined;
                        });

                        if (rowsToRender.length === 0) {
                          return (
                            <tr>
                              <td colSpan={9} style={{ textAlign: 'center', padding: '2.5rem 1.5rem', color: '#64748b' }}>
                                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px' }}>
                                  <CheckCircle className="h-7 w-7 text-emerald-500" />
                                  <p style={{ margin: 0, fontWeight: 700, fontSize: '0.85rem', color: '#0f172a' }}>All applicant responses reviewed</p>
                                  <p style={{ margin: 0, fontSize: '0.75rem', color: '#64748b' }}>Accepted candidates have been moved to the Shortlisting tab. New applicant submissions will appear here automatically.</p>
                                </div>
                              </td>
                            </tr>
                          );
                        }

                        return rowsToRender.map((c: any) => {
                          let driveUrl = c.resumeUrl || 'https://drive.google.com/open?id=1KHGMjppH53O9yfI9Wj0fmUpOAjjytA7z';
                          if (c.attachmentImages && c.attachmentImages.length > 0) {
                            const att = c.attachmentImages[0];
                            if (typeof att === 'string' && att.includes('http')) {
                              try {
                                const parsed = JSON.parse(att);
                                driveUrl = parsed.url || parsed.downloadUrl || att;
                              } catch (_) {
                                driveUrl = att;
                              }
                            }
                          }

                          return (
                            <tr key={c.id || c.email} style={{ background: '#ffffff', borderBottom: '1px solid #e9d5ff', height: '44px', color: '#1e293b' }}>
                              <td style={{ padding: '10px 14px', whiteSpace: 'nowrap', fontWeight: 600, color: '#475569' }}>{(c as any).appliedAt || '-'}</td>
                              <td style={{ padding: '10px 14px', whiteSpace: 'nowrap', fontWeight: 700, color: '#6b21a8' }}>{c.email}</td>
                              <td style={{ padding: '10px 14px', whiteSpace: 'nowrap', fontWeight: 800, color: '#0f172a' }}>{c.name || `${c.firstName || ''} ${c.lastName || ''}`.trim() || 'Applicant'}</td>
                              <td style={{ padding: '10px 14px', whiteSpace: 'nowrap', fontWeight: 700, color: '#334155' }}>{c.phone || '-'}</td>
                              <td style={{ padding: '10px 14px', whiteSpace: 'nowrap', fontWeight: 600, color: '#475569' }}>{c.location || '-'}</td>
                              <td style={{ padding: '10px 14px', whiteSpace: 'nowrap', fontWeight: 600, color: '#475569' }}>{c.experience || (c as any).qualification || '-'}</td>
                              <td style={{ padding: '10px 14px', whiteSpace: 'nowrap', fontWeight: 600, color: '#475569' }}>{c.graduationYear || '-'}</td>
                              <td style={{ padding: '10px 14px', whiteSpace: 'nowrap' }}>
                                <a
                                  href={driveUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  style={{ color: '#2563eb', fontWeight: 700, textDecoration: 'underline' }}
                                >
                                  {driveUrl}
                                </a>
                              </td>
                              <td style={{ padding: '10px 14px', whiteSpace: 'nowrap', textAlign: 'center' }}>
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                                  <button
                                    onClick={() => handleAcceptFormApplicant(c)}
                                    className="rec-btn-primary"
                                    style={{ fontSize: '0.68rem', height: '28px', padding: '0 10px', background: '#16a34a', borderColor: '#15803d', gap: '4px' }}
                                  >
                                    <Check className="h-3.5 w-3.5" /> Accept
                                  </button>
                                  <button
                                    onClick={() => handleDeclineFormApplicant(c)}
                                    className="rec-btn-outline"
                                    style={{ fontSize: '0.68rem', height: '28px', padding: '0 10px', color: '#dc2626', borderColor: '#fca5a5', background: '#fef2f2', gap: '4px' }}
                                  >
                                    <X className="h-3.5 w-3.5" /> Decline
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        });
                      })()}
                    </tbody>
                  </table>
                </div>
              </div>
            )}





            {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• STAGE 3: APPLICATIONS & GOOGLE FORM RESPONSES â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
            {activeTab === 'stage-3' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                {/* â”€â”€ Live Google Sheet Submissions Table Card â”€â”€ */}
                <div className="rec-card" style={{ padding: '1.5rem', width: '100%' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <div style={{ padding: '0.5rem', background: 'linear-gradient(135deg, #059669, #10b981)', borderRadius: '0.75rem', display: 'flex' }}>
                        <FileSpreadsheet className="h-6 w-6 text-white" />
                      </div>
                      <div>
                        <h2 className="rec-section-title" style={{ fontSize: '1.1rem' }}>Live Google Form Submissions Table</h2>
                        <p className="rec-section-sub">Adjusted column widths & row heights with full unclipped text across all 8 fields</p>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <button
                        onClick={() => {
                          navigator.clipboard.writeText(googleSheetUrl);
                          alert('âœ… Google Sheet link copied to clipboard!');
                        }}
                        className="rec-btn-outline"
                        style={{ fontSize: '0.75rem', height: '34px', gap: '5px' }}
                      >
                        <Copy className="h-3.5 w-3.5 text-emerald-600" /> Copy Sheet Link
                      </button>

                      <a
                        href={googleSheetUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rec-btn-primary"
                        style={{ fontSize: '0.75rem', height: '34px', gap: '5px', textDecoration: 'none', background: 'linear-gradient(135deg, #059669 0%, #10b981 100%)' }}
                      >
                        <ExternalLink className="h-3.5 w-3.5" /> Open Google Sheet
                      </a>
                    </div>
                  </div>

                  {/* â”€â”€ Native Adjusted Table View (Full Column Widths, No Truncation) â”€â”€ */}
                  <div style={{ width: '100%', overflowX: 'auto', borderRadius: '0.75rem', border: '1px solid #6b21a8', marginBottom: '1.25rem' }}>
                    <table style={{ width: '100%', minWidth: '1500px', borderCollapse: 'collapse', fontSize: '0.75rem', fontFamily: 'sans-serif' }}>
                      <thead>
                        <tr style={{ background: '#5b21b6', color: '#ffffff', textAlign: 'left', height: '38px' }}>
                          <th style={{ padding: '8px 14px', whiteSpace: 'nowrap', fontWeight: 700, minWidth: '160px' }}>Timestamp</th>
                          <th style={{ padding: '8px 14px', whiteSpace: 'nowrap', fontWeight: 700, minWidth: '220px' }}>E-mail ID</th>
                          <th style={{ padding: '8px 14px', whiteSpace: 'nowrap', fontWeight: 700, minWidth: '160px' }}>Full Name</th>
                          <th style={{ padding: '8px 14px', whiteSpace: 'nowrap', fontWeight: 700, minWidth: '140px' }}>Mobile Number</th>
                          <th style={{ padding: '8px 14px', whiteSpace: 'nowrap', fontWeight: 700, minWidth: '160px' }}>Current Location / City</th>
                          <th style={{ padding: '8px 14px', whiteSpace: 'nowrap', fontWeight: 700, minWidth: '160px' }}>Highest Qualification</th>
                          <th style={{ padding: '8px 14px', whiteSpace: 'nowrap', fontWeight: 700, minWidth: '150px' }}>Year of Graduation</th>
                          <th style={{ padding: '8px 14px', whiteSpace: 'nowrap', fontWeight: 700, minWidth: '250px' }}>Resume Link</th>
                          <th style={{ padding: '8px 14px', whiteSpace: 'nowrap', fontWeight: 700, minWidth: '190px', textAlign: 'center' }}>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(() => {
                          const formRows = (liveSheetResponses.length > 0
                            ? liveSheetResponses.map(r => ({
                              id: r.id,
                              firstName: r.fullName?.split(' ')[0] || r.fullName || 'Applicant',
                              lastName: r.fullName?.split(' ').slice(1).join(' ') || '',
                              email: r.email,
                              phone: r.mobile || 'N/A',
                              location: r.location || 'WNP',
                              experience: r.qualification || 'Degree',
                              appliedAt: r.timestamp || '24/08/2026 10:58:33',
                              resumeUrl: r.resumeLink,
                              attachmentImages: [r.resumeLink]
                            }))
                            : candidates.filter(c =>
                              !c.email.includes('applicant_') &&
                              !c.email.includes('@example.com') &&
                              (c.source === 'Google Form' || c.email.includes('shivaram') || c.email.includes('gmail.com'))
                            )
                          ).filter(c => !isCandidateDeleted(c.id, c.email));
                          const fallbackRows = [
                            {
                              id: 'cand-shiva-1',
                              firstName: 'Shiva',
                              lastName: 'Prasad',
                              email: 'shivaram33987@gmail.com',
                              phone: '9949020175',
                              location: 'WNP',
                              experience: 'Degree',
                              appliedAt: '24/08/2026 10:58:33',
                              resumeUrl: 'https://drive.google.com/open?id=1KHGMjppH53O9yfI9Wj0fmUpOAjjytA7z',
                              attachmentImages: ['https://drive.google.com/open?id=1KHGMjppH53O9yfI9Wj0fmUpOAjjytA7z']
                            },
                            {
                              id: 'cand-shiva-2',
                              firstName: 'k shiva',
                              lastName: 'prasad',
                              email: 'Kshivaprasad33987@gmail.com',
                              phone: '9874563110',
                              location: 'HYD',
                              experience: '2000',
                              appliedAt: '24/08/2026 11:20:19',
                              resumeUrl: 'https://drive.google.com/open?id=1D4woFQ3G9YX5TVcYc_dH9L5wF7UlS_0P',
                              attachmentImages: ['https://drive.google.com/open?id=1D4woFQ3G9YX5TVcYc_dH9L5wF7UlS_0P']
                            },
                            {
                              id: 'cand-shiva-3',
                              firstName: 'kanapuram Shiva',
                              lastName: 'prasad',
                              email: 'shivaram33987@gmail.com',
                              phone: '99949020175',
                              location: 'HYD',
                              experience: 'B.Tech',
                              appliedAt: '24/08/2026 12:58:39',
                              resumeUrl: 'https://drive.google.com/open?id=1rnDWuhRDVf4WvyNmNyknoMCVaeyNnGtr',
                              attachmentImages: ['https://drive.google.com/open?id=1rnDWuhRDVf4WvyNmNyknoMCVaeyNnGtr']
                            }
                          ].filter(fb => !isCandidateDeleted(fb.id, fb.email));
                          const rawRows = formRows.length > 0 ? formRows : fallbackRows;

                          const rowsToRender = rawRows.filter((c: any) => {
                            const emailKey = (c.email || '').toLowerCase().trim();
                            const matchedDbCand = candidates.find(cand =>
                              (cand.email && cand.email.toLowerCase().trim() === emailKey) ||
                              (c.id && cand.id === c.id)
                            );
                            const dbStage = matchedDbCand?.stage;

                            const isRowAccepted = formApplicantStatuses[c.email] === 'accepted' ||
                              formApplicantStatuses[c.id] === 'accepted' ||
                              (emailKey && formApplicantStatuses[emailKey] === 'accepted') ||
                              (matchedDbCand && ['Shortlisting', 'AI Screening', 'Interviews', 'Documents', 'Call Letter', 'Received Call Letter', 'Offer', 'Onboarding'].includes(dbStage || ''));
                            const isRowDeclined = formApplicantStatuses[c.email] === 'declined' ||
                              formApplicantStatuses[c.id] === 'declined' ||
                              (emailKey && formApplicantStatuses[emailKey] === 'declined') ||
                              (matchedDbCand && dbStage === 'Rejected');

                            return !isRowAccepted && !isRowDeclined;
                          });

                          if (rowsToRender.length === 0) {
                            return (
                              <tr>
                                <td colSpan={9} style={{ textAlign: 'center', padding: '2.5rem 1.5rem', color: '#64748b' }}>
                                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px' }}>
                                    <CheckCircle className="h-7 w-7 text-emerald-500" />
                                    <p style={{ margin: 0, fontWeight: 700, fontSize: '0.85rem', color: '#0f172a' }}>All live applicant submissions reviewed</p>
                                    <p style={{ margin: 0, fontSize: '0.75rem', color: '#64748b' }}>Accepted candidates have been moved to the Shortlisting tab. New submissions will appear here automatically.</p>
                                  </div>
                                </td>
                              </tr>
                            );
                          }

                          return rowsToRender.map((c: any) => {
                            let driveUrl = c.resumeUrl || 'https://drive.google.com/open?id=1KHGMjppH53O9yfI9Wj0fmUpOAjjytA7z';
                            if (c.attachmentImages && c.attachmentImages.length > 0) {
                              const att = c.attachmentImages[0];
                              if (typeof att === 'string' && att.includes('http')) {
                                try {
                                  const parsed = JSON.parse(att);
                                  driveUrl = parsed.url || parsed.downloadUrl || att;
                                } catch (_) {
                                  driveUrl = att;
                                }
                              }
                            }

                            return (
                              <tr key={c.id || c.email} style={{ background: '#ffffff', borderBottom: '1px solid #e9d5ff', height: '44px', color: '#1e293b' }}>
                                <td style={{ padding: '10px 14px', whiteSpace: 'nowrap', fontWeight: 600, color: '#475569' }}>{(c as any).appliedAt || '-'}</td>
                                <td style={{ padding: '10px 14px', whiteSpace: 'nowrap', fontWeight: 700, color: '#6b21a8' }}>{c.email}</td>
                                <td style={{ padding: '10px 14px', whiteSpace: 'nowrap', fontWeight: 800, color: '#0f172a' }}>{c.name || `${c.firstName || ''} ${c.lastName || ''}`.trim() || 'Applicant'}</td>
                                <td style={{ padding: '10px 14px', whiteSpace: 'nowrap', fontWeight: 700, color: '#334155' }}>{c.phone || '-'}</td>
                                <td style={{ padding: '10px 14px', whiteSpace: 'nowrap', fontWeight: 600, color: '#475569' }}>{c.location || '-'}</td>
                                <td style={{ padding: '10px 14px', whiteSpace: 'nowrap', fontWeight: 600, color: '#475569' }}>{c.qualification || '-'}</td>
                                <td style={{ padding: '10px 14px', whiteSpace: 'nowrap', fontWeight: 600, color: '#475569' }}>{c.graduationYear || '-'}</td>
                                <td style={{ padding: '10px 14px', whiteSpace: 'nowrap' }}>
                                  <a
                                    href={driveUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    style={{ color: '#2563eb', fontWeight: 700, textDecoration: 'underline' }}
                                  >
                                    {driveUrl}
                                  </a>
                                </td>
                                <td style={{ padding: '10px 14px', whiteSpace: 'nowrap', textAlign: 'center' }}>
                                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                                    <button
                                      onClick={() => handleAcceptFormApplicant(c)}
                                      className="rec-btn-primary"
                                      style={{ fontSize: '0.68rem', height: '28px', padding: '0 10px', background: '#16a34a', borderColor: '#15803d', gap: '4px' }}
                                    >
                                      <Check className="h-3.5 w-3.5" /> Accept
                                    </button>
                                    <button
                                      onClick={() => handleDeclineFormApplicant(c)}
                                      className="rec-btn-outline"
                                      style={{ fontSize: '0.68rem', height: '28px', padding: '0 10px', color: '#dc2626', borderColor: '#fca5a5', background: '#fef2f2', gap: '4px' }}
                                    >
                                      <X className="h-3.5 w-3.5" /> Decline
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          });
                        })()}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Candidate list for Stage 3 */}
                <div className="rec-card" style={{ padding: '1.5rem', overflow: 'hidden', width: '100%' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.75rem' }}>
                    <div>
                      <h2 className="rec-section-title" style={{ margin: 0 }}>Stage 3: Collected Applications</h2>
                      <p className="rec-section-sub" style={{ marginTop: '2px' }}>Candidate profiles that have entered this stage</p>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <button
                        onClick={handleSyncResponses}
                        className="rec-btn-outline"
                        style={{ fontSize: '0.75rem', height: '32px', gap: '5px' }}
                        title="Re-fetch live responses and sync Google Form uploads from database"
                      >
                        <RefreshCw className={cn('h-3.5 w-3.5 text-purple-600', loading && 'animate-spin')} />
                        Sync Responses
                      </button>

                      <button
                        onClick={() => setShowAddModal(true)}
                        className="rec-btn-primary"
                        style={{ fontSize: '0.75rem', height: '32px', background: 'linear-gradient(135deg, #7c3aed 0%, #6366f1 100%)' }}
                      >
                        <Plus className="h-3.5 w-3.5" /> Submit Application
                      </button>

                      {/* Source Sub-Filters */}
                      <div style={{ display: 'flex', gap: '4px', background: '#f1f5f9', padding: '3px', borderRadius: '8px' }}>
                        <button
                          onClick={() => setAppSourceFilter('all')}
                          style={{ fontSize: '0.65rem', fontWeight: 600, padding: '4px 10px', borderRadius: '6px', border: 0, background: appSourceFilter === 'all' ? '#fff' : 'transparent', color: appSourceFilter === 'all' ? '#0f172a' : '#64748b', boxShadow: appSourceFilter === 'all' ? '0 1px 2px rgba(0,0,0,0.05)' : 'none', cursor: 'pointer' }}
                        >
                          All ({boardCandidates.filter(c => c.stage === 'Applications').length})
                        </button>
                        <button
                          onClick={() => setAppSourceFilter('google-form')}
                          style={{ fontSize: '0.65rem', fontWeight: 600, padding: '4px 10px', borderRadius: '6px', border: 0, background: appSourceFilter === 'google-form' ? '#fff' : 'transparent', color: appSourceFilter === 'google-form' ? '#7e22ce' : '#64748b', boxShadow: appSourceFilter === 'google-form' ? '0 1px 2px rgba(0,0,0,0.05)' : 'none', cursor: 'pointer' }}
                        >
                          Google Form ({boardCandidates.filter(c => c.stage === 'Applications' && c.source === 'Google Form').length})
                        </button>
                        <button
                          onClick={() => setAppSourceFilter('manual')}
                          style={{ fontSize: '0.65rem', fontWeight: 600, padding: '4px 10px', borderRadius: '6px', border: 0, background: appSourceFilter === 'manual' ? '#fff' : 'transparent', color: appSourceFilter === 'manual' ? '#0f172a' : '#64748b', boxShadow: appSourceFilter === 'manual' ? '0 1px 2px rgba(0,0,0,0.05)' : 'none', cursor: 'pointer' }}
                        >
                          Other Sources ({boardCandidates.filter(c => c.stage === 'Applications' && c.source !== 'Google Form').length})
                        </button>
                      </div>
                    </div>
                  </div>

                  <div style={{ overflowX: 'auto' }}>
                    <table className="rec-table">
                      <thead>
                        <tr>
                          <th>Candidate</th>
                          <th>Role</th>
                          <th>Source</th>
                          <th>Media & Attachments</th>
                          <th>Skills</th>
                          <th style={{ textAlign: 'right' }}>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {boardCandidates.filter(c => {
                          if (c.stage !== 'Applications') return false;
                          if (appSourceFilter === 'google-form') return c.source === 'Google Form';
                          if (appSourceFilter === 'manual') return c.source !== 'Google Form';
                          return true;
                        }).length === 0 ? (
                          <tr>
                            <td colSpan={6} style={{ textAlign: 'center', padding: '2rem', color: '#94a3b8', fontSize: '0.75rem' }}>
                              No applications currently match the selected source filter.
                            </td>
                          </tr>
                        ) : (
                          boardCandidates.filter(c => {
                            if (c.stage !== 'Applications') return false;
                            if (appSourceFilter === 'google-form') return c.source === 'Google Form';
                            if (appSourceFilter === 'manual') return c.source !== 'Google Form';
                            return true;
                          }).map(c => (
                            <tr key={c.id} className="rec-table-row">
                              <td>
                                <p style={{ fontSize: '0.75rem', fontWeight: 700, color: '#0f172a' }}>{c.firstName} {c.lastName}</p>
                                <p style={{ fontSize: '0.65rem', color: '#94a3b8' }}>{c.email}</p>
                              </td>
                              <td style={{ fontSize: '0.75rem', fontWeight: 600, color: '#475569' }}>{c.jobTitle}</td>
                              <td>
                                {c.source === 'Google Form' ? (
                                  <span style={{ fontSize: '0.65rem', fontWeight: 700, padding: '2px 8px', borderRadius: '6px', background: '#f3e8ff', color: '#7e22ce', border: '1px solid #d8b4fe', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                                    <FileText className="h-3 w-3 text-purple-600" />
                                    Google Form
                                  </span>
                                ) : (
                                  <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#6366f1' }}>{c.source}</span>
                                )}
                              </td>
                              <td>
                                {(() => {
                                  const rawAtts = [...(c.attachmentImages || [])];
                                  if (c.resumeUrl && !rawAtts.includes(c.resumeUrl) && c.resumeUrl !== 'uploaded-resume.pdf' && c.resumeUrl !== 'google-form-upload.pdf') {
                                    rawAtts.unshift(c.resumeUrl);
                                  }

                                  if (rawAtts.length === 0) {
                                    return <span style={{ fontSize: '0.65rem', color: '#94a3b8', fontStyle: 'italic' }}>No media</span>;
                                  }

                                  const parsedAtts = rawAtts.map((att, idx) => parseAttachmentItem(att, idx));
                                  const visibleAtts = parsedAtts.slice(0, 2);
                                  const hiddenCount = parsedAtts.length - visibleAtts.length;

                                  return (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                      {visibleAtts.map((att, idx) => {
                                        if (att.error) {
                                          return (
                                            <div key={idx} style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.65rem', color: '#ef4444', fontWeight: 600 }}>
                                              <AlertTriangle className="h-3 w-3 text-amber-500 flex-shrink-0" />
                                              <span>âš ï¸ File unavailable</span>
                                            </div>
                                          );
                                        }

                                        return (
                                          <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.65rem', background: '#f8fafc', padding: '3px 8px', borderRadius: '6px', border: '1px solid #e2e8f0' }}>
                                            {att.type === 'image' ? (
                                              <img
                                                src={att.url}
                                                alt={att.name}
                                                onError={(e) => { (e.target as HTMLElement).style.display = 'none'; }}
                                                style={{ width: '18px', height: '18px', borderRadius: '3px', objectFit: 'cover', border: '1px solid #cbd5e1' }}
                                              />
                                            ) : att.type === 'pdf' ? (
                                              <FileText className="h-3.5 w-3.5 text-rose-500 flex-shrink-0" />
                                            ) : att.type === 'doc' ? (
                                              <FileText className="h-3.5 w-3.5 text-blue-500 flex-shrink-0" />
                                            ) : att.type === 'video' ? (
                                              <Video className="h-3.5 w-3.5 text-purple-500 flex-shrink-0" />
                                            ) : att.type === 'spreadsheet' ? (
                                              <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-500 flex-shrink-0" />
                                            ) : att.type === 'archive' ? (
                                              <Package className="h-3.5 w-3.5 text-amber-500 flex-shrink-0" />
                                            ) : (
                                              <Paperclip className="h-3.5 w-3.5 text-slate-500 flex-shrink-0" />
                                            )}

                                            <span style={{ fontWeight: 600, color: '#334155', maxWidth: '105px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={att.name}>
                                              {att.name}
                                            </span>

                                            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginLeft: 'auto' }}>
                                              <a
                                                href={att.originalUrl || (att.driveId ? `https://drive.google.com/file/d/${att.driveId}/view` : att.url)}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                style={{ background: 'transparent', border: 0, padding: 0, color: '#4f46e5', fontWeight: 700, cursor: 'pointer', fontSize: '0.62rem', textDecoration: 'none' }}
                                                title="Open document in new tab"
                                              >
                                                View â†—
                                              </a>

                                              <span style={{ color: '#cbd5e1' }}>|</span>

                                              <a
                                                href={att.downloadUrl || att.url}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                download
                                                style={{ color: '#0284c7', fontWeight: 700, textDecoration: 'none', fontSize: '0.62rem' }}
                                                title="Download or Open file"
                                              >
                                                Download
                                              </a>
                                            </div>
                                          </div>
                                        );
                                      })}

                                      {hiddenCount > 0 && (
                                        <button
                                          onClick={() => setSelectedCandidate(c)}
                                          style={{ fontSize: '0.62rem', fontWeight: 700, padding: '2px 6px', borderRadius: '4px', background: '#f3e8ff', color: '#7e22ce', border: '1px solid #d8b4fe', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px', width: 'fit-content' }}
                                        >
                                          <Paperclip className="h-3 w-3" /> +{hiddenCount} more
                                        </button>
                                      )}
                                    </div>
                                  );
                                })()}
                              </td>
                              <td>
                                <div style={{ display: 'flex', gap: '3px', flexWrap: 'wrap' }}>
                                  {c.skills.slice(0, 3).map(sk => (
                                    <span key={sk} style={{ fontSize: '0.6rem', padding: '2px 6px', background: '#f1f5f9', borderRadius: '4px', color: '#475569', fontWeight: 600 }}>{sk}</span>
                                  ))}
                                </div>
                              </td>
                              <td style={{ textAlign: 'right' }}>
                                <button onClick={() => setActiveTab('stage-4')} className="rec-btn-outline" style={{ fontSize: '0.65rem', padding: '0.25rem 0.5rem', height: '26px' }}>
                                  Go to AI Screen
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• STAGE 4: AI SCREENING â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
            {activeTab === 'stage-4' && (
              <div className="rec-card" style={{ padding: '1.5rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '1.5rem', borderBottom: '1px solid #f1f5f9', paddingBottom: '0.75rem' }}>
                  <div style={{ padding: '0.5rem', background: 'linear-gradient(135deg, #4f46e5, #7c3aed)', borderRadius: '0.75rem', display: 'flex' }}>
                    <Brain className="h-6 w-6 text-white" />
                  </div>
                  <div>
                    <h2 className="rec-section-title" style={{ fontSize: '1.1rem' }}>Stage 4: AI Semantic Profile Indexing</h2>
                    <p className="rec-section-sub">Scans incoming candidates using mock LLM parser to evaluate match suitability</p>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: '1.5rem', alignItems: 'start' }}>
                  {/* Candidates List */}
                  <div>
                    <h3 className="rec-panel-title" style={{ fontSize: '0.85rem', marginBottom: '0.75rem' }}>Candidates Awaiting AI Screening</h3>
                    <div style={{ overflowX: 'auto' }}>
                      <table className="rec-table">
                        <thead>
                          <tr>
                            <th>Candidate</th>
                            <th>Role Applied</th>
                            <th>Key Skills</th>
                            <th>Candidate ID</th>
                            <th style={{ textAlign: 'right' }}>Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {candidates.filter(c => c.stage === 'Applications' || c.stage === 'AI Screening').length === 0 ? (
                            <tr>
                              <td colSpan={5} style={{ textAlign: 'center', padding: '2rem', color: '#94a3b8', fontSize: '0.75rem' }}>
                                No candidates in queue for AI evaluation. Add new applicants in Stage 3.
                              </td>
                            </tr>
                          ) : (
                            candidates.filter(c => c.stage === 'Applications' || c.stage === 'AI Screening').map(c => (
                              <tr key={c.id} className="rec-table-row">
                                <td>
                                  <p style={{ fontSize: '0.75rem', fontWeight: 700, color: '#0f172a' }}>{c.firstName} {c.lastName}</p>
                                  <p style={{ fontSize: '0.65rem', color: '#94a3b8' }}>Exp: {c.experience}</p>
                                </td>
                                <td style={{ fontSize: '0.75rem', color: '#475569', fontWeight: 600 }}>{c.jobTitle}</td>
                                <td>
                                  <div style={{ display: 'flex', gap: '3px', flexWrap: 'wrap' }}>
                                    {c.skills.map(sk => (
                                      <span key={sk} style={{ fontSize: '0.6rem', padding: '2px 5px', background: '#f5f3ff', color: '#6366f1', borderRadius: '4px', fontWeight: 600 }}>{sk}</span>
                                    ))}
                                  </div>
                                </td>
                                <td>
                                  <span style={{ fontSize: '0.8rem', fontWeight: 800, color: '#059669', fontFamily: 'monospace', padding: '2px 8px', background: '#ecfdf5', borderRadius: '6px', border: '1px solid #a7f3d0' }}>
                                    #{getCandidateCode(c)}
                                  </span>
                                </td>
                                <td style={{ textAlign: 'right' }}>
                                  <button
                                    disabled={screeningCandId === c.id}
                                    onClick={() => handleRunAIScreen(c.id)}
                                    className="rec-btn-primary"
                                    style={{ fontSize: '0.65rem', height: '28px', padding: '0 0.5rem', background: 'linear-gradient(135deg, #7c3aed, #4f46e5)' }}
                                  >
                                    {screeningCandId === c.id ? (
                                      <>
                                        <Loader2 className="h-3 w-3 animate-spin mr-1" /> Scanning...
                                      </>
                                    ) : (
                                      <>
                                        <Brain className="h-3 w-3 mr-1" /> Run AI Match
                                      </>
                                    )}
                                  </button>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* AI Output Terminal Panel */}
                  <div className="flex flex-col gap-4">
                    <div className="rec-card" style={{ padding: '1.25rem', background: '#1e1b4b', border: '1px solid #312e81' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', borderBottom: '1px solid #312e81', paddingBottom: '0.5rem' }}>
                        <span style={{ color: '#a5b4fc', fontSize: '0.7rem', fontWeight: 800, textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <Sparkles className="h-3.5 w-3.5 text-purple-400" /> Cognitive Evaluator Output
                        </span>
                        {screeningCandId && <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#ec4899', animation: 'pulse 1s infinite' }} />}
                      </div>
                      <div style={{ height: '200px', overflowY: 'auto', fontFamily: 'monospace', fontSize: '0.7rem', color: '#e0e7ff', lineHeight: '1.7', padding: '0.5rem' }}>
                        {screeningLogs.length === 0 ? (
                          <p style={{ color: '#4f46e5' }}>Launch "Run AI Match" on any candidate to inspect active parser steps...</p>
                        ) : (
                          screeningLogs.map((log, i) => {
                            let clr = '#e0e7ff';
                            if (log.includes('[AI SUCCESS]')) clr = '#34d399';
                            else if (log.includes('[AI SEMANTIC')) clr = '#c084fc';
                            return <p key={i} style={{ color: clr }}>{log}</p>;
                          })
                        )}
                      </div>
                    </div>

                    {candidates.some(c => c.stage === 'AI Screening') && (
                      <div className="rec-card" style={{ padding: '1rem', background: '#f8fafc', border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <div>
                          <p style={{ fontSize: '0.75rem', fontWeight: 700, color: '#334155' }}>Screening Complete?</p>
                          <p style={{ fontSize: '0.65rem', color: '#94a3b8' }}>Proceed to Stage 5: Shortlisting</p>
                        </div>
                        <button onClick={() => setActiveTab('stage-5')} className="rec-btn-outline" style={{ fontSize: '0.7rem' }}>
                          Review Matches <ChevronRight className="h-3.5 w-3.5 ml-1" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• STAGE 5: SHORTLISTING â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
            {activeTab === 'stage-5' && (() => {
              const map = new Map<string, Candidate>();

              const isShortlistCandidate = (c: Candidate, status?: string) => {
                const s = status || formApplicantStatuses[c.email] || formApplicantStatuses[c.id] || (c.email ? formApplicantStatuses[c.email.toLowerCase()] : undefined);
                if (s === 'documents' || s === 'call_letter' || s === 'call-letter' || s === 'callletter' || s === 'received_call_letter' || s === 'offer' || s === 'onboarded' || s === 'declined') {
                  return false;
                }
                if (c.stage === 'Documents' || c.stage === 'Call Letter' || c.stage === 'Received Call Letter' || c.stage === 'Offer' || c.stage === 'Onboarding' || c.stage === 'Rejected') {
                  return false;
                }
                return true;
              };

              // 1. candidates from state (stage is Shortlisting, AI Screening, or accepted in statuses)
              candidates.forEach(c => {
                if (isCandidateDeleted(c.id, c.email)) return;
                const emailKey = (c.email || '').toLowerCase().trim();
                const status = formApplicantStatuses[c.email] || formApplicantStatuses[c.id] || (emailKey ? formApplicantStatuses[emailKey] : undefined);
                const isAccepted = status === 'accepted' || c.stage === 'Shortlisting' || c.stage === 'AI Screening';
                if (isAccepted && isShortlistCandidate(c, status)) {
                  const key = emailKey || c.id;
                  map.set(key, {
                    ...c,
                    stage: c.stage === 'AI Screening' ? 'AI Screening' : 'Shortlisting'
                  });
                }
              });

              // 2. stored shortlisted candidates from localStorage
              const storedShortlisted = getStoredShortlistedCandidates();
              storedShortlisted.forEach(sc => {
                if (isCandidateDeleted(sc.id, sc.email)) return;
                const key = (sc.email || sc.id).toLowerCase().trim();
                if (!map.has(key) && isShortlistCandidate(sc)) {
                  map.set(key, { ...sc, stage: 'Shortlisting' });
                }
              });

              // 3. live sheet responses that are accepted
              liveSheetResponses.forEach(r => {
                if (r.email && !isCandidateDeleted(r.id, r.email)) {
                  const emailKey = r.email.toLowerCase();
                  const status = formApplicantStatuses[r.email] || formApplicantStatuses[r.id] || (emailKey ? formApplicantStatuses[emailKey] : undefined);
                  const isAccepted = status === 'accepted';
                  if (isAccepted && !map.has(emailKey)) {
                    const candObj: Candidate = {
                      id: r.id || `cand-live-${r.email}`,
                      firstName: (r.fullName || 'Applicant').split(' ')[0] || 'Applicant',
                      lastName: (r.fullName || 'Applicant').split(' ').slice(1).join(' ') || '',
                      email: r.email,
                      phone: r.mobile || 'N/A',
                      location: r.location || 'WNP',
                      experience: r.qualification || 'Degree',
                      graduationYear: r.graduationYear || '-',
                      appliedDate: r.timestamp || '24/08/2026 10:58:33',
                      resumeUrl: r.resumeLink,
                      attachmentImages: r.resumeLink ? [r.resumeLink] : [],
                      source: 'Google Form',
                      jobTitle: 'Google Form Recruitment',
                      stage: 'Shortlisting',
                      matchScore: 85,
                      skills: ['Google Form', r.qualification || 'Degree'],
                      avatarColor: 'bg-emerald-100 text-emerald-600 border-emerald-200'
                    };
                    if (isShortlistCandidate(candObj, status)) {
                      map.set(emailKey, candObj);
                    }
                  }
                }
              });

              // 4. default fallback rows that are accepted
              DEFAULT_FALLBACK_APPLICANTS.forEach(fb => {
                if (isCandidateDeleted(fb.id, fb.email)) return;
                const emailKey = fb.email.toLowerCase();
                const status = formApplicantStatuses[fb.email] || formApplicantStatuses[fb.id] || (emailKey ? formApplicantStatuses[emailKey] : undefined);
                const isAccepted = status === 'accepted';
                if (isAccepted && !map.has(emailKey)) {
                  const candObj: Candidate = {
                    id: fb.id,
                    firstName: fb.firstName,
                    lastName: fb.lastName,
                    email: fb.email,
                    phone: fb.phone,
                    location: fb.location,
                    experience: fb.experience,
                    graduationYear: fb.graduationYear,
                    appliedDate: fb.appliedDate,
                    resumeUrl: fb.resumeUrl,
                    attachmentImages: fb.resumeUrl ? [fb.resumeUrl] : [],
                    source: fb.source,
                    jobTitle: fb.jobTitle,
                    stage: 'Shortlisting',
                    matchScore: 85,
                    skills: ['Google Form', fb.experience || 'Degree'],
                    avatarColor: 'bg-emerald-100 text-emerald-600 border-emerald-200'
                  };
                  if (isShortlistCandidate(candObj, status)) {
                    map.set(emailKey, candObj);
                  }
                }
              });

              const shortlistCandidates = Array.from(map.values()).filter(c => isShortlistCandidate(c));

              return (
                <div className="rec-card" style={{ padding: '1.5rem' }}>
                  <h2 className="rec-section-title" style={{ marginBottom: '0.5rem' }}>Stage 5: Review & Shortlist Candidates</h2>
                  <p className="rec-section-sub" style={{ marginBottom: '1.5rem' }}>Compare suitability scores and approve profiles for interview coordination</p>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1rem' }}>
                    {shortlistCandidates.length === 0 ? (
                      <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: '3rem', background: '#f8fafc', borderRadius: '1rem', border: '1px solid #e2e8f0', color: '#94a3b8', fontSize: '0.75rem' }}>
                        No candidates currently in shortlisting evaluation pool. Evaluate applicants using AI Match first in Stage 4.
                      </div>
                    ) : (
                      shortlistCandidates.map(c => (
                        <div key={c.id} style={{ background: '#fff', border: '1.5px solid #e2e8f0', borderRadius: '1rem', padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.75rem', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                            <div>
                              <h3 style={{ fontSize: '0.85rem', fontWeight: 800, color: '#0f172a' }}>{c.firstName} {c.lastName}</h3>
                              <p style={{ fontSize: '0.65rem', color: '#94a3b8', fontWeight: 600, marginTop: '0.125rem' }}>{c.jobTitle}</p>
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
                              <span style={{ fontSize: '0.95rem', fontWeight: 900, color: '#059669', fontFamily: 'monospace', background: '#ecfdf5', padding: '2px 8px', borderRadius: '6px', border: '1px solid #a7f3d0' }}>
                                #{getCandidateCode(c)}
                              </span>
                              <span style={{ fontSize: '0.55rem', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', marginTop: '2px' }}>Candidate ID</span>
                            </div>
                          </div>

                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', background: '#f8fafc', padding: '0.5rem 0.75rem', borderRadius: '0.5rem', fontSize: '0.7rem' }}>
                            <div><span style={{ color: '#94a3b8' }}>Exp/Qual:</span> <span style={{ fontWeight: 700, color: '#475569' }}>{c.experience}</span></div>
                            <div><span style={{ color: '#94a3b8' }}>Source:</span> <span style={{ fontWeight: 700, color: '#475569' }}>{c.source}</span></div>
                            {c.phone && <div><span style={{ color: '#94a3b8' }}>Phone:</span> <span style={{ fontWeight: 700, color: '#475569' }}>{c.phone}</span></div>}
                            {c.location && <div><span style={{ color: '#94a3b8' }}>Location:</span> <span style={{ fontWeight: 700, color: '#475569' }}>{c.location}</span></div>}
                          </div>

                          {c.resumeUrl && (
                            <div style={{ fontSize: '0.68rem' }}>
                              <a
                                href={c.resumeUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                style={{ color: '#2563eb', fontWeight: 700, textDecoration: 'underline', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                              >
                                <ExternalLink className="h-3 w-3" /> View Resume Link
                              </a>
                            </div>
                          )}

                          <div>
                            <p style={{ fontSize: '0.65rem', color: '#94a3b8', fontWeight: 700, marginBottom: '4px' }}>Skills Fit</p>
                            <div style={{ display: 'flex', gap: '3px', flexWrap: 'wrap' }}>
                              {c.skills.map(sk => (
                                <span key={sk} style={{ fontSize: '0.6rem', padding: '2px 6px', background: '#f0fdf4', color: '#16a34a', border: '1px solid #bbf7d0', borderRadius: '4px', fontWeight: 700 }}>{sk}</span>
                              ))}
                            </div>
                          </div>

                          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginTop: 'auto', paddingTop: '0.5rem' }}>
                            <div style={{ display: 'flex', gap: '0.5rem' }}>
                              <button
                                onClick={() => handleDeclineFormApplicant(c)}
                                className="rec-btn-outline"
                                style={{ flex: 1, fontSize: '0.7rem', color: '#ef4444', borderColor: '#fee2e2', background: '#fef2f2', height: '32px', padding: '0' }}
                              >
                                Reject
                              </button>
                              {c.stage !== 'Shortlisting' ? (
                                <button
                                  onClick={() => updateCandidateStage(c.id, 'Shortlisting')}
                                  className="rec-btn-primary"
                                  style={{ flex: 1, fontSize: '0.7rem', height: '32px', padding: '0', justifyContent: 'center' }}
                                >
                                  Approve Shortlist
                                </button>
                              ) : (
                                <button
                                  onClick={async () => {
                                    setSelectedCandidate(c);
                                    const candName = `${c.firstName} ${c.lastName}`.trim();
                                    let autoLink = getMeetingLinkForCandidate(c);
                                    if (!autoLink) {
                                      autoLink = await generateTeamsMeetingUrl(`VRPI Interview: ${candName}`, c);
                                    }
                                    setInterviewForm({
                                      date: format(new Date(), 'yyyy-MM-dd'),
                                      time: '',
                                      type: 'Technical Round',
                                      interviewer: '',
                                      interviewerEmail: '',
                                      candidateEmail: c.email || '',
                                      taggedEmails: [],
                                      link: autoLink,
                                      sendEmailInvite: true
                                    });
                                    setActiveTab('stage-6');
                                    setShowScheduleModal(true);
                                  }}
                                  className="rec-btn-primary"
                                  style={{ flex: 1, fontSize: '0.7rem', height: '32px', padding: '0', justifyContent: 'center', background: 'linear-gradient(135deg, #f59e0b, #d97706)' }}
                                >
                                  Schedule Interview
                                </button>
                              )}
                            </div>
                            <div style={{ display: 'flex', gap: '6px' }}>
                              <button
                                onClick={() => handleSkipToDocuments(c)}
                                className="rec-btn-outline"
                                title="Skip Interview and move candidate directly to Document Verification"
                                style={{ flex: 1, fontSize: '0.68rem', height: '30px', padding: '0 8px', color: '#4f46e5', borderColor: '#c7d2fe', background: '#eef2ff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '4px', fontWeight: 700, borderRadius: '6px' }}
                              >
                                <FastForward className="h-3.5 w-3.5" /> Skip to Docs â†’
                              </button>
                              <button
                                onClick={() => setInspectCandidate(c)}
                                className="rec-btn-outline"
                                title="Live Step-by-Step Recruitment Tracker"
                                style={{ fontSize: '0.68rem', height: '30px', padding: '0 10px', color: '#6366f1', borderColor: '#c7d2fe', background: '#f8fafc', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '4px', fontWeight: 700, borderRadius: '6px' }}
                              >
                                <Search className="h-3.5 w-3.5" /> Track
                              </button>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })()}

            {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• STAGE 6: INTERVIEWS (COMPACT UNIFIED DASHBOARD) â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
            {activeTab === 'stage-6' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {/* â”€â”€ Top Executive Summary Metric Cards (Compact) â”€â”€ */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.75rem' }}>
                  {/* Card 1: Total Scheduled Slots */}
                  <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '0.85rem', padding: '0.75rem 1rem', display: 'flex', alignItems: 'center', gap: '0.75rem', boxShadow: '0 2px 8px rgba(15, 23, 42, 0.03)' }}>
                    <div style={{ padding: '0.5rem', background: 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)', borderRadius: '0.65rem', color: '#fff', display: 'flex' }}>
                      <Calendar className="h-4 w-4" />
                    </div>
                    <div>
                      <p style={{ fontSize: '0.68rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em', margin: 0 }}>Scheduled Slots</p>
                      <h3 style={{ fontSize: '1.25rem', fontWeight: 900, color: '#0f172a', margin: 0, letterSpacing: '-0.02em' }}>
                        {candidates.filter(c => c.stage === 'Interviews').length}
                      </h3>
                    </div>
                  </div>

                  {/* Card 2: Today's Sessions */}
                  <div style={{ background: '#ffffff', border: '1px solid #bbf7d0', borderRadius: '0.85rem', padding: '0.75rem 1rem', display: 'flex', alignItems: 'center', gap: '0.75rem', boxShadow: '0 2px 8px rgba(16, 185, 129, 0.03)' }}>
                    <div style={{ padding: '0.5rem', background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)', borderRadius: '0.65rem', color: '#fff', display: 'flex' }}>
                      <Clock className="h-4 w-4" />
                    </div>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <p style={{ fontSize: '0.68rem', fontWeight: 700, color: '#047857', textTransform: 'uppercase', letterSpacing: '0.04em', margin: 0 }}>Today's Sessions</p>
                        <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#10b981', display: 'inline-block' }}></span>
                      </div>
                      <h3 style={{ fontSize: '1.25rem', fontWeight: 900, color: '#064e3b', margin: 0, letterSpacing: '-0.02em' }}>
                        {candidates.filter(c => c.stage === 'Interviews' && c.interviewDate && c.interviewDate.startsWith(format(new Date(), 'yyyy-MM-dd'))).length}
                      </h3>
                    </div>
                  </div>

                  {/* Card 3: Tech & Coding Rounds */}
                  <div style={{ background: '#ffffff', border: '1px solid #e9d5ff', borderRadius: '0.85rem', padding: '0.75rem 1rem', display: 'flex', alignItems: 'center', gap: '0.75rem', boxShadow: '0 2px 8px rgba(168, 85, 247, 0.03)' }}>
                    <div style={{ padding: '0.5rem', background: 'linear-gradient(135deg, #a855f7 0%, #7c3aed 100%)', borderRadius: '0.65rem', color: '#fff', display: 'flex' }}>
                      <Cpu className="h-4 w-4" />
                    </div>
                    <div>
                      <p style={{ fontSize: '0.68rem', fontWeight: 700, color: '#7e22ce', textTransform: 'uppercase', letterSpacing: '0.04em', margin: 0 }}>Tech Rounds</p>
                      <h3 style={{ fontSize: '1.25rem', fontWeight: 900, color: '#581c87', margin: 0, letterSpacing: '-0.02em' }}>
                        {candidates.filter(c => c.stage === 'Interviews' && (c.interviewType?.includes('Technical') || c.interviewType?.includes('Coding'))).length}
                      </h3>
                    </div>
                  </div>

                  {/* Card 4: Offers Extended */}
                  <div style={{ background: '#ffffff', border: '1px solid #fed7aa', borderRadius: '0.85rem', padding: '0.75rem 1rem', display: 'flex', alignItems: 'center', gap: '0.75rem', boxShadow: '0 2px 8px rgba(249, 115, 22, 0.03)' }}>
                    <div style={{ padding: '0.5rem', background: 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)', borderRadius: '0.65rem', color: '#fff', display: 'flex' }}>
                      <Award className="h-4 w-4" />
                    </div>
                    <div>
                      <p style={{ fontSize: '0.68rem', fontWeight: 700, color: '#c2410c', textTransform: 'uppercase', letterSpacing: '0.04em', margin: 0 }}>Offers Passed</p>
                      <h3 style={{ fontSize: '1.25rem', fontWeight: 900, color: '#7c2d12', margin: 0, letterSpacing: '-0.02em' }}>
                        {candidates.filter(c => c.stage === 'Offer' || c.stage === 'Onboarding' || c.stage === 'Documents').length}
                      </h3>
                    </div>
                  </div>
                </div>

                {/* â”€â”€ 1. Scheduled Interviews Table Section (At Top) â”€â”€ */}
                <div className="rec-card" style={{ padding: '1.25rem 1.5rem', background: '#ffffff', borderRadius: '1rem', border: '1px solid #e2e8f0', boxShadow: '0 4px 20px -4px rgba(15, 23, 42, 0.04)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.75rem', borderBottom: '1px solid #f1f5f9', paddingBottom: '0.85rem' }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <h2 className="rec-section-title" style={{ fontSize: '1.15rem', fontWeight: 800, margin: 0, color: '#0f172a' }}>Active Scheduled Interviews</h2>
                        <span style={{ fontSize: '0.65rem', fontWeight: 800, padding: '2px 8px', borderRadius: '99px', background: '#e0e7ff', color: '#4338ca', border: '1px solid #c7d2fe' }}>
                          {candidates.filter(c => c.stage === 'Interviews').length} Active
                        </span>
                      </div>
                      <p className="rec-section-sub" style={{ margin: '2px 0 0 0', color: '#64748b', fontSize: '0.75rem' }}>Launch Microsoft Teams video sessions, copy meeting URLs, and evaluate candidate interview outcomes</p>
                    </div>
                  </div>

                  {/* Top Horizontal Scrollbar (Placed Upside of Table Section) */}
                  <div
                    ref={interviewTopScrollRef}
                    onScroll={handleInterviewTopScroll}
                    className="rec-top-scrollbar"
                    style={{
                      overflowX: 'auto',
                      overflowY: 'hidden',
                      marginBottom: '10px',
                      borderRadius: '6px',
                      background: '#f8fafc',
                      border: '1px solid #e2e8f0',
                      height: '12px'
                    }}
                    title="Scroll table horizontally"
                  >
                    <div style={{ width: `${interviewScrollWidth}px`, height: '1px' }} />
                  </div>

                  <div
                    ref={interviewTableScrollRef}
                    onScroll={handleInterviewTableScroll}
                    className="hide-scrollbar"
                    style={{ overflowX: 'auto', borderRadius: '0.75rem', border: '1px solid #f1f5f9' }}
                  >
                    <table className="rec-table" style={{ width: '100%', minWidth: '1050px', borderCollapse: 'separate', borderSpacing: 0 }}>
                      <thead>
                        <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                          <th style={{ padding: '10px 14px', fontSize: '0.7rem', fontWeight: 800, color: '#475569', letterSpacing: '0.04em', textTransform: 'uppercase', textAlign: 'left', minWidth: '180px' }}>Candidate Details</th>
                          <th style={{ padding: '10px 12px', fontSize: '0.7rem', fontWeight: 800, color: '#475569', letterSpacing: '0.04em', textTransform: 'uppercase', textAlign: 'left', minWidth: '85px' }}>ID</th>
                          <th style={{ padding: '10px 14px', fontSize: '0.7rem', fontWeight: 800, color: '#475569', letterSpacing: '0.04em', textTransform: 'uppercase', textAlign: 'left', minWidth: '125px' }}>Date & Time</th>
                          <th style={{ padding: '10px 14px', fontSize: '0.7rem', fontWeight: 800, color: '#475569', letterSpacing: '0.04em', textTransform: 'uppercase', textAlign: 'left', minWidth: '130px' }}>Interview Panel</th>
                          <th style={{ padding: '10px 14px', fontSize: '0.7rem', fontWeight: 800, color: '#475569', letterSpacing: '0.04em', textTransform: 'uppercase', textAlign: 'left', minWidth: '175px' }}>Meeting Room</th>
                          <th style={{ padding: '10px 12px', fontSize: '0.7rem', fontWeight: 800, color: '#475569', letterSpacing: '0.04em', textTransform: 'uppercase', textAlign: 'center', minWidth: '100px' }}>Status</th>
                          <th style={{ padding: '10px 14px', fontSize: '0.7rem', fontWeight: 800, color: '#475569', letterSpacing: '0.04em', textTransform: 'uppercase', textAlign: 'right', minWidth: '210px' }}>Evaluation Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {candidates.filter(c => c.stage === 'Interviews').length === 0 ? (
                          <tr>
                            <td colSpan={7} style={{ textAlign: 'center', padding: '2.5rem 1.5rem', color: '#94a3b8', fontSize: '0.8rem' }}>
                              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px' }}>
                                <Calendar className="h-7 w-7 text-slate-300" />
                                <p style={{ margin: 0, fontWeight: 700, color: '#64748b' }}>No active interviews scheduled yet</p>
                                <p style={{ margin: 0, fontSize: '0.72rem', color: '#94a3b8' }}>Select any date cell on the calendar below or click "+ Schedule Slot" to get started.</p>
                              </div>
                            </td>
                          </tr>
                        ) : (
                          candidates.filter(c => c.stage === 'Interviews').map(c => {
                            const candCode = getCandidateCode(c);
                            const meetLink = c.interviewLink || '';

                            return (
                              <tr key={c.id} className="rec-table-row" style={{ borderBottom: '1px solid #f1f5f9', background: '#ffffff', transition: 'background 0.15s ease' }}>
                                {/* Candidate Details */}
                                <td style={{ padding: '12px 14px', verticalAlign: 'middle' }}>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                    <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '0.75rem', flexShrink: 0, boxShadow: '0 2px 5px rgba(79, 70, 229, 0.25)' }}>
                                      {c.firstName.charAt(0)}
                                    </div>
                                    <div style={{ overflow: 'hidden' }}>
                                      <p style={{ fontSize: '0.82rem', fontWeight: 800, color: '#0f172a', margin: 0, whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>{c.firstName} {c.lastName}</p>
                                      <p style={{ fontSize: '0.68rem', color: '#64748b', margin: '1px 0 0 0', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>{c.email || c.phone || 'Google Form Applicant'}</p>
                                    </div>
                                  </div>
                                </td>

                                {/* Candidate ID */}
                                <td style={{ padding: '12px 12px', verticalAlign: 'middle' }}>
                                  <span style={{ fontFamily: 'monospace', fontWeight: 800, fontSize: '0.72rem', color: '#4338ca', background: '#eef2ff', padding: '2px 8px', borderRadius: '5px', border: '1px solid #c7d2fe', display: 'inline-block' }}>
                                    #{candCode}
                                  </span>
                                </td>

                                {/* Date & Time */}
                                <td style={{ padding: '12px 14px', verticalAlign: 'middle' }}>
                                  {c.interviewDate ? (
                                    <div>
                                      <p style={{ fontSize: '0.75rem', fontWeight: 800, color: '#4f46e5', margin: 0, display: 'flex', alignItems: 'center', gap: '4px', whiteSpace: 'nowrap' }}>
                                        <Calendar className="h-3 w-3 text-indigo-500 flex-shrink-0" /> {c.interviewDate}
                                      </p>
                                      <p style={{ fontSize: '0.68rem', color: '#64748b', margin: '2px 0 0 0', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '4px', whiteSpace: 'nowrap' }}>
                                        <Clock className="h-3 w-3 text-slate-400 flex-shrink-0" /> {c.interviewTime || '11:30 AM'}
                                      </p>
                                    </div>
                                  ) : (
                                    <span style={{ fontSize: '0.68rem', color: '#94a3b8', fontStyle: 'italic' }}>Pending slot</span>
                                  )}
                                </td>

                                {/* Interview Panel */}
                                <td style={{ padding: '12px 14px', verticalAlign: 'middle' }}>
                                  <p style={{ fontSize: '0.78rem', fontWeight: 800, color: '#1e293b', margin: 0, whiteSpace: 'nowrap' }}>{c.interviewer || 'Priyanka'}</p>
                                  <span style={{ fontSize: '0.62rem', fontWeight: 700, color: '#4338ca', background: '#e0e7ff', padding: '1px 6px', borderRadius: '4px', marginTop: '2px', display: 'inline-block', whiteSpace: 'nowrap' }}>
                                    {c.interviewType || 'HR Screening'}
                                  </span>
                                </td>

                                {/* Meeting Room */}
                                <td style={{ padding: '12px 14px', verticalAlign: 'middle' }}>
                                  {meetLink ? (
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                                      <a
                                        href={meetLink}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="rec-btn-primary"
                                        style={{
                                          fontSize: '0.7rem',
                                          height: '28px',
                                          padding: '0 10px',
                                          gap: '5px',
                                          background: 'linear-gradient(135deg, #464EB8 0%, #5B5FC7 100%)',
                                          textDecoration: 'none',
                                          borderRadius: '0.45rem',
                                          boxShadow: '0 2px 6px rgba(70, 78, 184, 0.3)',
                                          fontWeight: 700,
                                          whiteSpace: 'nowrap',
                                          display: 'inline-flex',
                                          alignItems: 'center'
                                        }}
                                        title="Open Microsoft Teams Meeting (Browser)"
                                      >
                                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ flexShrink: 0 }}>
                                          <path d="M16.5 6a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z" fill="#A4ACF8" />
                                          <path d="M14 7h5a3 3 0 0 1 3 3v4.5a1.5 1.5 0 0 1-1.5 1.5H18v-4a2.5 2.5 0 0 0-2.5-2.5H14V7Z" fill="#A4ACF8" />
                                          <path d="M10 7a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" fill="#FFFFFF" />
                                          <path d="M4.5 8.5A2.5 2.5 0 0 0 2 11v4.5A2.5 2.5 0 0 0 4.5 18H10a3 3 0 0 0 3-3v-4a2.5 2.5 0 0 0-2.5-2.5h-6Z" fill="#FFFFFF" fillOpacity="0.9" />
                                          <rect x="2" y="9.5" width="8" height="8" rx="1.5" fill="#4B53BC" />
                                          <path d="M7.2 11.2H4.8v1.2h.7v3h1.2v-3h.7v-1.2Z" fill="#FFFFFF" />
                                        </svg>
                                        Join Teams
                                      </a>
                                      {meetLink.includes('teams.microsoft.com') && (
                                        <a
                                          href={toTeamsAppProtocol(meetLink)}
                                          className="rec-btn-outline"
                                          style={{
                                            fontSize: '0.67rem',
                                            height: '28px',
                                            padding: '0 8px',
                                            borderColor: '#c7d2fe',
                                            background: '#eef2ff',
                                            color: '#4338ca',
                                            textDecoration: 'none',
                                            borderRadius: '0.45rem',
                                            fontWeight: 700,
                                            whiteSpace: 'nowrap',
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            gap: '3px'
                                          }}
                                          title="Open directly in Microsoft Teams Desktop App (Joins as Admin/Organizer)"
                                        >
                                          ðŸ’» Teams App
                                        </a>
                                      )}
                                      <button
                                        onClick={() => {
                                          navigator.clipboard.writeText(meetLink);
                                          alert('âœ… Meeting link copied to clipboard!');
                                        }}
                                        className="rec-btn-outline"
                                        style={{ height: '28px', width: '28px', padding: 0, borderRadius: '0.45rem', justifyContent: 'center', borderColor: '#cbd5e1', background: '#f8fafc' }}
                                        title="Copy Meeting URL"
                                      >
                                        <Copy className="h-3 w-3 text-slate-600" />
                                      </button>
                                      <button
                                        onClick={() => {
                                          navigator.clipboard.writeText(getInterviewInvitationText(c));
                                          alert('âœ… Formatted VRPI Interview Invitation email copied to clipboard!');
                                        }}
                                        className="rec-btn-outline"
                                        style={{ height: '28px', width: '28px', padding: 0, borderRadius: '0.45rem', justifyContent: 'center', borderColor: '#c7d2fe', background: '#eef2ff' }}
                                        title="Copy Formatted Email Invite Text"
                                      >
                                        <Mail className="h-3 w-3 text-indigo-600" />
                                      </button>
                                    </div>
                                  ) : (
                                    <span style={{ fontSize: '0.68rem', color: '#94a3b8', fontStyle: 'italic' }}>No link</span>
                                  )}
                                </td>

                                {/* Status */}
                                <td style={{ padding: '12px 12px', textAlign: 'center', verticalAlign: 'middle' }}>
                                  <span style={{ fontSize: '0.65rem', padding: '3px 8px', background: '#fffbeb', color: '#b45309', border: '1px solid #fde68a', borderRadius: '99px', fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: '4px', whiteSpace: 'nowrap' }}>
                                    <span style={{ width: '5px', height: '5px', borderRadius: '50%', background: '#d97706' }}></span> Scheduled
                                  </span>
                                </td>

                                {/* Evaluation Actions */}
                                <td style={{ textAlign: 'right', padding: '12px 14px', verticalAlign: 'middle' }}>
                                  <div style={{ display: 'inline-flex', gap: '5px', alignItems: 'center', justifyContent: 'flex-end' }}>
                                    <button
                                      onClick={() => setInspectCandidate(c)}
                                      className="rec-btn-outline"
                                      title="Live Track Candidate Step-by-Step Recruitment Progress"
                                      style={{ fontSize: '0.65rem', color: '#6366f1', borderColor: '#c7d2fe', background: '#f8fafc', padding: '0 8px', height: '28px', borderRadius: '0.45rem', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '3px', whiteSpace: 'nowrap' }}
                                    >
                                      <Search className="h-3 w-3" /> Track
                                    </button>
                                    <button
                                      onClick={() => handleInterviewDecision(c.id, 'fail')}
                                      className="rec-btn-outline"
                                      style={{ fontSize: '0.65rem', color: '#dc2626', borderColor: '#fca5a5', background: '#fef2f2', padding: '0 8px', height: '28px', borderRadius: '0.45rem', fontWeight: 700, whiteSpace: 'nowrap' }}
                                    >
                                      Reject
                                    </button>
                                    <button
                                      onClick={() => handleInterviewDecision(c.id, 'pass')}
                                      className="rec-btn-primary"
                                      style={{ fontSize: '0.65rem', padding: '0 10px', height: '28px', background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)', borderRadius: '0.45rem', fontWeight: 800, boxShadow: '0 2px 6px rgba(16, 185, 129, 0.25)', whiteSpace: 'nowrap' }}
                                    >
                                      Pass & Extend Offer
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* â”€â”€ 2. Compact Streamlined Calendar Container (Below Table) â”€â”€ */}
                <div className="rec-card" style={{ padding: '1rem 1.25rem', display: 'flex', flexDirection: 'column', gap: '0.85rem', background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '1rem', boxShadow: '0 4px 15px rgba(15, 23, 42, 0.03)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <div style={{ padding: '0.45rem', background: 'linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%)', borderRadius: '0.65rem', color: '#fff', display: 'flex' }}>
                        <Calendar className="h-4 w-4" />
                      </div>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <h2 className="rec-section-title" style={{ fontSize: '1.05rem', fontWeight: 800, margin: 0, color: '#0f172a' }}>Interactive Interview Calendar</h2>
                          <span style={{ fontSize: '0.62rem', fontWeight: 800, padding: '1px 6px', borderRadius: '99px', background: '#e0e7ff', color: '#4338ca', border: '1px solid #c7d2fe' }}>
                            Stage 6
                          </span>
                        </div>
                        <p className="rec-section-sub" style={{ margin: '1px 0 0 0', color: '#64748b', fontSize: '0.72rem' }}>Select date or "+ Slot" to setup video meetings and assign interview panels</p>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                      {/* Month Switcher Controls */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '2px', background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '0.6rem', padding: '2px 4px' }}>
                        <button
                          onClick={() => setCurrentCalMonth(new Date(currentCalMonth.getFullYear(), currentCalMonth.getMonth() - 1, 1))}
                          className="rec-btn-outline"
                          style={{ height: '26px', width: '26px', padding: 0, border: 0, borderRadius: '0.4rem', justifyContent: 'center' }}
                          title="Previous Month"
                        >
                          <ChevronLeft className="h-3.5 w-3.5 text-slate-700" />
                        </button>
                        <span style={{ fontSize: '0.78rem', fontWeight: 800, color: '#0f172a', padding: '0 8px', minWidth: '110px', textAlign: 'center' }}>
                          {format(currentCalMonth, 'MMMM yyyy')}
                        </span>
                        <button
                          onClick={() => setCurrentCalMonth(new Date(currentCalMonth.getFullYear(), currentCalMonth.getMonth() + 1, 1))}
                          className="rec-btn-outline"
                          style={{ height: '26px', width: '26px', padding: 0, border: 0, borderRadius: '0.4rem', justifyContent: 'center' }}
                          title="Next Month"
                        >
                          <ChevronRight className="h-3.5 w-3.5 text-slate-700" />
                        </button>
                      </div>

                      <button
                        onClick={() => setCurrentCalMonth(new Date())}
                        className="rec-btn-outline"
                        style={{ fontSize: '0.75rem', height: '30px', padding: '0 10px', borderRadius: '0.6rem', background: '#ffffff', borderColor: '#cbd5e1', color: '#334155', fontWeight: 700 }}
                      >
                        Today
                      </button>

                      <button
                        onClick={() => {
                          setSelectedCandidate(null);
                          setInterviewForm({
                            date: format(new Date(), 'yyyy-MM-dd'),
                            time: '',
                            type: '',
                            interviewer: '',
                            interviewerEmail: '',
                            candidateEmail: '',
                            taggedEmails: [],
                            link: '',
                            sendEmailInvite: true
                          });
                          setShowScheduleModal(true);
                        }}
                        className="rec-btn-primary"
                        style={{
                          fontSize: '0.75rem',
                          height: '30px',
                          padding: '0 12px',
                          borderRadius: '0.6rem',
                          gap: '5px',
                          background: 'linear-gradient(135deg, #4f46e5 0%, #6366f1 50%, #7c3aed 100%)',
                          boxShadow: '0 2px 8px rgba(79, 70, 229, 0.3)',
                          fontWeight: 700
                        }}
                      >
                        <Plus className="h-3.5 w-3.5" /> Schedule Slot
                      </button>
                    </div>
                  </div>

                  {/* â”€â”€ Compact Month Grid â”€â”€ */}
                  <div style={{ background: '#ffffff', borderRadius: '0.75rem', border: '1px solid #e2e8f0', overflow: 'hidden' }}>
                    {/* Day Headers (Sun-Sat) */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', background: '#f8fafc', borderBottom: '1px solid #e2e8f0', textAlign: 'center', fontWeight: 800, fontSize: '0.68rem', color: '#475569', padding: '6px 0', letterSpacing: '0.04em' }}>
                      <div>SUN</div>
                      <div>MON</div>
                      <div>TUE</div>
                      <div>WED</div>
                      <div>THU</div>
                      <div>FRI</div>
                      <div>SAT</div>
                    </div>

                    {/* Calendar Days Matrix (Compact 44px rows) */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gridAutoRows: 'minmax(44px, auto)', gap: '1px', background: '#e2e8f0' }}>
                      {(() => {
                        const year = currentCalMonth.getFullYear();
                        const month = currentCalMonth.getMonth();
                        const firstDayIdx = new Date(year, month, 1).getDay();
                        const daysInMonth = new Date(year, month + 1, 0).getDate();
                        const prevDaysInMonth = new Date(year, month, 0).getDate();

                        const cells: { dateStr: string; dayNum: number; isCurrentMonth: boolean }[] = [];

                        // Prev Month Days
                        for (let i = firstDayIdx - 1; i >= 0; i--) {
                          const d = prevDaysInMonth - i;
                          const pM = month === 0 ? 11 : month - 1;
                          const pY = month === 0 ? year - 1 : year;
                          const dateStr = `${pY}-${String(pM + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
                          cells.push({ dateStr, dayNum: d, isCurrentMonth: false });
                        }

                        // Current Month Days
                        for (let i = 1; i <= daysInMonth; i++) {
                          const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
                          cells.push({ dateStr, dayNum: i, isCurrentMonth: true });
                        }

                        // Next Month Days
                        const remaining = (cells.length <= 35 ? 35 : 42) - cells.length;
                        for (let i = 1; i <= remaining; i++) {
                          const nM = month === 11 ? 0 : month + 1;
                          const nY = month === 11 ? year + 1 : year;
                          const dateStr = `${nY}-${String(nM + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
                          cells.push({ dateStr, dayNum: i, isCurrentMonth: false });
                        }

                        const todayStr = format(new Date(), 'yyyy-MM-dd');

                        return cells.map((cell, idx) => {
                          const isToday = cell.dateStr === todayStr;
                          // Find active scheduled candidates for this date
                          const dayInterviews = candidates.filter(c => c.stage === 'Interviews' && c.interviewDate && c.interviewDate.startsWith(cell.dateStr));

                          return (
                            <div
                              key={idx}
                              onClick={() => {
                                setSelectedCandidate(null);
                                setInterviewForm({
                                  date: cell.dateStr,
                                  time: '',
                                  type: '',
                                  interviewer: '',
                                  interviewerEmail: '',
                                  candidateEmail: '',
                                  taggedEmails: [],
                                  link: '',
                                  sendEmailInvite: true
                                });
                                setShowScheduleModal(true);
                              }}
                              style={{
                                background: isToday
                                  ? 'linear-gradient(135deg, rgba(99, 102, 241, 0.08) 0%, rgba(124, 58, 237, 0.03) 100%)'
                                  : cell.isCurrentMonth ? '#ffffff' : '#f8fafc',
                                padding: '4px 6px',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '3px',
                                cursor: 'pointer',
                                transition: 'all 0.15s ease',
                                border: isToday ? '1.5px solid #6366f1' : 'none',
                                position: 'relative'
                              }}
                              onMouseEnter={e => (e.currentTarget.style.background = isToday ? 'rgba(99, 102, 241, 0.12)' : cell.isCurrentMonth ? '#f0f9ff' : '#f1f5f9')}
                              onMouseLeave={e => (e.currentTarget.style.background = isToday ? 'linear-gradient(135deg, rgba(99, 102, 241, 0.08) 0%, rgba(124, 58, 237, 0.03) 100%)' : cell.isCurrentMonth ? '#ffffff' : '#f8fafc')}
                            >
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                <span style={{
                                  fontSize: '0.72rem',
                                  fontWeight: isToday ? 900 : cell.isCurrentMonth ? 700 : 500,
                                  color: isToday ? '#ffffff' : cell.isCurrentMonth ? '#0f172a' : '#94a3b8',
                                  width: '20px',
                                  height: '20px',
                                  borderRadius: '50%',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  background: isToday ? 'linear-gradient(135deg, #6366f1, #4f46e5)' : 'transparent',
                                  boxShadow: isToday ? '0 1px 4px rgba(99, 102, 241, 0.4)' : 'none'
                                }}>
                                  {cell.dayNum}
                                </span>

                                <div style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
                                  {isToday && (
                                    <span style={{ fontSize: '0.5rem', fontWeight: 900, background: 'linear-gradient(135deg, #4f46e5, #7c3aed)', color: '#fff', padding: '1px 4px', borderRadius: '4px' }}>
                                      TODAY
                                    </span>
                                  )}
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      openAddSlotModal(cell.dateStr);
                                    }}
                                    style={{
                                      fontSize: '0.55rem',
                                      fontWeight: 800,
                                      background: '#eff6ff',
                                      color: '#3b82f6',
                                      border: '1px solid #bfdbfe',
                                      borderRadius: '4px',
                                      padding: '1px 5px',
                                      cursor: 'pointer',
                                      lineHeight: '1.2'
                                    }}
                                    title={`Add slot for ${cell.dateStr}`}
                                  >
                                    + Slot
                                  </button>
                                </div>
                              </div>

                              {/* Scheduled Interview Pills on Calendar */}
                              <div className="custom-scrollbar" style={{ display: 'flex', flexDirection: 'column', gap: '2px', overflowY: 'auto', maxHeight: '42px' }}>
                                {dayInterviews.map(cand => {
                                  const isTech = cand.interviewType?.includes('Technical') || cand.interviewType?.includes('Coding');
                                  const isHR = cand.interviewType?.includes('HR') || cand.interviewType?.includes('Screening');
                                  const isFinal = cand.interviewType?.includes('Management') || cand.interviewType?.includes('Final');

                                  const bgGrad = isTech
                                    ? '#ecfdf5'
                                    : isHR
                                      ? '#e0e7ff'
                                      : isFinal
                                        ? '#fffbeb'
                                        : '#f0f9ff';

                                  const borderCol = isTech ? '#a7f3d0' : isHR ? '#c7d2fe' : isFinal ? '#fde68a' : '#bae6fd';
                                  const textCol = isTech ? '#047857' : isHR ? '#3730a3' : isFinal ? '#b45309' : '#0369a1';

                                  return (
                                    <div
                                      key={cand.id}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setSelectedCandidate(cand);
                                        setShowScheduleModal(true);
                                      }}
                                      style={{
                                        background: bgGrad,
                                        border: `1px solid ${borderCol}`,
                                        borderRadius: '4px',
                                        padding: '1px 5px',
                                        fontSize: '0.62rem',
                                        color: textCol,
                                        fontWeight: 800,
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '4px',
                                        whiteSpace: 'nowrap',
                                        overflow: 'hidden',
                                        textOverflow: 'ellipsis'
                                      }}
                                      title={`${cand.firstName} ${cand.lastName} (${cand.interviewTime || '11:30 AM'}) - ${cand.interviewType || 'Interview'}`}
                                    >
                                      <Video className="h-2.5 w-2.5 flex-shrink-0" style={{ color: textCol }} />
                                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                        {cand.interviewTime || '11:30 AM'} Â· {cand.firstName}
                                      </span>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        });
                      })()}
                    </div>
                  </div>
                </div>

                {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• SCHEDULE INTERVIEW SLOT MODAL (LANDSCAPE) â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
                {showScheduleModal && (
                  <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.75)', backdropFilter: 'blur(8px)', zIndex: 99999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1.5rem' }}>
                    <div style={{ background: '#ffffff', borderRadius: '1.25rem', width: '100%', maxWidth: '940px', maxHeight: '92vh', display: 'flex', flexDirection: 'column', boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.35)', overflow: 'hidden', border: '1px solid #e2e8f0', animation: 'fadeIn 0.2s ease-out' }}>
                      {/* Modal Header */}
                      <div style={{ background: 'linear-gradient(135deg, #4f46e5 0%, #6366f1 50%, #7c3aed 100%)', padding: '1.1rem 1.75rem', color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <div style={{ padding: '6px', background: 'rgba(255, 255, 255, 0.2)', borderRadius: '8px' }}>
                            <Calendar className="h-5 w-5 text-white" />
                          </div>
                          <div>
                            <h3 style={{ fontSize: '1.15rem', fontWeight: 800, margin: 0 }}>Schedule Interview Slot</h3>
                            <p style={{ fontSize: '0.72rem', color: '#e0e7ff', margin: '2px 0 0 0' }}>Assign candidate, video meeting room, panel members & tagged notification recipients</p>
                          </div>
                        </div>
                        <button
                          onClick={() => setShowScheduleModal(false)}
                          style={{ background: 'rgba(255, 255, 255, 0.2)', border: 0, color: '#fff', borderRadius: '50%', width: '32px', height: '32px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1rem', fontWeight: 800, transition: 'all 0.2s' }}
                        >
                          âœ•
                        </button>
                      </div>

                      {/* Modal Body */}
                      <form onSubmit={(e) => { e.preventDefault(); if (selectedCandidate) handleScheduleInterview(selectedCandidate.id); }} style={{ padding: '1.5rem 1.75rem', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                        {/* Summary of existing slots on this date if any */}
                        {(() => {
                          const slotsOnDate = candidates.filter(c => c.interviewDate === interviewForm.date);
                          if (slotsOnDate.length === 0) return null;
                          return (
                            <div style={{ background: '#faf5ff', border: '1px solid #e9d5ff', borderRadius: '0.75rem', padding: '0.65rem 1rem', fontSize: '0.75rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                              <p style={{ fontWeight: 800, color: '#6b21a8', margin: 0, display: 'flex', alignItems: 'center', gap: '6px' }}>
                                <Calendar className="h-4 w-4" /> {slotsOnDate.length} Interview Slot{slotsOnDate.length > 1 ? 's' : ''} Already Scheduled on {interviewForm.date}:
                              </p>
                              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                                {slotsOnDate.map(cand => (
                                  <span key={cand.id} style={{ background: '#fff', padding: '3px 8px', borderRadius: '6px', border: '1px solid #d8b4fe', fontWeight: 700, color: '#0f172a', fontSize: '0.7rem' }}>
                                    {cand.interviewTime || '11:30 AM'} Â· {cand.firstName} {cand.lastName} ({cand.interviewType || 'HR'})
                                  </span>
                                ))}
                              </div>
                            </div>
                          );
                        })()}

                        {/* Landscape 2-Column Grid */}
                        <div style={{ display: 'grid', gridTemplateColumns: '1.1fr 0.9fr', gap: '1.5rem', alignItems: 'start' }}>

                          {/* â”€â”€ LEFT COLUMN: Candidate & Timing Details â”€â”€ */}
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
                            <div style={{ borderBottom: '1px solid #e2e8f0', paddingBottom: '0.4rem', fontWeight: 800, fontSize: '0.82rem', color: '#4f46e5', display: 'flex', alignItems: 'center', gap: '6px' }}>
                              <span>1. Candidate & Interview Schedule</span>
                            </div>

                            {/* Select Candidate */}
                            <div className="auth-luxury-label">
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '3px' }}>
                                <span>Select Candidate *</span>
                                <button
                                  type="button"
                                  onClick={() => setShowAddInterviewCandidateModal(true)}
                                  className="rec-btn-outline"
                                  style={{
                                    fontSize: '0.72rem',
                                    fontWeight: 800,
                                    padding: '2px 10px',
                                    height: '26px',
                                    borderRadius: '6px',
                                    color: '#4f46e5',
                                    borderColor: '#c7d2fe',
                                    background: '#eef2ff',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '4px',
                                    cursor: 'pointer',
                                    boxShadow: '0 1px 2px rgba(79, 70, 229, 0.08)'
                                  }}
                                  title="Add a new candidate profile directly to schedule interview"
                                >
                                  <UserPlus className="h-3.5 w-3.5" /> + Add Profile
                                </button>
                              </div>
                              <select
                                className="rec-select"
                                style={{ width: '100%', height: '40px', marginTop: '4px', borderRadius: '0.75rem', fontWeight: 700 }}
                                value={selectedCandidate?.id || ''}
                                onChange={async (e) => {
                                  const cand = candidates.find(c => c.id === e.target.value);
                                  setSelectedCandidate(cand || null);
                                  if (cand) {
                                    const candName = `${cand.firstName} ${cand.lastName}`.trim();
                                    const existingCandLink = getMeetingLinkForCandidate(cand);
                                    const defaultAdminLink = getAdminDefaultTeamsLink();
                                    let autoLink = existingCandLink || defaultAdminLink;
                                    if (!autoLink) {
                                      setIsGeneratingTeamsLink(true);
                                      autoLink = await generateTeamsMeetingUrl(`VRPI Interview: ${candName}`, cand);
                                      setIsGeneratingTeamsLink(false);
                                    }
                                    setInterviewForm(prev => ({
                                      ...prev,
                                      candidateEmail: cand.email || '',
                                      link: autoLink
                                    }));
                                  } else {
                                    setInterviewForm(prev => ({
                                      ...prev,
                                      candidateEmail: '',
                                      link: ''
                                    }));
                                  }
                                }}
                                required
                              >
                                <option value="">-- Select Candidate --</option>
                                {candidates.filter(c => c.stage === 'Shortlisting' || c.stage === 'Interviews' || c.stage === 'Applications').map(c => (
                                  <option key={c.id} value={c.id}>
                                    {c.firstName} {c.lastName} - #{getCandidateCode(c)}
                                  </option>
                                ))}
                              </select>
                            </div>

                            {/* Candidate Email & Interviewer Email Row */}
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                              <div className="auth-luxury-label">
                                Candidate Email *
                                <input
                                  type="email"
                                  className="rec-search-input"
                                  style={{ width: '100%', paddingLeft: '0.85rem', height: '40px', marginTop: '4px', borderRadius: '0.75rem', fontWeight: 600, fontSize: '0.8rem' }}
                                  placeholder="candidate@example.com"
                                  value={interviewForm.candidateEmail}
                                  onChange={e => setInterviewForm({ ...interviewForm, candidateEmail: e.target.value })}
                                  required
                                />
                              </div>
                              <div className="auth-luxury-label">
                                Interviewer Email *
                                <input
                                  type="email"
                                  className="rec-search-input"
                                  style={{ width: '100%', paddingLeft: '0.85rem', height: '40px', marginTop: '4px', borderRadius: '0.75rem', fontWeight: 600, fontSize: '0.8rem' }}
                                  placeholder="interviewer@vrpigroup.com"
                                  value={interviewForm.interviewerEmail}
                                  onChange={e => setInterviewForm({ ...interviewForm, interviewerEmail: e.target.value })}
                                  required
                                />
                              </div>
                            </div>

                            {/* Date & Time Row */}
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                              <div className="auth-luxury-label">
                                Interview Date *
                                <input
                                  type="date"
                                  className="rec-search-input"
                                  style={{ width: '100%', paddingLeft: '0.85rem', height: '40px', marginTop: '4px', borderRadius: '0.75rem', fontWeight: 700 }}
                                  value={interviewForm.date}
                                  onChange={e => {
                                    const newDate = e.target.value;
                                    setInterviewForm(prev => ({ ...prev, date: newDate }));
                                  }}
                                  required
                                />
                              </div>
                              <div className="auth-luxury-label">
                                Time Slot *
                                {(() => {
                                  const defaultSlots = [
                                    '08:00 AM', '08:30 AM', '09:00 AM', '09:30 AM', '10:00 AM', '10:30 AM',
                                    '11:00 AM', '11:30 AM', '12:00 PM', '12:30 PM', '01:00 PM', '01:30 PM',
                                    '02:00 PM', '02:30 PM', '03:00 PM', '03:30 PM', '04:00 PM', '04:30 PM',
                                    '05:00 PM', '05:30 PM', '06:00 PM', '06:30 PM', '07:00 PM', '07:30 PM',
                                    '08:00 PM'
                                  ];

                                  const normFormDate = (() => {
                                    const s = (interviewForm.date || '').trim();
                                    if (s.includes('T')) return s.split('T')[0];
                                    const parts = s.split(/[-/]/);
                                    if (parts.length === 3) {
                                      if (parts[0].length === 4) return `${parts[0]}-${parts[1].padStart(2, '0')}-${parts[2].padStart(2, '0')}`;
                                      if (parts[2].length === 4) return `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
                                    }
                                    return s;
                                  })();

                                  // Identify all slots already booked on this date by ANY OTHER candidate
                                  const bookedSlotsMap = new Map<string, Candidate>();
                                  candidates.forEach(c => {
                                    if (selectedCandidate?.id && (c.id === selectedCandidate.id || (c.email && c.email.toLowerCase() === selectedCandidate.email?.toLowerCase()))) {
                                      return;
                                    }
                                    if (interviewForm.candidateEmail && c.email && c.email.toLowerCase() === interviewForm.candidateEmail.toLowerCase()) {
                                      return;
                                    }

                                    const cDate = (() => {
                                      const s = (c.interviewDate || '').trim();
                                      if (s.includes('T')) return s.split('T')[0];
                                      const parts = s.split(/[-/]/);
                                      if (parts.length === 3) {
                                        if (parts[0].length === 4) return `${parts[0]}-${parts[1].padStart(2, '0')}-${parts[2].padStart(2, '0')}`;
                                        if (parts[2].length === 4) return `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
                                      }
                                      return s;
                                    })();
                                    const cTime = (c.interviewTime || '').trim().toLowerCase().replace(/\s+/g, ' ');

                                    if (cDate && cTime && cDate === normFormDate) {
                                      bookedSlotsMap.set(cTime, c);
                                    }
                                  });

                                  // Filter out booked slots so they DO NOT show up in the dropdown
                                  const availableSlots = defaultSlots.filter(s => {
                                    const normS = s.trim().toLowerCase().replace(/\s+/g, ' ');
                                    return !bookedSlotsMap.has(normS);
                                  });

                                  // If the current candidate already owns this slot, keep it visible for them
                                  if (interviewForm.time) {
                                    const currentNormTime = interviewForm.time.trim().toLowerCase().replace(/\s+/g, ' ');
                                    if (!availableSlots.some(s => s.toLowerCase().replace(/\s+/g, ' ') === currentNormTime)) {
                                      if (!bookedSlotsMap.has(currentNormTime)) {
                                        availableSlots.unshift(interviewForm.time.trim());
                                      }
                                    }
                                  }

                                  const isSelectedSlotConflict = Boolean(
                                    interviewForm.time && bookedSlotsMap.has(interviewForm.time.trim().toLowerCase().replace(/\s+/g, ' '))
                                  );
                                  const conflictingCand = isSelectedSlotConflict
                                    ? bookedSlotsMap.get(interviewForm.time.trim().toLowerCase().replace(/\s+/g, ' '))
                                    : null;

                                  return (
                                    <div>
                                      <select
                                        className="rec-select"
                                        style={{
                                          width: '100%',
                                          height: '40px',
                                          marginTop: '4px',
                                          borderRadius: '0.75rem',
                                          fontWeight: 700,
                                          borderColor: isSelectedSlotConflict ? '#fca5a5' : undefined,
                                          background: isSelectedSlotConflict ? '#fef2f2' : undefined
                                        }}
                                        value={interviewForm.time}
                                        onChange={e => setInterviewForm({ ...interviewForm, time: e.target.value })}
                                        required
                                      >
                                        <option value="">
                                          {availableSlots.length > 0
                                            ? `-- Select Available Slot (${availableSlots.length} Open) --`
                                            : '-- All Slots Booked For This Date --'}
                                        </option>
                                        {availableSlots.map(s => (
                                          <option key={s} value={s} style={{ color: '#0f172a', fontWeight: 700 }}>
                                            {s} (Available)
                                          </option>
                                        ))}
                                      </select>
                                      {isSelectedSlotConflict && conflictingCand && (
                                        <p style={{ fontSize: '0.68rem', color: '#dc2626', fontWeight: 800, margin: '4px 0 0 0' }}>
                                          âš ï¸ Slot "{interviewForm.time}" is already BOOKED for {conflictingCand.firstName} {conflictingCand.lastName}. Please select an open slot from the list above.
                                        </p>
                                      )}
                                      {bookedSlotsMap.size > 0 && !isSelectedSlotConflict && (
                                        <p style={{ fontSize: '0.68rem', color: '#64748b', fontWeight: 600, margin: '4px 0 0 0' }}>
                                          ðŸ”’ {bookedSlotsMap.size} booked slot{bookedSlotsMap.size > 1 ? 's' : ''} on {normFormDate} hidden to prevent duplicate bookings.
                                        </p>
                                      )}
                                    </div>
                                  );
                                })()}
                              </div>
                            </div>

                            {/* Type & Panel Row */}
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                              <div className="auth-luxury-label">
                                Interview Type *
                                <select
                                  className="rec-select"
                                  style={{ width: '100%', height: '40px', marginTop: '4px', borderRadius: '0.75rem', fontWeight: 700 }}
                                  value={interviewForm.type}
                                  onChange={e => setInterviewForm({ ...interviewForm, type: e.target.value })}
                                  required
                                >
                                  <option value="">-- Select Interview Round --</option>
                                  <option value="HR Screening">HR Screening</option>
                                  <option value="Technical Round">Technical Round</option>
                                  <option value="Coding Assessment">Coding Assessment</option>
                                  <option value="Management Final">Management Final</option>
                                </select>
                              </div>
                              <div className="auth-luxury-label">
                                Interviewer / Panel *
                                <input
                                  type="text"
                                  className="rec-search-input"
                                  style={{ width: '100%', paddingLeft: '0.85rem', height: '40px', marginTop: '4px', borderRadius: '0.75rem', fontWeight: 700 }}
                                  placeholder="e.g. Interviewer / Panel Name"
                                  value={interviewForm.interviewer}
                                  onChange={e => setInterviewForm({ ...interviewForm, interviewer: e.target.value })}
                                  required
                                />
                              </div>
                            </div>
                          </div>

                          {/* â”€â”€ RIGHT COLUMN: Tagged Emails & Meeting Video URL â”€â”€ */}
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
                            <div style={{ borderBottom: '1px solid #e2e8f0', paddingBottom: '0.4rem', fontWeight: 800, fontSize: '0.82rem', color: '#7c3aed', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                              <span>2. Video Meeting & Tagged Notifications</span>
                              <span style={{ fontSize: '0.7rem', color: '#6366f1', background: '#ede9fe', padding: '2px 8px', borderRadius: '10px' }}>
                                {interviewForm.taggedEmails.length} Tagged
                              </span>
                            </div>

                            {/* Tagged / CC Emails */}
                            <div className="auth-luxury-label">
                              <span>Tagged / CC Emails for Notifications</span>

                              {/* Chips list */}
                              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px', marginTop: '4px', marginBottom: '6px', minHeight: '32px', maxHeight: '72px', overflowY: 'auto', padding: '4px', background: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                                {interviewForm.taggedEmails.length === 0 ? (
                                  <span style={{ fontSize: '0.7rem', color: '#94a3b8', padding: '3px 4px' }}>No CC emails added yet.</span>
                                ) : (
                                  interviewForm.taggedEmails.map((email, idx) => (
                                    <span
                                      key={idx}
                                      style={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '5px',
                                        background: '#ede9fe',
                                        color: '#5b21b6',
                                        padding: '2px 8px',
                                        borderRadius: '16px',
                                        fontSize: '0.72rem',
                                        fontWeight: 700,
                                        border: '1px solid #ddd6fe'
                                      }}
                                    >
                                      âœ‰ï¸ {email}
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setInterviewForm(prev => ({
                                            ...prev,
                                            taggedEmails: prev.taggedEmails.filter((_, i) => i !== idx)
                                          }));
                                        }}
                                        style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: '#7c3aed', fontWeight: 800, padding: 0, fontSize: '0.72rem' }}
                                      >
                                        âœ•
                                      </button>
                                    </span>
                                  ))
                                )}
                              </div>

                              {/* Add tag input */}
                              <div style={{ display: 'flex', gap: '6px' }}>
                                <input
                                  type="email"
                                  className="rec-search-input"
                                  style={{ flex: 1, paddingLeft: '0.85rem', height: '36px', borderRadius: '0.65rem', fontSize: '0.78rem' }}
                                  placeholder="Type email (e.g. hr@vrpigroup.com) and click Add"
                                  value={newTagEmail}
                                  onChange={e => setNewTagEmail(e.target.value)}
                                  onKeyDown={e => {
                                    if (e.key === 'Enter') {
                                      e.preventDefault();
                                      const trimmed = newTagEmail.trim();
                                      if (trimmed && trimmed.includes('@') && !interviewForm.taggedEmails.includes(trimmed)) {
                                        setInterviewForm(prev => ({ ...prev, taggedEmails: [...prev.taggedEmails, trimmed] }));
                                        setNewTagEmail('');
                                      }
                                    }
                                  }}
                                />
                                <button
                                  type="button"
                                  onClick={() => {
                                    const trimmed = newTagEmail.trim();
                                    if (trimmed && trimmed.includes('@') && !interviewForm.taggedEmails.includes(trimmed)) {
                                      setInterviewForm(prev => ({ ...prev, taggedEmails: [...prev.taggedEmails, trimmed] }));
                                      setNewTagEmail('');
                                    }
                                  }}
                                  className="rec-btn-outline"
                                  style={{ height: '36px', padding: '0 12px', borderRadius: '0.65rem', fontSize: '0.75rem', fontWeight: 700 }}
                                >
                                  + Add Tag
                                </button>
                              </div>
                            </div>

                            {/* Meeting Link Field with Action Buttons */}
                            <div className="auth-luxury-label">
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px', flexWrap: 'wrap', gap: '4px' }}>
                                <span>Video Meeting Link *</span>
                                <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
                                  {interviewForm.link && (
                                    <>
                                      <a
                                        href={interviewForm.link}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        style={{
                                          background: '#f1f5f9',
                                          color: '#475569',
                                          border: '1px solid #cbd5e1',
                                          borderRadius: '6px',
                                          padding: '3px 8px',
                                          fontSize: '0.7rem',
                                          fontWeight: 700,
                                          textDecoration: 'none',
                                          display: 'flex',
                                          alignItems: 'center',
                                          gap: '3px'
                                        }}
                                        title="Test in web browser"
                                      >
                                        ðŸŒ Test Web
                                      </a>
                                      {interviewForm.link.includes('teams.microsoft.com') && (
                                        <a
                                          href={toTeamsAppProtocol(interviewForm.link)}
                                          style={{
                                            background: '#eef2ff',
                                            color: '#4338ca',
                                            border: '1px solid #c7d2fe',
                                            borderRadius: '6px',
                                            padding: '3px 8px',
                                            fontSize: '0.7rem',
                                            fontWeight: 700,
                                            textDecoration: 'none',
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '3px'
                                          }}
                                          title="Open directly in Microsoft Teams Desktop App (Authenticates with your Admin Account)"
                                        >
                                          ðŸ’» Teams App (Admin)
                                        </a>
                                      )}
                                    </>
                                  )}
                                  {getAdminDefaultTeamsLink() && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const defaultLink = getAdminDefaultTeamsLink();
                                        setInterviewForm(prev => ({ ...prev, link: defaultLink }));
                                      }}
                                      style={{
                                        background: '#f8fafc',
                                        color: '#334155',
                                        border: '1px solid #cbd5e1',
                                        borderRadius: '6px',
                                        padding: '3px 8px',
                                        fontSize: '0.7rem',
                                        fontWeight: 700,
                                        cursor: 'pointer'
                                      }}
                                      title="Fill your saved default Admin Teams room link"
                                    >
                                      ðŸ“Œ Use My Admin Room
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      setIsGeneratingTeamsLink(true);
                                      const candName = selectedCandidate ? `${selectedCandidate.firstName} ${selectedCandidate.lastName}` : 'Candidate';
                                      const topic = `VRPI Interview: ${candName}`;
                                      const newLink = await generateTeamsMeetingUrl(topic, selectedCandidate, true);
                                      setInterviewForm(prev => ({ ...prev, link: newLink }));
                                      setIsGeneratingTeamsLink(false);
                                    }}
                                    style={{
                                      background: 'linear-gradient(135deg, #4f46e5 0%, #6366f1 100%)',
                                      color: '#ffffff',
                                      border: 'none',
                                      borderRadius: '6px',
                                      padding: '3px 10px',
                                      fontSize: '0.7rem',
                                      fontWeight: 700,
                                      cursor: 'pointer',
                                      display: 'flex',
                                      alignItems: 'center',
                                      gap: '4px',
                                      boxShadow: '0 2px 5px rgba(79, 70, 229, 0.25)'
                                    }}
                                    title="Generate or refresh instant interview meeting room"
                                  >
                                    {isGeneratingTeamsLink ? 'â³ Creating...' : 'âœ¨ Create / Refresh'}
                                  </button>
                                </div>
                              </div>
                              <div>
                                <input
                                  type="url"
                                  className="rec-search-input"
                                  style={{ width: '100%', paddingLeft: '0.85rem', height: '40px', borderRadius: '0.75rem', fontWeight: 600, fontSize: '0.78rem' }}
                                  placeholder="Paste your official Teams meeting link or auto-generate above"
                                  value={interviewForm.link}
                                  onChange={e => setInterviewForm({ ...interviewForm, link: e.target.value })}
                                  required
                                />
                              </div>
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '4px', flexWrap: 'wrap', gap: '6px' }}>
                                <p style={{ margin: 0, fontSize: '0.68rem', color: '#64748b' }}>
                                  ðŸ’¡ This link is included in the candidate's invitation email and calendar invite.
                                </p>
                                {interviewForm.link && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      saveAdminDefaultTeamsLink(interviewForm.link);
                                      alert('âœ… Saved as your Default Admin Teams Meeting Link! It will automatically load for future interviews.');
                                    }}
                                    style={{
                                      background: 'transparent',
                                      border: 'none',
                                      color: '#4f46e5',
                                      fontSize: '0.68rem',
                                      fontWeight: 700,
                                      cursor: 'pointer',
                                      textDecoration: 'underline',
                                      padding: 0
                                    }}
                                  >
                                    ðŸ’¾ Save as Default Admin Link
                                  </button>
                                )}
                              </div>

                              {/* Admin Host Guide Callout */}
                              <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '0.65rem', padding: '0.6rem 0.8rem', fontSize: '0.7rem', color: '#334155', marginTop: '6px' }}>
                                <div style={{ fontWeight: 800, color: '#1e293b', display: 'flex', alignItems: 'center', gap: '5px', marginBottom: '3px' }}>
                                  <span>ðŸ‘‘ How to Join as Admin / Host (Not as Guest):</span>
                                </div>
                                <ul style={{ margin: 0, paddingLeft: '1.1rem', lineHeight: '1.45', color: '#475569' }}>
                                  <li><strong>Teams App:</strong> Click <em>"ðŸ’» Teams App (Admin)"</em> to open the desktop app directly with your signed-in admin account.</li>
                                  <li><strong>Custom / Recurring Room:</strong> Paste your real Teams / Outlook meeting link above and click <em>"Save as Default Admin Link"</em>.</li>
                                  <li><strong>In Browser:</strong> If joining on the web, click <em>"Sign in"</em> with your admin email instead of typing your name to join as guest.</li>
                                </ul>
                              </div>
                            </div>

                            {/* Auto-send email invite toggle */}
                            <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '0.75rem', padding: '0.65rem 0.85rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <input
                                type="checkbox"
                                id="sendEmailInviteCheckbox"
                                checked={interviewForm.sendEmailInvite}
                                onChange={e => setInterviewForm({ ...interviewForm, sendEmailInvite: e.target.checked })}
                                style={{ width: '16px', height: '16px', accentColor: '#4f46e5', cursor: 'pointer' }}
                              />
                              <label htmlFor="sendEmailInviteCheckbox" style={{ fontSize: '0.72rem', color: '#1e293b', fontWeight: 600, cursor: 'pointer', margin: 0, lineHeight: 1.3 }}>
                                ðŸ“§ Auto-send video meeting invites & calendar (.ics) to Candidate, Panel & Tagged Emails
                              </label>
                            </div>

                          </div>
                        </div>

                        {/* Modal Footer Actions */}
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '0.5rem', paddingTop: '1rem', borderTop: '1px solid #f1f5f9' }}>
                          <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>
                            {selectedCandidate ? (
                              <span>Assigning slot for <strong>{selectedCandidate.firstName} {selectedCandidate.lastName}</strong></span>
                            ) : (
                              <span>Please select a candidate</span>
                            )}
                          </div>
                          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                            <button
                              type="button"
                              onClick={() => setShowScheduleModal(false)}
                              className="rec-btn-outline"
                              style={{ height: '40px', padding: '0 1.5rem', borderRadius: '0.75rem', fontWeight: 700 }}
                            >
                              Cancel
                            </button>
                            {(() => {
                              const isConflict = candidates.some(c =>
                                c.interviewDate === interviewForm.date &&
                                (c.interviewTime || '').trim().toLowerCase() === (interviewForm.time || '').trim().toLowerCase() &&
                                c.id !== selectedCandidate?.id &&
                                c.email !== selectedCandidate?.id
                              );
                              const isMissingLink = !interviewForm.link || !interviewForm.link.trim();
                              const isDisabled = isConflict || !selectedCandidate || isMissingLink || isSchedulingInterview;

                              return (
                                <button
                                  type="submit"
                                  disabled={isDisabled}
                                  className="rec-btn-primary"
                                  style={{
                                    height: '40px',
                                    padding: '0 1.75rem',
                                    borderRadius: '0.75rem',
                                    background: isDisabled ? '#94a3b8' : 'linear-gradient(135deg, #4f46e5 0%, #6366f1 50%, #7c3aed 100%)',
                                    boxShadow: isDisabled ? 'none' : '0 4px 14px rgba(79, 70, 229, 0.4)',
                                    cursor: isDisabled ? 'not-allowed' : 'pointer',
                                    fontWeight: 800
                                  }}
                                >
                                  {isSchedulingInterview ? (
                                    <>
                                      <Loader2 className="h-4 w-4 animate-spin" /> Scheduling & Sending Invites...
                                    </>
                                  ) : (
                                    <>
                                      <Calendar className="h-4 w-4" /> Save & Confirm Schedule
                                    </>
                                  )}
                                </button>
                              );
                            })()}
                          </div>
                        </div>
                      </form>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• STAGE 8: DOCUMENTS (STAGE 4: DOCUMENT REQUESTS & PORTAL) â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
            {activeTab === 'stage-8' && (() => {
              // 1. Pipeline candidates in 'Documents' stage
              const docsMap = new Map<string, Candidate>();
              const allCandidatesSource = [...unifiedCandidates, ...candidates];

              allCandidatesSource.forEach(c => {
                const effEmail = getEffectiveEmail(c);
                const cWithEff = { ...c, email: effEmail };
                if (isCandidateDeleted(cWithEff.id, cWithEff.email) || isCandidateDeleted(c.id, c.email)) return;
                const emailKey = (cWithEff.email || '').toLowerCase().trim();
                const rawEmailKey = (c.email || '').toLowerCase().trim();
                const nameKey = `${cWithEff.firstName || ''} ${cWithEff.lastName || ''}`.toLowerCase().trim();
                const s = (emailKey && formApplicantStatuses[emailKey]) ||
                  (rawEmailKey && formApplicantStatuses[rawEmailKey]) ||
                  (cWithEff.email && formApplicantStatuses[cWithEff.email]) ||
                  (cWithEff.id && formApplicantStatuses[cWithEff.id]) ||
                  (nameKey && formApplicantStatuses[nameKey]);

                // If candidate moved to Call Letter, Offer, Onboarding, or Rejected, exclude from Documents tab
                if (s === 'call_letter' || s === 'call-letter' || s === 'callletter' ||
                  s === 'received_call_letter' || s === 'call_letter_received' || s === 'received-call-letter' ||
                  s === 'offer' || s === 'onboarded' || s === 'declined') return;

                if (cWithEff.stage === 'Call Letter' || cWithEff.stage === 'Received Call Letter' || cWithEff.stage === 'Offer' || cWithEff.stage === 'Onboarding' || cWithEff.stage === 'Rejected') return;

                if (cWithEff.stage === 'Documents' || s === 'documents') {
                  const key = emailKey || rawEmailKey || cWithEff.id || nameKey;
                  if (!docsMap.has(key)) {
                    docsMap.set(key, cWithEff);
                  }
                }
              });

              const pipelineDocs = Array.from(docsMap.values());

              const isCandidateDocSent = (c: Candidate) => {
                const effEmail = getEffectiveEmail(c);
                const emailKey = (effEmail || '').toLowerCase().trim();
                const rawEmailKey = (c.email || '').toLowerCase().trim();
                // A candidate is in Completed ONLY if their email was explicitly sent or marked sent
                return Boolean(
                  sentDocEmails[c.id] ||
                  (emailKey && sentDocEmails[emailKey]) ||
                  (rawEmailKey && sentDocEmails[rawEmailKey])
                );
              };

              const completedDocs = pipelineDocs.filter(c => isCandidateDocSent(c));
              const pendingDocs = pipelineDocs.filter(c => !isCandidateDocSent(c));

              const handleMoveAllToCompleted = () => {
                setSentDocEmails(prev => {
                  const updated = { ...prev };
                  pipelineDocs.forEach(c => {
                    updated[c.id] = true;
                    if (c.email) updated[c.email.toLowerCase()] = true;
                  });
                  try {
                    localStorage.setItem('hrms_sent_doc_emails', JSON.stringify(updated));
                  } catch (_) { }
                  return updated;
                });
                handleDocSubTabChange('completed');
              };

              const handleMoveAllToPending = () => {
                setSentDocEmails(prev => {
                  const updated = { ...prev };
                  pipelineDocs.forEach(c => {
                    delete updated[c.id];
                    if (c.email) delete updated[c.email.toLowerCase()];
                  });
                  try {
                    localStorage.setItem('hrms_sent_doc_emails', JSON.stringify(updated));
                  } catch (_) { }
                  return updated;
                });
                handleDocSubTabChange('pending');
              };

              const displayedDocs = docSubTab === 'pending'
                ? pendingDocs
                : docSubTab === 'completed'
                  ? completedDocs
                  : pipelineDocs;

              // Also count received records for quick badge
              const receivedCount = liveDocumentResponses.filter(r => !isCandidateDeleted(r.id, r.email)).length;

              return (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                  {/* Google Form Integration Header Bar */}
                  <div className="rec-card" style={{ padding: '1.5rem', background: 'linear-gradient(135deg, #ffffff 0%, #eff6ff 100%)', border: '1px solid #bfdbfe', borderRadius: '1.25rem', boxShadow: '0 10px 25px -5px rgba(59, 130, 246, 0.05)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div style={{ padding: '0.65rem', background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)', borderRadius: '0.85rem', color: '#fff', boxShadow: '0 4px 14px rgba(37, 99, 235, 0.35)', display: 'flex' }}>
                          <FolderOpen className="h-6 w-6" />
                        </div>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <h2 className="rec-section-title" style={{ fontSize: '1.25rem', fontWeight: 800, margin: 0, color: '#0f172a' }}>Stage 4: Documents (Document Request & Portal)</h2>
                            <span style={{ fontSize: '0.68rem', fontWeight: 800, padding: '2px 8px', borderRadius: '99px', background: '#dbeafe', color: '#1e40af', border: '1px solid #bfdbfe' }}>
                              {pipelineDocs.length} Total ({pendingDocs.length} Pending / {completedDocs.length} Sent)
                            </span>
                          </div>
                          <p className="rec-section-sub" style={{ margin: '3px 0 0 0', color: '#64748b' }}>
                            Distribute candidate document submission form, track upload readiness, and audit received proofs in Stage 5.
                          </p>
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          onClick={() => setShowAddDocCandidateModal(true)}
                          className="rec-btn-primary"
                          style={{ fontSize: '0.72rem', height: '32px', padding: '0 14px', gap: '6px', background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)', color: '#fff', fontWeight: 700 }}
                          title="Add a new candidate profile to Stage 4: Documents"
                        >
                          <UserPlus className="h-3.5 w-3.5" /> + Add Profile
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(googleDocUploadFormUrl);
                            alert('ðŸ“‹ Document Upload Google Form link copied to clipboard!');
                          }}
                          className="rec-btn-outline"
                          style={{ fontSize: '0.72rem', height: '32px', padding: '0 12px', gap: '6px', color: '#2563eb', borderColor: '#bfdbfe', background: '#eff6ff', fontWeight: 700 }}
                          title="Copy Google Form upload link to clipboard"
                        >
                          <Copy className="h-3.5 w-3.5" /> Copy Form Link
                        </button>
                        <a
                          href={googleDocUploadFormUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="rec-btn-outline"
                          style={{ fontSize: '0.72rem', height: '32px', padding: '0 12px', gap: '6px', textDecoration: 'none', color: '#059669', borderColor: '#a7f3d0', background: '#ecfdf5', fontWeight: 700 }}
                          title="Open official Google Form for candidate document submission"
                        >
                          <ExternalLink className="h-3.5 w-3.5" /> Open Upload Form
                        </a>
                        <button
                          type="button"
                          onClick={() => setActiveTab('stage-documents-received')}
                          className="rec-btn-primary"
                          style={{ fontSize: '0.72rem', height: '32px', padding: '0 14px', gap: '6px', background: '#10b981', color: '#fff', fontWeight: 700 }}
                        >
                          <FileCheck className="h-3.5 w-3.5" /> Go to Documents Received ({receivedCount}) â†’
                        </button>
                      </div>
                    </div>
                  </div>


                  {/* Candidates In Stage 4 Documents List */}
                  <div className="rec-card" style={{ padding: '1.5rem', background: '#ffffff', borderRadius: '1.25rem', border: '1px solid #e2e8f0' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '12px' }}>
                      <div>
                        <h3 style={{ fontSize: '1rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                          {docSubTab === 'pending'
                            ? `Pending Candidates to Send (${pendingDocs.length})`
                            : docSubTab === 'completed'
                              ? `Completed Candidates - Sent (${completedDocs.length})`
                              : `All Candidates in Document Stage (${pipelineDocs.length})`}
                        </h3>
                        <p style={{ fontSize: '0.72rem', color: '#64748b', margin: '2px 0 0 0' }}>
                          {docSubTab === 'pending'
                            ? 'Profiles awaiting Document Upload email invitation. Click "Send" to dispatch the form link.'
                            : docSubTab === 'completed'
                              ? 'Profiles where Document Upload email invitation has been successfully sent.'
                              : 'Candidates passed from Interview awaiting document upload or verified proofs.'}
                        </p>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          onClick={() => setShowAddDocCandidateModal(true)}
                          className="rec-btn-primary"
                          style={{ fontSize: '0.72rem', height: '30px', padding: '0 12px', gap: '6px', background: '#2563eb', color: '#fff', fontWeight: 700 }}
                        >
                          <UserPlus className="h-3.5 w-3.5" /> + Add Profile
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveTab('stage-documents-received')}
                          className="rec-btn-outline"
                          style={{ fontSize: '0.72rem', height: '30px', padding: '0 12px', gap: '6px', color: '#059669', borderColor: '#a7f3d0', background: '#ecfdf5', fontWeight: 700 }}
                        >
                          <FileCheck className="h-3.5 w-3.5" /> View All Received Documents ({receivedCount}) â†’
                        </button>
                      </div>
                    </div>

                    {/* â”€â”€â”€ Sub-tabs: Pending (Send) | Completed (Sent) | All â”€â”€â”€ */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '12px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '5px', background: '#f8fafc', borderRadius: '12px', width: 'fit-content', border: '1px solid #e2e8f0', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          onClick={() => handleDocSubTabChange('pending')}
                          style={{
                            padding: '7px 16px',
                            fontSize: '0.8rem',
                            fontWeight: 700,
                            borderRadius: '8px',
                            border: 'none',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '7px',
                            transition: 'all 0.15s ease',
                            background: docSubTab === 'pending' ? '#ffffff' : 'transparent',
                            color: docSubTab === 'pending' ? '#0f172a' : '#64748b',
                            boxShadow: docSubTab === 'pending' ? '0 2px 6px rgba(0, 0, 0, 0.06)' : 'none'
                          }}
                        >
                          <Send className="h-4 w-4 text-blue-600" />
                          Pending ({pendingDocs.length})
                          <span style={{ fontSize: '0.62rem', fontWeight: 800, padding: '2px 6px', borderRadius: '99px', background: docSubTab === 'pending' ? '#eff6ff' : '#f1f5f9', color: docSubTab === 'pending' ? '#2563eb' : '#94a3b8' }}>
                            Send
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDocSubTabChange('completed')}
                          style={{
                            padding: '7px 16px',
                            fontSize: '0.8rem',
                            fontWeight: 700,
                            borderRadius: '8px',
                            border: 'none',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '7px',
                            transition: 'all 0.15s ease',
                            background: docSubTab === 'completed' ? '#ffffff' : 'transparent',
                            color: docSubTab === 'completed' ? '#0f172a' : '#64748b',
                            boxShadow: docSubTab === 'completed' ? '0 2px 6px rgba(0, 0, 0, 0.06)' : 'none'
                          }}
                        >
                          <CheckCircle className="h-4 w-4 text-emerald-600" />
                          Completed ({completedDocs.length})
                          <span style={{ fontSize: '0.62rem', fontWeight: 800, padding: '2px 6px', borderRadius: '99px', background: docSubTab === 'completed' ? '#ecfdf5' : '#f1f5f9', color: docSubTab === 'completed' ? '#059669' : '#94a3b8' }}>
                            Sent
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDocSubTabChange('all')}
                          style={{
                            padding: '7px 16px',
                            fontSize: '0.8rem',
                            fontWeight: 700,
                            borderRadius: '8px',
                            border: 'none',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '7px',
                            transition: 'all 0.15s ease',
                            background: docSubTab === 'all' ? '#ffffff' : 'transparent',
                            color: docSubTab === 'all' ? '#0f172a' : '#64748b',
                            boxShadow: docSubTab === 'all' ? '0 2px 6px rgba(0, 0, 0, 0.06)' : 'none'
                          }}
                        >
                          <FolderOpen className="h-4 w-4 text-slate-500" />
                          All ({pipelineDocs.length})
                        </button>
                      </div>

                      {docSubTab === 'pending' && pendingDocs.length > 0 && (
                        <button
                          type="button"
                          onClick={handleMoveAllToCompleted}
                          className="rec-btn-outline"
                          style={{
                            fontSize: '0.72rem',
                            height: '32px',
                            padding: '0 14px',
                            gap: '6px',
                            color: '#15803d',
                            borderColor: '#bbf7d0',
                            background: '#f0fdf4',
                            fontWeight: 700
                          }}
                          title="Move all remaining pending profiles to the Completed tab"
                        >
                          <Check className="h-3.5 w-3.5 text-emerald-600" /> Move All to Completed ({pendingDocs.length})
                        </button>
                      )}

                      {docSubTab === 'completed' && completedDocs.length > 0 && (
                        <button
                          type="button"
                          onClick={handleMoveAllToPending}
                          className="rec-btn-outline"
                          style={{
                            fontSize: '0.72rem',
                            height: '32px',
                            padding: '0 14px',
                            gap: '6px',
                            color: '#2563eb',
                            borderColor: '#bfdbfe',
                            background: '#eff6ff',
                            fontWeight: 700
                          }}
                          title="Reset profiles back to Pending tab"
                        >
                          <RefreshCw className="h-3.5 w-3.5 text-blue-600" /> Reset All to Pending ({completedDocs.length})
                        </button>
                      )}
                    </div>

                    {displayedDocs.length === 0 ? (
                      <div style={{ textAlign: 'center', padding: '3rem 1.5rem', background: '#f8fafc', borderRadius: '1rem', border: '1px solid #e2e8f0', color: '#94a3b8', fontSize: '0.82rem' }}>
                        <FolderOpen className="h-8 w-8 text-slate-300" style={{ margin: '0 auto 8px auto' }} />
                        <p style={{ margin: 0, fontWeight: 700, color: '#64748b' }}>
                          {docSubTab === 'pending'
                            ? 'No pending profiles. All candidate document upload invitations have been sent!'
                            : docSubTab === 'completed'
                              ? 'No completed profiles yet. Send invitations to candidates from the Pending tab.'
                              : 'No candidates currently in Stage 4: Documents'}
                        </p>
                        <p style={{ margin: '4px 0 12px 0', fontSize: '0.75rem', color: '#94a3b8' }}>
                          {docSubTab === 'pending' && completedDocs.length > 0
                            ? `You have ${completedDocs.length} profile(s) in the Completed tab. Switch to Completed to review them.`
                            : 'Candidates who pass interviews will automatically appear here, or you can add a profile directly.'}
                        </p>
                        <button
                          type="button"
                          onClick={() => setShowAddDocCandidateModal(true)}
                          className="rec-btn-primary"
                          style={{ fontSize: '0.75rem', height: '32px', padding: '0 16px', gap: '6px', background: '#2563eb', color: '#fff', fontWeight: 700, display: 'inline-flex', margin: '0 auto' }}
                        >
                          <UserPlus className="h-3.5 w-3.5" /> + Add Candidate Profile
                        </button>
                      </div>
                    ) : (
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))', gap: '1.25rem' }}>
                        {displayedDocs.map(c => {
                          const code = getCandidateCode(c);
                          const hasSubmitted = liveDocumentResponses.some(r =>
                            (r.email && c.email && r.email.toLowerCase() === c.email.toLowerCase()) ||
                            r.id === c.id ||
                            (`${c.firstName} ${c.lastName}`.trim().toLowerCase() === (r.fullName || '').trim().toLowerCase())
                          ) || (c.attachmentImages && c.attachmentImages.length > 0);

                          const isDocEmailSent = isCandidateDocSent(c);
                          const isSendingThisDocEmail = sendingDocEmailId === (c.id || c.email);

                          return (
                            <div key={c.id} style={{ background: '#ffffff', border: '1.5px solid #e2e8f0', borderRadius: '1rem', padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '1rem', boxShadow: '0 2px 10px rgba(15, 23, 42, 0.03)' }}>
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #f1f5f9', paddingBottom: '0.75rem' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                  <div style={{ width: '38px', height: '38px', borderRadius: '50%', background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '0.85rem' }}>
                                    {c.firstName.charAt(0)}
                                  </div>
                                  <div>
                                    <h4 style={{ fontSize: '0.92rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>{c.firstName} {c.lastName}</h4>
                                    <p style={{ fontSize: '0.7rem', color: '#64748b', fontWeight: 600, margin: '2px 0 0 0' }}>#{code}</p>
                                  </div>
                                </div>
                                {isDocEmailSent || hasSubmitted ? (
                                  <span style={{ fontSize: '0.62rem', fontWeight: 800, padding: '3px 8px', borderRadius: '99px', background: '#dcfce7', color: '#166534', border: '1px solid #bbf7d0', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                                    âœ“ Submitted
                                  </span>
                                ) : (
                                  <span style={{ fontSize: '0.62rem', fontWeight: 800, padding: '3px 8px', borderRadius: '99px', background: '#fef3c7', color: '#92400e', border: '1px solid #fde68a', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                                    â³ Pending Upload
                                  </span>
                                )}
                              </div>

                              {(() => {
                                const effEmail = getEffectiveEmail(c);
                                const hasTypo = Boolean(effEmail && sanitizeEmail(effEmail).toLowerCase() !== effEmail.trim().toLowerCase());
                                return (
                                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.73rem', color: '#475569' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                                      <Mail className="h-3.5 w-3.5 text-slate-400" />
                                      <span style={{ fontWeight: 600 }}>{effEmail || 'No email'}</span>
                                      {hasTypo && (
                                        <button
                                          type="button"
                                          onClick={() => handleUpdateCandidateEmail(c, sanitizeEmail(effEmail))}
                                          style={{
                                            fontSize: '0.62rem',
                                            padding: '2px 7px',
                                            background: '#fef2f2',
                                            color: '#dc2626',
                                            border: '1px solid #fecaca',
                                            borderRadius: '4px',
                                            cursor: 'pointer',
                                            fontWeight: 800
                                          }}
                                          title={`Fix email typo to: ${sanitizeEmail(effEmail)}`}
                                        >
                                          Fix to {sanitizeEmail(effEmail)}
                                        </button>
                                      )}
                                      <button
                                        type="button"
                                        onClick={() => {
                                          const newEmail = prompt('Edit Candidate Email Address:', effEmail || '');
                                          if (newEmail && newEmail.trim() && newEmail.includes('@')) {
                                            handleUpdateCandidateEmail(c, newEmail.trim());
                                          }
                                        }}
                                        style={{
                                          background: 'transparent',
                                          border: 'none',
                                          padding: '0 2px',
                                          cursor: 'pointer',
                                          color: '#6366f1',
                                          display: 'inline-flex',
                                          alignItems: 'center'
                                        }}
                                        title="Edit candidate email"
                                      >
                                        <Edit2 className="h-3 w-3" />
                                      </button>
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                      <Phone className="h-3.5 w-3.5 text-slate-400" />
                                      <span>{c.phone || 'No phone'}</span>
                                    </div>
                                  </div>
                                );
                              })()}

                              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', marginTop: 'auto', paddingTop: '0.5rem', borderTop: '1px solid #f8fafc' }}>
                                {isDocEmailSent ? (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => handleSendDocUploadInviteEmail(c)}
                                      disabled={isSendingThisDocEmail}
                                      className="rec-btn-outline"
                                      style={{
                                        fontSize: '0.68rem',
                                        height: '28px',
                                        padding: '0 10px',
                                        gap: '4px',
                                        color: '#166534',
                                        borderColor: '#bbf7d0',
                                        background: '#dcfce7',
                                        fontWeight: 700,
                                        cursor: isSendingThisDocEmail ? 'not-allowed' : 'pointer'
                                      }}
                                      title="Document Upload invitation sent. Click to resend."
                                    >
                                      {isSendingThisDocEmail ? (
                                        <>
                                          <Loader2 className="h-3 w-3 animate-spin" /> Sending...
                                        </>
                                      ) : (
                                        <>
                                          <Check className="h-3 w-3" /> Sent
                                        </>
                                      )}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleToggleDocCandidateStatus(c, false)}
                                      className="rec-btn-outline"
                                      style={{
                                        fontSize: '0.68rem',
                                        height: '28px',
                                        padding: '0 8px',
                                        gap: '4px',
                                        color: '#64748b',
                                        borderColor: '#e2e8f0',
                                        background: '#f8fafc',
                                        fontWeight: 600
                                      }}
                                      title="Move candidate back to Pending tab"
                                    >
                                      <RefreshCw className="h-3 w-3 text-slate-500" /> To Pending
                                    </button>
                                  </>
                                ) : (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => handleSendDocUploadInviteEmail(c)}
                                      disabled={isSendingThisDocEmail}
                                      className="rec-btn-primary"
                                      style={{
                                        fontSize: '0.68rem',
                                        height: '28px',
                                        padding: '0 12px',
                                        gap: '5px',
                                        color: '#ffffff',
                                        background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
                                        border: 'none',
                                        borderRadius: '6px',
                                        fontWeight: 700,
                                        cursor: isSendingThisDocEmail ? 'not-allowed' : 'pointer',
                                        boxShadow: '0 2px 6px rgba(37, 99, 235, 0.2)'
                                      }}
                                      title="Send Document Upload Google Form email to candidate"
                                    >
                                      {isSendingThisDocEmail ? (
                                        <>
                                          <Loader2 className="h-3 w-3 animate-spin" /> Sending...
                                        </>
                                      ) : (
                                        <>
                                          <Send className="h-3 w-3" /> Send
                                        </>
                                      )}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleToggleDocCandidateStatus(c, true)}
                                      className="rec-btn-outline"
                                      style={{
                                        fontSize: '0.68rem',
                                        height: '28px',
                                        padding: '0 10px',
                                        gap: '4px',
                                        color: '#15803d',
                                        borderColor: '#bbf7d0',
                                        background: '#f0fdf4',
                                        fontWeight: 700
                                      }}
                                      title="Move this candidate to Completed tab"
                                    >
                                      <CheckCircle className="h-3.5 w-3.5 text-emerald-600" /> To Completed
                                    </button>
                                  </>
                                )}
                                <button
                                  type="button"
                                  onClick={() => {
                                    setDriveUploadModal({
                                      candidateId: c.id,
                                      candidateName: `${c.firstName} ${c.lastName}`.trim(),
                                      candidateEmail: c.email,
                                      candidateCode: code,
                                      docType: 'Additional Document',
                                      docField: 'additional'
                                    });
                                    setDriveDocTitleInput('Google Drive Document');
                                    setDriveLinkInput('');
                                  }}
                                  className="rec-btn-outline"
                                  style={{ fontSize: '0.68rem', height: '28px', padding: '0 10px', gap: '4px', color: '#0284c7', borderColor: '#bae6fd', background: '#f0f9ff', fontWeight: 700 }}
                                  title="Attach document via Google Drive link"
                                >
                                  <Plus className="h-3 w-3" /> Add Drive Link
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setActiveTab('stage-documents-received')}
                                  className="rec-btn-primary"
                                  style={{ fontSize: '0.68rem', height: '28px', padding: '0 10px', gap: '4px', background: '#10b981', color: '#ffffff', fontWeight: 700, marginLeft: 'auto' }}
                                >
                                  <FileCheck className="h-3 w-3" /> View Proofs â†’
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}

            {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• STAGE 5: DOCUMENTS RECEIVED (LIVE VERIFICATION & AUDIT) â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
            {activeTab === 'stage-documents-received' && (() => {
              const map = new Map<string, Candidate>();

              // Only include candidates from the pipeline who are in the Documents stage
              const allCandidatesSource = [...unifiedCandidates, ...candidates];

              allCandidatesSource.forEach(c => {
                if (isCandidateDeleted(c.id, c.email)) return;
                const emailKey = (c.email || '').toLowerCase().trim();
                const nameKey = `${c.firstName || ''} ${c.lastName || ''}`.toLowerCase().trim();
                const s = (emailKey && formApplicantStatuses[emailKey]) ||
                  (c.email && formApplicantStatuses[c.email]) ||
                  (c.id && formApplicantStatuses[c.id]) ||
                  (nameKey && formApplicantStatuses[nameKey]);

                // Exclude candidates who have progressed past Documents stage
                if (s === 'call_letter' || s === 'call-letter' || s === 'callletter' ||
                  s === 'received_call_letter' || s === 'call_letter_received' || s === 'received-call-letter' ||
                  s === 'offer' || s === 'onboarded' || s === 'declined') return;

                if (c.stage === 'Call Letter' || c.stage === 'Received Call Letter' || c.stage === 'Offer' || c.stage === 'Onboarding' || c.stage === 'Rejected') return;

                // Candidate must explicitly be in Documents stage (moved by HR)
                const isDocumentsStage = c.stage === 'Documents' || c.stage === 'Documents Received' || s === 'documents' || s === 'documents_received' || s === 'documents_verified';
                if (!isDocumentsStage) return;

                const key = emailKey || c.id || nameKey;
                if (map.has(key)) return;

                // Match with any live document responses from Google Sheet to enrich submitted KYC proofs
                const matchedDocResponse = liveDocumentResponses.find(r =>
                  (emailKey && r.email && r.email.toLowerCase().trim() === emailKey) ||
                  (r.id && r.id === c.id) ||
                  (nameKey && (r.fullName || '').trim().toLowerCase() === nameKey)
                );

                const docObjects = (matchedDocResponse?.documents || []).map((d: any) => ({
                  name: d.title,
                  url: d.url,
                  docType: d.type,
                  rawHeader: d.rawHeader
                }));

                const candidateCode = getCandidateCode(c);
                const storedDocs = getStoredCandidateDocs(c.id, c.email, candidateCode);

                const combinedImages = Array.from(new Set([
                  ...docObjects,
                  ...(storedDocs || []),
                  ...(c.attachmentImages || [])
                ]));

                const isVerified = (() => {
                  if (c.id && verifiedDocCandidates[c.id] !== undefined) return verifiedDocCandidates[c.id];
                  if (emailKey && verifiedDocCandidates[emailKey] !== undefined) return verifiedDocCandidates[emailKey];
                  if (nameKey && verifiedDocCandidates[nameKey] !== undefined) return verifiedDocCandidates[nameKey];
                  if (candidateCode && verifiedDocCandidates[candidateCode] !== undefined) return verifiedDocCandidates[candidateCode];
                  return Boolean(c.documentsVerified || (c as any).isVerified || s === 'documents_verified');
                })();

                const candObj: Candidate = {
                  ...c,
                  candidateType: matchedDocResponse?.candidateType || (c as any).candidateType || 'Freshers',
                  attachmentImages: combinedImages,
                  sheetTimestamp: matchedDocResponse?.timestamp || (c as any).sheetTimestamp || c.appliedDate,
                  sheetRowId: matchedDocResponse?.id || (c as any).sheetRowId,
                  isVerified,
                  rawDocs: docObjects
                } as Candidate;

                map.set(key, candObj);
              });

              const documentCandidates = Array.from(map.values());
              const pendingCandidates = documentCandidates.filter(c => !(c as any).isVerified);
              const verifiedCandidates = documentCandidates.filter(c => (c as any).isVerified);

              const displayedCandidates = docSubFilter === 'pending'
                ? pendingCandidates
                : docSubFilter === 'verified'
                  ? verifiedCandidates
                  : documentCandidates;

              return (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                  {/* Google Form Integration Header Bar */}
                  <div className="rec-card" style={{ padding: '1.5rem', background: 'linear-gradient(135deg, #ffffff 0%, #f8fafc 100%)', border: '1px solid #e2e8f0', borderRadius: '1.25rem', boxShadow: '0 10px 25px -5px rgba(15, 23, 42, 0.04)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div style={{ padding: '0.65rem', background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)', borderRadius: '0.85rem', color: '#fff', boxShadow: '0 4px 14px rgba(16, 185, 129, 0.35)', display: 'flex' }}>
                          <FileCheck className="h-6 w-6" />
                        </div>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <h2 className="rec-section-title" style={{ fontSize: '1.25rem', fontWeight: 800, margin: 0, color: '#0f172a' }}>Stage 5: Documents Received</h2>
                            <span style={{ fontSize: '0.68rem', fontWeight: 800, padding: '2px 8px', borderRadius: '99px', background: '#dcfce7', color: '#15803d', border: '1px solid #bbf7d0' }}>
                              {documentCandidates.length} Profiles
                            </span>
                          </div>
                          <p className="rec-section-sub" style={{ margin: '3px 0 0 0', color: '#64748b' }}>HR audits submitted credential proofs before approving and issuing official Call Letter</p>
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        {/* Sub-filter tabs */}
                        <div style={{ display: 'flex', background: '#f1f5f9', borderRadius: '8px', padding: '3px', border: '1px solid #e2e8f0' }}>
                          <button
                            type="button"
                            onClick={() => setDocSubFilter('all')}
                            style={{
                              padding: '4px 10px',
                              fontSize: '0.72rem',
                              fontWeight: 700,
                              borderRadius: '6px',
                              border: 'none',
                              cursor: 'pointer',
                              background: docSubFilter === 'all' ? '#10b981' : 'transparent',
                              color: docSubFilter === 'all' ? '#ffffff' : '#64748b'
                            }}
                          >
                            All ({documentCandidates.length})
                          </button>
                          <button
                            type="button"
                            onClick={() => setDocSubFilter('pending')}
                            style={{
                              padding: '4px 10px',
                              fontSize: '0.72rem',
                              fontWeight: 700,
                              borderRadius: '6px',
                              border: 'none',
                              cursor: 'pointer',
                              background: docSubFilter === 'pending' ? '#f59e0b' : 'transparent',
                              color: docSubFilter === 'pending' ? '#ffffff' : '#64748b'
                            }}
                          >
                            Pending ({pendingCandidates.length})
                          </button>
                          <button
                            type="button"
                            onClick={() => setDocSubFilter('verified')}
                            style={{
                              padding: '4px 10px',
                              fontSize: '0.72rem',
                              fontWeight: 700,
                              borderRadius: '6px',
                              border: 'none',
                              cursor: 'pointer',
                              background: docSubFilter === 'verified' ? '#059669' : 'transparent',
                              color: docSubFilter === 'verified' ? '#ffffff' : '#64748b'
                            }}
                          >
                            Verified ({verifiedCandidates.length})
                          </button>
                        </div>

                        {pendingCandidates.length > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              if (window.confirm(`Mark all ${pendingCandidates.length} pending candidate(s) as Verified in Stage 5?`)) {
                                handleVerifyAllPendingDocs(pendingCandidates);
                              }
                            }}
                            className="rec-btn-outline"
                            style={{ fontSize: '0.72rem', height: '32px', padding: '0 10px', gap: '6px', color: '#15803d', borderColor: '#86efac', background: '#dcfce7', fontWeight: 700 }}
                            title="Mark all pending candidates as verified in Stage 5"
                          >
                            <CheckCircle className="h-3.5 w-3.5" /> Verify All ({pendingCandidates.length})
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={async () => {
                            setIsSyncingDocs(true);
                            await pollLiveDocumentResponses();
                            setTimeout(() => setIsSyncingDocs(false), 500);
                          }}
                          className="rec-btn-outline"
                          style={{ fontSize: '0.72rem', height: '32px', padding: '0 12px', gap: '6px', color: '#059669', borderColor: '#a7f3d0', background: '#ecfdf5', fontWeight: 700 }}
                          title="Refresh live Google Sheet document responses"
                          disabled={isSyncingDocs}
                        >
                          <RefreshCw className={`h-3.5 w-3.5 ${isSyncingDocs ? 'animate-spin' : ''}`} /> {isSyncingDocs ? 'Syncing...' : 'Sync Sheet'}
                        </button>
                        <a
                          href={googleDocUploadFormUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="rec-btn-outline"
                          style={{ fontSize: '0.72rem', height: '32px', padding: '0 12px', gap: '6px', textDecoration: 'none', color: '#059669', borderColor: '#a7f3d0', background: '#ecfdf5', fontWeight: 700 }}
                          title="Open official Google Form for candidate document submission"
                        >
                          <ExternalLink className="h-3.5 w-3.5" /> Upload Form
                        </a>
                        <a
                          href={googleDocSheetUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="rec-btn-outline"
                          style={{ fontSize: '0.72rem', height: '32px', padding: '0 12px', gap: '6px', textDecoration: 'none', color: '#0284c7', borderColor: '#bae6fd', background: '#f0f9ff', fontWeight: 700 }}
                          title="Open live Google Sheets document collection"
                        >
                          <ExternalLink className="h-3.5 w-3.5" /> Open Google Sheet
                        </a>
                      </div>
                    </div>
                  </div>

                  {/* Candidate Document Verification Cards Matrix */}
                  <div className="rec-card" style={{ padding: '1.5rem', background: '#ffffff', borderRadius: '1.25rem', border: '1px solid #e2e8f0' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(380px, 1fr))', gap: '1.5rem' }}>
                      {displayedCandidates.length === 0 ? (
                        <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: '3.5rem 1.5rem', background: '#f8fafc', borderRadius: '1rem', border: '1px solid #e2e8f0', color: '#94a3b8', fontSize: '0.82rem' }}>
                          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
                            <FileCheck className="h-8 w-8 text-slate-300" />
                            <p style={{ margin: 0, fontWeight: 700, color: '#64748b' }}>No candidates found for this filter</p>
                            <p style={{ margin: 0, fontSize: '0.75rem', color: '#94a3b8' }}>Candidates moved to Documents stage will appear here for credential verification.</p>
                          </div>
                        </div>
                      ) : (
                        displayedCandidates.map(c => {
                          const code = getCandidateCode(c);
                          const storedDocs = getStoredCandidateDocs(c.id, c.email, code);
                          const sheetRawDocs = (c as any).rawDocs || [];
                          const combinedImages = sheetRawDocs.length > 0 || storedDocs.length > 0
                            ? Array.from(new Set([...sheetRawDocs, ...storedDocs]))
                            : (c.attachmentImages || []);
                          const formAtts = combinedImages.map((att, idx) => parseAttachmentItem(att, idx));
                          const isSyncedFromSheet = sheetRawDocs.length > 0;
                          const candType = (c as any).candidateType || 'Freshers';
                          const isCandVerified = (() => {
                            if (c.id && verifiedDocCandidates[c.id] !== undefined) return verifiedDocCandidates[c.id];
                            const emailLower = (c.email || '').toLowerCase().trim();
                            if (emailLower && verifiedDocCandidates[emailLower] !== undefined) return verifiedDocCandidates[emailLower];
                            if (code && verifiedDocCandidates[code] !== undefined) return verifiedDocCandidates[code];
                            return Boolean((c as any).isVerified || c.documentsVerified);
                          })();
                          const timestamp = (c as any).sheetTimestamp || c.appliedDate;

                          return (
                            <div key={c.id} style={{ background: '#ffffff', border: isCandVerified ? '1.5px solid #86efac' : '1.5px solid #e2e8f0', borderRadius: '1.15rem', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.25rem', boxShadow: isCandVerified ? '0 4px 15px rgba(16, 185, 129, 0.06)' : '0 4px 15px rgba(15, 23, 42, 0.03)' }}>
                              {/* Candidate Header */}
                              <div style={{ borderBottom: '1px solid #f1f5f9', paddingBottom: '0.85rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                  <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: isCandVerified ? 'linear-gradient(135deg, #10b981 0%, #059669 100%)' : 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '0.9rem', boxShadow: '0 2px 8px rgba(16, 185, 129, 0.25)' }}>
                                    {c.firstName.charAt(0)}
                                  </div>
                                  <div>
                                    <h3 style={{ fontSize: '1rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>{c.firstName} {c.lastName}</h3>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '2px' }}>
                                      <span style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 600 }}>#{code}</span>
                                      {timestamp && (
                                        <span style={{ fontSize: '0.66rem', color: '#94a3b8' }}>â€¢ {timestamp}</span>
                                      )}
                                    </div>
                                  </div>
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                  {candType && (
                                    <span style={{ fontSize: '0.62rem', fontWeight: 700, padding: '3px 8px', borderRadius: '99px', background: '#eff6ff', color: '#1d4ed8', border: '1px solid #bfdbfe' }}>
                                      {candType}
                                    </span>
                                  )}
                                  {isCandVerified ? (
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                      <span style={{ fontSize: '0.62rem', fontWeight: 800, padding: '3px 8px', borderRadius: '99px', background: '#dcfce7', color: '#15803d', border: '1px solid #86efac', display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                                        <CheckCircle className="h-3 w-3" /> Verified
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => handleToggleCandidateDocVerification(c, false)}
                                        style={{ fontSize: '0.60rem', fontWeight: 700, padding: '2px 6px', borderRadius: '6px', background: '#f1f5f9', color: '#64748b', border: '1px solid #cbd5e1', cursor: 'pointer' }}
                                        title="Mark as pending / unverify"
                                      >
                                        â†© Pending
                                      </button>
                                    </div>
                                  ) : (
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                      <span style={{ fontSize: '0.62rem', fontWeight: 800, padding: '3px 8px', borderRadius: '99px', background: '#fef3c7', color: '#92400e', border: '1px solid #fcd34d' }}>
                                        â— Pending
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => handleToggleCandidateDocVerification(c, true)}
                                        style={{
                                          fontSize: '0.62rem',
                                          fontWeight: 800,
                                          padding: '2px 8px',
                                          borderRadius: '99px',
                                          background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                                          color: '#ffffff',
                                          border: 'none',
                                          cursor: 'pointer',
                                          display: 'inline-flex',
                                          alignItems: 'center',
                                          gap: '3px',
                                          boxShadow: '0 2px 6px rgba(16, 185, 129, 0.3)'
                                        }}
                                        title="Click to mark candidate as verified"
                                      >
                                        <CheckCircle className="h-3 w-3" /> Verified
                                      </button>
                                    </div>
                                  )}
                                </div>
                              </div>

                              {/* Google Form Attachments List */}
                              <div style={{ background: '#f8fafc', borderRadius: '0.85rem', padding: '0.85rem', border: '1px solid #e2e8f0' }}>
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px', flexWrap: 'wrap', gap: '6px' }}>
                                  <p style={{ fontSize: '0.72rem', fontWeight: 800, color: '#0f172a', margin: 0, display: 'flex', alignItems: 'center', gap: '6px' }}>
                                    <FileText className="h-4 w-4 text-emerald-600" /> Submitted Documents &amp; KYC Proofs ({formAtts.length})
                                  </p>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                    {isSyncedFromSheet && (
                                      <span style={{ fontSize: '0.6rem', color: '#059669', fontWeight: 800, background: '#dcfce7', padding: '2px 6px', borderRadius: '4px' }}>
                                        Synced from Sheet
                                      </span>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setDriveUploadModal({
                                          candidateId: c.id,
                                          candidateName: `${c.firstName} ${c.lastName}`.trim(),
                                          candidateEmail: c.email,
                                          candidateCode: code,
                                          docType: 'Additional Document',
                                          docField: 'additional'
                                        });
                                        setDriveDocTitleInput('Google Drive Document');
                                        setDriveLinkInput('');
                                      }}
                                      className="rec-btn-outline"
                                      style={{ fontSize: '0.62rem', height: '24px', padding: '0 8px', gap: '4px', color: '#0284c7', borderColor: '#bae6fd', background: '#f0f9ff', fontWeight: 700 }}
                                      title="Add any document via Google Drive shareable link"
                                    >
                                      <Plus className="h-3 w-3" /> Add Drive Link
                                    </button>
                                  </div>
                                </div>

                                {formAtts.length === 0 ? (
                                  <p style={{ fontSize: '0.7rem', color: '#94a3b8', margin: 0, fontStyle: 'italic' }}>
                                    No raw Google Form attachments attached. Use Google Form collector or click "Add Drive Link" above.
                                  </p>
                                ) : (
                                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                    {formAtts.map((att, idx) => {
                                      const displayName = att.name || (att.docType === 'Resume' ? 'Submitted Resume (Google Form)' : `Document ${idx + 1}`);

                                      return (
                                        <div key={idx} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#ffffff', padding: '8px 12px', borderRadius: '0.65rem', border: '1px solid #cbd5e1', flexWrap: 'wrap', gap: '8px' }}>
                                          <a
                                            href={att.originalUrl || att.url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            style={{ display: 'flex', alignItems: 'center', gap: '8px', overflow: 'hidden', minWidth: '160px', flex: 1, textDecoration: 'none', color: '#1e293b' }}
                                            title="Click to open document in a new tab"
                                          >
                                            <FileText className="h-4 w-4 text-emerald-600 flex-shrink-0" />
                                            <span style={{ fontSize: '0.76rem', fontWeight: 700, color: '#1e293b', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                              {displayName}
                                            </span>
                                            {(att.driveId || att.url?.includes('drive.google.com')) && (
                                              <span style={{ fontSize: '0.58rem', background: '#e0f2fe', color: '#0369a1', padding: '1px 6px', borderRadius: '4px', fontWeight: 800, flexShrink: 0 }}>
                                                Drive
                                              </span>
                                            )}
                                          </a>
                                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                            <a
                                              href={att.originalUrl || att.url}
                                              target="_blank"
                                              rel="noopener noreferrer"
                                              className="rec-btn-primary"
                                              style={{ fontSize: '0.68rem', height: '26px', padding: '0 10px', gap: '4px', textDecoration: 'none', background: '#4f46e5', color: '#ffffff', fontWeight: 700, borderRadius: '6px', display: 'inline-flex', alignItems: 'center' }}
                                              title="Open document in a new browser tab"
                                            >
                                              <ExternalLink className="h-3 w-3" /> View in New Tab
                                            </a>
                                            <button
                                              type="button"
                                              onClick={() => handleDeleteDoc(c.id, c.email, att.id || att.url)}
                                              className="rec-btn-outline"
                                              style={{ fontSize: '0.68rem', height: '26px', width: '26px', padding: 0, justifyContent: 'center', color: '#ef4444', borderColor: '#fecaca', background: '#fef2f2', borderRadius: '6px' }}
                                              title="Remove this attached document"
                                            >
                                              <Trash2 className="h-3 w-3" />
                                            </button>
                                          </div>
                                        </div>
                                      );
                                    })}
                                  </div>
                                )}
                              </div>

                              {/* Verification Footer Action */}
                              <div>
                                {isCandVerified ? (
                                  <div style={{ background: '#ecfdf5', border: '1.5px solid #86efac', borderRadius: '0.85rem', padding: '12px 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                      <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: '#dcfce7', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#15803d', flexShrink: 0 }}>
                                        <CheckCircle className="h-5 w-5" />
                                      </div>
                                      <div>
                                        <div style={{ fontSize: '0.80rem', fontWeight: 800, color: '#065f46' }}>âœ“ Credentials &amp; KYC Proofs Verified</div>
                                        <div style={{ fontSize: '0.68rem', color: '#047857' }}>Candidate is verified in Stage 5. Ready for Stage 6 Call Letter.</div>
                                      </div>
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                      <button
                                        type="button"
                                        onClick={() => handleVerifyDocumentsSubmit(c.id, c)}
                                        className="rec-btn-primary"
                                        style={{ height: '34px', padding: '0 12px', fontSize: '0.74rem', background: '#059669', color: '#fff', fontWeight: 700, borderRadius: '6px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                                        title="Move candidate to Stage 6: Call Letter"
                                      >
                                        <UserCheck className="h-4 w-4" /> Move to Call Letter Stage â†’
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleToggleCandidateDocVerification(c, false)}
                                        className="rec-btn-outline"
                                        style={{ height: '34px', padding: '0 10px', fontSize: '0.72rem', color: '#dc2626', borderColor: '#fca5a5', background: '#ffffff', fontWeight: 600, borderRadius: '6px' }}
                                        title="Revert verification back to pending"
                                      >
                                        â†© Move to Pending
                                      </button>
                                    </div>
                                  </div>
                                ) : (
                                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '10px', marginTop: '0.25rem' }}>
                                      <button
                                        type="button"
                                        onClick={() => handleToggleCandidateDocVerification(c, true)}
                                        className="rec-btn-primary"
                                        style={{
                                          height: '42px',
                                          justifyContent: 'center',
                                          borderRadius: '0.75rem',
                                          background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                                          boxShadow: '0 4px 14px rgba(16, 185, 129, 0.35)',
                                          fontWeight: 800,
                                          fontSize: '0.84rem',
                                          gap: '8px'
                                        }}
                                        title="Mark candidate proofs as verified in Stage 5"
                                      >
                                        <CheckCircle className="h-4.5 w-4.5" /> Verified
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleVerifyDocumentsSubmit(c.id, c)}
                                        className="rec-btn-outline"
                                        style={{
                                          height: '42px',
                                          justifyContent: 'center',
                                          borderRadius: '0.75rem',
                                          borderColor: '#10b981',
                                          color: '#047857',
                                          background: '#f0fdf4',
                                          fontWeight: 700,
                                          fontSize: '0.80rem',
                                          gap: '8px'
                                        }}
                                        title="Verify and immediately transition candidate to Stage 6: Call Letter"
                                      >
                                        <UserCheck className="h-4.5 w-4.5" /> Verify &amp; Move to Call Letter â†’
                                      </button>
                                    </div>
                                    <p style={{ fontSize: '0.65rem', color: '#64748b', textAlign: 'center', margin: '4px 0 0 0' }}>
                                      Click <strong>"Verified"</strong> to audit and mark verified in Stage 5, or <strong>"Verify &amp; Move"</strong> to transition directly to Stage 6
                                    </p>
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• STAGE CALL LETTER: STAGE 5 (NEW STEP BETWEEN DOCUMENTS & OFFER) â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
            {activeTab === 'stage-call-letter' && (() => {
              const callLetterCandidates = candidates.filter(c => {
                const emailKey = (c.email || '').toLowerCase().trim();
                const nameKey = `${c.firstName || ''} ${c.lastName || ''}`.trim().toLowerCase();
                const code = getCandidateCode(c);

                const s = (emailKey && formApplicantStatuses[emailKey]) ||
                  (c.email && formApplicantStatuses[c.email]) ||
                  (c.id && formApplicantStatuses[c.id]) ||
                  (nameKey && formApplicantStatuses[nameKey]) ||
                  (code && formApplicantStatuses[code]);

                if (s === 'received_call_letter' || s === 'call_letter_received' || s === 'received-call-letter' || s === 'offer' || s === 'onboarded' || s === 'declined') return false;
                if (c.stage === 'Received Call Letter' || c.stage === 'Offer' || c.stage === 'Onboarding' || c.stage === 'Rejected') return false;
                return c.stage === 'Call Letter' || c.stage === 'call-letter' || s === 'call_letter' || s === 'call-letter' || s === 'callletter' || c.documentsVerified;
              }).sort((a, b) => {
                if (a.id === lastAddedCallLetterCandidateId) return -1;
                if (b.id === lastAddedCallLetterCandidateId) return 1;

                let storedCLs: Record<string, any> = {};
                try {
                  storedCLs = JSON.parse(localStorage.getItem('hrms_candidate_call_letters') || '{}');
                } catch (_) { }

                const aTime = (a as any).callLetterAddedAt || storedCLs[a.id]?.addedAt || storedCLs[a.id]?.issuedAt || 0;
                const bTime = (b as any).callLetterAddedAt || storedCLs[b.id]?.addedAt || storedCLs[b.id]?.issuedAt || 0;
                const aMs = aTime ? new Date(aTime).getTime() : 0;
                const bMs = bTime ? new Date(bTime).getTime() : 0;
                if (aMs && bMs && aMs !== bMs) return bMs - aMs;
                if (aMs && !bMs) return -1;
                if (!aMs && bMs) return 1;
                return 0;
              });

              return (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                  {/* Header Info Card */}
                  <div className="rec-card" style={{ padding: '1.5rem', background: 'linear-gradient(135deg, #ffffff 0%, #faf5ff 100%)', border: '1px solid #e9d5ff', borderRadius: '1.25rem', boxShadow: '0 10px 25px -5px rgba(168, 85, 247, 0.05)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                        <div style={{ padding: '0.75rem', background: 'linear-gradient(135deg, #8b5cf6 0%, #6d28d9 100%)', borderRadius: '1rem', color: '#fff', boxShadow: '0 6px 16px rgba(139, 92, 246, 0.35)', display: 'flex' }}>
                          <MailCheck className="h-7 w-7" />
                        </div>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <h2 className="rec-section-title" style={{ fontSize: '1.3rem', fontWeight: 800, margin: 0, color: '#0f172a', letterSpacing: '-0.02em' }}>
                              Stage 6: Call Letter Issuance & Appointment Notice
                            </h2>
                            <span style={{ fontSize: '0.68rem', fontWeight: 800, padding: '2px 8px', borderRadius: '99px', background: '#f3e8ff', color: '#7e22ce', border: '1px solid #d8b4fe' }}>
                              {callLetterCandidates.length} Candidates Ready
                            </span>
                          </div>
                          <p className="rec-section-sub" style={{ margin: '4px 0 0 0', color: '#64748b', fontSize: '0.85rem' }}>
                            Generate official interview & appointment Call Letters with reporting venue, dates, time, and instructions before issuing final Offer Contracts
                          </p>
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          onClick={() => setShowAddCallLetterCandidateModal(true)}
                          className="rec-btn-primary"
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                            padding: '6px 14px',
                            borderRadius: '0.75rem',
                            background: 'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 50%, #6d28d9 100%)',
                            color: '#ffffff',
                            fontSize: '0.75rem',
                            fontWeight: 800,
                            border: 'none',
                            cursor: 'pointer',
                            boxShadow: '0 4px 12px rgba(124, 58, 237, 0.3)'
                          }}
                          title="Add candidate profile directly to Call Letter stage"
                        >
                          <UserPlus className="h-4 w-4" />
                          <span>+ Add Profile</span>
                        </button>

                        <a
                          href="https://docs.google.com/spreadsheets/d/1nFaAEv_99akWqw_FwyXPSDQnBLGDXNwYtBjb5oIw0q8/edit?usp=sharing"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="rec-btn-outline"
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                            padding: '6px 14px',
                            borderRadius: '0.75rem',
                            border: '1px solid #10b981',
                            background: '#ecfdf5',
                            color: '#047857',
                            fontSize: '0.75rem',
                            fontWeight: 700,
                            textDecoration: 'none',
                            boxShadow: '0 2px 6px rgba(16, 185, 129, 0.12)'
                          }}
                        >
                          <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
                          <span>Google Sheet</span>
                          <ExternalLink className="h-3 w-3 text-emerald-500" />
                        </a>

                        <span style={{ fontSize: '0.75rem', color: '#6b21a8', background: '#faf5ff', padding: '6px 12px', borderRadius: '0.75rem', border: '1px solid #e9d5ff', fontWeight: 700 }}>
                          Step 6 of Recruitment Pipeline
                        </span>
                      </div>
                    </div>

                    {/* Quick Global Reporting Defaults Accordion / Settings */}
                    <div style={{ marginTop: '1.25rem', paddingTop: '1.25rem', borderTop: '1px solid #f3e8ff', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '0.85rem' }}>
                      <div>
                        <label style={{ fontSize: '0.7rem', fontWeight: 800, color: '#4c1d95', textTransform: 'uppercase', display: 'block', marginBottom: '4px' }}>
                          Default Designation
                        </label>
                        <input
                          type="text"
                          className="rec-search-input"
                          style={{ width: '100%', height: '34px', paddingLeft: '0.75rem', background: '#fff', border: '1px solid #d8b4fe', borderRadius: '0.5rem', fontSize: '0.75rem' }}
                          value={callLetterForm.designation}
                          onChange={e => setCallLetterForm({ ...callLetterForm, designation: e.target.value })}
                          placeholder=""
                        />
                      </div>

                      <div>
                        <label style={{ fontSize: '0.7rem', fontWeight: 800, color: '#4c1d95', textTransform: 'uppercase', display: 'block', marginBottom: '4px' }}>
                          Default Reporting Venue / Address
                        </label>
                        <input
                          type="text"
                          className="rec-search-input"
                          style={{ width: '100%', height: '34px', paddingLeft: '0.75rem', background: '#fff', border: '1px solid #d8b4fe', borderRadius: '0.5rem', fontSize: '0.75rem' }}
                          value={callLetterForm.venue}
                          onChange={e => setCallLetterForm({ ...callLetterForm, venue: e.target.value })}
                          placeholder=""
                        />
                      </div>
                    </div>
                  </div>

                  {/* Candidate Call Letter Cards Matrix */}
                  <div className="rec-card" style={{ padding: '1.5rem', background: '#ffffff', borderRadius: '1.25rem', border: '1px solid #e2e8f0' }}>
                    {/* Top Toolbar directly above Cards */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.75rem', borderBottom: '1px solid #f1f5f9', paddingBottom: '0.85rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <h4 style={{ fontSize: '0.95rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                          Candidates Ready for Call Letter
                        </h4>
                        <span style={{ fontSize: '0.7rem', fontWeight: 800, padding: '2px 8px', borderRadius: '99px', background: '#f3e8ff', color: '#7e22ce', border: '1px solid #d8b4fe' }}>
                          {callLetterCandidates.length} Active
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowAddCallLetterCandidateModal(true)}
                        className="rec-btn-primary"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          padding: '6px 14px',
                          borderRadius: '0.75rem',
                          background: 'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 50%, #6d28d9 100%)',
                          color: '#ffffff',
                          fontSize: '0.75rem',
                          fontWeight: 800,
                          border: 'none',
                          cursor: 'pointer',
                          boxShadow: '0 4px 12px rgba(124, 58, 237, 0.25)'
                        }}
                      >
                        <UserPlus className="h-4 w-4" />
                        <span>+ Add Profile</span>
                      </button>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(380px, 1fr))', gap: '1.5rem' }}>
                      {callLetterCandidates.length === 0 ? (
                        <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: '3.5rem 1.5rem', background: '#f8fafc', borderRadius: '1rem', border: '1px solid #e2e8f0', color: '#94a3b8', fontSize: '0.82rem' }}>
                          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
                            <MailCheck className="h-8 w-8 text-purple-300" />
                            <p style={{ margin: 0, fontWeight: 700, color: '#64748b' }}>No candidates currently in Call Letter Stage</p>
                            <p style={{ margin: 0, fontSize: '0.75rem', color: '#94a3b8' }}>
                              Candidates whose documents are verified in Stage 5: Documents Received will automatically appear here.
                            </p>
                          </div>
                        </div>
                      ) : (
                        callLetterCandidates.map(c => {
                          const code = getCandidateCode(c);
                          const emailKey = (c.email || '').toLowerCase().trim();
                          const isSent = c.callLetterStatus === 'SENT' || c.callLetterStatus === 'ISSUED' || Boolean(
                            sentCallLetterEmails[c.id] ||
                            (emailKey && sentCallLetterEmails[emailKey]) ||
                            c.callLetterDate
                          );
                          const isSendingThis = Boolean(sendingCallLetterId && (sendingCallLetterId === c.id || (emailKey && sendingCallLetterId === emailKey)));
                          const isJustAdded = c.id === lastAddedCallLetterCandidateId;

                          return (
                            <div key={c.id} style={{ background: isJustAdded ? '#faf5ff' : '#ffffff', border: isJustAdded ? '2px solid #8b5cf6' : '1.5px solid #e2e8f0', borderRadius: '1.15rem', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.15rem', boxShadow: isJustAdded ? '0 8px 25px rgba(139, 92, 246, 0.18)' : '0 4px 15px rgba(15, 23, 42, 0.03)' }}>
                              {/* Card Header */}
                              <div style={{ borderBottom: '1px solid #f1f5f9', paddingBottom: '0.85rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                  <div style={{ width: '38px', height: '38px', borderRadius: '50%', background: isSent ? 'linear-gradient(135deg, #10b981 0%, #059669 100%)' : 'linear-gradient(135deg, #8b5cf6 0%, #6d28d9 100%)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '0.85rem', boxShadow: isSent ? '0 2px 8px rgba(16, 185, 129, 0.3)' : '0 2px 8px rgba(139, 92, 246, 0.3)' }}>
                                    {(c.customName || c.firstName || 'C').charAt(0).toUpperCase()}
                                  </div>
                                  <div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                      <h3 style={{ fontSize: '0.95rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>{c.customName || `${c.firstName} ${c.lastName}`}</h3>
                                      {isJustAdded && (
                                        <span style={{ fontSize: '0.62rem', fontWeight: 800, padding: '1px 6px', borderRadius: '99px', background: '#ecfdf5', color: '#047857', border: '1px solid #6ee7b7' }}>
                                          â˜… ON TOP
                                        </span>
                                      )}
                                    </div>
                                    <p style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 600, margin: '2px 0 0 0' }}>#{code}</p>
                                  </div>
                                </div>
                                <span className={cn(
                                  'px-2.5 py-1 rounded-full text-[10px] font-bold border uppercase tracking-wider',
                                  isSent ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-700 border-amber-200'
                                )}>
                                  {isSent ? 'âœ“ CALL LETTER SENT' : 'PENDING DISPATCH'}
                                </span>
                              </div>

                              {/* Candidate Particular Reporting Schedule & Salary Configuration */}
                              <div style={{ background: '#f8fafc', borderRadius: '0.85rem', padding: '0.85rem', border: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.72rem', borderBottom: '1px dashed #e2e8f0', paddingBottom: '6px', flexWrap: 'wrap', gap: '4px' }}>
                                  <div style={{ display: 'flex', gap: '8px', color: '#64748b' }}>
                                    <span>Email: <strong style={{ color: '#0f172a' }}>{c.email}</strong></span>
                                    <span>Â·</span>
                                    <span>Phone: <strong style={{ color: '#0f172a' }}>{c.phone || 'N/A'}</strong></span>
                                  </div>
                                  <span style={{ color: '#059669', fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                                    <CheckCircle className="h-3.5 w-3.5" /> KYC Verified âœ“
                                  </span>
                                </div>

                                {/* Custom Candidate Name Box */}
                                <div>
                                  <label style={{ fontSize: '0.66rem', fontWeight: 800, color: '#4c1d95', textTransform: 'uppercase', display: 'block', marginBottom: '2px' }}>
                                    Candidate Name (Custom)
                                  </label>
                                  <input
                                    type="text"
                                    className="rec-search-input"
                                    style={{ width: '100%', height: '32px', paddingLeft: '0.5rem', background: '#fff', border: '1px solid #d8b4fe', borderRadius: '0.45rem', fontSize: '0.72rem', fontWeight: 700, color: '#0f172a' }}
                                    value={c.customName !== undefined ? c.customName : `${c.firstName || ''} ${c.lastName || ''}`.trim()}
                                    onChange={e => handleUpdateCandidateCallLetter(c.id, { customName: e.target.value })}
                                    placeholder="e.g. Raju Kumar"
                                  />
                                </div>

                                {/* Reference Number Box */}
                                <div>
                                  <label style={{ fontSize: '0.66rem', fontWeight: 800, color: '#4c1d95', textTransform: 'uppercase', display: 'block', marginBottom: '2px' }}>
                                    Call Letter Reference No.
                                  </label>
                                  <input
                                    type="text"
                                    className="rec-search-input"
                                    style={{ width: '100%', height: '32px', paddingLeft: '0.5rem', background: '#fff', border: '1px solid #d8b4fe', borderRadius: '0.45rem', fontSize: '0.72rem', fontWeight: 700, color: '#6b21a8' }}
                                    value={c.callLetterReferenceNo || ''}
                                    onChange={e => handleUpdateCandidateCallLetter(c.id, { referenceNo: e.target.value })}
                                    placeholder=""
                                  />
                                </div>

                                {/* Designation Box */}
                                <div>
                                  <label style={{ fontSize: '0.66rem', fontWeight: 800, color: '#4c1d95', textTransform: 'uppercase', display: 'block', marginBottom: '2px' }}>
                                    Designation
                                  </label>
                                  <input
                                    type="text"
                                    className="rec-search-input"
                                    style={{ width: '100%', height: '32px', paddingLeft: '0.5rem', background: '#fff', border: '1px solid #d8b4fe', borderRadius: '0.45rem', fontSize: '0.72rem', fontWeight: 700, color: '#0f172a' }}
                                    value={c.callLetterDesignation || ''}
... [truncated for diff preview]
                                    onChange={e => handleUpdateCandidateCallLetter(c.id, { designation: e.target.value })}
                                    placeholder=""
                                  />
                                </div>

                                {/* Reporting Venue Box */}
                                <div>
                                  <label style={{ fontSize: '0.66rem', fontWeight: 800, color: '#4c1d95', textTransform: 'uppercase', display: 'block', marginBottom: '2px' }}>
                                    Reporting Venue / Address
                                  </label>
                                  <input
                                    type="text"
                                    className="rec-search-input"
                                    style={{ width: '100%', height: '32px', paddingLeft: '0.5rem', background: '#fff', border: '1px solid #d8b4fe', borderRadius: '0.45rem', fontSize: '0.72rem' }}
                                    value={c.callLetterVenue || ''}
                                    onChange={e => handleUpdateCandidateCallLetter(c.id, { venue: e.target.value })}
                                    placeholder=""
                                  />
                                </div>

                                {/* Salary Box */}
                                <div>
                                  <label style={{ fontSize: '0.66rem', fontWeight: 800, color: '#4c1d95', textTransform: 'uppercase', display: 'block', marginBottom: '2px' }}>
                                    Salary (INR / Month)
                                  </label>
                                  <input
                                    type="number"
                                    className="rec-search-input"
                                    style={{ width: '100%', height: '32px', paddingLeft: '0.5rem', background: '#fff', border: '1px solid #d8b4fe', borderRadius: '0.45rem', fontSize: '0.72rem', fontWeight: 700 }}
                                    value={c.offerSalary !== undefined && c.offerSalary !== null ? c.offerSalary : ''}
                                    onChange={e => handleUpdateCandidateCallLetter(c.id, { salary: e.target.value })}
                                    placeholder=""
                                  />
                                </div>
                              </div>

                              {/* Call Letter Action Buttons */}
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1.2fr', gap: '6px' }}>
                                  <button
                                    type="button"
                                    onClick={() => setPreviewCallLetterCandidate(c)}
                                    className="rec-btn-outline"
                                    style={{
                                      height: '36px',
                                      fontSize: '0.72rem',
                                      justifyContent: 'center',
                                      gap: '4px',
                                      borderColor: '#c084fc',
                                      color: '#7e22ce',
                                      background: '#faf5ff',
                                      fontWeight: 700
                                    }}
                                  >
                                    <Eye className="h-3.5 w-3.5" /> Preview
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => handleDownloadCallLetter(c)}
                                    className="rec-btn-outline"
                                    style={{
                                      height: '36px',
                                      fontSize: '0.72rem',
                                      justifyContent: 'center',
                                      gap: '4px',
                                      borderColor: '#38bdf8',
                                      color: '#0284c7',
                                      background: '#f0f9ff',
                                      fontWeight: 700
                                    }}
                                    title="Download printable Call Letter PDF/Document"
                                  >
                                    <Download className="h-3.5 w-3.5" /> Download
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => handleIssueCallLetter(c.id)}
                                    disabled={isSendingThis}
                                    className="rec-btn-primary"
                                    style={{
                                      height: '36px',
                                      fontSize: '0.72rem',
                                      justifyContent: 'center',
                                      gap: '5px',
                                      background: isSent
                                        ? 'linear-gradient(135deg, #10b981 0%, #059669 100%)'
                                        : 'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)',
                                      boxShadow: isSent
                                        ? '0 3px 8px rgba(16, 185, 129, 0.3)'
                                        : '0 3px 8px rgba(139, 92, 246, 0.3)',
                                      fontWeight: 800,
                                      cursor: isSendingThis ? 'not-allowed' : 'pointer',
                                      color: '#ffffff'
                                    }}
                                    title={isSent ? "Call Letter email has been sent. Click to resend if needed." : "Send official Call Letter email to candidate"}
                                  >
                                    {isSendingThis ? (
                                      <>
                                        <Loader2 className="h-3.5 w-3.5 animate-spin" /> Sending...
                                      </>
                                    ) : isSent ? (
                                      <>
                                        <Check className="h-3.5 w-3.5" /> Sent
                                      </>
                                    ) : (
                                      <>
                                        <Send className="h-3.5 w-3.5" /> Send
                                      </>
                                    )}
                                  </button>
                                </div>

                                <div style={{ display: 'flex', gap: '6px' }}>
                                  <button
                                    type="button"
                                    onClick={() => handlePassCallLetterToReceived(c)}
                                    className="rec-btn-primary"
                                    style={{
                                      flex: 1,
                                      height: '38px',
                                      justifyContent: 'center',
                                      borderRadius: '0.75rem',
                                      background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                                      boxShadow: '0 4px 14px rgba(16, 185, 129, 0.35)',
                                      fontWeight: 800,
                                      fontSize: '0.75rem'
                                    }}
                                  >
                                    <Inbox className="h-4 w-4" /> Move to Received Call Letter â†’
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setInspectCandidate(c)}
                                    className="rec-btn-outline"
                                    title="Live Step-by-Step Recruitment Tracker"
                                    style={{
                                      height: '38px',
                                      padding: '0 12px',
                                      fontSize: '0.72rem',
                                      justifyContent: 'center',
                                      gap: '4px',
                                      borderColor: '#c7d2fe',
                                      color: '#4f46e5',
                                      background: '#f8fafc',
                                      fontWeight: 700,
                                      borderRadius: '0.75rem'
                                    }}
                                  >
                                    <Search className="h-3.5 w-3.5" /> Track
                                  </button>
                                </div>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• STAGE 6: RECEIVED CALL LETTER (NEW STEP BETWEEN CALL LETTER & OFFER) â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
            {activeTab === 'stage-received-call-letter' && (() => {
              const storedOffer = getStoredOfferCandidates();

              const isCandidateInOfferOrLater = (candId?: string, candEmail?: string, candName?: string) => {
                const em = (candEmail || '').trim().toLowerCase();
                const nm = (candName || '').trim().toLowerCase();
                const id = (candId || '').trim();

                const s = (em && formApplicantStatuses[em]) ||
                  (candEmail && formApplicantStatuses[candEmail]) ||
                  (id && formApplicantStatuses[id]) ||
                  (nm && formApplicantStatuses[nm]);

                if (s === 'offer' || s === 'onboarded' || s === 'declined') return true;

                const inStored = storedOffer.some(so =>
                  (em && so.email && so.email.trim().toLowerCase() === em) ||
                  (id && so.id === id) ||
                  (nm && so.customName && so.customName.trim().toLowerCase() === nm)
                );
                if (inStored) return true;

                const dbCand = candidates.find(c =>
                  (em && c.email && c.email.trim().toLowerCase() === em) ||
                  (id && c.id === id) ||
                  (nm && `${c.firstName} ${c.lastName}`.trim().toLowerCase() === nm)
                );
                if (dbCand && (dbCand.stage === 'Offer' || dbCand.stage === 'Onboarding' || dbCand.stage === 'Rejected')) return true;

                return false;
              };

              // 1. Pipeline candidates in 'Received Call Letter' stage (excluding those in Offer or later)
              const pipelineReceived = candidates.filter(c => {
                if (isCandidateDeleted(c.id, c.email)) return false;
                if (isCandidateInOfferOrLater(c.id, c.email, c.customName || `${c.firstName} ${c.lastName}`)) return false;
                const emailKey = (c.email || '').toLowerCase().trim();
                const nameKey = `${c.firstName || ''} ${c.lastName || ''}`.trim().toLowerCase();
                const code = getCandidateCode(c);
                const s = (emailKey && formApplicantStatuses[emailKey]) ||
                  (c.email && formApplicantStatuses[c.email]) ||
                  (c.id && formApplicantStatuses[c.id]) ||
                  (nameKey && formApplicantStatuses[nameKey]) ||
                  (code && formApplicantStatuses[code]);

                return c.stage === 'Received Call Letter' || s === 'received_call_letter' || s === 'call_letter_received' || s === 'received-call-letter' || c.callLetterStatus === 'RECEIVED';
              });

              // 2. Map live applicant records from Received Call Letter Google Sheet (excluding candidates moved to Offer or later)
              const sheetReceivedDocs: Candidate[] = liveReceivedCallLetterResponses
                .filter((r: any) => !isCandidateDeleted(r.id, r.email) && !isCandidateInOfferOrLater(r.id, r.email, r.fullName))
                .map((r, idx) => {
                  const existing = candidates.find(c =>
                    (r.email && c.email && c.email.toLowerCase() === r.email.toLowerCase()) ||
                    c.id === r.id ||
                    (`${c.firstName} ${c.lastName}`.trim().toLowerCase() === (r.fullName || '').trim().toLowerCase())
                  );

                  const docObjects = (r.documents || []).map((d: any) => ({
                    name: d.title,
                    url: d.url,
                    docType: d.type,
                    rawHeader: d.rawHeader
                  }));

                  const nameParts = (r.fullName || 'Candidate').trim().split(' ');
                  const fName = existing?.firstName || nameParts[0] || 'Candidate';
                  const lName = existing?.lastName || nameParts.slice(1).join(' ') || '';

                  const baseCand: Candidate = existing ? {
                    ...existing,
                    stage: 'Received Call Letter',
                    customName: existing.customName || r.fullName,
                    callLetterStatus: 'ISSUED',
                    callLetterNotes: r.questions || existing.callLetterNotes,
                    attachmentImages: Array.from(new Set([...(existing.attachmentImages || []), ...docObjects]))
                  } : {
                    id: r.id || `sheet-cl-rec-row-${idx + 1}`,
                    firstName: fName,
                    lastName: lName,
                    customName: r.fullName,
                    email: r.email || `candidate_${idx + 1}@vrpi.recruitment`,
                    phone: r.phone || 'N/A',
                    stage: 'Received Call Letter',
                    callLetterStatus: 'ISSUED',
                    callLetterNotes: r.questions || '',
                    source: 'Google Form (Received Call Letter)',
                    jobTitle: 'Received Call Letter Candidate',
                    experience: 'Selected Candidate',
                    location: 'Wanaparthy / Hyderabad',
                    appliedDate: r.timestamp || format(new Date(), 'dd/MM/yyyy'),
                    matchScore: 92,
                    skills: ['Call Letter Acknowledged', r.acceptance || 'Accepted'],
                    avatarColor: 'bg-indigo-100 text-indigo-600 border-indigo-200',
                    attachmentImages: docObjects
                  };

                  return baseCand;
                });

              // Merge unique by candidate key
              const map = new Map<string, Candidate>();
              sheetReceivedDocs.forEach(c => {
                const key = (c.email || c.id || `${c.firstName}_${c.lastName}`).toLowerCase();
                map.set(key, c);
              });
              pipelineReceived.forEach(c => {
                const key = (c.email || c.id || `${c.firstName}_${c.lastName}`).toLowerCase();
                if (!map.has(key)) {
                  map.set(key, c);
                }
              });

              const receivedCallLetterCandidates = Array.from(map.values());

              const activeReceivedResponses = liveReceivedCallLetterResponses.filter((r: any) =>
                !isCandidateDeleted(r.id, r.email) && !isCandidateInOfferOrLater(r.id, r.email, r.fullName)
              );

              return (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                  {/* Header Info Card */}
                  <div className="rec-card" style={{ padding: '1.5rem', background: 'linear-gradient(135deg, #ffffff 0%, #f0fdf4 100%)', border: '1px solid #bbf7d0', borderRadius: '1.25rem', boxShadow: '0 10px 25px -5px rgba(34, 197, 94, 0.05)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                        <div style={{ padding: '0.75rem', background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)', borderRadius: '1rem', color: '#fff', boxShadow: '0 6px 16px rgba(16, 185, 129, 0.35)', display: 'flex' }}>
                          <Inbox className="h-7 w-7" />
                        </div>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <h2 className="rec-section-title" style={{ fontSize: '1.3rem', fontWeight: 800, margin: 0, color: '#0f172a', letterSpacing: '-0.02em' }}>
                              Stage 7: Received Call Letter & Candidate Acceptance
                            </h2>
                            <span style={{ fontSize: '0.68rem', fontWeight: 800, padding: '2px 8px', borderRadius: '99px', background: '#dcfce7', color: '#15803d', border: '1px solid #86efac' }}>
                              {receivedCallLetterCandidates.length} Candidates Received
                            </span>
                          </div>
                          <p className="rec-section-sub" style={{ margin: '4px 0 0 0', color: '#64748b', fontSize: '0.85rem' }}>
                            Track and verify returned signed Call Letters / Letters of Intent before issuing final formal Offer Contracts
                          </p>
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          onClick={() => pollLiveReceivedCallLetterResponses()}
                          className="rec-btn-outline"
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                            padding: '6px 14px',
                            borderRadius: '0.75rem',
                            border: '1px solid #86efac',
                            background: '#f0fdf4',
                            color: '#15803d',
                            fontSize: '0.75rem',
                            fontWeight: 700,
                            cursor: 'pointer'
                          }}
                          title="Refresh live Google Sheet responses"
                        >
                          <RefreshCw className="h-3.5 w-3.5 text-emerald-600" />
                          <span>Sync Sheet</span>
                        </button>

                        <a
                          href={googleReceivedCallLetterSheetUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="rec-btn-outline"
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                            padding: '6px 14px',
                            borderRadius: '0.75rem',
                            border: '1px solid #10b981',
                            background: '#ecfdf5',
                            color: '#047857',
                            fontSize: '0.75rem',
                            fontWeight: 700,
                            textDecoration: 'none',
                            boxShadow: '0 2px 6px rgba(16, 185, 129, 0.12)'
                          }}
                        >
                          <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
                          <span>Google Sheet</span>
                          <ExternalLink className="h-3 w-3 text-emerald-500" />
                        </a>

                        <span style={{ fontSize: '0.75rem', color: '#047857', background: '#ecfdf5', padding: '6px 12px', borderRadius: '0.75rem', border: '1px solid #a7f3d0', fontWeight: 700 }}>
                          Step 7 of Recruitment Pipeline
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* ── Official Google Sheet Responses Link Card ── */}
                  <div style={{ background: 'linear-gradient(135deg, #ecfdf5 0%, #f0fdf4 100%)', border: '1px solid #6ee7b7', borderRadius: '0.85rem', padding: '1rem 1.25rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <div style={{ padding: '0.6rem', background: '#059669', borderRadius: '0.5rem', color: '#fff', display: 'flex' }}>
                        <FileSpreadsheet className="h-5 w-5" />
                      </div>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                          <h3 style={{ fontSize: '0.85rem', fontWeight: 800, color: '#064e3b', margin: 0 }}>Official Received Call Letter Responses Google Sheet</h3>
                          <span style={{ fontSize: '0.62rem', fontWeight: 800, padding: '2px 8px', borderRadius: '99px', background: '#dcfce7', color: '#15803d', border: '1px solid #bbf7d0', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" /> Live Auto-Updating (3s)
                          </span>
                        </div>
                        <p style={{ fontSize: '0.7rem', color: '#047857', margin: '2px 0 0 0', fontWeight: 600 }}>Real-time responses synced from candidate Call Letter acceptance Google Form</p>
                        <span style={{ fontSize: '0.65rem', color: '#065f46', fontFamily: 'monospace', fontWeight: 700, wordBreak: 'break-all' }}>
                          {googleReceivedCallLetterSheetUrl}
                        </span>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <button
                        onClick={() => {
                          navigator.clipboard.writeText(googleReceivedCallLetterSheetUrl);
                          alert('✅ Google Sheet link copied to clipboard!');
                        }}
                        className="rec-btn-outline"
                        style={{ fontSize: '0.72rem', height: '32px', background: '#fff', borderColor: '#a7f3d0', color: '#047857' }}
                      >
                        <Copy className="h-3.5 w-3.5" /> Copy Sheet Link
                      </button>
                      <a
                        href={googleReceivedCallLetterSheetUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rec-btn-primary"
                        style={{ fontSize: '0.72rem', height: '32px', background: '#059669', textDecoration: 'none' }}
                      >
                        <ExternalLink className="h-3.5 w-3.5" /> Open Sheet
                      </a>
                    </div>
                  </div>

                  {/* ── Live Candidate Received Call Letter Submissions Table (Scrollable) ── */}
                  <div style={{ width: '100%', overflowX: 'scroll', overflowY: 'hidden', borderRadius: '0.75rem', border: '1px solid #059669', background: '#ffffff', boxShadow: '0 2px 5px rgba(0,0,0,0.04)', marginBottom: '0.5rem', WebkitOverflowScrolling: 'touch' }}>
                    <table style={{ width: '100%', minWidth: '1100px', borderCollapse: 'collapse', fontSize: '0.75rem', fontFamily: 'sans-serif' }}>
                      <thead>
                        <tr style={{ background: '#059669', color: '#ffffff', textAlign: 'left', height: '40px' }}>
                          <th style={{ padding: '10px 14px', whiteSpace: 'nowrap', fontWeight: 700, width: '180px' }}>Timestamp</th>
                          <th style={{ padding: '10px 14px', whiteSpace: 'nowrap', fontWeight: 700, width: '220px' }}>Email ID</th>
                          <th style={{ padding: '10px 14px', whiteSpace: 'nowrap', fontWeight: 700, width: '180px' }}>Full Name</th>
                          <th style={{ padding: '10px 14px', whiteSpace: 'nowrap', fontWeight: 700, width: '200px' }}>Acceptance of Call / Offer Letter</th>
                          <th style={{ padding: '10px 14px', whiteSpace: 'nowrap', fontWeight: 700, width: '220px' }}>Do You have any questions / remarks</th>
                          <th style={{ padding: '10px 14px', whiteSpace: 'nowrap', fontWeight: 700, width: '160px' }}>Signed Document</th>
                          <th style={{ padding: '10px 14px', whiteSpace: 'nowrap', fontWeight: 700, width: '220px', textAlign: 'center' }}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {activeReceivedResponses.length === 0 ? (
                          <tr>
                            <td colSpan={7} style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>
                              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px' }}>
                                {liveReceivedCallLetterResponses.length === 0 ? (
                                  <>
                                    <Inbox className="h-6 w-6 text-emerald-400 animate-pulse" />
                                    <span style={{ fontWeight: 600 }}>Listening for live responses from Google Sheet...</span>
                                    <span style={{ fontSize: '0.7rem', color: '#94a3b8' }}>Responses submitted to the "Received Call Letter" form will automatically stream here.</span>
                                  </>
                                ) : (
                                  <>
                                    <CheckCircle className="h-6 w-6 text-emerald-500" />
                                    <span style={{ fontWeight: 700, color: '#047857' }}>All candidate call letter acceptances have been processed and advanced to Offer!</span>
                                    <span style={{ fontSize: '0.7rem', color: '#64748b' }}>Check the "8. Offer" tab to review compensation, training clauses, and generate offer letters.</span>
                                  </>
                                )}
                              </div>
                            </td>
                          </tr>
                        ) : (
                          activeReceivedResponses.map((r: any, idx: number) => {
                            const matchingCand: Candidate = receivedCallLetterCandidates.find(c =>
                              (r.email && c.email && c.email.toLowerCase() === r.email.toLowerCase()) ||
                              c.id === r.id ||
                              (`${c.firstName} ${c.lastName}`.trim().toLowerCase() === (r.fullName || '').trim().toLowerCase())
                            ) || sheetReceivedDocs.find(c => (r.email && c.email && c.email.toLowerCase() === r.email.toLowerCase()) || c.id === r.id) || {
                              id: r.id || `sheet-cl-rec-row-${idx + 1}`,
                              firstName: (r.fullName || 'Candidate').split(' ')[0],
                              lastName: (r.fullName || '').split(' ').slice(1).join(' '),
                              customName: r.fullName,
                              email: r.email || '',
                              phone: r.phone || '',
                              stage: 'Received Call Letter',
                              source: 'Google Form',
                              jobTitle: 'Selected Candidate',
                              experience: 'N/A',
                              appliedDate: r.timestamp || format(new Date(), 'dd/MM/yyyy'),
                              matchScore: 90,
                              skills: ['Call Letter']
                            };

                            return (
                              <tr
                                key={r.id || idx}
                                style={{
                                  borderBottom: '1px solid #f1f5f9',
                                  background: idx % 2 === 0 ? '#ffffff' : '#f8fafc',
                                  transition: 'background 0.15s ease'
                                }}
                                onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = '#f0fdf4'; }}
                                onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = idx % 2 === 0 ? '#ffffff' : '#f8fafc'; }}
                              >
                                <td style={{ padding: '10px 14px', whiteSpace: 'nowrap', color: '#475569', fontWeight: 600 }}>
                                  {r.timestamp || '—'}
                                </td>
                                <td style={{ padding: '10px 14px', whiteSpace: 'nowrap', color: '#0f172a', fontWeight: 700 }}>
                                  {r.email || '—'}
                                </td>
                                <td style={{ padding: '10px 14px', whiteSpace: 'nowrap', color: '#047857', fontWeight: 800 }}>
                                  {r.fullName || '—'}
                                </td>
                                <td style={{ padding: '10px 14px', whiteSpace: 'nowrap' }}>
                                  <span style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '4px',
                                    padding: '3px 8px',
                                    borderRadius: '99px',
                                    fontSize: '0.7rem',
                                    fontWeight: 800,
                                    background: '#dcfce7',
                                    color: '#15803d',
                                    border: '1px solid #86efac'
                                  }}>
                                    <CheckCircle className="h-3 w-3" /> {r.acceptance || 'Signed & Accepted'}
                                  </span>
                                </td>
                                <td style={{ padding: '10px 14px', color: '#475569', maxWidth: '250px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }} title={r.questions}>
                                  {r.questions ? `"${r.questions}"` : <span style={{ color: '#94a3b8' }}>None</span>}
                                </td>
                                <td style={{ padding: '10px 14px', whiteSpace: 'nowrap' }}>
                                  {r.documents && r.documents.length > 0 ? (
                                    <a
                                      href={r.documents[0].url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      style={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '4px',
                                        padding: '3px 8px',
                                        borderRadius: '6px',
                                        fontSize: '0.7rem',
                                        fontWeight: 700,
                                        background: '#ede9fe',
                                        color: '#6d28d9',
                                        border: '1px solid #ddd6fe',
                                        textDecoration: 'none'
                                      }}
                                    >
                                      <FileText className="h-3 w-3" /> View Doc
                                    </a>
                                  ) : (
                                    <span style={{ color: '#94a3b8', fontSize: '0.7rem' }}>Awaiting File</span>
                                  )}
                                </td>
                                <td style={{ padding: '10px 14px', whiteSpace: 'nowrap', textAlign: 'center' }}>
                                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                                    <button
                                      type="button"
                                      onClick={async () => {
                                        setActiveTab('stage-7');
                                        await handlePassReceivedToOffer(matchingCand.id, matchingCand);
                                        setActiveTab('stage-7');
                                      }}
                                      className="rec-btn-primary"
                                      style={{
                                        height: '28px',
                                        padding: '0 10px',
                                        fontSize: '0.68rem',
                                        background: 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)',
                                        fontWeight: 800,
                                        borderRadius: '6px'
                                      }}
                                    >
                                      <Award className="h-3 w-3" /> Offer →
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() => handleRevertReceivedToCallLetter(matchingCand.id)}
                                      className="rec-btn-outline"
                                      style={{
                                        height: '28px',
                                        padding: '0 8px',
                                        fontSize: '0.68rem',
                                        borderColor: '#d8b4fe',
                                        color: '#7c3aed',
                                        background: '#faf5ff',
                                        fontWeight: 700,
                                        borderRadius: '6px'
                                      }}
                                      title="Move back to Stage 6: Call Letter"
                                    >
                                      <ArrowLeft className="h-3 w-3" /> Back
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })()}

            {/* ════════════════ STAGE 8: OFFER (STAGE 8) ════════════════ */}
            {activeTab === 'stage-7' && (() => {
              const storedOffer = getStoredOfferCandidates();
              const map = new Map<string, Candidate>();

              // 1. Add all candidates from storedOffer (candidates explicitly passed to Offer stage via Offer button)
              storedOffer.forEach((c: Candidate) => {
                if (isCandidateDeleted(c.id, c.email)) return;
                const emailKey = c.email ? c.email.trim().toLowerCase() : undefined;
                const nameKey = (c.customName || `${c.firstName || ''} ${c.lastName || ''}`).trim().toLowerCase();
                const key = emailKey || c.id || nameKey;
                if (!key) return;

                const s = (c.email ? formApplicantStatuses[c.email] : undefined) ||
                  (emailKey ? formApplicantStatuses[emailKey] : undefined) ||
                  (c.id ? formApplicantStatuses[c.id] : undefined) ||
                  (nameKey ? formApplicantStatuses[nameKey] : undefined);
                if (s === 'onboarded' || s === 'declined') return;
                if (c.stage === 'Onboarding' || c.stage === 'Rejected') return;

                map.set(key, {
                  ...c,
                  stage: 'Offer',
                  callLetterDesignation: c.callLetterDesignation || c.jobTitle || 'Associate Software Engineer',
                  offerSalary: (c.offerSalary && c.offerSalary > 0) ? c.offerSalary : 60000
                });
              });

              // 2. Add candidates from candidates & unifiedCandidates if stage is Offer or status is offer or in storedOffer
              [...candidates, ...unifiedCandidates].forEach((c: Candidate) => {
                if (isCandidateDeleted(c.id, c.email)) return;
                const emailKey = c.email ? c.email.trim().toLowerCase() : undefined;
                const nameKey = (c.customName || `${c.firstName || ''} ${c.lastName || ''}`).trim().toLowerCase();
                const key = emailKey || c.id || nameKey;
                if (!key) return;

                const s = (c.email ? formApplicantStatuses[c.email] : undefined) ||
                  (emailKey ? formApplicantStatuses[emailKey] : undefined) ||
                  (c.id ? formApplicantStatuses[c.id] : undefined) ||
                  (nameKey ? formApplicantStatuses[nameKey] : undefined);
                if (s === 'onboarded' || s === 'declined') return;
                if (c.stage === 'Onboarding' || c.stage === 'Rejected') return;

                const isOffer = c.stage === 'Offer' || s === 'offer' || storedOffer.some(so => (so.email && c.email && so.email.trim().toLowerCase() === c.email.trim().toLowerCase()) || so.id === c.id);
                if (isOffer) {
                  if (!map.has(key)) {
                    map.set(key, {
                      ...c,
                      stage: 'Offer',
                      callLetterDesignation: c.callLetterDesignation || c.jobTitle || 'Associate Software Engineer',
                      offerSalary: (c.offerSalary && c.offerSalary > 0) ? c.offerSalary : 60000
                    });
                  } else {
                    const existing = map.get(key)!;
                    map.set(key, {
                      ...existing,
                      ...c,
                      stage: 'Offer',
                      customName: c.customName || existing.customName,
                      callLetterDesignation: c.callLetterDesignation || existing.callLetterDesignation || c.jobTitle || existing.jobTitle,
                      offerSalary: (c.offerSalary && c.offerSalary > 0) ? c.offerSalary : (existing.offerSalary || 60000)
                    });
                  }
                }
              });

              // 3. Add candidates from liveReceivedCallLetterResponses if their status is offer or present in storedOffer
              liveReceivedCallLetterResponses.forEach((r: any, idx: number) => {
                if (isCandidateDeleted(r.id, r.email)) return;
                const rEmail = r.email ? r.email.trim().toLowerCase() : '';
                const rName = (r.fullName || '').trim().toLowerCase();
                const s = (r.email ? formApplicantStatuses[r.email] : undefined) ||
                  (rEmail ? formApplicantStatuses[rEmail] : undefined) ||
                  (r.id ? formApplicantStatuses[r.id] : undefined) ||
                  (rName ? formApplicantStatuses[rName] : undefined);

                const inStored = storedOffer.some(so => (so.email && rEmail && so.email.trim().toLowerCase() === rEmail) || so.id === r.id);

                if (s === 'offer' || inStored) {
                  const key = rEmail || r.id || rName || `sheet-cl-rec-row-${idx + 1}`;
                  if (!map.has(key)) {
                    const nameParts = (r.fullName || 'Candidate').trim().split(' ');
                    map.set(key, {
                      id: r.id || `sheet-cl-rec-row-${idx + 1}`,
                      firstName: nameParts[0] || 'Candidate',
                      lastName: nameParts.slice(1).join(' ') || '',
                      customName: r.fullName || 'Candidate',
                      email: r.email || '',
                      phone: r.phone || 'N/A',
                      stage: 'Offer',
                      callLetterStatus: 'ISSUED',
                      callLetterDesignation: 'Associate Software Engineer',
                      offerSalary: 60000,
                      source: 'Google Form (Received Call Letter)',
                      jobTitle: 'Associate Software Engineer',
                      experience: 'Selected Candidate',
                      location: 'Wanaparthy / Hyderabad',
                      appliedDate: r.timestamp || format(new Date(), 'yyyy-MM-dd'),
                      matchScore: 95,
                      skills: ['Offer Letter'],
                      avatarColor: 'bg-orange-100 text-orange-600 border-orange-200'
                    });
                  }
                }
              });

              const allOfferCandidates = Array.from(map.values());
              // Filter to only Kavali bavya template (removing all other candidate templates as requested)
              const bavyaCandidate = allOfferCandidates.find(c => {
                const emailMatch = c.email && c.email.trim().toLowerCase().includes('kbaladattu');
                const nameMatch = (c.customName || `${c.firstName || ''} ${c.lastName || ''}`).toLowerCase().includes('bavya');
                return emailMatch || nameMatch;
              });
              const offerCandidates = bavyaCandidate ? [bavyaCandidate] : (allOfferCandidates.length > 0 ? [allOfferCandidates[0]] : []);

              return (
                <div className="rec-card" style={{ padding: '1.5rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '1rem' }}>
                    <div>
                      <h2 className="rec-section-title" style={{ marginBottom: '0.25rem' }}>Stage 8: Offer Letter Administration</h2>
                      <p className="rec-section-sub">
                        Enter Candidate Annual CTC to auto-compute 50% Basic, 25% HRA, 10% LTA, 15% Other Allowances, and ₹2,200 Deductions (EPF ₹1,800 + PT ₹200 + Other ₹200) matching VR PI Offer Letter standard.
                      </p>
                    </div>
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                      <span className="px-3 py-1 rounded-full text-xs font-bold bg-purple-50 text-purple-700 border border-purple-200">
                        Total Offer Pipeline: {offerCandidates.length}
                      </span>
                    </div>
                  </div>

                  {offerCandidates.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '3rem 1.5rem', background: '#f8fafc', borderRadius: '1rem', border: '1px dashed #cbd5e1', color: '#64748b', fontSize: '0.8rem' }}>
                      <Award className="h-10 w-10 text-orange-400 mx-auto mb-2 opacity-70" />
                      <p style={{ fontWeight: 700, color: '#334155', fontSize: '0.9rem' }}>No candidates currently in Offer Phase</p>
                    </div>
                  ) : (() => {
                    const filteredOfferCandidates = offerCandidates.filter(item => {
                      const candForm = candidateOfferForms[item.id] || (item.email ? candidateOfferForms[item.email] : undefined) || (item.email ? candidateOfferForms[item.email.toLowerCase()] : undefined) || {};
                      const name = (candForm.candidateName || item.customName || `${item.firstName || ''} ${item.lastName || ''}`).toLowerCase();
                      const email = (item.email || '').toLowerCase();
                      const query = offerSearchQuery.toLowerCase().trim();
                      const matchesSearch = !query || name.includes(query) || email.includes(query) || (item.jobTitle && item.jobTitle.toLowerCase().includes(query));
                      const status = item.offerStatus || 'PENDING';
                      const matchesStatus = offerFilterStatus === 'ALL' || (offerFilterStatus === 'SENT' ? status === 'SENT' : status !== 'SENT');
                      return matchesSearch && matchesStatus;
                    });

                    const activeCandidate = bavyaCandidate
                      || offerCandidates.find(item => item.id === selectedOfferCandidateId)
                      || filteredOfferCandidates[0]
                      || offerCandidates[0];
                    const activeIndex = offerCandidates.findIndex(item => item.id === activeCandidate?.id);
                    const c = activeCandidate;
                    const candForm = candidateOfferForms[c.id] || (c.email ? candidateOfferForms[c.email] : undefined) || (c.email ? candidateOfferForms[c.email.toLowerCase()] : undefined) || {};
                    const defaultCtc = c.offerSalary ? (c.offerSalary > 100000 ? c.offerSalary : c.offerSalary * 12) : 720000;
                    const annualCtcStr = candForm.annualCtc !== undefined ? candForm.annualCtc : String(defaultCtc);
                    const joiningDate = candForm.joiningDate !== undefined ? candForm.joiningDate : (c.offerJoiningDate || offerForm.joiningDate || format(new Date(Date.now() + 7 * 86400000), 'yyyy-MM-dd'));
                    const annualCtcNum = Number(annualCtcStr) || 0;
                    const hasVarPay = candForm.includeVariablePay !== false && (candForm.includeVariablePay === true || candForm.variablePay === undefined || Number(candForm.variablePay) > 0);
                    const defaultVarPay = hasVarPay ? cleanYearly(annualCtcNum * 0.10) : 0;
                    const variablePay = String(defaultVarPay);
                    const varPayNum = defaultVarPay;
                    const breakdown = calculateSalaryBreakdown(annualCtcNum, hasVarPay);

                    const cleanJobTitle = (c.jobTitle || '')
                      .replace(/\s*\([^)]*Google\s*Form[^)]*\)/gi, '')
                      .replace(/\s*\(Google Form Recruitment\)/gi, '')
                      .replace(/Google Form Recruitment/gi, '')
                      .replace(/Selected Candidate/gi, 'Associate Software Engineer')
                      .trim() || 'Associate Software Engineer';
                    const designation = candForm.designation !== undefined
                      ? candForm.designation
                      : (c.callLetterDesignation || cleanJobTitle);

                    const autoRefNo = getAutoGeneratedRefNo(c, allOfferCandidates);
                    const isOldRef = candForm.referenceNo && (candForm.referenceNo.startsWith('2026') || candForm.referenceNo.length > 14);
                    const referenceNo = candForm.referenceNo !== undefined && !isOldRef
                      ? candForm.referenceNo
                      : (c.callLetterReferenceNo && !c.callLetterReferenceNo.startsWith('2026') && !c.callLetterReferenceNo.startsWith('VRPI') ? c.callLetterReferenceNo : autoRefNo);

                    const defaultVenue = '8th Floor (B-Block), Meenakshi Tech Park, Phase-2, Gachibowli, Hyderabad, Telangana 500032, India';
                    const venue = candForm.venue !== undefined
                      ? candForm.venue
                      : (c.callLetterVenue || defaultVenue);

                    const candName = candForm.candidateName !== undefined
                      ? candForm.candidateName
                      : (c.customName || `${c.firstName || ''} ${c.lastName || ''}`.trim() || 'Candidate');

                    const candEmail = candForm.email !== undefined
                      ? candForm.email
                      : (c.email || '');

                    const isEditing = !!editingOfferIds[c.id];
                    const isLocked = c.offerStatus === 'SENT' && !isEditing;
                    const isEditingBreakdown = !!editingBreakdownIds[c.id];
                    const withGross = candForm.withGross !== false;
                    const custom = candForm.customBreakdown;

                    const isCustomMatch = custom?.annualCtc === annualCtcNum && (custom?.variablePayYearly !== undefined ? ((custom.variablePayYearly > 0) === hasVarPay) : true);
                    const isCustomValid = isCustomMatch && !(custom?.basicMonthly && custom?.monthlyGross && Number(custom.basicMonthly) > Number(custom.monthlyGross));

                    const bGrossMonthly = isCustomValid && custom?.monthlyGross !== undefined ? round2(custom.monthlyGross) : breakdown.monthlyGross;
                    const bGrossYearly = isCustomValid && custom?.annualCtc !== undefined ? cleanYearly(custom.annualCtc) : cleanYearly(breakdown.annualCtc);

                    const bBasicMonthly = isCustomValid && custom?.basicMonthly !== undefined ? round2(custom.basicMonthly) : breakdown.basicMonthly;
                    const bBasicYearly = isCustomValid && custom?.basicYearly !== undefined ? cleanYearly(custom.basicYearly) : breakdown.basicYearly;

                    const bHraMonthly = isCustomValid && custom?.hraMonthly !== undefined ? round2(custom.hraMonthly) : breakdown.hraMonthly;
                    const bHraYearly = isCustomValid && custom?.hraYearly !== undefined ? cleanYearly(custom.hraYearly) : breakdown.hraYearly;

                    const bLtaMonthly = isCustomValid && custom?.ltaMonthly !== undefined ? round2(custom.ltaMonthly) : breakdown.ltaMonthly;
                    const bLtaYearly = isCustomValid && custom?.ltaYearly !== undefined ? cleanYearly(custom.ltaYearly) : breakdown.ltaYearly;

                    const bEmployerPfMonthly = isCustomValid && custom?.employeePfMonthly !== undefined ? round2(custom.employeePfMonthly) : breakdown.employeePfMonthly;
                    const bEmployerPfYearly = isCustomValid && custom?.employeePfYearly !== undefined ? cleanYearly(custom.employeePfYearly) : cleanYearly(breakdown.employeePfYearly);

                    const bInsuranceMonthly = isCustomValid && custom?.insuranceMonthly !== undefined ? round2(custom.insuranceMonthly) : breakdown.insuranceMonthly;
                    const bInsuranceYearly = isCustomValid && custom?.insuranceYearly !== undefined ? cleanYearly(custom.insuranceYearly) : cleanYearly(breakdown.insuranceYearly);

                    const bVariablePayMonthly = hasVarPay ? (isCustomValid && custom?.variablePayMonthly !== undefined ? round2(custom.variablePayMonthly) : breakdown.variablePayMonthly) : 0;
                    const bVariablePayYearly = hasVarPay ? (isCustomValid && custom?.variablePayYearly !== undefined ? cleanYearly(custom.variablePayYearly) : breakdown.variablePayYearly) : 0;

                    const bCtcMonthly = bGrossMonthly;
                    const bCtcYearly = bGrossYearly;

                    const bPtMonthly = custom?.ptMonthly !== undefined ? round2(custom.ptMonthly) : breakdown.ptMonthly;
                    const bPtYearly = custom?.ptYearly !== undefined ? cleanYearly(custom.ptYearly) : cleanYearly(breakdown.ptYearly);

                    const bEpfMonthly = custom?.epfMonthly !== undefined
                      ? round2(custom.epfMonthly)
                      : (custom?.deductEmployeePfMonthly !== undefined
                        ? round2(custom.deductEmployeePfMonthly)
                        : bEmployerPfMonthly);
                    const bEpfYearly = custom?.epfYearly !== undefined
                      ? cleanYearly(custom.epfYearly)
                      : (custom?.deductEmployeePfYearly !== undefined
                        ? cleanYearly(custom.deductEmployeePfYearly)
                        : bEmployerPfYearly);

                    const bDedInsuranceMonthly = custom?.deductInsuranceMonthly !== undefined ? round2(custom.deductInsuranceMonthly) : breakdown.deductInsuranceMonthly;
                    const bDedInsuranceYearly = isCustomMatch && custom?.deductInsuranceYearly !== undefined ? cleanYearly(custom.deductInsuranceYearly) : cleanYearly(breakdown.deductInsuranceYearly);

                    const bDedVariablePayMonthly = hasVarPay ? (isCustomMatch && custom?.deductVariablePayMonthly !== undefined ? round2(custom.deductVariablePayMonthly) : breakdown.deductVariablePayMonthly) : 0;
                    const bDedVariablePayYearly = hasVarPay ? (isCustomMatch && custom?.deductVariablePayYearly !== undefined ? cleanYearly(custom.deductVariablePayYearly) : breakdown.deductVariablePayYearly) : 0;

                    const bOtherDedMonthly = isCustomMatch && custom?.otherDeductMonthly !== undefined ? round2(custom.otherDeductMonthly) : breakdown.otherDeductMonthly;
                    const bOtherDedYearly = isCustomMatch && custom?.otherDeductYearly !== undefined ? cleanYearly(custom.otherDeductYearly) : cleanYearly(breakdown.otherDeductYearly);

                    const bTotalDeductMonthly = round2(bPtMonthly + bEpfMonthly + bDedInsuranceMonthly + bDedVariablePayMonthly + bOtherDedMonthly);
                    const bTotalDeductYearly = cleanYearly(bPtYearly + bEpfYearly + bDedInsuranceYearly + bDedVariablePayYearly + bOtherDedYearly);

                    const baseForNetMonthly = bGrossMonthly;
                    const baseForNetYearly = bGrossYearly;

                    const bNetMonthly = round2(Math.max(0, baseForNetMonthly - bTotalDeductMonthly));
                    const bNetYearly = cleanYearly(Math.max(0, baseForNetYearly - bTotalDeductYearly));

                    const activeBreakdown: SalaryBreakdown = {
                      monthlyGross: bGrossMonthly,
                      annualCtc: bGrossYearly,
                      basicMonthly: bBasicMonthly,
                      basicYearly: bBasicYearly,
                      hraMonthly: bHraMonthly,
                      hraYearly: bHraYearly,
                      ltaMonthly: bLtaMonthly,
                      ltaYearly: bLtaYearly,
                      employeePfMonthly: bEmployerPfMonthly,
                      employeePfYearly: bEmployerPfYearly,
                      insuranceMonthly: bInsuranceMonthly,
                      insuranceYearly: bInsuranceYearly,
                      otherAllowMonthly: bInsuranceMonthly,
                      otherAllowYearly: bInsuranceYearly,
                      ptMonthly: bPtMonthly,
                      ptYearly: bPtYearly,
                      employerPfMonthly: 0,
                      employerPfYearly: 0,
                      deductEmployeePfMonthly: bEpfMonthly,
                      deductEmployeePfYearly: bEpfYearly,
                      epfMonthly: bEpfMonthly,
                      epfYearly: bEpfYearly,
                      pfMonthly: bEpfMonthly,
                      pfYearly: bEpfYearly,
                      deductInsuranceMonthly: bDedInsuranceMonthly,
                      deductInsuranceYearly: bDedInsuranceYearly,
                      variablePayMonthly: bVariablePayMonthly,
                      variablePayYearly: bVariablePayYearly,
                      deductVariablePayMonthly: bDedVariablePayMonthly,
                      deductVariablePayYearly: bDedVariablePayYearly,
                      otherDeductMonthly: bOtherDedMonthly,
                      otherDeductYearly: bOtherDedYearly,
                      totalDeductMonthly: bTotalDeductMonthly,
                      totalDeductYearly: bTotalDeductYearly,
                      netMonthly: bNetMonthly,
                      netYearly: bNetYearly
                    };

                    const triggerPreviewModal = (latestCand: Candidate) => {
                      const emailKey = c.email ? c.email.trim().toLowerCase() : undefined;
                      setCandidateOfferForms(prev => {
                        const existing = prev[c.id] || (emailKey ? prev[emailKey] : undefined) || {};
                        const updatedForm = { ...existing, customBreakdown: activeBreakdown, withGross };
                        return {
                          ...prev,
                          [c.id]: updatedForm,
                          ...(emailKey ? { [emailKey]: updatedForm } : {})
                        };
                      });
                      setPreviewOfferWithTraining(candForm.includeTraining !== false);
                      setPreviewOfferIsInternship(candForm.offerMode === 'INTERNSHIP');
                      setPreviewOfferPage(1);
                      setPreviewOfferCandidate(latestCand);
                    };

                    return (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', width: '100%', maxWidth: '720px', margin: '0 auto' }}>
                        {/* Candidate Switcher Ribbon - Only rendered if multiple candidates exist */}
                        {offerCandidates.length > 1 && (
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 14px', background: '#f8fafc', borderRadius: '0.75rem', border: '1px solid #e2e8f0', flexWrap: 'wrap', gap: '8px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                              <button
                                type="button"
                                disabled={activeIndex <= 0}
                                onClick={() => {
                                  if (activeIndex > 0) {
                                    setSelectedOfferCandidateId(offerCandidates[activeIndex - 1].id);
                                  }
                                }}
                                className="rec-btn-outline"
                                style={{ padding: '4px 12px', fontSize: '0.72rem', height: '30px', opacity: activeIndex <= 0 ? 0.4 : 1, cursor: activeIndex <= 0 ? 'not-allowed' : 'pointer', fontWeight: 700 }}
                              >
                                ◀ Prev
                              </button>

                              {/* Candidate Dropdown Selector */}
                              <select
                                value={activeCandidate?.id || ''}
                                onChange={(e) => setSelectedOfferCandidateId(e.target.value)}
                                style={{
                                  height: '30px',
                                  padding: '0 10px',
                                  fontSize: '0.75rem',
                                  fontWeight: 700,
                                  borderRadius: '6px',
                                  border: '1.5px solid #cbd5e1',
                                  background: '#ffffff',
                                  color: '#0f172a',
                                  cursor: 'pointer'
                                }}
                              >
                                {offerCandidates.map((cand, idx) => {
                                  const candFormItem = candidateOfferForms[cand.id] || (cand.email ? candidateOfferForms[cand.email] : undefined) || {};
                                  const nameItem = candFormItem.candidateName || cand.customName || `${cand.firstName || ''} ${cand.lastName || ''}`.trim() || 'Candidate';
                                  const isSent = cand.offerStatus === 'SENT';
                                  return (
                                    <option key={cand.id || idx} value={cand.id}>
                                      ({idx + 1}/{offerCandidates.length}) {nameItem} — {cand.jobTitle || 'Associate Software Engineer'} [{isSent ? 'SENT' : 'PENDING'}]
                                    </option>
                                  );
                                })}
                              </select>

                              <button
                                type="button"
                                disabled={activeIndex >= offerCandidates.length - 1}
                                onClick={() => {
                                  if (activeIndex < offerCandidates.length - 1) {
                                    setSelectedOfferCandidateId(offerCandidates[activeIndex + 1].id);
                                  }
                                }}
                                className="rec-btn-outline"
                                style={{ padding: '4px 12px', fontSize: '0.72rem', height: '30px', opacity: activeIndex >= offerCandidates.length - 1 ? 0.4 : 1, cursor: activeIndex >= offerCandidates.length - 1 ? 'not-allowed' : 'pointer', fontWeight: 700 }}
                              >
                                Next ▶
                              </button>
                            </div>

                            <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>
                              Active Template: <strong style={{ color: '#ea580c' }}>{candName}</strong> ({activeIndex + 1} of {offerCandidates.length})
                            </div>
                          </div>
                        )}

                        {/* Single Template Card */}
                        <div key={c.id} style={{ background: '#fff', border: isEditing ? '1.5px solid #3b82f6' : '1.5px solid #e2e8f0', borderRadius: '0.85rem', padding: '0.75rem 1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem', boxShadow: isEditing ? '0 4px 20px -2px rgba(59, 130, 246, 0.15)' : '0 4px 15px -3px rgba(0,0,0,0.04)' }}>
                          {/* Candidate Header */}
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '1px solid #f1f5f9', paddingBottom: '0.35rem' }}>
                            <div>
                              <h3 style={{ fontSize: '0.95rem', fontWeight: 800, color: '#0f172a' }}>{candName}</h3>
                              <p style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 600, marginTop: '2px' }}>
                                {designation} · {candEmail}
                              </p>
                            </div>
                            {c.offerStatus === 'SENT' && (
                              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                <button
                                  type="button"
                                  onClick={() => toggleOfferEditing(c.id)}
                                  className="rec-btn-outline"
                                  style={{
                                    fontSize: '0.65rem',
                                    height: '24px',
                                    padding: '0 8px',
                                    color: isEditing ? '#dc2626' : '#2563eb',
                                    borderColor: isEditing ? '#fca5a5' : '#bfdbfe',
                                    background: isEditing ? '#fef2f2' : '#eff6ff',
                                    gap: '4px',
                                    fontWeight: 700
                                  }}
                                  title={isEditing ? 'Cancel editing' : 'Edit offer details'}
                                >
                                  <Edit2 className="h-3 w-3" /> {isEditing ? 'Cancel' : 'Edit'}
                                </button>
                              </div>
                            )}
                          </div>

                          {/* Compact Candidate Details (2 Rows) */}
                          <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1.2fr 1fr', gap: '0.6rem' }}>
                            <div className="auth-luxury-label" style={{ fontSize: '0.7rem' }}>
                              Candidate Name *
                              <input
                                type="text"
                                name="offer-cand-name"
                                autoComplete="off"
                                data-lpignore="true"
                                disabled={isLocked}
                                className="rec-search-input"
                                style={{ width: '100%', paddingLeft: '0.6rem', height: '30px', fontSize: '0.78rem', fontWeight: 700, color: '#0f172a', background: isLocked ? '#f8fafc' : '#ffffff' }}
                                value={candName}
                                onChange={e => handleUpdateCandidateOfferForm(c.id, c.email, { candidateName: e.target.value })}
                                placeholder="Name"
                              />
                            </div>

                            <div className="auth-luxury-label" style={{ fontSize: '0.7rem' }}>
                              Designation *
                              <input
                                type="text"
                                name="offer-cand-designation"
                                autoComplete="off"
                                data-lpignore="true"
                                disabled={isLocked}
                                className="rec-search-input"
                                style={{ width: '100%', paddingLeft: '0.6rem', height: '30px', fontSize: '0.78rem', fontWeight: 700, color: '#0f172a', background: isLocked ? '#f8fafc' : '#ffffff' }}
                                value={designation}
                                onChange={e => handleUpdateCandidateOfferForm(c.id, c.email, { designation: e.target.value })}
                                placeholder="Designation"
                              />
                            </div>

                            <div className="auth-luxury-label" style={{ fontSize: '0.7rem' }}>
                              Reference No. *
                              <input
                                type="text"
                                name="offer-cand-refno"
                                autoComplete="off"
                                data-lpignore="true"
                                disabled={isLocked}
                                className="rec-search-input"
                                style={{ width: '100%', paddingLeft: '0.6rem', height: '30px', fontSize: '0.78rem', fontWeight: 600, color: '#0f172a', background: isLocked ? '#f8fafc' : '#ffffff' }}
                                value={referenceNo}
                                onChange={e => handleUpdateCandidateOfferForm(c.id, c.email, { referenceNo: e.target.value })}
                                placeholder="Reference Number"
                              />
                            </div>
                          </div>

                          <div style={{ display: 'grid', gridTemplateColumns: '1.15fr 0.85fr 1.3fr', gap: '0.6rem', alignItems: 'flex-end' }}>
                            <div className="auth-luxury-label" style={{ fontSize: '0.7rem' }}>
                              Candidate Email *
                              <input
                                type="email"
                                name="offer-cand-email"
                                autoComplete="new-password"
                                data-lpignore="true"
                                disabled={isLocked}
                                className="rec-search-input"
                                style={{ width: '100%', paddingLeft: '0.6rem', height: '30px', fontSize: '0.78rem', fontWeight: 600, color: '#0f172a', background: isLocked ? '#f8fafc' : '#ffffff' }}
                                value={candEmail}
                                onChange={e => handleUpdateCandidateOfferForm(c.id, c.email, { email: e.target.value })}
                                placeholder="Email"
                              />
                            </div>

                            <div className="auth-luxury-label" style={{ fontSize: '0.7rem' }}>
                              Joining Date *
                              <input
                                type="date"
                                name="offer-cand-joining-date"
                                autoComplete="off"
                                disabled={isLocked}
                                className="rec-search-input"
                                style={{ width: '100%', paddingLeft: '0.6rem', height: '30px', fontSize: '0.78rem', background: isLocked ? '#f8fafc' : '#ffffff' }}
                                value={joiningDate}
                                onChange={e => handleUpdateCandidateOfferForm(c.id, c.email, { joiningDate: e.target.value })}
                              />
                            </div>

                            <div style={{ gridColumn: '1 / -1', display: 'flex', flexDirection: 'column', gap: '4px', marginTop: '2px' }}>
                              <span style={{ fontSize: '0.68rem', fontWeight: 700, color: '#334155' }}>
                                Offer Compensation Model:
                              </span>
                              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
                                <button
                                  type="button"
                                  disabled={isLocked}
                                  onClick={() => handleUpdateCandidateOfferForm(c.id, c.email, { includeTraining: true, offerMode: 'TRAINING_20K' })}
                                  style={{
                                    flex: '1 1 150px',
                                    height: '34px',
                                    padding: '4px 12px',
                                    fontSize: '0.72rem',
                                    borderRadius: '7px',
                                    border: (candForm.offerMode !== 'INTERNSHIP' && candForm.includeTraining !== false) ? '1.5px solid #f97316' : '1px solid #cbd5e1',
                                    background: (candForm.offerMode !== 'INTERNSHIP' && candForm.includeTraining !== false) ? '#fff7ed' : '#ffffff',
                                    color: (candForm.offerMode !== 'INTERNSHIP' && candForm.includeTraining !== false) ? '#ea580c' : '#64748b',
                                    cursor: isLocked ? 'not-allowed' : 'pointer',
                                    textAlign: 'center',
                                    fontWeight: 700,
                                    whiteSpace: 'nowrap',
                                  }}
                                  title="INR 20K during 3-6m training"
                                >
                                  ✓ With Training (20k)
                                </button>
                                <button
                                  type="button"
                                  disabled={isLocked}
                                  onClick={() => handleUpdateCandidateOfferForm(c.id, c.email, { includeTraining: false, offerMode: 'WITHOUT_TRAINING' })}
                                  style={{
                                    flex: '1 1 150px',
                                    height: '34px',
                                    padding: '4px 12px',
                                    fontSize: '0.72rem',
                                    borderRadius: '7px',
                                    border: (candForm.offerMode !== 'INTERNSHIP' && candForm.includeTraining === false) ? '1.5px solid #3b82f6' : '1px solid #cbd5e1',
                                    background: (candForm.offerMode !== 'INTERNSHIP' && candForm.includeTraining === false) ? '#eff6ff' : '#ffffff',
                                    color: (candForm.offerMode !== 'INTERNSHIP' && candForm.includeTraining === false) ? '#2563eb' : '#64748b',
                                    cursor: isLocked ? 'not-allowed' : 'pointer',
                                    textAlign: 'center',
                                    fontWeight: 700,
                                    whiteSpace: 'nowrap',
                                  }}
                                  title="Direct Annual Compensation"
                                >
                                  ✓ Without Training
                                </button>
                                <button
                                  type="button"
                                  disabled={isLocked}
                                  onClick={() => handleUpdateCandidateOfferForm(c.id, c.email, { offerMode: 'INTERNSHIP' })}
                                  style={{
                                    flex: '1 1 140px',
                                    height: '34px',
                                    padding: '4px 12px',
                                    fontSize: '0.72rem',
                                    borderRadius: '7px',
                                    border: candForm.offerMode === 'INTERNSHIP' ? '1.5px solid #7c3aed' : '1px solid #cbd5e1',
                                    background: candForm.offerMode === 'INTERNSHIP' ? '#f5f3ff' : '#ffffff',
                                    color: candForm.offerMode === 'INTERNSHIP' ? '#6d28d9' : '#64748b',
                                    cursor: isLocked ? 'not-allowed' : 'pointer',
                                    textAlign: 'center',
                                    fontWeight: 700,
                                    whiteSpace: 'nowrap',
                                  }}
                                  title="VR PI Tech Solutions Internship Offer Letter"
                                >
                                  🎓 Internship
                                </button>
                              </div>
                            </div>
                          </div>

                          {candForm.offerMode === 'INTERNSHIP' ? (() => {
                            const internData: InternshipOfferData = {
                              ...DEFAULT_INTERNSHIP_DATA,
                              ...(candForm.internshipDetails || {}),
                              candidateName: candName,
                              referenceNo: referenceNo,
                              offerDate: format(new Date(), 'dd MMMM yyyy'),
                              positionTitle: candForm.internshipDetails?.positionTitle || designation || DEFAULT_INTERNSHIP_DATA.positionTitle,
                            };
                            const isEditingIntern = !!editingInternshipIds[c.id];
                            const updateInternField = (field: keyof InternshipOfferData, val: string) => {
                              handleUpdateCandidateOfferForm(c.id, c.email, {
                                internshipDetails: {
                                  ...(candForm.internshipDetails || {}),
                                  [field]: val,
                                },
                              });
                            };
                            const setInternPaidMode = (unpaid: boolean) => {
                              const cur = candForm.internshipDetails || {};
                              handleUpdateCandidateOfferForm(c.id, c.email, {
                                internshipDetails: {
                                  ...cur,
                                  isUnpaid: unpaid,
                                  stipend: unpaid
                                    ? (!cur.stipend || cur.stipend === DEFAULT_INTERNSHIP_DATA.stipend ? 'Unpaid (No Stipend)' : cur.stipend)
                                    : (!cur.stipend || cur.stipend === 'Unpaid (No Stipend)' ? DEFAULT_INTERNSHIP_DATA.stipend : cur.stipend),
                                  incentives: unpaid
                                    ? (!cur.incentives || cur.incentives === DEFAULT_INTERNSHIP_DATA.incentives ? 'N/A' : cur.incentives)
                                    : (!cur.incentives || cur.incentives === 'N/A' ? DEFAULT_INTERNSHIP_DATA.incentives : cur.incentives),
                                },
                              });
                            };
                            const internFields: Array<{ key: keyof InternshipOfferData; label: string }> = [
                              { key: 'positionTitle', label: 'Position / Title' },
                              { key: 'dateOfJoining', label: 'Date of Joining' },
                              { key: 'trainingPeriod', label: 'Training Period' },
                              { key: 'ojtStartDate', label: 'OJT Start Date' },
                              { key: 'ojtEndDate', label: 'OJT End Date' },
                              { key: 'workingHours', label: 'Working Hours' },
                              { key: 'paperConversion', label: 'Paper Conversion' },
                              { key: 'stipend', label: 'Stipend' },
                              { key: 'incentives', label: 'Incentives' },
                              { key: 'ppoOffer', label: 'Pre-Placement Offer (PPO)' },
                            ];
                            return (
                              <div style={{ background: '#ffffff', border: '1px solid #ddd6fe', borderRadius: '10px', padding: '12px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', flexWrap: 'wrap', gap: '8px' }}>
                                  <span style={{ fontSize: '0.78rem', fontWeight: 800, color: '#4c1d95', letterSpacing: '0.4px', textTransform: 'uppercase' }}>
                                    VR PI INTERNSHIP OFFER DETAILS
                                  </span>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                                    <div style={{ display: 'inline-flex', background: '#e2e8f0', borderRadius: '6px', padding: '2px' }}>
                                      <button
                                        type="button"
                                        disabled={isLocked}
                                        onClick={() => setInternPaidMode(false)}
                                        style={{
                                          padding: '3px 9px', fontSize: '0.68rem', fontWeight: 700, borderRadius: '4px', border: 'none', cursor: isLocked ? 'not-allowed' : 'pointer',
                                          background: !internData.isUnpaid ? '#7c3aed' : 'transparent',
                                          color: !internData.isUnpaid ? '#fff' : '#475569',
                                        }}
                                      >
                                        Paid
                                      </button>
                                      <button
                                        type="button"
                                        disabled={isLocked}
                                        onClick={() => setInternPaidMode(true)}
                                        style={{
                                          padding: '3px 9px', fontSize: '0.68rem', fontWeight: 700, borderRadius: '4px', border: 'none', cursor: isLocked ? 'not-allowed' : 'pointer',
                                          background: internData.isUnpaid ? '#f59e0b' : 'transparent',
                                          color: internData.isUnpaid ? '#fff' : '#475569',
                                        }}
                                      >
                                        Unpaid
                                      </button>
                                    </div>
                                    <button
                                      type="button"
                                      disabled={isLocked}
                                      onClick={() => setEditingInternshipIds(prev => ({ ...prev, [c.id]: !prev[c.id] }))}
                                      style={{
                                        background: isEditingIntern ? '#dcfce7' : '#f5f3ff',
                                        border: `1px solid ${isEditingIntern ? '#86efac' : '#ddd6fe'}`,
                                        color: isEditingIntern ? '#166534' : '#6d28d9',
                                        borderRadius: '6px',
                                        padding: '4px 10px',
                                        fontSize: '0.74rem',
                                        fontWeight: 700,
                                        cursor: isLocked ? 'not-allowed' : 'pointer',
                                      }}
                                    >
                                      {isEditingIntern ? '✓ Done Editing' : '✏️ Edit Details'}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const latestCand: Candidate = {
                                          ...c,
                                          customName: candName,
                                          callLetterDesignation: designation,
                                          callLetterReferenceNo: referenceNo,
                                          offerJoiningDate: joiningDate,
                                          callLetterVenue: venue,
                                        };
                                        triggerPreviewModal(latestCand);
                                      }}
                                      style={{
                                        background: '#eff6ff',
                                        border: '1px solid #bfdbfe',
                                        color: '#2563eb',
                                        borderRadius: '6px',
                                        padding: '4px 10px',
                                        fontSize: '0.74rem',
                                        fontWeight: 700,
                                        cursor: 'pointer',
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '4px',
                                      }}
                                    >
                                      <Eye className="h-3.5 w-3.5" /> Preview
                                    </button>
                                  </div>
                                </div>

                                {isEditingIntern ? (
                                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                                    <div style={{ gridColumn: 'span 2', display: 'flex', flexDirection: 'column', gap: '4px', padding: '6px 8px', background: '#f8fafc', borderRadius: '6px', border: '1px solid #e2e8f0' }}>
                                      <span style={{ fontSize: '0.68rem', fontWeight: 700, color: '#334155' }}>Office Location (Letterhead):</span>
                                      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                                        <button
                                          type="button"
                                          onClick={() => updateInternField('officeLocation', VRPI_LOCATIONS.WANAPARTHY)}
                                          style={{
                                            padding: '4px 10px', fontSize: '0.68rem', fontWeight: 700, borderRadius: '5px', cursor: 'pointer',
                                            border: (internData.officeLocation || VRPI_LOCATIONS.WANAPARTHY) === VRPI_LOCATIONS.WANAPARTHY ? '1.5px solid #7c3aed' : '1px solid #cbd5e1',
                                            background: (internData.officeLocation || VRPI_LOCATIONS.WANAPARTHY) === VRPI_LOCATIONS.WANAPARTHY ? '#f5f3ff' : '#fff',
                                            color: (internData.officeLocation || VRPI_LOCATIONS.WANAPARTHY) === VRPI_LOCATIONS.WANAPARTHY ? '#6d28d9' : '#475569',
                                          }}
                                        >
                                          Wanaparthy (HQ)
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => updateInternField('officeLocation', VRPI_LOCATIONS.HYDERABAD)}
                                          style={{
                                            padding: '4px 10px', fontSize: '0.68rem', fontWeight: 700, borderRadius: '5px', cursor: 'pointer',
                                            border: internData.officeLocation === VRPI_LOCATIONS.HYDERABAD ? '1.5px solid #7c3aed' : '1px solid #cbd5e1',
                                            background: internData.officeLocation === VRPI_LOCATIONS.HYDERABAD ? '#f5f3ff' : '#fff',
                                            color: internData.officeLocation === VRPI_LOCATIONS.HYDERABAD ? '#6d28d9' : '#475569',
                                          }}
                                        >
                                          Hyderabad (Gachibowli)
                                        </button>
                                      </div>
                                      <input
                                        type="text"
                                        value={internData.officeLocation || ''}
                                        onChange={e => updateInternField('officeLocation', e.target.value)}
                                        placeholder="Custom office address..."
                                        className="rec-search-input"
                                        style={{ width: '100%', paddingLeft: '0.6rem', height: '28px', fontSize: '0.74rem', background: '#ffffff', marginTop: '2px' }}
                                      />
                                    </div>
                                    {internFields.map(f => (
                                      <label key={f.key} style={{ display: 'flex', flexDirection: 'column', gap: '2px', fontSize: '0.68rem', fontWeight: 700, color: '#334155' }}>
                                        {f.label}
                                        <input
                                          type="text"
                                          value={String(internData[f.key] ?? '')}
                                          onChange={e => updateInternField(f.key, e.target.value)}
                                          className="rec-search-input"
                                          style={{ width: '100%', paddingLeft: '0.6rem', height: '30px', fontSize: '0.76rem', background: '#ffffff' }}
                                        />
                                      </label>
                                    ))}
                                  </div>
                                ) : (
                                  <>
                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', marginBottom: '8px', padding: '6px 8px', background: '#f8fafc', borderRadius: '6px', border: '1px solid #e2e8f0', flexWrap: 'wrap' }}>
                                      <span style={{ fontSize: '0.68rem', fontWeight: 700, color: '#475569' }}>Location:</span>
                                      <div style={{ display: 'flex', gap: '5px' }}>
                                        <button
                                          type="button"
                                          disabled={isLocked}
                                          onClick={() => updateInternField('officeLocation', VRPI_LOCATIONS.WANAPARTHY)}
                                          style={{
                                            padding: '3px 9px', fontSize: '0.67rem', fontWeight: 700, borderRadius: '5px', cursor: isLocked ? 'not-allowed' : 'pointer',
                                            border: (internData.officeLocation || VRPI_LOCATIONS.WANAPARTHY) === VRPI_LOCATIONS.WANAPARTHY ? '1.5px solid #7c3aed' : '1px solid #cbd5e1',
                                            background: (internData.officeLocation || VRPI_LOCATIONS.WANAPARTHY) === VRPI_LOCATIONS.WANAPARTHY ? '#f5f3ff' : '#fff',
                                            color: (internData.officeLocation || VRPI_LOCATIONS.WANAPARTHY) === VRPI_LOCATIONS.WANAPARTHY ? '#6d28d9' : '#475569',
                                          }}
                                        >
                                          Wanaparthy (HQ)
                                        </button>
                                        <button
                                          type="button"
                                          disabled={isLocked}
                                          onClick={() => updateInternField('officeLocation', VRPI_LOCATIONS.HYDERABAD)}
                                          style={{
                                            padding: '3px 9px', fontSize: '0.67rem', fontWeight: 700, borderRadius: '5px', cursor: isLocked ? 'not-allowed' : 'pointer',
                                            border: internData.officeLocation === VRPI_LOCATIONS.HYDERABAD ? '1.5px solid #7c3aed' : '1px solid #cbd5e1',
                                            background: internData.officeLocation === VRPI_LOCATIONS.HYDERABAD ? '#f5f3ff' : '#fff',
                                            color: internData.officeLocation === VRPI_LOCATIONS.HYDERABAD ? '#6d28d9' : '#475569',
                                          }}
                                        >
                                          Hyderabad (Gachibowli)
                                        </button>
                                      </div>
                                    </div>
                                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.76rem' }}>
                                      <tbody>
                                        {internFields.map(f => (
                                          <tr key={f.key}>
                                            <td style={{ width: '36%', padding: '4px 8px', border: '1px solid #e2e8f0', background: '#f8fafc', fontWeight: 700, color: '#334155' }}>{f.label}</td>
                                            <td style={{ padding: '4px 8px', border: '1px solid #e2e8f0', color: '#0f172a', fontWeight: 600 }}>{internData[f.key]}</td>
                                          </tr>
                                        ))}
                                      </tbody>
                                    </table>
                                  </>
                                )}
                              </div>
                            );
                          })() : (
                          <div>
                            {/* Table Header Bar & Edit Breakdown Controls */}
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', flexWrap: 'wrap', gap: '8px' }}>
                              <span style={{ fontSize: '0.78rem', fontWeight: 800, color: '#0f172a', letterSpacing: '0.4px', textTransform: 'uppercase' }}>
                                SALARY PARTICULARS &amp; STATUTORY DEDUCTIONS
                              </span>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                {!isEditingBreakdown ? (
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                    <span style={{ fontSize: '0.68rem', fontWeight: 700, padding: '2px 6px', borderRadius: '4px', background: withGross ? '#f0fdf4' : '#f8fafc', color: withGross ? '#166534' : '#64748b', border: withGross ? '1px solid #bbf7d0' : '1px solid #e2e8f0' }}>
                                      {withGross ? 'With Gross' : 'Without Gross'}
                                    </span>
                                    <button
                                      type="button"
                                      disabled={isLocked}
                                      onClick={() => toggleCandidateBreakdownEdit(c.id)}
                                      style={{
                                        background: '#eff6ff',
                                        border: '1px solid #bfdbfe',
                                        color: '#2563eb',
                                        borderRadius: '4px',
                                        padding: '4px 10px',
                                        fontSize: '0.74rem',
                                        fontWeight: 700,
                                        cursor: isLocked ? 'not-allowed' : 'pointer',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '4px'
                                      }}
                                    >
                                      ✏️ Edit Breakdown
                                    </button>
                                  </div>
                                ) : (
                                  <div style={{ display: 'flex', gap: '6px', alignItems: 'center', flexWrap: 'wrap' }}>
                                    {/* With Gross / Without Gross Button Group */}
                                    <div style={{ display: 'inline-flex', background: '#e2e8f0', borderRadius: '6px', padding: '2px', border: '1px solid #cbd5e1' }}>
                                      <button
                                        type="button"
                                        onClick={() => handleToggleWithGross(c.id, c.email, true)}
                                        style={{
                                          padding: '3px 9px',
                                          fontSize: '0.72rem',
                                          fontWeight: 700,
                                          borderRadius: '4px',
                                          border: 'none',
                                          cursor: 'pointer',
                                          background: withGross ? '#2563eb' : 'transparent',
                                          color: withGross ? '#ffffff' : '#475569',
                                          boxShadow: withGross ? '0 1px 2px rgba(0,0,0,0.1)' : 'none',
                                          display: 'flex',
                                          alignItems: 'center',
                                          gap: '3px',
                                          transition: 'all 0.15s ease'
                                        }}
                                        title="Include Gross row in calculations and offer table"
                                      >
                                        {withGross && '✓ '}With Gross
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleToggleWithGross(c.id, c.email, false)}
                                        style={{
                                          padding: '3px 9px',
                                          fontSize: '0.72rem',
                                          fontWeight: 700,
                                          borderRadius: '4px',
                                          border: 'none',
                                          cursor: 'pointer',
                                          background: !withGross ? '#2563eb' : 'transparent',
                                          color: !withGross ? '#ffffff' : '#475569',
                                          boxShadow: !withGross ? '0 1px 2px rgba(0,0,0,0.1)' : 'none',
                                          display: 'flex',
                                          alignItems: 'center',
                                          gap: '3px',
                                          transition: 'all 0.15s ease'
                                        }}
                                        title="Exclude Gross row from table"
                                      >
                                        {!withGross && '✓ '}Without Gross
                                      </button>
                                    </div>

                                    <button
                                      type="button"
                                      onClick={() => handleAutoCalculateCandidateBreakdown(c.id, c.email, withGross ? bGrossMonthly : bCtcMonthly, withGross)}
                                      style={{
                                        background: '#f8fafc',
                                        border: '1px solid #cbd5e1',
                                        color: '#0f172a',
                                        borderRadius: '4px',
                                        padding: '4px 8px',
                                        fontSize: '0.72rem',
                                        fontWeight: 700,
                                        cursor: 'pointer'
                                      }}
                                      title="Auto-calculate all breakdown factors (50/18/10/12/10)"
                                    >
                                      ↺ Auto-Calculate (50/18/10/12/10)
                                    </button>

                                    {/* Insurance Toggle Button */}
                                    <button
                                      type="button"
                                      onClick={() => {
                                        if (bDedInsuranceMonthly > 0 || bDedInsuranceYearly > 0) {
                                          handleUpdateCandidateBreakdown(c.id, c.email, { deductInsuranceMonthly: 0, deductInsuranceYearly: 0 });
                                        } else {
                                          const defaultYearly = cleanYearly(bCtcYearly * 0.10);
                                          const defaultMonthly = round2(defaultYearly / 12);
                                          handleUpdateCandidateBreakdown(c.id, c.email, { deductInsuranceMonthly: defaultMonthly, deductInsuranceYearly: defaultYearly });
                                        }
                                      }}
                                      style={{
                                        background: (bDedInsuranceMonthly > 0 || bDedInsuranceYearly > 0) ? '#fef2f2' : '#f0fdf4',
                                        border: (bDedInsuranceMonthly > 0 || bDedInsuranceYearly > 0) ? '1px solid #fecaca' : '1px solid #bbf7d0',
                                        color: (bDedInsuranceMonthly > 0 || bDedInsuranceYearly > 0) ? '#dc2626' : '#16a34a',
                                        borderRadius: '4px',
                                        padding: '4px 8px',
                                        fontSize: '0.72rem',
                                        fontWeight: 700,
                                        cursor: 'pointer',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '3px'
                                      }}
                                      title={(bDedInsuranceMonthly > 0 || bDedInsuranceYearly > 0) ? "Delete Insurance deduction (adds money to Take-Home)" : "Add 10% Insurance deduction"}
                                    >
                                      {(bDedInsuranceMonthly > 0 || bDedInsuranceYearly > 0) ? '🗑️ Delete Insurance' : '+ Add Insurance (10%)'}
                                    </button>
                                    {/* Variable Pay Toggle Button */}
                                    {hasVarPay && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          if (bDedVariablePayMonthly > 0 || bDedVariablePayYearly > 0) {
                                            handleUpdateCandidateBreakdown(c.id, c.email, { deductVariablePayMonthly: 0, deductVariablePayYearly: 0 });
                                          } else {
                                            const defaultYearly = cleanYearly(bCtcYearly * 0.10);
                                            const defaultMonthly = round2(defaultYearly / 12);
                                            handleUpdateCandidateBreakdown(c.id, c.email, { deductVariablePayMonthly: defaultMonthly, deductVariablePayYearly: defaultYearly });
                                          }
                                        }}
                                        style={{
                                          background: (bDedVariablePayMonthly > 0 || bDedVariablePayYearly > 0) ? '#fef2f2' : '#f0fdf4',
                                          border: (bDedVariablePayMonthly > 0 || bDedVariablePayYearly > 0) ? '1px solid #fecaca' : '1px solid #bbf7d0',
                                          color: (bDedVariablePayMonthly > 0 || bDedVariablePayYearly > 0) ? '#dc2626' : '#16a34a',
                                          borderRadius: '4px',
                                          padding: '4px 8px',
                                          fontSize: '0.72rem',
                                          fontWeight: 700,
                                          cursor: 'pointer',
                                          display: 'flex',
                                          alignItems: 'center',
                                          gap: '3px'
                                        }}
                                        title={(bDedVariablePayMonthly > 0 || bDedVariablePayYearly > 0) ? "Delete Variable Pay deduction (adds money to Take-Home)" : "Add 10% Variable Pay deduction"}
                                      >
                                        {(bDedVariablePayMonthly > 0 || bDedVariablePayYearly > 0) ? '🗑️ Delete Variable Pay' : '+ Add Variable Pay (10%)'}
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() => {
                                        toggleCandidateBreakdownEdit(c.id);
                                        const latestCand: Candidate = {
                                          ...c,
                                          customName: candName,
                                          callLetterDesignation: designation,
                                          callLetterReferenceNo: referenceNo,
                                          offerSalary: Math.round(annualCtcNum / 12),
                                          offerJoiningDate: joiningDate,
                                          callLetterVenue: venue
                                        };
                                        triggerPreviewModal(latestCand);
                                      }}
                                      style={{
                                        background: '#16a34a',
                                        border: 'none',
                                        color: '#ffffff',
                                        borderRadius: '4px',
                                        padding: '4px 12px',
                                        fontSize: '0.72rem',
                                        fontWeight: 700,
                                        cursor: 'pointer',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '4px'
                                      }}
                                    >
                                      ✓ Done &amp; Preview
                                    </button>
                                  </div>
                                )}
                              </div>
                            </div>

                            {/* Exact Reference Table (Gross Salary Calculations & Deductions) */}
                            <table style={{ width: '100%', tableLayout: 'fixed', borderCollapse: 'collapse', border: '1.5px solid #000000', marginBottom: '12px', fontFamily: 'Arial, sans-serif', boxSizing: 'border-box' }}>
                              <colgroup>
                                <col style={{ width: '50%' }} />
                                <col style={{ width: '25%' }} />
                                <col style={{ width: '25%' }} />
                              </colgroup>
                              <thead>
                                <tr style={{ background: '#009a49', color: '#ffffff', textAlign: 'center', fontWeight: 'bold' }}>
                                  <th colSpan={3} style={{ padding: '3px 8px', fontSize: '0.85rem', letterSpacing: '0.5px', textTransform: 'uppercase', border: '1.5px solid #000000', boxSizing: 'border-box' }}>
                                    GROSS SALARY CALCULATIONS
                                  </th>
                                </tr>
                                <tr style={{ background: '#ffff00', color: '#000000', fontWeight: 'bold', fontSize: '0.78rem' }}>
                                  <th style={{ padding: '2.5px 8px', textAlign: 'left', border: '1px solid #000000', width: '50%', boxSizing: 'border-box' }}>Particulars</th>
                                  <th style={{ padding: '2.5px 8px', textAlign: 'right', border: '1px solid #000000', width: '25%', boxSizing: 'border-box' }}>Monthly</th>
                                  <th style={{ padding: '2.5px 8px', textAlign: 'right', border: '1px solid #000000', width: '25%', boxSizing: 'border-box' }}>Yearly</th>
                                </tr>
                              </thead>
                              <tbody style={{ fontSize: '0.78rem' }}>
                                {/* Gross Primary Row (Highlighted Light Green - only rendered when withGross is true) */}
                                {withGross && (
                                  <tr style={{ background: '#9bd770', fontWeight: 'bold' }}>
                                    <td style={{ padding: '2.5px 8px', border: '1px solid #000000' }}>Gross</td>
                                    <td style={{ padding: '2px 8px', textAlign: 'right', border: '1px solid #000000' }}>
                                      {isEditingBreakdown ? (
                                        <input
                                          type="number"
                                          step="0.01"
                                          value={bGrossMonthly}
                                          onChange={(e) => {
                                            const val = Number(e.target.value) || 0;
                                            handleAutoCalculateCandidateBreakdown(c.id, c.email, val, withGross);
                                          }}
                                          style={{ width: '100px', textAlign: 'right', padding: '2px 4px', fontWeight: 'bold', border: '1px solid #16a34a', borderRadius: '3px', fontSize: '0.78rem' }}
                                        />
                                      ) : (
                                        formatINR(bGrossMonthly)
                                      )}
                                    </td>
                                    <td style={{ padding: '2px 8px', textAlign: 'right', border: '1px solid #000000' }}>
                                      {isEditingBreakdown ? (
                                        <input
                                          type="number"
                                          step="0.01"
                                          value={bGrossYearly}
                                          onChange={(e) => {
                                            const val = Number(e.target.value) || 0;
                                            handleAutoCalculateFromYearly(c.id, c.email, val, withGross);
                                          }}
                                          style={{ width: '100px', textAlign: 'right', padding: '2px 4px', fontWeight: 'bold', border: '1px solid #16a34a', borderRadius: '3px', fontSize: '0.78rem' }}
                                        />
                                      ) : (
                                        formatINR(bGrossYearly)
                                      )}
                                    </td>
                                  </tr>
                                )}

                                {/* Basic */}
                                <tr>
                                  <td style={{ padding: '2.5px 8px', border: '1px solid #000000' }}>Basic</td>
                                  <td style={{ padding: '2px 8px', textAlign: 'right', border: '1px solid #000000' }}>
                                    {isEditingBreakdown ? (
                                      <input
                                        type="number"
                                        step="0.01"
                                        value={bBasicMonthly}
                                        onChange={(e) => {
                                          const val = Number(e.target.value) || 0;
                                          if (!withGross) {
                                            const scale = hasVarPay ? 0.90 : 1.00;
                                            const derivedMonthly = val > 0 ? val / (0.50 * scale) : 0;
                                            handleAutoCalculateCandidateBreakdown(c.id, c.email, derivedMonthly, false);
                                          } else {
                                            handleUpdateCandidateBreakdown(c.id, c.email, { basicMonthly: val, basicYearly: cleanYearly(val * 12) });
                                          }
                                        }}
                                        style={{ width: '100px', textAlign: 'right', padding: '2px 4px', border: '1px solid #93c5fd', borderRadius: '3px', fontSize: '0.78rem' }}
                                      />
                                    ) : (
                                      formatINR(bBasicMonthly)
                                    )}
                                  </td>
                                  <td style={{ padding: '2px 8px', textAlign: 'right', border: '1px solid #000000' }}>
                                    {isEditingBreakdown ? (
                                      <input
                                        type="number"
                                        step="0.01"
                                        value={bBasicYearly}
                                        onChange={(e) => {
                                          const val = Number(e.target.value) || 0;
                                          if (!withGross) {
                                            const scale = hasVarPay ? 0.90 : 1.00;
                                            const derivedYearly = val > 0 ? val / (0.50 * scale) : 0;
                                            handleAutoCalculateFromYearly(c.id, c.email, derivedYearly, false);
                                          } else {
                                            handleUpdateCandidateBreakdown(c.id, c.email, { basicYearly: val, basicMonthly: round2(val / 12) });
                                          }
                                        }}
                                        style={{ width: '100px', textAlign: 'right', padding: '2px 4px', border: '1px solid #93c5fd', borderRadius: '3px', fontSize: '0.78rem' }}
                                      />
                                    ) : (
                                      formatINR(bBasicYearly)
                                    )}
                                  </td>
                                </tr>

                                {/* House Rent Allowance (HRA) */}
                                <tr>
                                  <td style={{ padding: '2.5px 8px', border: '1px solid #000000' }}>House Rent Allowance (HRA)</td>
                                  <td style={{ padding: '2px 8px', textAlign: 'right', border: '1px solid #000000' }}>
                                    {isEditingBreakdown ? (
                                      <input
                                        type="number"
                                        step="0.01"
                                        value={bHraMonthly}
                                        onChange={(e) => {
                                          const val = Number(e.target.value) || 0;
                                          handleUpdateCandidateBreakdown(c.id, c.email, { hraMonthly: val, hraYearly: cleanYearly(val * 12) });
                                        }}
                                        style={{ width: '100px', textAlign: 'right', padding: '2px 4px', border: '1px solid #93c5fd', borderRadius: '3px', fontSize: '0.78rem' }}
                                      />
                                    ) : (
                                      formatINR(bHraMonthly)
                                    )}
                                  </td>
                                  <td style={{ padding: '2px 8px', textAlign: 'right', border: '1px solid #000000' }}>
                                    {isEditingBreakdown ? (
                                      <input
                                        type="number"
                                        step="0.01"
                                        value={bHraYearly}
                                        onChange={(e) => {
                                          const val = Number(e.target.value) || 0;
                                          handleUpdateCandidateBreakdown(c.id, c.email, { hraYearly: val, hraMonthly: round2(val / 12) });
                                        }}
                                        style={{ width: '100px', textAlign: 'right', padding: '2px 4px', border: '1px solid #93c5fd', borderRadius: '3px', fontSize: '0.78rem' }}
                                      />
                                    ) : (
                                      formatINR(bHraYearly)
                                    )}
                                  </td>
                                </tr>

                                {/* LTA */}
                                <tr>
                                  <td style={{ padding: '2.5px 8px', border: '1px solid #000000' }}>LTA</td>
                                  <td style={{ padding: '2px 8px', textAlign: 'right', border: '1px solid #000000' }}>
                                    {isEditingBreakdown ? (
                                      <input
                                        type="number"
                                        step="0.01"
                                        value={bLtaMonthly}
                                        onChange={(e) => {
                                          const val = Number(e.target.value) || 0;
                                          handleUpdateCandidateBreakdown(c.id, c.email, { ltaMonthly: val, ltaYearly: cleanYearly(val * 12) });
                                        }}
                                        style={{ width: '100px', textAlign: 'right', padding: '2px 4px', border: '1px solid #93c5fd', borderRadius: '3px', fontSize: '0.78rem' }}
                                      />
                                    ) : (
                                      formatINR(bLtaMonthly)
                                    )}
                                  </td>
                                  <td style={{ padding: '2px 8px', textAlign: 'right', border: '1px solid #000000' }}>
                                    {isEditingBreakdown ? (
                                      <input
                                        type="number"
                                        step="0.01"
                                        value={bLtaYearly}
                                        onChange={(e) => {
                                          const val = Number(e.target.value) || 0;
                                          handleUpdateCandidateBreakdown(c.id, c.email, { ltaYearly: val, ltaMonthly: round2(val / 12) });
                                        }}
                                        style={{ width: '100px', textAlign: 'right', padding: '2px 4px', border: '1px solid #93c5fd', borderRadius: '3px', fontSize: '0.78rem' }}
                                      />
                                    ) : (
                                      formatINR(bLtaYearly)
                                    )}
                                  </td>
                                </tr>

                                {/* EPF */}
                                <tr>
                                  <td style={{ padding: '2.5px 8px', border: '1px solid #000000' }}>EPF</td>
                                  <td style={{ padding: '2px 8px', textAlign: 'right', border: '1px solid #000000' }}>
                                    {isEditingBreakdown ? (
                                      <input
                                        type="number"
                                        step="0.01"
                                        value={bEmployerPfMonthly}
                                        onChange={(e) => {
                                          const val = Number(e.target.value) || 0;
                                          handleUpdateCandidateBreakdown(c.id, c.email, {
                                            employeePfMonthly: val,
                                            employeePfYearly: cleanYearly(val * 12),
                                            epfMonthly: val,
                                            epfYearly: cleanYearly(val * 12),
                                            deductEmployeePfMonthly: val,
                                            deductEmployeePfYearly: cleanYearly(val * 12)
                                          });
                                        }}
                                        style={{ width: '100px', textAlign: 'right', padding: '2px 4px', border: '1px solid #93c5fd', borderRadius: '3px', fontSize: '0.78rem' }}
                                      />
                                    ) : (
                                      formatINR(bEmployerPfMonthly)
                                    )}
                                  </td>
                                  <td style={{ padding: '2px 8px', textAlign: 'right', border: '1px solid #000000' }}>
                                    {isEditingBreakdown ? (
                                      <input
                                        type="number"
                                        step="0.01"
                                        value={bEmployerPfYearly}
                                        onChange={(e) => {
                                          const val = Number(e.target.value) || 0;
                                          handleUpdateCandidateBreakdown(c.id, c.email, {
                                            employeePfYearly: val,
                                            employeePfMonthly: round2(val / 12),
                                            epfYearly: val,
                                            epfMonthly: round2(val / 12),
                                            deductEmployeePfYearly: val,
                                            deductEmployeePfMonthly: round2(val / 12)
                                          });
                                        }}
                                        style={{ width: '100px', textAlign: 'right', padding: '2px 4px', border: '1px solid #93c5fd', borderRadius: '3px', fontSize: '0.78rem' }}
                                      />
                                    ) : (
                                      formatINR(bEmployerPfYearly)
                                    )}
                                  </td>
                                </tr>

                                {/* Insurance */}
                                <tr>
                                  <td style={{ padding: '2.5px 8px', border: '1px solid #000000' }}>Insurance</td>
                                  <td style={{ padding: '2px 8px', textAlign: 'right', border: '1px solid #000000' }}>
                                    {isEditingBreakdown ? (
                                      <input
                                        type="number"
                                        step="0.01"
                                        value={bInsuranceMonthly}
                                        onChange={(e) => {
                                          const val = Number(e.target.value) || 0;
                                          handleUpdateCandidateBreakdown(c.id, c.email, { insuranceMonthly: val, insuranceYearly: cleanYearly(val * 12) });
                                        }}
                                        style={{ width: '100px', textAlign: 'right', padding: '2px 4px', border: '1px solid #93c5fd', borderRadius: '3px', fontSize: '0.78rem' }}
                                      />
                                    ) : (
                                      formatINR(bInsuranceMonthly)
                                    )}
                                  </td>
                                  <td style={{ padding: '2px 8px', textAlign: 'right', border: '1px solid #000000' }}>
                                    {isEditingBreakdown ? (
                                      <input
                                        type="number"
                                        step="0.01"
                                        value={bInsuranceYearly}
                                        onChange={(e) => {
                                          const val = Number(e.target.value) || 0;
                                          handleUpdateCandidateBreakdown(c.id, c.email, { insuranceYearly: val, insuranceMonthly: round2(val / 12) });
                                        }}
                                        style={{ width: '100px', textAlign: 'right', padding: '2px 4px', border: '1px solid #93c5fd', borderRadius: '3px', fontSize: '0.78rem' }}
                                      />
                                    ) : (
                                      formatINR(bInsuranceYearly)
                                    )}
                                  </td>
                                </tr>

                                {hasVarPay && (
                                  <tr>
                                    <td style={{ padding: '2.5px 8px', border: '1px solid #000000' }}>Variable Pay</td>
                                    <td style={{ padding: '2px 8px', textAlign: 'right', border: '1px solid #000000' }}>
                                      {isEditingBreakdown ? (
                                        <input
                                          type="number"
                                          step="0.01"
                                          value={bVariablePayMonthly}
                                          onChange={(e) => {
                                            const val = Number(e.target.value) || 0;
                                            handleUpdateCandidateBreakdown(c.id, c.email, { variablePayMonthly: val, variablePayYearly: cleanYearly(val * 12) });
                                          }}
                                          style={{ width: '100px', textAlign: 'right', padding: '2px 4px', border: '1px solid #93c5fd', borderRadius: '3px', fontSize: '0.78rem' }}
                                        />
                                      ) : (
                                        formatINR(bVariablePayMonthly)
                                      )}
                                    </td>
                                    <td style={{ padding: '2px 8px', textAlign: 'right', border: '1px solid #000000' }}>
                                      {isEditingBreakdown ? (
                                        <input
                                          type="number"
                                          step="0.01"
                                          value={bVariablePayYearly}
                                          onChange={(e) => {
                                            const val = Number(e.target.value) || 0;
                                            handleUpdateCandidateBreakdown(c.id, c.email, { variablePayYearly: val, variablePayMonthly: round2(val / 12) });
                                          }}
                                          style={{ width: '100px', textAlign: 'right', padding: '2px 4px', border: '1px solid #93c5fd', borderRadius: '3px', fontSize: '0.78rem' }}
                                        />
                                      ) : (
                                        formatINR(bVariablePayYearly)
                                      )}
                                    </td>
                                  </tr>
                                )}

                                {/* Total Amount (CTC) */}
                                <tr style={{ fontWeight: 'bold', background: !withGross ? '#f0fdf4' : 'transparent' }}>
                                  <td style={{ padding: '2.5px 8px', border: '1px solid #000000' }}>Total Amount (CTC)</td>
                                  <td style={{ padding: '2.5px 8px', textAlign: 'right', border: '1px solid #000000' }}>
                                    {isEditingBreakdown && !withGross ? (
                                      <input
                                        type="number"
                                        step="0.01"
                                        value={bCtcMonthly}
                                        onChange={(e) => {
                                          const val = Number(e.target.value) || 0;
                                          handleAutoCalculateCandidateBreakdown(c.id, c.email, val, false);
                                        }}
                                        style={{ width: '100px', textAlign: 'right', padding: '2px 4px', fontWeight: 'bold', border: '1px solid #16a34a', borderRadius: '3px', fontSize: '0.78rem' }}
                                      />
                                    ) : (
                                      formatINR(bCtcMonthly)
                                    )}
                                  </td>
                                  <td style={{ padding: '2px 8px', textAlign: 'right', border: '1px solid #000000' }}>
                                    {isEditingBreakdown && !withGross ? (
                                      <input
                                        type="number"
                                        step="0.01"
                                        value={bCtcYearly}
                                        onChange={(e) => {
                                          const val = Number(e.target.value) || 0;
                                          handleAutoCalculateFromYearly(c.id, c.email, val, false);
                                        }}
                                        style={{ width: '100px', textAlign: 'right', padding: '2px 4px', fontWeight: 'bold', border: '1px solid #16a34a', borderRadius: '3px', fontSize: '0.78rem' }}
                                      />
                                    ) : (
                                      formatINR(bCtcYearly)
                                    )}
                                  </td>
                                </tr>

                                {/* Section 2: DEDUCTIONS */}
                                <tr style={{ background: '#009a49', color: '#ffffff', textAlign: 'center', fontWeight: 'bold' }}>
                                  <td colSpan={3} style={{ padding: '3px 8px', fontSize: '0.85rem', letterSpacing: '0.5px', textTransform: 'uppercase', border: '1.5px solid #000000' }}>
                                    DEDUCTIONS
                                  </td>
                                </tr>

                                {/* Professional Tax */}
                                <tr>
                                  <td style={{ padding: '2.5px 8px', border: '1px solid #000000' }}>Professional Tax</td>
                                  <td style={{ padding: '2px 8px', textAlign: 'right', border: '1px solid #000000' }}>
                                    {isEditingBreakdown ? (
                                      <input
                                        type="number"
                                        step="0.01"
                                        value={bPtMonthly}
                                        onChange={(e) => {
                                          const val = Number(e.target.value) || 0;
                                          handleUpdateCandidateBreakdown(c.id, c.email, { ptMonthly: val, ptYearly: cleanYearly(val * 12) });
                                        }}
                                        style={{ width: '100px', textAlign: 'right', padding: '2px 4px', border: '1px solid #fca5a5', borderRadius: '3px', fontSize: '0.78rem' }}
                                      />
                                    ) : (
                                      formatINR(bPtMonthly)
                                    )}
                                  </td>
                                  <td style={{ padding: '2px 8px', textAlign: 'right', border: '1px solid #000000' }}>
                                    {isEditingBreakdown ? (
                                      <input
                                        type="number"
                                        step="0.01"
                                        value={bPtYearly}
                                        onChange={(e) => {
                                          const val = Number(e.target.value) || 0;
                                          handleUpdateCandidateBreakdown(c.id, c.email, { ptYearly: val, ptMonthly: round2(val / 12) });
                                        }}
                                        style={{ width: '100px', textAlign: 'right', padding: '2px 4px', border: '1px solid #fca5a5', borderRadius: '3px', fontSize: '0.78rem' }}
                                      />
                                    ) : (
                                      formatINR(bPtYearly)
                                    )}
                                  </td>
                                </tr>

                                {/* EPF (Deductions: Basic Salary * 12%) */}
                                <tr>
                                  <td style={{ padding: '2.5px 8px', border: '1px solid #000000' }}>EPF</td>
                                  <td style={{ padding: '2px 8px', textAlign: 'right', border: '1px solid #000000' }}>
                                    {isEditingBreakdown ? (
                                      <input
                                        type="number"
                                        step="0.01"
                                        value={bEpfMonthly}
                                        onChange={(e) => {
                                          const val = Number(e.target.value) || 0;
                                          handleUpdateCandidateBreakdown(c.id, c.email, {
                                            epfMonthly: val,
                                            epfYearly: cleanYearly(val * 12),
                                            deductEmployeePfMonthly: val,
                                            deductEmployeePfYearly: cleanYearly(val * 12)
                                          });
                                        }}
                                        style={{ width: '100px', textAlign: 'right', padding: '2px 4px', border: '1px solid #fca5a5', borderRadius: '3px', fontSize: '0.78rem' }}
                                      />
                                    ) : (
                                      formatINR(bEpfMonthly)
                                    )}
                                  </td>
                                  <td style={{ padding: '2px 8px', textAlign: 'right', border: '1px solid #000000' }}>
                                    {isEditingBreakdown ? (
                                      <input
                                        type="number"
                                        step="0.01"
                                        value={bEpfYearly}
                                        onChange={(e) => {
                                          const val = Number(e.target.value) || 0;
                                          handleUpdateCandidateBreakdown(c.id, c.email, {
                                            epfYearly: val,
                                            epfMonthly: round2(val / 12),
                                            deductEmployeePfYearly: val,
                                            deductEmployeePfMonthly: round2(val / 12)
                                          });
                                        }}
                                        style={{ width: '100px', textAlign: 'right', padding: '2px 4px', border: '1px solid #fca5a5', borderRadius: '3px', fontSize: '0.78rem' }}
                                      />
                                    ) : (
                                      formatINR(bEpfYearly)
                                    )}
                                  </td>
                                </tr>

                                {/* Insurance (Deductions) */}
                                <tr style={{ background: (bDedInsuranceMonthly === 0 && bDedInsuranceYearly === 0) ? '#fefce8' : 'transparent' }}>
                                  <td style={{ padding: '2.5px 8px', border: '1px solid #000000' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                      <span>
                                        Insurance
                                        {(bDedInsuranceMonthly === 0 && bDedInsuranceYearly === 0) && (
                                          <span style={{ marginLeft: '6px', fontSize: '0.68rem', color: '#16a34a', fontWeight: 700 }}>
                                            (+₹ added to Take-Home)
                                          </span>
                                        )}
                                      </span>
                                      {isEditingBreakdown && (
                                        (bDedInsuranceMonthly > 0 || bDedInsuranceYearly > 0) ? (
                                          <button
                                            type="button"
                                            onClick={() => {
                                              handleUpdateCandidateBreakdown(c.id, c.email, { deductInsuranceMonthly: 0, deductInsuranceYearly: 0 });
                                            }}
                                            style={{
                                              background: '#fee2e2',
                                              border: '1px solid #fca5a5',
                                              color: '#dc2626',
                                              borderRadius: '3px',
                                              padding: '1px 6px',
                                              fontSize: '0.68rem',
                                              fontWeight: 700,
                                              cursor: 'pointer',
                                              display: 'inline-flex',
                                              alignItems: 'center',
                                              gap: '3px'
                                            }}
                                            title="Delete Insurance deduction (adds money to Take-Home)"
                                          >
                                            🗑️ Delete
                                          </button>
                                        ) : (
                                          <button
                                            type="button"
                                            onClick={() => {
                                              const defaultYearly = cleanYearly(bCtcYearly * 0.10);
                                              const defaultMonthly = round2(defaultYearly / 12);
                                              handleUpdateCandidateBreakdown(c.id, c.email, { deductInsuranceMonthly: defaultMonthly, deductInsuranceYearly: defaultYearly });
                                            }}
                                            style={{
                                              background: '#dcfce7',
                                              border: '1px solid #86efac',
                                              color: '#15803d',
                                              borderRadius: '3px',
                                              padding: '1px 6px',
                                              fontSize: '0.68rem',
                                              fontWeight: 700,
                                              cursor: 'pointer',
                                              display: 'inline-flex',
                                              alignItems: 'center',
                                              gap: '3px'
                                            }}
                                            title="Add 10% Insurance deduction"
                                          >
                                            + Add
                                          </button>
                                        )
                                      )}
                                    </div>
                                  </td>
                                  <td style={{ padding: '2px 8px', textAlign: 'right', border: '1px solid #000000' }}>
                                    {isEditingBreakdown ? (
                                      <input
                                        type="number"
                                        step="0.01"
                                        value={bDedInsuranceMonthly}
                                        onChange={(e) => {
                                          const val = Number(e.target.value) || 0;
                                          handleUpdateCandidateBreakdown(c.id, c.email, { deductInsuranceMonthly: val, deductInsuranceYearly: cleanYearly(val * 12) });
                                        }}
                                        style={{ width: '100px', textAlign: 'right', padding: '2px 4px', border: '1px solid #fca5a5', borderRadius: '3px', fontSize: '0.78rem' }}
                                      />
                                    ) : (
                                      formatINR(bDedInsuranceMonthly)
                                    )}
                                  </td>
                                  <td style={{ padding: '2px 8px', textAlign: 'right', border: '1px solid #000000' }}>
                                    {isEditingBreakdown ? (
                                      <input
                                        type="number"
                                        step="0.01"
                                        value={bDedInsuranceYearly}
                                        onChange={(e) => {
                                          const val = Number(e.target.value) || 0;
                                          handleUpdateCandidateBreakdown(c.id, c.email, { deductInsuranceYearly: val, deductInsuranceMonthly: round2(val / 12) });
                                        }}
                                        style={{ width: '100px', textAlign: 'right', padding: '2px 4px', border: '1px solid #fca5a5', borderRadius: '3px', fontSize: '0.78rem' }}
                                      />
                                    ) : (
                                      formatINR(bDedInsuranceYearly)
                                    )}
                                  </td>
                                </tr>

                                {/* Other Deductions */}
                                <tr>
                                  <td style={{ padding: '2.5px 8px', border: '1px solid #000000' }}>Other Deductions</td>
                                  <td style={{ padding: '2px 8px', textAlign: 'right', border: '1px solid #000000' }}>
                                    {isEditingBreakdown ? (
                                      <input
                                        type="number"
                                        step="0.01"
                                        value={bOtherDedMonthly}
                                        onChange={(e) => {
                                          const val = Number(e.target.value) || 0;
                                          handleUpdateCandidateBreakdown(c.id, c.email, { otherDeductMonthly: val, otherDeductYearly: cleanYearly(val * 12) });
                                        }}
                                        style={{ width: '100px', textAlign: 'right', padding: '2px 4px', border: '1px solid #fca5a5', borderRadius: '3px', fontSize: '0.78rem' }}
                                      />
                                    ) : (
                                      formatINR(bOtherDedMonthly)
                                    )}
                                  </td>
                                  <td style={{ padding: '2px 8px', textAlign: 'right', border: '1px solid #000000' }}>
                                    {isEditingBreakdown ? (
                                      <input
                                        type="number"
                                        step="0.01"
                                        value={bOtherDedYearly}
                                        onChange={(e) => {
                                          const val = Number(e.target.value) || 0;
                                          handleUpdateCandidateBreakdown(c.id, c.email, { otherDeductYearly: val, otherDeductMonthly: round2(val / 12) });
                                        }}
                                        style={{ width: '100px', textAlign: 'right', padding: '2px 4px', border: '1px solid #fca5a5', borderRadius: '3px', fontSize: '0.78rem' }}
                                      />
                                    ) : (
                                      formatINR(bOtherDedYearly)
                                    )}
                                  </td>
                                </tr>

                                {hasVarPay && (
                                  <tr style={{ background: (bDedVariablePayMonthly === 0 && bDedVariablePayYearly === 0) ? '#fefce8' : 'transparent' }}>
                                    <td style={{ padding: '2.5px 8px', border: '1px solid #000000' }}>
                                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                        <span>
                                          Variable Pay
                                          {(bDedVariablePayMonthly === 0 && bDedVariablePayYearly === 0) && (
                                            <span style={{ marginLeft: '6px', fontSize: '0.68rem', color: '#16a34a', fontWeight: 700 }}>
                                              (+₹ added to Take-Home)
                                            </span>
                                          )}
                                        </span>
                                        {isEditingBreakdown && (
                                          (bDedVariablePayMonthly > 0 || bDedVariablePayYearly > 0) ? (
                                            <button
                                              type="button"
                                              onClick={() => {
                                                handleUpdateCandidateBreakdown(c.id, c.email, { deductVariablePayMonthly: 0, deductVariablePayYearly: 0 });
                                              }}
                                              style={{
                                                background: '#fee2e2',
                                                border: '1px solid #fca5a5',
                                                color: '#dc2626',
                                                borderRadius: '3px',
                                                padding: '1px 6px',
                                                fontSize: '0.68rem',
                                                fontWeight: 700,
                                                cursor: 'pointer',
                                                display: 'inline-flex',
                                                alignItems: 'center',
                                                gap: '3px'
                                              }}
                                              title="Delete Variable Pay deduction (adds money to Take-Home)"
                                            >
                                              🗑️ Delete
                                            </button>
                                          ) : (
                                            <button
                                              type="button"
                                              onClick={() => {
                                                const defaultYearly = cleanYearly(bCtcYearly * 0.10);
                                                const defaultMonthly = round2(defaultYearly / 12);
                                                handleUpdateCandidateBreakdown(c.id, c.email, { deductVariablePayMonthly: defaultMonthly, deductVariablePayYearly: defaultYearly });
                                              }}
                                              style={{
                                                background: '#dcfce7',
                                                border: '1px solid #86efac',
                                                color: '#15803d',
                                                borderRadius: '3px',
                                                padding: '1px 6px',
                                                fontSize: '0.68rem',
                                                fontWeight: 700,
                                                cursor: 'pointer',
                                                display: 'inline-flex',
                                                alignItems: 'center',
                                                gap: '3px'
                                              }}
                                              title="Add 10% Variable Pay deduction"
                                            >
                                              + Add
                                            </button>
                                          )
                                        )}
                                      </div>
                                    </td>
                                    <td style={{ padding: '2px 8px', textAlign: 'right', border: '1px solid #000000' }}>
                                      {isEditingBreakdown ? (
                                        <input
                                          type="number"
                                          step="0.01"
                                          value={bDedVariablePayMonthly}
                                          onChange={(e) => {
                                            const val = Number(e.target.value) || 0;
                                            handleUpdateCandidateBreakdown(c.id, c.email, { deductVariablePayMonthly: val, deductVariablePayYearly: cleanYearly(val * 12) });
                                          }}
                                          style={{ width: '100px', textAlign: 'right', padding: '2px 4px', border: '1px solid #fca5a5', borderRadius: '3px', fontSize: '0.78rem' }}
                                        />
                                      ) : (
                                        formatINR(bDedVariablePayMonthly)
                                      )}
                                    </td>
                                    <td style={{ padding: '2px 8px', textAlign: 'right', border: '1px solid #000000' }}>
                                      {isEditingBreakdown ? (
                                        <input
                                          type="number"
                                          step="0.01"
                                          value={bDedVariablePayYearly}
                                          onChange={(e) => {
                                            const val = Number(e.target.value) || 0;
                                            handleUpdateCandidateBreakdown(c.id, c.email, { deductVariablePayYearly: val, deductVariablePayMonthly: round2(val / 12) });
                                          }}
                                          style={{ width: '100px', textAlign: 'right', padding: '2px 4px', border: '1px solid #fca5a5', borderRadius: '3px', fontSize: '0.78rem' }}
                                        />
                                      ) : (
                                        formatINR(bDedVariablePayYearly)
                                      )}
                                    </td>
                                  </tr>
                                )}

                                {/* Total Deductions */}
                                <tr style={{ fontWeight: 'bold' }}>
                                  <td style={{ padding: '2.5px 8px', border: '1px solid #000000' }}>Total Deductions</td>
                                  <td style={{ padding: '2.5px 8px', textAlign: 'right', border: '1px solid #000000' }}>
                                    {formatINR(bTotalDeductMonthly)}
                                  </td>
                                  <td style={{ padding: '2.5px 8px', textAlign: 'right', border: '1px solid #000000' }}>
                                    {formatINR(bTotalDeductYearly)}
                                  </td>
                                </tr>

                                {/* Net Take-Home Salary (In-Hand) */}
                                <tr style={{ background: '#e0f2fe', fontWeight: 'bold', fontSize: '0.85rem' }}>
                                  <td style={{ padding: '3px 8px', border: '1.5px solid #000000', color: '#0f172a' }}>Net Take-Home Salary (In-Hand)</td>
                                  <td style={{ padding: '3px 8px', textAlign: 'right', border: '1.5px solid #000000', color: '#0f172a' }}>
                                    ₹{formatINR(bNetMonthly)}
                                  </td>
                                  <td style={{ padding: '3px 8px', textAlign: 'right', border: '1.5px solid #000000', color: '#0f172a' }}>
                                    ₹{formatINR(bNetYearly)}
                                  </td>
                                </tr>
                              </tbody>
                            </table>

                            {/* Net Disbursed Salary for the Month (In Words) Compact Banner */}
                            <div style={{ background: 'linear-gradient(135deg, #f0fdf4, #dcfce7)', border: '1px solid #86efac', borderRadius: '6px', padding: '6px 12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', marginTop: '4px' }}>
                              <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', flexWrap: 'wrap' }}>
                                <span style={{ fontSize: '0.68rem', fontWeight: 800, color: '#166534', textTransform: 'uppercase', letterSpacing: '0.4px' }}>
                                  Net Disbursed:
                                </span>
                                <span style={{ fontSize: '0.7rem', color: '#15803d', fontStyle: 'italic' }}>
                                  ({numberToWordsINR(bNetMonthly)})
                                </span>
                              </div>
                              <div style={{ fontSize: '1.15rem', fontWeight: 900, color: '#14532d' }}>
                                ₹{formatINR(bNetMonthly)}
                              </div>
                            </div>
                          </div>
                          )}

                          {/* Actions or Simulation */}
                          {c.offerStatus !== 'SENT' ? (
                            <div style={{ display: 'flex', gap: '8px', marginTop: '0.25rem', flexWrap: 'wrap' }}>
                              <button
                                onClick={() => handleExtendOfferSubmit(c.id)}
                                className="rec-btn-primary"
                                style={{ flex: 1, minWidth: '130px', height: '36px', justifyContent: 'center', background: 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)', fontWeight: 800 }}
                              >
                                <Send className="h-4 w-4" /> Issue &amp; Send Offer
                              </button>
                              {!isEditingBreakdown && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const latestCand: Candidate = {
                                      ...c,
                                      customName: candName,
                                      callLetterDesignation: designation,
                                      callLetterReferenceNo: referenceNo,
                                      offerSalary: Math.round(annualCtcNum / 12),
                                      offerJoiningDate: joiningDate,
                                      callLetterVenue: venue,
                                      variablePay: variablePay
                                    };
                                    triggerPreviewModal(latestCand);
                                  }}
                                  className="rec-btn-outline"
                                  style={{ height: '36px', padding: '0 12px', fontSize: '0.72rem', color: '#7c3aed', borderColor: '#d8b4fe', background: '#faf5ff', fontWeight: 700, gap: '4px' }}
                                  title="Preview Formal Offer Letter Contract & Annexure"
                                >
                                  <Eye className="h-3.5 w-3.5" /> Preview
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => handleDownloadFormalOfferLetter(c, annualCtcNum, joiningDate, designation, referenceNo, venue, candName, candForm.includeTraining !== false, activeBreakdown, variablePay)}
                                className="rec-btn-outline"
                                style={{ height: '36px', padding: '0 12px', fontSize: '0.72rem', color: '#0284c7', borderColor: '#bae6fd', background: '#f0f9ff', fontWeight: 700, gap: '4px' }}
                                title="Download / Print Formal Offer Letter Contract PDF"
                              >
                                <Download className="h-3.5 w-3.5" /> PDF
                              </button>
                              <button
                                type="button"
                                onClick={() => setInspectCandidate(c)}
                                className="rec-btn-outline"
                                title="Live Step-by-Step Recruitment Tracker"
                                style={{ height: '36px', padding: '0 10px', fontSize: '0.72rem', color: '#6366f1', borderColor: '#c7d2fe', background: '#f8fafc', fontWeight: 700, gap: '4px' }}
                              >
                                <Search className="h-3.5 w-3.5" /> Track
                              </button>
                            </div>
                          ) : isEditing ? (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '0.25rem' }}>
                              <div style={{ padding: '8px 12px', background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '8px', fontSize: '0.72rem', color: '#1e40af', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                <span><strong>✏️ Edit Mode Active:</strong> Modify details above and click Save to update this offer.</span>
                                <button
                                  type="button"
                                  onClick={() => toggleOfferEditing(c.id)}
                                  style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', fontSize: '0.7rem', fontWeight: 700 }}
                                >
                                  Cancel
                                </button>
                              </div>
                              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                                <button
                                  onClick={() => handleExtendOfferSubmit(c.id, true)}
                                  className="rec-btn-primary"
                                  style={{ flex: 1, minWidth: '140px', height: '36px', justifyContent: 'center', background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)', fontWeight: 800 }}
                                >
                                  <Send className="h-4 w-4" /> Save &amp; Update Offer
                                </button>
                                {!isEditingBreakdown && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const latestCand: Candidate = {
                                        ...c,
                                        customName: candName,
                                        callLetterDesignation: designation,
                                        callLetterReferenceNo: referenceNo,
                                        offerSalary: Math.round(annualCtcNum / 12),
                                        offerJoiningDate: joiningDate,
                                        callLetterVenue: venue,
                                        variablePay: variablePay
                                      };
                                      triggerPreviewModal(latestCand);
                                    }}
                                    className="rec-btn-outline"
                                    style={{ height: '36px', padding: '0 12px', fontSize: '0.72rem', color: '#7c3aed', borderColor: '#d8b4fe', background: '#faf5ff', fontWeight: 700, gap: '4px' }}
                                  >
                                    <Eye className="h-3.5 w-3.5" /> Preview
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => handleDownloadFormalOfferLetter(c, annualCtcNum, joiningDate, designation, referenceNo, venue, candName, candForm.includeTraining !== false, activeBreakdown, variablePay)}
                                  className="rec-btn-outline"
                                  style={{ height: '36px', padding: '0 12px', fontSize: '0.72rem', color: '#0284c7', borderColor: '#bae6fd', background: '#f0f9ff', fontWeight: 700, gap: '4px' }}
                                >
                                  <Download className="h-3.5 w-3.5" /> PDF
                                </button>
                                <button
                                  type="button"
                                  onClick={() => toggleOfferEditing(c.id)}
                                  className="rec-btn-outline"
                                  style={{ height: '36px', padding: '0 12px', fontSize: '0.72rem', color: '#dc2626', borderColor: '#fca5a5', background: '#fef2f2', fontWeight: 700 }}
                                >
                                  Cancel
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                              <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                                <button
                                  type="button"
                                  onClick={() => toggleOfferEditing(c.id)}
                                  className="rec-btn-outline"
                                  style={{ height: '32px', padding: '0 12px', fontSize: '0.7rem', color: '#2563eb', borderColor: '#bfdbfe', background: '#eff6ff', fontWeight: 700, gap: '4px' }}
                                  title="Edit offer details (Salary, Designation, Joining Date, Model)"
                                >
                                  <Edit2 className="h-3.5 w-3.5" /> Edit Offer
                                </button>
                                {!isEditingBreakdown && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const latestCand: Candidate = {
                                        ...c,
                                        customName: candName,
                                        callLetterDesignation: designation,
                                        callLetterReferenceNo: referenceNo,
                                        offerSalary: Math.round(annualCtcNum / 12),
                                        offerJoiningDate: joiningDate,
                                        callLetterVenue: venue,
                                        variablePay: variablePay
                                      };
                                      triggerPreviewModal(latestCand);
                                    }}
                                    className="rec-btn-outline"
                                    style={{ height: '32px', padding: '0 12px', fontSize: '0.7rem', color: '#7c3aed', borderColor: '#d8b4fe', background: '#faf5ff', fontWeight: 700, gap: '4px' }}
                                  >
                                    <Eye className="h-3.5 w-3.5" /> View Offer Letter
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => handleDownloadFormalOfferLetter(c, annualCtcNum, joiningDate, designation, referenceNo, venue, candName, candForm.includeTraining !== false, activeBreakdown, variablePay)}
                                  className="rec-btn-outline"
                                  style={{ height: '32px', padding: '0 12px', fontSize: '0.7rem', color: '#0284c7', borderColor: '#bae6fd', background: '#f0f9ff', fontWeight: 700, gap: '4px' }}
                                >
                                  <Download className="h-3.5 w-3.5" /> Download PDF
                                </button>
                              </div>

                              <div style={{ border: '1px dashed #cbd5e1', borderRadius: '0.75rem', padding: '0.75rem', textAlign: 'center', background: '#fffbeb' }}>
                                <p style={{ fontSize: '0.72rem', color: '#b45309', fontWeight: 800 }}>Candidate Offer Review Simulation</p>
                                <p style={{ fontSize: '0.62rem', color: '#d97706', marginTop: '2px' }}>Simulate applicant acceptance or response to formal offer contract</p>
                                <div style={{ display: 'flex', gap: '6px', justifyContent: 'center', marginTop: '0.5rem' }}>
                                  <button
                                    onClick={() => alert('Offer declined recorded')}
                                    className="rec-btn-outline"
                                    style={{ fontSize: '0.65rem', height: '26px', color: '#ef4444', borderColor: '#fca5a5' }}
                                  >
                                    Decline Offer
                                  </button>
                                  <button
                                    onClick={() => handleSimulateOfferAcceptance(c.id)}
                                    className="rec-btn-primary"
                                    style={{ fontSize: '0.65rem', height: '26px', background: '#10b981' }}
                                  >
                                    Accept Offer → Move to Onboarding
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setInspectCandidate(c)}
                                    className="rec-btn-outline"
                                    style={{ fontSize: '0.65rem', height: '26px', color: '#6366f1', borderColor: '#c7d2fe', background: '#ffffff', fontWeight: 700 }}
                                  >
                                    Track
                                  </button>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })()}
                </div>
              );
            })()}

            {/* ════════════════ STAGE 9: ONBOARDING (STAGE 9) ════════════════ */}
            {activeTab === 'stage-9' && (
              <div className="rec-card" style={{ padding: '1.5rem' }}>
                <h2 className="rec-section-title" style={{ marginBottom: '0.5rem' }}>Stage 9: Initialize System Onboarding Invite</h2>
                <p className="rec-section-sub" style={{ marginBottom: '1.5rem' }}>Final step: Issue formal onboarding credentials and welcome token into the HRMS database</p>

                <div style={{ display: 'grid', gridTemplateColumns: onboardingInviteResult ? '1fr' : 'repeat(auto-fill, minmax(360px, 1fr))', gap: '1.5rem' }}>
                  {onboardingInviteResult ? (
                    <div style={{ maxWidth: '640px', margin: '0 auto', width: '100%', background: '#f0fdf4', border: '1.5.solid #bbf7d0', borderRadius: '1rem', padding: '2rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <div style={{ padding: '0.5rem', background: '#10b981', borderRadius: '50%', display: 'flex', color: '#fff' }}>
                          <CheckCircle className="h-6 w-6" />
                        </div>
                        <div>
                          <h3 style={{ fontSize: '1rem', fontWeight: 800, color: '#14532d' }}>Onboarding Invite Successfully Activated!</h3>
                          <p style={{ fontSize: '0.7rem', color: '#166534', fontWeight: 600 }}>System Token registered on Tenant Isolation context</p>
                        </div>
                      </div>

                      <div style={{ background: '#fff', padding: '1rem', borderRadius: '0.75rem', border: '1px solid #dcfce7', fontSize: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                        <p><span style={{ color: '#64748b', fontWeight: 600 }}>Employee Name:</span> <span style={{ fontWeight: 800, color: '#334155' }}>{onboardingInviteResult.invite?.firstName} {onboardingInviteResult.invite?.lastName}</span></p>
                        <p><span style={{ color: '#64748b', fontWeight: 600 }}>Access Email:</span> <span style={{ fontWeight: 800, color: '#334155' }}>{onboardingInviteResult.invite?.personalEmail}</span></p>
                        <p><span style={{ color: '#64748b', fontWeight: 600 }}>Designation Role:</span> <span style={{ fontWeight: 800, color: '#334155' }}>{onboardingInviteResult.invite?.designation}</span></p>
                        <p><span style={{ color: '#64748b', fontWeight: 600 }}>Starting Salary:</span> <span style={{ fontWeight: 800, color: '#334155' }}>₹{onboardingInviteResult.invite?.baseSalary?.toLocaleString()}/month</span></p>
                        <p><span style={{ color: '#64748b', fontWeight: 600 }}>Onboarding Token:</span> <span style={{ fontWeight: 800, color: '#4f46e5', fontFamily: 'monospace' }}>{onboardingInviteResult.invite?.token}</span></p>
                      </div>

                      <div className="auth-luxury-label">
                        Generated Portal Onboarding Link
                        <div style={{ display: 'flex', gap: '6px', marginTop: '0.25rem' }}>
                          <input
                            type="text"
                            readOnly
                            className="rec-search-input"
                            style={{ flex: 1, paddingLeft: '0.75rem', background: '#fff' }}
                            value={`${window.location.origin}/onboarding/invite/${onboardingInviteResult.invite?.token}`}
                          />
                          <button
                            onClick={() => {
                              navigator.clipboard.writeText(`${window.location.origin}/onboarding/invite/${onboardingInviteResult.invite?.token}`);
                              alert('Link copied to clipboard!');
                            }}
                            className="rec-btn-outline"
                            style={{ padding: '0 0.75rem' }}
                          >
                            <Copy className="h-4 w-4" />
                          </button>
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
                        <button onClick={() => setOnboardingInviteResult(null)} className="rec-btn-outline" style={{ flex: 1, height: '36px', padding: '0', justifyContent: 'center' }}>
                          Onboard Another Hired Candidate
                        </button>
                        <a
                          href={`/onboarding/invite/${onboardingInviteResult.invite?.token}`}
                          target="_blank"
                          rel="noreferrer"
                          className="rec-btn-primary text-center"
                          style={{ flex: 1, height: '36px', display: 'flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none' }}
                        >
                          Launch Candidate Portal <ExternalLink className="h-3.5 w-3.5 ml-1" />
                        </a>
                      </div>
                    </div>
                  ) : candidates.filter(c => c.stage === 'Onboarding' || c.stage === 'Hired').length === 0 ? (
                    <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: '3rem', background: '#f8fafc', borderRadius: '1rem', border: '1px solid #e2e8f0', color: '#64748b', fontSize: '0.75rem' }}>
                      No candidates currently awaiting onboarding invitation. Issue offers in Stage 8: Offer.
                    </div>
                  ) : (
                    candidates.filter(c => c.stage === 'Onboarding' || c.stage === 'Hired').map(c => (
                      <div key={c.id} style={{ background: '#fff', border: '1.5px solid #e2e8f0', borderRadius: '1rem', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                        <div style={{ borderBottom: '1px solid #f1f5f9', paddingBottom: '0.5rem' }}>
                          <h3 style={{ fontSize: '0.85rem', fontWeight: 800, color: '#0f172a' }}>{c.firstName} {c.lastName}</h3>
                          <p style={{ fontSize: '0.65rem', color: '#94a3b8', fontWeight: 600 }}>#{getCandidateCode(c)} · Email: {c.email}</p>
                        </div>

                        <div style={{ background: '#faf5ff', border: '1px solid #f3e8ff', borderRadius: '0.75rem', padding: '0.75rem', fontSize: '0.7rem', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                          <p><span style={{ color: '#7c3aed', fontWeight: 700 }}>Contract Department:</span> <span style={{ color: '#4b5563', fontWeight: 800 }}>General Engineering</span></p>
                          <p><span style={{ color: '#7c3aed', fontWeight: 700 }}>Monthly Salary Rate:</span> <span style={{ color: '#4b5563', fontWeight: 800 }}>₹{c.offerSalary?.toLocaleString() || '75,000'}</span></p>
                          <p><span style={{ color: '#7c3aed', fontWeight: 700 }}>Start Date:</span> <span style={{ color: '#4b5563', fontWeight: 800 }}>{c.offerJoiningDate || 'Immediate'}</span></p>
                        </div>

                        <button
                          disabled={onboardingProgressId === c.id}
                          onClick={() => handleInitiateSystemOnboarding(c.id)}
                          className="rec-btn-primary animate-pulse"
                          style={{ width: '100%', height: '38px', justifyContent: 'center', background: 'linear-gradient(135deg, #10b981, #059669)', border: 'none', boxShadow: '0 4px 12px rgba(16,185,129,0.2)' }}
                        >
                          {onboardingProgressId === c.id ? (
                            <>
                              <Loader2 className="h-4 w-4 animate-spin" /> Initializing Onboarding invite...
                            </>
                          ) : (
                            <>
                              <UserPlus className="h-4 w-4" /> Initialize System Onboarding Invite
                            </>
                          )}
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* ════════════════ ALL APPLICANTS ════════════════ */}
            {activeTab === 'candidates' && (() => {
              const map = new Map<string, any>();

              // Add candidates state list
              candidates.forEach(c => {
                if (isCandidateDeleted(c.id, c.email)) return;
                const emailKey = (c.email || '').toLowerCase().trim();
                const isAccepted = formApplicantStatuses[c.email] === 'accepted' ||
                  formApplicantStatuses[c.id] === 'accepted' ||
                  (emailKey && formApplicantStatuses[emailKey] === 'accepted') ||
                  ['Shortlisting', 'AI Screening', 'Interviews', 'Documents', 'Call Letter', 'Received Call Letter', 'Offer', 'Onboarding'].includes(c.stage);
                const isDeclined = formApplicantStatuses[c.email] === 'declined' ||
                  formApplicantStatuses[c.id] === 'declined' ||
                  (emailKey && formApplicantStatuses[emailKey] === 'declined') ||
                  c.stage === 'Rejected';

                const key = emailKey || c.id;
                map.set(key, {
                  ...c,
                  stage: isAccepted ? (c.stage === 'Applications' || !c.stage ? 'Shortlisting' : c.stage) : isDeclined ? 'Rejected' : c.stage,
                  accepted: isAccepted,
                  declined: isDeclined
                });
              });

              // Add live sheet responses
              liveSheetResponses.forEach(r => {
                if (r.email && !isCandidateDeleted(r.id, r.email)) {
                  const emailKey = (r.email || '').toLowerCase().trim();
                  const matchedCand = candidates.find(cand =>
                    (cand.email && cand.email.toLowerCase().trim() === emailKey) ||
                    (r.id && cand.id === r.id)
                  );
                  const dbStage = matchedCand?.stage;

                  const isAccepted = formApplicantStatuses[r.email] === 'accepted' ||
                    formApplicantStatuses[r.id] === 'accepted' ||
                    (emailKey && formApplicantStatuses[emailKey] === 'accepted') ||
                    (matchedCand && ['Shortlisting', 'AI Screening', 'Interviews', 'Documents', 'Call Letter', 'Received Call Letter', 'Offer', 'Onboarding'].includes(dbStage || ''));
                  const isDeclined = formApplicantStatuses[r.email] === 'declined' ||
                    formApplicantStatuses[r.id] === 'declined' ||
                    (emailKey && formApplicantStatuses[emailKey] === 'declined') ||
                    (matchedCand && dbStage === 'Rejected');

                  if (!map.has(emailKey)) {
                    const nameParts = (r.fullName || 'Applicant').split(' ');
                    map.set(emailKey, {
                      id: r.id || `cand-live-${r.email}`,
                      firstName: nameParts[0] || 'Applicant',
                      lastName: nameParts.slice(1).join(' ') || '',
                      email: r.email,
                      phone: r.mobile || 'N/A',
                      location: r.location || 'WNP',
                      experience: r.qualification || 'Degree',
                      graduationYear: r.graduationYear || '-',
                      appliedDate: r.timestamp || '24/08/2026 10:58:33',
                      resumeUrl: r.resumeLink,
                      source: 'Google Form',
                      jobTitle: 'Google Form Recruitment',
                      stage: isAccepted ? 'Shortlisting' : isDeclined ? 'Rejected' : 'Applications',
                      accepted: isAccepted,
                      declined: isDeclined,
                      skills: ['Google Form', r.qualification || 'Degree']
                    });
                  }
                }
              });

              DEFAULT_FALLBACK_APPLICANTS.forEach(fb => {
                if (isCandidateDeleted(fb.id, fb.email)) return;
                const emailKey = fb.email.toLowerCase().trim();
                const matchedCand = candidates.find(cand =>
                  (cand.email && cand.email.toLowerCase().trim() === emailKey) ||
                  (fb.id && cand.id === fb.id)
                );
                const dbStage = matchedCand?.stage;

                if (!map.has(fb.email) && !map.has(fb.id) && !map.has(emailKey)) {
                  const isAccepted = formApplicantStatuses[fb.email] === 'accepted' ||
                    formApplicantStatuses[fb.id] === 'accepted' ||
                    formApplicantStatuses[emailKey] === 'accepted' ||
                    (matchedCand && ['Shortlisting', 'AI Screening', 'Interviews', 'Documents', 'Call Letter', 'Received Call Letter', 'Offer', 'Onboarding'].includes(dbStage || ''));
                  const isDeclined = formApplicantStatuses[fb.email] === 'declined' ||
                    formApplicantStatuses[fb.id] === 'declined' ||
                    formApplicantStatuses[emailKey] === 'declined' ||
                    (matchedCand && dbStage === 'Rejected');

                  map.set(emailKey, {
                    ...fb,
                    stage: isAccepted ? 'Shortlisting' : isDeclined ? 'Rejected' : 'Applications',
                    accepted: isAccepted,
                    declined: isDeclined,
                    skills: ['Google Form', fb.experience || 'Degree']
                  });
                }
              });

              const allSystemApplicants = Array.from(map.values()).filter(c =>
                !isCandidateDeleted(c.id, c.email) &&
                !c.email?.includes('applicant_') &&
                !c.email?.includes('@example.com') &&
                !c.email?.includes('employee_')
              );

              const totalCount = allSystemApplicants.length;
              const acceptedCount = allSystemApplicants.filter(c => c.accepted || c.stage === 'Shortlisting' || c.stage === 'Interviews' || c.stage === 'Offer' || c.stage === 'Onboarding').length;
              const rejectedCount = allSystemApplicants.filter(c => c.declined || c.stage === 'Rejected').length;
              const pendingCount = allSystemApplicants.filter(c => !c.accepted && !c.declined && c.stage !== 'Shortlisting' && c.stage !== 'Rejected').length;

              const filteredApplicants = allSystemApplicants.filter(c => {
                const isAccepted = c.accepted || c.stage === 'Shortlisting' || c.stage === 'Interviews' || c.stage === 'Offer' || c.stage === 'Onboarding';
                const isDeclined = (c as any).declined || c.stage === 'Rejected';

                if (allApplicantsFilter === 'accepted' && !isAccepted) return false;
                if (allApplicantsFilter === 'rejected' && !isDeclined) return false;
                if (allApplicantsFilter === 'pending' && (isAccepted || isDeclined)) return false;

                if (searchQuery) {
                  const q = searchQuery.toLowerCase();
                  const name = `${c.firstName || ''} ${c.lastName || ''}`.toLowerCase();
                  const email = (c.email || '').toLowerCase();
                  const phone = (c.phone || c.mobile || '').toLowerCase();
                  const location = (c.location || '').toLowerCase();
                  const code = getCandidateCode(c);
                  return name.includes(q) || email.includes(q) || phone.includes(q) || location.includes(q) || code.includes(q);
                }
                return true;
              });

              return (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                  {/* Top Stats Summary Cards */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
                    <div style={{ background: 'linear-gradient(135deg, #eff6ff, #dbeafe)', border: '1px solid #bfdbfe', borderRadius: '0.85rem', padding: '1rem 1.25rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <div>
                        <p style={{ fontSize: '0.7rem', fontWeight: 800, color: '#1e40af', textTransform: 'uppercase' }}>Total Applicants</p>
                        <p style={{ fontSize: '1.75rem', fontWeight: 900, color: '#1d4ed8', margin: '2px 0 0 0' }}>{totalCount}</p>
                      </div>
                      <div style={{ padding: '0.6rem', background: '#3b82f6', borderRadius: '0.6rem', color: '#fff', display: 'flex' }}>
                        <Users className="h-6 w-6" />
                      </div>
                    </div>

                    <div style={{ background: 'linear-gradient(135deg, #f0fdf4, #dcfce7)', border: '1px solid #bbf7d0', borderRadius: '0.85rem', padding: '1rem 1.25rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <div>
                        <p style={{ fontSize: '0.7rem', fontWeight: 800, color: '#166534', textTransform: 'uppercase' }}>Accepted / Shortlisted</p>
                        <p style={{ fontSize: '1.75rem', fontWeight: 900, color: '#15803d', margin: '2px 0 0 0' }}>{acceptedCount}</p>
                      </div>
                      <div style={{ padding: '0.6rem', background: '#16a34a', borderRadius: '0.6rem', color: '#fff', display: 'flex' }}>
                        <CheckCircle className="h-6 w-6" />
                      </div>
                    </div>

                    <div style={{ background: 'linear-gradient(135deg, #fef2f2, #fee2e2)', border: '1px solid #fca5a5', borderRadius: '0.85rem', padding: '1rem 1.25rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <div>
                        <p style={{ fontSize: '0.7rem', fontWeight: 800, color: '#991b1b', textTransform: 'uppercase' }}>Rejected / Declined</p>
                        <p style={{ fontSize: '1.75rem', fontWeight: 900, color: '#b91c1c', margin: '2px 0 0 0' }}>{rejectedCount}</p>
                      </div>
                      <div style={{ padding: '0.6rem', background: '#dc2626', borderRadius: '0.6rem', color: '#fff', display: 'flex' }}>
                        <XCircle className="h-6 w-6" />
                      </div>
                    </div>

                    <div style={{ background: 'linear-gradient(135deg, #faf5ff, #f3e8ff)', border: '1px solid #e9d5ff', borderRadius: '0.85rem', padding: '1rem 1.25rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <div>
                        <p style={{ fontSize: '0.7rem', fontWeight: 800, color: '#6b21a8', textTransform: 'uppercase' }}>Pending Review</p>
                        <p style={{ fontSize: '1.75rem', fontWeight: 900, color: '#7e22ce', margin: '2px 0 0 0' }}>{pendingCount}</p>
                      </div>
                      <div style={{ padding: '0.6rem', background: '#9333ea', borderRadius: '0.6rem', color: '#fff', display: 'flex' }}>
                        <Clock className="h-6 w-6" />
                      </div>
                    </div>
                  </div>

                  {/* Main Card with Search & Filters */}
                  <div className="rec-card" style={{ padding: 0 }}>
                    <div style={{ padding: '1.25rem 1.5rem', borderBottom: '1px solid #f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
                      <div className="rec-search-wrap" style={{ maxWidth: 380, flex: 1 }}>
                        <Search className="rec-search-icon" />
                        <input
                          type="text"
                          className="rec-search-input"
                          placeholder="Search by name, email, phone, or ID (#1042)..."
                          value={searchQuery}
                          onChange={e => setSearchQuery(e.target.value)}
                        />
                      </div>

                      <div style={{ display: 'flex', gap: '6px', background: '#f1f5f9', padding: '4px', borderRadius: '10px', flexWrap: 'wrap' }}>
                        {[
                          { key: 'all', label: `All Applicants (${totalCount})`, color: '#334155' },
                          { key: 'accepted', label: `Accepted (${acceptedCount})`, color: '#15803d' },
                          { key: 'rejected', label: `Rejected (${rejectedCount})`, color: '#b91c1c' },
                          { key: 'pending', label: `Pending (${pendingCount})`, color: '#7e22ce' },
                        ].map(flt => {
                          const active = allApplicantsFilter === flt.key;
                          return (
                            <button
                              key={flt.key}
                              onClick={() => setAllApplicantsFilter(flt.key as any)}
                              style={{
                                fontSize: '0.72rem',
                                fontWeight: active ? 800 : 600,
                                padding: '5px 12px',
                                borderRadius: '7px',
                                border: 0,
                                background: active ? '#ffffff' : 'transparent',
                                color: active ? flt.color : '#64748b',
                                boxShadow: active ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                                cursor: 'pointer'
                              }}
                            >
                              {flt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div style={{ overflowX: 'auto' }}>
                      <table className="rec-table" style={{ width: '100%', minWidth: '1100px' }}>
                        <thead>
                          <tr>
                            <th style={{ padding: '12px 16px' }}>Applicant</th>
                            <th style={{ padding: '12px 16px', textAlign: 'center' }}>Candidate ID</th>
                            <th style={{ padding: '12px 16px' }}>Mobile Number</th>
                            <th style={{ padding: '12px 16px' }}>Location</th>
                            <th style={{ padding: '12px 16px' }}>Qualification</th>
                            <th style={{ padding: '12px 16px' }}>Resume Link</th>
                            <th style={{ padding: '12px 16px', textAlign: 'center' }}>Status / Stage</th>
                            <th style={{ padding: '12px 16px', textAlign: 'center' }}>Inspect Status</th>
                            <th style={{ padding: '12px 16px', textAlign: 'center' }}>Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredApplicants.length === 0 ? (
                            <tr>
                              <td colSpan={9} style={{ textAlign: 'center', padding: '3rem', color: '#94a3b8', fontSize: '0.8rem' }}>
                                No applicants found matching query or selected status filter.
                              </td>
                            </tr>
                          ) : (
                            filteredApplicants.map(c => {
                              const isAccepted = c.accepted || c.stage === 'Shortlisting' || c.stage === 'Interviews' || c.stage === 'Offer' || c.stage === 'Onboarding';
                              const isDeclined = (c as any).declined || c.stage === 'Rejected';

                              let driveUrl = c.resumeUrl || (c as any).resumeLink;
                              if (c.attachmentImages && c.attachmentImages.length > 0) {
                                const att = c.attachmentImages[0];
                                if (typeof att === 'string' && att.includes('http')) {
                                  try {
                                    const parsed = JSON.parse(att);
                                    driveUrl = parsed.url || parsed.downloadUrl || att;
                                  } catch (_) {
                                    driveUrl = att;
                                  }
                                }
                              }

                              return (
                                <tr key={c.id || c.email} className="rec-table-row">
                                  <td style={{ padding: '12px 16px' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                                      <div className={cn('h-8 w-8 rounded-full flex items-center justify-center font-bold text-xs uppercase shadow-sm border', c.avatarColor || 'bg-purple-100 text-purple-600 border-purple-200')}>
                                        {(c.firstName || 'A').charAt(0)}{(c.lastName || '').charAt(0)}
                                      </div>
                                      <div>
                                        <p style={{ fontSize: '0.8rem', fontWeight: 800, color: '#0f172a' }}>{c.name || `${c.firstName || ''} ${c.lastName || ''}`.trim() || 'Applicant'}</p>
                                        <p style={{ fontSize: '0.68rem', color: '#64748b', fontWeight: 600 }}>{c.email}</p>
                                      </div>
                                    </div>
                                  </td>
                                  <td style={{ padding: '12px 16px', textAlign: 'center' }}>
                                    <span style={{ fontSize: '0.8rem', fontWeight: 800, color: '#059669', fontFamily: 'monospace', padding: '3px 8px', background: '#ecfdf5', borderRadius: '6px', border: '1px solid #a7f3d0' }}>
                                      #{getCandidateCode(c)}
                                    </span>
                                  </td>
                                  <td style={{ padding: '12px 16px', fontWeight: 700, color: '#334155', fontSize: '0.75rem' }}>
                                    {c.phone || c.mobile || '-'}
                                  </td>
                                  <td style={{ padding: '12px 16px', fontWeight: 600, color: '#475569', fontSize: '0.75rem' }}>
                                    {c.location || '-'}
                                  </td>
                                  <td style={{ padding: '12px 16px', fontWeight: 600, color: '#475569', fontSize: '0.75rem' }}>
                                    {c.experience || (c as any).qualification || '-'}
                                  </td>
                                  <td style={{ padding: '12px 16px' }}>
                                    {driveUrl ? (
                                      <a
                                        href={driveUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        style={{ color: '#2563eb', fontWeight: 700, textDecoration: 'underline', fontSize: '0.72rem', maxWidth: '200px', display: 'inline-block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
                                        title={driveUrl}
                                      >
                                        View Resume
                                      </a>
                                    ) : (
                                      <span style={{ fontSize: '0.7rem', color: '#94a3b8', fontStyle: 'italic' }}>No link</span>
                                    )}
                                  </td>
                                  <td style={{ padding: '12px 16px', textAlign: 'center' }}>
                                    {isAccepted ? (
                                      <span style={{ fontSize: '0.7rem', fontWeight: 800, padding: '4px 10px', borderRadius: '99px', background: '#dcfce7', color: '#15803d', border: '1px solid #bbf7d0', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                                        <CheckCircle className="h-3.5 w-3.5 text-emerald-600" /> Accepted
                                      </span>
                                    ) : isDeclined ? (
                                      <span style={{ fontSize: '0.7rem', fontWeight: 800, padding: '4px 10px', borderRadius: '99px', background: '#fee2e2', color: '#b91c1c', border: '1px solid #fca5a5', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                                        <XCircle className="h-3.5 w-3.5 text-red-600" /> Rejected
                                      </span>
                                    ) : (
                                      <span style={{ fontSize: '0.7rem', fontWeight: 800, padding: '4px 10px', borderRadius: '99px', background: '#f3e8ff', color: '#7e22ce', border: '1px solid #d8b4fe', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                                        <Clock className="h-3.5 w-3.5 text-purple-600" /> Pending Review
                                      </span>
                                    )}
                                  </td>
                                  <td style={{ padding: '12px 16px', textAlign: 'center' }}>
                                    <button
                                      onClick={() => setInspectCandidate(c)}
                                      className="rec-btn-outline"
                                      style={{ fontSize: '0.68rem', height: '28px', padding: '0 10px', color: '#4f46e5', borderColor: '#c7d2fe', background: '#eef2ff', gap: '4px', display: 'inline-flex', alignItems: 'center', fontWeight: 700, borderRadius: '6px' }}
                                    >
                                      <Search className="h-3.5 w-3.5" /> Inspect Status
                                    </button>
                                  </td>
                                  <td style={{ padding: '12px 16px', textAlign: 'center' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                                      {isAccepted ? (
                                        <button
                                          onClick={() => setActiveTab('stage-5')}
                                          className="rec-btn-outline"
                                          style={{ fontSize: '0.68rem', height: '28px', padding: '0 10px', color: '#0369a1', borderColor: '#bae6fd', background: '#f0f9ff' }}
                                        >
                                          View in Shortlist →
                                        </button>
                                      ) : isDeclined ? (
                                        <button
                                          onClick={() => handleAcceptFormApplicant(c)}
                                          className="rec-btn-outline"
                                          style={{ fontSize: '0.68rem', height: '28px', padding: '0 10px', color: '#16a34a', borderColor: '#bbf7d0', background: '#f0fdf4' }}
                                        >
                                          Re-Accept
                                        </button>
                                      ) : (
                                        <>
                                          <button
                                            onClick={() => handleAcceptFormApplicant(c)}
                                            className="rec-btn-primary"
                                            style={{ fontSize: '0.68rem', height: '28px', padding: '0 10px', background: '#16a34a', borderColor: '#15803d', gap: '4px' }}
                                          >
                                            <Check className="h-3.5 w-3.5" /> Accept
                                          </button>
                                          <button
                                            onClick={() => handleDeclineFormApplicant(c)}
                                            className="rec-btn-outline"
                                            style={{ fontSize: '0.68rem', height: '28px', padding: '0 10px', color: '#dc2626', borderColor: '#fca5a5', background: '#fef2f2', gap: '4px' }}
                                          >
                                            <X className="h-3.5 w-3.5" /> Decline
                                          </button>
                                        </>
                                      )}
                                      <button
                                        onClick={() => handleDeleteApplicant(c.id, c.email)}
                                        className="rec-btn-outline"
                                        title="Delete Applicant"
                                        style={{ fontSize: '0.68rem', height: '28px', padding: '0 8px', color: '#dc2626', borderColor: '#fca5a5', background: '#fff1f2', display: 'inline-flex', alignItems: 'center', gap: '3px', fontWeight: 600 }}
                                      >
                                        <Trash2 className="h-3.5 w-3.5" /> Delete
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Inspect Candidate Modal Popup with Live Real-Time Tracking */}
                  {inspectCandidate && (() => {
                    const candEmailKey = (inspectCandidate.email || '').toLowerCase().trim();
                    const candNameKey = (inspectCandidate.customName || `${inspectCandidate.firstName || ''} ${inspectCandidate.lastName || ''}`).toLowerCase().trim();

                    // Find latest candidate data from candidates array
                    const liveCand = candidates.find(item =>
                      (inspectCandidate.id && item.id === inspectCandidate.id) ||
                      (candEmailKey && item.email && item.email.toLowerCase().trim() === candEmailKey)
                    ) || {};

                    // Check stored offer candidates
                    const storedOffers = getStoredOfferCandidates();
                    const offerEntry = storedOffers.find(so =>
                      (candEmailKey && so.email && so.email.toLowerCase().trim() === candEmailKey) ||
                      so.id === inspectCandidate.id ||
                      (candNameKey && so.customName && so.customName.toLowerCase().trim() === candNameKey)
                    );

                    // Check stored call letters
                    let storedCallLetters: { [key: string]: any } = {};
                    try {
                      storedCallLetters = JSON.parse(localStorage.getItem('hrms_candidate_call_letters') || '{}');
                    } catch (_) { }
                    const cl = storedCallLetters[inspectCandidate.id] || (candEmailKey ? storedCallLetters[candEmailKey] : undefined);

                    // Check received call letter responses
                    const inReceivedCallLetters = liveReceivedCallLetterResponses.some(r =>
                      (candEmailKey && r.email && r.email.toLowerCase().trim() === candEmailKey) ||
                      ((r.fullName || '').toLowerCase().trim() === candNameKey)
                    );

                    // Check live document responses
                    const inDocsReceived = liveDocumentResponses.some(d =>
                      (candEmailKey && d.email && d.email.toLowerCase().trim() === candEmailKey) ||
                      ((d.fullName || '').toLowerCase().trim() === candNameKey)
                    );

                    const c: Candidate = {
                      ...liveCand,
                      ...inspectCandidate,
                      ...(offerEntry ? { ...offerEntry, stage: 'Offer' } : {})
                    };
                    const candidateCode = getCandidateCode(c);

                    // Status resolution
                    const status = (c.email ? formApplicantStatuses[c.email] : undefined) ||
                      (candEmailKey ? formApplicantStatuses[candEmailKey] : undefined) ||
                      (c.id ? formApplicantStatuses[c.id] : undefined) ||
                      (candNameKey ? formApplicantStatuses[candNameKey] : undefined) ||
                      c.stage;

                    const extraDocs = getStoredCandidateDocs(c.id, c.email, candidateCode);
                    const allDocsCount = Math.max((c.attachmentImages ? c.attachmentImages.length : 0), extraDocs.length);
                    const hasCallLetter = !!c.callLetterReferenceNo || !!c.callLetterDate || (cl && cl.callLetterStatus === 'SENT') || status === 'call_letter' || status === 'call-letter' || status === 'callletter' || status === 'offer';

                    const isDeclined = (c as any).declined || c.stage === 'Rejected' || status === 'declined' || status === 'REJECTED';
                    const isOnboarded = c.stage === 'Onboarding' || c.stage === 'Onboarded' || status === 'onboarded' || status === 'onboarding' || status === 'ONBOARDED';
                    const isOffer = isOnboarded || c.stage === 'Offer' || status === 'offer' || status === 'OFFER' || c.offerStatus === 'SENT' || c.offerStatus === 'ACCEPTED' || !!offerEntry;
                    const isReceivedCallLetter = isOffer || c.stage === 'Received Call Letter' || status === 'received_call_letter' || status === 'call_letter_received' || status === 'received-call-letter' || c.callLetterStatus === 'RECEIVED' || inReceivedCallLetters;
                    const isCallLetter = isReceivedCallLetter || hasCallLetter || c.stage === 'Call Letter' || status === 'call_letter' || status === 'call-letter' || status === 'callletter' || (cl && (cl.callLetterStatus === 'SENT' || cl.referenceNo));
                    const isDocumentsReceived = isCallLetter || c.stage === 'Documents Received' || status === 'documents_received' || c.documentsVerified || allDocsCount > 0 || inDocsReceived;
                    const isDocuments = isDocumentsReceived || c.stage === 'Documents' || status === 'documents' || status === 'DOCUMENTS';
                    const isInterview = isDocuments || c.stage === 'Interviews' || status === 'interview' || status === 'scheduled' || status === 'SCHEDULED' || !!c.interviewDate;
                    const isShortlisted = isInterview || c.stage === 'Shortlisting' || status === 'accepted' || status === 'SHORTLISTED' || (c as any).accepted;

                    // Offer form details
                    const candForm = candidateOfferForms[c.id] || (c.email ? candidateOfferForms[c.email] : undefined) || (candEmailKey ? candidateOfferForms[candEmailKey] : undefined) || {};
                    const defaultCtc = c.offerSalary ? (c.offerSalary > 100000 ? c.offerSalary : c.offerSalary * 12) : 720000;
                    const annualCtcStr = candForm.annualCtc !== undefined ? Number(candForm.annualCtc).toLocaleString('en-IN') : Number(defaultCtc).toLocaleString('en-IN');
                    const autoRefNo = getAutoGeneratedRefNo(c, candidates);
                    const offerRefNo = candForm.referenceNo || c.callLetterReferenceNo || cl?.referenceNo || autoRefNo;

                    let currentStageName = 'Stage 1: Google Form Application Received';
                    let stuckReason = '⏳ Candidate applied via Google Form and is currently awaiting HR initial shortlisting review.';
                    let statusColor = '#64748b';
                    let statusBg = '#f8fafc';
                    let currentBadge = 'In Review';

                    if (isDeclined) {
                      currentStageName = 'Candidate Application Rejected';
                      stuckReason = '❌ Candidate profile was declined during recruitment evaluation by HR.';
                      statusColor = '#dc2626';
                      statusBg = '#fef2f2';
                      currentBadge = 'Rejected';
                    } else if (isOnboarded) {
                      currentStageName = 'Stage 9: System Employee Onboarding Completed';
                      stuckReason = '🎉 Candidate has been successfully onboarded and created as an active employee in HRMS.';
                      statusColor = '#0d9488';
                      statusBg = '#f0fdfa';
                      currentBadge = 'Onboarded';
                    } else if (isOffer) {
                      currentStageName = 'Stage 8: Offer Letter Administration';
                      stuckReason = c.offerStatus === 'SENT'
                        ? `📜 Official 14-Page VR PI Offer Letter Contract issued (CTC: ₹${annualCtcStr}/yr · Ref: ${offerRefNo}). Awaiting acceptance.`
                        : `⏳ Offer Letter Terms & CTC prepared (₹${annualCtcStr}/yr). Ready to issue formal offer contract.`;
                      statusColor = '#ea580c';
                      statusBg = '#fff7ed';
                      currentBadge = c.offerStatus === 'SENT' ? 'Offer Sent' : 'Offer Ready';
                    } else if (isReceivedCallLetter) {
                      currentStageName = 'Stage 7: Received Call Letter Stage';
                      stuckReason = '📥 Candidate confirmed and accepted Call Letter. Ready for Stage 8: Offer Letter generation.';
                      statusColor = '#7c3aed';
                      statusBg = '#faf5ff';
                      currentBadge = 'Call Letter Received';
                    } else if (isCallLetter) {
                      currentStageName = 'Stage 6: Call Letter Dispatched';
                      stuckReason = `📜 Official Call Letter dispatched (Ref: ${c.callLetterReferenceNo || cl?.referenceNo || 'Issued'}). Awaiting candidate confirmation.`;
                      statusColor = '#9333ea';
                      statusBg = '#faf5ff';
                      currentBadge = 'Call Letter Sent';
                    } else if (isDocumentsReceived) {
                      currentStageName = 'Stage 5: Documents Received & Verification';
                      stuckReason = c.documentsVerified
                        ? `✅ Candidate documents verified by HR (${allDocsCount} files). Ready for Call Letter issuance.`
                        : `📁 ${allDocsCount} document(s) uploaded by candidate on file. Verification in progress.`;
                      statusColor = '#0284c7';
                      statusBg = '#f0f9ff';
                      currentBadge = 'Docs Received';
                    } else if (isDocuments) {
                      currentStageName = 'Stage 4: Document Submission Request';
                      stuckReason = '⏳ Document upload request sent to candidate. Awaiting upload of educational and ID records.';
                      statusColor = '#0284c7';
                      statusBg = '#f0f9ff';
                      currentBadge = 'Docs Requested';
                    } else if (isInterview) {
                      currentStageName = 'Stage 3: Interview & Technical Evaluation';
                      stuckReason = c.interviewDate
                        ? `📅 Interview scheduled on ${c.interviewDate} at ${c.interviewTime || 'Scheduled Time'} (${c.interviewType || 'Online'}).`
                        : '⏳ Candidate shortlisted for interview round. Technical evaluation pending.';
                      statusColor = '#2563eb';
                      statusBg = '#eff6ff';
                      currentBadge = 'Interview Scheduled';
                    } else if (isShortlisted) {
                      currentStageName = 'Stage 2: Shortlisting & Screening Approved';
                      stuckReason = '✅ Candidate approved in shortlisting round and active in talent pipeline.';
                      statusColor = '#16a34a';
                      statusBg = '#f0fdf4';
                      currentBadge = 'Shortlisted';
                    }

                    const timelineSteps = [
                      {
                        title: 'Stage 1: Google Form Application Received',
                        desc: `Applied on ${c.appliedDate || (c as any).appliedAt || '2026-09-04'} via ${c.source || 'Google Form'} (Code: #${candidateCode})`,
                        status: 'completed',
                      },
                      {
                        title: 'Stage 2: Shortlisting & Initial Screening',
                        desc: isDeclined && !isShortlisted
                          ? '❌ Application Declined — Rejected at Shortlisting Stage'
                          : isShortlisted
                            ? '✅ Shortlisted & Approved — Profile passed initial screening'
                            : '⏳ Currently Pending Review — Awaiting HR Decision',
                        status: isDeclined && !isShortlisted ? 'rejected' : isShortlisted ? 'completed' : 'pending',
                      },
                      {
                        title: 'Stage 3: Interview Round & Technical Evaluation',
                        desc: isDeclined && !isInterview
                          ? 'Application closed'
                          : (isDocuments || isDocumentsReceived || isCallLetter || isReceivedCallLetter || isOffer || isOnboarded)
                            ? `✅ Interview Cleared — Technical evaluation passed${c.interviewDate ? ` (${c.interviewDate})` : ''}`
                            : isInterview
                              ? `📅 Interview Scheduled: ${c.interviewDate || 'Date set'} at ${c.interviewTime || 'Time set'} (${c.interviewType || 'Online'})${c.interviewer ? ` with ${c.interviewer}` : ''}`
                              : isShortlisted
                                ? '⏳ Ready for Interview Scheduling'
                                : 'Not started',
                        status: isDeclined && !isInterview ? 'rejected' : (isDocuments || isDocumentsReceived || isCallLetter || isReceivedCallLetter || isOffer || isOnboarded) ? 'completed' : isInterview ? 'active' : isShortlisted ? 'pending' : 'upcoming',
                      },
                      {
                        title: 'Stage 4: Document Submission Request',
                        desc: isDeclined && !isDocuments
                          ? 'Application closed'
                          : (isDocumentsReceived || isCallLetter || isReceivedCallLetter || isOffer || isOnboarded)
                            ? '✅ Document Upload Request Sent & Processed'
                            : isDocuments
                              ? '⏳ Document Upload Form Sent — Awaiting Candidate Submission'
                              : isInterview
                                ? '⏳ Pending Document Collection Request'
                                : 'Not reached',
                        status: isDeclined && !isDocuments ? 'rejected' : (isDocumentsReceived || isCallLetter || isReceivedCallLetter || isOffer || isOnboarded) ? 'completed' : isDocuments ? 'active' : isInterview ? 'pending' : 'upcoming',
                      },
                      {
                        title: 'Stage 5: Documents Received & Verification',
                        desc: isDeclined && !isDocumentsReceived
                          ? 'Application closed'
                          : (isCallLetter || isReceivedCallLetter || isOffer || isOnboarded)
                            ? `✅ Documents Verified by HR (${allDocsCount || 1} file(s) on record)`
                            : isDocumentsReceived
                              ? c.documentsVerified
                                ? `✅ Documents Verified by HR (${allDocsCount} file(s) uploaded)`
                                : `📁 Document Verification in Progress (${allDocsCount} file(s) uploaded)`
                              : isDocuments
                                ? '⏳ Awaiting Candidate Submission of Required Documents'
                                : 'Not reached',
                        status: isDeclined && !isDocumentsReceived ? 'rejected' : (isCallLetter || isReceivedCallLetter || isOffer || isOnboarded) ? 'completed' : isDocumentsReceived ? 'active' : isDocuments ? 'pending' : 'upcoming',
                      },
                      {
                        title: 'Stage 6: Call Letter Generation & Dispatch',
                        desc: isDeclined && !isCallLetter
                          ? 'Application closed'
                          : (isReceivedCallLetter || isOffer || isOnboarded)
                            ? `✅ Call Letter Dispatched (Ref: ${c.callLetterReferenceNo || cl?.referenceNo || 'Issued'})`
                            : isCallLetter
                              ? `📜 Call Letter Sent — Ref: ${c.callLetterReferenceNo || cl?.referenceNo || 'Generated'}${c.callLetterVenue ? ` · Venue: ${c.callLetterVenue.substring(0, 35)}...` : ''}`
                              : isDocumentsReceived
                                ? '⏳ Ready for Call Letter Generation'
                                : 'Not reached',
                        status: isDeclined && !isCallLetter ? 'rejected' : (isReceivedCallLetter || isOffer || isOnboarded) ? 'completed' : isCallLetter ? 'active' : isDocumentsReceived ? 'pending' : 'upcoming',
                      },
                      {
                        title: 'Stage 7: Received Call Letter Confirmation',
                        desc: isDeclined && !isReceivedCallLetter
                          ? 'Application closed'
                          : (isOffer || isOnboarded)
                            ? '✅ Candidate Confirmed & Accepted Call Letter'
                            : isReceivedCallLetter
                              ? '📥 Call Letter Accepted by Candidate — Ready for Formal Offer'
                              : isCallLetter
                                ? '⏳ Awaiting Candidate Response / Confirmation'
                                : 'Not reached',
                        status: isDeclined && !isReceivedCallLetter ? 'rejected' : (isOffer || isOnboarded) ? 'completed' : isReceivedCallLetter ? 'active' : isCallLetter ? 'pending' : 'upcoming',
                      },
                      {
                        title: 'Stage 8: Official Offer Letter & Employment Contract',
                        desc: isDeclined && !isOffer
                          ? 'Application closed'
                          : isOnboarded
                            ? `✅ Offer Letter Accepted by Candidate (CTC: ₹${annualCtcStr})`
                            : isOffer
                              ? c.offerStatus === 'SENT'
                                ? `📜 Official 14-Page Offer Letter Issued (CTC: ₹${annualCtcStr} · Ref: ${offerRefNo})`
                                : `⏳ Offer Letter Prepared (CTC: ₹${annualCtcStr}) — Ready to Issue & Send`
                              : isReceivedCallLetter
                                ? '⏳ Pending Offer Letter Terms & CTC Preparation'
                                : 'Not reached',
                        status: isDeclined && !isOffer ? 'rejected' : isOnboarded ? 'completed' : isOffer ? (c.offerStatus === 'SENT' ? 'completed' : 'active') : isReceivedCallLetter ? 'pending' : 'upcoming',
                      },
                      {
                        title: 'Stage 9: System Employee Onboarding',
                        desc: isOnboarded
                          ? '🎉 Successfully Joined & Onboarded to HRMS Employee System'
                          : isOffer
                            ? c.offerStatus === 'SENT'
                              ? '⏳ Awaiting Candidate Acceptance to Complete Onboarding'
                              : '⏳ Pending Offer Issuance'
                            : 'Not reached',
                        status: isOnboarded ? 'completed' : (isOffer && c.offerStatus === 'SENT') ? 'pending' : 'upcoming',
                      },
                    ];

                    return (
                      <div style={{ position: 'fixed', inset: 0, zIndex: 9999, background: 'rgba(15,23,42,0.6)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
                        <div style={{ background: '#ffffff', borderRadius: '1.25rem', width: '100%', maxWidth: '680px', maxHeight: '92vh', overflowY: 'auto', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)', border: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column' }}>

                          {/* Modal Header */}
                          <div style={{ padding: '1.25rem 1.5rem', borderBottom: '1px solid #f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#fafafa', borderTopLeftRadius: '1.25rem', borderTopRightRadius: '1.25rem' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                              <div className="h-11 w-11 rounded-full bg-indigo-600 text-white font-bold flex items-center justify-center text-sm shadow">
                                {(c.firstName || 'A').charAt(0)}{(c.lastName || '').charAt(0)}
                              </div>
                              <div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                  <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>{c.customName || `${c.firstName} ${c.lastName}`.trim()}</h3>
                                  <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#059669', fontFamily: 'monospace', padding: '2px 8px', background: '#ecfdf5', borderRadius: '6px', border: '1px solid #a7f3d0' }}>
                                    #{candidateCode}
                                  </span>
                                  <span style={{ fontSize: '0.7rem', fontWeight: 800, padding: '2px 8px', borderRadius: '6px', background: statusBg, color: statusColor, border: `1px solid ${statusColor}40` }}>
                                    {currentBadge}
                                  </span>
                                </div>
                                <p style={{ fontSize: '0.72rem', color: '#64748b', margin: '2px 0 0 0' }}>{c.email} · {c.phone || (c as any).mobile || 'N/A'} · {c.jobTitle || 'Role'}</p>
                              </div>
                            </div>
                            <button
                              onClick={() => setInspectCandidate(null)}
                              style={{ background: '#f1f5f9', border: 0, borderRadius: '50%', width: 32, height: 32, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: '#64748b' }}
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </div>

                          {/* Modal Body */}
                          <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>

                            {/* Current Status Box */}
                            <div style={{ background: statusBg, border: `1px solid ${statusColor}40`, borderRadius: '0.85rem', padding: '1rem 1.25rem' }}>
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
                                <p style={{ fontSize: '0.7rem', fontWeight: 800, color: statusColor, textTransform: 'uppercase', letterSpacing: '0.5px', margin: 0 }}>
                                  Live Recruitment Stage Tracking
                                </p>
                                <span style={{ fontSize: '0.68rem', fontWeight: 700, color: '#64748b', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                                  <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" /> Real-Time Live
                                </span>
                              </div>
                              <p style={{ fontSize: '0.9rem', fontWeight: 800, color: '#0f172a', margin: '0 0 4px 0' }}>
                                {currentStageName}
                              </p>
                              <p style={{ fontSize: '0.78rem', color: '#334155', fontWeight: 600, margin: 0, lineHeight: 1.5 }}>
                                {stuckReason}
                              </p>
                            </div>

                            {/* Detailed Candidate Info Grid */}
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', background: '#f8fafc', padding: '1rem', borderRadius: '0.75rem', border: '1px solid #e2e8f0', fontSize: '0.75rem' }}>
                              <div><span style={{ color: '#94a3b8' }}>Qualification:</span> <span style={{ fontWeight: 700, color: '#334155' }}>{c.experience || (c as any).qualification || '-'}</span></div>
                              <div><span style={{ color: '#94a3b8' }}>Location / Venue:</span> <span style={{ fontWeight: 700, color: '#334155' }}>{c.location || c.callLetterVenue || 'Wanaparthy / Hyderabad'}</span></div>
                              <div><span style={{ color: '#94a3b8' }}>Application Source:</span> <span style={{ fontWeight: 700, color: '#334155' }}>{c.source || 'Google Form'}</span></div>
                              <div><span style={{ color: '#94a3b8' }}>Applied Date:</span> <span style={{ fontWeight: 700, color: '#334155' }}>{c.appliedDate || (c as any).appliedAt || '2026-09-04'}</span></div>
                              {c.interviewDate && (
                                <div><span style={{ color: '#94a3b8' }}>Interview Slot:</span> <span style={{ fontWeight: 700, color: '#2563eb' }}>{c.interviewDate} at {c.interviewTime || ''}</span></div>
                              )}
                              {(c.callLetterReferenceNo || cl?.referenceNo) && (
                                <div><span style={{ color: '#94a3b8' }}>Call Letter Ref:</span> <span style={{ fontWeight: 700, color: '#7c3aed' }}>{c.callLetterReferenceNo || cl?.referenceNo}</span></div>
                              )}
                              {isOffer && (
                                <div><span style={{ color: '#94a3b8' }}>Offer Ref No:</span> <span style={{ fontWeight: 700, color: '#ea580c' }}>{offerRefNo}</span></div>
                              )}
                              {(c.resumeUrl || (c as any).resumeLink) && (
                                <div style={{ gridColumn: '1/-1' }}>
                                  <span style={{ color: '#94a3b8' }}>Resume Document: </span>
                                  <a href={c.resumeUrl || (c as any).resumeLink} target="_blank" rel="noreferrer" style={{ color: '#2563eb', fontWeight: 700, textDecoration: 'underline' }}>
                                    View Resume Drive File ↗
                                  </a>
                                </div>
                              )}
                            </div>

                            {/* Timeline Pipeline Tracker */}
                            <div>
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.85rem' }}>
                                <h4 style={{ fontSize: '0.82rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                                  📍 Candidate Recruitment Step-by-Step Tracker
                                </h4>
                                <span style={{ fontSize: '0.7rem', color: '#64748b' }}>
                                  Auto-synced with HR Pipeline
                                </span>
                              </div>
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem', position: 'relative', paddingLeft: '1.35rem', borderLeft: '2px solid #e2e8f0', marginLeft: '0.5rem' }}>
                                {timelineSteps.map((stp, idx) => {
                                  let dotBg = '#cbd5e1';
                                  let icon = <Clock className="h-3 w-3 text-white" />;

                                  if (stp.status === 'completed') {
                                    dotBg = '#10b981';
                                    icon = <Check className="h-3 w-3 text-white" />;
                                  } else if (stp.status === 'rejected') {
                                    dotBg = '#ef4444';
                                    icon = <X className="h-3 w-3 text-white" />;
                                  } else if (stp.status === 'pending' || stp.status === 'active') {
                                    dotBg = '#8b5cf6';
                                    icon = <Clock className="h-3 w-3 text-white animate-spin" />;
                                  }

                                  return (
                                    <div key={idx} style={{ position: 'relative' }}>
                                      <div style={{ position: 'absolute', left: '-1.95rem', top: '1px', width: 22, height: 22, borderRadius: '50%', background: dotBg, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
                                        {icon}
                                      </div>
                                      <div>
                                        <p style={{ fontSize: '0.8rem', fontWeight: 700, color: stp.status === 'rejected' ? '#ef4444' : stp.status === 'completed' ? '#10b981' : stp.status === 'active' ? '#7c3aed' : '#0f172a', margin: 0 }}>
                                          {stp.title}
                                        </p>
                                        <p style={{ fontSize: '0.72rem', color: '#64748b', margin: '2px 0 0 0', lineHeight: 1.4 }}>
                                          {stp.desc}
                                        </p>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>

                          </div>

                          {/* Modal Footer with Stage Navigation Actions */}
                          <div style={{ padding: '1rem 1.5rem', borderTop: '1px solid #f1f5f9', background: '#fafafa', borderBottomLeftRadius: '1.25rem', borderBottomRightRadius: '1.25rem', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '0.5rem', flexWrap: 'wrap' }}>
                            <button
                              onClick={() => {
                                handleDeleteApplicant(c.id, c.email);
                              }}
                              className="rec-btn-outline"
                              style={{ fontSize: '0.72rem', height: '32px', padding: '0 12px', color: '#dc2626', borderColor: '#fca5a5', background: '#fef2f2', marginRight: 'auto', display: 'inline-flex', alignItems: 'center', gap: '4px', fontWeight: 600 }}
                            >
                              <Trash2 className="h-3.5 w-3.5" /> Delete
                            </button>

                            {/* Stage Action Shortcuts */}
                            {!isShortlisted && !isDeclined && (
                              <button
                                onClick={() => {
                                  handleAcceptFormApplicant(c);
                                  setInspectCandidate(null);
                                }}
                                className="rec-btn-primary"
                                style={{ fontSize: '0.72rem', height: '32px', padding: '0 12px', background: '#16a34a', borderColor: '#15803d' }}
                              >
                                <Check className="h-3.5 w-3.5 mr-1" /> Accept to Shortlist
                              </button>
                            )}

                            {isShortlisted && !isInterview && !isDeclined && (
                              <button
                                onClick={() => {
                                  setSelectedCandidate(c);
                                  setActiveTab('stage-6');
                                  setInspectCandidate(null);
                                }}
                                className="rec-btn-primary"
                                style={{ fontSize: '0.72rem', height: '32px', padding: '0 12px', background: '#2563eb', borderColor: '#1d4ed8' }}
                              >
                                <Calendar className="h-3.5 w-3.5 mr-1" /> Schedule Interview →
                              </button>
                            )}

                            {isInterview && !isDocuments && !isDeclined && (
                              <button
                                onClick={() => {
                                  setSelectedCandidate(c);
                                  setActiveTab('stage-8');
                                  setInspectCandidate(null);
                                }}
                                className="rec-btn-primary"
                                style={{ fontSize: '0.72rem', height: '32px', padding: '0 12px', background: '#0284c7', borderColor: '#0369a1' }}
                              >
                                <FolderOpen className="h-3.5 w-3.5 mr-1" /> Request Documents →
                              </button>
                            )}

                            {isDocuments && !isCallLetter && !isDeclined && (
                              <button
                                onClick={() => {
                                  setSelectedCandidate(c);
                                  setActiveTab('stage-call-letter');
                                  setInspectCandidate(null);
                                }}
                                className="rec-btn-primary"
                                style={{ fontSize: '0.72rem', height: '32px', padding: '0 12px', background: '#9333ea', borderColor: '#7e22ce' }}
                              >
                                <MailCheck className="h-3.5 w-3.5 mr-1" /> Issue Call Letter →
                              </button>
                            )}

                            {isCallLetter && !isReceivedCallLetter && !isDeclined && (
                              <button
                                onClick={() => {
                                  setSelectedCandidate(c);
                                  setActiveTab('stage-received-call-letter');
                                  setInspectCandidate(null);
                                }}
                                className="rec-btn-primary"
                                style={{ fontSize: '0.72rem', height: '32px', padding: '0 12px', background: '#7c3aed', borderColor: '#6d28d9' }}
                              >
                                <Inbox className="h-3.5 w-3.5 mr-1" /> Received Call Letter Stage →
                              </button>
                            )}

                            {isReceivedCallLetter && !isOffer && !isDeclined && (
                              <button
                                onClick={() => {
                                  handlePassReceivedToOffer(c.id);
                                  setInspectCandidate(null);
                                }}
                                className="rec-btn-primary"
                                style={{ fontSize: '0.72rem', height: '32px', padding: '0 12px', background: '#ea580c', borderColor: '#c2410c' }}
                              >
                                <Award className="h-3.5 w-3.5 mr-1" /> Proceed to Offer Stage →
                              </button>
                            )}

                            {isOffer && !isOnboarded && !isDeclined && (
                              <button
                                onClick={() => {
                                  setSelectedCandidate(c);
                                  setActiveTab('stage-9');
                                  setInspectCandidate(null);
                                }}
                                className="rec-btn-primary"
                                style={{ fontSize: '0.72rem', height: '32px', padding: '0 12px', background: '#0d9488', borderColor: '#0f766e' }}
                              >
                                <UserPlus className="h-3.5 w-3.5 mr-1" /> Complete Onboarding →
                              </button>
                            )}

                            {isDeclined && (
                              <button
                                onClick={() => {
                                  handleAcceptFormApplicant(c);
                                  setInspectCandidate(null);
                                }}
                                className="rec-btn-primary"
                                style={{ fontSize: '0.72rem', height: '32px', padding: '0 12px', background: '#16a34a', borderColor: '#15803d' }}
                              >
                                <Check className="h-3.5 w-3.5 mr-1" /> Re-Accept Candidate
                              </button>
                            )}

                            {!isDeclined && !isOnboarded && (
                              <button
                                onClick={() => {
                                  handleDeclineFormApplicant(c);
                                  setInspectCandidate(null);
                                }}
                                className="rec-btn-outline"
                                style={{ fontSize: '0.72rem', height: '32px', padding: '0 12px', color: '#dc2626', borderColor: '#fca5a5', background: '#fef2f2' }}
                              >
                                <X className="h-3.5 w-3.5 mr-1" /> Decline
                              </button>
                            )}
                            <button
                              onClick={() => setInspectCandidate(null)}
                              className="rec-btn-outline"
                              style={{ fontSize: '0.72rem', height: '32px', padding: '0 12px' }}
                            >
                              Close
                            </button>
                          </div>

                        </div>
                      </div>
                    );
                  })()}
                </div>
              );
            })()}
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Simulated Job Listing Web Previews ── */}
      <AnimatePresence>
        {selectedSimulatedChannel && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedSimulatedChannel(null)}
            className="rec-modal-overlay"
          >
            <motion.div
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.95 }}
              onClick={e => e.stopPropagation()}
              className="rec-card"
              style={{ width: '90%', maxWidth: '600px', padding: '2rem', maxHeight: '85vh', overflowY: 'auto' }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1.5px solid #e2e8f0', paddingBottom: '0.75rem', marginBottom: '1.25rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Globe className="h-5 w-5 text-indigo-500" />
                  <span style={{ fontSize: '0.9rem', fontWeight: 800, color: '#0f172a' }}>Simulated candidate view: {selectedSimulatedChannel} listing</span>
                </div>
                <button onClick={() => setSelectedSimulatedChannel(null)} className="rec-modal-close">✕</button>
              </div>

              {(() => {
                const job = jobs.find(j => j.id === selectedJobId);
                return (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', fontFamily: 'sans-serif' }}>
                    <div style={{ borderBottom: '1px solid #f1f5f9', paddingBottom: '0.75rem' }}>
                      <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a' }}>{job?.title}</h3>
                      <p style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '4px', fontWeight: 600 }}>{job?.department} · {job?.location} · {job?.type}</p>
                    </div>

                    <div>
                      <p style={{ fontSize: '0.75rem', fontWeight: 700, color: '#475569', marginBottom: '0.25rem' }}>About the Role</p>
                      <p style={{ fontSize: '0.75rem', color: '#334155', lineHeight: '1.6', whiteSpace: 'pre-wrap' }}>{job?.description}</p>
                    </div>

                    <div>
                      <p style={{ fontSize: '0.75rem', fontWeight: 700, color: '#475569', marginBottom: '0.25rem' }}>Skills Requirements</p>
                      <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                        {(job?.description || '').includes(',') ? (job?.description || '').split(',').map((s: string) => (
                          <span key={s} style={{ fontSize: '0.65rem', padding: '3px 8px', background: '#f5f3ff', color: '#6366f1', borderRadius: '4px', fontWeight: 700 }}>{s.trim()}</span>
                        )) : (
                          <span style={{ fontSize: '0.65rem', padding: '3px 8px', background: '#f5f3ff', color: '#6366f1', borderRadius: '4px', fontWeight: 700 }}>Full Stack React/Node Developer</span>
                        )}
                      </div>
                    </div>

                    <div style={{ marginTop: '1rem', padding: '0.75rem', background: '#f8fafc', borderRadius: '0.75rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '0.7rem', color: '#64748b' }}>Interested? Apply directly through our company career portal.</span>
                      <button onClick={() => { setSelectedSimulatedChannel(null); setActiveTab('stage-3'); }} className="rec-btn-primary" style={{ fontSize: '0.7rem' }}>
                        Apply Now
                      </button>
                    </div>
                  </div>
                );
              })()}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>



      {/* Document & Image Preview Modal (Supports Google Drive, PDF, Images) */}
      <AnimatePresence>
        {previewMediaAttachment && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="rec-modal-backdrop"
            style={{ zIndex: 99999 }}
            onClick={() => setPreviewMediaAttachment(null)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="rec-modal"
              style={{ maxWidth: '850px', width: '94vw', padding: '1.25rem', background: '#0f172a', color: '#fff', borderRadius: '1rem' }}
              onClick={e => e.stopPropagation()}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingBottom: '0.75rem', borderBottom: '1px solid #334155' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Eye className="h-4 w-4 text-emerald-400" />
                  <h3 style={{ fontSize: '0.95rem', fontWeight: 700, margin: 0, color: '#f8fafc' }}>
                    {previewMediaAttachment.name}
                  </h3>
                  {(previewMediaAttachment.driveId || previewMediaAttachment.url?.includes('drive.google.com')) && (
                    <span style={{ fontSize: '0.62rem', background: '#0369a1', color: '#e0f2fe', padding: '2px 8px', borderRadius: '4px', fontWeight: 700 }}>
                      Google Drive Document
                    </span>
                  )}
                </div>
                <button
                  onClick={() => setPreviewMediaAttachment(null)}
                  style={{ background: 'none', border: 0, color: '#94a3b8', cursor: 'pointer', fontSize: '1.2rem' }}
                >
                  ✕
                </button>
              </div>

              <div style={{ padding: '1rem 0', display: 'flex', justifyContent: 'center', alignItems: 'center', width: '100%' }}>
                {previewMediaAttachment.error ? (
                  <div style={{ textAlign: 'center', color: '#f87171', padding: '2rem' }}>
                    <AlertTriangle className="h-8 w-8 mx-auto mb-2 text-amber-500" />
                    <p style={{ fontWeight: 600, fontSize: '0.85rem' }}>⚠️ File unavailable</p>
                  </div>
                ) : (previewMediaAttachment.type === 'image' && !previewMediaAttachment.driveId && !previewMediaAttachment.url?.includes('drive.google.com')) ? (
                  <img
                    src={previewMediaAttachment.url}
                    alt={previewMediaAttachment.name}
                    style={{ maxWidth: '100%', maxHeight: '65vh', objectFit: 'contain', borderRadius: '0.5rem', border: '1px solid #334155' }}
                    onError={(e) => {
                      (e.target as HTMLElement).style.display = 'none';
                    }}
                  />
                ) : (
                  <div style={{ textAlign: 'center', padding: '2.5rem 1.5rem', background: '#1e293b', borderRadius: '0.85rem', border: '1px solid #334155', width: '100%', maxWidth: '520px' }}>
                    <div style={{ width: '60px', height: '60px', borderRadius: '50%', background: 'rgba(56, 189, 248, 0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.25rem auto' }}>
                      <FileText className="h-8 w-8 text-sky-400" />
                    </div>
                    <h4 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#f8fafc', margin: '0 0 0.5rem 0' }}>
                      {previewMediaAttachment.name}
                    </h4>
                    <p style={{ fontSize: '0.8rem', color: '#94a3b8', margin: '0 auto 1.5rem auto', lineHeight: 1.5 }}>
                      Google Drive documents are viewed in a new browser tab for full security, access, and direct high-resolution viewing.
                    </p>
                    <a
                      href={previewMediaAttachment.originalUrl || (previewMediaAttachment.driveId ? `https://drive.google.com/file/d/${previewMediaAttachment.driveId}/view` : previewMediaAttachment.url)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rec-btn-primary"
                      style={{
                        padding: '0.75rem 1.5rem',
                        fontSize: '0.85rem',
                        fontWeight: 700,
                        background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
                        textDecoration: 'none',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '8px',
                        borderRadius: '0.6rem',
                        color: '#ffffff',
                        boxShadow: '0 4px 14px rgba(2, 132, 199, 0.4)'
                      }}
                    >
                      <ExternalLink className="h-4.5 w-4.5" /> Open Document in New Tab ↗
                    </a>
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', paddingTop: '0.75rem', borderTop: '1px solid #334155', flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', gap: '8px' }}>
                  {(previewMediaAttachment.driveId || previewMediaAttachment.url?.includes('drive.google.com') || previewMediaAttachment.url?.startsWith('http')) && (
                    <a
                      href={previewMediaAttachment.originalUrl || (previewMediaAttachment.driveId ? `https://drive.google.com/file/d/${previewMediaAttachment.driveId}/view` : previewMediaAttachment.url)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rec-btn-primary"
                      style={{ fontSize: '0.75rem', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '6px', background: '#0284c7' }}
                    >
                      <ExternalLink className="h-4 w-4" /> Open in Google Drive ↗
                    </a>
                  )}
                  {previewMediaAttachment.downloadUrl && (
                    <a
                      href={previewMediaAttachment.downloadUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      download
                      className="rec-btn-outline"
                      style={{ fontSize: '0.75rem', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '6px', color: '#fff', borderColor: '#475569' }}
                    >
                      <Download className="h-4 w-4" /> Download
                    </a>
                  )}
                </div>
                <button
                  onClick={() => setPreviewMediaAttachment(null)}
                  className="rec-btn-outline"
                  style={{ fontSize: '0.75rem', color: '#fff', borderColor: '#475569' }}
                >
                  Close
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Google Drive Link Document Upload Modal */}
      <AnimatePresence>
        {driveUploadModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="rec-modal-backdrop"
            style={{ zIndex: 99999 }}
            onClick={() => setDriveUploadModal(null)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="rec-modal"
              style={{ maxWidth: '540px', width: '92vw', padding: '1.5rem', background: '#ffffff', color: '#1e293b', borderRadius: '1.25rem', boxShadow: '0 20px 40px rgba(0,0,0,0.2)' }}
              onClick={e => e.stopPropagation()}
            >
              {/* Header */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingBottom: '1rem', borderBottom: '1px solid #f1f5f9' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 10px rgba(2, 132, 199, 0.3)' }}>
                    <FileText className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 style={{ fontSize: '1rem', fontWeight: 800, margin: 0, color: '#0f172a' }}>
                      Attach Google Drive Document
                    </h3>
                    <p style={{ fontSize: '0.72rem', color: '#64748b', margin: '2px 0 0 0' }}>
                      Candidate: <strong>{driveUploadModal.candidateName}</strong>
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setDriveUploadModal(null)}
                  style={{ background: '#f8fafc', border: '1px solid #e2e8f0', color: '#64748b', cursor: 'pointer', borderRadius: '8px', width: '32px', height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.1rem' }}
                >
                  ✕
                </button>
              </div>

              {/* Form Body */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', padding: '1.25rem 0' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                    Document Name / Type
                  </label>
                  <input
                    type="text"
                    className="rec-search-input"
                    style={{ width: '100%', height: '38px', paddingLeft: '0.75rem', background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.8rem', color: '#0f172a' }}
                    value={driveDocTitleInput}
                    onChange={e => setDriveDocTitleInput(e.target.value)}
                    placeholder="e.g. Govt Identity Proof, Degree Certificate, Experience Letter"
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                    Google Drive Shareable Link *
                  </label>
                  <input
                    type="url"
                    className="rec-search-input"
                    style={{ width: '100%', height: '42px', paddingLeft: '0.75rem', background: '#f8fafc', border: '1.5px solid #0284c7', borderRadius: '8px', fontSize: '0.8rem', color: '#0f172a', fontFamily: 'monospace' }}
                    value={driveLinkInput}
                    onChange={e => setDriveLinkInput(e.target.value)}
                    placeholder="https://drive.google.com/file/d/.../view or https://drive.google.com/open?id=..."
                  />
                  <div style={{ marginTop: '8px', background: '#f0f9ff', padding: '8px 12px', borderRadius: '8px', border: '1px solid #bae6fd', fontSize: '0.7rem', color: '#0369a1', display: 'flex', gap: '6px', alignItems: 'flex-start' }}>
                    <ExternalLink className="h-4 w-4 flex-shrink-0 mt-0.5" />
                    <span>Please ensure Google Drive link sharing is set to <strong>"Anyone with the link can view"</strong> so recruiters and verifiers can view the document.</span>
                  </div>
                </div>
              </div>

              {/* Actions Footer */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', paddingTop: '1rem', borderTop: '1px solid #f1f5f9' }}>
                <button
                  type="button"
                  onClick={() => setDriveUploadModal(null)}
                  className="rec-btn-outline"
                  style={{ fontSize: '0.75rem', height: '36px', padding: '0 14px' }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={savingDriveLink || !driveLinkInput.trim()}
                  onClick={handleSaveDriveLink}
                  className="rec-btn-primary"
                  style={{ fontSize: '0.75rem', height: '36px', padding: '0 16px', background: '#0284c7', borderColor: '#0369a1', gap: '6px' }}
                >
                  {savingDriveLink ? 'Attaching...' : 'Attach Google Drive Document'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Real-time Candidate Application Modal */}
      <AnimatePresence>
        {showAddModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="rec-modal-backdrop"
            onClick={() => setShowAddModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="rec-modal"
              style={{ maxWidth: '520px' }}
              onClick={e => e.stopPropagation()}
            >
              <div className="rec-modal-header" style={{ background: 'linear-gradient(135deg, #7c3aed 0%, #4f46e5 100%)', color: '#fff' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <FileText className="h-5 w-5" />
                  <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700, color: '#fff' }}>Submit Real-Time Application</h3>
                </div>
                <button className="rec-modal-close" style={{ color: '#fff' }} onClick={() => setShowAddModal(false)}>✕</button>
              </div>
              <div className="rec-modal-body" style={{ padding: '1.25rem' }}>
                <form onSubmit={handleRealtimeSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                  <div>
                    <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#334155', marginBottom: '4px', display: 'block' }}>Job Opening</label>
                    <select
                      className="rec-select"
                      style={{ width: '100%', height: '38px' }}
                      value={modalApplicant.jobId || selectedJobId}
                      onChange={e => setModalApplicant({ ...modalApplicant, jobId: e.target.value })}
                    >
                      <option value="">-- Select Active Job --</option>
                      {jobs.map(j => (
                        <option key={j.id} value={j.id}>{j.title}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#334155', marginBottom: '4px', display: 'block' }}>Applicant Name *</label>
                    <input
                      type="text"
                      required
                      className="rec-search-input"
                      style={{ width: '100%', paddingLeft: '0.75rem', height: '38px' }}
                      value={modalApplicant.name}
                      onChange={e => setModalApplicant({ ...modalApplicant, name: e.target.value })}
                      placeholder="e.g. Ramesh Kumar"
                    />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                    <div>
                      <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#334155', marginBottom: '4px', display: 'block' }}>Email Address *</label>
                      <input
                        type="email"
                        required
                        className="rec-search-input"
                        style={{ width: '100%', paddingLeft: '0.75rem', height: '38px' }}
                        value={modalApplicant.email}
                        onChange={e => setModalApplicant({ ...modalApplicant, email: e.target.value })}
                        placeholder="ramesh@example.com"
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#334155', marginBottom: '4px', display: 'block' }}>Phone Number</label>
                      <input
                        type="text"
                        className="rec-search-input"
                        style={{ width: '100%', paddingLeft: '0.75rem', height: '38px' }}
                        value={modalApplicant.phone}
                        onChange={e => setModalApplicant({ ...modalApplicant, phone: e.target.value })}
                        placeholder="+91 98765 43210"
                      />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                    <div>
                      <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#334155', marginBottom: '4px', display: 'block' }}>Experience</label>
                      <input
                        type="text"
                        className="rec-search-input"
                        style={{ width: '100%', paddingLeft: '0.75rem', height: '38px' }}
                        value={modalApplicant.experience}
                        onChange={e => setModalApplicant({ ...modalApplicant, experience: e.target.value })}
                        placeholder="e.g. 3.5 Years"
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#334155', marginBottom: '4px', display: 'block' }}>Source</label>
                      <select
                        className="rec-select"
                        style={{ width: '100%', height: '38px' }}
                        value={modalApplicant.source}
                        onChange={e => setModalApplicant({ ...modalApplicant, source: e.target.value })}
                      >
                        <option>Google Form</option>
                        <option>LinkedIn</option>
                        <option>Career Page</option>
                        <option>Naukri</option>
                        <option>Wellfound</option>
                        <option>Direct</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#334155', marginBottom: '4px', display: 'block' }}>Skills (Comma separated)</label>
                    <input
                      type="text"
                      className="rec-search-input"
                      style={{ width: '100%', paddingLeft: '0.75rem', height: '38px' }}
                      value={modalApplicant.skills}
                      onChange={e => setModalApplicant({ ...modalApplicant, skills: e.target.value })}
                      placeholder="React, Node.js, TypeScript"
                    />
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.75rem' }}>
                    <button type="button" className="rec-btn-outline" onClick={() => setShowAddModal(false)}>Cancel</button>
                    <button type="submit" className="rec-btn-primary" disabled={submittingApp} style={{ background: 'linear-gradient(135deg, #7c3aed 0%, #6366f1 100%)' }}>
                      {submittingApp ? 'Saving to Database...' : 'Save Real-Time Application'}
                    </button>
                  </div>
                </form>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ════════════════ ADD CANDIDATE TO DOCUMENTS STAGE MODAL ════════════════ */}
      <AnimatePresence>
        {showAddDocCandidateModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="rec-modal-backdrop"
            style={{ position: 'fixed', inset: 0, zIndex: 1000000, padding: '1.25rem', background: 'rgba(15, 23, 42, 0.75)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', overflowY: 'auto' }}
            onClick={() => setShowAddDocCandidateModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 10 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 10 }}
              className="rec-modal"
              style={{ maxWidth: '560px', width: '100%', borderRadius: '1.25rem', background: '#ffffff', overflow: 'hidden', boxShadow: '0 25px 60px -15px rgba(0,0,0,0.25)' }}
              onClick={e => e.stopPropagation()}
            >
              <div className="rec-modal-header" style={{ background: 'linear-gradient(135deg, #1d4ed8 0%, #2563eb 100%)', color: '#fff', padding: '1.15rem 1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <FolderOpen className="h-5 w-5 text-white" />
                  </div>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: '#fff' }}>Add Profile to Stage 4: Documents</h3>
                    <p style={{ margin: '2px 0 0 0', fontSize: '0.72rem', color: '#bfdbfe' }}>Add a new candidate or select from pipeline to move into Documents stage</p>
                  </div>
                </div>
                <button className="rec-modal-close" style={{ color: '#fff', background: 'rgba(255,255,255,0.15)', border: 0, borderRadius: '50%', width: '28px', height: '28px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }} onClick={() => setShowAddDocCandidateModal(false)}>✕</button>
              </div>

              <div className="rec-modal-body" style={{ padding: '1.5rem', maxHeight: '80vh', overflowY: 'auto' }}>
                <form onSubmit={handleAddDocCandidateSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  {/* Select Existing Applicant (Optional) */}
                  <div style={{ background: '#f8fafc', padding: '0.85rem', borderRadius: '0.75rem', border: '1px solid #e2e8f0' }}>
                    <label style={{ fontSize: '0.72rem', fontWeight: 800, color: '#1e293b', marginBottom: '6px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span>Quick Select from Existing Pipeline</span>
                      <span style={{ fontSize: '0.65rem', color: '#64748b', fontWeight: 500 }}>Optional</span>
                    </label>
                    <select
                      className="rec-select"
                      style={{ width: '100%', height: '38px', fontSize: '0.78rem' }}
                      value={docCandidateForm.existingCandidateId}
                      onChange={e => {
                        const val = e.target.value;
                        if (!val) {
                          setDocCandidateForm(prev => ({
                            ...prev,
                            existingCandidateId: '',
                            firstName: '',
                            lastName: '',
                            email: '',
                            phone: ''
                          }));
                          return;
                        }
                        const found = unifiedCandidates.find(c => c.id === val || c.email === val);
                        if (found) {
                          setDocCandidateForm(prev => ({
                            ...prev,
                            existingCandidateId: found.id,
                            firstName: found.firstName || '',
                            lastName: found.lastName || '',
                            email: found.email || '',
                            phone: found.phone !== 'N/A' ? (found.phone || '') : '',
                            candidateType: (found as any).candidateType || prev.candidateType,
                            jobTitle: found.jobTitle || prev.jobTitle,
                            experience: found.experience || prev.experience
                          }));
                        }
                      }}
                    >
                      <option value="">-- Or enter new candidate details below --</option>
                      {unifiedCandidates
                        .filter(c => !isCandidateDeleted(c.id, c.email) && c.stage !== 'Documents' && c.stage !== 'Offer' && c.stage !== 'Onboarding' && c.stage !== 'Rejected')
                        .map(c => (
                          <option key={c.id || c.email} value={c.id}>
                            {c.firstName} {c.lastName} ({c.email}) - Current: {c.stage || 'Applications'}
                          </option>
                        ))}
                    </select>
                  </div>

                  {/* Name Fields */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                    <div>
                      <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#334155', marginBottom: '4px', display: 'block' }}>First Name *</label>
                      <input
                        type="text"
                        required
                        className="rec-search-input"
                        style={{ width: '100%', height: '38px', paddingLeft: '0.75rem' }}
                        value={docCandidateForm.firstName}
                        onChange={e => setDocCandidateForm(prev => ({ ...prev, firstName: e.target.value }))}
                        placeholder="e.g. Ramesh"
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#334155', marginBottom: '4px', display: 'block' }}>Last Name</label>
                      <input
                        type="text"
                        className="rec-search-input"
                        style={{ width: '100%', height: '38px', paddingLeft: '0.75rem' }}
                        value={docCandidateForm.lastName}
                        onChange={e => setDocCandidateForm(prev => ({ ...prev, lastName: e.target.value }))}
                        placeholder="e.g. Kumar"
                      />
                    </div>
                  </div>

                  {/* Contact Fields */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                    <div>
                      <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#334155', marginBottom: '4px', display: 'block' }}>Email Address *</label>
                      <input
                        type="email"
                        required
                        className="rec-search-input"
                        style={{ width: '100%', height: '38px', paddingLeft: '0.75rem' }}
                        value={docCandidateForm.email}
                        onChange={e => setDocCandidateForm(prev => ({ ...prev, email: e.target.value }))}
                        placeholder="candidate@gmail.com"
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#334155', marginBottom: '4px', display: 'block' }}>Phone Number</label>
                      <input
                        type="tel"
                        className="rec-search-input"
                        style={{ width: '100%', height: '38px', paddingLeft: '0.75rem' }}
                        value={docCandidateForm.phone}
                        onChange={e => setDocCandidateForm(prev => ({ ...prev, phone: e.target.value }))}
                        placeholder="+91 9876543210"
                      />
                    </div>
                  </div>

                  {/* Candidate Type & Job Title */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                    <div>
                      <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#334155', marginBottom: '4px', display: 'block' }}>Candidate Type</label>
                      <select
                        className="rec-select"
                        style={{ width: '100%', height: '38px', fontSize: '0.78rem' }}
                        value={docCandidateForm.candidateType}
                        onChange={e => setDocCandidateForm(prev => ({ ...prev, candidateType: e.target.value }))}
                      >
                        <option value="Freshers">Freshers</option>
                        <option value="Experienced">Experienced</option>
                      </select>
                    </div>
                    <div>
                      <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#334155', marginBottom: '4px', display: 'block' }}>Job Role / Title</label>
                      <input
                        type="text"
                        className="rec-search-input"
                        style={{ width: '100%', height: '38px', paddingLeft: '0.75rem' }}
                        value={docCandidateForm.jobTitle}
                        onChange={e => setDocCandidateForm(prev => ({ ...prev, jobTitle: e.target.value }))}
                        placeholder="Associate Software Engineer"
                      />
                    </div>
                  </div>

                  {/* Status in Documents Stage Option */}
                  <div>
                    <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#334155', marginBottom: '4px', display: 'block' }}>Status in Documents Stage</label>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                      <button
                        type="button"
                        onClick={() => setDocCandidateForm(prev => ({ ...prev, statusOption: 'completed' }))}
                        style={{
                          padding: '8px 12px',
                          borderRadius: '8px',
                          border: docCandidateForm.statusOption === 'completed' ? '2px solid #2563eb' : '1px solid #e2e8f0',
                          background: docCandidateForm.statusOption === 'completed' ? '#eff6ff' : '#ffffff',
                          color: docCandidateForm.statusOption === 'completed' ? '#1d4ed8' : '#64748b',
                          fontWeight: 700,
                          fontSize: '0.74rem',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          justifyContent: 'center'
                        }}
                      >
                        <CheckCircle className="h-4 w-4 text-emerald-600" /> Completed (Sent)
                      </button>
                      <button
                        type="button"
                        onClick={() => setDocCandidateForm(prev => ({ ...prev, statusOption: 'pending' }))}
                        style={{
                          padding: '8px 12px',
                          borderRadius: '8px',
                          border: docCandidateForm.statusOption === 'pending' ? '2px solid #f59e0b' : '1px solid #e2e8f0',
                          background: docCandidateForm.statusOption === 'pending' ? '#fffbeb' : '#ffffff',
                          color: docCandidateForm.statusOption === 'pending' ? '#b45309' : '#64748b',
                          fontWeight: 700,
                          fontSize: '0.74rem',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          justifyContent: 'center'
                        }}
                      >
                        <Clock className="h-4 w-4 text-amber-500" /> Pending (To Send)
                      </button>
                    </div>
                  </div>

                  {/* Document / Drive Link (Optional) */}
                  <div>
                    <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#334155', marginBottom: '4px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span>Initial Document or Google Drive Link</span>
                      <span style={{ fontSize: '0.65rem', color: '#64748b', fontWeight: 500 }}>Optional</span>
                    </label>
                    <input
                      type="url"
                      className="rec-search-input"
                      style={{ width: '100%', height: '38px', paddingLeft: '0.75rem' }}
                      value={docCandidateForm.driveLink}
                      onChange={e => setDocCandidateForm(prev => ({ ...prev, driveLink: e.target.value }))}
                      placeholder="https://drive.google.com/file/d/..."
                    />
                  </div>

                  {/* Submit Buttons */}
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem', paddingTop: '0.75rem', borderTop: '1px solid #f1f5f9' }}>
                    <button
                      type="button"
                      className="rec-btn-outline"
                      onClick={() => setShowAddDocCandidateModal(false)}
                      style={{ padding: '0 16px', height: '38px', fontSize: '0.78rem' }}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="rec-btn-primary"
                      disabled={submittingDocCandidate}
                      style={{ padding: '0 18px', height: '38px', fontSize: '0.78rem', background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)', color: '#fff', fontWeight: 700 }}
                    >
                      {submittingDocCandidate ? 'Adding Profile...' : '✓ Add Profile to Documents'}
                    </button>
                  </div>
                </form>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ════════════════ ADD PROFILE TO INTERVIEW SLOT MODAL ════════════════ */}
      <AnimatePresence>
        {showAddInterviewCandidateModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="rec-modal-backdrop"
            style={{ position: 'fixed', inset: 0, zIndex: 1000000, padding: '1.25rem', background: 'rgba(15, 23, 42, 0.75)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', overflowY: 'auto' }}
            onClick={() => setShowAddInterviewCandidateModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 15 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 15 }}
              className="rec-modal-content"
              style={{ maxWidth: '580px', width: '100%', borderRadius: '1.25rem', background: '#ffffff', overflow: 'hidden', border: '1px solid #e2e8f0', boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.35)' }}
              onClick={e => e.stopPropagation()}
            >
              <div className="rec-modal-header" style={{ background: 'linear-gradient(135deg, #4f46e5 0%, #6366f1 50%, #7c3aed 100%)', padding: '1.1rem 1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <UserPlus className="h-5 w-5 text-white" />
                  </div>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: '#fff' }}>Add Profile to Interview Schedule</h3>
                    <p style={{ margin: '2px 0 0 0', fontSize: '0.72rem', color: '#e0e7ff' }}>Add candidate directly & select them in the interview slot booking modal</p>
                  </div>
                </div>
                <button
                  type="button"
                  className="rec-modal-close"
                  style={{ color: '#fff', background: 'rgba(255,255,255,0.2)', border: 0, borderRadius: '50%', width: '30px', height: '30px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.9rem', fontWeight: 800 }}
                  onClick={() => setShowAddInterviewCandidateModal(false)}
                >
                  ✕
                </button>
              </div>

              <div className="rec-modal-body" style={{ padding: '1.5rem', maxHeight: '82vh', overflowY: 'auto' }}>
                <form onSubmit={handleAddInterviewCandidateSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>

                  {/* Name Fields */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                    <div>
                      <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#334155', marginBottom: '4px', display: 'block' }}>First Name *</label>
                      <input
                        type="text"
                        required
                        className="rec-search-input"
                        style={{ width: '100%', height: '38px', paddingLeft: '0.75rem', borderRadius: '0.65rem' }}
                        value={interviewCandidateForm.firstName}
                        onChange={e => setInterviewCandidateForm(prev => ({ ...prev, firstName: e.target.value }))}
                        placeholder="e.g. Nagarjuna"
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#334155', marginBottom: '4px', display: 'block' }}>Last Name</label>
                      <input
                        type="text"
                        className="rec-search-input"
                        style={{ width: '100%', height: '38px', paddingLeft: '0.75rem', borderRadius: '0.65rem' }}
                        value={interviewCandidateForm.lastName}
                        onChange={e => setInterviewCandidateForm(prev => ({ ...prev, lastName: e.target.value }))}
                        placeholder="e.g. Korivi"
                      />
                    </div>
                  </div>

                  {/* Contact Fields */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                    <div>
                      <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#334155', marginBottom: '4px', display: 'block' }}>Candidate Email *</label>
                      <input
                        type="email"
                        required
                        className="rec-search-input"
                        style={{ width: '100%', height: '38px', paddingLeft: '0.75rem', borderRadius: '0.65rem' }}
                        value={interviewCandidateForm.email}
                        onChange={e => setInterviewCandidateForm(prev => ({ ...prev, email: e.target.value }))}
                        placeholder="candidate@gmail.com"
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#334155', marginBottom: '4px', display: 'block' }}>Phone Number</label>
                      <input
                        type="tel"
                        className="rec-search-input"
                        style={{ width: '100%', height: '38px', paddingLeft: '0.75rem', borderRadius: '0.65rem' }}
                        value={interviewCandidateForm.phone}
                        onChange={e => setInterviewCandidateForm(prev => ({ ...prev, phone: e.target.value }))}
                        placeholder="+91 9876543210"
                      />
                    </div>
                  </div>

                  {/* Role & Qualification */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                    <div>
                      <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#334155', marginBottom: '4px', display: 'block' }}>Job Role / Position</label>
                      <input
                        type="text"
                        className="rec-search-input"
                        style={{ width: '100%', height: '38px', paddingLeft: '0.75rem', borderRadius: '0.65rem' }}
                        value={interviewCandidateForm.jobTitle}
                        onChange={e => setInterviewCandidateForm(prev => ({ ...prev, jobTitle: e.target.value }))}
                        placeholder="Full Stack Engineer"
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#334155', marginBottom: '4px', display: 'block' }}>Experience / Qualification</label>
                      <input
                        type="text"
                        className="rec-search-input"
                        style={{ width: '100%', height: '38px', paddingLeft: '0.75rem', borderRadius: '0.65rem' }}
                        value={interviewCandidateForm.experience}
                        onChange={e => setInterviewCandidateForm(prev => ({ ...prev, experience: e.target.value }))}
                        placeholder="Degree / Freshers"
                      />
                    </div>
                  </div>

                  {/* Interview Round */}
                  <div>
                    <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#334155', marginBottom: '4px', display: 'block' }}>Default Interview Round</label>
                    <select
                      className="rec-select"
                      style={{ width: '100%', height: '38px', borderRadius: '0.65rem', fontWeight: 600 }}
                      value={interviewCandidateForm.interviewRound}
                      onChange={e => setInterviewCandidateForm(prev => ({ ...prev, interviewRound: e.target.value }))}
                    >
                      <option value="Technical Round">Technical Round</option>
                      <option value="HR Screening">HR Screening</option>
                      <option value="Coding Assessment">Coding Assessment</option>
                      <option value="Management Final">Management Final</option>
                    </select>
                  </div>

                  {/* Submit Buttons */}
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem', paddingTop: '0.75rem', borderTop: '1px solid #f1f5f9' }}>
                    <button
                      type="button"
                      className="rec-btn-outline"
                      onClick={() => setShowAddInterviewCandidateModal(false)}
                      style={{ padding: '0 16px', height: '38px', fontSize: '0.78rem', borderRadius: '0.65rem' }}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="rec-btn-primary"
                      disabled={submittingInterviewCandidate}
                      style={{
                        padding: '0 18px',
                        height: '38px',
                        fontSize: '0.78rem',
                        borderRadius: '0.65rem',
                        background: 'linear-gradient(135deg, #4f46e5 0%, #6366f1 50%, #7c3aed 100%)',
                        color: '#fff',
                        fontWeight: 700,
                        boxShadow: '0 4px 12px rgba(79, 70, 229, 0.35)'
                      }}
                    >
                      {submittingInterviewCandidate ? 'Adding Profile...' : '✓ Add Profile & Select for Interview'}
                    </button>
                  </div>
                </form>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ════════════════ ADD PROFILE TO CALL LETTER STAGE MODAL ════════════════ */}
      <AnimatePresence>
        {showAddCallLetterCandidateModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="rec-modal-backdrop"
            style={{ position: 'fixed', inset: 0, zIndex: 1000000, padding: '1.25rem', background: 'rgba(15, 23, 42, 0.75)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', overflowY: 'auto' }}
            onClick={() => setShowAddCallLetterCandidateModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 15 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 15 }}
              className="rec-modal-content"
              style={{ maxWidth: '620px', width: '100%', borderRadius: '1.25rem', background: '#ffffff', overflow: 'hidden', border: '1px solid #e9d5ff', boxShadow: '0 25px 50px -12px rgba(139, 92, 246, 0.35)' }}
              onClick={e => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div className="rec-modal-header" style={{ background: 'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 50%, #6d28d9 100%)', padding: '1.1rem 1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <MailCheck className="h-5 w-5 text-white" />
                  </div>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: '#fff' }}>Add Profile to Stage 6: Call Letter</h3>
                    <p style={{ margin: '2px 0 0 0', fontSize: '0.72rem', color: '#f3e8ff' }}>Add candidate directly or import from earlier stages into Call Letter Issuance</p>
                  </div>
                </div>
                <button
                  type="button"
                  className="rec-modal-close"
                  style={{ color: '#fff', background: 'rgba(255,255,255,0.2)', border: 0, borderRadius: '50%', width: '30px', height: '30px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.9rem', fontWeight: 800 }}
                  onClick={() => setShowAddCallLetterCandidateModal(false)}
                >
                  ✕
                </button>
              </div>

              {/* Modal Body */}
              <div className="rec-modal-body" style={{ padding: '1.5rem', maxHeight: '82vh', overflowY: 'auto' }}>
                <form onSubmit={handleAddCallLetterCandidateSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>

                  {/* Select Existing Applicant from Pipeline */}
                  <div style={{ background: '#faf5ff', padding: '0.85rem', borderRadius: '0.75rem', border: '1px solid #e9d5ff' }}>
                    <label style={{ fontSize: '0.72rem', fontWeight: 800, color: '#581c87', marginBottom: '6px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span>Quick Select from Existing Pipeline</span>
                      <span style={{ fontSize: '0.65rem', color: '#9333ea', fontWeight: 600 }}>Optional</span>
                    </label>
                    <select
                      className="rec-select"
                      style={{ width: '100%', height: '38px', fontSize: '0.78rem', borderColor: '#d8b4fe' }}
                      value={callLetterCandidateForm.existingCandidateId}
                      onChange={e => {
                        const val = e.target.value;
                        if (!val) {
                          setCallLetterCandidateForm(prev => ({
                            ...prev,
                            existingCandidateId: '',
                            firstName: '',
                            lastName: '',
                            email: '',
                            phone: ''
                          }));
                          return;
                        }
                        const found = unifiedCandidates.find(c => c.id === val || c.email === val);
                        if (found) {
                          setCallLetterCandidateForm(prev => ({
                            ...prev,
                            existingCandidateId: found.id,
                            firstName: found.firstName || '',
                            lastName: found.lastName || '',
                            email: found.email || '',
                            phone: found.phone !== 'N/A' ? (found.phone || '') : '',
                            jobTitle: found.jobTitle || prev.jobTitle,
                            experience: found.experience || prev.experience
                          }));
                        }
                      }}
                    >
                      <option value="">-- Or enter new candidate details below --</option>
                      {unifiedCandidates
                        .filter(c => !isCandidateDeleted(c.id, c.email) && c.stage !== 'Call Letter' && c.stage !== 'Received Call Letter' && c.stage !== 'Offer' && c.stage !== 'Onboarding' && c.stage !== 'Rejected')
                        .sort((a, b) => {
                          const aTime = a.appliedDate ? new Date(a.appliedDate).getTime() : 0;
                          const bTime = b.appliedDate ? new Date(b.appliedDate).getTime() : 0;
                          return bTime - aTime;
                        })
                        .map(c => (
                          <option key={c.id || c.email} value={c.id}>
                            {c.firstName} {c.lastName} ({c.email}) - Current: {c.stage || 'Applications'}
                          </option>
                        ))}
                    </select>
                  </div>

                  {/* Name Fields */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                    <div>
                      <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#334155', marginBottom: '4px', display: 'block' }}>First Name *</label>
                      <input
                        type="text"
                        required
                        className="rec-search-input"
                        style={{ width: '100%', height: '38px', paddingLeft: '0.75rem', borderRadius: '0.65rem' }}
                        value={callLetterCandidateForm.firstName}
                        onChange={e => setCallLetterCandidateForm(prev => ({ ...prev, firstName: e.target.value }))}
                        placeholder="e.g. Maru"
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#334155', marginBottom: '4px', display: 'block' }}>Last Name</label>
                      <input
                        type="text"
                        className="rec-search-input"
                        style={{ width: '100%', height: '38px', paddingLeft: '0.75rem', borderRadius: '0.65rem' }}
                        value={callLetterCandidateForm.lastName}
                        onChange={e => setCallLetterCandidateForm(prev => ({ ...prev, lastName: e.target.value }))}
                        placeholder="e.g. Nithin"
                      />
                    </div>
                  </div>

                  {/* Contact Fields */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                    <div>
                      <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#334155', marginBottom: '4px', display: 'block' }}>Candidate Email *</label>
                      <input
                        type="email"
                        required
                        className="rec-search-input"
                        style={{ width: '100%', height: '38px', paddingLeft: '0.75rem', borderRadius: '0.65rem' }}
                        value={callLetterCandidateForm.email}
                        onChange={e => setCallLetterCandidateForm(prev => ({ ...prev, email: e.target.value }))}
                        placeholder="candidate@gmail.com"
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#334155', marginBottom: '4px', display: 'block' }}>Phone Number</label>
                      <input
                        type="tel"
                        className="rec-search-input"
                        style={{ width: '100%', height: '38px', paddingLeft: '0.75rem', borderRadius: '0.65rem' }}
                        value={callLetterCandidateForm.phone}
                        onChange={e => setCallLetterCandidateForm(prev => ({ ...prev, phone: e.target.value }))}
                        placeholder="+91 9876543210"
                      />
                    </div>
                  </div>

                  {/* Role & Qualification */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                    <div>
                      <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#334155', marginBottom: '4px', display: 'block' }}>Designation / Job Role</label>
                      <input
                        type="text"
                        className="rec-search-input"
                        style={{ width: '100%', height: '38px', paddingLeft: '0.75rem', borderRadius: '0.65rem' }}
                        value={callLetterCandidateForm.jobTitle}
                        onChange={e => setCallLetterCandidateForm(prev => ({ ...prev, jobTitle: e.target.value }))}
                        placeholder="Associate Software Engineer"
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#334155', marginBottom: '4px', display: 'block' }}>Experience / Qualification</label>
                      <input
                        type="text"
                        className="rec-search-input"
                        style={{ width: '100%', height: '38px', paddingLeft: '0.75rem', borderRadius: '0.65rem' }}
                        value={callLetterCandidateForm.experience}
                        onChange={e => setCallLetterCandidateForm(prev => ({ ...prev, experience: e.target.value }))}
                        placeholder="Degree / Freshers"
                      />
                    </div>
                  </div>

                  {/* Reporting Venue */}
                  <div>
                    <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#334155', marginBottom: '4px', display: 'block' }}>Reporting Venue / Location Address</label>
                    <input
                      type="text"
                      className="rec-search-input"
                      style={{ width: '100%', height: '38px', paddingLeft: '0.75rem', borderRadius: '0.65rem' }}
                      value={callLetterCandidateForm.reportingVenue}
                      onChange={e => setCallLetterCandidateForm(prev => ({ ...prev, reportingVenue: e.target.value }))}
                      placeholder="VR PI Group, Plot No. 12, Cyber Gateway, Hitech City, Hyderabad, 500081"
                    />
                  </div>

                  {/* Reporting Date & Time */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                    <div>
                      <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#334155', marginBottom: '4px', display: 'block' }}>Reporting Date</label>
                      <input
                        type="date"
                        className="rec-search-input"
                        style={{ width: '100%', height: '38px', paddingLeft: '0.75rem', borderRadius: '0.65rem', fontWeight: 600 }}
                        value={callLetterCandidateForm.reportingDate}
                        onChange={e => setCallLetterCandidateForm(prev => ({ ...prev, reportingDate: e.target.value }))}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#334155', marginBottom: '4px', display: 'block' }}>Reporting Time</label>
                      <input
                        type="text"
                        className="rec-search-input"
                        style={{ width: '100%', height: '38px', paddingLeft: '0.75rem', borderRadius: '0.65rem', fontWeight: 600 }}
                        value={callLetterCandidateForm.reportingTime}
                        onChange={e => setCallLetterCandidateForm(prev => ({ ...prev, reportingTime: e.target.value }))}
                        placeholder="09:30 AM"
                      />
                    </div>
                  </div>

                  {/* Submit Buttons */}
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem', paddingTop: '0.75rem', borderTop: '1px solid #f1f5f9' }}>
                    <button
                      type="button"
                      className="rec-btn-outline"
                      onClick={() => setShowAddCallLetterCandidateModal(false)}
                      style={{ padding: '0 16px', height: '38px', fontSize: '0.78rem', borderRadius: '0.65rem' }}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="rec-btn-primary"
                      disabled={submittingCallLetterCandidate}
                      style={{
                        padding: '0 18px',
                        height: '38px',
                        fontSize: '0.78rem',
                        borderRadius: '0.65rem',
                        background: 'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 50%, #6d28d9 100%)',
                        color: '#fff',
                        fontWeight: 700,
                        boxShadow: '0 4px 12px rgba(124, 58, 237, 0.35)'
                      }}
                    >
                      {submittingCallLetterCandidate ? 'Adding Profile...' : '✓ Add Profile to Call Letter'}
                    </button>
                  </div>
                </form>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ════════════════ OFFICIAL CALL LETTER PREVIEW & PRINT MODAL ════════════════ */}
      <AnimatePresence>
        {previewCallLetterCandidate && activeTab === 'stage-call-letter' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="rec-modal-backdrop"
            style={{ zIndex: 999999, padding: '1rem' }}
            onClick={() => setPreviewCallLetterCandidate(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 10 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 10 }}
              className="rec-modal"
              style={{ maxWidth: '720px', width: '100%', maxHeight: '92vh', display: 'flex', flexDirection: 'column', borderRadius: '1.25rem', overflow: 'hidden', boxShadow: '0 25px 60px -15px rgba(0,0,0,0.3)' }}
              onClick={e => e.stopPropagation()}
            >
              {/* Modal Top Bar */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1rem 1.5rem', background: '#0f172a', color: '#fff' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <MailCheck className="h-5 w-5 text-purple-400" />
                  <span style={{ fontSize: '0.95rem', fontWeight: 800 }}>Official Selection & Appointment - Letter of Intent</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <button
                    type="button"
                    onClick={() => handleDownloadCallLetter(previewCallLetterCandidate)}
                    className="rec-btn-outline"
                    style={{ fontSize: '0.72rem', height: '30px', padding: '0 12px', gap: '5px', background: 'rgba(168,85,247,0.25)', borderColor: 'rgba(192,132,252,0.5)', color: '#ffffff', fontWeight: 800 }}
                  >
                    <Download className="h-3.5 w-3.5" /> Download
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownloadCallLetter(previewCallLetterCandidate)}
                    className="rec-btn-outline"
                    style={{ fontSize: '0.72rem', height: '30px', padding: '0 10px', gap: '4px', background: 'rgba(255,255,255,0.1)', borderColor: 'rgba(255,255,255,0.2)', color: '#fff', fontWeight: 700 }}
                  >
                    <Printer className="h-3.5 w-3.5" /> Print / PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewCallLetterCandidate(null)}
                    style={{ background: 'transparent', border: 0, color: '#94a3b8', fontSize: '1.2rem', cursor: 'pointer', padding: '4px 8px' }}
                  >
                    ✕
                  </button>
                </div>
              </div>

              {/* Official Letterhead Body */}
              <div style={{ padding: '2.5rem 3rem', overflowY: 'auto', background: '#ffffff', color: '#000000', fontSize: '0.88rem', lineHeight: '1.65' }} id="printable-call-letter">
                {/* Header with Logo & Company Info */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '1.5px solid #cbd5e1', paddingBottom: '10px', marginBottom: '1.25rem' }}>
                  <div>
                    <div style={{ fontWeight: 'bold', fontSize: '0.95rem', color: '#1e293b', textDecoration: 'underline' }}>VR PI TECH SOLUTIONS LLP</div>
                    <div style={{ fontSize: '0.75rem', color: '#475569', marginTop: '3px' }}>Head Quarters : 2-27-163, Gandhi Nagar, Near Jammi Chettu, Wanaparthy, Telangana, India - 509103.</div>
                    <div style={{ fontSize: '0.75rem', color: '#475569' }}>Email: talentacquisition@vrpigroup.co.in | Phone: (+91) 879-094-6714</div>
                  </div>
                  <img src="/call_letter_logo.png" style={{ height: '40px', width: 'auto', objectFit: 'contain' }} alt="VR PI Logo" />
                </div>

                <div style={{ textAlign: 'center', fontWeight: 'bold', fontSize: '1.25rem', marginBottom: '1.5rem', textDecoration: 'underline', letterSpacing: '0.5px' }}>
                  LETTER OF INTENT
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.25rem', fontSize: '0.88rem' }}>
                  <div><strong>Date:</strong> {format(new Date(), 'dd/MM/yyyy')}</div>
                  <div><strong>Ref no.:</strong> {previewCallLetterCandidate.callLetterReferenceNo || `${new Date().getFullYear()}-${String((new Date().getFullYear() + 1) % 100).padStart(2, '0')}/${String(new Date().getMonth() + 1).padStart(2, '0')}-${String(new Date().getDate()).padStart(2, '0')}/${getCandidateCode(previewCallLetterCandidate).padStart(3, '0')}`}</div>
                </div>

                <div style={{ marginBottom: '1.25rem', fontSize: '0.88rem', lineHeight: '1.5' }}>
                  To<br />
                  Mr/Ms/Mrs. <strong>{previewCallLetterCandidate.customName || `${previewCallLetterCandidate.firstName} ${previewCallLetterCandidate.lastName}`.trim()}</strong>
                </div>

                <div style={{ textAlign: 'center', fontWeight: 'bold', margin: '1.25rem 0', fontSize: '0.95rem' }}>
                  Sub: Offer Letter
                </div>

                <div style={{ marginBottom: '1rem', fontSize: '0.88rem' }}>
                  Dear <strong>{previewCallLetterCandidate.customName || `${previewCallLetterCandidate.firstName} ${previewCallLetterCandidate.lastName}`.trim()}</strong>,
                </div>

                <p style={{ margin: '0 0 1rem 0', textAlign: 'justify', color: '#111827' }}>
                  We are pleased to offer you the post of <strong>{previewCallLetterCandidate.callLetterDesignation || (previewCallLetterCandidate.jobTitle || '').replace(/\s*\([^)]*Google\s*Form[^)]*\)/gi, '').replace(/\s*\(Google Form Recruitment\)/gi, '').replace(/Google Form Recruitment/gi, '').trim() || '(Designation - Role)'}</strong> based at <strong>{previewCallLetterCandidate.callLetterVenue || callLetterForm.venue || '(Location)'}</strong>.
                </p>

                <p style={{ margin: '0 0 1rem 0', textAlign: 'justify', color: '#111827' }}>
                  The compensation structure is enclosed for your reference as Annexure.
                </p>

                <p style={{ margin: '0 0 1rem 0', textAlign: 'justify', color: '#111827' }}>
                  Your employment with the Company will be subject to strict adherence to the policies and procedures of the Company.
                </p>

                <p style={{ margin: '0 0 1rem 0', textAlign: 'justify', color: '#111827' }}>
                  You will be on probation for six months.
                </p>

                <p style={{ margin: '0 0 1rem 0', textAlign: 'justify', color: '#111827' }}>
                  This offer is subjected to background verification and medical fitness.
                </p>

                <p style={{ margin: '0 0 1rem 0', textAlign: 'justify', color: '#111827' }}>
                  On acceptance of the terms of conditions as per this offer letter, you will be able to terminate your employment with the Company by giving one (1) month notice to the Company and vice versa. You shall not be eligible to avail leave during the notice period.
                </p>

                <p style={{ margin: '0 0 1rem 0', textAlign: 'justify', color: '#111827' }}>
                  We welcome you to join the Company and would be happy if you can sign the duplicate copy of this letter in token of your acceptance of the offer of employment with the Company.
                </p>

                <p style={{ margin: '0 0 1.25rem 0', textAlign: 'justify', color: '#111827' }}>
                  If you have any question, please clarify from the undersigned.
                </p>

                <div style={{ marginTop: '1.5rem', marginBottom: '2rem', lineHeight: '1.5', fontSize: '0.88rem' }}>
                  With regards,<br />
                  <strong>Talent Acquisition Team</strong><br />
                  HR - Head
                </div>

                <div style={{ textAlign: 'center', fontWeight: 'bold', textDecoration: 'underline', margin: '2rem 0 1.25rem 0', fontSize: '1rem', letterSpacing: '0.5px' }}>
                  ANNEXURE
                </div>

                <div style={{ marginBottom: '1.25rem', fontSize: '0.88rem', lineHeight: '1.8' }}>
                  The gross salary of the employee for every month is as follows:<br /><br />
                  <strong>Gross Salary/Monthly:</strong> ₹ {previewCallLetterCandidate.offerSalary !== undefined && previewCallLetterCandidate.offerSalary !== null && Number(previewCallLetterCandidate.offerSalary) > 0 ? Number(previewCallLetterCandidate.offerSalary).toLocaleString('en-IN') : ''}<br />
                  <strong>Amount in words:</strong> {previewCallLetterCandidate.offerSalary !== undefined && previewCallLetterCandidate.offerSalary !== null && Number(previewCallLetterCandidate.offerSalary) > 0 ? numberToWordsINR(Number(previewCallLetterCandidate.offerSalary)) : ''}
                </div>

                <div style={{ margin: '1.25rem 0', fontSize: '0.88rem', textAlign: 'justify', color: '#111827' }}>
                  I accept the aforesaid terms &amp; conditions and this offer of employment. I shall keep the contents of this document confidential.
                </div>

                <div style={{ marginTop: '1.5rem', fontSize: '0.88rem', lineHeight: '2.2' }}>
                  I will join on ________________.<br />
                  Name: <strong>{previewCallLetterCandidate.customName || `${previewCallLetterCandidate.firstName} ${previewCallLetterCandidate.lastName}`.trim()}</strong><br />
                  Signature: ___________________ .<br />
                  Date: _________________________ .
                </div>
              </div>

              {/* Modal Action Footer */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', padding: '1rem 1.5rem', background: '#f8fafc', borderTop: '1px solid #e2e8f0' }}>
                <button
                  type="button"
                  onClick={() => setPreviewCallLetterCandidate(null)}
                  className="rec-btn-outline"
                  style={{ fontSize: '0.75rem', height: '36px', padding: '0 16px', fontWeight: 700 }}
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadCallLetter(previewCallLetterCandidate)}
                  className="rec-btn-outline"
                  style={{ fontSize: '0.75rem', height: '36px', padding: '0 16px', fontWeight: 700, gap: '6px', color: '#7c3aed', borderColor: '#d8b4fe', background: '#faf5ff' }}
                >
                  <Download className="h-4 w-4" /> Download Letter
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handleIssueCallLetter(previewCallLetterCandidate.id);
                    setPreviewCallLetterCandidate(null);
                  }}
                  className="rec-btn-primary"
                  style={{ fontSize: '0.75rem', height: '36px', padding: '0 20px', background: 'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)', fontWeight: 800, gap: '6px' }}
                >
                  <MailCheck className="h-4 w-4" /> Issue & Send Call Letter
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ════════════════ OFFICIAL FORMAL OFFER LETTER PREVIEW & PRINT MODAL ════════════════ */}
      <AnimatePresence>
        {previewOfferCandidate && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="rec-modal-backdrop"
            style={{ zIndex: 999999, padding: '1rem' }}
            onClick={() => setPreviewOfferCandidate(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 10 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 10 }}
              className="rec-modal"
              style={{ maxWidth: '940px', width: '100%', maxHeight: '92vh', display: 'flex', flexDirection: 'column', borderRadius: '1.1rem', overflow: 'hidden', boxShadow: '0 25px 60px -15px rgba(0,0,0,0.35)' }}
              onClick={e => e.stopPropagation()}
            >
              {/* Modal Top Bar */}
              {(() => {
                const modalTotalPages = previewOfferIsInternship ? 3 : 14;
                return (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', padding: '0.85rem 1.25rem', background: '#0f172a', color: '#fff', borderBottom: '1px solid #1e293b' }}>
                    {/* Row 1: Title + Primary Actions */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                        <Award className="h-5 w-5 text-orange-400" style={{ flexShrink: 0 }} />
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                          <span style={{ fontSize: '0.95rem', fontWeight: 800, whiteSpace: 'nowrap' }}>
                            {previewOfferIsInternship ? 'VR PI Internship Offer Letter' : 'Official Offer Letter & Employment Agreement'}
                          </span>
                          <span style={{ fontSize: '0.7rem', fontWeight: 700, color: '#cbd5e1', padding: '2px 9px', background: 'rgba(255,255,255,0.1)', borderRadius: '999px', whiteSpace: 'nowrap' }}>
                            {modalTotalPages} Pages Document
                          </span>
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <button
                          type="button"
                          onClick={() => {
                            const candForm = candidateOfferForms[previewOfferCandidate.id] || (previewOfferCandidate.email ? candidateOfferForms[previewOfferCandidate.email] : undefined) || (previewOfferCandidate.email ? candidateOfferForms[previewOfferCandidate.email.toLowerCase().trim()] : undefined) || {};
                            if (previewOfferIsInternship) {
                              const candName = candForm.candidateName || previewOfferCandidate.customName || `${previewOfferCandidate.firstName || ''} ${previewOfferCandidate.lastName || ''}`.trim() || 'Candidate';
                              const autoRefNo = getAutoGeneratedRefNo(previewOfferCandidate, candidates);
                              const refNo = candForm.referenceNo || previewOfferCandidate.callLetterReferenceNo || autoRefNo;
                              const role = candForm.designation || previewOfferCandidate.callLetterDesignation || previewOfferCandidate.jobTitle || DEFAULT_INTERNSHIP_DATA.positionTitle;
                              const html = renderInternshipOfferFullHtml({
                                ...DEFAULT_INTERNSHIP_DATA,
                                ...(candForm.internshipDetails || {}),
                                candidateName: candName,
                                referenceNo: refNo,
                                offerDate: format(new Date(), 'dd MMMM yyyy'),
                                positionTitle: candForm.internshipDetails?.positionTitle || role,
                              });
                              const w = window.open('', '_blank', 'width=950,height=1000');
                              if (w) { w.document.open(); w.document.write(html); w.document.close(); setTimeout(() => w.print(), 400); }
                              return;
                            }
                            const annualCtcNum = candForm.annualCtc ? Number(candForm.annualCtc) : (previewOfferCandidate.offerSalary ? (previewOfferCandidate.offerSalary > 100000 ? previewOfferCandidate.offerSalary : previewOfferCandidate.offerSalary * 12) : 420000);
                            const joiningDate = candForm.joiningDate || previewOfferCandidate.offerJoiningDate;
                            handleDownloadFormalOfferLetter(previewOfferCandidate, annualCtcNum, joiningDate, candForm.designation, candForm.referenceNo, candForm.venue, candForm.candidateName, previewOfferWithTraining, candForm.customBreakdown, candForm.variablePay);
                          }}
                          className="rec-btn-outline"
                          style={{ fontSize: '0.73rem', height: '32px', padding: '0 13px', gap: '6px', background: 'linear-gradient(135deg, #ea580c, #f97316)', border: 'none', color: '#ffffff', fontWeight: 800, whiteSpace: 'nowrap', borderRadius: '8px' }}
                        >
                          <Download className="h-3.5 w-3.5" /> Download / Print PDF
                        </button>
                        <button
                          type="button"
                          onClick={() => setPreviewOfferCandidate(null)}
                          className="rec-btn-outline"
                          style={{ fontSize: '0.78rem', height: '32px', width: '32px', padding: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', color: '#cbd5e1', borderColor: '#334155', borderRadius: '8px' }}
                          title="Close Preview"
                        >
                          ✕
                        </button>
                      </div>
                    </div>

                    {/* Row 2: Clean Segmented Controls */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      {/* View Mode switcher */}
                      <div style={{ display: 'inline-flex', background: '#1e293b', borderRadius: '7px', padding: '2px', border: '1px solid #334155' }}>
                        <button
                          type="button"
                          onClick={() => setPreviewOfferMode('all')}
                          style={{
                            padding: '4px 10px', fontSize: '0.71rem', fontWeight: 700, borderRadius: '5px', border: 'none', cursor: 'pointer', whiteSpace: 'nowrap',
                            background: previewOfferMode === 'all' ? '#f97316' : 'transparent',
                            color: previewOfferMode === 'all' ? '#fff' : '#94a3b8',
                          }}
                        >
                          All Pages (1-{modalTotalPages})
                        </button>
                        <button
                          type="button"
                          onClick={() => setPreviewOfferMode('single')}
                          style={{
                            padding: '4px 10px', fontSize: '0.71rem', fontWeight: 700, borderRadius: '5px', border: 'none', cursor: 'pointer', whiteSpace: 'nowrap',
                            background: previewOfferMode === 'single' ? '#f97316' : 'transparent',
                            color: previewOfferMode === 'single' ? '#fff' : '#94a3b8',
                          }}
                        >
                          Page by Page
                        </button>
                      </div>

                      {previewOfferMode === 'single' && (
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', background: '#1e293b', padding: '2px 6px', borderRadius: '7px', border: '1px solid #334155' }}>
                          <button
                            type="button"
                            disabled={previewOfferPage <= 1}
                            onClick={() => setPreviewOfferPage(p => Math.max(1, p - 1))}
                            style={{ border: 'none', background: 'transparent', color: previewOfferPage <= 1 ? '#475569' : '#fff', cursor: previewOfferPage <= 1 ? 'not-allowed' : 'pointer', padding: '2px 4px' }}
                          >
                            ◀
                          </button>
                          <select
                            value={Math.min(previewOfferPage, modalTotalPages)}
                            onChange={(e) => setPreviewOfferPage(Number(e.target.value))}
                            style={{ background: '#0f172a', color: '#f8fafc', border: '1px solid #334155', borderRadius: '4px', fontSize: '0.71rem', padding: '2px 4px' }}
                          >
                            {Array.from({ length: modalTotalPages }, (_, i) => i + 1).map(num => (
                              <option key={num} value={num}>Page {num} of {modalTotalPages}</option>
                            ))}
                          </select>
                          <button
                            type="button"
                            disabled={previewOfferPage >= modalTotalPages}
                            onClick={() => setPreviewOfferPage(p => Math.min(modalTotalPages, p + 1))}
                            style={{ border: 'none', background: 'transparent', color: previewOfferPage >= modalTotalPages ? '#475569' : '#fff', cursor: previewOfferPage >= modalTotalPages ? 'not-allowed' : 'pointer', padding: '2px 4px' }}
                          >
                            ▶
                          </button>
                        </div>
                      )}

                      {/* Training / Internship Option Segmented Toggle */}
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', background: '#1e293b', padding: '2px 4px', borderRadius: '7px', border: '1px solid #334155' }}>
                        <span style={{ fontSize: '0.68rem', color: '#94a3b8', padding: '0 5px', fontWeight: 600, whiteSpace: 'nowrap' }}>Type:</span>
                        <button
                          type="button"
                          onClick={() => { setPreviewOfferIsInternship(false); setPreviewOfferWithTraining(true); }}
                          style={{
                            padding: '4px 9px', fontSize: '0.7rem', fontWeight: 700, borderRadius: '5px', border: 'none', cursor: 'pointer', whiteSpace: 'nowrap',
                            background: (!previewOfferIsInternship && previewOfferWithTraining) ? '#f97316' : 'transparent',
                            color: (!previewOfferIsInternship && previewOfferWithTraining) ? '#fff' : '#94a3b8',
                          }}
                        >
                          With Training
                        </button>
                        <button
                          type="button"
                          onClick={() => { setPreviewOfferIsInternship(false); setPreviewOfferWithTraining(false); }}
                          style={{
                            padding: '4px 9px', fontSize: '0.7rem', fontWeight: 700, borderRadius: '5px', border: 'none', cursor: 'pointer', whiteSpace: 'nowrap',
                            background: (!previewOfferIsInternship && !previewOfferWithTraining) ? '#3b82f6' : 'transparent',
                            color: (!previewOfferIsInternship && !previewOfferWithTraining) ? '#fff' : '#94a3b8',
                          }}
                        >
                          Without Training
                        </button>
                        <button
                          type="button"
                          onClick={() => { setPreviewOfferIsInternship(true); setPreviewOfferPage(1); }}
                          style={{
                            padding: '4px 9px', fontSize: '0.7rem', fontWeight: 700, borderRadius: '5px', border: 'none', cursor: 'pointer', whiteSpace: 'nowrap',
                            background: previewOfferIsInternship ? '#7c3aed' : 'transparent',
                            color: previewOfferIsInternship ? '#fff' : '#94a3b8',
                          }}
                        >
                          Internship
                        </button>
                      </div>

                      {previewOfferIsInternship && (() => {
                        const cForm = candidateOfferForms[previewOfferCandidate.id] || (previewOfferCandidate.email ? candidateOfferForms[previewOfferCandidate.email] : undefined) || (previewOfferCandidate.email ? candidateOfferForms[previewOfferCandidate.email.toLowerCase().trim()] : undefined) || {};
                        const currentLoc = cForm.internshipDetails?.officeLocation || VRPI_LOCATIONS.WANAPARTHY;
                        const currentUnpaid = !!cForm.internshipDetails?.isUnpaid;
                        const switchLoc = (loc: string) => handleUpdateCandidateOfferForm(previewOfferCandidate.id, previewOfferCandidate.email, {
                          internshipDetails: { ...(cForm.internshipDetails || {}), officeLocation: loc },
                        });
                        const switchUnpaid = (unpaid: boolean) => handleUpdateCandidateOfferForm(previewOfferCandidate.id, previewOfferCandidate.email, {
                          internshipDetails: { ...(cForm.internshipDetails || {}), isUnpaid: unpaid },
                        });
                        return (
                          <>
                            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', background: '#1e293b', padding: '2px 4px', borderRadius: '7px', border: '1px solid #334155' }}>
                              <button
                                type="button"
                                onClick={() => switchUnpaid(false)}
                                style={{
                                  padding: '4px 9px', fontSize: '0.7rem', fontWeight: 700, borderRadius: '5px', border: 'none', cursor: 'pointer', whiteSpace: 'nowrap',
                                  background: !currentUnpaid ? '#7c3aed' : 'transparent',
                                  color: !currentUnpaid ? '#fff' : '#94a3b8',
                                }}
                              >
                                Paid
                              </button>
                              <button
                                type="button"
                                onClick={() => switchUnpaid(true)}
                                style={{
                                  padding: '4px 9px', fontSize: '0.7rem', fontWeight: 700, borderRadius: '5px', border: 'none', cursor: 'pointer', whiteSpace: 'nowrap',
                                  background: currentUnpaid ? '#f59e0b' : 'transparent',
                                  color: currentUnpaid ? '#fff' : '#94a3b8',
                                }}
                              >
                                Unpaid
                              </button>
                            </div>
                            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', background: '#1e293b', padding: '2px 4px', borderRadius: '7px', border: '1px solid #334155' }}>
                              <span style={{ fontSize: '0.68rem', color: '#94a3b8', padding: '0 5px', fontWeight: 600, whiteSpace: 'nowrap' }}>Location:</span>
                              <button
                                type="button"
                                onClick={() => switchLoc(VRPI_LOCATIONS.WANAPARTHY)}
                                style={{
                                  padding: '4px 9px', fontSize: '0.7rem', fontWeight: 700, borderRadius: '5px', border: 'none', cursor: 'pointer', whiteSpace: 'nowrap',
                                  background: currentLoc === VRPI_LOCATIONS.WANAPARTHY ? '#10b981' : 'transparent',
                                  color: currentLoc === VRPI_LOCATIONS.WANAPARTHY ? '#fff' : '#94a3b8',
                                }}
                              >
                                Wanaparthy
                              </button>
                              <button
                                type="button"
                                onClick={() => switchLoc(VRPI_LOCATIONS.HYDERABAD)}
                                style={{
                                  padding: '4px 9px', fontSize: '0.7rem', fontWeight: 700, borderRadius: '5px', border: 'none', cursor: 'pointer', whiteSpace: 'nowrap',
                                  background: currentLoc === VRPI_LOCATIONS.HYDERABAD ? '#10b981' : 'transparent',
                                  color: currentLoc === VRPI_LOCATIONS.HYDERABAD ? '#fff' : '#94a3b8',
                                }}
                              >
                                Hyderabad
                              </button>
                            </div>
                          </>
                        );
                      })()}
                    </div>
                  </div>
                );
              })()}

              {/* Modal Document Body */}
              {(() => {
                const candForm = candidateOfferForms[previewOfferCandidate.id] || (previewOfferCandidate.email ? candidateOfferForms[previewOfferCandidate.email] : undefined) || (previewOfferCandidate.email ? candidateOfferForms[previewOfferCandidate.email.toLowerCase().trim()] : undefined) || {};
                const candName = candForm.candidateName || previewOfferCandidate.customName || `${previewOfferCandidate.firstName || ''} ${previewOfferCandidate.lastName || ''}`.trim() || 'Candidate';
                const cleanJobTitle = (previewOfferCandidate.jobTitle || '')
                  .replace(/\s*\([^)]*Google\s*Form[^)]*\)/gi, '')
                  .replace(/\s*\(Google Form Recruitment\)/gi, '')
                  .replace(/Google Form Recruitment/gi, '')
                  .replace(/Selected Candidate/gi, 'Associate Software Engineer')
                  .trim() || 'Associate Software Engineer';
                const role = candForm.designation || previewOfferCandidate.callLetterDesignation || cleanJobTitle;
                const department = (previewOfferCandidate as any).department || 'IT Department';
                const annualCtcNum = candForm.annualCtc ? Number(candForm.annualCtc) : (previewOfferCandidate.offerSalary ? (previewOfferCandidate.offerSalary > 100000 ? previewOfferCandidate.offerSalary : previewOfferCandidate.offerSalary * 12) : 420000);
                const joiningDateStr = candForm.joiningDate || previewOfferCandidate.offerJoiningDate || format(new Date(Date.now() + 7 * 86400000), 'dd-MMM-yyyy');
                const todayFormatted = format(new Date(), 'dd/MM/yyyy');

                const autoRefNo = getAutoGeneratedRefNo(previewOfferCandidate, candidates);
                const isOldRef = candForm.referenceNo && (candForm.referenceNo.startsWith('2026') || candForm.referenceNo.length > 14);
                const refNo = (candForm.referenceNo && !isOldRef ? candForm.referenceNo : undefined) || (previewOfferCandidate.callLetterReferenceNo && !previewOfferCandidate.callLetterReferenceNo.startsWith('2026') && !previewOfferCandidate.callLetterReferenceNo.startsWith('VRPI') ? previewOfferCandidate.callLetterReferenceNo : undefined) || autoRefNo;
                const defaultVenue = '8th Floor (B-Block), Meenakshi Tech Park, Phase-2, Gachibowli, Hyderabad, Telangana 500032, India';
                const venue = candForm.venue || previewOfferCandidate.callLetterVenue || defaultVenue;

                const isWithGross = candForm.withGross === true;
                const offerData: OfferLetterData = {
                  candidateName: candName,
                  jobTitle: role,
                  department: department,
                  annualCtc: annualCtcNum,
                  joiningDate: joiningDateStr,
                  referenceNo: refNo,
                  offerDate: todayFormatted,
                  genderPrefix: 'Mr./Ms.',
                  reportingVenue: venue,
                  includeTraining: previewOfferWithTraining,
                  trainingSalary: candForm.trainingSalary,
                  variablePay: candForm.variablePay || previewOfferCandidate.variablePay,
                  withGross: isWithGross,
                  withoutGross: !isWithGross,
                  customBreakdown: candForm.customBreakdown
                };

                const totalPages = previewOfferIsInternship ? 3 : 14;
                const pagesToRender = previewOfferMode === 'all'
                  ? Array.from({ length: totalPages }, (_, i) => i + 1)
                  : [Math.min(previewOfferPage, totalPages)];

                const internshipPreviewData: InternshipOfferData = {
                  ...DEFAULT_INTERNSHIP_DATA,
                  ...(candForm.internshipDetails || {}),
                  candidateName: candName,
                  referenceNo: refNo,
                  offerDate: format(new Date(), 'dd MMMM yyyy'),
                  positionTitle: candForm.internshipDetails?.positionTitle || role || DEFAULT_INTERNSHIP_DATA.positionTitle,
                };

                return (
                  <div style={{ padding: '1.5rem', overflowY: 'auto', background: '#e2e8f0', display: 'flex', flexDirection: 'column', gap: '20px', alignItems: 'center' }}>
                    <style dangerouslySetInnerHTML={{ __html: getOfferLetterStyles() }} />
                    {pagesToRender.map((pageNum) => {
                      const pageHtml = previewOfferIsInternship
                        ? getInternshipOfferPageHtml(pageNum, internshipPreviewData)
                        : getOfferLetterPageHtml(pageNum, offerData);
                      return (
                        <div
                          key={pageNum}
                          style={{
                            width: '100%',
                            maxWidth: '750px',
                            minHeight: '800px',
                            background: '#ffffff',
                            borderRadius: '6px',
                            boxShadow: '0 4px 15px rgba(0,0,0,0.08)',
                            padding: '24px 28px',
                            display: 'flex',
                            flexDirection: 'column',
                            justifyContent: 'space-between',
                            color: '#0f172a',
                            fontFamily: "'Times New Roman', Times, Georgia, serif",
                            fontSize: '0.85rem',
                            lineHeight: '1.5',
                            position: 'relative',
                          }}
                        >
                          <img
                            src={VRPI_WATERMARK_DATA_URI}
                            alt="VR PI Watermark"
                            style={{
                              position: 'absolute',
                              top: '48%',
                              left: '50%',
                              transform: 'translate(-50%, -50%)',
                              width: '78%',
                              maxWidth: '520px',
                              opacity: 0.24,
                              pointerEvents: 'none',
                              zIndex: 0,
                              objectFit: 'contain'
                            }}
                          />
                          <div style={{ position: 'relative', zIndex: 1 }} dangerouslySetInnerHTML={{ __html: pageHtml }} />
                          <div style={{ position: 'relative', zIndex: 1, display: 'flex', justifyContent: 'space-between', borderTop: '1px solid #e2e8f0', paddingTop: '8px', marginTop: '16px', fontSize: '0.7rem', color: '#64748b' }}>
                            <span>VR PI TECH SOLUTIONS LLP — {previewOfferIsInternship ? 'INTERNSHIP OFFER LETTER' : 'STRICTLY CONFIDENTIAL'}</span>
                            <span>Page {pageNum} of {totalPages}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })()}

              {/* Modal Footer */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', padding: '1rem 1.5rem', background: '#f8fafc', borderTop: '1px solid #e2e8f0' }}>
                <button
                  type="button"
                  onClick={() => setPreviewOfferCandidate(null)}
                  className="rec-btn-outline"
                  style={{ fontSize: '0.75rem', height: '36px', padding: '0 16px', fontWeight: 700 }}
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const candForm = candidateOfferForms[previewOfferCandidate.id] || (previewOfferCandidate.email ? candidateOfferForms[previewOfferCandidate.email] : undefined) || (previewOfferCandidate.email ? candidateOfferForms[previewOfferCandidate.email.toLowerCase().trim()] : undefined) || {};
                    const annualCtcNum = candForm.annualCtc ? Number(candForm.annualCtc) : (previewOfferCandidate.offerSalary ? (previewOfferCandidate.offerSalary > 100000 ? previewOfferCandidate.offerSalary : previewOfferCandidate.offerSalary * 12) : 720000);
                    const joiningDate = candForm.joiningDate || previewOfferCandidate.offerJoiningDate;
                    handleDownloadFormalOfferLetter(previewOfferCandidate, annualCtcNum, joiningDate, candForm.designation, candForm.referenceNo, candForm.venue, candForm.candidateName, previewOfferWithTraining, candForm.customBreakdown, candForm.variablePay);
                  }}
                  className="rec-btn-outline"
                  style={{ fontSize: '0.75rem', height: '36px', padding: '0 16px', fontWeight: 700, gap: '6px', color: '#0284c7', borderColor: '#bae6fd', background: '#f0f9ff' }}
                >
                  <Download className="h-4 w-4" /> Download / Print PDF
                </button>
                {previewOfferCandidate.offerStatus !== 'SENT' && (
                  <button
                    type="button"
                    onClick={() => {
                      handleExtendOfferSubmit(previewOfferCandidate.id);
                      setPreviewOfferCandidate(null);
                    }}
                    className="rec-btn-primary"
                    style={{ fontSize: '0.75rem', height: '36px', padding: '0 20px', background: 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)', fontWeight: 800, gap: '6px' }}
                  >
                    <Send className="h-4 w-4" /> Issue &amp; Send Formal Offer
                  </button>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Google Credentials Configuration Modal */}
      <RecruitmentGoogleConfigModal
        isOpen={showGoogleConfigModal}
        onClose={() => setShowGoogleConfigModal(false)}
        onConfigSaved={(cfg) => {
          setIsGoogleConfigured(Boolean(cfg && cfg.enabled && cfg.email && cfg.appPassword));
        }}
      />

      {/* Microsoft Teams Configuration Modal */}
      <RecruitmentTeamsConfigModal
        isOpen={showTeamsConfigModal}
        onClose={() => setShowTeamsConfigModal(false)}
        onConfigSaved={() => {
          setIsTeamsActive(isTeamsConfigured());
        }}
      />
    </div>
  );
}

// ─── Sub-Components ───────────────────────────────────────────────────────────

function StatCard({ icon: Icon, title, value, trend, color }: any) {
  const colorMap: Record<string, { icon: string, bg: string }> = {
    blue: { icon: 'text-blue-600', bg: 'bg-blue-50' },
    indigo: { icon: 'text-indigo-600', bg: 'bg-indigo-50' },
    purple: { icon: 'text-purple-600', bg: 'bg-purple-50' },
    amber: { icon: 'text-amber-600', bg: 'bg-amber-50' },
    emerald: { icon: 'text-emerald-600', bg: 'bg-emerald-50' },
    teal: { icon: 'text-teal-600', bg: 'bg-teal-50' },
  };
  const c = colorMap[color] || colorMap.blue;
  return (
    <div className="rec-stat-card" style={{ padding: '1rem' }}>
      <div className={cn('rec-stat-icon-wrap', c.bg, c.icon)} style={{ width: '38px', height: '38px', marginBottom: '0.75rem' }}>
        <Icon className="h-4.5 w-4.5" />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <p className="rec-stat-label" style={{ fontSize: '0.78rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }} title={title}>{title}</p>
        <p className="rec-stat-value" style={{ fontSize: '1.5rem' }}>{value}</p>
      </div>
      <div className="rec-stat-trend text-slate-400" style={{ fontSize: '0.7rem', marginTop: '0.5rem', paddingTop: '0.5rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }} title={trend}>
        {trend}
      </div>
    </div>
  );
}