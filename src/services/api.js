import axios from 'axios'
import { useAuthStore } from '@/stores/auth'
import { caminhoPublico } from '@/config/caminhoPublico'

// Usa a mesma origem por padrão. Em Docker, o Nginx encaminha /api para o
// serviço interno da API; em desenvolvimento, o proxy do Vite faz o mesmo.
// Uma URL externa pode ser fornecida por VITE_API_BASE_URL no build do ambiente.
const baseURL = import.meta.env.VITE_API_BASE_URL || '/api'
const enderecoApi = /^https?:\/\//i.test(baseURL)
  ? baseURL
  : `${caminhoPublico}/${baseURL.replace(/^\/+/, '')}`

const api = axios.create({
  baseURL: enderecoApi,
  timeout: 10000
})

// Interceptor para adicionar token em todas as requisições
api.interceptors.request.use(
  (config) => {
    const authStore = useAuthStore()
    if (authStore.token && !config.autenticacaoPublica) {
      config.headers.Authorization = `Bearer ${authStore.token}`
      console.log('[API] Token enviado para:', config.url)
    } else if (!config.autenticacaoPublica) {
      console.warn('[API] ⚠️ Nenhum token disponível para:', config.url)
    }
    
    // O Axios define o boundary automaticamente para FormData.
    if (!config.headers['Content-Type'] && !(typeof FormData !== 'undefined' && config.data instanceof FormData)) {
      config.headers['Content-Type'] = 'application/json'
    }
    
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// Interceptor para tratar erros de autenticação
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && !error.config?.autenticacaoPublica) {
      const authStore = useAuthStore()
      authStore.logout()
      window.location.assign(`${caminhoPublico}/login`)
    }
    return Promise.reject(error)
  }
)

export default api
