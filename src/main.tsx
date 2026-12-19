import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import { AuthProvider } from './auth'
import { StoreProvider } from './store'
import { ToastProvider } from './toast'
import './index.css'
createRoot(document.getElementById('root')!).render(<BrowserRouter><ToastProvider><AuthProvider><StoreProvider><App /></StoreProvider></AuthProvider></ToastProvider></BrowserRouter>)