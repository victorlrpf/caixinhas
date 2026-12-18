import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { Button, Card, ErrorBox, LinkButton, Loading } from '@/components/ui'
import { useInvitePreview, useJoinByCode } from '@/hooks/useMembers'
import { colorOf } from '@/lib/colors'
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
        <Card className="text-center">
          <div className="text-4xl" aria-hidden>
            😕
          </div>
          <p className="mt-3 text-sm text-slate-700">
            {STATUS_TEXT[p.status] ?? STATUS_TEXT.not_found}
          </p>
        </Card>
        <LinkButton to="/entrar-com-codigo" variant="secondary" full>
          Digitar outro código
        </LinkButton>
      </div>
    )
  }

  const c = colorOf(p.color)
  return (
    <div className="space-y-4 pt-6">
      <Card className={`${c.soft} border-0 text-center`}>
        <p className="text-sm text-slate-600">Você foi convidado para a caixinha</p>
        <div className="mt-3 text-5xl" aria-hidden>
          {p.emoji}
        </div>
        <h1 className="mt-2 text-2xl font-bold">{p.group_name}</h1>
        <p className="mt-1 text-sm text-slate-600">
          de {p.owner_name} · {p.members_count} {p.members_count === 1 ? 'pessoa' : 'pessoas'}
        </p>
      </Card>
      {join.error ? <ErrorBox error={join.error} /> : null}
      <Button
        full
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
