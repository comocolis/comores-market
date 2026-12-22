'use client'

import Link from 'next/link'
import { ArrowLeft, Mail } from 'lucide-react'
import { trackEvent } from '@/lib/analytics'

export default function CGUPage() {
  const CONTACT_EMAIL = "contact.comoresmarket@gmail.com"

  const handleContactClick = () => {
    trackEvent('contact_support_click', {
        source: 'cgu_page'
    })
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-slate-900 p-6 font-sans pb-24 text-gray-900 dark:text-slate-100 transition-colors duration-200">
      <div className="flex items-center gap-4 mb-8 pt-safe">
        <Link 
          href="/compte"
          aria-label="Retour au compte" 
          className="bg-white dark:bg-slate-800 p-2 rounded-full shadow-sm hover:bg-gray-100 dark:hover:bg-slate-700 transition"
        >
            <ArrowLeft size={20} className="text-gray-700 dark:text-slate-200" />
        </Link>
        <h1 className="text-xl font-bold text-gray-900 dark:text-slate-100">Mentions Légales</h1>
      </div>

      <div className="space-y-6 bg-white dark:bg-slate-800/90 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-700/60 text-sm text-gray-600 dark:text-slate-300 leading-relaxed">
        <section>
            <h2 className="text-gray-900 dark:text-slate-100 font-bold mb-2">1. Éditeur</h2>
            <p>L&apos;application Comores Market est une plateforme de mise en relation entre particuliers aux Comores.</p>
        </section>

        <section>
            <h2 className="text-gray-900 dark:text-slate-100 font-bold mb-2">2. Responsabilité</h2>
            <p>Comores Market agit en tant qu&apos;hébergeur d&apos;annonces. Nous ne sommes pas responsables des produits vendus, de leur qualité, ou des transactions entre acheteurs et vendeurs. Soyez vigilants lors de vos échanges.</p>
        </section>

        <section>
            <h2 className="text-gray-900 dark:text-slate-100 font-bold mb-2">3. Données Personnelles</h2>
            <p>Vos données (email, téléphone) sont utilisées uniquement pour le fonctionnement de l&apos;application. Vous disposez d&apos;un droit d&apos;accès, de modification et de suppression de vos données via votre page &quot;Compte&quot;.</p>
        </section>

        <section>
            <h2 className="text-gray-900 dark:text-slate-100 font-bold mb-2">4. Contenu Interdit</h2>
            <p>Il est interdit de vendre des produits illicites, dangereux, ou contraires aux bonnes mœurs. Tout contenu abusif sera supprimé sans préavis.</p>
        </section>

        <section className="pt-4 border-t border-gray-100 dark:border-slate-700/50 mt-4">
            <h2 className="text-gray-900 dark:text-slate-100 font-bold mb-3">5. Contact & Support</h2>
            <p className="mb-3">Pour toute question, signalement ou demande de suppression de compte, contactez-nous :</p>
            <Link 
              href="/contact"
              onClick={handleContactClick}
              className="flex items-center gap-2 text-brand dark:text-emerald-400 font-bold bg-brand/5 dark:bg-emerald-950/40 p-3 rounded-xl hover:bg-brand/10 dark:hover:bg-emerald-900/50 transition justify-center"
            >
                <Mail size={18} /> {CONTACT_EMAIL}
            </Link>
        </section>

        <div className="pt-8 text-xs text-center text-gray-500 dark:text-slate-400">
            © 2025 Comores Market. Tous droits réservés.
        </div>
      </div>
    </div>
  )
}
