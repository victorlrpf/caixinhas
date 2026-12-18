import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { CircleOff, Users } from 'lucide-react'
import { Button, EmptyState, ErrorBox, LinkButton, Loading } from '@/components/ui'
import { useInvitePreview, useJoinByCode } from '@/hooks/useMembers'
import { colorOf, iconOf } from '@/lib/colors'
import { normalizeCode } from '@/lib/api/members'

const STATUS_TEXT: Record<string, string> = {
  expired: 'Este convite expirou. Peça um novo ao dono da caixinha.',
  revoked: 'Este convite foi cancelado pelo dono da caixinha.',
  exhausted: 'Este convite já foi usado o máximo de vezes.',
  archived: 'Esta caixinha está arquivada e não aceita novas pessoas.',
  not_found: 'Não encontramos um convite com esse código. Confira se digitou certo.',
}

export default function Convite() {
  const { codigo } = useParams()
  const code = normalizeCode(codigo ?? '')
  const preview = useInvitePreview(code)
  const join = useJoinByCode()
  const navigate = useNavigate()

  if (preview.isLoading) return <Loading />
  if (preview.error) return <ErrorBox error={preview.error} onRetry={() => preview.refetch()} />

  const p = preview.data!
  if (p.already_member && p.group_id) return <Navigate to={`/caixinhas/${p.group_id}`} replace />

  if (p.status !== 'valid') {
    return (
      <div className="space-y-4 pt-6">
        <EmptyState
          icon={CircleOff}
          title="Convite indisponível"
          text={STATUS_TEXT[p.status] ?? STATUS_TEXT.not_found}
        />
        <LinkButton to="/entrar-com-codigo" variant="secondary" full>
          Digitar outro código
        </LinkButton>
      </div>
    )
  }

  const c = colorOf(p.color)
  const Icon = iconOf(p.icon)
  return (
    <div className="space-y-4 pt-6">
      <div
        className={`relative overflow-hidden rounded-3xl bg-gradient-to-br p-7 text-center text-white shadow-float ${c.gradient}`}
      >
        <p className="text-sm text-white/80">Você foi convidado para a caixinha</p>
        <span className="mx-auto mt-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-white/20 backdrop-blur">
          <Icon className="h-8 w-8" />
        </span>
        <h1 className="mt-4 text-2xl font-semibold tracking-tight">{p.group_name}</h1>
        <p className="mt-1 flex items-center justify-center gap-1.5 text-sm text-white/80">
          <Users className="h-4 w-4" />
          de {p.owner_name} · {p.members_count} {p.members_count === 1 ? 'pessoa' : 'pessoas'}
        </p>
      </div>
      {join.error ? <ErrorBox error={join.error} /> : null}
      <Button
        full
        size="lg"
        loading={join.isPending}
        onClick={async () => {
          const groupId = await join.mutateAsync(code).catch(() => null)
          if (groupId) navigate(`/caixinhas/${groupId}`, { replace: true })
        }}
      >
        Entrar na caixinha
      </Button>
      <LinkButton to="/" variant="ghost" full>
        Agora não
      </LinkButton>
    </div>
  )
}
