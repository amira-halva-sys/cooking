import React from 'react'
import { Link } from 'react-router-dom'
import { listVideos } from '@/lib/storage'

export default function Videos(){
  const vids = listVideos()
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
              <video src={v.dataUrl} controls className="w-full rounded" />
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
