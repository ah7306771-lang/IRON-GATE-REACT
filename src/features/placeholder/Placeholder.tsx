import { useParams } from 'react-router-dom'
import { findItem, groupOf, GROUPS, appOf, TITLES } from '../../app/shell/nav'
import { Html, usePage } from '../../app/shell/page'

/** شاشة لسه في البرنامج القديم — نفس العنوان والمكان في القائمة، ومعاها زر يفتحها في القديم */
export default function Placeholder() {
  const { id = '', tab = '' } = useParams()
  const t = tab.startsWith('@') ? '' : tab
  const it = findItem(id, t)
  const g = GROUPS.find(x => x.items.includes(it as any)) || null
  const a = g ? appOf(g.id) : null
  const label = (it && it.label) || ({ changePassword: 'تغيير كلمة المرور', mfa: 'المصادقة الثنائية (2FA)', bio: 'الدخول بالبصمة' } as Record<string, string>)[id] || id
  let T = TITLES[id]
  // نفس منطق القديم لعنوان التحصيلات/المدفوعات حسب النطاق (txScope الافتراضي all)
  if (id === 'receipts' || id === 'payments') {
    const sc = tab.startsWith('@') ? tab.slice(1) : 'all', _in = id === 'receipts'
    const M: Record<string, [string, string]> = {
      bankAll: ['الحركة البنكية', 'التحصيلات والمدفوعات البنكية معًا بتواريخها'],
      cashAll: ['الحركة النقدية', 'التحصيلات والمدفوعات النقدية معًا بتواريخها'],
      cash: _in ? ['تحصيل نقدي', 'تحصيل نقدي من العملاء — يُسجَّل على الخزن'] : ['مدفوع نقدي', 'دفعات نقدية للموردين — تُصرف من الخزن'],
      all: _in ? ['كل تحصيلات وتسويات العملاء', 'نقدي وبنكي وشيكات وتسويات مدينة ودائنة — كل ما يخص العملاء'] : ['كل مدفوعات وتسويات الموردين', 'نقدي وبنكي وشيكات وتسويات مدينة ودائنة — كل ما يخص الموردين'],
      bank: _in ? ['تحصيل بنكي', 'شيكات وتحويلات بنكية وتسويات من العملاء — تُسجَّل على البنوك'] : ['مدفوع بنكي', 'شيكات وتحويلات بنكية وتسويات للموردين — تُسجَّل على البنوك'],
    }
    if (M[sc]) T = M[sc]
  }
  usePage((T && !t && T[0]) || label, (T && T[1]) || [a && a.label, g && g.label].filter(Boolean).join(' › '))
  const oldUrl = 'https://ah7306771-lang.github.io/IRON-GATE/'
  return (
    <div className="content" id="content">
      <div className="igr-soon">
        <Html className="igr-soon-ic" h={(it && it.ico) || (g && g.apIco) || ''} />
        <h3>{label}</h3>
        <p>الشاشة دي لسه شغالة في البرنامج القديم، وهتتنقل هنا قريب بنفس الشكل.</p>
        <a className="igx-b igx-bg" href={oldUrl} target="_blank" rel="noopener">افتح البرنامج القديم ↗</a>
      </div>
    </div>
  )
}
export { groupOf }
