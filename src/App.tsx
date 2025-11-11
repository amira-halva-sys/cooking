import React from 'react'
import { BrowserRouter, Routes, Route, Link } from 'react-router-dom'
import Home from './pages/Home'
import Videos from './pages/Videos'
import UploadVideo from './pages/UploadVideo'
import VideoPage from './pages/VideoPage'
import Chat from './pages/Chat'

export default function App(){
  return (
	<BrowserRouter>
	  <div dir="rtl" className="min-h-screen bg-[#f6f1e9] text-[#3e2f1c]">
		<nav className="bg-[#e5d2b8] p-4 shadow-sm">
		  <div className="container mx-auto flex justify-between items-center">
			<div className="font-bold">مدونة أميرة للطبخ 🍳</div>
			<div className="flex gap-3">
			  <Link to="/" className="text-sm">الرئيسية</Link>
			  <Link to="/videos" className="text-sm">الفيديوهات</Link>
			  <Link to="/upload" className="text-sm">رفع فيديو</Link>
			  <Link to="/chat" className="text-sm">الدردشة</Link>
			</div>
		  </div>
		</nav>

		<Routes>
		  <Route path="/" element={<Home/>} />
		  <Route path="/videos" element={<Videos/>} />
		  <Route path="/upload" element={<UploadVideo/>} />
		  <Route path="/videos/:id" element={<VideoPage/>} />
		  <Route path="/chat" element={<Chat/>} />
		</Routes>
	  </div>
	</BrowserRouter>
  )
}
