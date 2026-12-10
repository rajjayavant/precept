"use client";

import { useEffect, useState } from "react";

interface Employee {
  id: string;
  full_name: string;
  email: string;
  department: string;
  location: string;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export default function Home() {
  const [employees, setEmployees] = useState<Employee[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!API_URL) {
      setError("NEXT_PUBLIC_API_URL is not set");
      return;
    }
    fetch(`${API_URL}/employees`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((data: { employees: Employee[] }) => setEmployees(data.employees))
      .catch((e: unknown) => setError(e instanceof Error ? e.message : String(e)));
  }, []);

  return (
    <main>
      <h1>Employees</h1>
      {error && <p role="alert">Failed to load employees: {error}</p>}
      {!error && !employees && <p>Loading…</p>}
      {employees && (
        <ul data-testid="employees">
          {employees.map((e) => (
            <li key={e.id}>
              <strong>{e.full_name}</strong> · {e.department} · {e.location} · {e.email}
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
