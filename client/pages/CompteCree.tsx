import React, { useEffect } from "react";
import MainLayout from "@/components/layout/MainLayout";
import { QRCodeDownload } from "@/components/qr/QRCodeDownload";
import { useNavigate } from "react-router-dom";
import { t } from "@/lib/i18n";
import { useToast } from "@/hooks/use-toast";
import { Check, Copy } from "lucide-react";

export default function CompteCree() {
  const params = new URLSearchParams(window.location.search);
  const id = params.get("id") || "—";
  const role = params.get("role") || null;
  const navigate = useNavigate();
  const { toast } = useToast();
  const [copied, setCopied] = React.useState(false);

  // Auto-redirect after 10 seconds
  useEffect(() => {
    const tmo = setTimeout(() => navigate("/se-connecter"), 10000);
    return () => clearTimeout(tmo);
  }, [navigate]);

  function copyId() {
    try {
      navigator.clipboard?.writeText(id);
      setCopied(true);
      toast({
        title: t("id_copied"),
        description: t("id_copied_msg", { id }),
      });
      setTimeout(() => setCopied(false), 2000);
    } catch (e) {
      toast({
        title: t("error_copy"),
        description: t("copy_failed"),
      });
    }
  }

  function goToLogin() {
    navigate(`/se-connecter?id=${encodeURIComponent(id)}`);
  }

  return (
    <MainLayout>
      <section className="w-full max-w-2xl mx-auto px-4 py-8 md:py-12">
        {/* Success Header */}
        <div className="text-center mb-8 md:mb-10">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-emerald-100 rounded-full mb-4">
            <Check className="w-8 h-8 text-emerald-600" />
          </div>
          <h1 className="text-2xl md:text-3xl lg:text-4xl font-bold text-slate-900 mb-2">
            {t("created_success")}
          </h1>
          <p className="text-base md:text-lg text-slate-600">
            Votre compte a été créé avec succès
          </p>
        </div>

        {/* Main Card - Mobile Optimized */}
        <div className="bg-white rounded-2xl shadow-lg ring-1 ring-slate-200 overflow-hidden">
          {/* ID Section */}
          <div className="bg-gradient-to-br from-emerald-50 to-emerald-100 p-6 md:p-8 border-b border-emerald-200">
            <div className="text-center">
              <p className="text-sm font-medium text-slate-600 uppercase tracking-wide mb-2">
                {t("your_id")}
              </p>
              <p className="font-mono font-bold text-2xl md:text-3xl text-emerald-700 mb-4 break-all">
                {id}
              </p>

              {role && (
                <p className="text-sm text-slate-600 mb-4">
                  Rôle:{" "}
                  <span className="font-semibold text-slate-800">{role}</span>
                </p>
              )}

              {/* Copy Button */}
              <button
                onClick={copyId}
                className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-lg transition-colors"
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4" />
                    Copié !
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    Copier l'ID
                  </>
                )}
              </button>
            </div>
          </div>

          {/* QR Code Section */}
          <div className="p-6 md:p-8">
            <h2 className="text-lg font-semibold text-slate-900 mb-4 text-center">
              Votre Code QR
            </h2>
            <QRCodeDownload userId={id} userName={role} />
          </div>

          {/* Action Buttons */}
          <div className="p-6 md:p-8 bg-slate-50 border-t border-slate-200 space-y-3">
            <button
              onClick={goToLogin}
              className="w-full px-6 py-3 bg-violet-600 hover:bg-violet-700 text-white font-semibold rounded-lg transition-colors"
            >
              {t("member_cta")}
            </button>

            <button
              onClick={() => navigate("/")}
              className="w-full px-6 py-3 border-2 border-slate-300 hover:border-slate-400 text-slate-700 font-semibold rounded-lg transition-colors"
            >
              Retour à l'accueil
            </button>
          </div>
        </div>

        {/* Info Section */}
        <div className="mt-8 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <p className="text-sm text-blue-800">
            <span className="font-semibold">Important:</span> Gardez votre ID en
            sécurité. Vous en aurez besoin pour accéder à votre compte.
          </p>
        </div>

        {/* Auto-redirect Notice */}
        <div className="mt-6 text-center text-sm text-slate-500">
          Redirection vers la connexion dans 10 secondes...
        </div>
      </section>
    </MainLayout>
  );
}
