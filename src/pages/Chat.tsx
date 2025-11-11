import React, { useEffect, useState, useRef } from 'react'

type Message = { id: string; author: string; text: string; ts: number }

function useBroadcast(channelName: string, initial: Message[] = []){
  const [messages, setMessages] = useState<Message[]>(initial)
  const bcRef = useRef<BroadcastChannel | null>(null)

  useEffect(()=>{
    if ('BroadcastChannel' in window){
      const bc = new BroadcastChannel(channelName)
      bc.onmessage = (ev)=>{
        const msg = ev.data as Message
        setMessages(prev=>[...prev, msg])
      }
      bcRef.current = bc
      return ()=> bc.close()
    } else {
      function onStorage(e: StorageEvent){
        if(e.key === channelName && e.newValue){
          const msg = JSON.parse(e.newValue) as Message
          setMessages(prev=>[...prev, msg])
        }
      }
      window.addEventListener('storage', onStorage)
      return ()=> window.removeEventListener('storage', onStorage)
    }
  }, [channelName])

  function send(msg: Message){
    if (bcRef.current){
      bcRef.current.postMessage(msg)
    } else {
      try { localStorage.setItem(channelName, JSON.stringify(msg)) } catch {}
    }
    setMessages(prev=>[...prev, msg])
  }

  return { messages, send }
}

export default function Chat(){
  const [author, setAuthor] = useState('زائر')
  const [text, setText] = useState('')
  const { messages, send } = useBroadcast('ardos-chat')

  function post(){
    if(!text.trim()) return
    const msg = { id: String(Date.now()), author: author||'زائر', text: text.trim(), ts: Date.now() }
    send(msg)
    setText('')
  }

  return (
    <div dir="rtl" className="max-w-3xl mx-auto p-4">
      <h2 className="text-xl font-semibold mb-3">دردشة الزوار</h2>
      <div className="bg-white p-3 rounded mb-3 h-64 overflow-auto" id="chatBox">
        {messages.map(m=> (
          <div key={m.id} className="mb-2">
            <div className="text-sm font-semibold">{m.author} <span className="text-xs text-gray-400">{new Date(m.ts).toLocaleTimeString()}</span></div>
            <div className="text-sm">{m.text}</div>
          </div>
        ))}
      </div>

      <div className="bg-white p-3 rounded">
        <input value={author} onChange={e=>setAuthor(e.target.value)} className="w-full p-2 rounded border mb-2" placeholder="اسمك" />
        <textarea value={text} onChange={e=>setText(e.target.value)} rows={3} className="w-full p-2 rounded border mb-2" placeholder="اكتب رسالتك" />
        <div className="flex justify-end"><button onClick={post} className="px-3 py-1 bg-blue-600 text-white rounded">إرسال</button></div>
      </div>
    </div>
  )
}
