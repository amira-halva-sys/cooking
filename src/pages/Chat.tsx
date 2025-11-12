import React, { useEffect, useState, useRef } from 'react'

type Message = { id: string; author: string; text: string; ts: number }

function useBroadcast(channelName: string, initial: Message[] = []){
  // load persisted messages (safe for SSR)
  const readInitial = () => {
    try{
      if (typeof window === 'undefined') return initial
      const raw = localStorage.getItem(`messages_${channelName}`)
      return raw ? JSON.parse(raw) as Message[] : initial
    }catch{ return initial }
  }
  const [messages, setMessages] = useState<Message[]>(readInitial)
  const bcRef = useRef<BroadcastChannel | null>(null)
  const seen = useRef<Set<string>>(new Set())

  useEffect(()=>{
    if ('BroadcastChannel' in window){
      const bc = new BroadcastChannel(channelName)
        bc.onmessage = (ev) => {
          const msg = ev.data as Message
          if (!msg || !msg.id) return
          if (seen.current.has(msg.id)) return
          seen.current.add(msg.id)
          setMessages(prev => {
            const next = [...prev, msg].slice(-500) // cap to last 500 messages
            try{ localStorage.setItem(`messages_${channelName}`, JSON.stringify(next)) }catch(e){}
            return next
          })
      }
      bcRef.current = bc
      return ()=> bc.close()
    } else {
      function onStorage(e: StorageEvent){
        if(e.key === channelName && e.newValue){
            const msg = JSON.parse(e.newValue) as Message
            if (!msg || !msg.id) return
            if (seen.current.has(msg.id)) return
            seen.current.add(msg.id)
            setMessages(prev => {
              const next = [...prev, msg].slice(-500)
              try{ localStorage.setItem(`messages_${channelName}`, JSON.stringify(next)) }catch(e){}
              return next
            })
        }
      }
      window.addEventListener('storage', onStorage)
      return ()=> window.removeEventListener('storage', onStorage)
    }
  }, [channelName, room])

  function send(msg: Message){
    if (!msg || !msg.id) return
    // mark seen immediately to avoid duplicates
    seen.current.add(msg.id)
    if (bcRef.current){
      bcRef.current.postMessage(msg)
    } else {
      try { localStorage.setItem(channelName, JSON.stringify(msg)) } catch {}
    }
    setMessages(prev => {
      const next = [...prev, msg].slice(-500)
      try{ localStorage.setItem(`messages_${channelName}`, JSON.stringify(next)) }catch(e){}
      return next
    })
  }

  return { messages, send }
}

// useChat: prefer WebSocket (ws://localhost:4000/ws), fallback to BroadcastChannel/storage
function useChat(channelName: string, room: string){
  const [messages, setMessages] = useState<Message[]>([])
  const wsRef = useRef<WebSocket | null>(null)
  const bc = useRef<any>(null)

  useEffect(()=>{
    let mounted = true
    // fetch history from server first
    const histUrl = room ? `/api/chat/messages?room=${encodeURIComponent(room)}` : '/api/chat/messages'
    fetch(histUrl)
      .then(r=> r.ok ? r.json() : Promise.reject())
      .then((data: Message[])=>{ if(mounted) setMessages(data) })
      .catch(()=>{})

    // try WebSocket
    try{
      const proto = location.protocol === 'https:' ? 'wss' : 'ws'
      const url = `${proto}://${location.hostname}:${location.port ? location.port : 80}/ws`
      const ws = new WebSocket(url)
      wsRef.current = ws
      ws.onopen = ()=>{
        try{ ws.send(JSON.stringify({ type: 'join', room })) }catch(e){}
      }
      ws.onmessage = (ev)=>{
        try{
          const p = JSON.parse(ev.data)
          if(p.type === 'history'){
            setMessages(p.data)
          } else if(p.type === 'chat'){
            setMessages(prev=>[...prev, p.data].slice(-500))
          }
        }catch(e){}
      }
      ws.onclose = ()=>{ wsRef.current = null }
    }catch(e){
      // fallback to BroadcastChannel/storage
      if (typeof window !== 'undefined' && 'BroadcastChannel' in window){
        bc.current = new (window as any).BroadcastChannel(channelName)
        bc.current.onmessage = (ev:any)=>{
          setMessages(prev=>[...prev, ev.data])
        }
      } else if (typeof window !== 'undefined'){
        function onStorage(e: StorageEvent){
          if(e.key === channelName && e.newValue){
            try{ const msg = JSON.parse(e.newValue) as Message; setMessages(prev=>[...prev, msg]) }catch(e){}
          }
        }
        window.addEventListener('storage', onStorage)
        return ()=> window.removeEventListener('storage', onStorage)
      }
    }

    return ()=>{ mounted=false; try{ wsRef.current?.close() }catch(e){}; if(bc.current) bc.current.close() }
  }, [channelName])

  function send(msg: Message){
    // attach room to message for server-side routing
    const payload = { ...msg, room }
    if(wsRef.current && wsRef.current.readyState === WebSocket.OPEN){
      wsRef.current.send(JSON.stringify({ type: 'chat', data: payload }))
    } else if (bc.current){
      bc.current.postMessage(msg)
    } else {
      try{ localStorage.setItem(channelName, JSON.stringify(msg)) }catch(e){}
    }
    setMessages(prev=>[...prev, payload].slice(-500))
  }

  return { messages, send }
}

