'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/utils/supabase/client'
import { useRouter } from 'next/navigation'
import { Eye, EyeOff, Lock, Loader2 } from 'lucide-react'
import { toast } from 'sonner'

export default function ResetPasswordPage() {
  const supabase = createClient()
  const router = useRouter()
  
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [isReady, setIsReady] = useState(false)

  useEffect(() => {
    const checkSession = async () => {
        const { data: { session } } = await supabase.auth.getSession()
        
        if (session) {
            setIsReady(true) 
        } else {
            toast.error("Lien expiré ou invalide.")
            router.push('/auth')
        }
    }
    checkSession()
  }, [supabase, router])

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    if (password.length < 6) {
        toast.error("Le mot de passe doit faire 6 caractères minimum")
        setLoading(false)
        return
    }

    const { error } = await supabase.auth.updateUser({ password: password })

    if (error) {
        toast.error("Erreur : " + error.message)
        setLoading(false)
    } else {
        toast.success("Mot de passe mis à jour !")
        setTimeout(() => {
            router.push('/compte')
        }, 1500)
    }
  }

  if (!isReady) return (
    <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] dark:bg-slate-900">
        <Loader2 className="animate-spin text-brand dark:text-emerald-400" size={32} />
    </div>
  )

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-slate-900 flex flex-col justify-center p-6 font-sans text-gray-900 dark:text-slate-100 transition-colors duration-200">
      <div className="max-w-md mx-auto w-full bg-white dark:bg-slate-800 p-8 rounded-4xl shadow-xl border border-gray-100 dark:border-slate-700">
        
        <div className="text-center mb-8">
            <div className="w-16 h-16 bg-brand/10 dark:bg-emerald-950/50 text-brand dark:text-emerald-400 rounded-full flex items-center justify-center mx-auto mb-4 animate-in zoom-in">
                <Lock size={32} />
            </div>
            <h1 className="text-2xl font-black text-gray-900 dark:text-slate-100 tracking-tight">Réinitialisation</h1>
            <p className="text-sm font-medium text-gray-500 dark:text-slate-400 mt-2">Créez votre nouveau mot de passe sécurisé.</p>
        </div>

        <form onSubmit={handleUpdatePassword} className="space-y-6">
            <div className="relative">
                <label className="block text-[10px] font-black text-gray-500 dark:text-slate-400 mb-1 uppercase tracking-widest">Nouveau mot de passe</label>
                <input 
                    type={showPassword ? "text" : "password"} 
                    required 
                    minLength={6}
                    className="w-full p-4 bg-gray-50 dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-700 focus:border-brand focus:ring-4 focus:ring-brand/10 outline-none transition font-medium text-gray-900 dark:text-slate-100 placeholder:text-gray-400 dark:placeholder:text-slate-500"
                    placeholder="••••••••" 
                    value={password} 
                    onChange={e => setPassword(e.target.value)} 
                />
                <button 
                    type="button" 
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-9 text-gray-500 dark:text-slate-400 hover:text-gray-600 dark:hover:text-slate-200 transition"
                >
                    {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
            </div>

            <button 
                type="submit" 
                disabled={loading} 
                className="w-full bg-brand text-white font-bold py-4 rounded-xl shadow-lg hover:bg-brand-dark active:scale-95 transition flex justify-center items-center gap-2 uppercase tracking-wide text-xs"
            >
                {loading ? <Loader2 className="animate-spin" /> : "Enregistrer le nouveau mot de passe"}
            </button>
        </form>
      </div>
    </div>
  )
}
