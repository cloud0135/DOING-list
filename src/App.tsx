import { BrowserRouter, Route, Routes } from 'react-router-dom'
import './App.css'
import { AppShell } from './components/AppShell'
import { StorageNotice } from './components/StorageNotice'
import { TodoSyncNotice } from './components/TodoSyncNotice'
import { AuthProvider } from './features/auth/AuthProvider'
import { RepositoryAnalysisProvider } from './features/github/RepositoryAnalysisProvider'
import { SettingsProvider } from './features/settings/SettingsProvider'
import { TodoProvider } from './features/todos/TodoProvider'
import { HomePage } from './pages/HomePage'
import { LoginPage } from './pages/LoginPage'
import { MiniTodoPage } from './pages/MiniTodoPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { RepositoryDetailPage } from './pages/RepositoryDetailPage'
import { RepositoriesPage } from './pages/RepositoriesPage'
import { SettingsPage } from './pages/SettingsPage'
import { StatesPage } from './pages/StatesPage'
import { TodoDetailPage } from './pages/TodoDetailPage'
import { TodoCreatePage } from './pages/TodoCreatePage'

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <TodoProvider>
          <SettingsProvider>
            <RepositoryAnalysisProvider>
              <AppShell>
                <StorageNotice />
                <TodoSyncNotice />
                <Routes>
                  <Route element={<HomePage />} path="/" />
                  <Route element={<MiniTodoPage />} path="/mini" />
                  <Route element={<TodoCreatePage />} path="/todos/new" />
                  <Route element={<TodoDetailPage />} path="/todos/:todoId" />
                  <Route element={<LoginPage />} path="/login" />
                  <Route element={<RepositoriesPage />} path="/repositories" />
                  <Route element={<SettingsPage />} path="/settings" />
                  <Route element={<RepositoryDetailPage />} path="/repositories/:todoId" />
                  <Route element={<StatesPage />} path="/states" />
                  <Route element={<NotFoundPage />} path="*" />
                </Routes>
              </AppShell>
            </RepositoryAnalysisProvider>
          </SettingsProvider>
        </TodoProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