export default function Chat(){
  const [author, setAuthor] = useState('زائر')
  const [text, setText] = useState('')
  const [room, setRoom] = useState('main')
  const { messages, send } = useChat('ardos-chat', room)
  const boxRef = useRef<HTMLDivElement | null>(null)

  // persist author between reloads
  useEffect(()=>{
    try{
      const saved = localStorage.getItem('chat_author')
      if(saved) setAuthor(saved)
    }catch(e){}
  },[])
  useEffect(()=>{
    try{ localStorage.setItem('chat_author', author) }catch(e){}
  },[author])

  // auto-scroll on new messages
  useEffect(()=>{
    if(!boxRef.current) return
    const el = boxRef.current
    el.scrollTop = el.scrollHeight
  },[messages.length])

  // typing indicator handling (localStorage-based fallback)
  const [typingUser, setTypingUser] = useState<string | null>(null)
  const typingTimer = useRef<number | null>(null)

  useEffect(()=>{
    function onStorage(e: StorageEvent){
      const key = `typing_ardos-chat-${room}`
      if(e.key === key && e.newValue){
        try{
          const t = JSON.parse(e.newValue)
          if(t && t.id && t.author && (Date.now() - t.ts) < 3000){
            if(t.id !== (localStorage.getItem('chat_self_id') || '')){
              setTypingUser(t.author)
            }
          } else {
            setTypingUser(null)
          }
        }catch(e){ setTypingUser(null) }
      }
    }
    window.addEventListener('storage', onStorage)
    return ()=> window.removeEventListener('storage', onStorage)
  },[])

  // ensure we have an id for this tab/user for typing presence
  useEffect(()=>{
    try{
      if(!localStorage.getItem('chat_self_id')) localStorage.setItem('chat_self_id', String(Date.now()) + Math.random())
    }catch(e){}
  },[])

  function markTyping(){
    try{
      const payload = { id: localStorage.getItem('chat_self_id'), author, ts: Date.now() }
      localStorage.setItem(`typing_ardos-chat-${room}`, JSON.stringify(payload))
      if(typingTimer.current) window.clearTimeout(typingTimer.current)
      typingTimer.current = window.setTimeout(()=>{
        try{ localStorage.removeItem(`typing_ardos-chat-${room}`) }catch(e){}
        setTypingUser(null)
      }, 2500)
    }catch(e){}
  }

  function post(){
    if(!text.trim()) return
    const msg = { id: String(Date.now()), author: author||'زائر', text: text.trim(), ts: Date.now() }
    send(msg)
    setText('')
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>){
    if(e.key === 'Enter' && !e.shiftKey){
      e.preventDefault()
      post()
    } else {
      markTyping()
    }
  }

  return (
    <div dir="rtl" className="max-w-3xl mx-auto p-4">
      <h2 className="text-xl font-semibold mb-3">دردشة الزوار</h2>
    botton  <div className="mb-3 flex gap-2">
        <input value={room} onChange={e=>setRoom(e.target.value)} className="p-2 rounded border" placeholder="اسم الغرفة (مثال: main)" />
        <div className="text-sm text-gray-500 self-center">الغرفة الحالية</div>
      </div>
  <div ref={boxRef} className="bg-white p-3 rounded mb-3 h-64 overflow-auto" id="chatBox">
        {messages.map(m=> (
          <div key={m.id} className="mb-2">
            <div className="text-sm font-semibold">{m.author} <span className="text-xs text-gray-400">{new Date(m.ts).toLocaleTimeString()}</span></div>
            <div className="text-sm">{m.text}</div>
          </div>
        ))}
      </div>

      <div className="bg-white p-3 rounded">
  <input value={author} onChange={e=>setAuthor(e.target.value)} className="w-full p-2 rounded border mb-2" placeholder="اسمك" />
        <textarea value={text} onChange={e=>setText(e.target.value)} onKeyDown={onKeyDown} rows={3} className="w-full p-2 rounded border mb-2" placeholder="اكتب رسالتك" />
        <div className="flex justify-end"><button onClick={post} className="px-3 py-1 bg-blue-600 text-white rounded">إرسال</button></div>
      </div>
      {typingUser && <div className="mt-2 text-sm text-gray-500">{typingUser} يكتب...</div>}
    </div>
  )
}
