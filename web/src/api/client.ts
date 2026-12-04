import createClient from 'openapi-fetch'
import type { paths } from './schema'

// 型は api/openapi.yaml から生成した schema.d.ts（npm run gen:api）
export const api = createClient<paths>({ baseUrl: '/api' })
