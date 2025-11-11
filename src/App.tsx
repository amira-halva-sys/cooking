import React, { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

type Post = { title: string; content: string; image?: string }

const STORAGE_KEY = "amiraPosts"

export default function App() {
	const [posts, setPosts] = useState<Post[]>(() => {
		try {
			return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]")
		} catch {
			return []
		}
	})

	const [title, setTitle] = useState("")
	const [content, setContent] = useState("")
	const [image, setImage] = useState("")

	useEffect(() => {
		try {
			localStorage.setItem(STORAGE_KEY, JSON.stringify(posts))
		} catch {}
	}, [posts])

	function addPost() {
		if (!title.trim() || !content.trim()) return alert("يرجى إدخال عنوان وطريقة التحضير.")
		setPosts((p) => [{ title: title.trim(), content: content.trim(), image: image.trim() }, ...p])
		setTitle("")
		setContent("")
		setImage("")
	}

	function deletePost(i: number) {
		if (!confirm("هل أنت متأكد من حذف هذه الوصفة؟")) return
		setPosts((p) => p.filter((_, idx) => idx !== i))
	}

	function exportPosts() {
		const blob = new Blob([JSON.stringify(posts, null, 2)], { type: "application/json" })
		const url = URL.createObjectURL(blob)
		const a = document.createElement("a")
		a.href = url
		a.download = "amira_posts.json"
		a.click()
		URL.revokeObjectURL(url)
	}

	return (
		<div dir="rtl" className={cn("min-h-screen bg-[#f6f1e9] text-[#3e2f1c] p-4")}>
			<header className="text-center bg-[#e5d2b8] p-6 rounded-md shadow-sm mb-6">
				<h1 className="text-2xl font-bold">مدونة أميرة للطبخ 🍳</h1>
				<p className="text-sm">أشهى الوصفات والنكهات المنزلية</p>
			</header>

			<main className="max-w-3xl mx-auto">
				<section className="bg-white p-4 rounded-md border mb-6">
					<h2 className="font-semibold mb-2">إضافة وصفة جديدة</h2>
					<input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="عنوان الوصفة" className="w-full p-2 rounded-md border mb-2" />
					<textarea value={content} onChange={(e) => setContent(e.target.value)} rows={4} placeholder="طريقة التحضير" className="w-full p-2 rounded-md border mb-2" />
					<input value={image} onChange={(e) => setImage(e.target.value)} placeholder="رابط صورة (اختياري)" className="w-full p-2 rounded-md border mb-3" />
					<div className="flex gap-2 justify-end">
						<Button onClick={exportPosts} variant="outline" size="sm">تصدير</Button>
						<Button onClick={addPost} variant="default">نشر الوصفة</Button>
					</div>
				</section>

				<section>
					{posts.length === 0 && <p className="text-center text-[#7b6a5e]">لا توجد وصفات حالياً</p>}
					{posts.map((p, i) => (
						<article key={i} className="bg-[#fffaf3] p-4 rounded-md mb-4 shadow-sm">
							<div className="flex justify-between items-start">
								<div>
									<h3 className="font-semibold text-lg">{p.title}</h3>
									<p className="text-sm mt-2 whitespace-pre-wrap">{p.content}</p>
								</div>
								<div className="flex flex-col gap-2">
									<Button variant="destructive" size="sm" onClick={() => deletePost(i)}>حذف</Button>
								</div>
							</div>
							{p.image && <img src={p.image} alt="صورة الوصفة" className="w-full mt-3 rounded-md" />}
						</article>
					))}
				</section>
			</main>
		</div>
	)
}
