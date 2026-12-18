import { Compass } from 'lucide-react'
import { EmptyState, LinkButton } from '@/components/ui'

export default function NaoEncontrada() {
  return (
    <EmptyState
      icon={Compass}
      title="Página não encontrada"
      text="O endereço pode estar errado ou a página mudou de lugar."
      action={<LinkButton to="/">Ir para minhas caixinhas</LinkButton>}
    />
  )
}
