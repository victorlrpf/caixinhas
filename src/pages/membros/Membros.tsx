import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import {
  Check,
  Copy,
  Crown,
  Link2,
  LogOut,
  MessageCircle,
  RefreshCw,
  Sparkles,
  UserMinus,
  X,
} from 'lucide-react'
import {
  Avatar,
  Button,
  Card,
  ErrorBox,
  Loading,
  Notice,
  PageHeader,
  SectionTitle,
  buttonClass,
} from '@/components/ui'
import { useAuth } from '@/hooks/useAuth'
import { useGroup, useMemberTotals } from '@/hooks/useGroups'
import {
  useActiveInvite,
  useCreateInvite,
  useRemoveMember,
  useRevokeInvite,
} from '@/hooks/useMembers'
import { inviteUrl, whatsappShareUrl } from '@/lib/api/members'
import { formatCents, formatDay } from '@/lib/format'

export default function Membros() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const isNew = params.get('nova') === '1'
  const { user } = useAuth()
  const navigate = useNavigate()
  const group = useGroup(id)
  const totals = useMemberTotals(id)
  const isOwner = group.data?.owner_id === user?.id
  const archived = !!group.data?.archived_at
  const invite = useActiveInvite(id, isOwner)
  const create = useCreateInvite(id!)
  const revoke = useRevokeInvite(id!)
  const remove = useRemoveMember(id!)
  const [copied, setCopied] = useState<string | null>(null)
  const autoCreated = useRef(false)

  // Caixinha recém-criada: já abre com um convite pronto
  useEffect(() => {
    if (isNew && isOwner && !archived && invite.isSuccess && !invite.data && !autoCreated.current) {
      autoCreated.current = true
      create.mutate()
    }
  }, [isNew, isOwner, archived, invite.isSuccess, invite.data, create])

  if (group.isLoading || totals.isLoading) return <Loading />
  if (group.error) return <ErrorBox error={group.error} />

  const members = (totals.data ?? []).filter((m) => m.is_member)
  const formers = (totals.data ?? []).filter((m) => !m.is_member)
  const code = invite.data?.code

  async function copy(text: string, what: string) {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(what)
      setTimeout(() => setCopied(null), 2000)
    } catch {
      window.prompt('Copie:', text)
    }
  }

  return (
    <div className="space-y-4">
      <PageHeader title="Membros e convites" back={`/caixinhas/${id}`} />

      {isNew && (
        <Notice tone="success" icon={Sparkles}>
          Caixinha criada! Agora chame o grupo pelo link ou pelo código abaixo.
        </Notice>
      )}

      {isOwner && !archived && (
        <Card className="space-y-3">
          <SectionTitle title="Convite" />
          {invite.isLoading || create.isPending ? (
            <Loading label="Gerando convite..." />
          ) : code ? (
            <>
              <div className="rounded-2xl border border-dashed border-zinc-300 bg-zinc-50 p-5 text-center">
                <p className="text-xs font-medium tracking-wide text-zinc-500 uppercase">
                  Código do convite
                </p>
                <p className="mt-1 font-mono text-3xl font-semibold tracking-[0.25em]">{code}</p>
                {invite.data?.expires_at && (
                  <p className="mt-1 text-xs text-zinc-500">
                    Vale até {formatDay(invite.data.expires_at.slice(0, 10))}
                  </p>
                )}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  variant="secondary"
                  icon={copied === 'link' ? Check : Link2}
                  onClick={() => copy(inviteUrl(code), 'link')}
                >
                  {copied === 'link' ? 'Link copiado!' : 'Copiar link'}
                </Button>
                <Button
                  variant="secondary"
                  icon={copied === 'code' ? Check : Copy}
                  onClick={() => copy(code, 'code')}
                >
                  {copied === 'code' ? 'Código copiado!' : 'Copiar código'}
                </Button>
              </div>
              <a
                href={whatsappShareUrl(group.data!.name, code)}
                target="_blank"
                rel="noreferrer"
                className={`${buttonClass('primary', true, 'lg')} bg-[#25D366] text-white hover:bg-[#1ebe5b]`}
              >
                <MessageCircle className="h-4 w-4" />
                Enviar no WhatsApp
              </a>
              <div className="flex justify-between">
                <Button variant="ghost" size="sm" icon={RefreshCw} onClick={() => create.mutate()}>
                  Gerar outro
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  icon={X}
                  className="text-rose-600 hover:text-rose-700"
                  onClick={() => {
                    if (
                      window.confirm('Cancelar este convite? O link e o código param de funcionar.')
                    )
                      revoke.mutate(invite.data!.id)
                  }}
                >
                  Cancelar convite
                </Button>
              </div>
            </>
          ) : (
            <>
              <p className="text-sm text-zinc-500">
                Nenhum convite ativo. Gere um para chamar mais gente.
              </p>
              <Button full icon={Link2} onClick={() => create.mutate()}>
                Gerar convite
              </Button>
            </>
          )}
          {create.error ? <ErrorBox error={create.error} /> : null}
          {revoke.error ? <ErrorBox error={revoke.error} /> : null}
        </Card>
      )}

      <Card>
        <SectionTitle title={`${members.length} ${members.length === 1 ? 'pessoa' : 'pessoas'}`} />
        <ul className="divide-y divide-zinc-100">
          {members.map((m) => (
            <li key={m.user_id} className="flex items-center gap-3 py-3">
              <Avatar name={m.full_name} url={m.avatar_url} size={36} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">
                  {m.full_name}
                  {m.user_id === user?.id ? ' (você)' : ''}
                </p>
                <p className="text-xs text-zinc-500">
                  {m.role === 'owner' ? (
                    <span className="inline-flex items-center gap-1 text-amber-600">
                      <Crown className="h-3 w-3" /> Dono
                    </span>
                  ) : (
                    'Participante'
                  )}{' '}
                  · <span className="num">{formatCents(m.total_cents)}</span>
                </p>
              </div>
              {isOwner && m.role !== 'owner' && (
                <button
                  className="flex h-9 w-9 items-center justify-center rounded-full text-zinc-400 hover:bg-rose-50 hover:text-rose-600"
                  aria-label={`Remover ${m.full_name}`}
                  title="Remover"
                  disabled={remove.isPending}
                  onClick={() => {
                    if (
                      window.confirm(
                        `Remover ${m.full_name} da caixinha? Os depósitos dessa pessoa continuam contando.`,
                      )
                    )
                      remove.mutate(m.user_id!)
                  }}
                >
                  <UserMinus className="h-4 w-4" />
                </button>
              )}
            </li>
          ))}
        </ul>
        {formers.length > 0 && (
          <>
            <h3 className="mt-3 text-sm font-semibold text-zinc-500">Ex-participantes</h3>
            <ul className="divide-y divide-zinc-100">
              {formers.map((m) => (
                <li key={m.user_id} className="flex items-center gap-3 py-2 opacity-70">
                  <Avatar name={m.full_name} url={m.avatar_url} size={28} />
                  <span className="flex-1 truncate text-sm">
                    {m.full_name ?? 'Ex-participante'}
                  </span>
                  <span className="text-xs text-zinc-500">{formatCents(m.total_cents)}</span>
                </li>
              ))}
            </ul>
          </>
        )}
        {remove.error ? <ErrorBox error={remove.error} /> : null}
      </Card>

      {!isOwner && (
        <Button
          variant="danger"
          full
          icon={LogOut}
          loading={remove.isPending}
          onClick={async () => {
            if (
              !window.confirm(
                'Sair desta caixinha? Seus depósitos continuam contando para o grupo.',
              )
            )
              return
            const ok = await remove
              .mutateAsync(user!.id)
              .then(() => true)
              .catch(() => false)
            if (ok) navigate('/', { replace: true })
          }}
        >
          Sair da caixinha
        </Button>
      )}
    </div>
  )
}
