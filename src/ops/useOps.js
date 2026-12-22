// Bản rút gọn của src/ops/useOps.js trong T-EstateOne: chỉ giữ ngữ cảnh mà trang thang máy dùng.
import { createContext, useContext } from 'react'

export const OpsContext = createContext(null)
export const useOps = () => useContext(OpsContext)
