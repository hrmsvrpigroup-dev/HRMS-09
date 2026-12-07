import React, { useEffect, useState } from 'react'
import { payrollApi } from '../../api/payroll.api'
import { attendanceApi, AttendanceItem } from '../../api/attendance.api'
import {
  DollarSign, Users, TrendingUp, FileText,
  Edit3, CheckCircle, X, RefreshCw, Search,
  CreditCard, Building, Banknote, Shield, AlertCircle,
  PlusCircle, ThumbsUp, ThumbsDown, Zap, RotateCcw, Clock,
  Download, Eye, Printer, Calendar, Calculator, Check, Info, ChevronDown, ChevronUp
} from 'lucide-react'
import { VRPI_LOGO_DATA_URI } from '../../utils/offerLetterTemplate'

// ─── Types ──────────────────────────────────────────────────────────────────
interface EmployeeSalary {
  id: string
  employeeCode: string
  firstName: string
  lastName: string
  email: string
  status: string
  salaryGross: number
  employmentType: string
  joiningDate: string
  department: { name: string } | null
  designation: { title: string } | null
  payrollDetails: {
    salaryStructure: string | null
    basicSalary: number
    paymentType: string | null
    bankName: string | null
    accountNumber: string | null
    ifscCode: string | null
    panNumber: string | null
    uanNumber: string | null
    pfEnabled: boolean
    esiEnabled: boolean
  } | null
  payroll: Array<{
    month: number
    year: number
    basicSalary: number
    hra: number
    allowances: number
    deductions: number
    pf: number
    tax: number
    netSalary: number
    status: string
    paidAt: string | null
  }>
}

interface PayrollRecord {
  id: string
  month: number
  year: number
  basicSalary: number
  hra: number
  allowances: number
  deductions: number
  pf: number
  tax: number
  netSalary: number
  status: string
  paidAt: string | null
  employee: {
    employeeCode: string
    firstName: string
    lastName: string
    email: string
    department: { name: string } | null
    designation: { title: string } | null
  }
}

interface SalaryAdvance {
  id: string
  employeeId: string
  amount: number
  reason: string
  repaymentMonths: number
  monthlyDeduction: number
  amountRepaid: number
  status: string
  rejectionReason: string | null
  disbursedAt: string | null
  approvedAt: string | null
  notes: string | null
  createdAt: string
  employee: {
    employeeCode: string
    firstName: string
    lastName: string
    department: { name: string } | null
    designation: { title: string } | null
  }
}

interface AdvanceStats {
  totalAdvances: number
  totalAmount: number
  pending: number
  approved: number
  disbursed: number
  disbursedAmount: number
  outstandingBalance: number
  repaid: number
}

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
]

const currentYear = new Date().getFullYear()
const currentMonth = new Date().getMonth() + 1

// ─── Edit Salary Modal ───────────────────────────────────────────────────────
function EditSalaryModal({ emp, onClose, onSaved }: {
  emp: EmployeeSalary
  onClose: () => void
  onSaved: () => void
}) {
  const [form, setForm] = useState({
    salaryGross: String(emp.salaryGross || ''),
    salaryStructure: emp.payrollDetails?.salaryStructure || '',
    basicSalary: String(emp.payrollDetails?.basicSalary || emp.salaryGross || ''),
    paymentType: emp.payrollDetails?.paymentType || 'Bank Transfer',
    bankName: emp.payrollDetails?.bankName || '',
    accountNumber: emp.payrollDetails?.accountNumber || '',
    ifscCode: emp.payrollDetails?.ifscCode || '',
    panNumber: emp.payrollDetails?.panNumber || '',
    uanNumber: emp.payrollDetails?.uanNumber || '',
    pfEnabled: emp.payrollDetails?.pfEnabled ?? false,
    esiEnabled: emp.payrollDetails?.esiEnabled ?? false,
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value })
  }
  const handleToggle = (name: string) => {
    setForm({ ...form, [name]: !(form as any)[name] })
  }

  const handleSave = async () => {
    setSaving(true)
    setError('')
    try {
      await payrollApi.updateEmployeeSalary(emp.id, {
        salaryGross: Number(form.salaryGross),
        salaryStructure: form.salaryStructure,
        basicSalary: Number(form.basicSalary),
        paymentType: form.paymentType,
        bankName: form.bankName,
        accountNumber: form.accountNumber,
        ifscCode: form.ifscCode,
        panNumber: form.panNumber,
        uanNumber: form.uanNumber,
        pfEnabled: form.pfEnabled,
        esiEnabled: form.esiEnabled,
      })
      onSaved()
      onClose()
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to save changes')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="sal-overlay">
      <div className="sal-modal">
        <div className="sal-modal-header">
          <div>
            <h2>Edit Salary Details</h2>
            <p>{emp.firstName} {emp.lastName} · {emp.employeeCode}</p>
          </div>
          <button className="sal-close-btn" onClick={onClose}><X size={20} /></button>
        </div>

        {error && (
          <div className="sal-alert sal-alert-error">
            <AlertCircle size={16} /> {error}
          </div>
        )}

        <div className="sal-modal-body">
          {/* Compensation */}
          <div className="sal-section-label"><DollarSign size={14} /> Compensation</div>
          <div className="sal-form-grid">
            <div className="sal-field">
              <label>Gross Annual Salary (₹)</label>
              <input type="number" name="salaryGross" value={form.salaryGross} onChange={handleChange} placeholder="e.g. 600000" />
            </div>
            <div className="sal-field">
              <label>Basic Monthly Salary (₹)</label>
              <input type="number" name="basicSalary" value={form.basicSalary} onChange={handleChange} placeholder="e.g. 30000" />
            </div>
            <div className="sal-field">
              <label>Salary Structure</label>
              <select name="salaryStructure" value={form.salaryStructure} onChange={handleChange}>
                <option value="">-- Select Structure --</option>
                <option value="STANDARD">Standard</option>
                <option value="EXECUTIVE">Executive</option>
                <option value="CONTRACTUAL">Contractual</option>
                <option value="INTERN">Intern</option>
              </select>
            </div>
            <div className="sal-field">
              <label>Payment Method</label>
              <select name="paymentType" value={form.paymentType} onChange={handleChange}>
                <option value="Bank Transfer">Bank Transfer</option>
                <option value="Cash">Cash</option>
                <option value="Cheque">Cheque</option>
              </select>
            </div>
          </div>

          {/* Banking */}
          <div className="sal-section-label"><CreditCard size={14} /> Banking Details</div>
          <div className="sal-form-grid">
            <div className="sal-field">
              <label>Bank Name</label>
              <input type="text" name="bankName" value={form.bankName} onChange={handleChange} placeholder="e.g. HDFC Bank" />
            </div>
            <div className="sal-field">
              <label>Account Number</label>
              <input type="text" name="accountNumber" value={form.accountNumber} onChange={handleChange} placeholder="e.g. 1234567890" />
            </div>
            <div className="sal-field">
              <label>IFSC Code</label>
              <input type="text" name="ifscCode" value={form.ifscCode} onChange={handleChange} placeholder="e.g. HDFC0001234" />
            </div>
            <div className="sal-field">
              <label>PAN Number</label>
              <input type="text" name="panNumber" value={form.panNumber} onChange={handleChange} placeholder="e.g. ABCDE1234F" />
            </div>
            <div className="sal-field">
              <label>UAN Number</label>
              <input type="text" name="uanNumber" value={form.uanNumber} onChange={handleChange} placeholder="UAN (PF Account)" />
            </div>
          </div>

          {/* Statutory */}
          <div className="sal-section-label"><Shield size={14} /> Statutory Deductions</div>
          <div className="sal-toggle-row">
            <button
              type="button"
              className={`sal-toggle ${form.pfEnabled ? 'active' : ''}`}
              onClick={() => handleToggle('pfEnabled')}
            >
              <span className="sal-toggle-dot" />
              <span>PF Enabled (12% of Basic)</span>
            </button>
            <button
              type="button"
              className={`sal-toggle ${form.esiEnabled ? 'active' : ''}`}
              onClick={() => handleToggle('esiEnabled')}
            >
              <span className="sal-toggle-dot" />
              <span>ESI Enabled (0.75% of Gross)</span>
            </button>
          </div>
        </div>

        <div className="sal-modal-footer">
          <button className="sal-btn-cancel" onClick={onClose}>Cancel</button>
          <button className="sal-btn-save" onClick={handleSave} disabled={saving}>
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>
    </div>
  )
}

// ─── Number to Words INR Helper ──────────────────────────────────────────────
function formatINRWords(num: number): string {
  if (!num || isNaN(num) || num <= 0) return 'Zero Rupees Only'
  const a = ['', 'One ', 'Two ', 'Three ', 'Four ', 'Five ', 'Six ', 'Seven ', 'Eight ', 'Nine ', 'Ten ', 'Eleven ', 'Twelve ', 'Thirteen ', 'Fourteen ', 'Fifteen ', 'Sixteen ', 'Seventeen ', 'Eighteen ', 'Nineteen ']
  const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety']

  const n = ('000000000' + Math.floor(num)).substr(-9).match(/^(\d{2})(\d{2})(\d{2})(\d{1})(\d{2})$/)
  if (!n) return 'Rupees Only'
  let str = ''
  str += Number(n[1]) !== 0 ? (a[Number(n[1])] || b[Number(n[1][0])] + ' ' + a[Number(n[1][1])]) + 'Crore ' : ''
  str += Number(n[2]) !== 0 ? (a[Number(n[2])] || b[Number(n[2][0])] + ' ' + a[Number(n[2][1])]) + 'Lakh ' : ''
  str += Number(n[3]) !== 0 ? (a[Number(n[3])] || b[Number(n[3][0])] + ' ' + a[Number(n[3][1])]) + 'Thousand ' : ''
  str += Number(n[4]) !== 0 ? (a[Number(n[4])] || b[Number(n[4][0])] + ' ' + a[Number(n[4][1])]) + 'Hundred ' : ''
  str += Number(n[5]) !== 0 ? ((str !== '') ? 'and ' : '') + (a[Number(n[5])] || b[Number(n[5][0])] + ' ' + a[Number(n[5][1])]) + 'Rupees Only' : 'Rupees Only'
  return str.replace(/\s+/g, ' ').trim()
}

