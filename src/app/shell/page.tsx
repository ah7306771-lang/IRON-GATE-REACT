import React, { createContext, useContext, useEffect, useState } from 'react'

/** عنوان الشاشة الحالية في الشريط العلوي (pageTitle / pageCrumb) — كل شاشة بتحدده بنفسها */
interface PageInfo { title: string; crumb: string }
const Ctx = createContext<{ info: PageInfo; set: (p: PageInfo) => void }>({ info: { title: '', crumb: '' }, set: () => {} })

export function PageProvider({ children }: { children: React.ReactNode }) {
  const [info, set] = useState<PageInfo>({ title: '', crumb: '' })
  return <Ctx.Provider value={{ info, set }}>{children}</Ctx.Provider>
}
export const usePageInfo = () => useContext(Ctx).info

export function usePage(title: string, crumb = '') {
  const { set } = useContext(Ctx)
  useEffect(() => { set({ title, crumb }); document.title = title ? title + ' — H2M+' : 'H2M+' }, [title, crumb, set])
}

/** HTML ثابت من تعريفات البرنامج القديم (أيقونات SVG) */
export function Html({ h, as = 'span', ...p }: { h: string; as?: any } & Record<string, any>) {
  const T = as
  return <T {...p} dangerouslySetInnerHTML={{ __html: h }} />
}
