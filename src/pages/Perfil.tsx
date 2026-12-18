import { useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Camera, KeyRound, LogOut } from 'lucide-react'
import {
  Avatar,
  Button,
  Card,
  ErrorBox,
  Field,
  Input,
  Loading,
  PageHeader,
  SectionTitle,
} from '@/components/ui'
import { InstallBanner } from '@/components/InstallBanner'
import { NotificationsCard } from '@/components/NotificationsCard'
import { useAuth } from '@/hooks/useAuth'
import { useProfile, useUpdateProfile } from '@/hooks/useProfile'
import { signOut, updatePassword } from '@/lib/api/auth'

const nameSchema = z.object({
  full_name: z.string().trim().min(2, 'Pelo menos 2 letras.').max(80, 'Nome muito longo.'),
})
const passSchema = z
  .object({ password: z.string().min(6, 'Pelo menos 6 caracteres.'), confirm: z.string() })
  .refine((v) => v.password === v.confirm, {
    message: 'As senhas não são iguais.',
    path: ['confirm'],
  })

export default function Perfil() {
  const { user } = useAuth()
  const profile = useProfile()
  const update = useUpdateProfile()
  const fileRef = useRef<HTMLInputElement>(null)
  const [passMsg, setPassMsg] = useState<string | null>(null)
  const [passErr, setPassErr] = useState<unknown>(null)

  const nameForm = useForm<z.infer<typeof nameSchema>>({
    resolver: zodResolver(nameSchema),
    values: { full_name: profile.data?.full_name ?? '' },
  })
  const passForm = useForm<z.infer<typeof passSchema>>({ resolver: zodResolver(passSchema) })

  if (profile.isLoading) return <Loading />
  if (profile.error) return <ErrorBox error={profile.error} onRetry={() => profile.refetch()} />

  return (
    <div className="space-y-4">
      <PageHeader title="Perfil" />

      <Card className="flex items-center gap-4">
        <div className="relative">
          <Avatar name={profile.data?.full_name} url={profile.data?.avatar_url} size={72} />
          <button
            className="absolute -right-1 -bottom-1 flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-zinc-900 text-white"
            onClick={() => fileRef.current?.click()}
            disabled={update.isPending}
            aria-label="Trocar foto"
          >
            <Camera className="h-4 w-4" />
          </button>
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-lg font-semibold tracking-tight">{profile.data?.full_name}</p>
          <p className="truncate text-sm text-zinc-500">{user?.email}</p>
          <button
            className="mt-1 text-sm font-medium text-emerald-700"
            onClick={() => fileRef.current?.click()}
            disabled={update.isPending}
          >
            {update.isPending ? 'Enviando...' : 'Trocar foto'}
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) update.mutate({ avatarFile: file })
              e.target.value = ''
            }}
          />
        </div>
      </Card>
      {update.error ? <ErrorBox error={update.error} /> : null}

      <Card>
        <form
          className="space-y-3"
          onSubmit={nameForm.handleSubmit((v) => update.mutate({ full_name: v.full_name }))}
          noValidate
        >
          <Field
            label="Nome"
            htmlFor="full_name"
            error={nameForm.formState.errors.full_name?.message}
          >
            <Input id="full_name" {...nameForm.register('full_name')} />
          </Field>
          <Button type="submit" variant="secondary" loading={update.isPending}>
            Salvar nome
          </Button>
        </form>
      </Card>

      <Card>
        <form
          className="space-y-3"
          onSubmit={passForm.handleSubmit(async (v) => {
            setPassMsg(null)
            setPassErr(null)
            try {
              await updatePassword(v.password)
              passForm.reset()
              setPassMsg('Senha trocada.')
            } catch (e) {
              setPassErr(e)
            }
          })}
          noValidate
        >
          <SectionTitle title="Trocar senha" />
          <Field
            label="Nova senha"
            htmlFor="np"
            error={passForm.formState.errors.password?.message}
          >
            <Input
              id="np"
              type="password"
              autoComplete="new-password"
              {...passForm.register('password')}
            />
          </Field>
          <Field label="Confirmar" htmlFor="npc" error={passForm.formState.errors.confirm?.message}>
            <Input
              id="npc"
              type="password"
              autoComplete="new-password"
              {...passForm.register('confirm')}
            />
          </Field>
          {passErr ? <ErrorBox error={passErr} /> : null}
          {passMsg && <p className="text-sm text-emerald-700">{passMsg}</p>}
          <Button
            type="submit"
            variant="secondary"
            icon={KeyRound}
            loading={passForm.formState.isSubmitting}
          >
            Trocar senha
          </Button>
        </form>
      </Card>

      <NotificationsCard />

      <InstallBanner variant="card" />

      <Button variant="danger" full icon={LogOut} onClick={() => signOut()}>
        Sair da conta
      </Button>
    </div>
  )
}
