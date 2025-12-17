import React, { useRef } from 'react';
import QRCode from 'qrcode.react';
import JSZip from 'jszip';
import { Download } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { downloadFile } from '@/lib/mobile-download';

interface QRCodeDownloadProps {
  userId: string;
  userName?: string;
}

export function QRCodeDownload({ userId, userName }: QRCodeDownloadProps) {
  const qrRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();
  const [isDownloading, setIsDownloading] = React.useState(false);

  const handleDownload = async () => {
    try {
      setIsDownloading(true);

      // Generate QR code image
      const canvas = qrRef.current?.querySelector('canvas');
      if (!canvas) {
        toast({
          title: 'Erreur',
          description: 'Impossible de générer le code QR',
        });
        return;
      }

      // Create ZIP file
      const zip = new JSZip();

      // Convert canvas to blob and add to ZIP
      canvas.toBlob((blob) => {
        if (blob) {
          zip.file('qr.png', blob);

          // Create info.txt
          const infoContent = `Informations de Compte
========================

ID Utilisateur: ${userId}
${userName ? `Nom: ${userName}` : ''}
Date Création: ${new Date().toLocaleString('fr-FR')}

Ce code QR peut être utilisé pour:
- Accélérer l'accès à votre compte
- Partager votre ID de manière sécurisée
- Enregistrer votre adhésion

Instructions:
1. Scannez ce code QR avec votre téléphone
2. Conservez ce fichier dans un lieu sûr
3. Utilisez votre ID pour vous connecter
`;
          zip.file('info.txt', infoContent);

          // Generate and download ZIP
          zip.generateAsync({ type: 'blob' }).then((content) => {
            const url = URL.createObjectURL(content);
            const link = document.createElement('a');
            link.href = url;
            link.download = `infos-${userId}.zip`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(url);

            toast({
              title: 'Succès',
              description: 'Fichier téléchargé avec succès',
            });
          });
        }
      });
    } catch (error) {
      console.error('Download failed:', error);
      toast({
        title: 'Erreur',
        description: 'Erreur lors du téléchargement',
      });
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div className="w-full space-y-4 md:space-y-6">
      {/* QR Code Display - Responsive */}
      <div className="flex justify-center p-4 md:p-6 bg-white rounded-lg border border-slate-200">
        <div
          ref={qrRef}
          className="flex items-center justify-center w-full max-w-xs"
        >
          <QRCode
            value={userId}
            size={Math.min(window.innerWidth - 48, 256)}
            level="H"
            includeMargin
            renderAs="canvas"
            className="w-full h-auto"
          />
        </div>
      </div>

      {/* Info Text */}
      <p className="text-sm text-slate-600 text-center">
        Scannez ce code QR avec votre téléphone pour accéder rapidement à votre compte
      </p>

      {/* Download Button - Full width on mobile */}
      <button
        onClick={handleDownload}
        disabled={isDownloading}
        className="w-full flex items-center justify-center gap-2 px-4 md:px-6 py-4 md:py-3 bg-emerald-600 hover:bg-emerald-700 disabled:bg-gray-400 text-white font-semibold rounded-lg transition-colors active:scale-95 md:active:scale-100 min-h-12 touch-highlight-transparent"
      >
        <Download className="w-5 h-5 flex-shrink-0" />
        <span className="text-center">
          {isDownloading ? 'Téléchargement...' : 'Télécharger infos.zip'}
        </span>
      </button>
    </div>
  );
}
