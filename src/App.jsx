import { useState } from 'react'
import UploadPage from './components/UploadPage'
import InputPage from './components/InputPage'
import ReportPage from './components/ReportPage'

export const BLANK_DEPT = (id) => ({
  id,
  name: '',
  pct: '',
  lowProd: '',
  habitual: '',
  habitualNote: '',
  burnoutNames: '',
  burnoutTotal: '',
  burnoutRecurring: '',
})

export const BLANK_COMPANY = {
  name: '',
  period: '',
  salary: '',
  targetHrs: '',
}

const INITIAL_DEPTS = [BLANK_DEPT(1), BLANK_DEPT(2), BLANK_DEPT(3)]

export default function App() {
  const [page, setPage] = useState('upload')
  const [company, setCompany] = useState({ ...BLANK_COMPANY })
  const [depts, setDepts] = useState(INITIAL_DEPTS)
  const [nextId, setNextId] = useState(4)

  const goToInput = () => setPage('input')
  const goToReport = () => setPage('report')
  const goToUpload = () => setPage('upload')

  const clearAll = () => {
    setCompany({ ...BLANK_COMPANY })
    setDepts([BLANK_DEPT(1), BLANK_DEPT(2), BLANK_DEPT(3)])
    setNextId(4)
  }

  const handleParsed = (parsedCompany, parsedDepts) => {
    setCompany(parsedCompany)
    setDepts(parsedDepts.map((d, i) => ({ ...d, id: i + 1 })))
    setNextId(parsedDepts.length + 1)
    setPage('input')
  }

  const handleSkip = () => {
    clearAll()
    setPage('input')
  }

  if (page === 'upload') return (
    <UploadPage onParsed={handleParsed} onSkip={handleSkip} />
  )
  if (page === 'input') return (
    <InputPage
      company={company}
      setCompany={setCompany}
      depts={depts}
      setDepts={setDepts}
      nextId={nextId}
      setNextId={setNextId}
      onGenerate={goToReport}
      onClear={() => { clearAll(); goToUpload() }}
    />
  )
  return (
    <ReportPage company={company} depts={depts} onBack={goToInput} />
  )
}
