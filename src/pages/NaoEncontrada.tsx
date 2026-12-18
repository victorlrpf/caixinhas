import { EmptyState, LinkButton } from '@/components/ui'

export default function NaoEncontrada() {
  return (
    <EmptyState
      emoji="🧭"
      title="Página não encontrada"
      text="O endereço pode estar errado ou a página mudou de lugar."
      action={<LinkButton to="/">Ir para minhas caixinhas</LinkButton>}
    />
  )
}
