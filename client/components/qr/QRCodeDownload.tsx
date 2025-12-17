import React, { useRef } from 'react';
import QRCode from 'qrcode.react';
import JSZip from 'jszip';
import { Download } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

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
`;
          zip.file('info.txt', infoContent);

          // Generate and download ZIP
          zip.generateAsync({ type: 'blob' }).then((content) => {
            const url = URL.createObjectURL(content);
            const link = document.createElement('a');
            link.href = url;
            link.download = `infos-${userId}.zip`;
            link.click();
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
    <div className="w-full space-y-4">
      {/* QR Code Display */}
      <div className="flex justify-center p-6 bg-white rounded-lg">
        <div ref={qrRef} className="flex items-center justify-center">
          <QRCode
            value={userId}
            size={256}
            level="H"
            includeMargin
            renderAs="canvas"
          />
        </div>
      </div>

      {/* Download Button */}
      <button
        onClick={handleDownload}
        disabled={isDownloading}
        className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-emerald-600 hover:bg-emerald-700 disabled:bg-gray-400 text-white font-semibold rounded-lg transition-colors"
      >
        <Download className="w-5 h-5" />
        {isDownloading ? 'Téléchargement...' : 'Télécharger infos.zip'}
      </button>
    </div>
  );
}
