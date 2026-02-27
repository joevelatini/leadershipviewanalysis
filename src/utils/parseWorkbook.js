import * as XLSX from 'xlsx'

const DEPT_SHEETS = [
  { sheetNames: ['GTM', 'GTM Reccurring', 'GTM Recurring'], label: 'GTM' },
  { sheetNames: ['G&A', 'G&A ', 'GA'], label: 'G&A' },
  { sheetNames: ['Product & Engineering', 'Product & Eng', 'Engineering'], label: 'Product & Engineering' },
]

function findSheet(wb, names) {
  for (const name of names) {
    const found = wb.SheetNames.find(s => s.trim().toLowerCase() === name.trim().toLowerCase())
    if (found) return wb.Sheets[found]
  }
  return null
}

function getRows(sheet) {
  if (!sheet) return []
  return XLSX.utils.sheet_to_json(sheet, { defval: null })
}

function detectLatestMonth(rows, monthKey) {
  const ORDER = ['January','February','March','April','May','June','July','August','September','October','November','December']
  const months = [...new Set(rows.map(r => r[monthKey]).filter(Boolean))]
  return months.sort((a, b) => ORDER.indexOf(b) - ORDER.indexOf(a))[0] || null
}

function findKey(obj, candidates) {
  const keys = Object.keys(obj)
  for (const c of candidates) {
    const found = keys.find(k => k.trim().toLowerCase() === c.trim().toLowerCase())
    if (found) return found
  }
  return null
}

export function parseWorkbook(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target.result)
        const wb = XLSX.read(data, { type: 'array' })

        // --- Recurring by User ---
        const recurringSheetName = wb.SheetNames.find(s =>
          s.toLowerCase().includes('recurring by user')
        )
        const recurringRows = recurringSheetName ? getRows(wb.Sheets[recurringSheetName]) : []

        const recurringByTeam = {}
        recurringRows.forEach(row => {
          const team = row['Team'] || row['team']
          const count = parseFloat(row['Recurring'] || row['recurring'] || 0)
          if (!team) return
          if (!recurringByTeam[team]) recurringByTeam[team] = { habitual: 0 }
          if (count >= 3) recurringByTeam[team].habitual++
        })

        // --- Parse each dept ---
        const parsedDepts = []

        for (const deptDef of DEPT_SHEETS) {
          // For GTM, use the main GTM sheet (not the Recurring variant)
          const sheetName = deptDef.label === 'GTM'
            ? wb.SheetNames.find(s => s.trim() === 'GTM')
            : wb.SheetNames.find(s =>
                deptDef.sheetNames.some(n => s.trim().toLowerCase() === n.trim().toLowerCase())
              )
          if (!sheetName) continue
          const sheet = wb.Sheets[sheetName]
          const rows = getRows(sheet)
          if (!rows.length) continue

          const sample = rows.find(r => Object.values(r).some(v => v !== null)) || rows[0]
          const monthKey = findKey(sample, ['Month', 'month'])
          const userKey = findKey(sample, ['User', 'user', 'Name'])
          const classKey = findKey(sample, ['Classification', 'classification'])
          const burnoutKey = findKey(sample, ['10+ Recurring', '10+', '10+ recurring'])
          const teamKey = findKey(sample, ['Team', 'team'])

          if (!monthKey || !userKey) continue

          const latestMonth = detectLatestMonth(rows, monthKey)
          if (!latestMonth) continue

          const monthRows = rows.filter(r => r[monthKey] === latestMonth)

          // Unique users this month
          const uniqueUsers = new Set(monthRows.map(r => r[userKey]).filter(Boolean))
          const totalUsers = uniqueUsers.size

          // Under 5.5
          const underUsers = new Set(
            monthRows
              .filter(r => r[classKey] && String(r[classKey]).toLowerCase().includes('under'))
              .map(r => r[userKey])
              .filter(Boolean)
          )

          // Burnout (10+)
          const burnoutUsers = [...new Set(
            monthRows
              .filter(r => r[burnoutKey] && String(r[burnoutKey]).includes('10'))
              .map(r => r[userKey])
              .filter(Boolean)
          )]

          const pct = totalUsers > 0 ? Math.round((underUsers.size / totalUsers) * 100) : 0

          // Habitual from recurring sheet — match by teams in this dept
          const deptTeams = new Set(rows.map(r => r[teamKey]).filter(Boolean))
          let habitualCount = 0
          Object.entries(recurringByTeam).forEach(([team, data]) => {
            if (deptTeams.has(team)) habitualCount += data.habitual
          })

          parsedDepts.push({
            name: deptDef.label,
            pct: String(pct),
            lowProd: String(underUsers.size),
            habitual: String(habitualCount),
            habitualNote: '',
            burnoutNames: burnoutUsers.join('\n'),
            burnoutTotal: String(burnoutUsers.length),
            burnoutRecurring: habitualCount > 0 ? `${habitualCount} appear on list 3 months in a row` : '',
            _month: latestMonth,
          })
        }

        const period = parsedDepts[0]?._month
          ? `${parsedDepts[0]._month} ${new Date().getFullYear()}`
          : ''
        parsedDepts.forEach(d => delete d._month)

        resolve({
          company: { name: '', period, salary: '75000', targetHrs: '5.5' },
          depts: parsedDepts,
        })
      } catch (err) {
        reject(err)
      }
    }
    reader.onerror = reject
    reader.readAsArrayBuffer(file)
  })
}
