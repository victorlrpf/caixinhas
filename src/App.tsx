import { Route, Routes } from 'react-router-dom'
import { Layout } from '@/components/Layout'
import { Placeholder } from '@/components/Placeholder'
import { RedirectIfAuthed, RequireAuth } from '@/components/RequireAuth'
import Entrar from '@/pages/auth/Entrar'
import Cadastro from '@/pages/auth/Cadastro'
import RecuperarSenha from '@/pages/auth/RecuperarSenha'
import NovaSenha from '@/pages/auth/NovaSenha'
import Perfil from '@/pages/Perfil'
import MinhasCaixinhas from '@/pages/caixinhas/MinhasCaixinhas'
import NovaCaixinha from '@/pages/caixinhas/NovaCaixinha'
import DetalheCaixinha from '@/pages/caixinhas/DetalheCaixinha'

export default function App() {
  return (
    <Routes>
      <Route
        path="/entrar"
        element={
          <RedirectIfAuthed>
            <Entrar />
          </RedirectIfAuthed>
        }
      />
      <Route
        path="/cadastro"
        element={
          <RedirectIfAuthed>
            <Cadastro />
          </RedirectIfAuthed>
        }
      />
      <Route path="/recuperar-senha" element={<RecuperarSenha />} />
      <Route path="/nova-senha" element={<NovaSenha />} />
      <Route element={<RequireAuth />}>
        <Route element={<Layout />}>
          <Route index element={<MinhasCaixinhas />} />
          <Route path="/caixinhas/nova" element={<NovaCaixinha />} />
          <Route path="/caixinhas/:id" element={<DetalheCaixinha />} />
          <Route
            path="/caixinhas/:id/depositar"
            element={<Placeholder title="Registrar depósito" />}
          />
          <Route path="/caixinhas/:id/depositos" element={<Placeholder title="Histórico" />} />
          <Route
            path="/caixinhas/:id/depositos/:depositoId"
            element={<Placeholder title="Depósito" />}
          />
          <Route
            path="/caixinhas/:id/membros"
            element={<Placeholder title="Membros e convites" />}
          />
          <Route
            path="/caixinhas/:id/configuracoes"
            element={<Placeholder title="Configurações" />}
          />
          <Route path="/convite/:codigo" element={<Placeholder title="Convite" />} />
          <Route path="/entrar-com-codigo" element={<Placeholder title="Entrar com código" />} />
          <Route path="/perfil" element={<Perfil />} />
          <Route path="*" element={<Placeholder title="Página não encontrada" />} />
        </Route>
      </Route>
    </Routes>
  )
}
