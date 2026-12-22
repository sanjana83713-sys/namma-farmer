import { useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowRight, KeyRound, Leaf, Mail } from 'lucide-react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import BrandLogo from '../components/BrandLogo'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { authAPI } from '../services/endpoints'

export function LoginPage() {
  const { login } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const user = await login(email, password)
      const next = params.get('next')
      navigate(next || (user.is_admin ? '/admin' : '/'))
    } catch (err) {
      showToast(
        err.response?.data?.non_field_errors?.[0] ||
          err.response?.data?.detail ||
          'Invalid email or password.',
        'error'
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-[78vh] flex items-center justify-center px-4 py-12">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md rounded-[2rem] bg-white p-8 sm:p-10 border border-emerald-900/10 nf-card-shadow"
      >
        <div className="text-center mb-7">
          <BrandLogo />
          <h1 className="mt-5 text-2xl font-bold text-[#123012]">Welcome Back</h1>
          <p className="text-sm text-gray-500 mt-1">Sign in to order fresh vegetables</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-bold text-gray-600">Email Address</label>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="mt-1 w-full rounded-2xl border border-emerald-900/15 bg-[#F5FAF2] px-4 py-3 text-sm focus:border-[#228B22] focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <div className="flex justify-between items-center">
              <label className="text-xs font-bold text-gray-600">Password</label>
              <Link to="/forgot-password" className="text-xs font-semibold text-[#228B22] hover:underline">
                Forgot password?
              </Link>
            </div>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="mt-1 w-full rounded-2xl border border-emerald-900/15 bg-[#F5FAF2] px-4 py-3 text-sm focus:border-[#228B22] focus:bg-white focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="w-full flex items-center justify-center gap-2 rounded-2xl bg-[#228B22] py-3.5 text-sm font-bold text-white shadow-lg shadow-[#228B22]/25 hover:bg-[#165e16] disabled:opacity-50 transition"
          >
            {submitting ? 'Signing in...' : 'Sign In'} <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        {/* Demo credentials helper */}
        <div className="mt-6 rounded-2xl bg-[#F5FAF2] border border-emerald-900/10 p-3.5 text-xs text-gray-600 space-y-1.5">
          <p className="font-bold text-[#165e16] flex items-center gap-1.5">
            <Leaf className="h-3.5 w-3.5" /> Quick Demo Accounts
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                setEmail('arjun@example.com')
                setPassword('fresh123')
              }}
              className="rounded-xl bg-white border border-emerald-900/10 px-2.5 py-1.5 font-semibold hover:border-[#228B22]"
            >
              Customer Demo
            </button>
            <button
              type="button"
              onClick={() => {
                setEmail('admin@nammafarmer.in')
                setPassword('admin123')
              }}
              className="rounded-xl bg-[#172817] text-white px-2.5 py-1.5 font-semibold hover:bg-[#228B22]"
            >
              Admin Demo
            </button>
          </div>
        </div>

        <p className="mt-6 text-center text-sm text-gray-600">
          New to Namma Farmer?{' '}
          <Link to="/register" className="font-bold text-[#228B22] hover:underline">
            Create an Account
          </Link>
        </p>
      </motion.div>
    </div>
  )
}

