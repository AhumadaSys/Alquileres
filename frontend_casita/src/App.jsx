import { Navigate, Route, Routes } from "react-router-dom";
import AuthProvider from "./context/AuthProvider.jsx";
import RutaProtegida from "./components/RutaProtegida.jsx";
import Layout from "./components/Layout.jsx";
import Login from "./pages/Login.jsx";
import Calendario from "./pages/Calendario.jsx";
import Propiedades from "./pages/Propiedades.jsx";
import Inquilinos from "./pages/Inquilinos.jsx";

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<Login />} />

        <Route element={<RutaProtegida />}>
          <Route element={<Layout />}>
            <Route index element={<Navigate to="/calendario" replace />} />
            <Route path="calendario" element={<Calendario />} />
            <Route path="propiedades" element={<Propiedades />} />
            <Route path="inquilinos" element={<Inquilinos />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AuthProvider>
  );
}