// ─── Payslip Preview Modal ───────────────────────────────────────────────────
function PayslipPreviewModal({
  employee,
  month,
  year,
  calcData,
  onClose,
  uploadedFile,
  autoPrint = false,
}: {
  employee: EmployeeSalary
  month: number
  year: number
  calcData: {
    daysInMonth: number
    workingDays: number
    grossSalary: number
    perDayIncome: number
    deductions: number
    netSalary: number
    payableDays: number
    lossOfPayDays: number
    basicSalary: number
    hra: number
    allowances: number
    pf: number
    tax: number
    rateBasis?: 'GROSS' | 'BASIC'
  }
  onClose: () => void
  uploadedFile: File | null
  autoPrint?: boolean
}) {
  const [viewMode, setViewMode] = useState<'statement' | 'pdf'>(uploadedFile ? 'pdf' : 'statement')
  const [pdfBlobUrl, setPdfBlobUrl] = useState<string | null>(null)

  // Editable Bank & UAN / PF State
  const [isEditingBankPf, setIsEditingBankPf] = useState(false)
  const [bankName, setBankName] = useState(employee.payrollDetails?.bankName || '')
  const [accountNumber, setAccountNumber] = useState(employee.payrollDetails?.accountNumber || '')
  const [uanNumber, setUanNumber] = useState(employee.payrollDetails?.uanNumber || '')
  const [savingBankPf, setSavingBankPf] = useState(false)
  const [bankPfSuccess, setBankPfSuccess] = useState('')
  const [bankPfError, setBankPfError] = useState('')

  useEffect(() => {
    setBankName(employee.payrollDetails?.bankName || '')
    setAccountNumber(employee.payrollDetails?.accountNumber || '')
    setUanNumber(employee.payrollDetails?.uanNumber || '')
  }, [employee.id, employee.payrollDetails?.bankName, employee.payrollDetails?.accountNumber, employee.payrollDetails?.uanNumber])

  const handleSaveBankPf = async () => {
    setSavingBankPf(true)
    setBankPfError('')
    try {
      await payrollApi.updateEmployeeSalary(employee.id, {
        bankName,
        accountNumber,
        uanNumber,
      })
      const details = (employee.payrollDetails || {}) as any
      details.bankName = bankName
      details.accountNumber = accountNumber
      details.uanNumber = uanNumber
      employee.payrollDetails = details
      setIsEditingBankPf(false)
      setBankPfSuccess('Updated & saved successfully!')
      setTimeout(() => setBankPfSuccess(''), 3500)
    } catch (err: any) {
      setBankPfError(err.response?.data?.message || 'Failed to update banking details')
    } finally {
      setSavingBankPf(false)
    }
  }

  // Editable Gross Salary & Deductions Breakdown (Matching Reference Image)
  const [isEditingBreakdown, setIsEditingBreakdown] = useState(false)
  const [isEditingDeductions, setIsEditingDeductions] = useState(false)
  const [dailyRateBasis, setDailyRateBasis] = useState<'GROSS' | 'BASIC'>(calcData.rateBasis || 'GROSS')
  const initialGross = calcData.grossSalary || (employee.salaryGross ? Math.round(employee.salaryGross / 12) : 50000)
  const initialBasic = calcData.basicSalary || Math.round(initialGross * 0.50)

  // Gross / Basic Particulars
  const [breakdownGross, setBreakdownGross] = useState<number>(initialGross)
  const [itemBasic, setItemBasic] = useState<number>(initialBasic)
  const [itemHra, setItemHra] = useState<number>(Math.round(initialGross * 0.18))
  const [itemLta, setItemLta] = useState<number>(Math.round(initialGross * 0.10))
  const [itemEmployerPf, setItemEmployerPf] = useState<number>(Math.round(initialGross * 0.12))
  const [itemInsurance, setItemInsurance] = useState<number>(Math.round(initialGross * 0.10))

  // Deductions Particulars
  const [itemPt, setItemPt] = useState<number>(200)
  const [itemDedEmployerPf, setItemDedEmployerPf] = useState<number>(Math.round(initialGross * 0.12))
  const [itemDedEmployeePf, setItemDedEmployeePf] = useState<number>(Math.round(initialGross * 0.12))
  const [itemDedInsurance, setItemDedInsurance] = useState<number>(Math.round(initialGross * 0.10))
  const [itemOtherDed, setItemOtherDed] = useState<number>(200)

  // Auto calculate all factors from a given amount and basis
  const autoCalculateBreakdown = (baseAmount: number, basis: 'GROSS' | 'BASIC' = dailyRateBasis) => {
    if (basis === 'GROSS') {
      setBreakdownGross(baseAmount)
      setItemBasic(Math.round(baseAmount * 0.50))
      setItemHra(Math.round(baseAmount * 0.18))
      setItemLta(Math.round(baseAmount * 0.10))
      const epf = Math.round(baseAmount * 0.12)
      setItemEmployerPf(epf)
      const ins = Math.round(baseAmount * 0.10)
      setItemInsurance(ins)

      setItemPt(200)
      setItemDedEmployerPf(0)
      setItemDedEmployeePf(epf)
      setItemDedInsurance(ins)
      setItemOtherDed(200)
    } else {
      // Basic Salary Basis: Calculations are derived using Basic Salary as the foundation
      setItemBasic(baseAmount)
      setBreakdownGross(baseAmount)
      setItemHra(Math.round(baseAmount * 0.18))
      setItemLta(Math.round(baseAmount * 0.10))
      setItemEmployerPf(Math.round(baseAmount * 0.12))
      setItemInsurance(Math.round(baseAmount * 0.10))

      const epf = Math.round(baseAmount * 0.12)
      setItemPt(200)
      setItemDedEmployerPf(0)
      setItemDedEmployeePf(epf)
      setItemDedInsurance(Math.round(baseAmount * 0.10))
      setItemOtherDed(200)
    }
  }

  // Update when calcData.grossSalary, basicSalary, rateBasis or employee changes
  useEffect(() => {
    const basis = calcData.rateBasis || 'GROSS'
    setDailyRateBasis(basis)
    const g = calcData.grossSalary || (employee.salaryGross ? Math.round(employee.salaryGross / 12) : 50000)
    const b = calcData.basicSalary || Math.round(g * 0.50)
    if (basis === 'BASIC') {
      autoCalculateBreakdown(b, 'BASIC')
    } else {
      autoCalculateBreakdown(g, 'GROSS')
    }
  }, [calcData.grossSalary, calcData.basicSalary, calcData.rateBasis, employee.id])

  // Editable Attendance & Loss of Pay State
  const [isEditingAttendance, setIsEditingAttendance] = useState(false)
  const [attDaysInMonth, setAttDaysInMonth] = useState<number>(calcData.daysInMonth || 30)
  const [attPayableDays, setAttPayableDays] = useState<number>(calcData.payableDays ?? ((calcData.daysInMonth || 30) - (calcData.lossOfPayDays || 0)))
  const [attLopDays, setAttLopDays] = useState<number>(calcData.lossOfPayDays || 0)
  const [attPerDayIncome, setAttPerDayIncome] = useState<number>(() => {
    const days = calcData.daysInMonth || 30
    const g = calcData.grossSalary || (employee.salaryGross ? Math.round(employee.salaryGross / 12) : 50000)
    const base = calcData.rateBasis === 'BASIC' ? (calcData.basicSalary || Math.round(g * 0.5)) : g
    return days > 0 ? Math.round((base / days) * 100) / 100 : (calcData.perDayIncome || 0)
  })

  // Gross Totals
  const totalParticularsMonthly = itemBasic + itemHra + itemLta + itemEmployerPf + itemInsurance
  const displayGrossMonthly = isEditingBreakdown ? totalParticularsMonthly : breakdownGross
  const displayGrossYearly = displayGrossMonthly * 12

  // Effective Base Amount for calculations and table display
  const effectiveBaseMonthly = dailyRateBasis === 'BASIC' ? itemBasic : displayGrossMonthly
  const effectiveBaseYearly = effectiveBaseMonthly * 12

  // Effective Base Salary for Daily Rate Factor (Gross Salary vs Basic Salary)
  const effectiveDailyRateBase = effectiveBaseMonthly

  useEffect(() => {
    const days = calcData.daysInMonth || 30
    const lop = calcData.lossOfPayDays || 0
    const payable = calcData.payableDays ?? (days - lop)
    const g = calcData.grossSalary || (employee.salaryGross ? Math.round(employee.salaryGross / 12) : 50000)
    const base = dailyRateBasis === 'BASIC' ? itemBasic : g
    setAttDaysInMonth(days)
    setAttPayableDays(payable)
    setAttLopDays(lop)
    if (days > 0 && base > 0) {
      setAttPerDayIncome(Math.round((base / days) * 100) / 100)
    } else {
      setAttPerDayIncome(calcData.perDayIncome || 0)
    }
  }, [calcData.daysInMonth, calcData.payableDays, calcData.lossOfPayDays, calcData.grossSalary, calcData.perDayIncome, employee.salaryGross, dailyRateBasis])

  // Auto-sync Per-Day Income whenever Gross/Basic Salary, Basis, or Days in Month change
  useEffect(() => {
    if (attDaysInMonth > 0 && effectiveDailyRateBase > 0) {
      setAttPerDayIncome(Math.round((effectiveDailyRateBase / attDaysInMonth) * 100) / 100)
    }
  }, [effectiveDailyRateBase, dailyRateBasis, attDaysInMonth])

  const handleRateBasisChange = (newBasis: 'GROSS' | 'BASIC') => {
    setDailyRateBasis(newBasis)
    if (newBasis === 'BASIC') {
      const b = (itemBasic > 0 && dailyRateBasis === 'BASIC') ? itemBasic : (calcData.basicSalary || Math.round(initialGross * 0.50))
      autoCalculateBreakdown(b, 'BASIC')
      if (attDaysInMonth > 0 && b > 0) {
        setAttPerDayIncome(Math.round((b / attDaysInMonth) * 100) / 100)
      }
    } else {
      const g = initialGross
      autoCalculateBreakdown(g, 'GROSS')
      if (attDaysInMonth > 0 && g > 0) {
        setAttPerDayIncome(Math.round((g / attDaysInMonth) * 100) / 100)
      }
    }
  }

  // Deductions Totals (Using interactive attLopDays)
  const lopDeductionAmount = attLopDays > 0 ? Math.round(attLopDays * attPerDayIncome) : 0
  const totalDeductionsMonthly = itemPt + itemDedEmployeePf + itemDedInsurance + itemOtherDed + lopDeductionAmount
  const totalDeductionsYearly = totalDeductionsMonthly * 12

  // Net Take-Home (In-Hand)
  const netTakeHomeMonthly = Math.max(0, effectiveBaseMonthly - totalDeductionsMonthly)
  const netTakeHomeYearly = Math.max(0, effectiveBaseYearly - totalDeductionsYearly)

  useEffect(() => {
    if (uploadedFile) {
      const url = URL.createObjectURL(uploadedFile)
      setPdfBlobUrl(url)
      return () => URL.revokeObjectURL(url)
    }
  }, [uploadedFile])

  const monthName = MONTHS[month - 1]

  const handlePrint = () => {
    setIsEditingBankPf(false)
    setIsEditingAttendance(false)
    setIsEditingBreakdown(false)
    setIsEditingDeductions(false)
    const prevTitle = document.title
    document.title = ''
    const restore = () => {
      document.title = prevTitle
      window.removeEventListener('afterprint', restore)
    }
    window.addEventListener('afterprint', restore)

    setTimeout(() => {
      window.print()
      setTimeout(restore, 1200)
    }, 80)
  }

  useEffect(() => {
    if (autoPrint) {
      const timer = setTimeout(() => {
        handlePrint()
      }, 350)
      return () => clearTimeout(timer)
    }
  }, [autoPrint])

  return (
    <div className="sal-overlay payslip-preview-overlay" style={{ zIndex: 1100 }}>
      <div className="sal-modal payslip-preview-modal" style={{ maxWidth: '820px', width: '95%', maxHeight: '92vh', display: 'flex', flexDirection: 'column' }}>
        
        {/* Preview Header */}
        <div className="sal-modal-header no-print" style={{ padding: '16px 24px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#f8fafc' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ width: '36px', height: '36px', borderRadius: '8px', background: 'linear-gradient(135deg, #3b82f6, #6366f1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>
              <Eye size={18} />
            </div>
            <div>
              <h2 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                Payslip Preview — {monthName} {year}
              </h2>
              <p style={{ margin: 0, fontSize: '0.78rem', color: '#64748b' }}>
                {employee.firstName} {employee.lastName} ({employee.employeeCode}) • {employee.department?.name || 'General Department'}
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            {uploadedFile && (
              <div style={{ display: 'flex', background: '#e2e8f0', borderRadius: '6px', padding: '2px' }}>
                <button
                  type="button"
                  onClick={() => setViewMode('statement')}
                  style={{
                    padding: '4px 10px',
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    border: 'none',
                    borderRadius: '4px',
                    cursor: 'pointer',
                    background: viewMode === 'statement' ? '#ffffff' : 'transparent',
                    color: viewMode === 'statement' ? '#1e293b' : '#64748b',
                    boxShadow: viewMode === 'statement' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                  }}
                >
                  System Breakdown
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('pdf')}
                  style={{
                    padding: '4px 10px',
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    border: 'none',
                    borderRadius: '4px',
                    cursor: 'pointer',
                    background: viewMode === 'pdf' ? '#ffffff' : 'transparent',
                    color: viewMode === 'pdf' ? '#1e293b' : '#64748b',
                    boxShadow: viewMode === 'pdf' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                  }}
                >
                  Uploaded PDF
                </button>
              </div>
            )}
            <button
              onClick={handlePrint}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 14px',
                background: '#ffffff',
                border: '1px solid #cbd5e1',
                borderRadius: '6px',
                fontSize: '0.8rem',
                fontWeight: 600,
                color: '#1e293b',
                cursor: 'pointer'
              }}
            >
              <Printer size={15} /> Print / Save
            </button>
            <button className="sal-close-btn" onClick={onClose}><X size={20} /></button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="sal-modal-body" style={{ padding: '20px 24px', overflowY: 'auto', flex: 1, background: '#f1f5f9' }}>
          
          {viewMode === 'pdf' && pdfBlobUrl ? (
            <div style={{ background: '#ffffff', borderRadius: '8px', overflow: 'hidden', height: '620px', border: '1px solid #cbd5e1' }}>
              <iframe src={pdfBlobUrl} title="Uploaded PDF Preview" width="100%" height="100%" style={{ border: 'none' }} />
            </div>
          ) : (
            <div className="payslip-preview-sheet" style={{ background: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '28px', maxWidth: '750px', margin: '0 auto', boxShadow: '0 4px 20px rgba(0,0,0,0.06)', color: '#0f172a' }}>
              
              {/* Company Banner */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2px solid #0f172a', paddingBottom: '16px', marginBottom: '20px', gap: '16px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                  <img
                    src="/logo.png"
                    alt="VR PI TECH SOLUTIONS LLP"
                    style={{ height: '48px', maxWidth: '140px', objectFit: 'contain' }}
                    onError={(e) => {
                      const target = e.currentTarget
                      if (target.src !== VRPI_LOGO_DATA_URI) target.src = VRPI_LOGO_DATA_URI
                    }}
                  />
                  <div>
                    <h1 style={{ fontSize: '1.25rem', fontWeight: 900, color: '#0f172a', margin: 0, letterSpacing: '0.5px' }}>
                      VR PI TECH SOLUTIONS LLP
                    </h1>
                    <p style={{ margin: '3px 0 0', fontSize: '0.78rem', color: '#475569', lineHeight: 1.4 }}>
                      8th Floor (B-Block), Meenakshi Tech Park, Phase-2, Gachibowli, Hyderabad, Telangana 500032, India
                    </p>
                    <p style={{ margin: '2px 0 0', fontSize: '0.72rem', color: '#64748b' }}>
                      Corporate HRMS Payroll Division • Registered LLP
                    </p>
                  </div>
                </div>
                <div style={{ textAlign: 'right', flexShrink: 0 }}>
                  <div style={{ display: 'inline-block', padding: '5px 14px', background: '#0f172a', color: '#ffffff', borderRadius: '4px', fontSize: '0.75rem', fontWeight: 800, letterSpacing: '1px', textTransform: 'uppercase' }}>
                    Payslip
                  </div>
                  <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#2563eb', marginTop: '6px' }}>
                    {monthName.toUpperCase()} {year}
                  </div>
                </div>
              </div>

              {/* Employee & Attendance Grid */}
              <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '6px', padding: '14px 18px', marginBottom: '20px', fontSize: '0.8rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', borderBottom: '1px solid #e2e8f0', paddingBottom: '6px' }}>
                  <span style={{ fontSize: '0.74rem', fontWeight: 800, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    Employee Particulars &amp; Banking
                  </span>
                  <div className="no-print" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    {bankPfSuccess && (
                      <span style={{ fontSize: '0.72rem', color: '#16a34a', fontWeight: 700 }}>
                        ✓ {bankPfSuccess}
                      </span>
                    )}
                    {bankPfError && (
                      <span style={{ fontSize: '0.72rem', color: '#dc2626', fontWeight: 700 }}>
                        ⚠️ {bankPfError}
                      </span>
                    )}
                    {!isEditingBankPf ? (
                      <button
                        type="button"
                        onClick={() => setIsEditingBankPf(true)}
                        style={{
                          background: '#eff6ff',
                          border: '1px solid #bfdbfe',
                          color: '#2563eb',
                          borderRadius: '4px',
                          padding: '2px 8px',
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px'
                        }}
                      >
                        ✏️ Edit Bank / PF
                      </button>
                    ) : (
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <button
                          type="button"
                          onClick={handleSaveBankPf}
                          disabled={savingBankPf}
                          style={{
                            background: '#16a34a',
                            border: 'none',
                            color: '#ffffff',
                            borderRadius: '4px',
                            padding: '3px 10px',
                            fontSize: '0.72rem',
                            fontWeight: 700,
                            cursor: 'pointer'
                          }}
                        >
                          {savingBankPf ? 'Saving...' : '✓ Save'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setBankName(employee.payrollDetails?.bankName || '')
                            setAccountNumber(employee.payrollDetails?.accountNumber || '')
                            setUanNumber(employee.payrollDetails?.uanNumber || '')
                            setIsEditingBankPf(false)
                          }}
                          style={{
                            background: '#f1f5f9',
                            border: '1px solid #cbd5e1',
                            color: '#475569',
                            borderRadius: '4px',
                            padding: '3px 8px',
                            fontSize: '0.72rem',
                            fontWeight: 700,
                            cursor: 'pointer'
                          }}
                        >
                          Cancel
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '10px 20px' }}>
                  <div><strong style={{ color: '#475569' }}>Employee Name:</strong> <span style={{ fontWeight: 700, color: '#0f172a' }}>{employee.firstName} {employee.lastName}</span></div>
                  <div><strong style={{ color: '#475569' }}>Employee ID:</strong> <span style={{ fontWeight: 700, color: '#0f172a' }}>{employee.employeeCode}</span></div>
                  <div><strong style={{ color: '#475569' }}>Department:</strong> <span>{employee.department?.name || 'General'}</span></div>
                  <div><strong style={{ color: '#475569' }}>Designation:</strong> <span>{employee.designation?.title || 'Employee'}</span></div>
                  <div><strong style={{ color: '#475569' }}>Date of Joining:</strong> <span>{employee.joiningDate ? new Date(employee.joiningDate).toLocaleDateString('en-IN') : '—'}</span></div>
                  <div><strong style={{ color: '#475569' }}>PAN Number:</strong> <span style={{ fontFamily: 'monospace' }}>{employee.payrollDetails?.panNumber || '—'}</span></div>

                  {/* Bank Name & A/C */}
                  <div>
                    <strong style={{ color: '#475569' }}>Bank Name &amp; A/C:</strong>{' '}
                    {isEditingBankPf ? (
                      <div style={{ display: 'flex', gap: '6px', marginTop: '4px' }}>
                        <input
                          type="text"
                          value={bankName}
                          onChange={(e) => setBankName(e.target.value)}
                          placeholder="Bank Name"
                          style={{
                            padding: '4px 6px',
                            fontSize: '0.75rem',
                            border: '1px solid #93c5fd',
                            borderRadius: '4px',
                            flex: 1,
                            background: '#ffffff'
                          }}
                        />
                        <input
                          type="text"
                          value={accountNumber}
                          onChange={(e) => setAccountNumber(e.target.value)}
                          placeholder="Account No"
                          style={{
                            padding: '4px 6px',
                            fontSize: '0.75rem',
                            border: '1px solid #93c5fd',
                            borderRadius: '4px',
                            flex: 1,
                            background: '#ffffff'
                          }}
                        />
                      </div>
                    ) : (
                      <span>{bankName ? `${bankName} (•••${(accountNumber || '').slice(-4)})` : 'Direct Transfer'}</span>
                    )}
                  </div>

                  {/* UAN / PF Number */}
                  <div>
                    <strong style={{ color: '#475569' }}>UAN / PF Number:</strong>{' '}
                    {isEditingBankPf ? (
                      <div style={{ marginTop: '4px' }}>
                        <input
                          type="text"
                          value={uanNumber}
                          onChange={(e) => setUanNumber(e.target.value)}
                          placeholder="UAN / PF Number"
                          style={{
                            padding: '4px 6px',
                            fontSize: '0.75rem',
                            border: '1px solid #93c5fd',
                            borderRadius: '4px',
                            width: '100%',
                            background: '#ffffff',
                            fontFamily: 'monospace'
                          }}
                        />
                      </div>
                    ) : (
                      <span style={{ fontFamily: 'monospace' }}>{uanNumber || '—'}</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Attendance Bar Header with In-Place Edit & Basis Switch Button */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', flexWrap: 'wrap', gap: '8px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '0.74rem', fontWeight: 800, color: '#1e40af', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    Attendance &amp; Daily Rate Factors
                  </span>

                  {/* Switch button: Gross salary to Basic salary */}
                  <div className="no-print" style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    background: '#e0e7ff',
                    borderRadius: '20px',
                    padding: '2px',
                    border: '1px solid #bfdbfe',
                    boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.05)'
                  }}>
                    <button
                      type="button"
                      onClick={() => handleRateBasisChange('GROSS')}
                      style={{
                        padding: '3px 10px',
                        borderRadius: '16px',
                        border: 'none',
                        cursor: 'pointer',
                        background: dailyRateBasis === 'GROSS' ? '#2563eb' : 'transparent',
                        color: dailyRateBasis === 'GROSS' ? '#ffffff' : '#3b82f6',
                        fontWeight: 700,
                        fontSize: '0.7rem',
                        transition: 'all 0.15s ease',
                        boxShadow: dailyRateBasis === 'GROSS' ? '0 1px 4px rgba(37,99,235,0.35)' : 'none',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px'
                      }}
                      title="Calculate Daily Rate & LOP using Gross Salary"
                    >
                      {dailyRateBasis === 'GROSS' && <span style={{ width: '5px', height: '5px', borderRadius: '50%', background: '#ffffff', display: 'inline-block' }} />}
                      Gross Salary
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRateBasisChange('BASIC')}
                      style={{
                        padding: '3px 10px',
                        borderRadius: '16px',
                        border: 'none',
                        cursor: 'pointer',
                        background: dailyRateBasis === 'BASIC' ? '#2563eb' : 'transparent',
                        color: dailyRateBasis === 'BASIC' ? '#ffffff' : '#3b82f6',
                        fontWeight: 700,
                        fontSize: '0.7rem',
                        transition: 'all 0.15s ease',
                        boxShadow: dailyRateBasis === 'BASIC' ? '0 1px 4px rgba(37,99,235,0.35)' : 'none',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px'
                      }}
                      title="Calculate Daily Rate & LOP using Basic Salary"
                    >
                      {dailyRateBasis === 'BASIC' && <span style={{ width: '5px', height: '5px', borderRadius: '50%', background: '#ffffff', display: 'inline-block' }} />}
                      Basic Salary
                    </button>
                  </div>
                </div>

                <div className="no-print" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  {isEditingAttendance && (
                    <button
                      type="button"
                      onClick={() => {
                        if (attDaysInMonth > 0 && effectiveDailyRateBase > 0) {
                          setAttPerDayIncome(Math.round((effectiveDailyRateBase / attDaysInMonth) * 100) / 100)
                        }
                      }}
                      style={{
                        background: '#eff6ff',
                        border: '1px solid #93c5fd',
                        color: '#1e40af',
                        borderRadius: '4px',
                        padding: '2px 8px',
                        fontSize: '0.7rem',
                        fontWeight: 700,
                        cursor: 'pointer'
                      }}
                      title={`Auto calculate: ${dailyRateBasis === 'GROSS' ? 'Gross' : 'Basic'} Salary ÷ Total Days in Month`}
                    >
                      ↺ {dailyRateBasis === 'GROSS' ? 'Gross' : 'Basic'} ÷ {attDaysInMonth} days
                    </button>
                  )}
                  {!isEditingAttendance ? (
                    <button
                      type="button"
                      onClick={() => setIsEditingAttendance(true)}
                      style={{
                        background: '#eff6ff',
                        border: '1px solid #bfdbfe',
                        color: '#2563eb',
                        borderRadius: '4px',
                        padding: '2px 8px',
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px'
                      }}
                    >
                      ✏️ Edit Attendance
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setIsEditingAttendance(false)}
                      style={{
                        background: '#16a34a',
                        border: 'none',
                        color: '#ffffff',
                        borderRadius: '4px',
                        padding: '3px 10px',
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        cursor: 'pointer'
                      }}
                    >
                      ✓ Done Editing
                    </button>
                  )}
                </div>
              </div>

              {/* Attendance Bar */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '10px', background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '6px', padding: '10px 16px', marginBottom: '20px', textAlign: 'center' }}>
                <div>
                  <div style={{ fontSize: '0.7rem', color: '#1e40af', textTransform: 'uppercase', fontWeight: 700 }}>Total Days in Month</div>
                  {isEditingAttendance ? (
                    <input
                      type="number"
                      value={attDaysInMonth}
                      onChange={(e) => {
                        const val = Math.max(1, Number(e.target.value) || 0)
                        setAttDaysInMonth(val)
                        setAttPayableDays(Math.max(0, val - attLopDays))
                        if (val > 0 && effectiveDailyRateBase > 0) {
                          setAttPerDayIncome(Math.round((effectiveDailyRateBase / val) * 100) / 100)
                        }
                      }}
                      style={{ width: '80%', padding: '2px 6px', fontSize: '1rem', fontWeight: 800, textAlign: 'center', border: '1px solid #93c5fd', borderRadius: '4px', color: '#1e3a8a', marginTop: '2px', background: '#ffffff' }}
                    />
                  ) : (
                    <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#1e3a8a' }}>{attDaysInMonth}</div>
                  )}
                </div>
                <div>
                  <div style={{ fontSize: '0.7rem', color: '#1e40af', textTransform: 'uppercase', fontWeight: 700 }}>Payable Days</div>
                  {isEditingAttendance ? (
                    <input
                      type="number"
                      value={attPayableDays}
                      onChange={(e) => {
                        const val = Math.max(0, Number(e.target.value) || 0)
                        setAttPayableDays(val)
                        setAttLopDays(Math.max(0, attDaysInMonth - val))
                      }}
                      style={{ width: '80%', padding: '2px 6px', fontSize: '1rem', fontWeight: 800, textAlign: 'center', border: '1px solid #93c5fd', borderRadius: '4px', color: '#16a34a', marginTop: '2px', background: '#ffffff' }}
                    />
                  ) : (
                    <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#16a34a' }}>{attPayableDays}</div>
                  )}
                </div>
                <div>
                  <div style={{ fontSize: '0.7rem', color: '#1e40af', textTransform: 'uppercase', fontWeight: 700 }}>Loss of Pay Days</div>
                  {isEditingAttendance ? (
                    <input
                      type="number"
                      min="0"
                      value={attLopDays}
                      onChange={(e) => {
                        const val = Math.max(0, Number(e.target.value) || 0)
                        setAttLopDays(val)
                        setAttPayableDays(Math.max(0, attDaysInMonth - val))
                      }}
                      style={{ width: '80%', padding: '2px 6px', fontSize: '1rem', fontWeight: 800, textAlign: 'center', border: '1.5px solid #ef4444', borderRadius: '4px', color: attLopDays > 0 ? '#dc2626' : '#64748b', marginTop: '2px', background: '#ffffff' }}
                    />
                  ) : (
                    <div style={{ fontSize: '1.1rem', fontWeight: 800, color: attLopDays > 0 ? '#dc2626' : '#64748b' }}>{attLopDays}</div>
                  )}
                </div>
                <div>
                  <div style={{ fontSize: '0.7rem', color: '#1e40af', textTransform: 'uppercase', fontWeight: 700 }}>Per-Day Income</div>
                  {isEditingAttendance ? (
                    <input
                      type="number"
                      step="0.01"
                      value={attPerDayIncome}
                      onChange={(e) => setAttPerDayIncome(Math.max(0, Number(e.target.value) || 0))}
                      style={{ width: '85%', padding: '2px 6px', fontSize: '0.95rem', fontWeight: 800, textAlign: 'center', border: '1px solid #93c5fd', borderRadius: '4px', color: '#0f172a', marginTop: '2px', background: '#ffffff' }}
                    />
                  ) : (
                    <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0f172a' }}>₹{attPerDayIncome.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
                  )}
                  <div style={{ fontSize: '0.62rem', color: '#64748b', marginTop: '2px', fontWeight: 600 }}>
                    {dailyRateBasis === 'GROSS' ? 'Gross' : 'Basic'} (₹{effectiveDailyRateBase.toLocaleString('en-IN')}) ÷ {attDaysInMonth} days
                  </div>
                </div>
              </div>

              {/* Table Action Bar (Edit / Auto-Calculate / Done) */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                <span style={{ fontSize: '0.78rem', fontWeight: 800, color: '#0f172a', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  Salary Particulars &amp; Statutory Deductions
                </span>
                <div className="no-print" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  {!isEditingBreakdown ? (
                    <button
                      type="button"
                      onClick={() => setIsEditingBreakdown(true)}
                      style={{
                        background: '#eff6ff',
                        border: '1px solid #bfdbfe',
                        color: '#2563eb',
                        borderRadius: '4px',
                        padding: '4px 10px',
                        fontSize: '0.74rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px'
                      }}
                    >
                      ✏️ Edit Breakdown
                    </button>
                  ) : (
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <button
                        type="button"
                        onClick={() => autoCalculateBreakdown(dailyRateBasis === 'BASIC' ? itemBasic : breakdownGross, dailyRateBasis)}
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
                      >
                        ↺ Auto-Calculate ({dailyRateBasis === 'BASIC' ? 'Basic' : 'Gross'} Basis)
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsEditingBreakdown(false)}
                        style={{
                          background: '#16a34a',
                          border: 'none',
                          color: '#ffffff',
                          borderRadius: '4px',
                          padding: '4px 12px',
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          cursor: 'pointer'
                        }}
                      >
                        ✓ Done Editing
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Exact Reference Table (Gross / Basic Salary Calculations & Deductions) */}
              <table style={{ width: '100%', tableLayout: 'fixed', borderCollapse: 'collapse', border: '1.5px solid #000000', marginBottom: '20px', fontFamily: 'Arial, sans-serif', boxSizing: 'border-box' }}>
                <colgroup>
                  <col style={{ width: '50%' }} />
                  <col style={{ width: '25%' }} />
                  <col style={{ width: '25%' }} />
                </colgroup>
                <thead>
                  <tr style={{ background: '#009a49', color: '#ffffff', textAlign: 'center', fontWeight: 'bold' }}>
                    <th colSpan={3} style={{ padding: '8px 12px', fontSize: '0.88rem', letterSpacing: '0.5px', textTransform: 'uppercase', border: '1.5px solid #000000', boxSizing: 'border-box' }}>
                      {dailyRateBasis === 'BASIC' ? 'BASIC SALARY CALCULATIONS' : 'GROSS SALARY CALCULATIONS'}
                    </th>
                  </tr>
                  <tr style={{ background: '#ffff00', color: '#000000', fontWeight: 'bold', fontSize: '0.82rem' }}>
                    <th style={{ padding: '6px 12px', textAlign: 'left', border: '1px solid #000000', width: '50%', boxSizing: 'border-box' }}>Particulars</th>
                    <th style={{ padding: '6px 12px', textAlign: 'right', border: '1px solid #000000', width: '25%', boxSizing: 'border-box' }}>Monthly</th>
                    <th style={{ padding: '6px 12px', textAlign: 'right', border: '1px solid #000000', width: '25%', boxSizing: 'border-box' }}>Yearly</th>
                  </tr>
                </thead>
                <tbody style={{ fontSize: '0.82rem' }}>
                  {/* Gross / Basic Primary Row (Highlighted Light Green) */}
                  <tr style={{ background: '#9bd770', fontWeight: 'bold' }}>
                    <td style={{ padding: '6px 12px', border: '1px solid #000000' }}>
                      {dailyRateBasis === 'BASIC' ? 'Basic Salary' : 'Gross'}
                    </td>
                    <td style={{ padding: '4px 12px', textAlign: 'right', border: '1px solid #000000' }}>
                      {isEditingBreakdown ? (
                        <input
                          type="number"
                          value={dailyRateBasis === 'BASIC' ? itemBasic : breakdownGross}
                          onChange={(e) => {
                            const val = Number(e.target.value) || 0
                            autoCalculateBreakdown(val, dailyRateBasis)
                          }}
                          style={{ width: '110px', textAlign: 'right', padding: '2px 4px', fontWeight: 'bold', border: '1px solid #16a34a', borderRadius: '3px' }}
                        />
                      ) : (
                        effectiveBaseMonthly.toLocaleString('en-IN')
                      )}
                    </td>
                    <td style={{ padding: '6px 12px', textAlign: 'right', border: '1px solid #000000' }}>
                      {effectiveBaseYearly.toLocaleString('en-IN')}
                    </td>
                  </tr>

                  {/* Basic Sub-Row (Only shown when in Gross mode, as Basic is already the primary row in Basic mode) */}
                  {dailyRateBasis === 'GROSS' && (
                    <tr>
                      <td style={{ padding: '6px 12px', border: '1px solid #000000' }}>Basic</td>
                      <td style={{ padding: '4px 12px', textAlign: 'right', border: '1px solid #000000' }}>
                        {isEditingBreakdown ? (
                          <input
                            type="number"
                            value={itemBasic}
                            onChange={(e) => setItemBasic(Number(e.target.value) || 0)}
                            style={{ width: '110px', textAlign: 'right', padding: '2px 4px', border: '1px solid #93c5fd', borderRadius: '3px' }}
                          />
                        ) : (
                          itemBasic.toLocaleString('en-IN')
                        )}
                      </td>
                      <td style={{ padding: '6px 12px', textAlign: 'right', border: '1px solid #000000' }}>
                        {(itemBasic * 12).toLocaleString('en-IN')}
                      </td>
                    </tr>
                  )}

                  {/* House Rent Allowance (HRA) */}
                  <tr>
                    <td style={{ padding: '6px 12px', border: '1px solid #000000' }}>House Rent Allowance (HRA)</td>
                    <td style={{ padding: '4px 12px', textAlign: 'right', border: '1px solid #000000' }}>
                      {isEditingBreakdown ? (
                        <input
                          type="number"
                          value={itemHra}
                          onChange={(e) => setItemHra(Number(e.target.value) || 0)}
                          style={{ width: '110px', textAlign: 'right', padding: '2px 4px', border: '1px solid #93c5fd', borderRadius: '3px' }}
                        />
                      ) : (
                        itemHra.toLocaleString('en-IN')
                      )}
                    </td>
                    <td style={{ padding: '6px 12px', textAlign: 'right', border: '1px solid #000000' }}>
                      {(itemHra * 12).toLocaleString('en-IN')}
                    </td>
                  </tr>

                  {/* LTA */}
                  <tr>
                    <td style={{ padding: '6px 12px', border: '1px solid #000000' }}>LTA</td>
                    <td style={{ padding: '4px 12px', textAlign: 'right', border: '1px solid #000000' }}>
                      {isEditingBreakdown ? (
                        <input
                          type="number"
                          value={itemLta}
                          onChange={(e) => setItemLta(Number(e.target.value) || 0)}
                          style={{ width: '110px', textAlign: 'right', padding: '2px 4px', border: '1px solid #93c5fd', borderRadius: '3px' }}
                        />
                      ) : (
                        itemLta.toLocaleString('en-IN')
                      )}
                    </td>
                    <td style={{ padding: '6px 12px', textAlign: 'right', border: '1px solid #000000' }}>
                      {(itemLta * 12).toLocaleString('en-IN')}
                    </td>
                  </tr>

                  {/* EPF */}
                  <tr>
                    <td style={{ padding: '6px 12px', border: '1px solid #000000' }}>EPF</td>
                    <td style={{ padding: '4px 12px', textAlign: 'right', border: '1px solid #000000' }}>
                      {isEditingBreakdown ? (
                        <input
                          type="number"
                          value={itemEmployerPf}
                          onChange={(e) => {
                            const val = Number(e.target.value) || 0
                            setItemEmployerPf(val)
                            setItemDedEmployeePf(val)
                          }}
                          style={{ width: '110px', textAlign: 'right', padding: '2px 4px', border: '1px solid #93c5fd', borderRadius: '3px' }}
                        />
                      ) : (
                        itemEmployerPf.toLocaleString('en-IN')
                      )}
                    </td>
                    <td style={{ padding: '6px 12px', textAlign: 'right', border: '1px solid #000000' }}>
                      {(itemEmployerPf * 12).toLocaleString('en-IN')}
                    </td>
                  </tr>

                  {/* Insurance */}
                  <tr>
                    <td style={{ padding: '6px 12px', border: '1px solid #000000' }}>Insurance</td>
                    <td style={{ padding: '4px 12px', textAlign: 'right', border: '1px solid #000000' }}>
                      {isEditingBreakdown ? (
                        <input
                          type="number"
                          value={itemInsurance}
                          onChange={(e) => {
                            const val = Number(e.target.value) || 0
                            setItemInsurance(val)
                            setItemDedInsurance(val)
                          }}
                          style={{ width: '110px', textAlign: 'right', padding: '2px 4px', border: '1px solid #93c5fd', borderRadius: '3px' }}
                        />
                      ) : (
                        itemInsurance.toLocaleString('en-IN')
                      )}
                    </td>
                    <td style={{ padding: '6px 12px', textAlign: 'right', border: '1px solid #000000' }}>
                      {(itemInsurance * 12).toLocaleString('en-IN')}
                    </td>
                  </tr>

                  {/* Total Amount */}
                  <tr style={{ fontWeight: 'bold' }}>
                    <td style={{ padding: '6px 12px', border: '1px solid #000000' }}>
                      {dailyRateBasis === 'BASIC' ? 'Total Amount (Basic Basis)' : 'Total Amount (CTC)'}
                    </td>
                    <td style={{ padding: '6px 12px', textAlign: 'right', border: '1px solid #000000' }}>
                      {effectiveBaseMonthly.toLocaleString('en-IN')}
                    </td>
                    <td style={{ padding: '6px 12px', textAlign: 'right', border: '1px solid #000000' }}>
                      {effectiveBaseYearly.toLocaleString('en-IN')}
                    </td>
                  </tr>

                  {/* Section 2: DEDUCTIONS Header with Edit Button */}
                  <tr style={{ background: '#009a49', color: '#ffffff', textAlign: 'center', fontWeight: 'bold' }}>
                    <td colSpan={3} style={{ padding: '6px 12px', fontSize: '0.88rem', letterSpacing: '0.5px', textTransform: 'uppercase', border: '1.5px solid #000000', boxSizing: 'border-box' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div style={{ width: '80px' }} className="no-print"></div>
                        <span style={{ flex: 1, textAlign: 'center', fontWeight: 'bold', fontSize: '0.88rem' }}>
                          DEDUCTIONS
                        </span>
                        <div className="no-print" style={{ width: '80px', display: 'flex', justifyContent: 'flex-end', alignItems: 'center' }}>
                          {!isEditingDeductions ? (
                            <button
                              type="button"
                              onClick={() => setIsEditingDeductions(true)}
                              style={{
                                background: '#ffffff',
                                border: '1px solid #15803d',
                                color: '#166534',
                                borderRadius: '4px',
                                padding: '3px 8px',
                                fontSize: '0.72rem',
                                fontWeight: 800,
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '3px',
                                boxShadow: '0 1px 2px rgba(0,0,0,0.1)'
                              }}
                            >
                              ✏️ Edit
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setIsEditingDeductions(false)}
                              style={{
                                background: '#dcfce7',
                                border: '1px solid #86efac',
                                color: '#14532d',
                                borderRadius: '4px',
                                padding: '3px 8px',
                                fontSize: '0.72rem',
                                fontWeight: 800,
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '3px',
                                boxShadow: '0 1px 2px rgba(0,0,0,0.1)'
                              }}
                            >
                              ✓ Done
                            </button>
                          )}
                        </div>
                      </div>
                    </td>
                  </tr>

                  {/* Professional Tax */}
                  <tr>
                    <td style={{ padding: '6px 12px', border: '1px solid #000000' }}>Professional Tax</td>
                    <td style={{ padding: '4px 12px', textAlign: 'right', border: '1px solid #000000' }}>
                      {(isEditingBreakdown || isEditingDeductions) ? (
                        <input
                          type="number"
                          value={itemPt}
                          onChange={(e) => setItemPt(Number(e.target.value) || 0)}
                          style={{ width: '110px', textAlign: 'right', padding: '2px 4px', border: '1px solid #fca5a5', borderRadius: '3px' }}
                        />
                      ) : (
                        itemPt.toLocaleString('en-IN')
                      )}
                    </td>
                    <td style={{ padding: '6px 12px', textAlign: 'right', border: '1px solid #000000' }}>
                      {(itemPt * 12).toLocaleString('en-IN')}
                    </td>
                  </tr>

                  {/* EPF (Deductions: Basic Salary * 12%) */}
                  <tr>
                    <td style={{ padding: '6px 12px', border: '1px solid #000000' }}>EPF</td>
                    <td style={{ padding: '4px 12px', textAlign: 'right', border: '1px solid #000000' }}>
                      {(isEditingBreakdown || isEditingDeductions) ? (
                        <input
                          type="number"
                          value={itemDedEmployeePf}
                          onChange={(e) => {
                            const val = Number(e.target.value) || 0
                            setItemDedEmployeePf(val)
                            setItemDedEmployerPf(0)
                          }}
                          style={{ width: '110px', textAlign: 'right', padding: '2px 4px', border: '1px solid #fca5a5', borderRadius: '3px' }}
                        />
                      ) : (
                        itemDedEmployeePf.toLocaleString('en-IN')
                      )}
                    </td>
                    <td style={{ padding: '6px 12px', textAlign: 'right', border: '1px solid #000000' }}>
                      {(itemDedEmployeePf * 12).toLocaleString('en-IN')}
                    </td>
                  </tr>

                  {/* Insurance (Deductions) */}
                  <tr>
                    <td style={{ padding: '6px 12px', border: '1px solid #000000' }}>Insurance</td>
                    <td style={{ padding: '4px 12px', textAlign: 'right', border: '1px solid #000000' }}>
                      {(isEditingBreakdown || isEditingDeductions) ? (
                        <input
                          type="number"
                          value={itemDedInsurance}
                          onChange={(e) => {
                            const val = Number(e.target.value) || 0
                            setItemDedInsurance(val)
                          }}
                          style={{ width: '110px', textAlign: 'right', padding: '2px 4px', border: '1px solid #fca5a5', borderRadius: '3px' }}
                        />
                      ) : (
                        itemDedInsurance.toLocaleString('en-IN')
                      )}
                    </td>
                    <td style={{ padding: '6px 12px', textAlign: 'right', border: '1px solid #000000' }}>
                      {(itemDedInsurance * 12).toLocaleString('en-IN')}
                    </td>
                  </tr>

                  {/* Other Deductions */}
                  <tr>
                    <td style={{ padding: '6px 12px', border: '1px solid #000000' }}>Other Deductions</td>
                    <td style={{ padding: '4px 12px', textAlign: 'right', border: '1px solid #000000' }}>
                      {(isEditingBreakdown || isEditingDeductions) ? (
                        <input
                          type="number"
                          value={itemOtherDed}
                          onChange={(e) => setItemOtherDed(Number(e.target.value) || 0)}
                          style={{ width: '110px', textAlign: 'right', padding: '2px 4px', border: '1px solid #fca5a5', borderRadius: '3px' }}
                        />
                      ) : (
                        itemOtherDed.toLocaleString('en-IN')
                      )}
                    </td>
                    <td style={{ padding: '6px 12px', textAlign: 'right', border: '1px solid #000000' }}>
                      {(itemOtherDed * 12).toLocaleString('en-IN')}
                    </td>
                  </tr>

                  {/* Loss of Pay Row (if applicable) */}
                  {lopDeductionAmount > 0 && (
                    <tr>
                      <td style={{ padding: '6px 12px', border: '1px solid #000000', color: '#dc2626' }}>
                        Loss of Pay ({attLopDays} days)
                      </td>
                      <td style={{ padding: '6px 12px', textAlign: 'right', border: '1px solid #000000', color: '#dc2626' }}>
                        {lopDeductionAmount.toLocaleString('en-IN')}
                      </td>
                      <td style={{ padding: '6px 12px', textAlign: 'right', border: '1px solid #000000', color: '#dc2626' }}>
                        {(lopDeductionAmount * 12).toLocaleString('en-IN')}
                      </td>
                    </tr>
                  )}

                  {/* Total Deductions */}
                  <tr style={{ fontWeight: 'bold' }}>
                    <td style={{ padding: '6px 12px', border: '1px solid #000000' }}>Total Deductions</td>
                    <td style={{ padding: '6px 12px', textAlign: 'right', border: '1px solid #000000' }}>
                      {totalDeductionsMonthly.toLocaleString('en-IN')}
                    </td>
                    <td style={{ padding: '6px 12px', textAlign: 'right', border: '1px solid #000000' }}>
                      {totalDeductionsYearly.toLocaleString('en-IN')}
                    </td>
                  </tr>

                  {/* Net Take-Home Salary (In-Hand) */}
                  <tr style={{ background: '#e0f2fe', fontWeight: 'bold', fontSize: '0.9rem' }}>
                    <td style={{ padding: '8px 12px', border: '1.5px solid #000000', color: '#0f172a' }}>Net Take-Home Salary (In-Hand)</td>
                    <td style={{ padding: '8px 12px', textAlign: 'right', border: '1.5px solid #000000', color: '#0f172a' }}>
                      ₹{netTakeHomeMonthly.toLocaleString('en-IN')}
                    </td>
                    <td style={{ padding: '8px 12px', textAlign: 'right', border: '1.5px solid #000000', color: '#0f172a' }}>
                      ₹{netTakeHomeYearly.toLocaleString('en-IN')}
                    </td>
                  </tr>
                </tbody>
              </table>

              {/* Net Payable Banner */}
              <div style={{ background: 'linear-gradient(135deg, #f0fdf4, #dcfce7)', border: '1.5px solid #86efac', borderRadius: '8px', padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <div>
                  <div style={{ fontSize: '0.75rem', fontWeight: 800, color: '#166534', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    Net Disbursed Salary for the Month
                  </div>
                  <div style={{ fontSize: '0.82rem', color: '#15803d', fontStyle: 'italic', marginTop: '4px' }}>
                    ({formatINRWords(netTakeHomeMonthly)})
                  </div>
                </div>
                <div style={{ fontSize: '1.7rem', fontWeight: 900, color: '#14532d' }}>
                  ₹{netTakeHomeMonthly.toLocaleString('en-IN')}
                </div>
              </div>

              {/* Professional Computer-Generated Payslip Note */}
              <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: '14px', fontSize: '0.74rem', color: '#475569', lineHeight: 1.6 }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', marginBottom: '4px' }}>
                  <span style={{ color: '#2563eb', fontWeight: 800 }}>•</span>
                  <span><strong>Note:</strong> This is a computer-generated payslip from VR PI TECH SOLUTIONS HRMS and does not require any physical signature or company seal.</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
                  <span style={{ color: '#2563eb', fontWeight: 800 }}>•</span>
                  <span><strong>Confidentiality:</strong> The information contained in this document is strictly confidential between the employee and the organization. Any discrepancies should be notified to the HR &amp; Payroll Department within 7 business days.</span>
                </div>
              </div>

            </div>
          )}

        </div>

        {/* Modal Footer */}
        <div className="sal-modal-footer no-print" style={{ padding: '12px 24px', background: '#f8fafc', borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
          <button className="sal-btn-cancel" onClick={onClose} style={{ padding: '8px 20px', fontSize: '0.82rem' }}>
            Close Preview
          </button>
        </div>

      </div>
    </div>
  )
}

// ─── Upload & Generate Payslip Modal ─────────────────────────────────────────
function UploadPayslipModal({ employees, onClose, onSaved }: {
  employees: EmployeeSalary[]
  onClose: () => void
  onSaved: () => void
}) {
  const [employeeId, setEmployeeId] = useState('')
  const [empSearch, setEmpSearch] = useState('')
  const [month, setMonth] = useState(currentMonth)
  const [year, setYear] = useState(currentYear)
  const [netSalary, setNetSalary] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [autoDetect, setAutoDetect] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const [successMsg, setSuccessMsg] = useState('')

  // Real-Time Attendance Analysis State
  const [attendanceLoading, setAttendanceLoading] = useState(false)
  const [serverAnalysis, setServerAnalysis] = useState<any>(null)
  const [dayOverrides, setDayOverrides] = useState<Record<number, string>>({})
  const [calcMethod, setCalcMethod] = useState<'calendar_days' | 'working_days' | 'custom'>('calendar_days')
  const [drawerRateBasis, setDrawerRateBasis] = useState<'GROSS' | 'BASIC'>('GROSS')
  const [customDaysInMonth, setCustomDaysInMonth] = useState<string>('')
  const [customPaidDays, setCustomPaidDays] = useState<string>('')
  const [customGross, setCustomGross] = useState<string>('')
  const [customPerDayIncome, setCustomPerDayIncome] = useState<string>('')
  const [customDeductions, setCustomDeductions] = useState<string>('')
  const [customNetManual, setCustomNetManual] = useState<string>('')
  const [showDayBreakdown, setShowDayBreakdown] = useState(true)
  const [showPreviewModal, setShowPreviewModal] = useState(false)
  const [autoPrintRequested, setAutoPrintRequested] = useState(false)

  const handleOpenPrintPayslip = () => {
    if (!selectedEmployee) {
      setError('Please select a target employee to preview and print the salary slip.')
      return
    }
    setAutoPrintRequested(true)
    setShowPreviewModal(true)
  }


  // Custom Add Dates Feature State (Paid / Unpaid Leave)
  const [customLeaveMode, setCustomLeaveMode] = useState<'single' | 'range'>('single')
  const [customFromDay, setCustomFromDay] = useState<number>(1)
  const [customToDay, setCustomToDay] = useState<number>(1)
  const [customLeaveType, setCustomLeaveType] = useState<'PAID_LEAVE' | 'UNPAID_ABSENT' | 'PRESENT'>('PAID_LEAVE')
  const [customActionMsg, setCustomActionMsg] = useState<string>('')
  const [showCustomDatePanel, setShowCustomDatePanel] = useState<boolean>(true)

  // Editable Banking & UAN / PF for Selected Employee
  const [empBankName, setEmpBankName] = useState('')
  const [empAccountNo, setEmpAccountNo] = useState('')
  const [empUanNo, setEmpUanNo] = useState('')
  const [editingEmpBank, setEditingEmpBank] = useState(false)
  const [savingEmpBank, setSavingEmpBank] = useState(false)
  const [empBankSavedMsg, setEmpBankSavedMsg] = useState('')

  const activeEmployees = employees.filter(e => e.status === 'ACTIVE')
  const filteredEmployees = activeEmployees.filter(e => {
    if (!empSearch.trim()) return true
    const q = empSearch.toLowerCase()
    const fullName = `${e.firstName} ${e.lastName}`.toLowerCase()
    const code = (e.employeeCode || '').toLowerCase()
    const dept = (e.department?.name || '').toLowerCase()
    return fullName.includes(q) || code.includes(q) || dept.includes(q)
  })

  const selectedEmployee = activeEmployees.find(e => e.id === employeeId)

  // Sync selected employee banking details
  useEffect(() => {
    if (selectedEmployee) {
      setEmpBankName(selectedEmployee.payrollDetails?.bankName || '')
      setEmpAccountNo(selectedEmployee.payrollDetails?.accountNumber || '')
      setEmpUanNo(selectedEmployee.payrollDetails?.uanNumber || '')
      setEditingEmpBank(false)
      setEmpBankSavedMsg('')
    }
  }, [selectedEmployee?.id, selectedEmployee?.payrollDetails?.bankName, selectedEmployee?.payrollDetails?.accountNumber, selectedEmployee?.payrollDetails?.uanNumber])

  const handleSaveEmpBank = async () => {
    if (!selectedEmployee) return
    setSavingEmpBank(true)
    try {
      await payrollApi.updateEmployeeSalary(selectedEmployee.id, {
        bankName: empBankName,
        accountNumber: empAccountNo,
        uanNumber: empUanNo,
      })
      const details = (selectedEmployee.payrollDetails || {}) as any
      details.bankName = empBankName
      details.accountNumber = empAccountNo
      details.uanNumber = empUanNo
      selectedEmployee.payrollDetails = details
      setEditingEmpBank(false)
      setEmpBankSavedMsg('Banking & PF details saved!')
      setTimeout(() => setEmpBankSavedMsg(''), 3000)
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to update banking details')
    } finally {
      setSavingEmpBank(false)
    }
  }

  // Fetch Real-time Attendance & Leave Analysis whenever employee, month, or year changes
  useEffect(() => {
    if (!employeeId) {
      setServerAnalysis(null)
      setDayOverrides({})
      return
    }

    let isMounted = true
    const fetchAnalysis = async () => {
      setAttendanceLoading(true)
      try {
        const res = await payrollApi.getAttendanceAnalysis(employeeId, month, year)
        if (isMounted) {
          setServerAnalysis(res.data.data)
          setDayOverrides({})
        }
      } catch (err) {
        console.warn('Failed to load real-time attendance analysis:', err)
        if (isMounted) setServerAnalysis(null)
      } finally {
        if (isMounted) setAttendanceLoading(false)
      }
    }

    fetchAnalysis()
    return () => { isMounted = false }
  }, [employeeId, month, year])

  // ── Compute Real-Time Breakdown with Interactive Overrides ──────────────────
  const daysInMonth = serverAnalysis?.daysInMonth || new Date(year, month, 0).getDate()
  
  // Calculate exact weekdays in month if server analysis is not loaded
  let defaultWeekdays = 0
  for (let d = 1; d <= daysInMonth; d++) {
    const dow = new Date(year, month - 1, d).getDay()
    if (dow !== 0 && dow !== 6) defaultWeekdays++
  }
  const totalWorkingDays = serverAnalysis?.totalWorkingDays || defaultWeekdays
  const monthlyGross = selectedEmployee ? Math.round((selectedEmployee.salaryGross || 0) / 12) : 0

  // Merge server daily breakdown with any local HR overrides
  const rawDaily = serverAnalysis?.dailyBreakdown || []
  let presentWorkingDays = 0
  let onLeaveWorkingDays = 0
  let fridayLeaveDays = 0
  let mondayLeaveDays = 0
  let unpaidAbsenceDays = 0
  let weekendPaidDays = 0

  const activeDailyBreakdown = []
  for (let d = 1; d <= daysInMonth; d++) {
    const defaultDay = rawDaily.find((item: any) => item.day === d)
    const dateObj = new Date(year, month - 1, d)
    const dayOfWeek = dateObj.getDay()
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6

    if (isWeekend) {
      const override = dayOverrides[d]
      if (override) {
        let status: string = override
        let label = override === 'PAID_LEAVE' ? 'Paid Leave (Custom)' : override === 'UNPAID_ABSENT' ? 'Unpaid LOP (Custom)' : 'Present (Custom)'
        let isPaid = override !== 'UNPAID_ABSENT'
        if (override === 'PRESENT') {
          presentWorkingDays++
        } else if (override === 'PAID_LEAVE') {
          onLeaveWorkingDays++
        } else if (override === 'UNPAID_ABSENT') {
          unpaidAbsenceDays++
        }
        activeDailyBreakdown.push({
          day: d,
          dayOfWeek,
          dayName: dayOfWeek === 6 ? 'Sat' : 'Sun',
          status,
          label,
          isPaid,
          isWorkingDay: true,
          caseApplied: undefined,
          isOverridden: true,
        })
      } else {
        weekendPaidDays++
        activeDailyBreakdown.push(defaultDay || {
          day: d,
          dayOfWeek,
          dayName: dayOfWeek === 6 ? 'Sat' : 'Sun',
          status: 'WEEKEND_PAID',
          label: dayOfWeek === 6 ? 'Saturday (Paid Off)' : 'Sunday (Paid Off)',
          isPaid: true,
          isWorkingDay: false,
          caseApplied: 'WEEKEND_PAID',
          isOverridden: false
        })
      }
    } else {
      // Weekday
      const override = dayOverrides[d]
      let status: string = override || (defaultDay?.status as string) || 'PRESENT'
      let label: string = defaultDay?.label || 'Present'
      let isPaid = true
      let caseApplied = defaultDay?.caseApplied

      if (override) {
        if (override === 'PRESENT') {
          label = 'Present (Custom)'
          isPaid = true
          caseApplied = undefined
        } else if (override === 'PAID_LEAVE') {
          label = dayOfWeek === 5 ? 'Friday Leave (Case 1)' : dayOfWeek === 1 ? 'Monday Paid Leave (Case 2)' : 'Paid Leave (Custom)'
          isPaid = true
          caseApplied = dayOfWeek === 5 ? 'CASE_1' : dayOfWeek === 1 ? 'CASE_2' : undefined
        } else if (override === 'UNPAID_ABSENT') {
          label = 'Unpaid LOP (Custom)'
          isPaid = false
          caseApplied = undefined
        }
      }

      if (status === 'PRESENT' || status === 'HALF_DAY') {
        presentWorkingDays += status === 'HALF_DAY' ? 0.5 : 1
      } else if (status === 'LEAVE_FRIDAY' || (override === 'PAID_LEAVE' && dayOfWeek === 5)) {
        onLeaveWorkingDays++
        fridayLeaveDays++
      } else if (status === 'LEAVE_MONDAY' || (override === 'PAID_LEAVE' && dayOfWeek === 1)) {
        onLeaveWorkingDays++
        mondayLeaveDays++
      } else if (status === 'PAID_LEAVE') {
        onLeaveWorkingDays++
      } else if (status === 'UNPAID_ABSENT') {
        unpaidAbsenceDays++
        isPaid = false
      } else {
        presentWorkingDays++
      }

      activeDailyBreakdown.push({
        day: d,
        dayOfWeek,
        dayName: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][dayOfWeek],
        status,
        label,
        isPaid,
        isWorkingDay: true,
        caseApplied,
        isOverridden: Boolean(override),
      })
    }
  }

  const paidWorkingDays = presentWorkingDays + onLeaveWorkingDays
  const payableDays = Math.max(0, daysInMonth - unpaidAbsenceDays)

  const isCustom = calcMethod === 'custom'
  const monthlyBasic = (selectedEmployee as any)?.basicSalary ? Number((selectedEmployee as any).basicSalary) : Math.round(monthlyGross * 0.5)
  const baseSalaryForRate = drawerRateBasis === 'BASIC' ? monthlyBasic : (isCustom && customGross !== '' ? Number(customGross) : monthlyGross)

  // Standard calculation values
  const perDayIncomeWorking = totalWorkingDays > 0 ? Math.round((baseSalaryForRate / totalWorkingDays) * 100) / 100 : 0
  const perDayIncomeCalendar = daysInMonth > 0 ? Math.round((baseSalaryForRate / daysInMonth) * 100) / 100 : 0
  const standardDeductions = 2200
  const lopDeduction = Math.round(unpaidAbsenceDays * (calcMethod === 'calendar_days' ? perDayIncomeCalendar : perDayIncomeWorking))
  const totalStandardDeductions = standardDeductions + lopDeduction

  const calculatedStandardNet = Math.max(0, monthlyGross - totalStandardDeductions)

  // Custom / Active calculations
  const activeDaysInMonth = isCustom && customDaysInMonth !== '' ? Math.max(1, Number(customDaysInMonth) || daysInMonth) : daysInMonth
  const activeGross = isCustom && customGross !== '' ? Math.max(0, Number(customGross) || 0) : monthlyGross
  const activePaidDays = isCustom && customPaidDays !== '' ? Math.max(0, Number(customPaidDays) || 0) : (calcMethod === 'calendar_days' ? payableDays : paidWorkingDays)
  const activeDeductions = isCustom && customDeductions !== '' ? Math.max(0, Number(customDeductions) || 0) : totalStandardDeductions

  const activeDaysDivisor = calcMethod === 'working_days'
    ? (totalWorkingDays > 0 ? totalWorkingDays : 1)
    : activeDaysInMonth

  const effectiveCustomBase = drawerRateBasis === 'BASIC' ? monthlyBasic : activeGross
  const autoComputedPerDayIncome = activeDaysDivisor > 0 ? Math.round((effectiveCustomBase / activeDaysDivisor) * 100) / 100 : 0
  const activePerDayIncome = isCustom && customPerDayIncome !== '' ? Math.max(0, Number(customPerDayIncome) || 0) : autoComputedPerDayIncome

  const activeCalculatedNet = isCustom
    ? (customNetManual !== '' ? Math.max(0, Number(customNetManual) || 0) : Math.max(0, Math.round((activePaidDays * activePerDayIncome) - activeDeductions)))
    : calculatedStandardNet

  // Auto-sync netSalary input whenever calculation changes
  useEffect(() => {
    if (selectedEmployee && activeCalculatedNet > 0) {
      setNetSalary(String(activeCalculatedNet))
    }
  }, [selectedEmployee?.id, month, year, activeCalculatedNet, calcMethod, drawerRateBasis])

  const handleSelectEmployee = (id: string) => {
    setEmployeeId(id)
    setError('')
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0]
    if (selectedFile) {
      if (selectedFile.size > 10 * 1024 * 1024) {
        setError('File size must be less than 10MB')
        return
      }
      setFile(selectedFile)
      setError('')
    }
  }

  // Interactive toggle day status on calendar pill click
  const handleToggleDay = (dayNum: number, currentStatus: string, isWeekend: boolean) => {
    const nextStatus: Record<string, 'PRESENT' | 'PAID_LEAVE' | 'UNPAID_ABSENT'> = {
      PRESENT: 'PAID_LEAVE',
      WEEKEND_PAID: 'PAID_LEAVE',
      LEAVE_FRIDAY: 'UNPAID_ABSENT',
      LEAVE_MONDAY: 'UNPAID_ABSENT',
      PAID_LEAVE: 'UNPAID_ABSENT',
      UNPAID_ABSENT: 'PRESENT',
    }
    const target = nextStatus[currentStatus] || 'PRESENT'
    setDayOverrides(prev => ({ ...prev, [dayNum]: target }))
  }

  // Custom Add Dates Actions (Paid / Unpaid Leave)
  const handleApplyCustomDates = () => {
    const start = customLeaveMode === 'single' ? customFromDay : Math.min(customFromDay, customToDay)
    const end = customLeaveMode === 'single' ? customFromDay : Math.max(customFromDay, customToDay)
    if (start < 1 || end > daysInMonth) return

    setDayOverrides(prev => {
      const updated = { ...prev }
      for (let d = start; d <= end; d++) {
        updated[d] = customLeaveType
      }
      return updated
    })

    const typeLabel = customLeaveType === 'PAID_LEAVE' ? 'Paid Leave' : customLeaveType === 'UNPAID_ABSENT' ? 'Unpaid LOP' : 'Present'
    const daysLabel = start === end ? `Day ${start}` : `Days ${start} - ${end} (${end - start + 1} days)`
    setCustomActionMsg(`✓ Marked ${daysLabel} as ${typeLabel}`)
    setTimeout(() => setCustomActionMsg(''), 4000)
  }

  const handleRemoveSingleOverride = (dayNum: number) => {
    setDayOverrides(prev => {
      const next = { ...prev }
      delete next[dayNum]
      return next
    })
  }

  const handleResetAllOverrides = () => {
    setDayOverrides({})
    setCustomActionMsg('✓ Reset all custom dates to original live records')
    setTimeout(() => setCustomActionMsg(''), 3000)
  }

  // Handle Upload or Direct Generation
  const handleSavePayslip = async () => {
    if (!autoDetect && !employeeId) {
      setError('Please select a target employee.')
      return
    }
    if (!month || !year) {
      setError('Please select month and year.')
      return
    }

    setUploading(true)
    setError('')
    setSuccessMsg('')

    try {
      if (file) {
        // Upload custom PDF
        const formData = new FormData()
        if (!autoDetect && employeeId) {
          formData.append('employeeId', employeeId)
        }
        formData.append('autoDetect', String(autoDetect))
        formData.append('month', String(month))
        formData.append('year', String(year))
        if (netSalary) {
          formData.append('netSalary', netSalary)
        }
        formData.append('payslip', file)

        await payrollApi.uploadPayslip(formData)
        setSuccessMsg('Salary slip uploaded and synced to employee portal successfully!')
      } else {
        // Auto-generate from real-time calculation
        await payrollApi.generateSinglePayslip({
          employeeId,
          month: Number(month),
          year: Number(year),
          netSalary: netSalary ? Number(netSalary) : activeCalculatedNet,
          daysPaid: activePaidDays,
          lossOfPay: isCustom ? Math.max(0, totalWorkingDays - activePaidDays) : unpaidAbsenceDays,
          deductions: activeDeductions,
          grossSalary: activeGross,
        })
        setSuccessMsg('Official payslip generated and synced to employee portal successfully!')
      }

      setTimeout(() => {
        onSaved()
        onClose()
      }, 700)
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to process salary slip')
    } finally {
      setUploading(false)
    }
  }

  // Preview Data
  const previewCalcData = {
    daysInMonth: activeDaysInMonth,
    workingDays: isCustom ? activePaidDays : (calcMethod === 'working_days' ? totalWorkingDays : activeDaysInMonth),
    grossSalary: activeGross,
    perDayIncome: activePerDayIncome,
    deductions: activeDeductions,
    netSalary: netSalary ? Number(netSalary) : activeCalculatedNet,
    payableDays: isCustom ? activePaidDays : (calcMethod === 'working_days' ? paidWorkingDays : payableDays),
    lossOfPayDays: isCustom ? Math.max(0, activeDaysInMonth - activePaidDays) : unpaidAbsenceDays,
    basicSalary: monthlyBasic,
    hra: Math.round(activeGross * 0.18),
    allowances: Math.round(activeGross * 0.32),
    pf: 2000,
    tax: 200,
    rateBasis: drawerRateBasis,
  }

  return (
    <>
      <div className="sal-overlay sal-generator-overlay no-print">
        <div className="sal-modal sal-modal-md" style={{ maxWidth: '720px', maxHeight: '94vh', display: 'flex', flexDirection: 'column' }}>
          
          <div className="sal-modal-header" style={{ padding: '16px 24px', borderBottom: '1px solid #e2e8f0', background: '#f8fafc' }}>
            <div>
              <h2 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                Real-Time Employee Attendance &amp; Payroll Generator
              </h2>
              <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: '#64748b' }}>
                Automated attendance analysis with Case 1 &amp; Case 2 weekend protections, live leave tracking, and instant real-time recalculation.
              </p>
            </div>
            <button className="sal-close-btn" onClick={onClose}><X size={20} /></button>
          </div>

          {error && (
            <div className="sal-alert sal-alert-error" style={{ margin: '14px 24px 0' }}>
              <AlertCircle size={16} /> {error}
            </div>
          )}

          {successMsg && (
            <div className="sal-alert sal-alert-success" style={{ margin: '14px 24px 0', background: '#ecfdf5', color: '#065f46', border: '1px solid #a7f3d0' }}>
              <CheckCircle size={16} /> {successMsg}
            </div>
          )}

          <div className="sal-modal-body" style={{ padding: '16px 24px', overflowY: 'auto', flex: 1 }}>
            <div className="sal-form-grid" style={{ gridTemplateColumns: '1fr', gap: '14px' }}>
              
              {/* 1. Select Target Employee */}
              <div className="sal-field full-width" style={{ background: '#f8fafc', border: '1.5px solid #e2e8f0', borderRadius: '10px', padding: '14px 16px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <label style={{ fontSize: '0.82rem', fontWeight: 700, color: '#1e293b', margin: 0, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    1. Select Target Employee <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>
                    <input 
                      type="checkbox" 
                      checked={autoDetect}
                      onChange={(e) => setAutoDetect(e.target.checked)}
                      style={{ width: '14px', height: '14px', accentColor: '#3b82f6' }}
                    />
                    <span>Auto-detect from PDF text</span>
                  </label>
                </div>

                {!autoDetect ? (
                  <div>
                    {activeEmployees.length > 6 && (
                      <div style={{ position: 'relative', marginBottom: '8px' }}>
                        <Search size={14} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                        <input
                          type="text"
                          placeholder="Search employee name or code..."
                          value={empSearch}
                          onChange={e => setEmpSearch(e.target.value)}
                          style={{ paddingLeft: '32px', fontSize: '0.8rem', height: '34px', background: '#ffffff', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                        />
                      </div>
                    )}

                    <select 
                      value={employeeId} 
                      onChange={e => handleSelectEmployee(e.target.value)}
                      style={{ fontSize: '0.85rem', height: '40px', fontWeight: 600, background: '#ffffff', border: '1.5px solid #3b82f6', borderRadius: '6px', color: '#0f172a', width: '100%' }}
                    >
                      <option value="">-- Click to Choose Employee Name --</option>
                      {filteredEmployees.map(e => (
                        <option key={e.id} value={e.id}>
                          {e.firstName} {e.lastName} ({e.employeeCode}) {e.department?.name ? `• ${e.department.name}` : ''}
                        </option>
                      ))}
                    </select>

                    {/* Selected Employee Info Pill */}
                    {selectedEmployee && (
                      <div style={{ marginTop: '10px', padding: '8px 12px', background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '6px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.78rem' }}>
                        <div className="no-print" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <div style={{ width: '28px', height: '28px', borderRadius: '50%', background: '#3b82f6', color: '#ffffff', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem' }}>
                            {selectedEmployee.firstName[0]}{selectedEmployee.lastName[0]}
                          </div>
                          <div>
                            <strong style={{ color: '#1e3a8a', fontSize: '0.82rem' }}>{selectedEmployee.firstName} {selectedEmployee.lastName}</strong>
                            <span style={{ color: '#64748b', marginLeft: '6px' }}>({selectedEmployee.employeeCode})</span>
                            <div style={{ color: '#475569', fontSize: '0.72rem' }}>
                              {selectedEmployee.designation?.title || selectedEmployee.department?.name || 'Full-time Employee'}
                            </div>
                          </div>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <span style={{ fontSize: '0.7rem', color: '#64748b' }}>Gross Monthly CTC</span>
                          <div style={{ fontWeight: 800, color: '#16a34a', fontSize: '0.92rem' }}>
                            ₹{monthlyGross.toLocaleString('en-IN')}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Selected Employee Bank & UAN / PF Bar (Editable) */}
                    {selectedEmployee && (
                      <div style={{ marginTop: '6px', padding: '8px 12px', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '6px', fontSize: '0.75rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                            <span><strong>Bank:</strong> {selectedEmployee.payrollDetails?.bankName || <span style={{ color: '#94a3b8' }}>Not set</span>}</span>
                            <span><strong>A/C:</strong> {selectedEmployee.payrollDetails?.accountNumber ? `••••${(selectedEmployee.payrollDetails.accountNumber || '').slice(-4)}` : <span style={{ color: '#94a3b8' }}>Not set</span>}</span>
                            <span><strong>UAN / PF:</strong> {selectedEmployee.payrollDetails?.uanNumber || <span style={{ color: '#94a3b8' }}>Not set</span>}</span>
                          </div>
                          {!editingEmpBank ? (
                            <button
                              type="button"
                              onClick={() => {
                                setEmpBankName(selectedEmployee.payrollDetails?.bankName || '')
                                setEmpAccountNo(selectedEmployee.payrollDetails?.accountNumber || '')
                                setEmpUanNo(selectedEmployee.payrollDetails?.uanNumber || '')
                                setEditingEmpBank(true)
                              }}
                              style={{
                                background: '#eff6ff',
                                border: '1px solid #bfdbfe',
                                color: '#2563eb',
                                borderRadius: '4px',
                                padding: '2px 8px',
                                fontSize: '0.7rem',
                                fontWeight: 700,
                                cursor: 'pointer'
                              }}
                            >
                              ✏️ Edit Bank / PF
                            </button>
                          ) : (
                            <div style={{ display: 'flex', gap: '4px' }}>
                              <button
                                type="button"
                                disabled={savingEmpBank}
                                onClick={handleSaveEmpBank}
                                style={{
                                  background: '#16a34a',
                                  border: 'none',
                                  color: '#ffffff',
                                  borderRadius: '4px',
                                  padding: '2px 8px',
                                  fontSize: '0.7rem',
                                  fontWeight: 700,
                                  cursor: 'pointer'
                                }}
                              >
                                {savingEmpBank ? 'Saving...' : '✓ Save'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingEmpBank(false)}
                                style={{
                                  background: '#f1f5f9',
                                  border: '1px solid #cbd5e1',
                                  color: '#475569',
                                  borderRadius: '4px',
                                  padding: '2px 6px',
                                  fontSize: '0.7rem',
                                  fontWeight: 700,
                                  cursor: 'pointer'
                                }}
                              >
                                Cancel
                              </button>
                            </div>
                          )}
                        </div>

                        {editingEmpBank && (
                          <div style={{ marginTop: '8px', display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
                            <div>
                              <label style={{ fontSize: '0.68rem', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '2px' }}>Bank Name</label>
                              <input
                                type="text"
                                value={empBankName}
                                onChange={(e) => setEmpBankName(e.target.value)}
                                placeholder="e.g. State Bank of India"
                                style={{ width: '100%', padding: '4px 6px', fontSize: '0.74rem', border: '1px solid #93c5fd', borderRadius: '4px' }}
                              />
                            </div>
                            <div>
                              <label style={{ fontSize: '0.68rem', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '2px' }}>Account Number</label>
                              <input
                                type="text"
                                value={empAccountNo}
                                onChange={(e) => setEmpAccountNo(e.target.value)}
                                placeholder="e.g. 1234567890"
                                style={{ width: '100%', padding: '4px 6px', fontSize: '0.74rem', border: '1px solid #93c5fd', borderRadius: '4px' }}
                              />
                            </div>
                            <div>
                              <label style={{ fontSize: '0.68rem', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '2px' }}>UAN / PF Number</label>
                              <input
                                type="text"
                                value={empUanNo}
                                onChange={(e) => setEmpUanNo(e.target.value)}
                                placeholder="e.g. 100987654321"
                                style={{ width: '100%', padding: '4px 6px', fontSize: '0.74rem', border: '1px solid #93c5fd', borderRadius: '4px' }}
                              />
                            </div>
                          </div>
                        )}
                        {empBankSavedMsg && (
                          <div style={{ marginTop: '4px', fontSize: '0.7rem', color: '#16a34a', fontWeight: 700 }}>
                            ✓ {empBankSavedMsg}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ) : (
                  <div style={{ padding: '10px 12px', background: '#f1f5f9', borderRadius: '6px', fontSize: '0.78rem', color: '#475569', fontStyle: 'italic' }}>
                    ℹ️ Auto-detection active: The system will scan the PDF document for employee name or employee ID code.
                  </div>
                )}
              </div>

              {/* 2 & 3. Month & Year Selection */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div className="sal-field">
                  <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#1e293b' }}>
                    2. Statement Month <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <select value={month} onChange={e => setMonth(Number(e.target.value))} style={{ fontSize: '0.85rem', height: '38px' }}>
                    {MONTHS.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
                  </select>
                </div>
                <div className="sal-field">
                  <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#1e293b' }}>
                    3. Statement Year <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <select value={year} onChange={e => setYear(Number(e.target.value))} style={{ fontSize: '0.85rem', height: '38px' }}>
                    {[currentYear - 2, currentYear - 1, currentYear, currentYear + 1].map(y => (
                      <option key={y} value={y}>{y}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* ── Real-Time Monthly Attendance & Policy Analysis Card ── */}
              {selectedEmployee && (
                <div style={{ background: '#f8fafc', border: '1.5px solid #cbd5e1', borderRadius: '10px', padding: '14px 16px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <Calendar size={16} style={{ color: '#3b82f6' }} />
                      <strong style={{ fontSize: '0.85rem', color: '#0f172a' }}>
                        Live Attendance &amp; Leave Analysis ({MONTHS[month - 1]} {year})
                      </strong>
                    </div>
                    {attendanceLoading ? (
                      <span style={{ fontSize: '0.72rem', color: '#64748b', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <RefreshCw size={12} className="animate-spin" /> Fetching real-time records...
                      </span>
                    ) : (
                      <span style={{ fontSize: '0.72rem', background: '#dcfce7', color: '#15803d', padding: '2px 8px', borderRadius: '12px', fontWeight: 700 }}>
                        ● Live Synchronized
                      </span>
                    )}
                  </div>

                  {/* Policy Protections Highlight */}
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '10px' }}>
                    <div style={{ fontSize: '0.72rem', padding: '3px 8px', background: '#f0fdf4', border: '1px solid #86efac', borderRadius: '4px', color: '#166534', fontWeight: 600 }}>
                      ✓ Case 1: Friday Leave protects Sat &amp; Sun as Paid Holidays
                    </div>
                    <div style={{ fontSize: '0.72rem', padding: '3px 8px', background: '#f0fdf4', border: '1px solid #86efac', borderRadius: '4px', color: '#166534', fontWeight: 600 }}>
                      ✓ Case 2: Monday Leave protected as Paid Leave (Sat, Sun, Mon)
                    </div>
                  </div>

                  {/* Real-time Stats Grid */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px', textAlign: 'center', background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '10px 8px' }}>
                    <div>
                      <div style={{ fontSize: '0.68rem', color: '#64748b', textTransform: 'uppercase', fontWeight: 700 }}>Total Working Days</div>
                      <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f172a' }}>{totalWorkingDays} days</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '0.68rem', color: '#64748b', textTransform: 'uppercase', fontWeight: 700 }}>Days Worked</div>
                      <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#2563eb' }}>{presentWorkingDays} days</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '0.68rem', color: '#64748b', textTransform: 'uppercase', fontWeight: 700 }}>On Leave Working Days</div>
                      <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#15803d' }}>
                        {onLeaveWorkingDays} days
                      </div>
                      <div style={{ fontSize: '0.62rem', color: '#16a34a' }}>
                        ({fridayLeaveDays + mondayLeaveDays} protected)
                      </div>
                    </div>
                    <div>
                      <div style={{ fontSize: '0.68rem', color: '#64748b', textTransform: 'uppercase', fontWeight: 700 }}>Unpaid LOP Days</div>
                      <div style={{ fontSize: '1.05rem', fontWeight: 800, color: unpaidAbsenceDays > 0 ? '#dc2626' : '#64748b' }}>
                        {unpaidAbsenceDays} days
                      </div>
                    </div>
                  </div>

                  {/* ── Custom Add Dates Feature (Paid / Unpaid Leave) ── */}
                  <div style={{
                    marginTop: '12px',
                    background: '#ffffff',
                    border: '1.5px solid #93c5fd',
                    borderRadius: '8px',
                    padding: '12px 14px',
                    boxShadow: '0 1px 4px rgba(59,130,246,0.06)'
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: showCustomDatePanel ? '10px' : '0' }}>
                      <div className="no-print" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <div style={{
                          width: '24px',
                          height: '24px',
                          borderRadius: '6px',
                          background: '#dbeafe',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: '#2563eb'
                        }}>
                          <PlusCircle size={15} />
                        </div>
                        <div>
                          <span style={{ fontSize: '0.82rem', fontWeight: 800, color: '#0f172a' }}>
                            Custom Add Dates Feature (Paid / Unpaid Leave)
                          </span>
                          <div style={{ fontSize: '0.68rem', color: '#64748b' }}>
                            Quickly mark single dates or date ranges as Paid Leave or Loss of Pay (LOP)
                          </div>
                        </div>
                        {Object.keys(dayOverrides).length > 0 && (
                          <span style={{
                            fontSize: '0.68rem',
                            fontWeight: 700,
                            background: '#eff6ff',
                            color: '#2563eb',
                            padding: '2px 8px',
                            borderRadius: '10px',
                            border: '1px solid #bfdbfe'
                          }}>
                            {Object.keys(dayOverrides).length} customized
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowCustomDatePanel(!showCustomDatePanel)}
                        style={{
                          background: 'transparent',
                          border: 'none',
                          color: '#2563eb',
                          fontSize: '0.74rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px'
                        }}
                      >
                        {showCustomDatePanel ? (
                          <>Hide Controls <ChevronUp size={13} /></>
                        ) : (
                          <>Open Controls <ChevronDown size={13} /></>
                        )}
                      </button>
                    </div>

                    {showCustomDatePanel && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
                          {/* Mode selector */}
                          <div style={{ display: 'inline-flex', background: '#f1f5f9', padding: '3px', borderRadius: '6px', border: '1px solid #e2e8f0' }}>
                            <button
                              type="button"
                              onClick={() => setCustomLeaveMode('single')}
                              style={{
                                padding: '4px 10px',
                                fontSize: '0.72rem',
                                fontWeight: 700,
                                border: 'none',
                                borderRadius: '4px',
                                cursor: 'pointer',
                                background: customLeaveMode === 'single' ? '#ffffff' : 'transparent',
                                color: customLeaveMode === 'single' ? '#2563eb' : '#64748b',
                                boxShadow: customLeaveMode === 'single' ? '0 1px 2px rgba(0,0,0,0.08)' : 'none',
                                transition: 'all 0.15s ease'
                              }}
                            >
                              Single Date
                            </button>
                            <button
                              type="button"
                              onClick={() => setCustomLeaveMode('range')}
                              style={{
                                padding: '4px 10px',
                                fontSize: '0.72rem',
                                fontWeight: 700,
                                border: 'none',
                                borderRadius: '4px',
                                cursor: 'pointer',
                                background: customLeaveMode === 'range' ? '#ffffff' : 'transparent',
                                color: customLeaveMode === 'range' ? '#2563eb' : '#64748b',
                                boxShadow: customLeaveMode === 'range' ? '0 1px 2px rgba(0,0,0,0.08)' : 'none',
                                transition: 'all 0.15s ease'
                              }}
                            >
                              Date Range
                            </button>
                          </div>

                          {/* Date inputs */}
                          {customLeaveMode === 'single' ? (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                              <label style={{ fontSize: '0.75rem', fontWeight: 600, color: '#475569' }}>Day:</label>
                              <select
                                value={customFromDay}
                                onChange={e => setCustomFromDay(Number(e.target.value))}
                                style={{ fontSize: '0.75rem', height: '30px', padding: '0 8px', borderRadius: '5px', border: '1px solid #cbd5e1' }}
                              >
                                {Array.from({ length: daysInMonth }, (_, i) => i + 1).map(d => {
                                  const dayOfWeek = new Date(year, month - 1, d).getDay()
                                  const dayName = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][dayOfWeek]
                                  return (
                                    <option key={d} value={d}>Day {d} ({dayName})</option>
                                  )
                                })}
                              </select>
                            </div>
                          ) : (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                              <label style={{ fontSize: '0.75rem', fontWeight: 600, color: '#475569' }}>From:</label>
                              <select
                                value={customFromDay}
                                onChange={e => setCustomFromDay(Number(e.target.value))}
                                style={{ fontSize: '0.75rem', height: '30px', padding: '0 8px', borderRadius: '5px', border: '1px solid #cbd5e1' }}
                              >
                                {Array.from({ length: daysInMonth }, (_, i) => i + 1).map(d => {
                                  const dayOfWeek = new Date(year, month - 1, d).getDay()
                                  const dayName = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][dayOfWeek]
                                  return (
                                    <option key={d} value={d}>Day {d} ({dayName})</option>
                                  )
                                })}
                              </select>
                              <label style={{ fontSize: '0.75rem', fontWeight: 600, color: '#475569' }}>To:</label>
                              <select
                                value={customToDay}
                                onChange={e => setCustomToDay(Number(e.target.value))}
                                style={{ fontSize: '0.75rem', height: '30px', padding: '0 8px', borderRadius: '5px', border: '1px solid #cbd5e1' }}
                              >
                                {Array.from({ length: daysInMonth }, (_, i) => i + 1).map(d => {
                                  const dayOfWeek = new Date(year, month - 1, d).getDay()
                                  const dayName = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][dayOfWeek]
                                  return (
                                    <option key={d} value={d}>Day {d} ({dayName})</option>
                                  )
                                })}
                              </select>
                            </div>
                          )}

                          {/* Leave Type */}
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <label style={{ fontSize: '0.75rem', fontWeight: 600, color: '#475569' }}>Status:</label>
                            <select
                              value={customLeaveType}
                              onChange={e => setCustomLeaveType(e.target.value as any)}
                              style={{
                                fontSize: '0.75rem',
                                height: '30px',
                                padding: '0 8px',
                                borderRadius: '5px',
                                fontWeight: 700,
                                border: customLeaveType === 'PAID_LEAVE' ? '1.5px solid #22c55e' : customLeaveType === 'UNPAID_ABSENT' ? '1.5px solid #ef4444' : '1.5px solid #3b82f6',
                                color: customLeaveType === 'PAID_LEAVE' ? '#15803d' : customLeaveType === 'UNPAID_ABSENT' ? '#dc2626' : '#2563eb'
                              }}
                            >
                              <option value="PAID_LEAVE">🌴 Paid Leave (100% Salary)</option>
                              <option value="UNPAID_ABSENT">⛔ Unpaid Leave / LOP (Deducted)</option>
                              <option value="PRESENT">✓ Present / Worked</option>
                            </select>
                          </div>

                          {/* Apply button */}
                          <button
                            type="button"
                            onClick={handleApplyCustomDates}
                            style={{
                              background: '#2563eb',
                              color: '#ffffff',
                              border: 'none',
                              borderRadius: '5px',
                              padding: '0 14px',
                              height: '30px',
                              fontSize: '0.75rem',
                              fontWeight: 700,
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              transition: 'all 0.15s ease'
                            }}
                          >
                            <Check size={13} /> Apply Dates
                          </button>
                        </div>

                        {/* Confirmation Notification */}
                        {customActionMsg && (
                          <div style={{
                            fontSize: '0.74rem',
                            color: '#065f46',
                            background: '#d1fae5',
                            border: '1px solid #a7f3d0',
                            borderRadius: '5px',
                            padding: '4px 10px',
                            fontWeight: 600,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px'
                          }}>
                            {customActionMsg}
                          </div>
                        )}

                        {/* Overrides tags list */}
                        {Object.keys(dayOverrides).length > 0 && (
                          <div style={{
                            marginTop: '2px',
                            padding: '8px 10px',
                            background: '#f8fafc',
                            borderRadius: '6px',
                            border: '1px dashed #cbd5e1'
                          }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                              <span style={{ fontSize: '0.7rem', fontWeight: 700, color: '#475569', textTransform: 'uppercase' }}>
                                Active Custom Dates ({Object.keys(dayOverrides).length}):
                              </span>
                              <button
                                type="button"
                                onClick={handleResetAllOverrides}
                                style={{
                                  background: 'transparent',
                                  border: 'none',
                                  color: '#dc2626',
                                  fontSize: '0.7rem',
                                  fontWeight: 700,
                                  cursor: 'pointer',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '3px'
                                }}
                              >
                                <RotateCcw size={11} /> Reset All to Default
                              </button>
                            </div>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
                              {Object.entries(dayOverrides).sort((a, b) => Number(a[0]) - Number(b[0])).map(([dayStr, status]) => {
                                const dayNum = Number(dayStr)
                                const isPaid = status === 'PAID_LEAVE'
                                const isLop = status === 'UNPAID_ABSENT'
                                const tagColor = isPaid ? '#15803d' : isLop ? '#dc2626' : '#2563eb'
                                const tagBg = isPaid ? '#dcfce7' : isLop ? '#fee2e2' : '#dbeafe'
                                const tagBorder = isPaid ? '#86efac' : isLop ? '#fca5a5' : '#bfdbfe'
                                const label = isPaid ? 'Paid Leave' : isLop ? 'Unpaid LOP' : 'Present'
                                return (
                                  <span
                                    key={dayNum}
                                    style={{
                                      fontSize: '0.68rem',
                                      fontWeight: 700,
                                      color: tagColor,
                                      background: tagBg,
                                      border: `1px solid ${tagBorder}`,
                                      borderRadius: '4px',
                                      padding: '2px 6px',
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '4px'
                                    }}
                                  >
                                    Day {dayNum}: {label}
                                    <button
                                      type="button"
                                      onClick={() => handleRemoveSingleOverride(dayNum)}
                                      title="Remove override"
                                      style={{
                                        background: 'transparent',
                                        border: 'none',
                                        color: tagColor,
                                        cursor: 'pointer',
                                        padding: 0,
                                        display: 'inline-flex',
                                        alignItems: 'center'
                                      }}
                                    >
                                      <X size={11} />
                                    </button>
                                  </span>
                                )
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Interactive Day Breakdown Header */}
                  <div style={{ marginTop: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.72rem', color: '#64748b', fontStyle: 'italic' }}>
                      Click any weekday pill below to toggle status (Present / Leave / LOP) in real-time.
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowDayBreakdown(!showDayBreakdown)}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: '#2563eb',
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px'
                      }}
                    >
                      {showDayBreakdown ? (
                        <>Hide Calendar <ChevronUp size={14} /></>
                      ) : (
                        <>Show Interactive Day Calendar ({daysInMonth} Days) <ChevronDown size={14} /></>
                      )}
                    </button>
                  </div>

                  {/* Expandable Daily Calendar Pills */}
                  {showDayBreakdown && (
                    <div style={{ marginTop: '8px', maxHeight: '180px', overflowY: 'auto', border: '1px solid #e2e8f0', borderRadius: '6px', padding: '8px', background: '#ffffff' }}>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(88px, 1fr))', gap: '6px' }}>
                        {activeDailyBreakdown.map((d: any) => {
                          const isWeekend = d.dayOfWeek === 0 || d.dayOfWeek === 6
                          const isLeave = d.status === 'LEAVE_FRIDAY' || d.status === 'LEAVE_MONDAY' || d.status === 'PAID_LEAVE'
                          const isLop = d.status === 'UNPAID_ABSENT'
                          return (
                            <div
                              key={d.day}
                              onClick={() => handleToggleDay(d.day, d.status, isWeekend)}
                              title={d.isOverridden ? `${d.label} (Custom Override - click to toggle)` : `${d.label} (Click to toggle status)`}
                              style={{
                                padding: '6px 4px',
                                borderRadius: '5px',
                                textAlign: 'center',
                                fontSize: '0.7rem',
                                border: d.isOverridden
                                  ? (isLeave ? '1.5px solid #16a34a' : isLop ? '1.5px solid #dc2626' : '1.5px solid #2563eb')
                                  : '1px solid #e2e8f0',
                                background: isLeave ? '#f0fdf4' : isLop ? '#fef2f2' : isWeekend ? '#f8fafc' : '#ffffff',
                                cursor: 'pointer',
                                transition: 'all 0.15s ease',
                                position: 'relative'
                              }}
                            >
                              {d.isOverridden && (
                                <span style={{
                                  position: 'absolute',
                                  top: '3px',
                                  right: '3px',
                                  width: '5px',
                                  height: '5px',
                                  borderRadius: '50%',
                                  background: isLeave ? '#16a34a' : isLop ? '#dc2626' : '#2563eb'
                                }} title="Custom Overridden Date" />
                              )}
                              <div style={{ fontWeight: 800, color: '#0f172a' }}>Day {d.day} ({d.dayName})</div>
                              <div style={{
                                fontSize: '0.64rem',
                                fontWeight: 700,
                                marginTop: '2px',
                                color: isWeekend && !d.isOverridden ? '#16a34a' : isLeave ? '#15803d' : isLop ? '#dc2626' : '#2563eb'
                              }}>
                                {d.label}
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  )}

                </div>
              )}

              {/* ── 6 Core Calculations Dashboard ── */}
              {selectedEmployee && (
                <div style={{ background: '#ffffff', border: '1.5px solid #3b82f6', borderRadius: '10px', padding: '16px', boxShadow: '0 2px 10px rgba(59,130,246,0.08)' }}>
                  
                  {/* Dashboard Header with Method Switcher */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <Calculator size={16} style={{ color: '#2563eb' }} />
                      <strong style={{ fontSize: '0.85rem', color: '#1e3a8a', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                        CALCULATED PAYROLL METRICS (6 STANDARD FACTORS)
                      </strong>
                    </div>

                    <div className="no-print" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      {/* Calculation Basis Switcher */}
                      <div style={{ display: 'flex', background: '#f1f5f9', borderRadius: '6px', padding: '2px', border: '1px solid #cbd5e1', fontSize: '0.72rem', fontWeight: 700 }}>
                        <button
                          type="button"
                          onClick={() => setCalcMethod('calendar_days')}
                          style={{
                            padding: '3px 8px',
                            border: 'none',
                            borderRadius: '4px',
                            cursor: 'pointer',
                            background: calcMethod === 'calendar_days' ? '#3b82f6' : 'transparent',
                            color: calcMethod === 'calendar_days' ? '#ffffff' : '#64748b',
                            fontWeight: 700
                          }}
                        >
                          By Calendar Days ({daysInMonth})
                        </button>
                        <button
                          type="button"
                          onClick={() => setCalcMethod('working_days')}
                          style={{
                            padding: '3px 8px',
                            border: 'none',
                            borderRadius: '4px',
                            cursor: 'pointer',
                            background: calcMethod === 'working_days' ? '#3b82f6' : 'transparent',
                            color: calcMethod === 'working_days' ? '#ffffff' : '#64748b',
                            fontWeight: 700
                          }}
                        >
                          By Working Days ({totalWorkingDays})
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setCalcMethod('custom')
                            if (customDaysInMonth === '') setCustomDaysInMonth(String(daysInMonth))
                            if (customPaidDays === '') setCustomPaidDays(String(payableDays))
                            if (customGross === '') setCustomGross(String(monthlyGross))
                            if (customPerDayIncome === '') setCustomPerDayIncome(String(perDayIncomeCalendar))
                            if (customDeductions === '') setCustomDeductions(String(totalStandardDeductions))
                            if (customNetManual === '') setCustomNetManual(String(calculatedStandardNet))
                          }}
                          style={{
                            padding: '3px 8px',
                            border: 'none',
                            borderRadius: '4px',
                            cursor: 'pointer',
                            background: calcMethod === 'custom' ? '#8b5cf6' : 'transparent',
                            color: calcMethod === 'custom' ? '#ffffff' : '#64748b',
                            fontWeight: 700
                          }}
                        >
                          ✏️ Custom (Editable)
                        </button>
                      </div>

                      {/* Switch button: Gross salary to Basic salary for Drawer */}
                      <div style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        background: '#e0e7ff',
                        borderRadius: '20px',
                        padding: '2px',
                        border: '1px solid #bfdbfe',
                        boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.05)'
                      }}>
                        <button
                          type="button"
                          onClick={() => setDrawerRateBasis('GROSS')}
                          style={{
                            padding: '3px 8px',
                            borderRadius: '14px',
                            border: 'none',
                            cursor: 'pointer',
                            background: drawerRateBasis === 'GROSS' ? '#2563eb' : 'transparent',
                            color: drawerRateBasis === 'GROSS' ? '#ffffff' : '#3b82f6',
                            fontWeight: 700,
                            fontSize: '0.68rem',
                            transition: 'all 0.15s ease',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '3px'
                          }}
                          title="Calculate Daily Rate using Gross Salary"
                        >
                          {drawerRateBasis === 'GROSS' && <span style={{ width: '4px', height: '4px', borderRadius: '50%', background: '#ffffff', display: 'inline-block' }} />}
                          Gross Rate
                        </button>
                        <button
                          type="button"
                          onClick={() => setDrawerRateBasis('BASIC')}
                          style={{
                            padding: '3px 8px',
                            borderRadius: '14px',
                            border: 'none',
                            cursor: 'pointer',
                            background: drawerRateBasis === 'BASIC' ? '#2563eb' : 'transparent',
                            color: drawerRateBasis === 'BASIC' ? '#ffffff' : '#3b82f6',
                            fontWeight: 700,
                            fontSize: '0.68rem',
                            transition: 'all 0.15s ease',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '3px'
                          }}
                          title="Calculate Daily Rate using Basic Salary"
                        >
                          {drawerRateBasis === 'BASIC' && <span style={{ width: '4px', height: '4px', borderRadius: '50%', background: '#ffffff', display: 'inline-block' }} />}
                          Basic Rate
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => setShowPreviewModal(true)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          padding: '5px 12px',
                          background: 'linear-gradient(135deg, #3b82f6, #6366f1)',
                          border: 'none',
                          borderRadius: '6px',
                          color: '#ffffff',
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                          boxShadow: '0 2px 6px rgba(59,130,246,0.3)'
                        }}
                      >
                        <Eye size={13} /> Preview Payslip
                      </button>
                    </div>
                  </div>

                  {/* Custom Editing Notice & Reset */}
                  {calcMethod === 'custom' && (
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      background: '#f5f3ff',
                      border: '1px solid #ddd6fe',
                      borderRadius: '6px',
                      padding: '6px 12px',
                      marginBottom: '10px',
                      fontSize: '0.74rem',
                      color: '#6d28d9'
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span style={{ fontWeight: 800 }}>✏️ Custom Editable Mode:</span>
                        <span>Days in month, working days, gross salary, per-day income, deductions, and net salary are now directly editable below with live recalculation.</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setCustomDaysInMonth(String(daysInMonth))
                          setCustomPaidDays(String(payableDays))
                          setCustomGross(String(monthlyGross))
                          setCustomPerDayIncome(String(perDayIncomeCalendar))
                          setCustomDeductions(String(totalStandardDeductions))
                          setCustomNetManual('')
                        }}
                        style={{
                          background: '#ffffff',
                          border: '1px solid #c4b5fd',
                          color: '#6d28d9',
                          borderRadius: '4px',
                          padding: '2px 8px',
                          fontSize: '0.7rem',
                          fontWeight: 700,
                          cursor: 'pointer'
                        }}
                      >
                        ↺ Reset to Standard
                      </button>
                    </div>
                  )}

                  {/* 6 Grid Metric Cards */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
                    
                    {/* 1. No. of Days in Month */}
                    <div style={{
                      padding: '10px',
                      background: isCustom ? '#eff6ff' : '#f8fafc',
                      borderRadius: '6px',
                      border: isCustom ? '1.5px solid #93c5fd' : '1px solid #e2e8f0'
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div style={{ fontSize: '0.7rem', color: isCustom ? '#1d4ed8' : '#64748b', fontWeight: 700 }}>
                          1. No. of Days in Month
                        </div>
                        {isCustom && (
                          <span style={{ fontSize: '0.6rem', background: '#dbeafe', color: '#1e40af', padding: '1px 5px', borderRadius: '3px', fontWeight: 700 }}>EDITABLE</span>
                        )}
                      </div>
                      {isCustom ? (
                        <div style={{ marginTop: '4px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <input
                            type="number"
                            value={customDaysInMonth}
                            onChange={(e) => {
                              setCustomDaysInMonth(e.target.value)
                            }}
                            placeholder={String(daysInMonth)}
                            style={{
                              width: '100%',
                              padding: '3px 6px',
                              fontSize: '1.05rem',
                              fontWeight: 800,
                              color: '#0f172a',
                              border: '1px solid #93c5fd',
                              borderRadius: '4px',
                              background: '#ffffff'
                            }}
                          />
                          <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748b', whiteSpace: 'nowrap' }}>days</span>
                        </div>
                      ) : (
                        <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', marginTop: '2px' }}>
                          {daysInMonth} <span style={{ fontSize: '0.75rem', fontWeight: 500, color: '#64748b' }}>days</span>
                        </div>
                      )}
                      <div style={{ fontSize: '0.65rem', color: '#64748b', marginTop: '2px' }}>
                        {isCustom ? `Standard calendar total: ${daysInMonth} days` : `Calendar total for ${MONTHS[month - 1]}`}
                      </div>
                    </div>

                    {/* 2. No. of Working Days */}
                    <div style={{
                      padding: '10px',
                      background: isCustom ? '#eff6ff' : '#f8fafc',
                      borderRadius: '6px',
                      border: isCustom ? '1.5px solid #93c5fd' : '1px solid #e2e8f0'
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div style={{ fontSize: '0.7rem', color: isCustom ? '#1d4ed8' : '#64748b', fontWeight: 700 }}>
                          2. {isCustom ? 'Paid Working Days' : 'No. of Working Days'}
                        </div>
                        {isCustom && (
                          <span style={{ fontSize: '0.6rem', background: '#dbeafe', color: '#1e40af', padding: '1px 5px', borderRadius: '3px', fontWeight: 700 }}>EDITABLE</span>
                        )}
                      </div>
                      {isCustom ? (
                        <div style={{ marginTop: '4px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <input
                            type="number"
                            value={customPaidDays}
                            onChange={(e) => {
                              setCustomPaidDays(e.target.value)
                              setCustomNetManual('')
                            }}
                            placeholder={String(paidWorkingDays)}
                            style={{
                              width: '100%',
                              padding: '3px 6px',
                              fontSize: '1.05rem',
                              fontWeight: 800,
                              color: '#0284c7',
                              border: '1px solid #93c5fd',
                              borderRadius: '4px',
                              background: '#ffffff'
                            }}
                          />
                          <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#0284c7', whiteSpace: 'nowrap' }}>paid</span>
                        </div>
                      ) : (
                        <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0284c7', marginTop: '2px' }}>
                          {totalWorkingDays} <span style={{ fontSize: '0.72rem', fontWeight: 600, color: '#0284c7' }}>({paidWorkingDays} paid)</span>
                        </div>
                      )}
                      <div style={{ fontSize: '0.65rem', color: isCustom ? '#1e40af' : '#0369a1', marginTop: '2px', fontWeight: 600 }}>
                        {isCustom ? `Standard: ${paidWorkingDays} paid / ${totalWorkingDays} total` : `${presentWorkingDays} Worked • ${onLeaveWorkingDays} on Leave ${unpaidAbsenceDays > 0 ? `• ${unpaidAbsenceDays} LOP` : ''}`}
                      </div>
                    </div>

                    {/* 3. Gross Salary */}
                    <div style={{
                      padding: '10px',
                      background: isCustom ? '#f0fdf4' : '#f8fafc',
                      borderRadius: '6px',
                      border: isCustom ? '1.5px solid #86efac' : '1px solid #e2e8f0'
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div style={{ fontSize: '0.7rem', color: isCustom ? '#15803d' : '#64748b', fontWeight: 700 }}>
                          3. Gross Salary {isCustom ? '(₹)' : ''}
                        </div>
                        {isCustom && (
                          <span style={{ fontSize: '0.6rem', background: '#dcfce7', color: '#166534', padding: '1px 5px', borderRadius: '3px', fontWeight: 700 }}>EDITABLE</span>
                        )}
                      </div>
                      {isCustom ? (
                        <div style={{ marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <span style={{ fontSize: '0.9rem', fontWeight: 800, color: '#15803d' }}>₹</span>
                          <input
                            type="number"
                            value={customGross}
                            onChange={(e) => {
                              setCustomGross(e.target.value)
                              setCustomNetManual('')
                            }}
                            placeholder={String(monthlyGross)}
                            style={{
                              width: '100%',
                              padding: '3px 6px',
                              fontSize: '1.05rem',
                              fontWeight: 800,
                              color: '#15803d',
                              border: '1px solid #86efac',
                              borderRadius: '4px',
                              background: '#ffffff'
                            }}
                          />
                        </div>
                      ) : (
                        <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#15803d', marginTop: '2px' }}>
                          ₹{monthlyGross.toLocaleString('en-IN')}
                        </div>
                      )}
                      <div style={{ fontSize: '0.65rem', color: '#166534', marginTop: '2px' }}>
                        {isCustom ? `Standard Gross: ₹${monthlyGross.toLocaleString('en-IN')}` : `Annual CTC: ₹${(selectedEmployee.salaryGross || 0).toLocaleString('en-IN')}`}
                      </div>
                    </div>

                    {/* 4. Per-Day Income */}
                    <div style={{
                      padding: '10px',
                      background: isCustom ? '#eff6ff' : '#f8fafc',
                      borderRadius: '6px',
                      border: isCustom ? '1.5px solid #93c5fd' : '1px solid #e2e8f0'
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div style={{ fontSize: '0.7rem', color: isCustom ? '#1d4ed8' : '#64748b', fontWeight: 700 }}>
                          4. Per-Day Income ({drawerRateBasis === 'BASIC' ? 'Basic' : 'Gross'}) {isCustom ? '(₹)' : ''}
                        </div>
                        {isCustom && (
                          <span style={{ fontSize: '0.6rem', background: '#dbeafe', color: '#1e40af', padding: '1px 5px', borderRadius: '3px', fontWeight: 700 }}>EDITABLE</span>
                        )}
                      </div>
                      {isCustom ? (
                        <div style={{ marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <span style={{ fontSize: '0.9rem', fontWeight: 800, color: '#0f172a' }}>₹</span>
                          <input
                            type="number"
                            step="0.01"
                            value={customPerDayIncome !== '' ? customPerDayIncome : activePerDayIncome}
                            onChange={(e) => {
                              setCustomPerDayIncome(e.target.value)
                              setCustomNetManual('')
                            }}
                            placeholder={String(activePerDayIncome)}
                            style={{
                              width: '100%',
                              padding: '3px 6px',
                              fontSize: '1.05rem',
                              fontWeight: 800,
                              color: '#0f172a',
                              border: '1px solid #93c5fd',
                              borderRadius: '4px',
                              background: '#ffffff'
                            }}
                          />
                        </div>
                      ) : (
                        <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', marginTop: '2px' }}>
                          ₹{activePerDayIncome.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                        </div>
                      )}
                      <div style={{ fontSize: '0.65rem', color: '#475569', marginTop: '2px' }}>
                        {isCustom ? `Formula: ${drawerRateBasis === 'BASIC' ? 'Basic' : 'Gross'} (₹${effectiveCustomBase.toLocaleString('en-IN')}) ÷ ${activeDaysDivisor} days (editable)` : (calcMethod === 'working_days' ? `Formula: ${drawerRateBasis === 'BASIC' ? 'Basic' : 'Gross'} ÷ ${totalWorkingDays} work days` : `Formula: ${drawerRateBasis === 'BASIC' ? 'Basic' : 'Gross'} (₹${baseSalaryForRate.toLocaleString('en-IN')}) ÷ ${daysInMonth} days in month`)}
                      </div>
                    </div>

                    {/* 5. Deductions */}
                    <div style={{
                      padding: '10px',
                      background: isCustom ? '#fef2f2' : '#fef2f2',
                      borderRadius: '6px',
                      border: isCustom ? '1.5px solid #fca5a5' : '1px solid #fecaca'
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div style={{ fontSize: '0.7rem', color: '#991b1b', fontWeight: 700 }}>
                          5. Deductions {isCustom ? '(₹)' : '(-2200)'}
                        </div>
                        {isCustom && (
                          <span style={{ fontSize: '0.6rem', background: '#fee2e2', color: '#b91c1c', padding: '1px 5px', borderRadius: '3px', fontWeight: 700 }}>EDITABLE</span>
                        )}
                      </div>
                      {isCustom ? (
                        <div style={{ marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <span style={{ fontSize: '0.9rem', fontWeight: 800, color: '#dc2626' }}>-₹</span>
                          <input
                            type="number"
                            value={customDeductions}
                            onChange={(e) => {
                              setCustomDeductions(e.target.value)
                              setCustomNetManual('')
                            }}
                            placeholder={String(totalStandardDeductions)}
                            style={{
                              width: '100%',
                              padding: '3px 6px',
                              fontSize: '1.05rem',
                              fontWeight: 800,
                              color: '#dc2626',
                              border: '1px solid #fca5a5',
                              borderRadius: '4px',
                              background: '#ffffff'
                            }}
                          />
                        </div>
                      ) : (
                        <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#dc2626', marginTop: '2px' }}>
                          -₹{totalStandardDeductions.toLocaleString('en-IN')}
                        </div>
                      )}
                      <div style={{ fontSize: '0.65rem', color: '#b91c1c', marginTop: '2px' }}>
                        {isCustom ? `Standard: -₹${totalStandardDeductions.toLocaleString('en-IN')}` : `PF ₹2,000 + PT ₹200 ${unpaidAbsenceDays > 0 ? `+ LOP ₹${lopDeduction.toLocaleString('en-IN')}` : ''}`}
                      </div>
                    </div>

                    {/* 6. Net Salary for Month */}
                    <div style={{
                      padding: '10px',
                      background: isCustom ? '#f0fdf4' : '#f0fdf4',
                      borderRadius: '6px',
                      border: isCustom ? '1.5px solid #86efac' : '1px solid #bbf7d0'
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div style={{ fontSize: '0.7rem', color: '#166534', fontWeight: 700 }}>
                          6. Net Salary for Month
                        </div>
                        {isCustom && (
                          <span style={{ fontSize: '0.6rem', background: '#dcfce7', color: '#15803d', padding: '1px 5px', borderRadius: '3px', fontWeight: 700 }}>EDITABLE</span>
                        )}
                      </div>
                      {isCustom ? (
                        <div style={{ marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <span style={{ fontSize: '0.9rem', fontWeight: 900, color: '#15803d' }}>₹</span>
                          <input
                            type="number"
                            value={customNetManual !== '' ? customNetManual : activeCalculatedNet}
                            onChange={(e) => {
                              setCustomNetManual(e.target.value)
                            }}
                            placeholder={String(activeCalculatedNet)}
                            style={{
                              width: '100%',
                              padding: '3px 6px',
                              fontSize: '1.05rem',
                              fontWeight: 900,
                              color: '#15803d',
                              border: '1px solid #86efac',
                              borderRadius: '4px',
                              background: '#ffffff'
                            }}
                          />
                        </div>
                      ) : (
                        <div style={{ fontSize: '1.35rem', fontWeight: 900, color: '#15803d', marginTop: '2px' }}>
                          ₹{activeCalculatedNet.toLocaleString('en-IN')}
                        </div>
                      )}
                      <div style={{ fontSize: '0.65rem', color: '#15803d', fontWeight: 600, marginTop: '2px' }}>
                        ✓ Syncs to Net Disbursed Pay
                      </div>
                    </div>

                  </div>
                </div>
              )}

              {/* 4. Net Salary Input */}
              <div className="sal-field">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                  <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#1e293b', margin: 0 }}>
                    4. Net Disbursed Salary (₹)
                  </label>
                  <span style={{ fontSize: '0.72rem', color: '#15803d', fontWeight: 600 }}>
                    ✓ Real-time calculated: {activePaidDays} Paid Days × ₹{activePerDayIncome.toFixed(2)} - Deductions (₹{activeDeductions.toLocaleString('en-IN')})
                  </span>
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <input
                    type="number"
                    placeholder="Auto-calculated net monthly pay"
                    value={netSalary}
                    onChange={e => setNetSalary(e.target.value)}
                    style={{ fontSize: '0.92rem', height: '40px', fontWeight: 800, color: '#15803d', flex: 1 }}
                  />
                  {selectedEmployee && (
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button
                        type="button"
                        onClick={() => {
                          setAutoPrintRequested(false)
                          setShowPreviewModal(true)
                        }}
                        style={{
                          padding: '0 14px',
                          background: '#eff6ff',
                          border: '1px solid #bfdbfe',
                          borderRadius: '6px',
                          color: '#2563eb',
                          fontWeight: 700,
                          fontSize: '0.82rem',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          cursor: 'pointer',
                          whiteSpace: 'nowrap'
                        }}
                      >
                        <Eye size={15} /> Preview Payslip
                      </button>
                      <button
                        type="button"
                        onClick={handleOpenPrintPayslip}
                        style={{
                          padding: '0 16px',
                          background: '#16a34a',
                          border: 'none',
                          borderRadius: '6px',
                          color: '#ffffff',
                          fontWeight: 700,
                          fontSize: '0.82rem',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          cursor: 'pointer',
                          whiteSpace: 'nowrap',
                          boxShadow: '0 2px 6px rgba(22,163,74,0.3)'
                        }}
                      >
                        <Printer size={15} /> Print / Save Salary Slip
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* 5. Payslip PDF Document Upload (Optional if auto-generating) */}
              <div className="sal-field">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                  <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#1e293b', margin: 0 }}>
                    5. Payslip PDF Document <span style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 500 }}>(Optional — System can auto-generate)</span>
                  </label>
                </div>
                <div style={{
                  border: file ? '2px solid #22c55e' : '2px dashed #94a3b8',
                  borderRadius: '10px',
                  padding: '16px',
                  background: file ? '#f0fdf4' : '#f8fafc',
                  textAlign: 'center',
                  cursor: 'pointer',
                  position: 'relative',
                  transition: 'all 0.2s ease'
                }}>
                  <input
                    type="file"
                    accept="application/pdf"
                    onChange={handleFileChange}
                    style={{
                      position: 'absolute',
                      inset: 0,
                      opacity: 0,
                      cursor: 'pointer'
                    }}
                  />
                  {file ? (
                    <div>
                      <CheckCircle size={26} style={{ color: '#16a34a', margin: '0 auto 4px' }} />
                      <p style={{ margin: '2px 0 0', fontSize: '0.85rem', fontWeight: 700, color: '#15803d' }}>
                        📄 {file.name}
                      </p>
                      <p style={{ margin: '2px 0 0', fontSize: '0.72rem', color: '#64748b' }}>
                        {(file.size / 1024).toFixed(1)} KB — Click to replace or click "Preview Payslip" to view
                      </p>
                    </div>
                  ) : (
                    <div>
                      <FileText size={26} style={{ color: '#3b82f6', margin: '0 auto 4px' }} />
                      <p style={{ margin: '2px 0 0', fontSize: '0.85rem', fontWeight: 700, color: '#1e293b' }}>
                        Click or Drag &amp; Drop PDF Payslip
                      </p>
                      <p style={{ margin: '2px 0 0', fontSize: '0.72rem', color: '#64748b' }}>
                        Upload external PDF or leave blank to auto-generate official payslip
                      </p>
                    </div>
                  )}
                </div>
              </div>

            </div>
          </div>

          {/* Modal Footer */}
          <div className="sal-modal-footer" style={{ padding: '14px 24px', background: '#f8fafc', borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', gap: '8px' }}>
              {selectedEmployee && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setAutoPrintRequested(false)
                      setShowPreviewModal(true)
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '8px 14px',
                      background: '#ffffff',
                      border: '1px solid #cbd5e1',
                      borderRadius: '6px',
                      fontSize: '0.82rem',
                      fontWeight: 700,
                      color: '#334155',
                      cursor: 'pointer'
                    }}
                  >
                    <Eye size={15} style={{ color: '#2563eb' }} /> Preview Payslip
                  </button>
                  <button
                    type="button"
                    onClick={handleOpenPrintPayslip}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '8px 18px',
                      background: '#16a34a',
                      border: 'none',
                      borderRadius: '6px',
                      fontSize: '0.82rem',
                      fontWeight: 700,
                      color: '#ffffff',
                      cursor: 'pointer',
                      boxShadow: '0 2px 6px rgba(22,163,74,0.3)'
                    }}
                  >
                    <Printer size={15} /> Print / Save Salary Slip
                  </button>
                </>
              )}
            </div>

            <div style={{ display: 'flex', gap: '12px' }}>
              <button className="sal-btn-cancel" onClick={onClose} style={{ padding: '8px 18px', fontSize: '0.82rem' }}>
                Cancel
              </button>
              <button 
                className="sal-btn-save sal-btn-success" 
                onClick={handleSavePayslip} 
                disabled={uploading || (!autoDetect && !employeeId)}
                style={{ padding: '8px 24px', fontSize: '0.82rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}
              >
                {uploading ? (
                  <>
                    <RefreshCw size={14} className="animate-spin" /> Syncing to Portal...
                  </>
                ) : file ? (
                  'Upload & Sync to Portal'
                ) : (
                  'Generate & Sync to Portal'
                )}
              </button>
            </div>
          </div>

        </div>
      </div>

      {/* Payslip Preview Modal (Interactive) */}
      {showPreviewModal && selectedEmployee && (
        <PayslipPreviewModal
          employee={selectedEmployee}
          month={month}
          year={year}
          calcData={previewCalcData}
          onClose={() => {
            setShowPreviewModal(false)
            setAutoPrintRequested(false)
          }}
          uploadedFile={file}
          autoPrint={autoPrintRequested}
        />
      )}

      {/* Payslip Print Fallback (triggers if user presses Ctrl+P directly while generator modal is open) */}
      {!showPreviewModal && selectedEmployee && (
        <div className="print-only-payslip-wrapper">
          <PayslipPreviewModal
            employee={selectedEmployee}
            month={month}
            year={year}
            calcData={previewCalcData}
            onClose={() => {}}
            uploadedFile={file}
          />
        </div>
      )}
    </>
  )
}

// ─── Main Salary Page ────────────────────────────────────────────────────────
export default function Salary() {
  const [tab, setTab] = useState<'overview' | 'payroll' | 'advances'>('overview')
  const [employees, setEmployees] = useState<EmployeeSalary[]>([])
  const [payrollRecords, setPayrollRecords] = useState<PayrollRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [payrollLoading, setPayrollLoading] = useState(false)
  const [generating, setGenerating] = useState(false)
  const [editEmp, setEditEmp] = useState<EmployeeSalary | null>(null)
  const [search, setSearch] = useState('')
  const [selectedMonth, setSelectedMonth] = useState(currentMonth)
  const [selectedYear, setSelectedYear] = useState(currentYear)
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null)
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [showUpload, setShowUpload] = useState(false)
  const [exportingExcel, setExportingExcel] = useState(false)

  // Daily Salary state
  const [dailySalaryModalOpen, setDailySalaryModalOpen] = useState(false)
  const [loadingDailySalary, setLoadingDailySalary] = useState(false)
  const [recalculatingDaily, setRecalculatingDaily] = useState(false)
  const [selectedDailyReason, setSelectedDailyReason] = useState<{
    employeeId: string
    employeeName: string
    day: number
    amount: number
    status: string
    remark: string
  } | null>(null)
  const [manualAttStatus, setManualAttStatus] = useState<'PRESENT' | 'HALF_DAY'>('PRESENT')
  const [manualAttNotes, setManualAttNotes] = useState('')
  const [savingManualAtt, setSavingManualAtt] = useState(false)
  const [dailySalaryData, setDailySalaryData] = useState<{
    month: number
    year: number
    daysInMonth: number
    lastCalculatedAt: string | null
    rows: Array<{
      employeeId: string
      employeeCode: string
      employeeName: string
      monthlySalary: number
      dailyRate: number
      days: Record<number, { status: string; netDayAmount: number; earnedAmount: number; penaltyAmount: number; remark: string | null }>
      totalEarned: number
      totalPenalty: number
      netPayable: number
    }>
  } | null>(null)

  const handleOpenDailySalary = async () => {
    setDailySalaryModalOpen(true)
    setLoadingDailySalary(true)
    try {
      const res = await payrollApi.getDailySalary(selectedMonth, selectedYear)
      setDailySalaryData(res.data?.data || null)
    } catch (err: any) {
      showToast(err?.response?.data?.message || 'Failed to load daily salary sheet', 'error')
    } finally {
      setLoadingDailySalary(false)
    }
  }

  const handleRecalculateDailySalary = async () => {
    setRecalculatingDaily(true)
    try {
      const res = await payrollApi.calculateDailySalary(selectedMonth, selectedYear)
      setDailySalaryData(res.data?.data || null)
      showToast('Daily salary recalculated from HRMS attendance')
    } catch (err: any) {
      showToast(err?.response?.data?.message || 'Failed to recalculate daily salary', 'error')
    } finally {
      setRecalculatingDaily(false)
    }
  }

  const handleDownloadDailySalaryExcel = () => {
    if (!dailySalaryData) return
    const shortMonths = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
    const monthLabel = `${shortMonths[(dailySalaryData.month - 1)] || dailySalaryData.month}-${dailySalaryData.year}`
    const dayCols = Array.from({ length: dailySalaryData.daysInMonth }, (_, i) => String(i + 1))

    const headers = [
      'Employee Name',
      monthLabel,
      'Month Salary',
      ...dayCols,
      'Total Earned',
      'Weekend Penalty',
      'Net Payable',
      'Comments / Reasons',
    ]

    const csvEscape = (val: unknown) => {
      const s = val === null || val === undefined ? '' : String(val)
      if (s.includes(',') || s.includes('"') || s.includes('\n')) {
        return `"${s.replace(/"/g, '""')}"`
      }
      return s
    }

    const csvLines = [
      headers.map(csvEscape).join(','),
      ...dailySalaryData.rows.map((r) => {
        const comments: string[] = []
        const perDay = dayCols.map((dStr) => {
          const dNum = Number(dStr)
          const cell = r.days[dNum]
          if (!cell) return ''
          if (
            cell.remark &&
            (cell.status === 'HALF_DAY' ||
              cell.status === 'ABSENT' ||
              cell.status === 'ON_LEAVE' ||
              cell.penaltyAmount > 0 ||
              cell.remark.includes('—'))
          ) {
            comments.push(`Day ${dNum}: ${cell.remark}`)
          }
          return cell.netDayAmount
        })
        return [
          r.employeeName,
          r.employeeCode,
          r.monthlySalary,
          ...perDay,
          r.totalEarned,
          r.totalPenalty,
          r.netPayable,
          comments.join(' | '),
        ].map(csvEscape).join(',')
      }),
    ]

    const csvContent = '\uFEFF' + csvLines.join('\r\n')
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `Daily_Salary_${monthLabel}.csv`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    showToast(`Downloaded Daily Salary Excel for ${monthLabel} (${dailySalaryData.rows.length} employees)`)
  }

  // Advance state
  const [advances, setAdvances] = useState<SalaryAdvance[]>([])
  const [advanceStats, setAdvanceStats] = useState<AdvanceStats | null>(null)
  const [advanceLoading, setAdvanceLoading] = useState(false)
  const [advanceStatusFilter, setAdvanceStatusFilter] = useState('ALL')
  const [showCreateAdvance, setShowCreateAdvance] = useState(false)
  const [rejectModal, setRejectModal] = useState<{ id: string } | null>(null)
  const [rejectReason, setRejectReason] = useState('')
  const [repayModal, setRepayModal] = useState<{ id: string; outstanding: number } | null>(null)
  const [repayAmount, setRepayAmount] = useState('')
  const [advanceForm, setAdvanceForm] = useState({
    employeeId: '', amount: '', reason: '', repaymentMonths: '3', notes: ''
  })
  const [advanceSaving, setAdvanceSaving] = useState(false)

  const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3500)
  }

  const handleDownloadMonthlySalaryExcel = async () => {
    setExportingExcel(true)
    try {
      type ExportRow = {
        clientCode: string
        paymentType: string
        accountNumber: string
        amount: number
        beneficiaryName: string
        beneficiaryBank: string
        ifscCode: string
        creditNarration: string
      }

      let rows: ExportRow[] = []
      try {
        const res = await payrollApi.exportMonthlyBankSheet(selectedMonth, selectedYear)
        rows = res.data?.data || []
      } catch {
        // Fallback when backend endpoint isn't deployed yet: calculate from loaded employees + attendanceApi.list
        const attRes = await attendanceApi
          .list({ month: selectedMonth, year: selectedYear, limit: 10000 })
          .catch(() => ({ data: { data: [] as AttendanceItem[] } }))
        const attAll: AttendanceItem[] = attRes.data?.data || []
        const attByEmp = new Map<string, AttendanceItem[]>()
        for (const a of attAll) {
          const list = attByEmp.get(a.employeeId) || []
          list.push(a)
          attByEmp.set(a.employeeId, list)
        }

        const daysInMonth = new Date(selectedYear, selectedMonth, 0).getDate()
        const now = new Date()
        const curYear = now.getFullYear()
        const curMonth = now.getMonth() + 1
        const curDay = now.getDate()
        const isPastMonth = selectedYear < curYear || (selectedYear === curYear && selectedMonth < curMonth)
        const isCurrentMonth = selectedYear === curYear && selectedMonth === curMonth

        rows = employees.map((emp) => {
          const attList = attByEmp.get(emp.id) || []
          let totalWorkingDays = 0
          let presentWorkingDays = 0
          let onLeaveWorkingDays = 0

          for (let d = 1; d <= daysInMonth; d++) {
            const dayOfWeek = new Date(selectedYear, selectedMonth - 1, d).getDay()
            if (dayOfWeek === 0 || dayOfWeek === 6) continue
            totalWorkingDays++
            const dateStr = `${selectedYear}-${String(selectedMonth).padStart(2, '0')}-${String(d).padStart(2, '0')}`
            const isPastDate = isPastMonth || (isCurrentMonth && d <= curDay)
            const attRec = attList.find((a) => String(a.date).split('T')[0] === dateStr)

            if (dayOfWeek === 5 || dayOfWeek === 1) {
              if (attRec && attRec.status === 'PRESENT') presentWorkingDays++
              else if ((attRec && (attRec.status === 'ON_LEAVE' || attRec.status === 'ABSENT')) || (isPastDate && !attRec)) onLeaveWorkingDays++
              else presentWorkingDays++
            } else {
              if (attRec && attRec.status === 'PRESENT') presentWorkingDays++
              else if (attRec && attRec.status === 'HALF_DAY') presentWorkingDays += 0.5
              else if (attRec && attRec.status === 'ON_LEAVE') onLeaveWorkingDays++
              else if (isPastDate && (!attRec || attRec.status === 'ABSENT')) { /* LOP */ }
              else presentWorkingDays++
            }
          }

          const paidWorkingDays = presentWorkingDays + onLeaveWorkingDays
          const monthlyGross = Math.round((emp.salaryGross || 0) / 12)
          const perDayIncome = totalWorkingDays > 0 ? Math.round((monthlyGross / totalWorkingDays) * 100) / 100 : 0
          const standardDeductions = monthlyGross > 0 ? 2200 : 0
          const amount = Math.max(0, Math.round(paidWorkingDays * perDayIncome - standardDeductions))

          const details = emp.payrollDetails
          const ifsc = (details?.ifscCode || '').trim().toUpperCase()
          const bankName = (details?.bankName || '').trim()
          const rawPaymentType = (details?.paymentType || '').trim().toUpperCase()

          let paymentType = 'NEFT'
          if (['NEFT', 'IMPS', 'IFT', 'RTGS'].includes(rawPaymentType)) {
            paymentType = rawPaymentType
          } else if (ifsc.startsWith('KKBK') || bankName.toLowerCase().includes('kotak')) {
            paymentType = 'IFT'
          }

          return {
            clientCode: 'VRPITECH87',
            productCode: 'VPAY',
            drAcNo: '9010672087',
            paymentType,
            accountNumber: details?.accountNumber || '',
            amount,
            beneficiaryName: `${emp.firstName} ${emp.lastName}`.trim(),
            beneficiaryBank: bankName,
            ifscCode: ifsc,
            creditNarration: 'SALARY',
          }
        })
      }

      const headers = [
        'Client_Code', 'Product_Code', 'Payment_Type', 'Payment_Ref_No.', 'Payment_Date',
        'Instrument Date', 'Dr_Ac_No', 'Amount', 'Bank_Code_Indicator', 'Beneficiary_Code',
        'Beneficiary_Name', 'Beneficiary_Bank', 'Beneficiary_Branch / IFSC Code', 'Beneficiary_Acc_No',
        'Location', 'Print_Location', 'Instrument_Number', 'Ben_Add1', 'Ben_Add2', 'Ben_Add3',
        'Ben_Add4', 'Beneficiary_Email', 'Beneficiary_Mobile', 'Debit_Narration', 'Credit_Narration',
        'Payment Details 1', 'Payment Details 2', 'Payment Details 3', 'Payment Details 4',
        'Enrichment_1', 'Enrichment_2', 'Enrichment_3', 'Enrichment_4', 'Enrichment_5',
        'Enrichment_6', 'Enrichment_7', 'Enrichment_8', 'Enrichment_9', 'Enrichment_10',
        'Enrichment_11', 'Enrichment_12', 'Enrichment_13', 'Enrichment_14', 'Enrichment_15',
        'Enrichment_16', 'Enrichment_17', 'Enrichment_18', 'Enrichment_19', 'Enrichment_20',
      ]

      const csvEscape = (val: string | number) => {
        const s = String(val ?? '')
        if (s.includes(',') || s.includes('"') || s.includes('\n')) {
          return `"${s.replace(/"/g, '""')}"`
        }
        return s
      }

      const csvLines = [
        headers.map(csvEscape).join(','),
        ...rows.map((r) => {
          const cols = new Array(headers.length).fill('')
          cols[0] = 'VRPITECH87'             // Client_Code
          cols[1] = 'VPAY'                   // Product_Code
          cols[2] = r.paymentType || ''      // Payment_Type
          cols[6] = '9010672087'             // Dr_Ac_No
          cols[7] = r.amount ?? 0            // Amount (attendance-calculated)
          cols[10] = r.beneficiaryName || '' // Beneficiary_Name
          cols[11] = r.beneficiaryBank || '' // Beneficiary_Bank
          cols[12] = r.ifscCode || ''        // Beneficiary_Branch / IFSC Code
          cols[13] = r.accountNumber || ''   // Beneficiary_Acc_No
          cols[24] = r.creditNarration || 'SALARY' // Credit_Narration
          return cols.map(csvEscape).join(',')
        }),
      ]

      const csvContent = '\uFEFF' + csvLines.join('\r\n')
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      const monthName = MONTHS[selectedMonth - 1] || String(selectedMonth)
      a.href = url
      a.download = `Salary_Sheet_${monthName}_${selectedYear}.csv`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
      showToast(`Downloaded ${monthName} ${selectedYear} Salary Excel (${rows.length} employees)`)
    } catch (err: any) {
      showToast(err?.response?.data?.message || 'Failed to download salary Excel sheet', 'error')
    } finally {
      setExportingExcel(false)
    }
  }

  // Load employees with salary
  const loadEmployees = async () => {
    setLoading(true)
    try {
      const res = await payrollApi.getEmployeeSalaries()
      setEmployees(res.data.data)
    } catch {
      showToast('Failed to load salary data', 'error')
    } finally {
      setLoading(false)
    }
  }

  // Load payroll records for selected month/year
  const loadPayroll = async () => {
    setPayrollLoading(true)
    try {
      const res = await payrollApi.getPayrollRecords(selectedMonth, selectedYear)
      setPayrollRecords(res.data.data)
    } catch {
      showToast('Failed to load payroll records', 'error')
    } finally {
      setPayrollLoading(false)
    }
  }

  useEffect(() => { loadEmployees() }, [])
  useEffect(() => { if (tab === 'payroll') loadPayroll() }, [tab, selectedMonth, selectedYear])
  useEffect(() => { if (tab === 'advances') loadAdvances() }, [tab, advanceStatusFilter])

  const loadAdvances = async () => {
    setAdvanceLoading(true)
    try {
      const [listRes, statsRes] = await Promise.all([
        payrollApi.listAdvances(advanceStatusFilter === 'ALL' ? undefined : advanceStatusFilter),
        payrollApi.getAdvanceStats(),
      ])
      setAdvances(listRes.data.data)
      setAdvanceStats(statsRes.data.data)
    } catch {
      showToast('Failed to load advance data', 'error')
    } finally {
      setAdvanceLoading(false)
    }
  }

  const handleCreateAdvance = async () => {
    if (!advanceForm.employeeId || !advanceForm.amount || !advanceForm.reason) {
      showToast('Employee, amount and reason are required', 'error')
      return
    }
    setAdvanceSaving(true)
    try {
      await payrollApi.createAdvance({
        employeeId: advanceForm.employeeId,
        amount: Number(advanceForm.amount),
        reason: advanceForm.reason,
        repaymentMonths: Number(advanceForm.repaymentMonths) || 3,
        notes: advanceForm.notes || undefined,
      })
      setShowCreateAdvance(false)
      setAdvanceForm({ employeeId: '', amount: '', reason: '', repaymentMonths: '3', notes: '' })
      showToast('Advance request created')
      await loadAdvances()
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Failed to create advance', 'error')
    } finally {
      setAdvanceSaving(false)
    }
  }

  const handleAdvanceAction = async (action: () => Promise<any>, successMsg: string) => {
    try {
      await action()
      showToast(successMsg)
      await loadAdvances()
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Action failed', 'error')
    }
  }

  const handleGenerate = async () => {
    setGenerating(true)
    try {
      const res = await payrollApi.generatePayroll(selectedMonth, selectedYear)
      showToast(res.data.message || 'Payroll generated successfully')
      await loadPayroll()
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Failed to generate payroll', 'error')
    } finally {
      setGenerating(false)
    }
  }

  const handleMarkPaid = async (id: string) => {
    try {
      await payrollApi.markAsPaid(id)
      showToast('Marked as paid')
      await loadPayroll()
    } catch {
      showToast('Failed to update status', 'error')
    }
  }

  // Stats
  const totalPayroll = employees.reduce((s, e) => s + (e.salaryGross || 0), 0)
  const activeCount = employees.filter(e => e.status === 'ACTIVE').length
  const avgSalary = activeCount ? Math.round(employees.reduce((s, e) => s + e.salaryGross, 0) / activeCount) : 0
  const pfEnrolled = employees.filter(e => e.payrollDetails?.pfEnabled).length

  const filtered = employees.filter(e => {
    const q = search.toLowerCase()
    return (
      e.firstName.toLowerCase().includes(q) ||
      e.lastName.toLowerCase().includes(q) ||
      e.email.toLowerCase().includes(q) ||
      e.employeeCode.toLowerCase().includes(q) ||
      (e.department?.name || '').toLowerCase().includes(q)
    )
  })

  const totalNetPayroll = payrollRecords.reduce((s, r) => s + r.netSalary, 0)
  const paidCount = payrollRecords.filter(r => r.status === 'PAID').length

  return (
    <div className="sal-page">
      {/* Toast */}
      {toast && (
        <div className={`sal-toast ${toast.type}`}>
          {toast.type === 'success' ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
          {toast.msg}
        </div>
      )}

      {/* Edit Modal */}
      {editEmp && (
        <EditSalaryModal
          emp={editEmp}
          onClose={() => setEditEmp(null)}
          onSaved={loadEmployees}
        />
      )}

      {/* Reject Modal */}
      {rejectModal && (
        <div className="sal-overlay">
          <div className="sal-modal sal-modal-sm">
            <div className="sal-modal-header">
              <h2>Reject Advance Request</h2>
              <button className="sal-close-btn" onClick={() => { setRejectModal(null); setRejectReason(''); }}><X size={20} /></button>
            </div>
            <div className="sal-modal-body">
              <div className="sal-field">
                <label>Reason for Rejection</label>
                <input
                  autoFocus
                  type="text"
                  placeholder="e.g. Ineligible based on policy"
                  value={rejectReason}
                  onChange={e => setRejectReason(e.target.value)}
                />
              </div>
            </div>
            <div className="sal-modal-footer">
              <button className="sal-btn-cancel" onClick={() => { setRejectModal(null); setRejectReason(''); }}>Cancel</button>
              <button
                className="sal-btn-save sal-btn-danger"
                disabled={!rejectReason}
                onClick={() => {
                  handleAdvanceAction(
                    () => payrollApi.rejectAdvance(rejectModal.id, rejectReason),
                    'Advance request rejected'
                  )
                  setRejectModal(null)
                  setRejectReason('')
                }}
              >Reject Request</button>
            </div>
          </div>

          {selectedDailyReason && (
            <div
              onClick={() => setSelectedDailyReason(null)}
              style={{
                position: 'fixed',
                inset: 0,
                background: 'rgba(15, 23, 42, 0.45)',
                zIndex: 1300,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: 16,
              }}
            >
              <div
                onClick={(e) => e.stopPropagation()}
                style={{
                  background: '#ffffff',
                  borderRadius: 14,
                  width: '100%',
                  maxWidth: 420,
                  padding: '16px 18px',
                  boxShadow: '0 20px 50px rgba(15,23,42,0.3)',
                  border: '1px solid #e2e8f0',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong style={{ fontSize: 14, color: '#0f172a' }}>
                    {selectedDailyReason.employeeName} — Day {selectedDailyReason.day}
                  </strong>
                  <button
                    type="button"
                    onClick={() => setSelectedDailyReason(null)}
                    style={{ border: 'none', background: '#f1f5f9', borderRadius: 6, padding: '3px 8px', cursor: 'pointer', fontWeight: 700 }}
                  >
                    Close
                  </button>
                </div>
                <div style={{ fontSize: 12, color: '#475569' }}>
                  Status: <strong>{selectedDailyReason.status}</strong> · Amount: <strong>₹{selectedDailyReason.amount.toLocaleString('en-IN')}</strong>
                </div>
                <div style={{ padding: '10px 12px', borderRadius: 9, background: '#f8fafc', border: '1px solid #e2e8f0', fontSize: 12.5, color: '#1e293b', lineHeight: 1.5 }}>
                  {selectedDailyReason.remark}
                </div>

                {/* Mark Manual Attendance right from Daily Salary cell */}
                {(selectedDailyReason.status === 'ABSENT' ||
                  selectedDailyReason.status === 'ON_LEAVE' ||
                  selectedDailyReason.status === 'NOT_CALCULATED' ||
                  selectedDailyReason.amount <= 0) &&
                  dailySalaryData && (
                    <div style={{ marginTop: 4, paddingTop: 10, borderTop: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <div style={{ fontSize: 12, fontWeight: 800, color: '#0f172a' }}>
                        Add Manual Attendance for Day {selectedDailyReason.day}
                      </div>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <select
                          value={manualAttStatus}
                          onChange={(e) => setManualAttStatus(e.target.value as 'PRESENT' | 'HALF_DAY')}
                          style={{ padding: '6px 8px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 12, fontWeight: 600 }}
                        >
                          <option value="PRESENT">Present (Full Day)</option>
                          <option value="HALF_DAY">Half Day (50%)</option>
                        </select>
                        <input
                          type="text"
                          placeholder="Reason / note (optional)"
                          value={manualAttNotes}
                          onChange={(e) => setManualAttNotes(e.target.value)}
                          style={{ flex: 1, padding: '6px 9px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 12 }}
                        />
                      </div>
                      <button
                        type="button"
                        disabled={savingManualAtt}
                        onClick={async () => {
                          if (!dailySalaryData) return
                          setSavingManualAtt(true)
                          try {
                            const dateStr = `${dailySalaryData.year}-${String(dailySalaryData.month).padStart(2, '0')}-${String(selectedDailyReason.day).padStart(2, '0')}`
                            await attendanceApi.manualClockIn({
                              employeeId: selectedDailyReason.employeeId,
                              date: dateStr,
                              clockInTime: '10:00',
                              status: manualAttStatus,
                              notes: manualAttNotes.trim() || 'Marked via Daily Salary Sheet',
                            })
                            await handleRecalculateDailySalary()
                            setSelectedDailyReason(null)
                            showToast(`Manual Attendance (${manualAttStatus}) added for Day ${selectedDailyReason.day}`)
                          } catch (err: any) {
                            showToast(err?.response?.data?.message || 'Failed to add manual attendance', 'error')
                          } finally {
                            setSavingManualAtt(false)
                          }
                        }}
                        style={{
                          padding: '8px 12px',
                          borderRadius: 8,
                          border: 'none',
                          background: '#4f46e5',
                          color: '#ffffff',
                          fontSize: 12.5,
                          fontWeight: 700,
                          cursor: savingManualAtt ? 'not-allowed' : 'pointer',
                        }}
                      >
                        {savingManualAtt ? 'Saving...' : 'Save Manual Attendance & Recalculate'}
                      </button>
                    </div>
                  )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Repay Modal */}
      {repayModal && (
        <div className="sal-overlay">
          <div className="sal-modal sal-modal-sm">
            <div className="sal-modal-header">
              <h2>Record Manual Repayment</h2>
              <button className="sal-close-btn" onClick={() => { setRepayModal(null); setRepayAmount(''); }}><X size={20} /></button>
            </div>
            <div className="sal-modal-body">
              <p className="sal-hint mb-3">Outstanding Balance: <strong>₹{repayModal.outstanding.toLocaleString('en-IN')}</strong></p>
              <div className="sal-field">
                <label>Repayment Amount (₹)</label>
                <input
                  autoFocus
                  type="number"
                  placeholder="Amount"
                  value={repayAmount}
                  max={repayModal.outstanding}
                  onChange={e => setRepayAmount(e.target.value)}
                />
              </div>
            </div>
            <div className="sal-modal-footer">
              <button className="sal-btn-cancel" onClick={() => { setRepayModal(null); setRepayAmount(''); }}>Cancel</button>
              <button
                className="sal-btn-save sal-btn-success"
                disabled={!repayAmount || Number(repayAmount) <= 0 || Number(repayAmount) > repayModal.outstanding}
                onClick={() => {
                  handleAdvanceAction(
                    () => payrollApi.recordRepayment(repayModal.id, Number(repayAmount)),
                    'Repayment recorded'
                  )
                  setRepayModal(null)
                  setRepayAmount('')
                }}
              >Record Payment</button>
            </div>
          </div>

          {selectedDailyReason && (
            <div
              onClick={() => setSelectedDailyReason(null)}
              style={{
                position: 'fixed',
                inset: 0,
                background: 'rgba(15, 23, 42, 0.45)',
                zIndex: 1300,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: 16,
              }}
            >
              <div
                onClick={(e) => e.stopPropagation()}
                style={{
                  background: '#ffffff',
                  borderRadius: 14,
                  width: '100%',
                  maxWidth: 420,
                  padding: '16px 18px',
                  boxShadow: '0 20px 50px rgba(15,23,42,0.3)',
                  border: '1px solid #e2e8f0',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong style={{ fontSize: 14, color: '#0f172a' }}>
                    {selectedDailyReason.employeeName} — Day {selectedDailyReason.day}
                  </strong>
                  <button
                    type="button"
                    onClick={() => setSelectedDailyReason(null)}
                    style={{ border: 'none', background: '#f1f5f9', borderRadius: 6, padding: '3px 8px', cursor: 'pointer', fontWeight: 700 }}
                  >
                    Close
                  </button>
                </div>
                <div style={{ fontSize: 12, color: '#475569' }}>
                  Status: <strong>{selectedDailyReason.status}</strong> · Amount: <strong>₹{selectedDailyReason.amount.toLocaleString('en-IN')}</strong>
                </div>
                <div style={{ padding: '10px 12px', borderRadius: 9, background: '#f8fafc', border: '1px solid #e2e8f0', fontSize: 12.5, color: '#1e293b', lineHeight: 1.5 }}>
                  {selectedDailyReason.remark}
                </div>

                {/* Mark Manual Attendance right from Daily Salary cell */}
                {(selectedDailyReason.status === 'ABSENT' ||
                  selectedDailyReason.status === 'ON_LEAVE' ||
                  selectedDailyReason.status === 'NOT_CALCULATED' ||
                  selectedDailyReason.amount <= 0) &&
                  dailySalaryData && (
                    <div style={{ marginTop: 4, paddingTop: 10, borderTop: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <div style={{ fontSize: 12, fontWeight: 800, color: '#0f172a' }}>
                        Add Manual Attendance for Day {selectedDailyReason.day}
                      </div>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <select
                          value={manualAttStatus}
                          onChange={(e) => setManualAttStatus(e.target.value as 'PRESENT' | 'HALF_DAY')}
                          style={{ padding: '6px 8px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 12, fontWeight: 600 }}
                        >
                          <option value="PRESENT">Present (Full Day)</option>
                          <option value="HALF_DAY">Half Day (50%)</option>
                        </select>
                        <input
                          type="text"
                          placeholder="Reason / note (optional)"
                          value={manualAttNotes}
                          onChange={(e) => setManualAttNotes(e.target.value)}
                          style={{ flex: 1, padding: '6px 9px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 12 }}
                        />
                      </div>
                      <button
                        type="button"
                        disabled={savingManualAtt}
                        onClick={async () => {
                          if (!dailySalaryData) return
                          setSavingManualAtt(true)
                          try {
                            const dateStr = `${dailySalaryData.year}-${String(dailySalaryData.month).padStart(2, '0')}-${String(selectedDailyReason.day).padStart(2, '0')}`
                            await attendanceApi.manualClockIn({
                              employeeId: selectedDailyReason.employeeId,
                              date: dateStr,
                              clockInTime: '10:00',
                              status: manualAttStatus,
                              notes: manualAttNotes.trim() || 'Marked via Daily Salary Sheet',
                            })
                            await handleRecalculateDailySalary()
                            setSelectedDailyReason(null)
                            showToast(`Manual Attendance (${manualAttStatus}) added for Day ${selectedDailyReason.day}`)
                          } catch (err: any) {
                            showToast(err?.response?.data?.message || 'Failed to add manual attendance', 'error')
                          } finally {
                            setSavingManualAtt(false)
                          }
                        }}
                        style={{
                          padding: '8px 12px',
                          borderRadius: 8,
                          border: 'none',
                          background: '#4f46e5',
                          color: '#ffffff',
                          fontSize: 12.5,
                          fontWeight: 700,
                          cursor: savingManualAtt ? 'not-allowed' : 'pointer',
                        }}
                      >
                        {savingManualAtt ? 'Saving...' : 'Save Manual Attendance & Recalculate'}
                      </button>
                    </div>
                  )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Upload Payslip Modal */}
      {showUpload && (
        <UploadPayslipModal
          employees={employees}
          onClose={() => setShowUpload(false)}
          onSaved={() => {
            loadEmployees()
            loadPayroll()
          }}
        />
      )}

      {/* Create Advance Modal */}
      {showCreateAdvance && (
        <div className="sal-overlay">
          <div className="sal-modal">
            <div className="sal-modal-header">
              <h2>New Salary Advance Request</h2>
              <button className="sal-close-btn" onClick={() => setShowCreateAdvance(false)}><X size={20} /></button>
            </div>
            <div className="sal-modal-body">
              <div className="sal-form-grid">
                <div className="sal-field full-width">
                  <label>Select Employee</label>
                  <select
                    value={advanceForm.employeeId}
                    onChange={e => setAdvanceForm({ ...advanceForm, employeeId: e.target.value })}
                  >
                    <option value="">-- Choose Employee --</option>
                    {employees.filter(e => e.status === 'ACTIVE').map(e => (
                      <option key={e.id} value={e.id}>{e.firstName} {e.lastName} ({e.employeeCode})</option>
                    ))}
                  </select>
                </div>
                <div className="sal-field">
                  <label>Amount Requested (₹)</label>
                  <input
                    type="number"
                    value={advanceForm.amount}
                    onChange={e => setAdvanceForm({ ...advanceForm, amount: e.target.value })}
                    placeholder="e.g. 50000"
                  />
                </div>
                <div className="sal-field">
                  <label>Repayment Duration (Months)</label>
                  <select
                    value={advanceForm.repaymentMonths}
                    onChange={e => setAdvanceForm({ ...advanceForm, repaymentMonths: e.target.value })}
                  >
                    <option value="1">1 Month</option>
                    <option value="2">2 Months</option>
                    <option value="3">3 Months</option>
                    <option value="6">6 Months</option>
                    <option value="12">12 Months</option>
                  </select>
                </div>
                {advanceForm.amount && advanceForm.repaymentMonths && (
                  <div className="sal-field full-width sal-deduction-preview">
                    <AlertCircle size={14} /> Estimated Monthly Deduction: 
                    <strong> ₹{Math.round(Number(advanceForm.amount) / Number(advanceForm.repaymentMonths)).toLocaleString('en-IN')}</strong>
                  </div>
                )}
                <div className="sal-field full-width">
                  <label>Reason for Advance</label>
                  <input
                    type="text"
                    value={advanceForm.reason}
                    onChange={e => setAdvanceForm({ ...advanceForm, reason: e.target.value })}
                    placeholder="e.g. Medical Emergency, Home Renovation"
                  />
                </div>
                <div className="sal-field full-width">
                  <label>Additional Notes (Optional)</label>
                  <input
                    type="text"
                    value={advanceForm.notes}
                    onChange={e => setAdvanceForm({ ...advanceForm, notes: e.target.value })}
                    placeholder="Internal reference details"
                  />
                </div>
              </div>
            </div>
            <div className="sal-modal-footer">
              <button className="sal-btn-cancel" onClick={() => setShowCreateAdvance(false)}>Cancel</button>
              <button className="sal-btn-save" onClick={handleCreateAdvance} disabled={advanceSaving}>
                {advanceSaving ? 'Creating...' : 'Submit Request'}
              </button>
            </div>
          </div>

          {selectedDailyReason && (
            <div
              onClick={() => setSelectedDailyReason(null)}
              style={{
                position: 'fixed',
                inset: 0,
                background: 'rgba(15, 23, 42, 0.45)',
                zIndex: 1300,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: 16,
              }}
            >
              <div
                onClick={(e) => e.stopPropagation()}
                style={{
                  background: '#ffffff',
                  borderRadius: 14,
                  width: '100%',
                  maxWidth: 420,
                  padding: '16px 18px',
                  boxShadow: '0 20px 50px rgba(15,23,42,0.3)',
                  border: '1px solid #e2e8f0',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong style={{ fontSize: 14, color: '#0f172a' }}>
                    {selectedDailyReason.employeeName} — Day {selectedDailyReason.day}
                  </strong>
                  <button
                    type="button"
                    onClick={() => setSelectedDailyReason(null)}
                    style={{ border: 'none', background: '#f1f5f9', borderRadius: 6, padding: '3px 8px', cursor: 'pointer', fontWeight: 700 }}
                  >
                    Close
                  </button>
                </div>
                <div style={{ fontSize: 12, color: '#475569' }}>
                  Status: <strong>{selectedDailyReason.status}</strong> · Amount: <strong>₹{selectedDailyReason.amount.toLocaleString('en-IN')}</strong>
                </div>
                <div style={{ padding: '10px 12px', borderRadius: 9, background: '#f8fafc', border: '1px solid #e2e8f0', fontSize: 12.5, color: '#1e293b', lineHeight: 1.5 }}>
                  {selectedDailyReason.remark}
                </div>

                {/* Mark Manual Attendance right from Daily Salary cell */}
                {(selectedDailyReason.status === 'ABSENT' ||
                  selectedDailyReason.status === 'ON_LEAVE' ||
                  selectedDailyReason.status === 'NOT_CALCULATED' ||
                  selectedDailyReason.amount <= 0) &&
                  dailySalaryData && (
                    <div style={{ marginTop: 4, paddingTop: 10, borderTop: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <div style={{ fontSize: 12, fontWeight: 800, color: '#0f172a' }}>
                        Add Manual Attendance for Day {selectedDailyReason.day}
                      </div>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <select
                          value={manualAttStatus}
                          onChange={(e) => setManualAttStatus(e.target.value as 'PRESENT' | 'HALF_DAY')}
                          style={{ padding: '6px 8px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 12, fontWeight: 600 }}
                        >
                          <option value="PRESENT">Present (Full Day)</option>
                          <option value="HALF_DAY">Half Day (50%)</option>
                        </select>
                        <input
                          type="text"
                          placeholder="Reason / note (optional)"
                          value={manualAttNotes}
                          onChange={(e) => setManualAttNotes(e.target.value)}
                          style={{ flex: 1, padding: '6px 9px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 12 }}
                        />
                      </div>
                      <button
                        type="button"
                        disabled={savingManualAtt}
                        onClick={async () => {
                          if (!dailySalaryData) return
                          setSavingManualAtt(true)
                          try {
                            const dateStr = `${dailySalaryData.year}-${String(dailySalaryData.month).padStart(2, '0')}-${String(selectedDailyReason.day).padStart(2, '0')}`
                            await attendanceApi.manualClockIn({
                              employeeId: selectedDailyReason.employeeId,
                              date: dateStr,
                              clockInTime: '10:00',
                              status: manualAttStatus,
                              notes: manualAttNotes.trim() || 'Marked via Daily Salary Sheet',
                            })
                            await handleRecalculateDailySalary()
                            setSelectedDailyReason(null)
                            showToast(`Manual Attendance (${manualAttStatus}) added for Day ${selectedDailyReason.day}`)
                          } catch (err: any) {
                            showToast(err?.response?.data?.message || 'Failed to add manual attendance', 'error')
                          } finally {
                            setSavingManualAtt(false)
                          }
                        }}
                        style={{
                          padding: '8px 12px',
                          borderRadius: 8,
                          border: 'none',
                          background: '#4f46e5',
                          color: '#ffffff',
                          fontSize: 12.5,
                          fontWeight: 700,
                          cursor: savingManualAtt ? 'not-allowed' : 'pointer',
                        }}
                      >
                        {savingManualAtt ? 'Saving...' : 'Save Manual Attendance & Recalculate'}
                      </button>
                    </div>
                  )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Header */}
      <div className="sal-header">
        <div>
          <h1>Salary Management</h1>
          <p>Manage employee compensation, payroll generation & payment tracking</p>
        </div>
        <div className="sal-header-actions" style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
          <button className="sal-btn-outline" onClick={loadEmployees}>
            <RefreshCw size={15} /> Refresh
          </button>
          <button className="sal-btn-generate sal-btn-success" style={{ margin: 0, height: '40px' }} onClick={() => setShowUpload(true)}>
            <PlusCircle size={15} /> Upload Salary Slip
          </button>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: '#fff', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '3px 4px 3px 8px', height: '40px' }}>
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(Number(e.target.value))}
              aria-label="Salary Export Month"
              style={{ border: 'none', background: 'transparent', fontSize: '12.5px', fontWeight: 700, color: '#334155', outline: 'none', cursor: 'pointer' }}
            >
              {MONTHS.map((m, idx) => (
                <option key={m} value={idx + 1}>{m.slice(0, 3)}</option>
              ))}
            </select>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              aria-label="Salary Export Year"
              style={{ border: 'none', background: 'transparent', fontSize: '12.5px', fontWeight: 700, color: '#334155', outline: 'none', cursor: 'pointer' }}
            >
              {[currentYear - 1, currentYear, currentYear + 1].map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleDownloadMonthlySalaryExcel}
              disabled={exportingExcel}
              style={{
                height: '32px',
                padding: '0 12px',
                borderRadius: '7px',
                border: 'none',
                background: 'linear-gradient(135deg, #059669, #10b981)',
                color: '#fff',
                fontSize: '12.5px',
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                cursor: exportingExcel ? 'not-allowed' : 'pointer',
              }}
              title="Download monthly attendance-calculated salary Excel sheet"
            >
              <Download size={14} /> {exportingExcel ? 'Exporting...' : 'Salary Excel'}
            </button>
            <button
              onClick={handleOpenDailySalary}
              style={{
                height: '32px',
                padding: '0 12px',
                borderRadius: '7px',
                border: 'none',
                background: 'linear-gradient(135deg, #ea580c, #f97316)',
                color: '#fff',
                fontSize: '12.5px',
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                cursor: 'pointer',
              }}
              title="View & export date-wise Daily Salary calculated from HRMS attendance"
            >
              <Calendar size={14} /> Daily Salary
            </button>
          </div>
          <button
            className="sal-btn-generate"
            style={{
              margin: 0,
              height: '40px',
              background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
              boxShadow: '0 4px 14px rgba(99,102,241,0.35)'
            }}
            onClick={() => {
              const prevTitle = document.title
              document.title = ''
              const restore = () => {
                document.title = prevTitle
                window.removeEventListener('afterprint', restore)
              }
              window.addEventListener('afterprint', restore)
              setTimeout(() => {
                window.print()
                setTimeout(restore, 1200)
              }, 80)
            }}
          >
            <Download size={15} /> Export PDF
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="sal-kpi-grid">
        <div className="sal-kpi-card sal-kpi-blue">
          <div className="sal-kpi-icon"><DollarSign size={22} /></div>
          <div>
            <div className="sal-kpi-value">₹{(totalPayroll / 12).toLocaleString('en-IN', { maximumFractionDigits: 0 })}</div>
            <div className="sal-kpi-label">Monthly Payroll (Gross)</div>
          </div>
        </div>
        <div className="sal-kpi-card sal-kpi-green">
          <div className="sal-kpi-icon"><Users size={22} /></div>
          <div>
            <div className="sal-kpi-value">{activeCount}</div>
            <div className="sal-kpi-label">Active Employees</div>
          </div>
        </div>
        <div className="sal-kpi-card sal-kpi-purple">
          <div className="sal-kpi-icon"><TrendingUp size={22} /></div>
          <div>
            <div className="sal-kpi-value">₹{avgSalary.toLocaleString('en-IN')}</div>
            <div className="sal-kpi-label">Avg. Annual Salary</div>
          </div>
        </div>
        <div className="sal-kpi-card sal-kpi-amber">
          <div className="sal-kpi-icon"><Shield size={22} /></div>
          <div>
            <div className="sal-kpi-value">{pfEnrolled}</div>
            <div className="sal-kpi-label">PF Enrolled</div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="sal-tab-bar">
        <button className={`sal-tab ${tab === 'overview' ? 'active' : ''}`} onClick={() => setTab('overview')}>
          <Users size={15} /> Employee Salaries
        </button>
        <button className={`sal-tab ${tab === 'payroll' ? 'active' : ''}`} onClick={() => setTab('payroll')}>
          <FileText size={15} /> Payroll Register
        </button>
        <button className={`sal-tab ${tab === 'advances' ? 'active' : ''}`} onClick={() => setTab('advances')}>
          <Zap size={15} /> Salary Advances
          {advanceStats && advanceStats.pending > 0 && (
            <span className="sal-tab-badge">{advanceStats.pending}</span>
          )}
        </button>
      </div>

      {/* ── TAB 1: Employee Salary Overview ── */}
      {tab === 'overview' && (
        <div className="sal-card">
          {/* Toolbar */}
          <div className="sal-toolbar">
            <div className="sal-search-box">
              <Search size={15} />
              <input
                type="text"
                placeholder="Search by name, code, department..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
            <div className="sal-emp-count">{filtered.length} employees</div>
          </div>

          {loading ? (
            <div className="sal-loading">Loading salary data...</div>
          ) : filtered.length === 0 ? (
            <div className="sal-empty">No employees found.</div>
          ) : (
            <div className="sal-table-wrap">
              <table className="sal-table">
                <thead>
                  <tr>
                    <th>Employee</th>
                    <th>Department</th>
                    <th>Type</th>
                    <th>Annual Gross</th>
                    <th>Basic / mo</th>
                    <th>PF</th>
                    <th>ESI</th>
                    <th>Bank</th>
                    <th>Last Payroll</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(emp => {
                    const lastPay = emp.payroll?.[0]
                    const isExpanded = expandedId === emp.id
                    return (
                      <React.Fragment key={emp.id}>
                        <tr
                          className={`sal-row ${isExpanded ? 'expanded' : ''}`}
                          onClick={() => setExpandedId(isExpanded ? null : emp.id)}
                        >
                          <td>
                            <div className="sal-emp-info">
                              <div className="sal-avatar">{emp.firstName[0]}{emp.lastName[0]}</div>
                              <div>
                                <div className="sal-emp-name">{emp.firstName} {emp.lastName}</div>
                                <div className="sal-emp-code">{emp.employeeCode} · {emp.designation?.title || '—'}</div>
                              </div>
                            </div>
                          </td>
                          <td>
                            <span className="sal-dept-badge">
                              <Building size={11} />
                              {emp.department?.name || '—'}
                            </span>
                          </td>
                          <td>
                            <span className={`sal-status-badge ${emp.employmentType.toLowerCase()}`}>
                              {emp.employmentType.replace('_', ' ')}
                            </span>
                          </td>
                          <td className="sal-money">₹{emp.salaryGross.toLocaleString('en-IN')}</td>
                          <td className="sal-money">
                            {emp.payrollDetails?.basicSalary
                              ? `₹${emp.payrollDetails.basicSalary.toLocaleString('en-IN')}`
                              : <span className="sal-na">Not set</span>}
                          </td>
                          <td>
                            {emp.payrollDetails?.pfEnabled && emp.payrollDetails?.basicSalary ? (
                              <div>
                                <div className="sal-money-sm" style={{ fontWeight: 600 }}>
                                  ₹{Math.min(1800, emp.payrollDetails.basicSalary * 0.12).toLocaleString('en-IN')}/mo
                                </div>
                                <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                                  ₹{(Math.min(1800, emp.payrollDetails.basicSalary * 0.12) * 12).toLocaleString('en-IN')}/yr
                                </div>
                              </div>
                            ) : (
                              <span className="sal-na">—</span>
                            )}
                          </td>
                          <td>
                            <span className={`sal-bool ${emp.payrollDetails?.esiEnabled ? 'yes' : 'no'}`}>
                              {emp.payrollDetails?.esiEnabled ? '✓' : '—'}
                            </span>
                          </td>
                          <td>
                            {emp.payrollDetails?.bankName
                              ? <span className="sal-bank">{emp.payrollDetails.bankName}</span>
                              : <span className="sal-na">—</span>}
                          </td>
                          <td>
                            {lastPay ? (
                              <div>
                                <div className="sal-money-sm">₹{lastPay.netSalary.toLocaleString('en-IN')}</div>
                                <div className="sal-pay-meta">{MONTHS[lastPay.month - 1]} {lastPay.year}</div>
                              </div>
                            ) : <span className="sal-na">—</span>}
                          </td>
                          <td onClick={e => e.stopPropagation()}>
                            <button
                              className="sal-edit-btn"
                              onClick={() => setEditEmp(emp)}
                            >
                              <Edit3 size={14} /> Edit
                            </button>
                          </td>
                        </tr>

                        {/* Expanded Detail Row */}
                        {isExpanded && (
                          <tr className="sal-detail-row">
                            <td colSpan={10}>
                              <div className="sal-detail-grid">
                                <div className="sal-detail-block">
                                  <div className="sal-detail-title"><Banknote size={13} /> Banking</div>
                                  <div className="sal-detail-item"><span>Account</span>{emp.payrollDetails?.accountNumber || '—'}</div>
                                  <div className="sal-detail-item"><span>IFSC</span>{emp.payrollDetails?.ifscCode || '—'}</div>
                                  <div className="sal-detail-item"><span>Payment Mode</span>{emp.payrollDetails?.paymentType || '—'}</div>
                                </div>
                                <div className="sal-detail-block">
                                  <div className="sal-detail-title"><FileText size={13} /> Tax & Compliance</div>
                                  <div className="sal-detail-item"><span>PAN</span>{emp.payrollDetails?.panNumber || '—'}</div>
                                  <div className="sal-detail-item"><span>UAN</span>{emp.payrollDetails?.uanNumber || '—'}</div>
                                  <div className="sal-detail-item"><span>Structure</span>{emp.payrollDetails?.salaryStructure || '—'}</div>
                                </div>
                                <div className="sal-detail-block">
                                  <div className="sal-detail-title"><TrendingUp size={13} /> Last Payroll Breakdown</div>
                                  {lastPay ? (
                                    <>
                                      <div className="sal-detail-item"><span>Basic</span>₹{lastPay.basicSalary.toLocaleString('en-IN')}</div>
                                      <div className="sal-detail-item"><span>HRA</span>₹{lastPay.hra.toLocaleString('en-IN')}</div>
                                      <div className="sal-detail-item"><span>Allowances</span>₹{lastPay.allowances.toLocaleString('en-IN')}</div>
                                      <div className="sal-detail-item"><span>PF Deduction</span>₹{lastPay.pf.toLocaleString('en-IN')}</div>
                                      <div className="sal-detail-item"><span>Tax</span>₹{lastPay.tax.toLocaleString('en-IN')}</div>
                                      <div className="sal-detail-item sal-net"><span>Net Salary</span>₹{lastPay.netSalary.toLocaleString('en-IN')}</div>
                                    </>
                                  ) : <div className="sal-na">No payroll generated yet.</div>}
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ── TAB 2: Payroll Register ── */}
      {tab === 'payroll' && (
        <div className="sal-card">
          {/* Payroll Controls */}
          <div className="sal-payroll-controls">
            <div className="sal-period-selector">
              <select value={selectedMonth} onChange={e => setSelectedMonth(Number(e.target.value))}>
                {MONTHS.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
              </select>
              <select value={selectedYear} onChange={e => setSelectedYear(Number(e.target.value))}>
                {[currentYear - 1, currentYear, currentYear + 1].map(y => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </div>
            <button
              className="sal-btn-generate"
              onClick={handleGenerate}
              disabled={generating}
            >
              {generating
                ? <><RefreshCw size={15} className="spin" /> Generating...</>
                : <><FileText size={15} /> Generate Payroll</>}
            </button>
          </div>

          {/* Payroll Summary Bar */}
          {payrollRecords.length > 0 && (
            <div className="sal-payroll-summary">
              <div className="sal-summary-item">
                <span>Total Employees</span>
                <strong>{payrollRecords.length}</strong>
              </div>
              <div className="sal-summary-item">
                <span>Total Net Payroll</span>
                <strong>₹{totalNetPayroll.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</strong>
              </div>
              <div className="sal-summary-item">
                <span>Paid</span>
                <strong className="sal-paid-count">{paidCount} / {payrollRecords.length}</strong>
              </div>
            </div>
          )}

          {payrollLoading ? (
            <div className="sal-loading">Loading payroll records...</div>
          ) : payrollRecords.length === 0 ? (
            <div className="sal-empty">
              <FileText size={36} />
              <p>No payroll records for {MONTHS[selectedMonth - 1]} {selectedYear}.</p>
              <p className="sal-hint">Click "Generate Payroll" to create records for all active employees.</p>
            </div>
          ) : (
            <div className="sal-table-wrap">
              <table className="sal-table">
                <thead>
                  <tr>
                    <th>Employee</th>
                    <th>Department</th>
                    <th>Basic</th>
                    <th>HRA</th>
                    <th>Allowances</th>
                    <th>PF</th>
                    <th>Tax</th>
                    <th>Net Salary</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {payrollRecords.map(rec => (
                    <tr key={rec.id}>
                      <td>
                        <div className="sal-emp-info">
                          <div className="sal-avatar sm">{rec.employee.firstName[0]}{rec.employee.lastName[0]}</div>
                          <div>
                            <div className="sal-emp-name">{rec.employee.firstName} {rec.employee.lastName}</div>
                            <div className="sal-emp-code">{rec.employee.employeeCode}</div>
                          </div>
                        </div>
                      </td>
                      <td>{rec.employee.department?.name || '—'}</td>
                      <td className="sal-money-sm">₹{rec.basicSalary.toLocaleString('en-IN')}</td>
                      <td className="sal-money-sm">₹{rec.hra.toLocaleString('en-IN')}</td>
                      <td className="sal-money-sm">₹{rec.allowances.toLocaleString('en-IN')}</td>
                      <td className="sal-money-sm sal-deduction">₹{rec.pf.toLocaleString('en-IN')}</td>
                      <td className="sal-money-sm sal-deduction">₹{rec.tax.toLocaleString('en-IN')}</td>
                      <td className="sal-money sal-net-col">₹{rec.netSalary.toLocaleString('en-IN')}</td>
                      <td>
                        <span className={`sal-pay-status ${rec.status.toLowerCase()}`}>
                          {rec.status}
                        </span>
                      </td>
                      <td>
                        {rec.status !== 'PAID' ? (
                          <button
                            className="sal-mark-paid-btn"
                            onClick={() => handleMarkPaid(rec.id)}
                          >
                            <CheckCircle size={13} /> Mark Paid
                          </button>
                        ) : (
                          <span className="sal-paid-date">
                            {rec.paidAt ? new Date(rec.paidAt).toLocaleDateString('en-IN') : 'Paid'}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ── TAB 3: Salary Advances ── */}
      {tab === 'advances' && (
        <div className="sal-card">
          {/* Advance Toolbar */}
          <div className="sal-toolbar sal-advance-toolbar">
            <div className="sal-search-box">
              <Search size={15} />
              <select
                value={advanceStatusFilter}
                onChange={e => setAdvanceStatusFilter(e.target.value)}
                style={{ border: 'none', background: 'transparent', outline: 'none', width: '100%', color: '#1e293b' }}
              >
                <option value="ALL">All Advance Statuses</option>
                <option value="PENDING">Pending Approval</option>
                <option value="APPROVED">Approved (Awaiting Disbursal)</option>
                <option value="DISBURSED">Active (Disbursed)</option>
                <option value="REPAID">Fully Repaid</option>
                <option value="REJECTED">Rejected</option>
              </select>
            </div>
            <button className="sal-btn-generate sal-btn-success" onClick={() => setShowCreateAdvance(true)}>
              <PlusCircle size={15} /> New Advance Request
            </button>
          </div>

          {advanceLoading ? (
            <div className="sal-loading">Loading salary advances...</div>
          ) : advances.length === 0 ? (
            <div className="sal-empty">
              <Banknote size={36} />
              <p>No salary advances found matching the filter.</p>
            </div>
          ) : (
            <div className="sal-table-wrap">
              <table className="sal-table">
                <thead>
                  <tr>
                    <th>Employee</th>
                    <th>Requested</th>
                    <th>Details</th>
                    <th>Repayment Progress</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {advances.map(adv => {
                    const outstanding = adv.amount - adv.amountRepaid
                    const progress = Math.round((adv.amountRepaid / adv.amount) * 100)
                    return (
                      <tr key={adv.id}>
                        <td>
                          <div className="sal-emp-info">
                            <div className="sal-avatar sm">{adv.employee.firstName[0]}{adv.employee.lastName[0]}</div>
                            <div>
                              <div className="sal-emp-name">{adv.employee.firstName} {adv.employee.lastName}</div>
                              <div className="sal-emp-code">{adv.employee.employeeCode} · {adv.employee.department?.name || '—'}</div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <div className="sal-money">₹{adv.amount.toLocaleString('en-IN')}</div>
                          <div className="sal-pay-meta">{new Date(adv.createdAt).toLocaleDateString()}</div>
                        </td>
                        <td>
                          <div className="sal-adv-reason">{adv.reason}</div>
                          <div className="sal-pay-meta">{adv.repaymentMonths} months @ ₹{adv.monthlyDeduction.toLocaleString('en-IN')}/mo</div>
                        </td>
                        <td>
                          <div className="sal-progress-wrap">
                            <div className="sal-progress-labels">
                              <span>₹{adv.amountRepaid.toLocaleString('en-IN')} paid</span>
                              <span>{progress}%</span>
                            </div>
                            <div className="sal-progress-bg">
                              <div className="sal-progress-fill" style={{ width: `${progress}%` }}></div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <span className={`sal-pay-status ${adv.status.toLowerCase()}`}>
                            {adv.status}
                          </span>
                        </td>
                        <td>
                          <div className="sal-adv-actions">
                            {adv.status === 'PENDING' && (
                              <>
                                <button className="sal-icon-btn approve" title="Approve" onClick={() => handleAdvanceAction(() => payrollApi.approveAdvance(adv.id), 'Advance approved')}>
                                  <ThumbsUp size={15} />
                                </button>
                                <button className="sal-icon-btn reject" title="Reject" onClick={() => setRejectModal({ id: adv.id })}>
                                  <ThumbsDown size={15} />
                                </button>
                              </>
                            )}
                            {adv.status === 'APPROVED' && (
                              <button className="sal-icon-btn disburse" title="Mark as Disbursed" onClick={() => handleAdvanceAction(() => payrollApi.disburseAdvance(adv.id), 'Advance disbursed')}>
                                <Banknote size={15} /> Disburse
                              </button>
                            )}
                            {adv.status === 'DISBURSED' && (
                              <button className="sal-icon-btn repay" title="Record Manual Repayment" onClick={() => setRepayModal({ id: adv.id, outstanding })}>
                                <RotateCcw size={15} /> Repay
                              </button>
                            )}
                            {(adv.status === 'REPAID' || adv.status === 'REJECTED') && (
                              <span className="sal-na">—</span>
                            )}
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Daily Salary Modal */}
      {dailySalaryModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Daily Salary Sheet"
          onClick={(e) => { if (e.target === e.currentTarget) setDailySalaryModalOpen(false) }}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.6)',
            backdropFilter: 'blur(4px)',
            zIndex: 1200,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
        >
          <div style={{
            background: '#ffffff',
            borderRadius: 18,
            width: '100%',
            maxWidth: '94vw',
            maxHeight: '90vh',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            boxShadow: '0 24px 64px rgba(15, 23, 42, 0.3)',
            border: '1px solid #e2e8f0',
          }}>
            <div style={{ padding: '16px 22px', borderBottom: '1px solid #e2e8f0', background: '#f8fafc', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}>
              <div style={{ flex: '1 1 auto', minWidth: 0 }}>
                <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800, color: '#0f172a' }}>
                  Daily Salary Calculation — {['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][selectedMonth - 1]}-{selectedYear}
                </h3>
                <div style={{ fontSize: 12, color: '#475569', marginTop: 3 }}>
                  HRMS Attendance Only · Daily Rate = Month Salary ÷ Days · Half Day = 50% Cut · Casual/Emergency Leave = Unpaid · Fri Absent = Fri+Sat+Sun Cut · Mon Absent = Sat+Sun+Mon Cut · Auto-runs 7:00 PM IST
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0, marginLeft: 'auto' }}>
                <button
                  type="button"
                  onClick={handleRecalculateDailySalary}
                  disabled={recalculatingDaily || loadingDailySalary}
                  style={{
                    padding: '8px 13px',
                    borderRadius: 9,
                    border: '1px solid #cbd5e1',
                    background: '#ffffff',
                    color: '#334155',
                    fontSize: 12.5,
                    fontWeight: 700,
                    cursor: recalculatingDaily ? 'not-allowed' : 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                  }}
                >
                  <RefreshCw size={13} /> {recalculatingDaily ? 'Calculating...' : 'Recalculate Now'}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadDailySalaryExcel}
                  disabled={!dailySalaryData || loadingDailySalary}
                  style={{
                    padding: '8px 14px',
                    borderRadius: 9,
                    border: 'none',
                    background: 'linear-gradient(135deg, #059669, #10b981)',
                    color: '#ffffff',
                    fontSize: 12.5,
                    fontWeight: 700,
                    cursor: !dailySalaryData ? 'not-allowed' : 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                  }}
                >
                  <Download size={14} /> Download Daily Excel
                </button>
                <button
                  type="button"
                  onClick={() => setDailySalaryModalOpen(false)}
                  style={{ width: 32, height: 32, borderRadius: 8, border: '1px solid #e2e8f0', background: '#fff', color: '#475569', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
                  aria-label="Close Daily Salary Modal"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            <div style={{ padding: 16, overflow: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: 12 }}>
              {loadingDailySalary ? (
                <div style={{ padding: 40, textAlign: 'center', color: '#64748b', fontSize: 13.5 }}>
                  Calculating daily salary from HRMS attendance...
                </div>
              ) : !dailySalaryData || dailySalaryData.rows.length === 0 ? (
                <div style={{ padding: 40, textAlign: 'center', color: '#64748b', fontSize: 13.5 }}>
                  No active employees found for this month.
                </div>
              ) : (
                <>
                  {/* Summary Strip (always visible without scrolling) */}
                  {(() => {
                    const sumMonth = dailySalaryData.rows.reduce((s, r) => s + r.monthlySalary, 0)
                    const sumEarned = dailySalaryData.rows.reduce((s, r) => s + r.totalEarned, 0)
                    const sumNet = dailySalaryData.rows.reduce((s, r) => s + r.netPayable, 0)
                    const effectiveDeduction = Math.max(0, sumEarned - sumNet)
                    return (
                      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px', borderRadius: 12, background: '#f8fafc', border: '1px solid #e2e8f0' }}>
                        <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', fontSize: 12.5 }}>
                          <span>Employees: <strong>{dailySalaryData.rows.length}</strong></span>
                          <span>Total Month Salary: <strong>₹{Math.round(sumMonth).toLocaleString('en-IN')}</strong></span>
                          <span>Total Earned: <strong style={{ color: '#0369a1' }}>₹{Math.round(sumEarned).toLocaleString('en-IN')}</strong></span>
                          <span>Weekend Penalty Cut: <strong style={{ color: '#dc2626' }}>₹{Math.round(effectiveDeduction).toLocaleString('en-IN')}</strong></span>
                          <span>Total Net Payable: <strong style={{ color: '#047857', fontSize: 13.5 }}>₹{Math.round(sumNet).toLocaleString('en-IN')}</strong></span>
                        </div>
                        <span style={{ fontSize: 11.5, color: '#64748b', fontWeight: 600 }}>
                          ↔ Scroll table horizontally to view all dates 1–{dailySalaryData.daysInMonth}
                        </span>
                      </div>
                    )
                  })()}

                  <div style={{ overflow: 'auto', flex: 1, border: '1px solid #e2e8f0', borderRadius: 10 }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11.5 }}>
                      <thead>
                        <tr style={{ background: '#f1f5f9', position: 'sticky', top: 0, zIndex: 2 }}>
                          <th style={{ padding: '8px 10px', textAlign: 'left', border: '1px solid #e2e8f0', minWidth: 165, position: 'sticky', left: 0, background: '#f1f5f9', zIndex: 4 }}>Employee Name</th>
                          <th style={{ padding: '8px 10px', textAlign: 'left', border: '1px solid #e2e8f0', minWidth: 92 }}>
                            {['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][dailySalaryData.month - 1]}-{dailySalaryData.year}
                          </th>
                          <th style={{ padding: '8px 10px', textAlign: 'right', border: '1px solid #e2e8f0', minWidth: 92 }}>Month Salary</th>
                          {Array.from({ length: dailySalaryData.daysInMonth }, (_, i) => i + 1).map((d) => (
                            <th key={d} style={{ padding: '8px 5px', textAlign: 'right', border: '1px solid #e2e8f0', minWidth: 48 }}>{d}</th>
                          ))}
                          <th style={{ padding: '8px 10px', textAlign: 'right', border: '1px solid #e2e8f0', minWidth: 105, position: 'sticky', right: 0, background: '#ecfdf5', color: '#065f46', zIndex: 4, boxShadow: '-2px 0 6px rgba(15,23,42,0.06)' }}>
                            Total Salary
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {dailySalaryData.rows.map((r) => (
                          <tr key={r.employeeId}>
                            <td style={{ padding: '7px 10px', border: '1px solid #e2e8f0', fontWeight: 700, color: '#0f172a', position: 'sticky', left: 0, background: '#ffffff', zIndex: 1 }}>
                              {r.employeeName}
                            </td>
                            <td style={{ padding: '7px 10px', border: '1px solid #e2e8f0', color: '#475569' }}>{r.employeeCode}</td>
                            <td style={{ padding: '7px 10px', border: '1px solid #e2e8f0', textAlign: 'right', fontWeight: 700 }}>
                              ₹{r.monthlySalary.toLocaleString('en-IN')}
                            </td>
                            {Array.from({ length: dailySalaryData.daysInMonth }, (_, i) => i + 1).map((d) => {
                              const cell = r.days[d]
                              const isPenalty = cell && cell.penaltyAmount > 0
                              const isHalf = cell && cell.status === 'HALF_DAY'
                              const isZero = cell && cell.netDayAmount === 0
                              const hasReason = Boolean(cell && (isHalf || isPenalty || isZero) && cell.remark)
                              return (
                                <td
                                  key={d}
                                  title={cell?.remark || cell?.status || 'Click to view or mark Manual Attendance'}
                                  onClick={() => {
                                    setManualAttStatus('PRESENT')
                                    setManualAttNotes('')
                                    setSelectedDailyReason({
                                      employeeId: r.employeeId,
                                      employeeName: r.employeeName,
                                      day: d,
                                      amount: cell ? cell.netDayAmount : 0,
                                      status: cell ? cell.status : 'NOT_CALCULATED',
                                      remark: cell?.remark || 'No attendance entry recorded for this day.',
                                    })
                                  }}
                                  style={{
                                    padding: '6px 5px',
                                    border: '1px solid #e2e8f0',
                                    textAlign: 'right',
                                    verticalAlign: 'top',
                                    minWidth: hasReason ? 95 : 48,
                                    cursor: 'pointer',
                                    fontWeight: isPenalty || isHalf ? 700 : 500,
                                    background: isPenalty ? '#fef2f2' : isHalf ? '#fffbeb' : isZero ? '#f8fafc' : '#ffffff',
                                    color: isPenalty ? '#dc2626' : isHalf ? '#b45309' : isZero ? '#94a3b8' : '#0f172a',
                                  }}
                                >
                                  <div>{cell ? cell.netDayAmount.toLocaleString('en-IN') : '—'}</div>
                                  {hasReason && (
                                    <div style={{
                                      fontSize: 9.5,
                                      fontWeight: 600,
                                      lineHeight: 1.25,
                                      marginTop: 2,
                                      textAlign: 'left',
                                      color: isPenalty ? '#991b1b' : isHalf ? '#92400e' : '#64748b',
                                      display: '-webkit-box',
                                      WebkitLineClamp: 2,
                                      WebkitBoxOrient: 'vertical',
                                      overflow: 'hidden',
                                      maxWidth: 110,
                                    }}>
                                      {cell.remark}
                                    </div>
                                  )}
                                </td>
                              )
                            })}
                            <td style={{ padding: '7px 10px', border: '1px solid #e2e8f0', textAlign: 'right', fontWeight: 800, color: '#047857', background: '#ecfdf5', position: 'sticky', right: 0, zIndex: 1, boxShadow: '-2px 0 6px rgba(15,23,42,0.06)' }}>
                              ₹{r.netPayable.toLocaleString('en-IN')}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>
          </div>

          {selectedDailyReason && (
            <div
              onClick={() => setSelectedDailyReason(null)}
              style={{
                position: 'fixed',
                inset: 0,
                background: 'rgba(15, 23, 42, 0.45)',
                zIndex: 1300,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: 16,
              }}
            >
              <div
                onClick={(e) => e.stopPropagation()}
                style={{
                  background: '#ffffff',
                  borderRadius: 14,
                  width: '100%',
                  maxWidth: 420,
                  padding: '16px 18px',
                  boxShadow: '0 20px 50px rgba(15,23,42,0.3)',
                  border: '1px solid #e2e8f0',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong style={{ fontSize: 14, color: '#0f172a' }}>
                    {selectedDailyReason.employeeName} — Day {selectedDailyReason.day}
                  </strong>
                  <button
                    type="button"
                    onClick={() => setSelectedDailyReason(null)}
                    style={{ border: 'none', background: '#f1f5f9', borderRadius: 6, padding: '3px 8px', cursor: 'pointer', fontWeight: 700 }}
                  >
                    Close
                  </button>
                </div>
                <div style={{ fontSize: 12, color: '#475569' }}>
                  Status: <strong>{selectedDailyReason.status}</strong> · Amount: <strong>₹{selectedDailyReason.amount.toLocaleString('en-IN')}</strong>
                </div>
                <div style={{ padding: '10px 12px', borderRadius: 9, background: '#f8fafc', border: '1px solid #e2e8f0', fontSize: 12.5, color: '#1e293b', lineHeight: 1.5 }}>
                  {selectedDailyReason.remark}
                </div>

                {/* Mark Manual Attendance right from Daily Salary cell */}
                {(selectedDailyReason.status === 'ABSENT' ||
                  selectedDailyReason.status === 'ON_LEAVE' ||
                  selectedDailyReason.status === 'NOT_CALCULATED' ||
                  selectedDailyReason.amount <= 0) &&
                  dailySalaryData && (
                    <div style={{ marginTop: 4, paddingTop: 10, borderTop: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <div style={{ fontSize: 12, fontWeight: 800, color: '#0f172a' }}>
                        Add Manual Attendance for Day {selectedDailyReason.day}
                      </div>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <select
                          value={manualAttStatus}
                          onChange={(e) => setManualAttStatus(e.target.value as 'PRESENT' | 'HALF_DAY')}
                          style={{ padding: '6px 8px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 12, fontWeight: 600 }}
                        >
                          <option value="PRESENT">Present (Full Day)</option>
                          <option value="HALF_DAY">Half Day (50%)</option>
                        </select>
                        <input
                          type="text"
                          placeholder="Reason / note (optional)"
                          value={manualAttNotes}
                          onChange={(e) => setManualAttNotes(e.target.value)}
                          style={{ flex: 1, padding: '6px 9px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 12 }}
                        />
                      </div>
                      <button
                        type="button"
                        disabled={savingManualAtt}
                        onClick={async () => {
                          if (!dailySalaryData) return
                          setSavingManualAtt(true)
                          try {
                            const dateStr = `${dailySalaryData.year}-${String(dailySalaryData.month).padStart(2, '0')}-${String(selectedDailyReason.day).padStart(2, '0')}`
                            await attendanceApi.manualClockIn({
                              employeeId: selectedDailyReason.employeeId,
                              date: dateStr,
                              clockInTime: '10:00',
                              status: manualAttStatus,
                              notes: manualAttNotes.trim() || 'Marked via Daily Salary Sheet',
                            })
                            await handleRecalculateDailySalary()
                            setSelectedDailyReason(null)
                            showToast(`Manual Attendance (${manualAttStatus}) added for Day ${selectedDailyReason.day}`)
                          } catch (err: any) {
                            showToast(err?.response?.data?.message || 'Failed to add manual attendance', 'error')
                          } finally {
                            setSavingManualAtt(false)
                          }
                        }}
                        style={{
                          padding: '8px 12px',
                          borderRadius: 8,
                          border: 'none',
                          background: '#4f46e5',
                          color: '#ffffff',
                          fontSize: 12.5,
                          fontWeight: 700,
                          cursor: savingManualAtt ? 'not-allowed' : 'pointer',
                        }}
                      >
                        {savingManualAtt ? 'Saving...' : 'Save Manual Attendance & Recalculate'}
                      </button>
                    </div>
                  )}
              </div>
            </div>
          )}
        </div>
      )}

      <style>{`
        /* ─── Page Layout ─── */
        .sal-page {
          font-family: 'Inter', system-ui, sans-serif;
          color: #1e293b;
          max-width: 1400px;
          position: relative;
        }

        /* ─── Toast ─── */
        .sal-toast {
          position: fixed;
          top: 24px;
          right: 24px;
          z-index: 9999;
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 14px 22px;
          border-radius: 12px;
          font-weight: 600;
          font-size: 0.9rem;
          box-shadow: 0 8px 30px rgba(0,0,0,0.15);
          animation: slideInRight 0.3s ease-out;
        }
        .sal-toast.success { background: #10b981; color: white; }
        .sal-toast.error   { background: #ef4444; color: white; }
        @keyframes slideInRight {
          from { transform: translateX(100%); opacity: 0; }
          to   { transform: translateX(0);    opacity: 1; }
        }

        /* ─── Header ─── */
        .sal-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          margin-bottom: 28px;
        }
        .sal-header h1 {
          font-size: 1.75rem;
          font-weight: 800;
          color: #0f172a;
          margin: 0 0 4px 0;
          letter-spacing: -0.02em;
        }
        .sal-header p { color: #64748b; margin: 0; font-size: 0.95rem; }
        .sal-header-actions { display: flex; gap: 10px; }

        /* ─── KPI Cards ─── */
        .sal-kpi-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 20px;
          margin-bottom: 28px;
        }
        .sal-kpi-card {
          border-radius: 16px;
          padding: 24px;
          display: flex;
          align-items: center;
          gap: 18px;
          box-shadow: 0 4px 16px rgba(0,0,0,0.06);
          border: 1px solid rgba(255,255,255,0.6);
        }
        .sal-kpi-icon {
          width: 52px; height: 52px;
          border-radius: 14px;
          display: flex; align-items: center; justify-content: center;
          flex-shrink: 0;
        }
        .sal-kpi-blue  { background: linear-gradient(135deg, #eff6ff, #dbeafe); }
        .sal-kpi-blue  .sal-kpi-icon { background: #3b82f6; color: white; }
        .sal-kpi-green { background: linear-gradient(135deg, #f0fdf4, #dcfce7); }
        .sal-kpi-green .sal-kpi-icon { background: #10b981; color: white; }
        .sal-kpi-purple { background: linear-gradient(135deg, #faf5ff, #ede9fe); }
        .sal-kpi-purple .sal-kpi-icon { background: #8b5cf6; color: white; }
        .sal-kpi-amber { background: linear-gradient(135deg, #fffbeb, #fef3c7); }
        .sal-kpi-amber .sal-kpi-icon { background: #f59e0b; color: white; }
        .sal-kpi-value {
          font-size: 1.5rem; font-weight: 800; color: #0f172a;
          line-height: 1.2;
        }
        .sal-kpi-label { font-size: 0.8rem; color: #64748b; font-weight: 600; margin-top: 2px; }

        /* ─── Tabs ─── */
        .sal-tab-bar {
          display: flex;
          gap: 4px;
          background: #f1f5f9;
          padding: 4px;
          border-radius: 12px;
          margin-bottom: 24px;
          width: fit-content;
        }
        .sal-tab {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 10px 20px;
          border-radius: 8px;
          border: none;
          background: transparent;
          color: #64748b;
          font-weight: 600;
          font-size: 0.9rem;
          cursor: pointer;
          transition: all 0.2s;
        }
        .sal-tab.active {
          background: white;
          color: #4f46e5;
          box-shadow: 0 2px 8px rgba(0,0,0,0.08);
        }
        .sal-tab:hover:not(.active) { color: #1e293b; }

        /* ─── Card ─── */
        .sal-card {
          background: white;
          border-radius: 16px;
          border: 1px solid #f1f5f9;
          box-shadow: 0 4px 20px rgba(0,0,0,0.05);
          overflow: hidden;
        }

        /* ─── Toolbar ─── */
        .sal-toolbar {
          display: flex;
          align-items: center;
          gap: 16px;
          padding: 20px 24px;
          border-bottom: 1px solid #f1f5f9;
        }
        .sal-search-box {
          display: flex;
          align-items: center;
          gap: 10px;
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          border-radius: 10px;
          padding: 0 14px;
          flex: 1;
          max-width: 420px;
          color: #94a3b8;
        }
        .sal-search-box input {
          border: none;
          background: transparent;
          outline: none;
          padding: 10px 0;
          font-size: 0.9rem;
          color: #1e293b;
          flex: 1;
        }
        .sal-emp-count {
          font-size: 0.85rem;
          color: #64748b;
          font-weight: 600;
          margin-left: auto;
        }

        /* ─── Table ─── */
        .sal-table-wrap { overflow-x: auto; }
        .sal-table {
          width: 100%;
          border-collapse: collapse;
          font-size: 0.88rem;
        }
        .sal-table thead tr {
          background: #f8fafc;
          border-bottom: 2px solid #f1f5f9;
        }
        .sal-table th {
          padding: 12px 16px;
          text-align: left;
          font-size: 0.72rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.06em;
          color: #64748b;
          white-space: nowrap;
        }
        .sal-table td {
          padding: 14px 16px;
          border-bottom: 1px solid #f8fafc;
          vertical-align: middle;
        }
        .sal-row { cursor: pointer; transition: background 0.15s; }
        .sal-row:hover { background: #fafbff; }
        .sal-row.expanded { background: #eef2ff; }

        .sal-emp-info { display: flex; align-items: center; gap: 12px; }
        .sal-avatar {
          width: 38px; height: 38px;
          border-radius: 10px;
          background: linear-gradient(135deg, #4f46e5, #818cf8);
          color: white;
          display: flex; align-items: center; justify-content: center;
          font-weight: 700; font-size: 0.75rem;
          flex-shrink: 0;
        }
        .sal-avatar.sm { width: 30px; height: 30px; font-size: 0.65rem; }
        .sal-emp-name { font-weight: 700; color: #0f172a; font-size: 0.9rem; }
        .sal-emp-code { font-size: 0.75rem; color: #94a3b8; margin-top: 1px; }

        .sal-dept-badge {
          display: inline-flex; align-items: center; gap: 5px;
          background: #f1f5f9; border-radius: 6px;
          padding: 4px 10px;
          font-size: 0.78rem; font-weight: 600; color: #475569;
          white-space: nowrap;
        }

        .sal-status-badge {
          padding: 4px 10px;
          border-radius: 6px;
          font-size: 0.72rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.04em;
        }
        .sal-status-badge.full_time { background: #dcfce7; color: #166534; }
        .sal-status-badge.part_time { background: #fef3c7; color: #92400e; }
        .sal-status-badge.contract  { background: #ede9fe; color: #5b21b6; }
        .sal-status-badge.intern    { background: #dbeafe; color: #1e40af; }

        .sal-money { font-weight: 700; color: #0f172a; font-size: 0.92rem; }
        .sal-money-sm { font-weight: 600; color: #374151; }
        .sal-na { color: #cbd5e1; font-size: 0.8rem; }
        .sal-bank { font-size: 0.82rem; color: #475569; font-weight: 600; }

        .sal-bool { font-weight: 700; font-size: 0.9rem; }
        .sal-bool.yes { color: #10b981; }
        .sal-bool.no  { color: #cbd5e1; }

        .sal-pay-meta { font-size: 0.72rem; color: #94a3b8; margin-top: 2px; }

        .sal-edit-btn {
          display: inline-flex; align-items: center; gap: 6px;
          padding: 7px 14px;
          border-radius: 8px;
          background: #eef2ff;
          color: #4f46e5;
          border: none;
          font-weight: 700;
          font-size: 0.8rem;
          cursor: pointer;
          transition: all 0.2s;
          white-space: nowrap;
        }
        .sal-edit-btn:hover { background: #e0e7ff; }

        /* Expanded Detail Row */
        .sal-detail-row td { background: #f8fafc; padding: 0 !important; }
        .sal-detail-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 0;
        }
        .sal-detail-block {
          padding: 20px 24px;
          border-right: 1px solid #f1f5f9;
        }
        .sal-detail-block:last-child { border-right: none; }
        .sal-detail-title {
          display: flex; align-items: center; gap: 6px;
          font-size: 0.72rem;
          text-transform: uppercase;
          letter-spacing: 0.08em;
          color: #4f46e5;
          font-weight: 800;
          margin-bottom: 12px;
        }
        .sal-detail-item {
          display: flex; justify-content: space-between;
          align-items: center;
          padding: 5px 0;
          font-size: 0.82rem;
          border-bottom: 1px solid #f1f5f9;
        }
        .sal-detail-item span { color: #94a3b8; font-weight: 600; }
        .sal-detail-item.sal-net {
          font-weight: 800; color: #059669;
          border-bottom: none;
          margin-top: 4px;
        }

        /* Payroll Tab Controls */
        .sal-payroll-controls {
          display: flex;
          align-items: center;
          gap: 16px;
          padding: 20px 24px;
          border-bottom: 1px solid #f1f5f9;
          flex-wrap: wrap;
        }
        .sal-period-selector { display: flex; gap: 10px; }
        .sal-period-selector select {
          padding: 10px 14px;
          border: 1px solid #e2e8f0;
          border-radius: 10px;
          background: #f8fafc;
          font-size: 0.9rem;
          font-weight: 600;
          color: #374151;
          cursor: pointer;
          outline: none;
        }
        .sal-period-selector select:focus { border-color: #6366f1; }

        .sal-payroll-summary {
          display: flex;
          gap: 0;
          border-bottom: 1px solid #f1f5f9;
          background: #f8fafc;
        }
        .sal-summary-item {
          flex: 1;
          padding: 14px 24px;
          border-right: 1px solid #f1f5f9;
          display: flex; flex-direction: column; gap: 2px;
        }
        .sal-summary-item:last-child { border-right: none; }
        .sal-summary-item span { font-size: 0.75rem; color: #94a3b8; font-weight: 600; text-transform: uppercase; }
        .sal-summary-item strong { font-size: 1.15rem; font-weight: 800; color: #0f172a; }
        .sal-paid-count { color: #10b981 !important; }

        .sal-net-col { color: #059669 !important; font-weight: 700 !important; }
        .sal-deduction { color: #ef4444 !important; }

        .sal-pay-status {
          display: inline-block;
          padding: 4px 10px;
          border-radius: 6px;
          font-size: 0.72rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.04em;
        }
        .sal-pay-status.draft     { background: #f1f5f9; color: #64748b; }
        .sal-pay-status.processed { background: #fef3c7; color: #92400e; }
        .sal-pay-status.paid      { background: #dcfce7; color: #166534; }

        .sal-mark-paid-btn {
          display: inline-flex; align-items: center; gap: 6px;
          padding: 6px 12px;
          border-radius: 8px;
          background: #dcfce7;
          color: #166534;
          border: none;
          font-weight: 700;
          font-size: 0.78rem;
          cursor: pointer;
          transition: all 0.2s;
          white-space: nowrap;
        }
        .sal-mark-paid-btn:hover { background: #bbf7d0; }

        .sal-paid-date { font-size: 0.78rem; color: #94a3b8; }

        /* Buttons */
        .sal-btn-outline {
          display: flex; align-items: center; gap: 8px;
          padding: 10px 18px;
          border: 1.5px solid #e2e8f0;
          border-radius: 10px;
          background: white;
          color: #475569;
          font-weight: 700;
          font-size: 0.88rem;
          cursor: pointer;
          transition: all 0.2s;
        }
        .sal-btn-outline:hover { border-color: #4f46e5; color: #4f46e5; background: #eef2ff; }

        .sal-btn-generate {
          display: flex; align-items: center; gap: 8px;
          padding: 10px 22px;
          border-radius: 10px;
          background: #4f46e5;
          color: white;
          border: none;
          font-weight: 700;
          font-size: 0.9rem;
          cursor: pointer;
          box-shadow: 0 4px 14px rgba(79,70,229,0.35);
          transition: all 0.2s;
          margin-left: auto;
        }
        .sal-btn-generate:hover:not(:disabled) { background: #4338ca; transform: translateY(-1px); }
        .sal-btn-generate:disabled { opacity: 0.65; cursor: not-allowed; }

        /* States */
        .sal-loading {
          padding: 60px 24px;
          text-align: center;
          color: #94a3b8;
          font-size: 0.95rem;
        }
        .sal-empty {
          padding: 60px 24px;
          text-align: center;
          color: #94a3b8;
        }
        .sal-empty svg { margin-bottom: 12px; opacity: 0.4; }
        .sal-empty p { margin: 4px 0; font-size: 0.95rem; }
        .sal-hint { font-size: 0.82rem !important; color: #cbd5e1 !important; }

        /* ─── Edit Modal ─── */
        .sal-overlay {
          position: fixed;
          inset: 0;
          background: rgba(15,23,42,0.55);
          backdrop-filter: blur(4px);
          z-index: 1000;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 24px;
        }
        .sal-modal {
          background: white;
          border-radius: 20px;
          width: 100%;
          max-width: 680px;
          max-height: 85vh;
          display: flex;
          flex-direction: column;
          box-shadow: 0 25px 60px rgba(0,0,0,0.2);
          overflow: hidden;
          animation: modalIn 0.25s ease-out;
        }
        @keyframes modalIn {
          from { opacity: 0; transform: translateY(20px) scale(0.97); }
          to   { opacity: 1; transform: translateY(0) scale(1); }
        }
        .sal-modal-header {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          padding: 28px 28px 20px;
          border-bottom: 1px solid #f1f5f9;
        }
        .sal-modal-header h2 {
          font-size: 1.25rem; font-weight: 800; color: #0f172a;
          margin: 0 0 4px 0;
        }
        .sal-modal-header p { font-size: 0.85rem; color: #64748b; margin: 0; }
        .sal-close-btn {
          padding: 8px;
          border: none; background: #f1f5f9; border-radius: 8px;
          cursor: pointer; color: #64748b;
          transition: all 0.2s;
        }
        .sal-close-btn:hover { background: #e2e8f0; color: #0f172a; }

        .sal-alert {
          display: flex; align-items: center; gap: 10px;
          margin: 0 28px;
          padding: 12px 16px;
          border-radius: 10px;
          font-size: 0.88rem;
          font-weight: 600;
        }
        .sal-alert-error { background: #fef2f2; color: #b91c1c; border: 1px solid #fecaca; }

        .sal-modal-body {
          flex: 1;
          overflow-y: auto;
          padding: 24px 28px;
        }
        .sal-section-label {
          display: flex; align-items: center; gap: 8px;
          font-size: 0.7rem;
          text-transform: uppercase;
          letter-spacing: 0.1em;
          font-weight: 800;
          color: #4f46e5;
          margin: 20px 0 14px;
        }
        .sal-section-label:first-child { margin-top: 0; }

        .sal-form-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 16px;
        }
        .sal-field { display: flex; flex-direction: column; gap: 6px; }
        .sal-field label {
          font-size: 0.72rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          color: #64748b;
        }
        .sal-field input, .sal-field select {
          height: 42px;
          padding: 0 14px;
          border: 1.5px solid #e2e8f0;
          border-radius: 10px;
          background: #f8fafc;
          font-size: 0.9rem;
          color: #0f172a;
          transition: all 0.2s;
          outline: none;
          font-family: inherit;
          box-sizing: border-box;
        }
        .sal-field input:focus, .sal-field select:focus {
          border-color: #6366f1;
          background: white;
          box-shadow: 0 0 0 3px rgba(99,102,241,0.1);
        }

        .sal-toggle-row { display: flex; gap: 12px; flex-wrap: wrap; }
        .sal-toggle {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 12px 18px;
          border: 1.5px solid #e2e8f0;
          border-radius: 10px;
          background: #f8fafc;
          cursor: pointer;
          font-size: 0.88rem;
          font-weight: 600;
          color: #475569;
          transition: all 0.2s;
          flex: 1;
          min-width: 220px;
        }
        .sal-toggle.active {
          border-color: #4f46e5;
          background: #eef2ff;
          color: #4f46e5;
        }
        .sal-toggle-dot {
          width: 18px; height: 18px;
          border-radius: 50%;
          border: 2px solid #cbd5e1;
          background: white;
          flex-shrink: 0;
          transition: all 0.2s;
        }
        .sal-toggle.active .sal-toggle-dot {
          background: #4f46e5;
          border-color: #4f46e5;
        }

        .sal-modal-footer {
          display: flex;
          justify-content: flex-end;
          gap: 12px;
          padding: 20px 28px;
          border-top: 1px solid #f1f5f9;
          background: #fafbff;
        }
        .sal-btn-cancel {
          padding: 10px 22px;
          border: 1.5px solid #e2e8f0;
          border-radius: 10px;
          background: white;
          color: #475569;
          font-weight: 700;
          font-size: 0.9rem;
          cursor: pointer;
          transition: all 0.2s;
        }
        .sal-btn-cancel:hover { background: #f1f5f9; }
        .sal-btn-save {
          padding: 10px 28px;
          border: none;
          border-radius: 10px;
          background: #4f46e5;
          color: white;
          font-weight: 700;
          font-size: 0.9rem;
          cursor: pointer;
          box-shadow: 0 4px 14px rgba(79,70,229,0.35);
          transition: all 0.2s;
        }
        .sal-btn-save:hover:not(:disabled) { background: #4338ca; transform: translateY(-1px); }
        .sal-btn-save:disabled { opacity: 0.65; cursor: not-allowed; }

        .spin { animation: spin 1s linear infinite; }
        @keyframes spin { to { transform: rotate(360deg); } }

        /* ─── Responsive ─── */
        @media (max-width: 900px) {
          .sal-kpi-grid { grid-template-columns: 1fr 1fr; }
          .sal-form-grid { grid-template-columns: 1fr; }
          .sal-detail-grid { grid-template-columns: 1fr; }
          .sal-detail-block { border-right: none; border-bottom: 1px solid #f1f5f9; }
        }
        @media (max-width: 600px) {
          .sal-kpi-grid { grid-template-columns: 1fr; }
        }
        /* ─── Advances Specific ─── */
        .sal-advance-toolbar { justify-content: space-between; }
        .sal-adv-reason { font-weight: 600; color: #1e293b; font-size: 0.9rem; }
        .sal-progress-wrap { width: 140px; }
        .sal-progress-labels { display: flex; justify-content: space-between; font-size: 0.75rem; color: #64748b; margin-bottom: 4px; font-weight: 600; }
        .sal-progress-bg { height: 6px; background: #e2e8f0; border-radius: 4px; overflow: hidden; }
        .sal-progress-fill { height: 100%; background: #4f46e5; border-radius: 4px; transition: width 0.3s; }
        
        .sal-adv-actions { display: flex; gap: 8px; align-items: center; }
        .sal-icon-btn { 
          display: flex; align-items: center; gap: 6px; padding: 6px 10px; 
          border-radius: 6px; border: none; cursor: pointer; font-weight: 600; font-size: 0.8rem;
          transition: all 0.2s;
        }
        .sal-icon-btn.approve { background: #dcfce7; color: #10b981; }
        .sal-icon-btn.approve:hover { background: #bbf7d0; }
        .sal-icon-btn.reject { background: #fee2e2; color: #ef4444; }
        .sal-icon-btn.reject:hover { background: #fecaca; }
        .sal-icon-btn.disburse { background: #dbeafe; color: #3b82f6; }
        .sal-icon-btn.disburse:hover { background: #bfdbfe; }
        .sal-icon-btn.repay { background: #f1f5f9; color: #475569; }
        .sal-icon-btn.repay:hover { background: #e2e8f0; }
        
        .sal-btn-success { background: #10b981; }
        .sal-btn-success:hover:not(:disabled) { background: #059669; }
        .sal-btn-danger { background: #ef4444; }
        .sal-btn-danger:hover:not(:disabled) { background: #dc2626; }
        .sal-modal-sm { max-width: 450px !important; }
        .sal-deduction-preview { background: #f8fafc; padding: 12px; border-radius: 8px; color: #475569; font-size: 0.85rem; display: flex; align-items: center; gap: 6px; border: 1px dashed #cbd5e1; }
        
        .sal-tab-badge { background: #ef4444; color: white; padding: 2px 6px; border-radius: 10px; font-size: 0.7rem; font-weight: 800; margin-left: 4px; }

        .print-only-payslip-wrapper { display: none !important; }

        @media print {
          /* Hide non-printable app UI elements */
          .no-print,
          .sal-header,
          .sal-kpi-grid,
          .sal-page-header,
          .sal-tab-bar,
          .sal-toolbar,
          .sal-toast,
          .sal-card,
          .sal-generator-overlay,
          .sidebar,
          .mobile-header,
          .mobile-overlay,
          .shell-topbar,
          .sal-header-actions,
          .sal-payroll-controls,
          .sal-edit-btn,
          .sal-mark-paid-btn,
          .sal-modal-header,
          .sal-modal-footer,
          .sal-close-btn,
          .sal-modal:not(.payslip-preview-modal),
          .sal-overlay:not(.payslip-preview-overlay),
          .sal-row:not(.expanded) + .sal-detail-row,
          .sal-detail-row,
          .sal-table th:last-child,
          .sal-table td:last-child {
            display: none !important;
          }

          .print-only-payslip-wrapper {
            display: block !important;
            width: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
            background: #ffffff !important;
          }

          body {
            background: white !important;
            color: black !important;
            margin: 0 !important;
            padding: 0 !important;
            overflow: visible !important;
          }

          .app-shell {
            display: block !important;
          }

          main.content {
            padding: 0 !important;
            margin: 0 !important;
            width: 100% !important;
          }

          .sal-page {
            max-width: 100% !important;
            padding: 0 !important;
            margin: 0 !important;
          }

          /* Payslip Print Isolation */
          .payslip-preview-overlay {
            position: static !important;
            display: block !important;
            background: transparent !important;
            backdrop-filter: none !important;
            padding: 0 !important;
            margin: 0 !important;
            width: 100% !important;
            height: auto !important;
            overflow: visible !important;
            inset: auto !important;
            z-index: auto !important;
          }

          .payslip-preview-modal {
            position: static !important;
            display: block !important;
            background: transparent !important;
            box-shadow: none !important;
            border: none !important;
            border-radius: 0 !important;
            max-width: 100% !important;
            width: 100% !important;
            max-height: none !important;
            height: auto !important;
            overflow: visible !important;
            padding: 0 !important;
            margin: 0 !important;
            animation: none !important;
          }

          .payslip-preview-modal .sal-modal-body {
            background: transparent !important;
            padding: 0 !important;
            margin: 0 !important;
            overflow: visible !important;
            max-height: none !important;
            height: auto !important;
          }

          .payslip-preview-sheet {
            background: #ffffff !important;
            border: none !important;
            border-radius: 0 !important;
            box-shadow: none !important;
            padding: 0 !important;
            margin: 0 auto !important;
            max-width: 100% !important;
            width: 100% !important;
            box-sizing: border-box !important;
            overflow: visible !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
            page-break-inside: avoid !important;
            break-inside: avoid !important;
          }

          .payslip-preview-sheet * {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }

          .payslip-preview-sheet table {
            width: 100% !important;
            table-layout: fixed !important;
            border-collapse: collapse !important;
            box-sizing: border-box !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
            page-break-inside: avoid !important;
            break-inside: avoid !important;
          }

          .payslip-preview-sheet col:nth-child(1) { width: 50% !important; }
          .payslip-preview-sheet col:nth-child(2) { width: 25% !important; }
          .payslip-preview-sheet col:nth-child(3) { width: 25% !important; }

          .payslip-preview-sheet th,
          .payslip-preview-sheet td {
            box-sizing: border-box !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }

          .payslip-preview-sheet div {
            box-sizing: border-box !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }

          .sal-card {
            border: none !important;
            box-shadow: none !important;
            padding: 0 !important;
          }

          .sal-table-wrap {
            overflow: visible !important;
          }

          .sal-table {
            border: 1px solid #cbd5e1 !important;
            width: 100% !important;
          }

          .sal-table th {
            background: #f1f5f9 !important;
            color: #0f172a !important;
            border-bottom: 2px solid #cbd5e1 !important;
          }

          .sal-table td {
            border-bottom: 1px solid #e2e8f0 !important;
          }

          @page {
            size: A4 portrait;
            margin: 8mm 10mm;
          }
        }
      `}</style>
    </div>
  )
}
