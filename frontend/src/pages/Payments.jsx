import { useEffect, useState } from 'react'
import api, { errMsg, fmtDate, inr } from '../api'

export default function Payments() {
  const [rows, setRows] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api.get('/payments').then((r) => setRows(r.data)).catch((e) => setError(errMsg(e)))
  }, [])

  if (error) return <div className="alert error">{error}</div>
  if (!rows) return <p className="muted">Loading...</p>
  const total = rows.reduce((s, p) => s + p.amount, 0)

  return (
    <>
      <h2>Payment history</h2>
      <div className="card">
        {rows.length === 0 ? (
          <p className="muted">No payments recorded yet.</p>
        ) : (
          <>
            <p className="muted small">{rows.length} payments · total {inr(total)}</p>
            <div className="table-wrap">
              <table>
                <thead><tr><th>Paid on</th><th>Student</th><th>For due date</th><th>Amount</th><th>Note</th></tr></thead>
                <tbody>
                  {rows.map((p) => (
                    <tr key={p._id}>
                      <td>{fmtDate(p.paidOn)}</td>
                      <td>{p.studentName}</td>
                      <td>{fmtDate(p.forDueDate)}</td>
                      <td>{inr(p.amount)}</td>
                      <td>{p.note || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </>
  )
}
