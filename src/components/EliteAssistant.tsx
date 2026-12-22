'use client'

import { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Sparkles, Send, X, Loader2, Bot, GripVertical } from 'lucide-react'
import ReactMarkdown from 'react-markdown'
import { usePathname, useParams, useSearchParams } from 'next/navigation'
import { chatWithAI } from '@/lib/edge-functions'

export default function EliteAssistant() {
  const [isVisible, setIsVisible] = useState(true)
  const [isOpen, setIsOpen] = useState(false)
  const [message, setMessage] = useState('')
  // On garde la structure stricte 'parts' pour la compatibilité Gemini
  const [history, setHistory] = useState<{ role: 'user' | 'model'; parts: { text: string }[] }[]>([])
  const [loading, setLoading] = useState(false)
  
  // Contexte de la page
  const [contextData, setContextData] = useState<string>('')
  
  const scrollRef = useRef<HTMLDivElement>(null)
  const constraintsRef = useRef<HTMLDivElement>(null)
  
  const pathname = usePathname()
  const params = useParams()
  const searchParams = useSearchParams()

  // 1. DÉTECTION DU CONTEXTE (Inchangé)
  useEffect(() => {
    let currentContext = ""
    
    if (pathname === '/') {
        currentContext = "(Contexte: L'utilisateur est sur la page d'accueil)."
    } else if (pathname?.startsWith('/annonce') && (params?.id || searchParams.get('id'))) {
        const id = params?.id || searchParams.get('id');
        currentContext = `(Contexte: L'utilisateur consulte l'annonce ID ${id}).`
    } else if (pathname === '/publier') {
        currentContext = "(Contexte: L'utilisateur est sur le formulaire de publication)."
    } else if (pathname === '/compte') {
        currentContext = "(Contexte: L'utilisateur est sur son profil)."
    }

    setContextData(currentContext)
  }, [pathname, params, searchParams])

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [history, loading, isOpen])

  // Fonction de nettoyage des balises parasites
  const cleanResponse = (text: string): string => {
    if (!text) return "";
    let cleaned = text;
    try {
        cleaned = cleaned.replace(/\(Supabase.*?\)/g, "");
        cleaned = cleaned.replace(/\(Source.*?\)/g, "");
        cleaned = cleaned.replace(/\[cite.*?\]/g, "");
    } catch (e) {
      return text;
    }
    return cleaned.trim();
  }

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!message.trim() || loading) return

    const userMessage = message
    setMessage('')
    
    // 1. Affichage UX (On n'affiche QUE le message de l'utilisateur, pas le contexte caché)
    const newHistoryEntry = { role: 'user' as const, parts: [{ text: userMessage }] };
    const newHistory = [...history, newHistoryEntry];
    setHistory(newHistory)
    setLoading(true)

    try {
      // 2. Préparation pour l'API (Format Gemini)
      const apiHistory = history.map((h) => ({
          role: h.role,
          parts: [{ text: h.parts[0].text || "" }]
      }));

      // ASTUCE : On injecte le contexte AVANT le message pour l'aider, sans casser l'API
      const finalMessageToSend = contextData 
        ? `${contextData} Question: ${userMessage}`
        : userMessage;

      const data = await chatWithAI(finalMessageToSend, apiHistory);
      
      // 3. Traitement de la réponse
      if (data && data.text) {
        const rawText = data.text.toString(); 
        const cleanText = cleanResponse(rawText).normalize("NFC");
        setHistory((prev) => [...prev, { role: 'model', parts: [{ text: cleanText }] }])
      } else {
        throw new Error("Format de réponse invalide");
      }

    } catch (error) {
      console.error("Erreur Catch:", error);
      setHistory((prev) => [...prev, { role: 'model', parts: [{ text: "Désolé, je rencontre un problème de connexion. (Vérifiez la console)" }] }])
    } finally {
      setLoading(false)
    }
  }

  if (!isVisible) return null

  return (
    <>
      <div 
        ref={constraintsRef} 
        className="fixed top-0 left-1/2 -translate-x-1/2 w-full max-w-120 h-full z-50 pointer-events-none"
      >
        <motion.div 
          drag 
          dragConstraints={constraintsRef}
          dragElastic={0.1}
          dragMomentum={false}
          className="absolute bottom-32 right-4 pointer-events-auto touch-none"
        >
            <AnimatePresence>
              {isOpen && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.9, y: 20 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.9, y: 20 }}
                  onPointerDown={(e) => e.stopPropagation()} 
                  className="absolute bottom-20 right-0 w-85 max-w-[calc(100vw-32px)] bg-white rounded-[2.5rem] shadow-2xl border border-gray-100 overflow-hidden flex flex-col origin-bottom-right"
                  style={{ height: '520px', maxHeight: '60vh' }}
                >
                  {/* HEADER */}
                  <div className="bg-linear-to-r from-amber-500 to-orange-600 p-5 flex justify-between items-center">
                    <div className="flex items-center gap-3">
                      <div className="bg-white/20 p-2 rounded-xl">
                        <Sparkles size={18} className="text-white animate-pulse" />
                      </div>
                      <div>
                        <p className="text-white font-black text-sm uppercase tracking-widest">Elite CM</p>
                        <p className="text-white/70 text-[10px] font-bold uppercase tracking-tighter">Assistant Expert</p>
                      </div>
                    </div>
                    <button 
                      onClick={() => setIsOpen(false)}
                      aria-label="Fermer"
                      className="text-white/60 hover:text-white transition bg-white/10 p-2 rounded-full active:scale-90"
                    >
                      <X size={18} />
                    </button>
                  </div>

                  {/* MESSAGES */}
                  <div ref={scrollRef} className="flex-1 overflow-y-auto p-5 space-y-4 scrollbar-hide bg-slate-50/50 dark:bg-slate-900/80">
                    {history.length === 0 && (
                      <div className="text-center py-8">
                        <div className="bg-amber-100 dark:bg-amber-950/50 w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-4 text-amber-600 dark:text-amber-400 shadow-inner border border-amber-200 dark:border-amber-800/50">
                          <Bot size={28} />
                        </div>
                        <p className="text-gray-900 dark:text-slate-100 font-black text-sm mb-1">Bonjour !</p>
                        <p className="text-gray-500 dark:text-slate-400 text-xs font-medium px-4 leading-relaxed">
                          Je suis l&apos;IA de Comores Market. Je peux vous aider à trouver un produit ou estimer un prix.
                        </p>
                        {/* DEBUG : Pour voir si le contexte est bien détecté */}
                        {contextData && (
                            <p className="text-[8px] text-amber-400 mt-2 opacity-50 uppercase font-mono">
                                {pathname === '/' ? 'Mode Accueil' : 'Mode Contexte'}
                            </p>
                        )}
                      </div>
                    )}
                    
                    {history.map((chat, i) => (
                      <div key={i} className={`flex ${chat.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-[85%] p-3.5 rounded-[1.2rem] text-sm shadow-sm leading-relaxed ${
                          chat.role === 'user' 
                          ? 'bg-gray-900 dark:bg-amber-500 text-white dark:text-slate-950 rounded-tr-none font-bold'
                          : 'bg-white dark:bg-slate-800 text-gray-800 dark:text-slate-100 border border-gray-100 dark:border-slate-700 rounded-tl-none font-medium'
                        }`}>
                          <div className="prose prose-sm dark:prose-invert prose-p:my-1 prose-strong:text-amber-600 dark:prose-strong:text-amber-400 prose-strong:font-black prose-ul:pl-4 prose-li:marker:text-amber-500">
                            <ReactMarkdown>
                              {chat.parts[0].text}
                            </ReactMarkdown>
                          </div>
                        </div>
                      </div>
                    ))}

                    {loading && (
                      <div className="flex justify-start">
                        <div className="bg-white dark:bg-slate-800 p-3 rounded-[1.2rem] rounded-tl-none border border-gray-100 dark:border-slate-700 shadow-sm flex items-center gap-2">
                          <Loader2 size={14} className="animate-spin text-amber-500" />
                          <span className="text-[10px] font-bold text-gray-500 dark:text-slate-400 animate-pulse">Réflexion...</span>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* INPUT */}
                  <form onSubmit={handleSend} className="p-3 bg-white dark:bg-slate-800 border-t border-gray-50 dark:border-slate-700">
                    <div className="relative">
                      <input
                        type="text"
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder="Votre question..."
                        className="w-full bg-gray-50 dark:bg-slate-900 rounded-2xl py-3.5 pl-4 pr-12 text-xs font-bold shadow-inner focus:ring-2 focus:ring-amber-500/20 outline-none transition-all placeholder:text-gray-500 dark:placeholder:text-slate-400 text-gray-900 dark:text-slate-100 border border-transparent dark:border-slate-700"
                      />
                      <button
                        type="submit"
                        disabled={!message.trim() || loading}
                        aria-label="Envoyer"
                        className="absolute right-1.5 top-1.5 bg-amber-500 text-white p-2 rounded-xl shadow-lg shadow-amber-500/20 active:scale-90 transition-all disabled:opacity-30 disabled:shadow-none"
                      >
                        <Send size={16} />
                      </button>
                    </div>
                  </form>
                </motion.div>
              )}
            </AnimatePresence>

            {/* BOUTON FLOTTANT */}
            <motion.div 
                className="relative group cursor-grab active:cursor-grabbing pointer-events-auto"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
            >
              {!isOpen && (
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    setIsVisible(false)
                  }}
                  aria-label="Masquer l'assistant"
                  className="absolute -top-2 -left-2 w-6 h-6 bg-white text-gray-500 rounded-full flex items-center justify-center shadow-md border border-gray-100 hover:bg-red-500 hover:text-white transition-colors z-50 active:scale-90"
                >
                  <X size={12} strokeWidth={3} />
                </button>
              )}

              <div className="absolute -top-4 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity bg-black/10 rounded-full p-1">
                 <GripVertical size={12} />
              </div>

              <button
                onClick={() => setIsOpen(!isOpen)}
                aria-label={isOpen ? "Réduire l'assistant" : "Ouvrir l'assistant IA"}
                onPointerDown={(e) => isOpen && e.stopPropagation()}
                className="bg-linear-to-br from-amber-400 via-amber-500 to-orange-600 text-white w-14 h-14 rounded-full flex items-center justify-center shadow-2xl shadow-amber-500/40 border-4 border-white transition-all overflow-hidden"
              >
                <Sparkles size={24} className={isOpen ? 'rotate-12 scale-110 transition-transform' : ''} />
                {!isOpen && (
                  <span className="absolute top-0 right-0 w-3.5 h-3.5 bg-red-500 rounded-full border-2 border-white flex items-center justify-center">
                    <span className="w-1.5 h-1.5 bg-white rounded-full animate-pulse" />
                  </span>
                )}
              </button>
            </motion.div>

        </motion.div>
      </div>
    </>
  )
}