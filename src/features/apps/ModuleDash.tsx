import { useNavigate } from 'react-router-dom'
import { NavGroup, apCat, pathFor } from '../../app/shell/nav'
import { Html } from '../../app/shell/page'
import { useDashData } from '../dashboard/data'
import { moduleKpis } from '../dashboard/module'
import { goFromHtml } from '../dashboard/go'

/** لوحة النظام — نفس viewModuleDash في القديم: مؤشرات النظام + وصول سريع */
export function ModuleDash({ g }: { g: NavGroup }) {
  const nav = useNavigate()
  const D = useDashData()
  const q = g.items.filter(it => !it.sep && it.id && apCat(it, '') === 'الملفات الرئيسية' && it.id !== 'custodyDashboard').slice(0, 8)
  if (!D) return <div className="ig-skel" role="status" aria-label="جاري تحميل البيانات"><div className="ad-ks">{[0, 1, 2, 3].map(i => <div className="b k" key={i} />)}</div><div className="ad-g2"><div className="b r" /><div className="b r" /></div></div>
  const d = moduleKpis(g.id, D)
  return (
    <div className="ad" onClick={e => goFromHtml(e, nav)}>
      {d.top ? <Html as="div" h={d.top} style={{ display: 'contents' }} /> : null}
      {d.k ? <Html as="div" className={'ad-ks' + (d.ksCls ? ' ' + d.ksCls : '')} h={d.k} /> : null}
      {d.c || d.t || d.t2 ? <Html as="div" className="ad-g2" h={(d.c || '') + (d.t || '') + (d.t2 || '')} /> : null}
      {d.rest ? <Html as="div" h={d.rest} style={{ display: 'contents' }} /> : null}
      {q.length > 0 && (
        <div className="ad-card"><h3>وصول سريع</h3>
          <div className="ad-q">{q.map((it, i) => <button key={i} className={`igx-b ${i ? 'igx-bn' : 'igx-bg'}`} onClick={() => nav(pathFor(it))}><Html h={it.ico || '▦'} />{it.label}</button>)}</div>
        </div>
      )}
    </div>
  )
}
