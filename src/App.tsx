import { Route, Routes } from 'react-router-dom'
import { Layout } from '@/components/Layout'
import { Placeholder } from '@/components/Placeholder'

export default function App() {
  return (
    <Routes>
      <Route path="/entrar" element={<Placeholder title="Entrar" />} />
      <Route path="/cadastro" element={<Placeholder title="Cadastro" />} />
      <Route path="/recuperar-senha" element={<Placeholder title="Recuperar senha" />} />
      <Route path="/nova-senha" element={<Placeholder title="Nova senha" />} />
      <Route element={<Layout />}>
        <Route index element={<Placeholder title="Minhas caixinhas" />} />
        <Route path="/caixinhas/nova" element={<Placeholder title="Nova caixinha" />} />
        <Route path="/caixinhas/:id" element={<Placeholder title="Caixinha" />} />
        <Route
          path="/caixinhas/:id/depositar"
          element={<Placeholder title="Registrar depósito" />}
        />
        <Route path="/caixinhas/:id/depositos" element={<Placeholder title="Histórico" />} />
        <Route
          path="/caixinhas/:id/depositos/:depositoId"
          element={<Placeholder title="Depósito" />}
        />
        <Route path="/caixinhas/:id/membros" element={<Placeholder title="Membros e convites" />} />
        <Route
          path="/caixinhas/:id/configuracoes"
          element={<Placeholder title="Configurações" />}
        />
        <Route path="/convite/:codigo" element={<Placeholder title="Convite" />} />
        <Route path="/entrar-com-codigo" element={<Placeholder title="Entrar com código" />} />
        <Route path="/perfil" element={<Placeholder title="Perfil" />} />
        <Route path="*" element={<Placeholder title="Página não encontrada" />} />
      </Route>
    </Routes>
  )
}
