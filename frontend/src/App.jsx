import { Route, Routes } from 'react-router'
import { Layout } from './components/Layout'
import { DataProvider } from './context/DataProvider'
import { ToastProvider } from './context/ToastProvider'
import Dashboard from './pages/Dashboard'
import NotFound from './pages/NotFound'
import StudentProfile from './pages/StudentProfile'
import Students from './pages/Students'

export default function App() {
  return (
    <ToastProvider>
      <DataProvider>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Dashboard />} />
            <Route path="students" element={<Students />} />
            <Route path="students/:id" element={<StudentProfile />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </DataProvider>
    </ToastProvider>
  )
}
