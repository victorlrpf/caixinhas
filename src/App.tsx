import { Route, Routes } from 'react-router-dom'
import { Layout } from '@/components/Layout'
import { RedirectIfAuthed, RequireAuth } from '@/components/RequireAuth'
import Entrar from '@/pages/auth/Entrar'
import Cadastro from '@/pages/auth/Cadastro'
import RecuperarSenha from '@/pages/auth/RecuperarSenha'
import NovaSenha from '@/pages/auth/NovaSenha'
import Perfil from '@/pages/Perfil'
import MinhasCaixinhas from '@/pages/caixinhas/MinhasCaixinhas'
import NovaCaixinha from '@/pages/caixinhas/NovaCaixinha'
import DetalheCaixinha from '@/pages/caixinhas/DetalheCaixinha'
import RegistrarDeposito from '@/pages/depositos/RegistrarDeposito'
import Historico from '@/pages/depositos/Historico'
import DetalheDeposito from '@/pages/depositos/DetalheDeposito'
import RegistrarRetirada from '@/pages/retiradas/RegistrarRetirada'
import DetalheRetirada from '@/pages/retiradas/DetalheRetirada'
import Membros from '@/pages/membros/Membros'
import Convite from '@/pages/membros/Convite'
import EntrarComCodigo from '@/pages/membros/EntrarComCodigo'
import Configuracoes from '@/pages/caixinhas/Configuracoes'
import NaoEncontrada from '@/pages/NaoEncontrada'
import { OfflineScreen } from '@/components/OfflineScreen'

export default function App() {
  return (
    <>
      <OfflineScreen />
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
            <Route path="/caixinhas/:id/depositar" element={<RegistrarDeposito />} />
            <Route path="/caixinhas/:id/depositos" element={<Historico />} />
            <Route path="/caixinhas/:id/depositos/:depositoId" element={<DetalheDeposito />} />
            <Route path="/caixinhas/:id/retirar" element={<RegistrarRetirada />} />
            <Route path="/caixinhas/:id/retiradas/:retiradaId" element={<DetalheRetirada />} />
            <Route path="/caixinhas/:id/membros" element={<Membros />} />
            <Route path="/caixinhas/:id/configuracoes" element={<Configuracoes />} />
            <Route path="/convite/:codigo" element={<Convite />} />
            <Route path="/entrar-com-codigo" element={<EntrarComCodigo />} />
            <Route path="/perfil" element={<Perfil />} />
            <Route path="*" element={<NaoEncontrada />} />
          </Route>
        </Route>
      </Routes>
    </>
  )
}
