import { toast } from 'sonner'

interface ReceiptData {
  full_name: string
  email: string
  date: string
  description?: string
  customEndDate?: string
  isTrial?: boolean
}

// Les offres initiales sont créées avec une échéance un an après le profil.
export function isInitialProTrial(createdAt?: string | null, endDate?: string | null): boolean {
  if (!createdAt || !endDate) return false
  const expected = new Date(createdAt)
  const end = new Date(endDate)
  expected.setFullYear(expected.getFullYear() + 1)
  return Number.isFinite(expected.getTime()) && Number.isFinite(end.getTime()) &&
    Math.abs(expected.getTime() - end.getTime()) < 5 * 60 * 1000
}

export const generatePROReceipt = async (data: ReceiptData) => {
  try {
    const { jsPDF } = await import('jspdf')
    const doc = new jsPDF()
    const annual = data.isTrial || (data.description || '').toLowerCase().includes('annuel')
    const price = annual ? '25 000 FC' : '2 500 FC'
    const date = new Date(data.date)
    const end = data.customEndDate ? new Date(data.customEndDate) : new Date(date)
    if (!data.customEndDate) {
      if (annual) end.setFullYear(end.getFullYear() + 1)
      else end.setDate(end.getDate() + 30)
    }
    const formatDate = (d: Date) => d.toLocaleDateString('fr-FR')
    const green = [15, 118, 72] as const
    doc.setFillColor(...green)
    doc.rect(0, 0, 210, 48, 'F')
    doc.setTextColor(255, 255, 255)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(25)
    doc.text('Comores', 15, 23)
    const width = doc.getTextWidth('Comores')
    doc.setTextColor(251, 191, 36)
    doc.text('Market', 15 + width, 23)
    doc.setFontSize(10)
    doc.setTextColor(255, 255, 255)
    doc.text('COMORES MARKET PRO', 15, 34)
    doc.setFont('helvetica', 'normal')
    doc.text(formatDate(date), 195, 23, { align: 'right' })

    doc.setTextColor(20, 35, 45)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(22)
    doc.text(data.isTrial ? "Attestation d’essai Pro" : 'Facture abonnement Pro', 15, 65)
    doc.setFontSize(9)
    doc.setTextColor(90, 105, 115)
    doc.text('DESTINATAIRE', 15, 80)
    doc.setFontSize(12)
    doc.setTextColor(20, 35, 45)
    doc.text(data.full_name.slice(0, 65), 15, 88)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(10)
    doc.text(data.email.slice(0, 100), 15, 95)

    doc.setFillColor(239, 247, 242)
    doc.roundedRect(15, 108, 180, 39, 3, 3, 'F')
    doc.setFont('helvetica', 'bold')
    doc.setTextColor(...green)
    doc.setFontSize(10)
    doc.text(data.isTrial ? "OFFRE D’ESSAI GRATUITE" : 'ABONNEMENT PRO', 21, 118)
    doc.setTextColor(20, 35, 45)
    doc.setFontSize(12)
    doc.text(annual ? 'Pro - 12 mois' : 'Pro - 30 jours', 21, 130)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(9)
    doc.text('Valide jusqu’au ' + formatDate(end), 21, 139)
    if (data.isTrial) {
      doc.setTextColor(100, 110, 115)
      doc.text(price, 190, 122, { align: 'right' })
      const priceWidth = doc.getTextWidth(price)
      doc.setDrawColor(100, 110, 115)
      doc.line(190 - priceWidth, 120.5, 190, 120.5)
      doc.setTextColor(...green)
      doc.text('Offert', 190, 132, { align: 'right' })
    } else {
      doc.setFont('helvetica', 'bold')
      doc.setTextColor(...green)
      doc.text(price, 190, 130, { align: 'right' })
    }
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(14)
    doc.setTextColor(20, 35, 45)
    doc.text(data.isTrial ? 'Total à payer' : 'Total', 15, 164)
    doc.setTextColor(...green)
    doc.text(data.isTrial ? '0 FC' : price, 195, 164, { align: 'right' })
    doc.setDrawColor(210, 225, 215)
    doc.line(15, 172, 195, 172)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(10)
    doc.setTextColor(75, 90, 100)
    doc.text(data.isTrial ? 'Accès aux avantages Pro pendant un an.' : 'Accès aux avantages Comores Market Pro.', 15, 184)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(12)
    doc.setTextColor(...green)
    doc.text('AVANTAGES INCLUS', 15, 198)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(10)
    doc.setTextColor(75, 90, 100)
    const benefits = [
      'Badge Vendeur Vérifié (Gold)',
      'Visibilité boostée en tête de liste',
      "Galerie jusqu'à 10 photos",
      'Photos illimitées dans le chat',
      "Lien WhatsApp direct sur l'annonce",
      'Liens vers les réseaux sociaux (Facebook et Instagram)',
      'Statistiques de vues détaillées',
    ]
    benefits.forEach((benefit, index) => {
      const y = 209 + index * 7
      doc.setFillColor(...green)
      doc.circle(17, y - 1.2, 0.9, 'F')
      doc.text(benefit, 22, y)
    })

    doc.setFontSize(9)
    doc.text('Comores Market • Moroni, Comores', 105, 277, { align: 'center' })

    const name = 'ComoresMarket_Pro_' + data.full_name.replace(/[^a-zA-Z0-9]/g, '_') + '.pdf'
    const bridge = (window as unknown as { MedianBridge?: { savePdf?: (name: string, data: string) => void } }).MedianBridge
    if (bridge?.savePdf) {
      bridge.savePdf(name, doc.output('datauristring').split(',')[1])
      return
    }
    if (bridge) {
      toast.error('Mets à jour l’application Android pour enregistrer la facture.')
      return
    }
    await doc.save(name, { returnPromise: true })
    toast.success('Facture téléchargée')
  } catch {
    toast.error('Impossible de télécharger la facture')
  }
}
