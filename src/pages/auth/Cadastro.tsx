import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { AuthLayout } from '@/components/AuthLayout'
import { Button, ErrorBox, Field, Input } from '@/components/ui'
import { safeNext } from '@/components/RequireAuth'
import { signUp } from '@/lib/api/auth'

const schema = z
  .object({
    full_name: z
      .string()
      .trim()
      .min(2, 'Digite seu nome (pelo menos 2 letras).')
      .max(80, 'Nome muito longo.'),
    email: z.string().trim().email('Digite um e-mail válido.'),
    password: z.string().min(6, 'A senha precisa ter pelo menos 6 caracteres.'),
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, {
    message: 'As senhas não são iguais.',
    path: ['confirm'],
  })
type Form = z.infer<typeof schema>

export default function Cadastro() {
  const navigate = useNavigate()
  const location = useLocation()
  const [error, setError] = useState<unknown>(null)
  const [sentTo, setSentTo] = useState<string | null>(null)
  const { register, handleSubmit, formState } = useForm<Form>({ resolver: zodResolver(schema) })
  const next = safeNext(location.search)
  const qs = next !== '/' ? `?next=${encodeURIComponent(next)}` : ''

  const onSubmit = handleSubmit(async (values) => {
    setError(null)
    try {
      const { needsConfirmation } = await signUp(
        values.full_name,
        values.email,
        values.password,
        `${window.location.origin}${next}`,
      )
      if (needsConfirmation) setSentTo(values.email)
      else navigate(next, { replace: true })
    } catch (e) {
      setError(e)
    }
  })

  if (sentTo) {
    return (
      <AuthLayout title="Confirme seu e-mail">
        <p className="text-sm text-zinc-700">
          Enviamos um link de confirmação para <strong>{sentTo}</strong>. Abra o e-mail e toque no
          link para ativar a conta. Se não aparecer, olhe a caixa de spam.
        </p>
        <Link
          to={`/entrar${qs}`}
          className="mt-4 block text-center text-sm font-medium text-emerald-700"
        >
          Voltar para o login
        </Link>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout title="Criar conta" subtitle="Leva menos de um minuto.">
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <Field label="Nome" htmlFor="full_name" error={formState.errors.full_name?.message}>
          <Input id="full_name" autoComplete="name" {...register('full_name')} />
        </Field>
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
            autoComplete="new-password"
            {...register('password')}
          />
        </Field>
        <Field label="Confirmar senha" htmlFor="confirm" error={formState.errors.confirm?.message}>
          <Input
            id="confirm"
            type="password"
            autoComplete="new-password"
            {...register('confirm')}
          />
        </Field>
        {error ? <ErrorBox error={error} /> : null}
        <Button type="submit" full loading={formState.isSubmitting}>
          Criar conta
        </Button>
        <p className="text-center text-sm text-zinc-600">
          Já tem conta?{' '}
          <Link to={`/entrar${qs}`} className="font-medium text-emerald-700 hover:text-emerald-800">
            Entrar
          </Link>
        </p>
      </form>
    </AuthLayout>
  )
}