export function RegisterPage() {
  const { register } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()
  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    password: '',
    confirm_password: '',
  })
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (form.password !== form.confirm_password) {
      showToast('Passwords do not match.', 'error')
      return
    }
    setSubmitting(true)
    try {
      await register(form)
      navigate('/')
    } catch (err) {
      const msg = Object.values(err.response?.data || {}).flat().join(' ') || 'Registration failed.'
      showToast(msg, 'error')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-[78vh] flex items-center justify-center px-4 py-12">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md rounded-[2rem] bg-white p-8 sm:p-10 border border-emerald-900/10 nf-card-shadow"
      >
        <div className="text-center mb-6">
          <BrandLogo />
          <h1 className="mt-5 text-2xl font-bold text-[#123012]">Create Your Account</h1>
          <p className="text-sm text-gray-500 mt-1">Fresh veggies delivered to your doorstep</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="text-xs font-bold text-gray-600">Full Name</label>
            <input
              required
              autoComplete="name"
              value={form.full_name}
              onChange={(e) => setForm({ ...form, full_name: e.target.value })}
              className="mt-1 w-full rounded-2xl border border-emerald-900/15 bg-[#F5FAF2] px-4 py-2.5 text-sm focus:border-[#228B22] focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label className="text-xs font-bold text-gray-600">Email Address</label>
            <input
              type="email"
              required
              autoComplete="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="mt-1 w-full rounded-2xl border border-emerald-900/15 bg-[#F5FAF2] px-4 py-2.5 text-sm focus:border-[#228B22] focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label className="text-xs font-bold text-gray-600">Mobile Number</label>
            <input
              type="tel"
              required
              autoComplete="tel"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="mt-1 w-full rounded-2xl border border-emerald-900/15 bg-[#F5FAF2] px-4 py-2.5 text-sm focus:border-[#228B22] focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label className="text-xs font-bold text-gray-600">Password</label>
            <input
              type="password"
              required
              minLength={6}
              autoComplete="new-password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="mt-1 w-full rounded-2xl border border-emerald-900/15 bg-[#F5FAF2] px-4 py-2.5 text-sm focus:border-[#228B22] focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label className="text-xs font-bold text-gray-600">Confirm Password</label>
            <input
              type="password"
              required
              minLength={6}
              autoComplete="new-password"
              value={form.confirm_password}
              onChange={(e) => setForm({ ...form, confirm_password: e.target.value })}
              className="mt-1 w-full rounded-2xl border border-emerald-900/15 bg-[#F5FAF2] px-4 py-2.5 text-sm focus:border-[#228B22] focus:bg-white focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-2xl bg-[#228B22] py-3.5 text-sm font-bold text-white shadow-lg hover:bg-[#165e16] disabled:opacity-50 transition mt-2"
          >
            {submitting ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-gray-600">
          Already have an account?{' '}
          <Link to="/login" className="font-bold text-[#228B22] hover:underline">
            Sign In
          </Link>
        </p>
      </motion.div>
    </div>
  )
}

export function ForgotPasswordPage() {
  const { showToast } = useToast()
  const navigate = useNavigate()
  const [step, setStep] = useState(1)
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [demoCode, setDemoCode] = useState('')

  const requestCode = async (e) => {
    e.preventDefault()
    try {
      const res = await authAPI.forgotPassword(email)
      showToast(res.data.detail)
      if (res.data.demo_reset_code) setDemoCode(res.data.demo_reset_code)
      setStep(2)
    } catch {
      showToast('Could not generate reset code.', 'error')
    }
  }

  const confirmReset = async (e) => {
    e.preventDefault()
    try {
      const res = await authAPI.resetPassword({ email, code, new_password: newPassword })
      showToast(res.data.detail)
      navigate('/login')
    } catch (err) {
      showToast(err.response?.data?.detail || 'Invalid reset code.', 'error')
    }
  }

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-[2rem] bg-white p-8 border border-emerald-900/10 nf-card-shadow">
        <div className="text-center mb-6">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#e7f4e4] text-[#228B22]">
            {step === 1 ? <Mail className="h-6 w-6" /> : <KeyRound className="h-6 w-6" />}
          </div>
          <h1 className="mt-4 text-2xl font-bold text-[#123012]">Reset Password</h1>
          <p className="text-sm text-gray-500 mt-1">
            {step === 1 ? 'Enter your registered email to receive a 6-digit code.' : 'Enter the reset code and your new password.'}
          </p>
        </div>

        {step === 1 ? (
          <form onSubmit={requestCode} className="space-y-4">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-2xl border border-emerald-900/15 bg-[#F5FAF2] px-4 py-3 text-sm focus:border-[#228B22] focus:outline-none"
            />
            <button type="submit" className="w-full rounded-2xl bg-[#228B22] py-3 text-sm font-bold text-white hover:bg-[#165e16]">
              Send Reset Code
            </button>
          </form>
        ) : (
          <form onSubmit={confirmReset} className="space-y-4">
            {demoCode && (
              <div className="rounded-2xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-800">
                Dev Mode Reset Code: <strong className="font-mono text-sm">{demoCode}</strong>
              </div>
            )}
            <input
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="6-digit reset code"
              className="w-full rounded-2xl border border-emerald-900/15 bg-[#F5FAF2] px-4 py-3 text-sm focus:border-[#228B22] focus:outline-none"
            />
            <input
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="New password"
              className="w-full rounded-2xl border border-emerald-900/15 bg-[#F5FAF2] px-4 py-3 text-sm focus:border-[#228B22] focus:outline-none"
            />
            <button type="submit" className="w-full rounded-2xl bg-[#228B22] py-3 text-sm font-bold text-white hover:bg-[#165e16]">
              Update Password
            </button>
          </form>
        )}

        <p className="mt-5 text-center text-xs text-gray-500">
          <Link to="/login" className="font-bold text-[#228B22] hover:underline">Back to Login</Link>
        </p>
      </div>
    </div>
  )
}
