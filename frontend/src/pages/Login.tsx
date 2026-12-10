import { useState, type FormEvent } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Link, Navigate, useSearchParams } from 'react-router'
import { login } from '../api/auth'
import { useAuth } from '../auth/useAuth'
import AuthCard from '../components/AuthCard'
import Button from '../components/Button'
import ErrorMessage from '../components/ErrorMessage'
import Input from '../components/Input'
import { safeReturnUrl, withReturnUrl } from '../lib/returnUrl'
import { validateEmail, validatePasswordPresent } from '../lib/validation'

type FieldErrors = { email?: string; password?: string }

function Login() {
  const { user, signIn } = useAuth()
  const [searchParams] = useSearchParams()
  const rawReturnUrl = searchParams.get('returnUrl')
  const returnUrl = safeReturnUrl(rawReturnUrl)

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})

  // useMutation: veri değiştiren / gönderen istekler için (useQuery okumak içindi).
  // mutate() isteği başlatır; isPending, error gibi durumları bizim yerimize tutar.
  const mutation = useMutation({
    mutationFn: login,
    // Giriş başarılı: oturumu kaydet. user dolunca aşağıdaki <Navigate> returnUrl'e götürür.
    onSuccess: signIn,
  })

  // Zaten giriş yapılmışsa (ya da az önce yapıldıysa) formu gösterme, hedefe git.
  if (user) return <Navigate to={returnUrl} replace />

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const errors: FieldErrors = {
      email: validateEmail(email),
      password: validatePasswordPresent(password),
    }
    setFieldErrors(errors)
    if (errors.email || errors.password) return

    mutation.mutate({ email: email.trim(), password })
  }

  return (
    <AuthCard
      title="Welcome back"
      subtitle="Log in to return to your shelves."
      footer={
        <>
          New to Tale?{' '}
          <Link
            to={withReturnUrl('/register', rawReturnUrl)}
            className="font-semibold text-primary-hover underline hover:text-foreground"
          >
            Create an account
          </Link>
        </>
      }
    >
      <title>Log in · Tale</title>

      {/* noValidate: tarayıcının kendi baloncuk uyarıları yerine bizim mesajlarımız görünsün. */}
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        {mutation.error && <ErrorMessage error={mutation.error} />}

        <Input
          label="Email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value)
            setFieldErrors((prev) => ({ ...prev, email: undefined }))
          }}
          error={fieldErrors.email}
        />

        <Input
          label="Password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => {
            setPassword(event.target.value)
            setFieldErrors((prev) => ({ ...prev, password: undefined }))
          }}
          error={fieldErrors.password}
        />

        <Button type="submit" isLoading={mutation.isPending} className="w-full">
          {mutation.isPending ? 'Logging in…' : 'Log in'}
        </Button>
      </form>
    </AuthCard>
  )
}

export default Login
