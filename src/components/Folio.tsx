import { useEffect, useRef, type ReactNode } from 'react'
export function Folio({title,closeLabel,onClose,children}:{title:string;closeLabel:string;onClose:()=>void;children:ReactNode}) {
  const ref=useRef<HTMLDialogElement>(null)
  useEffect(()=>{const el=ref.current!;el.showModal();return()=>el.close()},[])
  return <dialog ref={ref} className="folio" aria-label={title} onCancel={e=>{e.preventDefault();onClose()}}><header><h2>{title}</h2><button aria-label={closeLabel} onClick={onClose}>×</button></header><div className="folio-body">{children}</div></dialog>
}
