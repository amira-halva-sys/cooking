import React, { useState } from 'react'
import { saveVideo } from '@/lib/storage'
import { v4 as uuidv4 } from 'uuid'

export default function UploadVideo(){
  const [title,setTitle]=useState('')
  const [description,setDescription]=useState('')
  const [file,setFile]=useState<File | null>(null)

  async function handleSubmit(e:React.FormEvent){
    e.preventDefault()
    if(!title.trim() || !file) return alert('الرجاء اختيار فيديو وكتابة عنوان')
    const reader = new FileReader()
    reader.onload = ()=>{
      const dataUrl = String(reader.result)
      const rec = { id: uuidv4(), title: title.trim(), description: description.trim(), dataUrl, createdAt: Date.now() }
      saveVideo(rec)
      alert('تم رفع الفيديو محلياً')
      setTitle(''); setDescription(''); setFile(null)
    }
    reader.readAsDataURL(file)
  }

  return (
    <div dir="rtl" className="max-w-3xl mx-auto p-4">
      <h2 className="text-xl font-semibold mb-3">رفع فيديو وصفة</h2>
      <form onSubmit={handleSubmit} className="bg-white p-4 rounded-md">
        <input value={title} onChange={e=>setTitle(e.target.value)} placeholder="عنوان الفيديو" className="w-full p-2 rounded-md border mb-2" />
        <textarea value={description} onChange={e=>setDescription(e.target.value)} placeholder="وصف (اختياري)" className="w-full p-2 rounded-md mb-2" />
        <input type="file" accept="video/*" onChange={e=>setFile(e.target.files?.[0]||null)} className="mb-3" />
        <div className="flex justify-end gap-2">
          <button type="submit" className="px-3 py-1 bg-[#2b6cb0] text-white rounded">رفع</button>
        </div>
      </form>
      <p className="mt-2 text-sm text-gray-500">ملاحظة: يتم حفظ الفيديو محلياً في المتصفح (localStorage). قد لا يناسب ملفات كبيرة.</p>
    </div>
  )
}
