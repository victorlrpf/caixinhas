import { Bell, BellOff, Send } from 'lucide-react'
import { Button, Card, ErrorBox, SectionTitle } from './ui'
import { usePush } from '@/hooks/usePush'

/** Liga e desliga as notificações de lembrete de depósito neste aparelho */
export function NotificationsCard() {
  const push = usePush()
  const { status } = push

  return (
    <Card className="space-y-3">
      <SectionTitle title="Notificações de lembrete" />
      <p className="text-sm text-zinc-600">
        Quando uma caixinha tem dia de lembrete e você ainda não depositou no mês, o app avisa neste
        aparelho.
      </p>

      {status === 'needs-install' && (
        <p className="text-sm text-zinc-600">
          No iPhone e no iPad, as notificações só funcionam com o app instalado na tela de início.
          Instale o app e abra por lá para ligar.
        </p>
      )}
      {status === 'unsupported' && (
        <p className="text-sm text-zinc-600">
          Este navegador não recebe notificações de app. Os lembretes continuam aparecendo dentro do
          app.
        </p>
      )}
      {status === 'denied' && (
        <p className="text-sm text-zinc-600">
          As notificações deste site estão bloqueadas no navegador. Libere nas configurações do site
          e volte aqui para ligar.
        </p>
      )}

      {status === 'disabled' && (
        <Button full icon={Bell} loading={push.busy} onClick={push.enable}>
          Ligar notificações
        </Button>
      )}
      {status === 'enabled' && (
        <div className="grid gap-2 sm:grid-cols-2">
          <Button variant="secondary" full icon={Send} loading={push.busy} onClick={push.test}>
            Enviar teste
          </Button>
          <Button variant="ghost" full icon={BellOff} disabled={push.busy} onClick={push.disable}>
            Desligar
          </Button>
        </div>
      )}

      {push.message && <p className="text-sm text-emerald-700">{push.message}</p>}
      {push.error ? <ErrorBox error={push.error} /> : null}
    </Card>
  )
}
