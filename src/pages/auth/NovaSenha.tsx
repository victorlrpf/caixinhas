import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Link, useNavigate } from 'react-router-dom'
import { AuthLayout } from '@/components/AuthLayout'
import { Button, ErrorBox, Field, Input, Loading } from '@/components/ui'
import { updatePassword } from '@/lib/api/auth'
import { useAuth } from '@/hooks/useAuth'

const schema = z
  .object({
    password: z.string().min(6, 'A senha precisa ter pelo menos 6 caracteres.'),
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, {
    message: 'As senhas não são iguais.',
    path: ['confirm'],
  })
type Form = z.infer<typeof schema>

export default function NovaSenha() {
  const { user, loading } = useAuth()
  const navigate = useNavigate()
  const [error, setError] = useState<unknown>(null)
  const { register, handleSubmit, formState } = useForm<Form>({ resolver: zodResolver(schema) })

  const onSubmit = handleSubmit(async ({ password }) => {
    setError(null)
    try {
      await updatePassword(password)
      navigate('/', { replace: true })
    } catch (e) {
      setError(e)
    }
  })

  if (loading) return <Loading />

  if (!user) {
    return (
      <AuthLayout title="Link inválido">
        <p className="text-sm text-slate-700">
          Esse link de redefinição expirou ou já foi usado. Peça um novo.
        </p>
        <Link
          to="/recuperar-senha"
          className="mt-4 block text-center text-sm font-semibold text-emerald-700"
        >
          Pedir novo link
        </Link>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout title="Nova senha">
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <Field label="Nova senha" htmlFor="password" error={formState.errors.password?.message}>
          <Input
            id="password"
            type="password"
            autoComplete="new-password"
            {...register('password')}
          />
        </Field>
        <Field
          label="Confirmar nova senha"
          htmlFor="confirm"
          error={formState.errors.confirm?.message}
        >
          <Input
            id="confirm"
            type="password"
            autoComplete="new-password"
            {...register('confirm')}
          />
        </Field>
        {error ? <ErrorBox error={error} /> : null}
        <Button type="submit" full loading={formState.isSubmitting}>
          Salvar senha
        </Button>
      </form>
    </AuthLayout>
  )
}
