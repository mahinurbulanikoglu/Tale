import { useState, type FormEvent } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Link, Navigate, useSearchParams } from 'react-router'
import { register } from '../api/auth'
import { useAuth } from '../auth/useAuth'
import AuthCard from '../components/AuthCard'
import Button from '../components/Button'
import ErrorMessage from '../components/ErrorMessage'
import Input from '../components/Input'
import { safeReturnUrl, withReturnUrl } from '../lib/returnUrl'
import { validateEmail, validateNewPassword, validateUserName } from '../lib/validation'

type FieldErrors = { userName?: string; email?: string; password?: string }

function Register() {
  const { user, signIn } = useAuth()
  const [searchParams] = useSearchParams()
  const rawReturnUrl = searchParams.get('returnUrl')
  const returnUrl = safeReturnUrl(rawReturnUrl)

  const [userName, setUserName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})

  // Kayıt da token döndürür: başarılıysa kullanıcı doğrudan giriş yapmış olur.
  const mutation = useMutation({
    mutationFn: register,
    onSuccess: signIn,
  })

  if (user) return <Navigate to={returnUrl} replace />

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const errors: FieldErrors = {
      userName: validateUserName(userName),
      email: validateEmail(email),
      password: validateNewPassword(password),
    }
    setFieldErrors(errors)
    if (errors.userName || errors.email || errors.password) return

    mutation.mutate({ userName: userName.trim(), email: email.trim(), password })
  }

  // Alan değişince o alanın hatasını sil (kullanıcı düzeltirken kırmızı kalmasın).
  function clearError(field: keyof FieldErrors) {
    setFieldErrors((prev) => ({ ...prev, [field]: undefined }))
  }

  return (
    <AuthCard
      title="Create your account"
      subtitle="Start building your own enchanted library."
      footer={
        <>
          Already have an account?{' '}
          <Link
            to={withReturnUrl('/login', rawReturnUrl)}
            className="font-semibold text-primary-hover underline hover:text-foreground"
          >
            Log in
          </Link>
        </>
      }
    >
      <title>Create account · Tale</title>

      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        {mutation.error && <ErrorMessage error={mutation.error} />}

        <Input
          label="Username"
          autoComplete="username"
          value={userName}
          onChange={(event) => {
            setUserName(event.target.value)
            clearError('userName')
          }}
          error={fieldErrors.userName}
        />

        <Input
          label="Email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value)
            clearError('email')
          }}
          error={fieldErrors.email}
        />

        <Input
          label="Password"
          type="password"
          autoComplete="new-password"
          hint="At least 8 characters, with a number and a lowercase letter."
          value={password}
          onChange={(event) => {
            setPassword(event.target.value)
            clearError('password')
          }}
          error={fieldErrors.password}
        />

        <Button type="submit" isLoading={mutation.isPending} className="w-full">
          {mutation.isPending ? 'Creating account…' : 'Create account'}
        </Button>
      </form>
    </AuthCard>
  )
}

export default Register
