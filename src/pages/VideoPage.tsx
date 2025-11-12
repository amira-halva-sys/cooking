import React, { useState, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { listComments, saveComment } from '@/lib/storage'

export default function VideoPage(){
  const { id } = useParams()
  const [video, setVideo] = useState<any>(null)
  const [comments, setComments] = useState<any[]>([])
  const [author, setAuthor] = useState('')
  const [text, setText] = useState('')

  useEffect(()=>{
    if(!id) return
    fetch(`http://localhost:4000/api/video/${id}`)
      .then(r=> r.ok ? r.json() : Promise.reject())
      .then(data=> setVideo(data))
      .catch(()=>{
        // fallback: try localStorage
        const local = (window as any).__LOCAL_VIDEOS || null
        setVideo(local)
      })
    setComments(listComments(id))
  },[id])

  function post(){
    if(!author.trim()||!text.trim()) return alert('اكتب اسم وتعليق')
    saveComment(id!, author.trim(), text.trim())
    setComments(listComments(id!))
    setText('')
  }

  if(!video) return <div className="p-4">فيديو غير موجود</div>

  const src = video.filename ? `http://localhost:4000/uploads/${video.filename}` : video.dataUrl

  return (
    <div dir="rtl" className="max-w-3xl mx-auto p-4">
      <h2 className="text-xl font-semibold mb-2">{video.title}</h2>
      <p className="text-sm text-gray-600 mb-2">{video.description}</p>

      <div className="relative mb-3">
        <video onContextMenu={(e)=>e.preventDefault()} src={src} controls controlsList="nodownload" className="w-full rounded" />
        {/* simple visible watermark overlay to discourage reuse */}
        <div className="pointer-events-none absolute left-3 top-3 text-white text-opacity-80 text-sm bg-black bg-opacity-20 px-2 py-1 rounded">© موقع الوصفات</div>
      </div>

      <section className="bg-white p-3 rounded">
        <h3 className="font-semibold mb-2">التعليقات</h3>
        <input value={author} onChange={e=>setAuthor(e.target.value)} placeholder="اسمك" className="w-full p-2 rounded border mb-2" />
        <textarea value={text} onChange={e=>setText(e.target.value)} rows={3} placeholder="اكتب تعليقك" className="w-full p-2 rounded border mb-2" />
        <div className="flex justify-end"><button onClick={post} className="px-3 py-1 bg-green-600 text-white rounded">نشر</button></div>

        <div className="mt-4">
          {comments.length===0 && <p className="text-sm text-gray-500">لا توجد تعليقات بعد</p>}
          {comments.map((c,i)=> (
            <div key={i} className="border-t py-2">
              <div className="text-sm font-semibold">{c.author}</div>
              <div className="text-sm text-gray-700">{c.text}</div>
              <div className="text-xs text-gray-400">{new Date(c.createdAt).toLocaleString()}</div>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
