import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { Button, Card, Field, Input, PageHeader } from '@/components/ui'
import { normalizeCode } from '@/lib/api/members'

export default function EntrarComCodigo() {
  const [code, setCode] = useState('')
  const [error, setError] = useState<string | null>(null)
  const navigate = useNavigate()

  return (
    <div>
      <PageHeader
        title="Entrar com código"
        subtitle="Use o código de 8 caracteres que o dono da caixinha te mandou."
      />
      <Card>
        <form
          className="space-y-4"
          noValidate
          onSubmit={(e) => {
            e.preventDefault()
            if (code.length !== 8) {
              setError('O código tem 8 caracteres.')
              return
            }
            navigate(`/convite/${code}`)
          }}
        >
          <Field
            label="Código do convite"
            htmlFor="code"
            error={error ?? undefined}
            hint="Peça o código ao dono da caixinha."
          >
            <Input
              id="code"
              autoFocus
              autoCapitalize="characters"
              autoComplete="off"
              placeholder="AB7K9QXZ"
              className="h-16 text-center font-mono text-2xl font-semibold tracking-[0.3em] uppercase"
              value={code}
              onChange={(e) => {
                setError(null)
                setCode(normalizeCode(e.target.value))
              }}
            />
          </Field>
          <Button type="submit" size="lg" full>
            Continuar
            <ArrowRight className="h-4 w-4" />
          </Button>
        </form>
      </Card>
    </div>
  )
}
