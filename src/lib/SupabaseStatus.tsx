
import { useEffect, useState } from 'react'

type Status = 'checking' | 'connected' | 'failed'

export default function SupabaseStatus() {
  const [authStatus, setAuthStatus] = useState<Status>('checking')
    const [databaseStatus, setDatabaseStatus] = useState<Status>('checking')

      useEffect(() => {
          const url = import.meta.env.VITE_SUPABASE_URL
              const key = import.meta.env.VITE_SUPABASE_ANON_KEY

                  fetch(`${url}/auth/v1/health`, {
                        headers: { apikey: key },
                            })
                                  .then((response) => {
                                          setAuthStatus(response.ok ? 'connected' : 'failed')
                                                })
                                                      .catch(() => setAuthStatus('failed'))

                                                          fetch(`${url}/rest/v1/`, {
                                                              headers: {
                                                                  apikey: key,
                                                                      Authorization: `Bearer ${key}`,
                                                                        },
                                                                        })
                                                                          .then(async (response) => {
                                                                              if (response.status === 401 || response.status === 403) {
                                                                                    setDatabaseStatus('connected')
                                                                                        } else {
                                                                                              setDatabaseStatus(response.ok ? 'connected' : 'failed')
                                                                                                  }
                                                                                                    })
                                                                                                      .catch(() => setDatabaseStatus('failed'))
                                                          
                                                                                                                    .catch(() => setDatabaseStatus('failed'))
                                                                                                                      }, [])

                                                                                                                        const statusStyle = (status: Status) => ({
                                                                                                                            padding: '8px 12px',
                                                                                                                                borderRadius: '8px',
                                                                                                                                    fontSize: '13px',
                                                                                                                                        background:
                                                                                                                                              status === 'connected' ? '#e8f5ec' :
                                                                                                                                                    status === 'failed' ? '#fdecec' : '#f2f2f2',
                                                                                                                                                        color:
                                                                                                                                                              status === 'connected' ? '#267343' :
                                                                                                                                                                    status === 'failed' ? '#a52a2a' : '#666',
                                                                                                                                                                      })

                                                                                                                                                                        return (
                                                                                                                                                                            <div style={{ display: 'grid', gap: '8px', margin: '12px 0' }}>
                                                                                                                                                                                  <div style={statusStyle(authStatus)}>
                                                                                                                                                                                          {authStatus === 'checking' && 'Memeriksa layanan login...'}
                                                                                                                                                                                                  {authStatus === 'connected' && '✓ Layanan login Supabase terjangkau'}
                                                                                                                                                                                                          {authStatus === 'failed' && '✕ Layanan login belum dapat dijangkau'}
                                                                                                                                                                                                                </div>

                                                                                                                                                                                                                      <div style={statusStyle(databaseStatus)}>
                                                                                                                                                                                                                              {databaseStatus === 'checking' && 'Memeriksa API database...'}
                                                                                                                                                                                                                                      {databaseStatus === 'connected' && '✓ API database Supabase merespons'}
                                                                                                                                                                                                                                              {databaseStatus === 'failed' && '✕ API database belum dapat dijangkau'}
                                                                                                                                                                                                                                                    </div>
                                                                                                                                                                                                                                                        </div>
                                                                                                                                                                                                                                                          )
                                                                                                                                                                                                                                                          }
