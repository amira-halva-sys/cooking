cd /home/a/cooking
import React, { useState } from 'react'

export default function UploadVideo(){
  const [title,setTitle]=useState('')
  const [description,setDescription]=useState('')
  const [file,setFile]=useState<File | null>(null)
  const [loading,setLoading]=useState(false)

  async function handleSubmit(e:React.FormEvent){
    e.preventDefault()
    if(!title.trim() || !file) return alert('الرجاء اختيار فيديو وكتابة عنوان')
    setLoading(true)
    const fd = new FormData()
    fd.append('video', file)
    fd.append('title', title.trim())
    fd.append('description', description.trim())

    try{
      const res = await fetch('http://localhost:4000/api/upload', { method: 'POST', body: fd })
      if(!res.ok) throw new Error('upload failed')
      await res.json()
      alert('تم رفع الفيديو وهو متاح الآن لجميع الزوار')
      setTitle(''); setDescription(''); setFile(null)
    }catch(err){
      console.error(err)
      alert('فشل الرفع — تأكد أن السيرفر يعمل')
    }finally{ setLoading(false) }
  }

  return (
    <div dir="rtl" className="max-w-3xl mx-auto p-4">
      <h2 className="text-xl font-semibold mb-3">رفع فيديو وصفة</h2>
      <form onSubmit={handleSubmit} className="bg-white p-4 rounded-md">
        <input value={title} onChange={e=>setTitle(e.target.value)} placeholder="عنوان الفيديو" className="w-full p-2 rounded-md border mb-2" />
        <textarea value={description} onChange={(e)=>setDescription(e.target.value)} placeholder="وصف (اختياري)" className="w-full p-2 rounded-md mb-2" />
        <input type="file" accept="video/*" onChange={e=>setFile(e.target.files?.[0]||null)} className="mb-3" />
        <div className="flex justify-end gap-2">
          <button type="submit" disabled={loading} className="px-3 py-1 bg-[#2b6cb0] text-white rounded">{loading? 'جارٍ الرفع...' : 'رفع'}</button>
        </div>
      </form>
      <p className="mt-2 text-sm text-gray-500">ملاحظة: الفيديو سيُرفع للسيرفر ويصبح متاحاً لجميع الزوار. لا تحفظ الملفات الكبيرة في المتصفح.</p>
    </div>
  )
}
