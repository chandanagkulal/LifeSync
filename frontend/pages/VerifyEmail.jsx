import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { apiRequest } from '../services/api'

function VerifyEmail() {
  const [searchParams] = useSearchParams()
  const [message, setMessage] = useState('Verifying your email...')
  const [error, setError] = useState(false)
  const requestStarted = useRef(false)

  useEffect(() => {
    if (requestStarted.current) return
    requestStarted.current = true

    const token = searchParams.get('token')
    if (!token) {
      setMessage('This verification link is invalid or missing its token.')
      setError(true)
      return
    }

    apiRequest('/api/auth/verify-email', {
      method: 'POST',
      body: JSON.stringify({ token }),
    })
      .then((data) => setMessage(data.message))
      .catch((verificationError) => {
        setMessage(verificationError.message)
        setError(true)
      })
  }, [searchParams])

  return (
    <main style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 24, background: '#fcf9f5', fontFamily: 'Manrope, sans-serif' }}>
      <section style={{ maxWidth: 460, width: '100%', padding: 36, border: '1px solid #eee7df', borderRadius: 16, background: '#fff', textAlign: 'center' }}>
        <h1 style={{ color: '#302923' }}>Email verification</h1>
        <p role="status" style={{ color: error ? '#b42318' : '#827a72', lineHeight: 1.6 }}>{message}</p>
        {!error && message.startsWith('Email verified') && <Link to="/login" style={{ color: 'var(--ls-accent)', fontWeight: 700 }}>Go to login</Link>}
      </section>
    </main>
  )
}

export default VerifyEmail
