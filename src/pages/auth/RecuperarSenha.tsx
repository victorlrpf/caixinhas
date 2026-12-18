import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Link } from 'react-router-dom'
import { AuthLayout } from '@/components/AuthLayout'
import { Button, ErrorBox, Field, Input } from '@/components/ui'
import { sendPasswordReset } from '@/lib/api/auth'

const schema = z.object({ email: z.string().trim().email('Digite um e-mail válido.') })
type Form = z.infer<typeof schema>

export default function RecuperarSenha() {
  const [error, setError] = useState<unknown>(null)
  const [sent, setSent] = useState(false)
  const { register, handleSubmit, formState } = useForm<Form>({ resolver: zodResolver(schema) })

  const onSubmit = handleSubmit(async ({ email }) => {
    setError(null)
    try {
      await sendPasswordReset(email, `${window.location.origin}/nova-senha`)
      setSent(true)
    } catch (e) {
      setError(e)
    }
  })

  return (
    <AuthLayout title="Recuperar senha" subtitle="Enviamos um link para você criar uma senha nova.">
      {sent ? (
        <p className="text-sm text-slate-700">
          Se existir uma conta com esse e-mail, o link chega em instantes. Confira também o spam.
        </p>
      ) : (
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
          {error ? <ErrorBox error={error} /> : null}
          <Button type="submit" full loading={formState.isSubmitting}>
            Enviar link
          </Button>
        </form>
      )}
      <Link to="/entrar" className="mt-4 block text-center text-sm font-semibold text-emerald-700">
        Voltar para o login
      </Link>
    </AuthLayout>
  )
}
