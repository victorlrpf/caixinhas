import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { AuthLayout } from '@/components/AuthLayout'
import { Button, ErrorBox, Field, Input } from '@/components/ui'
import { safeNext } from '@/components/RequireAuth'
import { signIn } from '@/lib/api/auth'

const schema = z.object({
  email: z.string().trim().email('Digite um e-mail válido.'),
  password: z.string().min(1, 'Digite sua senha.'),
})
type Form = z.infer<typeof schema>

export default function Entrar() {
  const navigate = useNavigate()
  const location = useLocation()
  const [error, setError] = useState<unknown>(null)
  const { register, handleSubmit, formState } = useForm<Form>({ resolver: zodResolver(schema) })
  const next = safeNext(location.search)
  const qs = next !== '/' ? `?next=${encodeURIComponent(next)}` : ''

  const onSubmit = handleSubmit(async (values) => {
    setError(null)
    try {
      await signIn(values.email, values.password)
      navigate(next, { replace: true })
    } catch (e) {
      setError(e)
    }
  })

  return (
    <AuthLayout title="Entrar" subtitle="Acompanhe as caixinhas do seu grupo.">
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <Field label="E-mail" htmlFor="email" error={formState.errors.email?.message}>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            {...register('email')}
          />
        </Field>
        <Field label="Senha" htmlFor="password" error={formState.errors.password?.message}>
          <Input
            id="password"
            type="password"
            autoComplete="current-password"
            {...register('password')}
          />
        </Field>
        {error ? <ErrorBox error={error} /> : null}
        <Button type="submit" full loading={formState.isSubmitting}>
          Entrar
        </Button>
        <div className="flex justify-between text-sm">
          <Link to="/recuperar-senha" className="text-emerald-700 hover:underline">
            Esqueci a senha
          </Link>
          <Link
            to={`/cadastro${qs}`}
            className="font-medium text-emerald-700 hover:text-emerald-800"
          >
            Criar conta
          </Link>
        </div>
      </form>
    </AuthLayout>
  )
}
