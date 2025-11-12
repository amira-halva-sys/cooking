import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { listVideos as listLocal } from '@/lib/storage'

type RemoteVideo = {
  id: string
  title: string
  description?: string
  filename?: string
  createdAt: number
}

export default function Videos(){
  const [vids, setVids] = useState<RemoteVideo[] | null>(null)

  useEffect(()=>{
    let mounted = true
    fetch('http://localhost:4000/api/videos')
      .then(r=> r.ok ? r.json() : Promise.reject())
      .then((data: RemoteVideo[])=>{ if(mounted) setVids(data) })
      .catch(()=>{
        // fallback to localStorage if server not available
        const local = listLocal().map(v=>({ id: v.id, title: v.title, description: v.description, filename: undefined, createdAt: v.createdAt }))
        if(mounted) setVids(local)
      })
    return ()=>{ mounted = false }
  },[])

  if(vids===null) return <div className="p-4">جارٍ التحميل...</div>

  return (
    <div dir="rtl" className="max-w-4xl mx-auto p-4">
      <h2 className="text-xl font-semibold mb-3">فيديوهات الوصفات</h2>
      {vids.length===0 && <p className="text-gray-600">لا توجد فيديوهات بعد. يمكنك رفع أول فيديو من صفحة الرفع.</p>}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {vids.map(v=> (
          <article key={v.id} className="bg-white rounded p-3 shadow-sm">
            <h3 className="font-semibold">{v.title}</h3>
            <p className="text-sm text-gray-600">{new Date(v.createdAt).toLocaleString()}</p>
            <div className="mt-2">
              {v.filename ? (
                <video src={`http://localhost:4000/uploads/${v.filename}`} controls controlsList="nodownload" className="w-full rounded"/>
              ) : (
                <p className="text-sm text-gray-500">معاينة غير متاحة (محلي)</p>
              )}
            </div>
            <div className="mt-2 flex justify-between">
              <Link to={`/videos/${v.id}`} className="text-blue-600">عرض والتعليقات</Link>
            </div>
          </article>
        ))}
      </div>
    </div>
  )
}
