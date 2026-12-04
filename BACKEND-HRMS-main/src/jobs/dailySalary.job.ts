import { prisma } from '../config/database'
import { dailySalaryService } from '../services/dailySalary.service'

let lastAutoCalculatedIstDate = ''

function getIstParts() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(new Date())

  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]))
  return {
    dateStr: `${map.year}-${map.month}-${map.day}`,
    year: Number(map.year),
    month: Number(map.month),
    hour: Number(map.hour),
  }
}

export async function runDailySalary7PmJob(force = false) {
  const ist = getIstParts()

  // Trigger automatically at or after 7:00 PM IST (19:00), once per IST date
  if (!force) {
    if (ist.hour < 19) return
    if (lastAutoCalculatedIstDate === ist.dateStr) return
  }

  lastAutoCalculatedIstDate = ist.dateStr

  const tenants = await prisma.tenant.findMany({
    where: { status: 'ACTIVE' },
    select: { id: true, name: true },
  })

  for (const tenant of tenants) {
    try {
      const res = await dailySalaryService.calculateForMonth(
        tenant.id,
        ist.month,
        ist.year,
        ist.dateStr
      )
      console.log(
        `[DAILY_SALARY_7PM] Tenant ${tenant.name}: updated ${res.entriesUpdated} entries for ${ist.dateStr}`
      )
    } catch (err: any) {
      console.error(`[DAILY_SALARY_7PM] Failed for tenant ${tenant.id}:`, err?.message || err)
    }
  }
}

