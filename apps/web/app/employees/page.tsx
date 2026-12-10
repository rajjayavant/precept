import { Plus } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { Suspense } from 'react'
import { EmployeeTable } from '@/components/employees/EmployeeTable'
import { PageHeader } from '@/components/PageHeader'
import { AsOfDatePicker } from '@/components/shell/AsOfDatePicker'
import { Button } from '@/components/ui/button'
import { api } from '@/lib/api'
import { formatDate } from '@/lib/format'

export const metadata: Metadata = { title: 'Employees' }

export default async function EmployeesPage({ searchParams }: { searchParams: Promise<{ date?: string }> }) {
  const { today } = await api.health()
  const date = (await searchParams).date || today
  const employees = await api.employees(date)
  return (
    <>
      <PageHeader
        title="Employees"
        description={<>Everyone on record on <span className="font-mono text-[13px]">{formatDate(date)}</span>{date === today ? ' (today)' : ''}.</>}
        actions={<Button asChild><Link href="/employees/new"><Plus aria-hidden />Add employee</Link></Button>}
      />
      <Suspense fallback={null}><AsOfDatePicker today={today} id="as-of-page" className="mb-4 flex items-center gap-2 sm:hidden" /></Suspense>
      <EmployeeTable employees={employees} dateQuery={date === today ? '' : `?date=${date}`} />
    </>
  )
}
